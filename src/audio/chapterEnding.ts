import type { EraId } from '../core/types';

/**
 * How each chapter ends, keyed by the CHAPTER's era id (never the Reality Override skin). Most chapters end on their
 * music and the exit fanfare; two end quietly: The Veil (era 5) fades its step music out and closes on silence, and
 * The Afterimage (era 0) lets its own retrace / last note stand alone. Read by the app (closure timing and ambience)
 * and by SynthEngine (outro, chords, exit SFX).
 */
export interface ChapterEnding {
  /** The closure starts the interlude ambience under the passage (The Veil closes on silence instead). */
  closureAmbience: boolean;
  /** Extra seconds after the world has collapsed into the point, before the closure text starts. */
  closureSettleExtra: number;
  /**
   * The step music fades out over these beats (cosine, per step: stateless, so seeking or a respawn never leaves a bus
   * stuck); no new chord starts once the fade has begun. null = the music plays to the end.
   */
  outro: { startBeat: number; endBeat: number } | null;
  /** The chapter-exit SFX (chapter_complete, the aperture gate) stay silent: the chapter ends on its own sound. */
  muteExitSfx: boolean;
}

const LOUD: ChapterEnding = { closureAmbience: true, closureSettleExtra: 0, outro: null, muteExitSfx: false };

export const CHAPTER_ENDING: Record<EraId, ChapterEnding> = {
  1: LOUD,
  2: LOUD,
  3: LOUD,
  4: LOUD,
  7: LOUD,
  // The Veil: step music fades from beat 84 to 91.5 (the chapter exit is ~beat 92), the final membrane closes on silence.
  5: { closureAmbience: false, closureSettleExtra: 1.2, outro: { startBeat: 84, endBeat: 91.5 }, muteExitSfx: true },
  0: { closureAmbience: true, closureSettleExtra: 1.2, outro: null, muteExitSfx: true },
  6: LOUD
};

/** Pure per-step gain for a chapter outro: 1 before the fade, cosine-eased down to 0 at its end. */
export function outroGain(beat: number, outro: ChapterEnding['outro']): number {
  if (!outro || beat <= outro.startBeat) return 1;
  if (beat >= outro.endBeat) return 0;
  const t = (beat - outro.startBeat) / (outro.endBeat - outro.startBeat);
  return 0.5 * (1 + Math.cos(Math.PI * t));
}
