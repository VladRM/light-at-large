/**
 * Shared helpers for the headless-sim tests: the committed reference routes, and a compact,
 * deterministic text serialisation of a sim run (the golden "event log").
 */
import { CAMPAIGN, compileChapter } from '../src/chapters';
import type { EraId } from '../src/core/types';
import type { FrameInput } from '../src/core/InputManager';
import type { PhysicsEngine } from '../src/core/PhysicsEngine';
import type { RouteFeeder } from '../scripts/route-feeder';
import { FIXED_DT, runSim, type SimResult } from '../scripts/sim-core';
import type { RouteStep } from '../scripts/routes/types';
import { route as ch0 } from '../scripts/routes/ch0';
import { route as ch1 } from '../scripts/routes/ch1';
import { route as ch2 } from '../scripts/routes/ch2';
import { route as ch3 } from '../scripts/routes/ch3';
import { route as ch4 } from '../scripts/routes/ch4';
import { route as ch5 } from '../scripts/routes/ch5';
import { route as ch6 } from '../scripts/routes/ch6';
import { route as ch7 } from '../scripts/routes/ch7';

export const CHAPTERS = CAMPAIGN;

export const ROUTES: Record<EraId, RouteStep[]> = { 0: ch0, 1: ch1, 2: ch2, 3: ch3, 4: ch4, 5: ch5, 6: ch6, 7: ch7 };

/** Qualia each reference route is expected to collect. */
export const EXPECTED_QUALIA: Record<EraId, number> = { 0: 3, 1: 5, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3 };

/** Builds a fresh chapter and runs its reference route silently. */
export function simChapter(n: EraId): SimResult {
  return runSim(compileChapter(n), ROUTES[n], { verbose: false, log: () => {} });
}

const r = (v: number, dp: number): string => {
  const s = v.toFixed(dp);
  return s === `-${(0).toFixed(dp)}` ? (0).toFixed(dp) : s; // normalise -0.000
};

/**
 * One line per SimEvent (`beat type detail y`) followed by a final-state summary. Beats are
 * rounded to 3 decimals, positions to 2, so the log pins behaviour without being brittle to
 * last-bit float noise.
 */
export function serialiseRun(res: SimResult): string {
  const lines = res.events.map(({ beat, ev }) => {
    const detail = ev.detail ? ` ${ev.detail}` : '';
    return `${r(beat, 3).padStart(8)} ${ev.type}${detail} y=${r(ev.y, 2)}`;
  });
  lines.push('--');
  lines.push(`result ${res.pass ? 'PASS' : res.timeout ? 'TIMEOUT' : 'FAIL'}`);
  lines.push(`qualia ${res.qualia}/${res.totalQualia}`);
  lines.push(`beat ${r(res.beat, 3)}`);
  lines.push(`hero x=${r(res.heroX, 3)} y=${r(res.heroY, 3)} twinY=${r(res.twinY, 3)}`);
  if (res.cause) {
    const c = res.cause;
    lines.push(`cause ${c.who} item=${c.itemId ?? '-'} ${c.kind ?? '-'} ${c.detail ?? '-'}`);
  }
  return lines.join('\n') + '\n';
}

export function stepTo(
  beat: number,
  chapter: ReturnType<typeof compileChapter>,
  engine: PhysicsEngine,
  feeder: RouteFeeder
): void {
  const endTime = beat * (60 / chapter.meta.bpm);
  while (engine.musicTime < endTime - 1e-8 && engine.hero.alive && !engine.hero.finished) {
    const input: FrameInput = {
      primaryHeld: false,
      primaryPressed: false,
      secondaryHeld: false,
      secondaryPressed: false,
      dropCheckpointPressed: false,
      removeCheckpointPressed: false,
      togglePracticePressed: false,
      restartPressed: false,
      menuPressed: false
    };
    feeder.apply(engine.musicTime + FIXED_DT, input);
    engine.step(FIXED_DT, chapter, input, []);
  }
}
