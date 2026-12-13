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
 * Every chapter gets the same smooth interpolation (Chapter I's retro look is the phosphor afterglow drawn by
 * HeroVisual, not a stepped pose).
 */

type NumKey = { [K in keyof HeroState]: HeroState[K] extends number ? K : never }[keyof HeroState];

/** Interpolated hero fields. */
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

  /** Drop the previous-step snapshot (seek, respawn, chapter load...). */
  public invalidate(): void {
    this.hasPrev = false;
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
   * physics pose is drawn as is). `alpha` = accumulator / FIXED_DT.
   */
  public apply(h: HeroState, musicTime: number, alpha: number, active: boolean): number {
    this.applied = false;
    if (!active) return musicTime;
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
    return renderMusic;
  }

  /** Put the exact physics values back (no-op if `apply` wrote nothing). */
  public restore(h: HeroState): void {
    if (!this.applied) return;
    const saved = this.saved;
    for (let i = 0; i < N; i++) h[KEYS[i]] = saved[i];
    this.applied = false;
  }

  private jumped(a: Float64Array, b: Float64Array, count: number): boolean {
    for (let i = 0; i < count; i++) if (Math.abs(b[i] - a[i]) > TELEPORT) return true;
    return false;
  }
}
