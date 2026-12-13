import { describe, expect, it } from 'vitest';
import { RouteFeeder } from '../scripts/route-feeder';
import { route } from '../scripts/routes/afterimage';
import { FIXED_DT, runSim } from '../scripts/sim-core';
import { resetChapterRuntimeState } from '../src/chapters/ChapterBuilder';
import { buildChapter0, ECHO_BEATS } from '../src/chapters/ch0_afterimage';
import { PhysicsEngine } from '../src/core/PhysicsEngine';

const play = (steps: typeof route) => runSim(buildChapter0(), steps, { verbose: false, log: () => {} });

describe('the afterimage', () => {
  it('replays the actual takeoff time, including jumps between beats', () => {
    const run = play(route.map(step => step.beat === 8 ? { ...step, beat: 8.25 } : step));
    expect(run.pass).toBe(true);
    expect(run.events.find(({ ev }) => ev.type === 'twin_jump')?.beat).toBeCloseTo(8.25 + ECHO_BEATS);
  });

  it('pays out the optional note twice and leaves the route open without it', () => {
    const run = play(route.filter(step => step.beat !== 16));
    expect(run.pass).toBe(true);
    expect(run.qualia).toBe(1);
    expect(run.events.filter(({ ev }) => ev.type === 'qualia')[0].beat).toBeGreaterThan(76);
  });

  it('preserves the airborne twin and its upcoming notes across repeated practice retries', () => {
    const chapter = buildChapter0();
    const engine = new PhysicsEngine();
    const feeder = new RouteFeeder(route, chapter.meta.bpm);
    const advance = (beat: number) => {
      while (engine.musicTime * 2 < beat - 1e-8 && engine.hero.alive && !engine.hero.finished) {
        const input = {
          primaryHeld: false, primaryPressed: false, secondaryHeld: false, secondaryPressed: false,
          menuPressed: false, togglePracticePressed: false, restartPressed: false,
          dropCheckpointPressed: false, removeCheckpointPressed: false
        };
        feeder.apply(engine.musicTime + FIXED_DT, input);
        engine.step(FIXED_DT, chapter, input, []);
      }
    };
    advance(24.4);
    const checkpoint = engine.captureCheckpoint();
    expect(checkpoint.twinY).toBeGreaterThan(0);
    for (let retry = 0; retry < 2; retry++) {
      resetChapterRuntimeState(chapter, checkpoint);
      engine.reset(false, checkpoint);
      feeder.seek(checkpoint.musicTime);
      advance(chapter.totalBeats);
      expect(engine.hero.finished).toBe(true);
      expect(checkpoint.twinPendingJumps).toHaveLength(4);
    }
  });

  it('requires each of the four closing rises and the releases between them', () => {
    const closing = route.filter(step => step.beat >= 88);
    expect(closing).toHaveLength(4);
    for (const note of closing) {
      expect(play(route.filter(s => s !== note)).pass).toBe(false);
    }
    expect(play([...route.filter(s => s.beat < 88), { beat: 89, action: 'jump', hold: 15 }]).pass).toBe(false);
  });

  it.each([-0.15, 0.15])('tolerates a %f beat variation in each press or wave length', delta => {
    for (const note of route) {
      for (const key of note.hold ? ['beat', 'hold'] as const : ['beat'] as const) {
        const result = play(route.map(s => s === note ? { ...s, [key]: s[key]! + delta } : s));
        expect(result.pass, `${key} at beat ${note.beat}`).toBe(true);
      }
    }
  });
});
