/**
 * Headless chapter simulator core: steps PhysicsEngine at 120 Hz exactly like src/main.ts
 * (one FrameInput per fixed step; "pressed" flags last one step), feeding a scripted route.
 */
import { emptyFrameInput } from '../src/core/InputManager';
import { PhysicsEngine } from '../src/core/PhysicsEngine';
import { resetChapterRuntimeState } from '../src/chapters/ChapterBuilder';
import type { CheckpointState, CompiledChapter, SimEvent } from '../src/core/types';
import type { RouteStep } from './routes/types';
import { RouteFeeder } from './route-feeder';

export const FIXED_DT = 1 / 120;

export interface SimOptions {
  trace?: boolean;
  /** Log every hero jump / land / gate / qualia event too (default true). */
  verbose?: boolean;
  log?: (line: string) => void;
}

export interface SimResult {
  pass: boolean;
  qualia: number;
  totalQualia: number;
  beat: number;
  heroX: number;
  heroY: number;
  twinY: number;
  cause?: {
    who: 'hero' | 'twin';
    itemId: number | null;
    kind: string | null;
    detail: string | null;
    itemBeat: number | null;
  };
  timeout?: boolean;
  events: { beat: number; ev: SimEvent }[];
}

/**
 * One headless run of a chapter: a fresh PhysicsEngine fed by a RouteFeeder, stepped exactly like
 * src/main.ts (the route merges its presses for the step ending at musicTime + FIXED_DT). Shared by
 * runSim, route-search and the tests, so checkpoints and seeks behave the same everywhere.
 */
export class SimSession {
  public readonly engine: PhysicsEngine;
  public readonly feeder: RouteFeeder;
  /** Seconds per beat. */
  public readonly spb: number;

  constructor(
    public readonly chapter: CompiledChapter,
    route: RouteStep[],
    public readonly zenMode = false
  ) {
    this.spb = 60 / chapter.meta.bpm;
    resetChapterRuntimeState(chapter);
    this.engine = new PhysicsEngine(zenMode);
    this.engine.reset(zenMode);
    this.feeder = new RouteFeeder(route, chapter.meta.bpm);
  }

  /** Current music beat. */
  public get beat(): number {
    return this.engine.musicTime / this.spb;
  }

  /** The hero collapsed or reached the exit: stepping further does nothing useful. */
  public get done(): boolean {
    return !this.engine.hero.alive || this.engine.hero.finished;
  }

  /** One fixed step; the step's events are appended to `events`. */
  public step(events: SimEvent[] = []): SimEvent[] {
    const input = emptyFrameInput();
    this.feeder.apply(this.engine.musicTime + FIXED_DT, input);
    this.engine.step(FIXED_DT, this.chapter, input, events);
    return events;
  }

  /** Steps until music time reaches `beat` (or the run ends). */
  public stepTo(beat: number): void {
    const endTime = beat * this.spb;
    while (this.engine.musicTime < endTime - 1e-8 && !this.done) this.step();
  }

  public checkpoint(): CheckpointState {
    return this.engine.captureCheckpoint(this.chapter);
  }

  /** Resume from `checkpoint` (or restart the chapter without one), exactly as a practice retry does. */
  public restore(checkpoint?: CheckpointState): void {
    resetChapterRuntimeState(this.chapter, checkpoint);
    this.engine.reset(this.zenMode, checkpoint);
    this.feeder.seek(this.engine.musicTime);
  }
}

const f2 = (n: number): string => n.toFixed(2);

export function runSim(
  chapter: CompiledChapter,
  route: RouteStep[],
  opts: SimOptions = {},
  /** Continue this session (e.g. one restored from a checkpoint) instead of starting a fresh run. */
  session: SimSession = new SimSession(chapter, route)
): SimResult {
  const log = opts.log ?? ((l: string) => console.log(l));
  const verbose = opts.verbose ?? true;
  const spb = session.spb;
  const beatX = chapter.meta.baseSpeed * spb;
  const physics = session.engine;

  let lastTraceBeat = -1;
  const allEvents: { beat: number; ev: SimEvent }[] = [];
  const maxTime = (chapter.totalBeats + 16) * spb;

  while (true) {
    const events = session.step();
    const beat = physics.musicTime / spb;

    for (const ev of events) {
      allEvents.push({ beat, ev });
      const at = `  [beat ${f2(beat).padStart(6)}]`;
      switch (ev.type) {
        case 'twin_jump':
          log(`${at} twin_jump        x=${f2(ev.x)}`);
          break;
        case 'collapse':
        case 'shield_absorb':
        case 'chapter_complete':
          break;
        case 'jump':
        case 'land':
        case 'relay':
        case 'capacitor':
        case 'gate':
        case 'iris_pass':
        case 'qualia':
        case 'trace_contact':
        case 'phase_shift':
        case 'lane_switch':
        case 'chrono_enter':
        case 'chrono_release':
        case 'membrane_shatter':
        case 'singularity_pass':
        case 'surrender_pass':
          if (verbose) {
            const d = ev.detail ? ` ${ev.detail}` : '';
            log(`${at} ${ev.type.padEnd(16)} x=${f2(ev.x)} y=${f2(ev.y)}${d}`);
          }
      }
    }

    if (opts.trace && Math.floor(beat) > lastTraceBeat) {
      lastTraceBeat = Math.floor(beat);
      const hh = physics.hero;
      log(
        `  trace beat ${String(lastTraceBeat).padStart(4)}  x=${f2(hh.x).padStart(7)}  y=${f2(hh.y).padStart(5)}` +
          `  twinY=${f2(hh.twinY).padStart(5)}  ${hh.waveForm ? 'wave' : 'particle'}` +
          `${hh.grounded ? ' grounded' : ''}${hh.mirrorActive ? ` mirror(d=${hh.twinDelayBeats})` : ''}`
      );
    }

    const hh = physics.hero;
    const base = {
      qualia: hh.qualiaCollected,
      totalQualia: chapter.totalQualia,
      beat,
      heroX: hh.x,
      heroY: hh.y,
      twinY: hh.twinY,
      events: allEvents
    };

    if (!hh.alive) {
      const c = physics.lastCollapse;
      const item = c?.item ?? null;
      return {
        ...base,
        pass: false,
        cause: {
          who: c?.who ?? 'hero',
          itemId: item ? item.id : null,
          kind: item ? item.kind : null,
          detail: item
            ? item.gateKind ??
              (item.mirror === 'bottom' ? 'mirror:bottom' : null) ??
              item.corridorKind ??
              null
            : null,
          itemBeat: item ? item.x / beatX : null
        }
      };
    }
    if (hh.finished) return { ...base, pass: true };
    if (physics.musicTime > maxTime) return { ...base, pass: false, timeout: true };
  }
}

export function formatResult(r: SimResult): string {
  if (r.pass) return `PASS  qualia ${r.qualia}/${r.totalQualia}  (finished at beat ${f2(r.beat)})`;
  const where = `beat ${f2(r.beat)}  hero x=${f2(r.heroX)} y=${f2(r.heroY)}  twinY=${f2(r.twinY)}`;
  if (r.timeout) return `FAIL  timeout  ${where}`;
  const c = r.cause!;
  const item =
    c.itemId !== null
      ? `item #${c.itemId} ${c.kind}${c.detail ? ` (${c.detail})` : ''} @ beat ${f2(c.itemBeat ?? 0)}`
      : 'unknown item';
  return `FAIL  ${where}\n      cause: ${c.who.toUpperCase()} hit ${item}  [qualia ${r.qualia}/${r.totalQualia}]`;
}
