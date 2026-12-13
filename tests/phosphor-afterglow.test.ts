import { describe, expect, it } from 'vitest';
import {
  AFTERGLOW_COPIES,
  AFTERGLOW_PEAK,
  AFTERGLOW_TAIL,
  afterglowStrength,
  PhosphorHistory,
  SAMPLE_FIELDS
} from '../src/render/PhosphorAfterglow';

const out = new Float64Array(SAMPLE_FIELDS);

/** Feed a hero moving at `speed` units/s for one second at `hz`; return the pose `age` s behind the last sample. */
function trailAt(hz: number, speed: number, age: number): number {
  const h = new PhosphorHistory();
  for (let i = 0; i <= hz; i++) {
    const t = i / hz;
    h.push(t, speed * t, 0, 0, 1, 1);
  }
  h.sample(age, out);
  return out[0];
}

describe('PhosphorHistory (Chapter I afterglow)', () => {
  it('places an echo the same distance behind the hero at any refresh rate', () => {
    for (const hz of [60, 120, 144, 240]) {
      for (const age of [0.02, 0.04, 0.06, 0.08]) {
        expect(9.6 - trailAt(hz, 9.6, age)).toBeCloseTo(9.6 * age, 9);
      }
    }
  });

  it('clamps to the oldest sample right after a reset (echoes start on the hero)', () => {
    const h = new PhosphorHistory();
    h.push(5, 10, 2, 0, 1, 1);
    h.sample(0.08, out);
    expect(out[0]).toBe(10);
    h.push(5 + 1 / 120, 10.08, 2, 0, 1, 1);
    h.sample(0.08, out);
    expect(out[0]).toBe(10);
  });

  it('drops the history on a teleport, a clock jump, a clock rewind or a move without time', () => {
    const cases: [number, number][] = [
      [0.5 + 1 / 120, 40], // respawn / seek far away
      [0.9, 5.05], // music clock gap (seek)
      [0.1, 5.05], // clock went backwards (restart / checkpoint)
      [0.5, 5.3] // moved while the clock stood still
    ];
    for (const [t, x] of cases) {
      const h = new PhosphorHistory();
      for (let i = 0; i <= 60; i++) h.push(i / 120, i * 0.08, 0, 0, 1, 1);
      // Hero at x = 4.8 at t = 0.5.
      h.push(t, x, 0, 0, 1, 1);
      expect(h.size).toBe(1);
      h.sample(0.04, out);
      expect(out[0]).toBe(x);
    }
  });

  it('keeps the trail while paused (same instant, same place)', () => {
    const h = new PhosphorHistory();
    for (let i = 0; i <= 60; i++) h.push(i / 120, i * 0.08, 0, 0, 1, 1);
    const before = h.size;
    for (let i = 0; i < 10; i++) h.push(0.5, 4.8, 0, 0, 1, 1);
    expect(h.size).toBe(before);
    h.sample(0.04, out);
    expect(out[0]).toBeCloseTo(4.8 - 9.6 * 0.04, 9);
  });

  it('interpolates every field, scale included', () => {
    const h = new PhosphorHistory();
    h.push(0, 0, 0, 0, 1, 1);
    h.push(0.1, 1, 2, -0.5, 1.2, 0.8);
    h.sample(0.025, out);
    expect([...out].map(v => +v.toFixed(6))).toEqual([0.75, 1.5, -0.375, 1.15, 0.85]);
  });

  it('fades the copies steadily from the peak to the tail', () => {
    expect(afterglowStrength(0)).toBeCloseTo(AFTERGLOW_PEAK, 12);
    expect(afterglowStrength(AFTERGLOW_COPIES - 1)).toBeCloseTo(AFTERGLOW_TAIL, 12);
    for (let i = 1; i < AFTERGLOW_COPIES; i++) {
      const ratio = afterglowStrength(i) / afterglowStrength(i - 1);
      expect(ratio).toBeLessThan(1);
      expect(ratio).toBeCloseTo(afterglowStrength(1) / afterglowStrength(0), 12);
    }
  });
});
