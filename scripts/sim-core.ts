/**
 * Headless chapter simulator core: steps PhysicsEngine at 120 Hz exactly like src/main.ts
 * (one FrameInput per fixed step; "pressed" flags last one step), feeding a scripted route.
 */
import type { FrameInput } from '../src/core/InputManager';
import { PhysicsEngine } from '../src/core/PhysicsEngine';
import { resetChapterRuntimeState } from '../src/chapters/ChapterBuilder';
import type { CompiledChapter, SimEvent } from '../src/core/types';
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

function emptyInput(): FrameInput {
  return {
    primaryHeld: false,
    primaryPressed: false,
    secondaryHeld: false,
    secondaryPressed: false,
    laneLeftPressed: false,
    laneRightPressed: false,
    dropCheckpointPressed: false,
    removeCheckpointPressed: false,
    togglePracticePressed: false,
    restartPressed: false,
    menuPressed: false
  };
}

const f2 = (n: number): string => n.toFixed(2);

export function runSim(chapter: CompiledChapter, route: RouteStep[], opts: SimOptions = {}): SimResult {
  const log = opts.log ?? ((l: string) => console.log(l));
  const verbose = opts.verbose ?? true;
  const spb = 60 / chapter.meta.bpm;
  const beatX = chapter.meta.baseSpeed * spb;

  resetChapterRuntimeState(chapter);
  const physics = new PhysicsEngine(false);
  physics.reset(false);

  const feeder = new RouteFeeder(route, chapter.meta.bpm);
  let lastTraceBeat = -1;
  const allEvents: { beat: number; ev: SimEvent }[] = [];
  const maxTime = (chapter.totalBeats + 16) * spb;

  while (true) {
    const h = physics.hero;
    const input = emptyInput();
    const stepEnd = physics.musicTime + FIXED_DT * h.timeScale;

    feeder.apply(stepEnd, input);

    const events: SimEvent[] = [];
    physics.step(FIXED_DT, chapter, input, events);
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
