import { describe, expect, it } from 'vitest';
import { ChapterBuilder } from '../src/chapters/ChapterBuilder';
import { CH1_META } from '../src/chapters/ch1_pinhole';
import { WORLD_TOP_Y } from '../src/core/constants';
import { HERO_BODY_RIGHT, HERO_HURT_RIGHT } from '../src/core/hitboxes';
import type { SimEvent } from '../src/core/types';
import { SimSession } from '../scripts/sim-core';

/**
 * A floor-to-ceiling pillar the hero runs into (absorbed by the Zen shield), and a gate listed AFTER it whose
 * doorway the hero's body reaches on that very step. Hurtbox right edge meets the pillar's hitbox (x + 0.14) at the
 * same hero x as the body's right edge meets the gate.
 */
function pillarThenGate() {
  const b = new ChapterBuilder(CH1_META);
  const beatX = b.bx(1);
  const pillarBeat = 4;
  b.veilPillar(pillarBeat, 0, 6, WORLD_TOP_Y);
  b.gate(pillarBeat + (0.14 + HERO_BODY_RIGHT - HERO_HURT_RIGHT) / beatX, 'normal_clock');
  return b.compile(12);
}

describe('an absorbed hit does not skip the remaining items of the step', () => {
  it('resolves a gate later in the item list on the step the Zen shield absorbs a hit', () => {
    const session = new SimSession(pillarThenGate(), [], true);
    let absorbStep: SimEvent[] | null = null;
    while (!session.done && !absorbStep) {
      const events = session.step();
      if (events.some((e) => e.type === 'shield_absorb')) absorbStep = events;
    }
    expect(session.engine.hero.alive).toBe(true);
    expect(absorbStep?.map((e) => e.type)).toEqual(['shield_absorb', 'gate']);
  });

  it('crosses the hazard on one shield charge and still reaches the exit', () => {
    const session = new SimSession(pillarThenGate(), [], true);
    const types: string[] = [];
    while (!session.done) for (const e of session.step()) types.push(e.type);
    expect(types.filter((t) => t === 'gate')).toHaveLength(1);
    expect(types.at(-1)).toBe('chapter_complete');
    expect(session.engine.hero.shieldCharges).toBe(2);
  });
});
