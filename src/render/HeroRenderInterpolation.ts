import type { HeroState } from '../core/types';

/**
 * Render-time smoothing of the hero between fixed physics steps.
 *
 * The simulation runs at a fixed 120 Hz while the display runs at whatever rate it likes, so a display frame sees
 * 0, 1, 2 or 3 physics steps. Rendering the raw physics pose makes the hero advance in uneven jumps against the
 * camera (which smooths its own follow): visible jitter. The classic fix: remember the pose before the last step and
 * draw lerp(previous, current, accumulator / FIXED_DT).
 *
 * Only `SceneManager.render` sees the modified values: `apply` writes them into the live HeroState just before the
 * render call and `restore` puts the exact physics values back right after it (callers wrap it in try/finally).
 * Nothing here feeds back into the simulation, so routes, sims and snapshots are unaffected.
 *
 * Chapter I (visual era 1, the 1974 CRT) additionally gets an intentional "frame hold": see CRT_HERO_HOLD_HZ.
 */

/**
 * Chapter I only: the rendered hero pose is refreshed at this fixed cadence (real time) and held in between, like a
 * 1974 display list redrawn at half the field rate. 30 Hz = every second field of a 60 Hz CRT: clearly stepped
 * against the smoothly gliding camera, yet still readable for timing jumps. The pose at each tick is sampled at the
 * tick instant (not at whichever display frame follows it), so the size of every jump is the same at 60, 120 or
 * 144 Hz; only the moment it reaches the screen is quantised to the display's frames.
 */
export const CRT_HERO_HOLD_HZ = 30;
const CRT_HOLD_PERIOD = 1 / CRT_HERO_HOLD_HZ;

type NumKey = { [K in keyof HeroState]: HeroState[K] extends number ? K : never }[keyof HeroState];

/** Interpolated hero fields. The first POSE_COUNT are the pose (held in Chapter I); the rest are clocks. */
const KEYS = [
  // positions (world units): a step larger than TELEPORT is a discontinuity → no interpolation at all this frame
  'x', 'y', 'z', 'corridorZOffset', 'mirrorY', 'twinY',
  // angles (raw radians, continuous): a step larger than π falls back to the current value for that field
  'rotation', 'twinRotation',
  // squash & stretch
  'scaleX', 'scaleY',
  // Ch V elastic veil clock (springs back on release): falls back to current on a large jump
  'veilTime'
] as const satisfies readonly NumKey[];
const N = KEYS.length;
const POSITION_COUNT = 6;
const POSE_COUNT = 10;
const TELEPORT = 2;
const LIMIT: readonly number[] = [
  TELEPORT, TELEPORT, TELEPORT, TELEPORT, TELEPORT, TELEPORT,
  Math.PI, Math.PI,
  Infinity, Infinity,
  0.25
];
/** Music seconds: one fixed step advances at most FIXED_DT × timeScale, so more than this is a seek / reset. */
const MUSIC_JUMP = 0.25;

export class HeroRenderInterpolation {
  /** Pose before the most recent fixed step (valid only while `hasPrev`). */
  private readonly prev = new Float64Array(N);
  private prevMusicTime = 0;
  private hasPrev = false;

  /** Exact physics values while the render pose is written into the hero. */
  private readonly saved = new Float64Array(N);
  private applied = false;

  /** Chapter I frame hold. */
  private readonly held = new Float64Array(POSE_COUNT);
  private readonly lastFramePose = new Float64Array(POSE_COUNT);
  private holdValid = false;
  private holdPhase = 0;

  /** Drop the previous-step snapshot and restart the CRT hold phase (seek, respawn, chapter load...). */
  public invalidate(): void {
    this.hasPrev = false;
    this.holdValid = false;
  }

  /** Call right before every live fixed physics step. */
  public capture(h: Readonly<HeroState>, musicTime: number): void {
    const prev = this.prev;
    for (let i = 0; i < N; i++) prev[i] = h[KEYS[i]];
    this.prevMusicTime = musicTime;
    this.hasPrev = true;
  }

  /**
   * Write the render pose into `h` and return the render music time. With `active` false nothing is written (the
   * physics pose is drawn as is) and the CRT hold restarts. `alpha` = accumulator / FIXED_DT, `rawDt` = real frame
   * seconds (drives the CRT hold), `crtHold` = Chapter I visual era.
   */
  public apply(h: HeroState, musicTime: number, alpha: number, rawDt: number, active: boolean, crtHold: boolean): number {
    this.applied = false;
    if (!active) {
      this.holdValid = false;
      return musicTime;
    }
    const saved = this.saved;
    for (let i = 0; i < N; i++) saved[i] = h[KEYS[i]];
    this.applied = true;

    let renderMusic = musicTime;
    if (this.hasPrev && !this.jumped(this.prev, saved, POSITION_COUNT)) {
      const a = Math.max(0, Math.min(1, alpha));
      const prev = this.prev;
      for (let i = 0; i < N; i++) {
        const p = prev[i];
        const c = saved[i];
        if (Math.abs(c - p) <= LIMIT[i]) h[KEYS[i]] = p + (c - p) * a;
      }
      if (Math.abs(musicTime - this.prevMusicTime) <= MUSIC_JUMP) {
        renderMusic = this.prevMusicTime + (musicTime - this.prevMusicTime) * a;
      }
    }

    if (crtHold) this.applyCrtHold(h, rawDt);
    else this.holdValid = false;
    return renderMusic;
  }

  /** Put the exact physics values back (no-op if `apply` wrote nothing). */
  public restore(h: HeroState): void {
    if (!this.applied) return;
    const saved = this.saved;
    for (let i = 0; i < N; i++) h[KEYS[i]] = saved[i];
    this.applied = false;
  }

  /**
   * Intentional Chapter I effect: hold the (already smoothed) pose and refresh it only every CRT_HOLD_PERIOD of real
   * time. On a tick, the pose is taken at the tick instant by blending last frame's pose into this frame's.
   */
  private applyCrtHold(h: HeroState, rawDt: number): void {
    const held = this.held;
    const last = this.lastFramePose;
    if (!this.holdValid) {
      for (let i = 0; i < POSE_COUNT; i++) held[i] = last[i] = h[KEYS[i]];
      this.holdValid = true;
      this.holdPhase = 0;
      return;
    }
    this.holdPhase += rawDt;
    if (this.holdPhase >= CRT_HOLD_PERIOD) {
      this.holdPhase %= CRT_HOLD_PERIOD;
      // The latest tick happened `holdPhase` seconds ago, i.e. at fraction `f` of the way from last frame to this one.
      let f = rawDt > 0 ? Math.max(0, Math.min(1, 1 - this.holdPhase / rawDt)) : 1;
      for (let i = 0; i < POSITION_COUNT; i++) if (Math.abs(h[KEYS[i]] - last[i]) > TELEPORT) f = 1;
      for (let i = 0; i < POSE_COUNT; i++) {
        const c = h[KEYS[i]];
        held[i] = Math.abs(c - last[i]) <= LIMIT[i] ? last[i] + (c - last[i]) * f : c;
      }
    }
    for (let i = 0; i < POSE_COUNT; i++) {
      last[i] = h[KEYS[i]];
      h[KEYS[i]] = held[i];
    }
  }

  private jumped(a: Float64Array, b: Float64Array, count: number): boolean {
    for (let i = 0; i < count; i++) if (Math.abs(b[i] - a[i]) > TELEPORT) return true;
    return false;
  }
}
