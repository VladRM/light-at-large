import { describe, expect, it } from 'vitest';
import { formatResult } from '../scripts/sim-core';
import { CHAPTERS, EXPECTED_QUALIA, serialiseRun, simChapter } from './sim-harness';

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
