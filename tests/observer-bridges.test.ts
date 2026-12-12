import { describe, expect, it } from 'vitest';
import { compileChapter } from '../src/chapters';
import { resetChapterRuntimeState } from '../src/chapters/ChapterBuilder';
import type { FrameInput } from '../src/core/InputManager';
import { PhysicsEngine, getItemY } from '../src/core/PhysicsEngine';
import { route } from '../scripts/routes/ch6';
import { RouteFeeder } from '../scripts/route-feeder';
import { FIXED_DT, formatResult, runSim } from '../scripts/sim-core';

const quiet = { verbose: false, log: () => {} };

function stepTo(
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

describe('Chapter 6 Observer Bridges', () => {
  it('requires a climb past the first knot even if the player shifts correctly', () => {
    const coast = route.filter((step) => step.beat !== 43.8 || step.action !== 'jump');
    const result = runSim(compileChapter(6), coast, quiet);
    expect(result.pass).toBe(false);
    expect(result.cause).toMatchObject({ who: 'hero', kind: 'hazard' });
    expect(result.cause?.itemBeat).toBeCloseTo(45.2);
  });

  it('lands at a different height when the player starts the first climb earlier', () => {
    const early = route.map((step) => step.beat === 43.8 && step.action === 'jump' ? { ...step, beat: 43.65 } : step);
    const normal = runSim(compileChapter(6), route, quiet);
    const alternate = runSim(compileChapter(6), early, quiet);
    const firstBridgeLanding = (result: typeof normal) =>
      result.events.find(({ beat, ev }) => beat > 58.8 && beat < 59.7 && ev.type === 'land')?.ev.y;
    expect(alternate.pass, formatResult(alternate)).toBe(true);
    expect(alternate.qualia).toBe(3);
    expect(firstBridgeLanding(alternate)).toBeGreaterThan(firstBridgeLanding(normal)!);
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7])('keeps the fixed route playable at height extremes %i', (mask) => {
    const chapter = compileChapter(6);
    for (const item of chapter.items) {
      if (item.observerBridge === undefined) continue;
      item.y += mask & (1 << item.observerBridge) ? 0.3 : -0.3;
      delete item.observerBridge;
    }
    const result = runSim(chapter, route, quiet);
    expect(result.pass, formatResult(result)).toBe(true);
    expect(result.qualia).toBe(3);
  });

  it('restores a partial recording and preserves frozen bridge heights on a practice retry', () => {
    const chapter = compileChapter(6);
    const engine = new PhysicsEngine();
    const feeder = new RouteFeeder(route, chapter.meta.bpm);
    stepTo(45.5, chapter, engine, feeder);
    const midFlight = engine.captureCheckpoint();
    stepTo(55.8, chapter, engine, feeder);
    const afterDetector = engine.captureCheckpoint();
    const bridges = chapter.items.filter((item) => item.observerBridge !== undefined);
    const topHeights = () => bridges.map((item) => getItemY(item, engine.musicTime, engine.hero.observerTrace) + item.h);
    const frozenHeights = topHeights();
    expect(afterDetector.observerTrace?.observedAt).toBeGreaterThan(0);
    expect(midFlight.observerTrace?.heights.length).toBeLessThan(afterDetector.observerTrace!.heights.length);

    resetChapterRuntimeState(chapter, midFlight);
    engine.reset(false, midFlight);
    feeder.seek(engine.musicTime);
    stepTo(55.8, chapter, engine, feeder);
    expect(engine.hero.observerTrace).toEqual(afterDetector.observerTrace);
    expect(topHeights()).toEqual(frozenHeights);

    resetChapterRuntimeState(chapter, afterDetector);
    engine.reset(false, afterDetector);
    feeder.seek(engine.musicTime);
    stepTo(67, chapter, engine, feeder);
    expect(engine.hero.alive).toBe(true);
    expect(topHeights()).toEqual(frozenHeights);

    engine.reset(false);
    expect(engine.hero.observerTrace).toBeNull();
  });
});
