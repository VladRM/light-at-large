import { describe, expect, it } from 'vitest';
import { veilOutroGain } from '../src/audio/SynthEngine';

describe('veilOutroGain', () => {
  it('is full before the fade starts', () => {
    expect(veilOutroGain(0)).toBe(1);
    expect(veilOutroGain(84)).toBe(1);
  });

  it('decreases monotonically through the fade', () => {
    let prev = veilOutroGain(84);
    for (let b = 84.25; b <= 92; b += 0.25) {
      const g = veilOutroGain(b);
      expect(g).toBeLessThanOrEqual(prev);
      prev = g;
    }
    expect(veilOutroGain(88)).toBeGreaterThan(0.1);
    expect(veilOutroGain(88)).toBeLessThan(0.9);
  });

  it('is silent by the chapter exit', () => {
    expect(veilOutroGain(91.5)).toBe(0);
    expect(veilOutroGain(91.84)).toBe(0);
    expect(veilOutroGain(100)).toBe(0);
  });
});
