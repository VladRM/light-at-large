import { describe, expect, it } from 'vitest';
import { createInitialHero } from '../src/core/PhysicsEngine';
import { CRT_HERO_HOLD_HZ, HeroRenderInterpolation } from '../src/render/HeroRenderInterpolation';

const STEP = 1 / 120;

describe('HeroRenderInterpolation', () => {
  it('draws lerp(previous, current, alpha) and restores the exact physics values', () => {
    const h = createInitialHero(false);
    const interp = new HeroRenderInterpolation();
    h.x = 10;
    h.rotation = 1;
    interp.capture(h, 2);
    h.x = 10.1;
    h.rotation = 1.2;
    const music = interp.apply(h, 2 + STEP, 0.5, 1 / 60, true, false);
    expect(h.x).toBeCloseTo(10.05, 10);
    expect(h.rotation).toBeCloseTo(1.1, 10);
    expect(music).toBeCloseTo(2 + STEP / 2, 10);
    interp.restore(h);
    expect(h.x).toBe(10.1);
    expect(h.rotation).toBe(1.2);
  });

  it('draws the physics pose when inactive, invalidated or after a teleport', () => {
    const h = createInitialHero(false);
    const interp = new HeroRenderInterpolation();
    h.x = 1;
    interp.capture(h, 0);
    h.x = 1.1;
    interp.apply(h, STEP, 0.5, 1 / 60, false, false);
    expect(h.x).toBe(1.1);
    interp.restore(h);

    interp.invalidate();
    interp.apply(h, STEP, 0.5, 1 / 60, true, false);
    expect(h.x).toBe(1.1);
    interp.restore(h);

    interp.capture(h, 0);
    h.x = 40;
    interp.apply(h, STEP, 0.5, 1 / 60, true, false);
    expect(h.x).toBe(40);
    interp.restore(h);
    expect(h.x).toBe(40);
  });

  it('holds the Chapter I pose with the same jump size at any refresh rate', () => {
    const speed = 9;
    const run = (hz: number): number[] => {
      const h = createInitialHero(false);
      const interp = new HeroRenderInterpolation();
      const drawn: number[] = [];
      const dt = 1 / hz;
      for (let i = 0; i <= hz; i++) {
        h.x = speed * i * dt;
        interp.apply(h, 0, 0, dt, true, true);
        drawn.push(h.x);
        interp.restore(h);
      }
      return [...new Set(drawn)];
    };
    for (const hz of [60, 120, 144]) {
      const held = run(hz);
      // One second of real time → about CRT_HERO_HOLD_HZ distinct poses (+ the initial one).
      expect(Math.abs(held.length - (CRT_HERO_HOLD_HZ + 1))).toBeLessThanOrEqual(1);
      for (let i = 1; i < held.length; i++) {
        expect(held[i] - held[i - 1]).toBeCloseTo(speed / CRT_HERO_HOLD_HZ, 1);
      }
    }
  });
});
