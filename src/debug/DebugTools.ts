/**
 * DEV-only debug tools: hitbox overlay, state panel, time controls, console handle.
 * Loaded by src/main.ts through a dynamic import inside `if (import.meta.env.DEV)`, so production never ships it.
 *
 * Keys (ignored while typing in a text field or with Ctrl / Cmd / Alt held; none is a game key — see
 * InputManager GAME_KEYS, where P is practice mode, hence K for pause):
 *   H            hitbox overlay
 *   ` or F1      state panel
 *   K or Pause   pause / resume the simulation
 *   .            single fixed step (pauses first if running; hold to repeat)
 *   [ / ]        timescale 0.25 / 0.5 / 1
 *   B            copy a `?era=N&beat=B` URL for the current moment
 *
 * Console: `window.__lal.perf(seconds)` measures CPU / GPU time, draw calls and GPU resources per frame (PerfProbe,
 * docs/PERFORMANCE.md).
 *
 * Music: the synth is sequenced from physics.musicTime (BeatClock → triggerStep), so pausing or slowing the sim
 * pauses / slows the music's tempo with it (notes already sounding ring out; pitch is unchanged).
 */
import './debug.css';
import type { SimEvent } from '../core/types';
import { beatAt } from '../core/BeatClock';
import type { DebugConsoleApi, DebugContext, DebugHooks } from './types';
import { HitboxOverlay } from './HitboxOverlay';
import { DebugPanel } from './DebugPanel';
import { PerfProbe } from './PerfProbe';

const TIME_SCALES = [0.25, 0.5, 1] as const;
const EVENT_RING = 12;

interface StampedEvent extends SimEvent {
  beat: number;
}

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.closest('input, textarea, select') !== null;
}

const f2 = (n: number): string => n.toFixed(2);
const flag = (name: string, on: boolean): string => (on ? name.toUpperCase() : name.toLowerCase());

class DebugTools implements DebugHooks {
  private readonly overlay = new HitboxOverlay();
  private readonly panel = new DebugPanel();
  private readonly ring: StampedEvent[] = [];
  private readonly perf: PerfProbe;

  private paused = false;
  private stepRequests = 0;
  private scaleIdx = TIME_SCALES.length - 1;
  private fps = 60;
  private stepsThisFrame = 0;
  private stepsLastFrame = 0;

  public readonly console: DebugConsoleApi;

  constructor(private readonly ctx: DebugContext) {
    this.perf = new PerfProbe(ctx);
    ctx.scene.addOverlay(this.overlay.group);
    window.addEventListener('keydown', this.onKeyDown);
    this.console = {
      physics: ctx.physics,
      scene: ctx.scene,
      seek: (beat: number) => {
        this.ring.length = 0;
        ctx.seek(beat);
      },
      events: () => this.ring.map((e) => ({ ...e })),
      toggleHitboxes: () => this.toggleHitboxes(),
      togglePause: () => this.togglePause(),
      perf: (seconds?: number) => this.perf.measure(seconds)
    };
  }

  private get timeScale(): number {
    return TIME_SCALES[this.scaleIdx];
  }

  // ---- hooks ------------------------------------------------------------------------------------
  public simDt(rawDt: number): number {
    if (!this.paused) return rawDt * this.timeScale;
    if (this.stepRequests > 0) {
      this.stepRequests--;
      return this.ctx.fixedDt;
    }
    return 0;
  }

  public onSteps(events: readonly SimEvent[], steps: number): void {
    this.stepsThisFrame += steps;
    if (events.length === 0) return;
    const beat = this.beat();
    for (const ev of events) {
      this.ring.push({ ...ev, beat });
      if (this.ring.length > EVENT_RING) this.ring.shift();
    }
  }

  public onFrame(rawDt: number): void {
    this.fps += (1 / rawDt - this.fps) * 0.08;
    this.stepsLastFrame = this.stepsThisFrame;
    this.stepsThisFrame = 0;

    const { physics } = this.ctx;
    this.overlay.update(physics.hero, this.ctx.chapter(), physics.musicTime);
    if (this.panel.visible) this.panel.setText(this.describe());
    this.panel.setBadge(
      this.panel.visible ? null : this.paused ? 'PAUSED' : this.timeScale !== 1 ? `${this.timeScale}×` : null
    );
  }

  public beginFrame(now: number): void {
    this.perf.beginFrame(now);
  }

  public endFrame(): void {
    this.perf.endFrame();
  }

  // ---- actions ----------------------------------------------------------------------------------
  private toggleHitboxes(): boolean {
    this.overlay.visible = !this.overlay.visible;
    return this.overlay.visible;
  }

  private togglePause(): boolean {
    this.paused = !this.paused;
    this.stepRequests = 0;
    return this.paused;
  }

  private stepOnce(): void {
    this.paused = true;
    this.stepRequests++;
  }

  private shiftScale(d: -1 | 1): void {
    this.scaleIdx = Math.max(0, Math.min(TIME_SCALES.length - 1, this.scaleIdx + d));
    console.info(`[debug] timescale ${this.timeScale}×`);
  }

  private copySeekUrl(): void {
    const url = new URL(window.location.href);
    url.search = `?era=${this.ctx.era()}&beat=${f2(this.beat())}`;
    const s = url.toString();
    console.info(`[debug] seek URL: ${s}`);
    void navigator.clipboard?.writeText(s).then(
      () => console.info('[debug] copied to clipboard'),
      (e: unknown) => console.warn('[debug] clipboard write failed', e)
    );
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || isTextEntry(e.target)) return;
    const once = !e.repeat;
    switch (e.code) {
      case 'KeyH':
        if (once) this.toggleHitboxes();
        break;
      case 'Backquote':
      case 'F1':
        if (once) this.panel.visible = !this.panel.visible;
        break;
      case 'KeyK':
      case 'Pause':
        if (once) this.togglePause();
        break;
      case 'Period':
        this.stepOnce();
        break;
      case 'BracketLeft':
        if (once) this.shiftScale(-1);
        break;
      case 'BracketRight':
        if (once) this.shiftScale(1);
        break;
      case 'KeyB':
        if (once) this.copySeekUrl();
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  // ---- readout ----------------------------------------------------------------------------------
  private beat(): number {
    return beatAt(this.ctx.physics.musicTime, this.ctx.chapter().meta.bpm);
  }

  private describe(): string {
    const { physics } = this.ctx;
    const ch = this.ctx.chapter();
    const h = physics.hero;
    const beat = this.beat();
    const bar = Math.floor(beat / 4) + 1;
    const beatInBar = Math.floor(beat - (bar - 1) * 4) + 1;

    // Phase of the nearest item at or behind the hero (LevelItem.phaseId, set by ChapterBuilder.phase()).
    let behind: (typeof ch.items)[number] | null = null;
    for (const it of ch.items) {
      if (it.x <= h.x && (!behind || it.x > behind.x)) behind = it;
    }
    const behindPhaseId = behind?.phaseId ?? null;
    const itemPhase = ch.phases.find((p) => p.id === behindPhaseId) ?? null;
    const beatPhase = ch.phases.find((p) => beat >= p.startBeat && beat <= p.endBeat) ?? null;

    const time = this.paused ? `PAUSED (${this.timeScale}×)` : `${this.timeScale}×`;
    const lines = [
      `LAL DEBUG  ${time}`,
      `ch ${ch.meta.id} ${ch.meta.title}   ui ${this.ctx.uiState()}`,
      `beat ${f2(beat)}  bar ${bar}:${beatInBar}  t ${physics.musicTime.toFixed(3)}s`,
      `item phase ${behindPhaseId ?? '-'}${itemPhase ? ` "${itemPhase.name}"` : ''}`,
      `beat phase ${beatPhase ? `${beatPhase.id} "${beatPhase.name}"` : '-'}`,
      `x ${f2(h.x)}  y ${f2(h.y)}  z ${f2(h.z)}  vy ${f2(h.vy)}  g ${h.gravityDir > 0 ? '+1' : '-1'}`,
      h.mirrorActive ? `twin y ${f2(h.twinY)}  vy ${f2(h.twinVy)}  delay ${h.twinDelayBeats}b` : '',
      [
        flag('wave', h.waveForm),
        flag('mirror', h.mirrorActive),
        flag('corridor', h.inCorridor3D),
        `bus ${h.busLayer}`,
        flag('alive', h.alive),
        flag('finished', h.finished)
      ].join(' '),
      `fps ${this.fps.toFixed(0)}  steps ${this.stepsLastFrame}  boxes ${this.overlay.visible ? this.overlay.drawnItems : 'off'}`,
      `events (beat):`,
      ...this.ring
        .slice()
        .reverse()
        .map((e) => `  ${e.beat.toFixed(2).padStart(7)} ${e.type}${e.detail ? ` ${e.detail}` : ''}`),
      `[H boxes  \` panel  K pause  . step  [ ] speed  B url]`
    ];
    return lines.filter((l) => l !== '').join('\n');
  }
}

export function createDebugTools(ctx: DebugContext): DebugHooks {
  return new DebugTools(ctx);
}
