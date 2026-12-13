import { describe, expect, it } from 'vitest';
import { CAMPAIGN, CHAPTER_CATALOG, compileChapter } from '../src/chapters';
import { SEALS } from '../src/core/palimpsest';
import { runSim } from '../scripts/sim-core';
import type { RouteStep } from '../scripts/routes/types';
import { ROUTES } from './sim-harness';

const route = ROUTES[7];
const run = (steps: RouteStep[]) => runSim(compileChapter(7), steps, { verbose: false, log: () => {} });

describe('The Palimpsest', () => {
  it('places both new standard chapters in the walk, including era zero', () => {
    expect(CAMPAIGN.map(id => CHAPTER_CATALOG[id].title)).toEqual([
      'THE PINHOLE', 'DUALITY', 'THE INTERFACE', 'THE RETINA',
      'THE PALIMPSEST', 'THE VEIL', 'THE AFTERIMAGE', 'MIND AT LARGE'
    ]);
  });

  it('accepts a blank first phrase and plays all five notes and three releases once', () => {
    const result = run(route.filter(s => s.beat >= 22));
    expect(result.pass).toBe(true);
    expect(result.qualia).toBe(2);
    expect(result.events.filter(({ ev }) => ev.detail === 'unlock')).toHaveLength(5);
    expect(result.events.filter(({ ev }) => ev.detail === 'release')).toHaveLength(3);
  });

  it.each([47, 52])('cannot substitute a live jump for a missing jump at beat %i', beat => {
    const steps = route.filter(s => s.beat !== beat);
    steps.push({ beat: beat + 16, action: 'jump' });
    const result = run(steps.sort((a, b) => a.beat - b.beat));
    expect(result.events.at(-1)?.ev.detail).toBe('missed_note');
    expect(result.beat).toBeCloseTo(beat + 17.6, 1);
  });

  it('checks the rest on playback even when the live player is jumping over a shard', () => {
    const steps: RouteStep[] = [...route, { beat: 49.3, action: 'jump' }];
    const result = run(steps.sort((a, b) => a.beat - b.beat));
    expect(result.events.at(-1)?.ev.detail).toBe('missed_note');
    expect(result.beat).toBeCloseTo(66.9, 1);
  });

  it.each(SEALS.map((seal, i) => [i, seal] as const))('requires a separate release for seal %i at beat %f', (i, seal) => {
    const release = route.filter(s => s.action === 'secondary')[i];
    const result = run(route.filter(s => s !== release));
    expect(result.events.at(-1)?.ev.detail).toBe('sealed_page');
    expect(result.beat).toBeCloseTo(seal, 1);
  });

  it('speeds up only after the last page is released, and lasts 50 to 60 seconds', () => {
    const result = run(route);
    const lastRelease = result.events.filter(({ ev }) => ev.detail === 'release').at(-1)!;
    const overclock = result.events.find(({ ev }) => ev.type === 'gate' && ev.detail === 'overclock')!;
    expect(lastRelease.beat).toBeLessThan(overclock.beat);
    expect(overclock.beat).toBeGreaterThan(SEALS[SEALS.length - 1]);
    const seconds = result.beat * 60 / compileChapter(7).meta.bpm;
    expect(seconds).toBeGreaterThanOrEqual(50);
    expect(seconds).toBeLessThanOrEqual(60);
  });

  it('needs every jump of the final run', () => {
    for (const step of route.filter(s => s.action === 'jump' && s.beat > SEALS[SEALS.length - 1])) {
      const result = run(route.filter(s => s !== step));
      expect(result.pass, 'Without the jump at beat ' + step.beat).toBe(false);
    }
  });

  it.each([-0.15, 0.15])('allows each input to move by %f beats', delta => {
    for (const step of route) {
      const result = run(route.map(s => s === step ? { ...s, beat: s.beat + delta } : s));
      expect(result.pass, 'Input at beat ' + step.beat).toBe(true);
    }
  });
});
