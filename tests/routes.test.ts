import { describe, expect, it } from 'vitest';
import { compileChapter } from '../src/chapters';
import { formatResult, runSim, type SimResult } from '../scripts/sim-core';
import type { RouteStep } from '../scripts/routes/types';
import { snapshotName } from '../scripts/routes';
import { CHAPTERS, EXPECTED_QUALIA, ROUTES, serialiseRun, simChapter } from './sim-harness';

describe.each(CHAPTERS)('chapter %i reference route', (n) => {
  it('passes the headless sim with the expected qualia', () => {
    const res = simChapter(n);
    expect(res.pass, formatResult(res)).toBe(true);
    expect(res.qualia).toBe(EXPECTED_QUALIA[n]);
  });

  it('matches the golden event log', async () => {
    // Regenerate (only for an intentional gameplay change): npx vitest run -u
    await expect(serialiseRun(simChapter(n))).toMatchFileSnapshot(`./__snapshots__/${snapshotName(n)}`);
  });

  it('is deterministic across runs', () => {
    expect(serialiseRun(simChapter(n))).toBe(serialiseRun(simChapter(n)));
  });
});

describe('chapter 1 pacing and alternate routes', () => {
  const practiceOrbTap = (s: RouteStep): boolean => s.beat === 13.25;
  const portalOrbTap = (s: RouteStep): boolean => s.beat === 63.9;
  const run = (steps: RouteStep[]): SimResult => runSim(compileChapter(1), steps, { verbose: false, log: () => {} });

  it('takes 40 to 50 seconds including the faster Overclock section', () => {
    const res = simChapter(1);
    const seconds = res.beat * (60 / compileChapter(1).meta.bpm);
    expect(seconds).toBeGreaterThanOrEqual(40);
    expect(seconds).toBeLessThanOrEqual(50);
  });

  it('lets the player miss the practice orb and land safely', () => {
    const res = run(ROUTES[1].filter((s) => !practiceOrbTap(s)));
    expect(res.pass, formatResult(res)).toBe(true);
    expect(res.qualia).toBe(EXPECTED_QUALIA[1] - 1);
  });

  it('lands the player in the pre-portal spike trap if they skip its orb', () => {
    const res = run(ROUTES[1].filter((s) => !portalOrbTap(s)));
    expect(res.pass).toBe(false);
    const lastBoost = res.events.filter(({ ev }) => ev.type === 'capacitor').at(-1);
    expect(lastBoost?.beat).toBeCloseTo(62.817);
    expect(res.cause?.kind).toBe('hazard');
    expect(res.cause?.itemBeat).toBeCloseTo(64.5);
    expect(res.events.some(({ ev }) => ev.detail === 'overclock')).toBe(false);
  });

  it.each([-0.25, 0.25])('allows the pre-portal orb press to shift by %f beats', (delta) => {
    const res = run(ROUTES[1].map((s) => (portalOrbTap(s) ? { ...s, beat: s.beat + delta } : s)));
    expect(res.pass, formatResult(res)).toBe(true);
    expect(res.events.some(({ ev }) => ev.type === 'gate' && ev.detail === 'overclock')).toBe(true);
  });

  it.each([-0.25, 0.25])('allows both jumps after Overclock to shift by %f beats', (delta) => {
    const res = run(ROUTES[1].map((s) => (s.beat === 67.9 || s.beat === 69.6 ? { ...s, beat: s.beat + delta } : s)));
    expect(res.pass, formatResult(res)).toBe(true);
    expect(res.qualia).toBe(EXPECTED_QUALIA[1]);
  });

  it('lets a player hold jump past the stair-top drop and miss only the bonus coin', () => {
    const res = run(ROUTES[1].map((s) => (s.beat === 16.75 ? { ...s, hold: 4.7 } : s)));
    expect(res.pass, formatResult(res)).toBe(true);
    expect(res.qualia).toBe(EXPECTED_QUALIA[1] - 1);
  });

  it('can finish with a floor jump after walking off the final shelf', () => {
    const res = run([...ROUTES[1].filter((s) => s.beat < 87.6), { beat: 89.3, action: 'jump' }]);
    expect(res.pass, formatResult(res)).toBe(true);
    expect(res.qualia).toBe(EXPECTED_QUALIA[1] - 1);
    expect(res.events.filter(({ ev }) => ev.type === 'relay')).toHaveLength(3);
  });
});

describe('chapter 5 Cosmic Eye (iris gate = invert_y portal)', () => {
  // The reference route's Eye inputs: SHIFT freeze from 57.4, jump at 57.8 (eye at beat 58.5).
  const isEyeShift = (s: RouteStep): boolean => s.action === 'secondary' && s.beat > 57 && s.beat < 58.5;
  const isEyeJump = (s: RouteStep): boolean => s.action === 'jump' && s.beat > 57 && s.beat < 58.5;
  const run = (keep: (s: RouteStep) => boolean, extra: RouteStep[] = []): SimResult =>
    runSim(
      compileChapter(5),
      [...ROUTES[5].filter(keep), ...extra].sort((a, b) => a.beat - b.beat),
      { verbose: false, log: () => {} }
    );
  const diesAtEye = (res: SimResult): void => {
    expect(res.pass, formatResult(res)).toBe(false);
    expect(res.cause?.kind).toBe('iris_gate');
    expect(res.cause?.detail).toBe('invert_y');
  };

  it('the reference route inverts gravity inside the pupil, before the iris_pass', () => {
    const evs = simChapter(5).events.map((e) => e.ev);
    const gate = evs.findIndex((e) => e.type === 'gate' && e.detail === 'invert_y');
    const pass = evs.findIndex((e) => e.type === 'iris_pass');
    expect(gate).toBeGreaterThanOrEqual(0);
    expect(pass).toBeGreaterThan(gate);
  });

  it('cannot be walked under', () => diesAtEye(run((s) => !isEyeShift(s) && !isEyeJump(s))));
  it('cannot be jumped through without SHIFT', () => diesAtEye(run((s) => !isEyeShift(s))));
  it('cannot be passed with SHIFT but no jump', () => diesAtEye(run((s) => !isEyeJump(s))));
  it('closes on a SHIFT released before the crossing', () =>
    diesAtEye(run((s) => !isEyeShift(s), [{ beat: 57.4, action: 'secondary', hold: 0.6 }])));
});
