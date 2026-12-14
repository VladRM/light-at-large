import { traceHeight } from './persistence';

// The chapter's tempo lives here so the score (audio) and the layout share it.
export const PALIMPSEST_BPM = 132;

// Both the preview staff and the physical shutters read this score.
// A high note is struck near the apex, a rest by keeping the page blank.
export const PHRASES = [
  { start: 3, replay: 13, notes: [] },
  { start: 23, replay: 33, notes: [{ at: 24.7, high: true }, { at: 28.7, high: true }] },
  { start: 46, replay: 62, notes: [{ at: 47.7, high: true }, { at: 50, high: false }, { at: 52.7, high: true }] }
] as const;

export const SHUTTERS = PHRASES.flatMap(p => p.notes.map(note => ({
  ...note, replayAt: note.at + p.replay - p.start, wall: note.at + p.replay - p.start + 0.9
})));
// Five beats apart: each gold band (the RELEASE_WINDOW before a seal) is followed by a short gap.
export const SEALS = [101, 106, 111] as const;
export const RELEASE_WINDOW = 3.5;
/** The last page: from here the sky turns to white paper and the floor fades out (music beats). */
export const WHITE_PAGE = { from: 113, to: 123 } as const;
/** The live pulse that replaces the released score runs until the jump into the white (music beats); a soft D
 *  follows at SCORE_END + 1, as the hero reaches the exit (~127.1 on the reference route). */
export const SCORE_END = 126;
export const NOTE_HEIGHT = 1.55;

export function hasMissedNote(samples: readonly number[], beat: number) {
  return SHUTTERS.some(n => beat >= n.at && beat <= n.wall && !struck(samples, n));
}

export function struck(samples: readonly number[], note: { at: number; high: boolean }) {
  return (traceHeight(samples, note.at) >= NOTE_HEIGHT) === note.high;
}
