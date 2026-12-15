import { describe, expect, it } from 'vitest';
import { CAMPAIGN, compileChapter } from '../src/chapters';
import type { CheckpointState, HeroState, SimEvent } from '../src/core/types';
import { SimSession } from '../scripts/sim-core';
import { routeSlug } from '../scripts/routes';
import { ROUTES } from './sim-harness';

/** Capture a checkpoint every this many fixed steps (prime, so captures drift across beat phases). */
const CHECKPOINT_EVERY = 37;

interface LoggedEvent {
  step: number;
  ev: SimEvent;
}

function runToEnd(session: SimSession, firstStep: number, onStep?: (step: number) => void): LoggedEvent[] {
  const log: LoggedEvent[] = [];
  for (let step = firstStep; !session.done; step++) {
    for (const ev of session.step()) log.push({ step, ev });
    onStep?.(step);
  }
  return log;
}

describe.each(CAMPAIGN.map((era) => [routeSlug(era), era] as const))('checkpoint round trip: %s', (_slug, era) => {
  it(`resumes from a checkpoint every ${CHECKPOINT_EVERY} steps with an identical remaining run`, () => {
    // Reference run: the whole route, checkpointing as it goes.
    const original = new SimSession(compileChapter(era), ROUTES[era]);
    const checkpoints: { step: number; cp: CheckpointState }[] = [];
    const events = runToEnd(original, 0, (step) => {
      if ((step + 1) % CHECKPOINT_EVERY === 0 && !original.done) {
        checkpoints.push({ step, cp: original.checkpoint() });
      }
    });
    const finalHero: HeroState = original.engine.hero;
    expect(finalHero.finished).toBe(true);
    expect(checkpoints.length).toBeGreaterThan(50);

    // Every resume: a fresh engine and feeder, restored from the checkpoint, must replay the rest identically.
    const chapter = compileChapter(era);
    for (const { step, cp } of checkpoints) {
      const resumed = new SimSession(chapter, ROUTES[era]);
      resumed.restore(cp);
      const rest = runToEnd(resumed, step + 1);
      const expected = events.filter((e) => e.step > step);
      if (rest.length !== expected.length || JSON.stringify(rest) !== JSON.stringify(expected)) {
        expect(rest, `resumed after step ${step} (beat ${(cp.musicTime / original.spb).toFixed(3)})`).toEqual(expected);
      }
      expect(resumed.engine.hero, `final hero after resuming at step ${step}`).toEqual(finalHero);
      expect(resumed.engine.veilMembranesLeft).toBe(original.engine.veilMembranesLeft);
    }
  }, 60_000);
});
