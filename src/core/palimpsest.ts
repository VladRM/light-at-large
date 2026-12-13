import { traceHeight } from './persistence';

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
export const SEALS = [102, 108, 114] as const;
export const RELEASE_WINDOW = 3.5;
export const NOTE_HEIGHT = 1.55;

export function hasMissedNote(samples: readonly number[], beat: number) {
  return SHUTTERS.some(n => beat >= n.at && beat <= n.wall && !struck(samples, n));
}

export function struck(samples: readonly number[], note: { at: number; high: boolean }) {
  return (traceHeight(samples, note.at) >= NOTE_HEIGHT) === note.high;
}
