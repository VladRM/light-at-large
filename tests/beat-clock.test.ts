import { describe, expect, it } from 'vitest';
import { BeatClock, beatAt } from '../src/core/BeatClock';

/** 120 bpm: one beat = 0.5 s, one 16th step = 0.125 s. */
const STEP = 0.125;

describe('BeatClock', () => {
  it('emits each crossed 16th step once, in order', () => {
    const c = new BeatClock(120);
    expect([...c.update(0)]).toEqual([0]);
    expect([...c.update(0.01)]).toEqual([]);
    expect([...c.update(STEP)]).toEqual([1]);
    expect([...c.update(STEP * 3 + 0.001)]).toEqual([2, 3]);
    expect(c.stepIndex).toBe(3);
  });

  it('reports beat and phase like beatAt', () => {
    const c = new BeatClock(137);
    c.update(3.21);
    expect(c.currentBeat).toBe(beatAt(3.21, 137));
    expect(c.beatPhase).toBeCloseTo(c.currentBeat - Math.floor(c.currentBeat), 12);
    expect([...c.update(-1)]).toEqual([0]); // negative time clamps to 0: a rewind to the first step
    expect(c.currentBeat).toBe(0);
  });

  it('caps a long jump at 4 steps and skips the rest', () => {
    const c = new BeatClock(120);
    c.update(0);
    expect([...c.update(STEP * 10 + 0.001)]).toEqual([1, 2, 3, 4]);
    expect(c.stepIndex).toBe(10);
    expect([...c.update(STEP * 11 + 0.001)]).toEqual([11]);
  });

  it('re-emits the step under the time after a rewind', () => {
    const c = new BeatClock(120);
    c.update(0);
    c.update(STEP * 8 + 0.001);
    expect([...c.update(STEP * 5 + 0.001)]).toEqual([5]);
    expect([...c.update(STEP * 6 + 0.001)]).toEqual([6]);
  });

  it('after reset, an update to a checkpoint time emits only up to 4 steps from the start', () => {
    const c = new BeatClock(120);
    c.update(STEP * 20);
    c.reset();
    expect([...c.update(STEP * 40 + 0.001)]).toEqual([0, 1, 2, 3]);
    expect(c.stepIndex).toBe(40);
  });

  it('reuses its output array', () => {
    const c = new BeatClock(120);
    const a = c.update(0);
    const b = c.update(STEP);
    expect(a).toBe(b);
  });
});

describe('beatAt', () => {
  it('matches the clock for a few tempos', () => {
    for (const bpm of [100, 118, 120, 128, 137, 142]) {
      expect(beatAt(60 / bpm, bpm)).toBeCloseTo(1, 12);
      expect(beatAt(0, bpm)).toBe(0);
    }
  });
});
