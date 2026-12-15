import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLLAPSE_CRT, COLLAPSE_IRIS } from '../src/ui/PassageScreen';

/** PassageScreen reports the collapse durations to the state machine; they must match the CSS animations. */
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

function animationSeconds(selector: string, name: string): number {
  const at = css.indexOf(selector);
  expect(at, `${selector} in style.css`).toBeGreaterThanOrEqual(0);
  const block = css.slice(at, css.indexOf('}', at));
  const m = new RegExp(`animation:\\s*${name}\\s+([\\d.]+)s`).exec(block);
  expect(m, `${name} duration in ${selector}`).not.toBeNull();
  return Number(m![1]);
}

describe('passage collapse timings', () => {
  it('COLLAPSE_CRT matches the CRT power-off animation', () => {
    expect(animationSeconds("#game-canvas[data-pass='crt'] {", 'passCrtOff')).toBe(COLLAPSE_CRT);
  });
  it('COLLAPSE_IRIS matches the iris close and its ring', () => {
    expect(animationSeconds("#game-canvas[data-pass='iris'] {", 'passIrisClose')).toBe(COLLAPSE_IRIS);
    expect(animationSeconds('.passage.collapsing .pass-iris {', 'passIrisRing')).toBe(COLLAPSE_IRIS);
  });
});
