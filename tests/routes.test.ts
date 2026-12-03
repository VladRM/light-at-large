import { describe, expect, it } from 'vitest';
import { compileChapter } from '../src/chapters';
import { formatResult, runSim, type SimResult } from '../scripts/sim-core';
import type { RouteStep } from '../scripts/routes/types';
import { CHAPTERS, EXPECTED_QUALIA, ROUTES, serialiseRun, simChapter } from './sim-harness';

describe.each(CHAPTERS)('chapter %i reference route', (n) => {
  it('passes the headless sim with the expected qualia', () => {
    const res = simChapter(n);
    expect(res.pass, formatResult(res)).toBe(true);
    expect(res.qualia).toBe(EXPECTED_QUALIA[n]);
  });

  it('matches the golden event log', async () => {
    // Regenerate (only for an intentional gameplay change): npx vitest run -u
    await expect(serialiseRun(simChapter(n))).toMatchFileSnapshot(`./__snapshots__/ch${n}.events.txt`);
  });

  it('is deterministic across runs', () => {
    expect(serialiseRun(simChapter(n))).toBe(serialiseRun(simChapter(n)));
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
