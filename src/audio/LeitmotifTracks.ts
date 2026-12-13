import type { EraId } from '../core/types';

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface TrackPattern {
  kick: number[];
  snare: number[];
  hat: number[];
  bass: (number | null)[];
  lead: (number | null)[];
  arp: (number | null)[];
  chords: (number[] | null)[];
}

// Unified LIGHT AT LARGE Leitmotif (D Minor / Dorian)
// Same melodic DNA evolves across 50 years of audio synthesis hardware.
const LEAD_FULL: (number | null)[] = [
  62, null, 65, null, 69, null, 65, null, 72, null, 69, null, 65, null, 62, null,
  58, null, 62, null, 65, null, 69, null, 70, null, 69, null, 65, null, 62, null,
  65, null, 69, null, 72, null, 74, null, 77, null, 74, null, 72, null, 69, null,
  67, null, 72, null, 76, null, 74, null, 73, null, 69, null, 67, null, 64, null
];

const LEAD_1974: (number | null)[] = [
  62, null, null, null, 65, null, null, null, 69, null, null, null, 65, null, null, null,
  58, null, null, null, 62, null, null, null, 65, null, null, null, 62, null, null, null,
  65, null, null, null, 69, null, null, null, 72, null, null, null, 69, null, null, null,
  67, null, null, null, 72, null, null, null, 69, null, null, null, 64, null, null, null
];

const BASS_CHIP: (number | null)[] = [
  38, null, 38, null, 38, null, 41, null, 38, null, 38, null, 45, null, 41, null,
  34, null, 34, null, 34, null, 38, null, 36, null, 36, null, 33, null, 36, null
];

const BASS_MODERN: (number | null)[] = [
  38, 38, null, 50, 38, null, 41, 38, 38, 38, null, 45, 38, null, 43, 41,
  34, 34, null, 46, 34, null, 38, 34, 36, 36, null, 48, 33, null, 36, 40
];

const CHORDS: (number[] | null)[] = [
  [50, 57, 62, 65],
  [46, 53, 58, 62],
  [48, 53, 57, 65],
  [48, 55, 60, 64]
];

export const LEITMOTIF_TRACKS: Record<Exclude<EraId, 7>, TrackPattern> = {
  // The return stroke. Leave room between the notes for a second, delayed voice.
  0: {
    kick:  [1, 0, 0, 0,  0.6, 0, 0, 0,  0.85, 0, 0, 0,  0.6, 0, 0, 0],
    snare: [0, 0, 0, 0,  0, 0, 0, 0,  0.6, 0, 0, 0,  0, 0, 0, 0.22],
    hat:   [0, 0, 0.4, 0,  0, 0, 0.5, 0,  0, 0, 0.4, 0,  0, 0.2, 0.5, 0],
    bass:  [38, null, null, null, null, null, 45, null, 38, null, null, 50, null, null, 45, null,
            34, null, null, null, null, null, 41, null, 36, null, null, 48, null, null, 41, null],
    lead:  LEAD_1974,
    arp:   [null, 74, null, 81, null, 77, null, 86, null, 81, null, 77, null, 74, null, 69],
    chords: [[50, 57, 64, 65], [46, 53, 60, 62], [50, 57, 65, 69], [48, 55, 62, 64]]
  },
  1: {
    kick:  [1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0],
    snare: [0, 0, 0, 0,  0.55, 0, 0, 0,  0, 0, 0, 0,  0.55, 0, 0, 0],
    hat:   [0, 0, 0.35, 0,  0, 0, 0.35, 0,  0, 0, 0.35, 0,  0, 0, 0.35, 0],
    bass:  [38, null, null, null, 38, null, null, null, 38, null, null, null, 41, null, null, null,
            34, null, null, null, 34, null, null, null, 36, null, null, null, 33, null, null, null],
    lead:  LEAD_1974,
    arp:   new Array(16).fill(null),
    chords: [null, null, null, null]
  },
  2: {
    kick:  [1, 0, 0, 0,  0, 0, 0.5, 0,  1, 0, 0, 0,  0, 0, 0.4, 0],
    snare: [0, 0, 0, 0,  0.85, 0, 0, 0,  0, 0, 0, 0,  0.85, 0, 0, 0.3],
    hat:   [0.45, 0, 0.35, 0,  0.45, 0, 0.4, 0.25,  0.45, 0, 0.35, 0,  0.45, 0, 0.55, 0.25],
    bass:  BASS_CHIP,
    lead:  LEAD_FULL,
    arp:   [74, 77, 81, 77,  74, 77, 81, 86,  74, 77, 81, 77,  72, 76, 79, 84],
    chords: CHORDS
  },
  3: {
    kick:  [1, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0.9, 0,  0, 0, 0, 0],
    snare: [0, 0, 0, 0,  0.95, 0, 0, 0.35,  0, 0.3, 0, 0,  0.95, 0, 0, 0.45],
    hat:   [0.65, 0.3, 0.55, 0.3,  0.65, 0.3, 0.75, 0.35,  0.65, 0.3, 0.55, 0.3,  0.65, 0.35, 0.85, 0.45],
    bass:  [38, null, null, 38, null, null, 41, null, null, null, 38, null, 45, null, 43, null,
            34, null, null, 34, null, null, 38, null, null, null, 36, null, 33, null, 36, null],
    lead:  LEAD_FULL,
    arp:   [74, null, 81, null, 77, null, 86, null, 74, null, 81, null, 84, null, 79, null],
    chords: CHORDS
  },
  4: {
    kick:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snare: [0, 0, 0, 0,  0.95, 0, 0, 0,  0, 0, 0, 0,  0.95, 0, 0, 0.25],
    hat:   [0.3, 0.2, 0.75, 0.2,  0.3, 0.2, 0.75, 0.2,  0.3, 0.2, 0.75, 0.2,  0.3, 0.2, 0.85, 0.45],
    bass:  BASS_MODERN,
    lead:  LEAD_FULL,
    arp:   [62, 69, 74, 69,  65, 72, 77, 72,  62, 69, 74, 81,  64, 72, 76, 84],
    chords: CHORDS
  },
  5: {
    kick:  [1, 0, 0, 0,  0, 0, 0.8, 0,  1, 0, 0, 0,  0, 0, 0.6, 0.3],
    snare: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0.35,  1, 0, 0, 0.5],
    hat:   [0.75, 0.35, 0.6, 0.45,  0.75, 0.35, 0.85, 0.45,  0.75, 0.35, 0.6, 0.45,  0.85, 0.55, 0.95, 0.65],
    bass:  BASS_MODERN,
    lead:  LEAD_FULL,
    arp:   [74, 77, 81, 86,  74, 81, 86, 89,  77, 81, 86, 93,  76, 79, 84, 88],
    chords: CHORDS
  },
  6: {
    kick:  [1, 0, 0, 0,  1, 0, 0.5, 0,  1, 0, 0, 0,  1, 0, 0.6, 0.4],
    snare: [0, 0, 0, 0,  1, 0, 0, 0.3,  0, 0, 0.4, 0,  1, 0, 0, 0.6],
    hat:   [0.85, 0.45, 0.75, 0.45,  0.85, 0.45, 0.95, 0.55,  0.85, 0.45, 0.75, 0.45,  0.95, 0.65, 1.0, 0.75],
    bass:  BASS_MODERN,
    lead:  LEAD_FULL,
    arp:   [74, 77, 81, 86,  89, 86, 81, 77,  74, 81, 86, 93,  91, 88, 84, 79],
    chords: CHORDS
  }
};
