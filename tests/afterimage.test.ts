import { describe, expect, it } from 'vitest';
import { route } from '../scripts/routes/afterimage';
import { runSim, SimSession } from '../scripts/sim-core';
import { buildChapter0, ECHO_BEATS } from '../src/chapters/ch0_afterimage';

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
    const session = new SimSession(buildChapter0(), route);
    const { chapter, engine } = session;
    session.stepTo(24.4);
    const checkpoint = session.checkpoint();
    expect(checkpoint.twinY).toBeGreaterThan(0);
    for (let retry = 0; retry < 2; retry++) {
      session.restore(checkpoint);
      session.stepTo(chapter.totalBeats);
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
