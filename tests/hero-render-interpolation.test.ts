import { describe, expect, it } from 'vitest';
import { createInitialHero } from '../src/core/PhysicsEngine';
import { HeroRenderInterpolation } from '../src/render/HeroRenderInterpolation';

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
    const music = interp.apply(h, 2 + STEP, 0.5, true);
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
    interp.apply(h, STEP, 0.5, false);
    expect(h.x).toBe(1.1);
    interp.restore(h);

    interp.invalidate();
    interp.apply(h, STEP, 0.5, true);
    expect(h.x).toBe(1.1);
    interp.restore(h);

    interp.capture(h, 0);
    h.x = 40;
    interp.apply(h, STEP, 0.5, true);
    expect(h.x).toBe(40);
    interp.restore(h);
    expect(h.x).toBe(40);
  });

  it('moves the drawn hero in steps proportional to frame time at any refresh rate (no hold)', () => {
    const speed = 9;
    for (const hz of [60, 120, 144]) {
      const h = createInitialHero(false);
      const interp = new HeroRenderInterpolation();
      const frame = 1 / hz;
      let acc = 0;
      let music = 0;
      let last = NaN;
      for (let i = 0; i < hz; i++) {
        acc += frame;
        while (acc >= STEP) {
          interp.capture(h, music);
          music += STEP;
          h.x = speed * music;
          acc -= STEP;
        }
        interp.apply(h, music, acc / STEP, true);
        if (i > 2) expect(h.x - last).toBeCloseTo(speed * frame, 6);
        last = h.x;
        interp.restore(h);
      }
    }
  });
});
