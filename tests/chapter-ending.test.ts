import { describe, expect, it } from 'vitest';
import { CHAPTER_ENDING, outroGain } from '../src/audio/chapterEnding';
import { veilOutroGain } from '../src/audio/SynthEngine';
import type { EraId } from '../src/core/types';

describe('CHAPTER_ENDING', () => {
  it('pins how each chapter ends', () => {
    expect(CHAPTER_ENDING[5]).toEqual({
      closureAmbience: false,
      closureSettleExtra: 1.2,
      outro: { startBeat: 84, endBeat: 91.5 },
      muteExitSfx: true
    });
    expect(CHAPTER_ENDING[0]).toEqual({ closureAmbience: true, closureSettleExtra: 1.2, outro: null, muteExitSfx: true });
    for (const era of [1, 2, 3, 4, 6, 7] as const) {
      expect(CHAPTER_ENDING[era], `era ${era}`).toEqual({
        closureAmbience: true,
        closureSettleExtra: 0,
        outro: null,
        muteExitSfx: false
      });
    }
  });

  it("the Veil's outro gain is the former veilOutroGain formula", () => {
    const old = (beat: number) => {
      if (beat <= 84) return 1;
      if (beat >= 91.5) return 0;
      return 0.5 * (1 + Math.cos(Math.PI * ((beat - 84) / (91.5 - 84))));
    };
    for (let beat = 0; beat <= 100; beat += 0.25) {
      expect(outroGain(beat, CHAPTER_ENDING[5].outro)).toBe(old(beat));
      expect(veilOutroGain(beat)).toBe(old(beat));
    }
  });

  it('a chapter without an outro plays at full gain to the end', () => {
    for (const era of [0, 1, 2, 3, 4, 6, 7] as EraId[]) {
      expect(outroGain(200, CHAPTER_ENDING[era].outro)).toBe(1);
    }
  });
});
