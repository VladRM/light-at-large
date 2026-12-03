import type { EraId } from './types';

export interface Ch6Choreography {
  /** Which Echo Era sky blends into the ∞ Cosmos backdrop (1..5). */
  symEra: EraId;
  /** 0..1 blend strength of the Echo Era sky layer. */
  symBlend: number;
  /** Which era post-shader runs on the left half of the Living Quantum Rift (1..4). */
  leftSplitEra: EraId;
  /** True during opening (0..8) and Symphony/Return (64..108): rift locks near center 50/50. */
  centerSplit: boolean;
  /** True from beat 64 onward: all 6 era synths unite in polyphonic Symphony of All Ages. */
  isSymphony: boolean;
  /** Distant 1998 wireframe geodesic visibility in the Cosmic Mindscape (0..1). */
  geodesicWeight: number;
  /** Distant 2024 retinal optical iris rings visibility in the Cosmic Mindscape (0..1). */
  retinaRingsWeight: number;
}

function smooth01(t: number): number {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/**
 * Stateless, seek-safe visual & audio choreography for Chapter VI (MIND AT LARGE, 108 beats).
 * Derived purely from the current musical beat so seeking, checkpoints, and normal play match exactly.
 */
export function getCh6Choreography(beat: number): Ch6Choreography {
  // Phase 6.1 (0..28): Two Sides of One Light (1974 CRT <-> ∞ Cosmos)
  // Phase 6.2a (28..40.5): 1987 Wave Memory
  // Phase 6.2b (40.5..52): 1998 Observer Bridges
  // Phase 6.2c (52..64): 2024 Echo Twin & Retinal Eye
  // Phase 6.3 (64..90): Symphony of All Ages (50/50 split cycles 1987 -> 1998 -> 2024 -> 1974)
  // Phase 6.4 (90..108): The Pinhole Was Always Open (1974 <-> ∞ full-circle unity)

  let symEra: EraId = 5;
  let symBlend = 0;
  let leftSplitEra: EraId = 1;

  if (beat < 28) {
    symEra = 5;
    symBlend = 0;
    leftSplitEra = 1;
  } else if (beat < 40.5) {
    symEra = 2;
    symBlend = smooth01((beat - 28) / 2.0) * (1 - smooth01((beat - 39.2) / 1.3));
    leftSplitEra = 1;
  } else if (beat < 52) {
    symEra = 3;
    symBlend = smooth01((beat - 40.5) / 1.8) * (1 - smooth01((beat - 50.8) / 1.2));
    leftSplitEra = 1;
  } else if (beat < 64) {
    symEra = 4;
    symBlend = smooth01((beat - 52) / 1.8) * (1 - smooth01((beat - 62.8) / 1.2));
    leftSplitEra = 1;
  } else if (beat < 73.5) {
    // 6.3 Bar 1: 1987 Chip splices onto the left half of the 50/50 rift
    symEra = 2;
    symBlend = 0.65;
    leftSplitEra = beat >= 66 ? 2 : 1;
  } else if (beat < 79) {
    // 6.3 Bar 2: 1998 3dfx splices onto the left half
    symEra = 3;
    symBlend = 0.68;
    leftSplitEra = 3;
  } else if (beat < 88.5) {
    // 6.3 Bar 3: 2024 Retina splices onto the left half during Symphonic Wave Finale
    symEra = 4;
    symBlend = 0.65;
    leftSplitEra = 4;
  } else {
    // 6.4 The Pinhole Was Always Open: full-circle 1974 CRT | ∞ Cosmos unity
    symEra = 5;
    symBlend = 0;
    leftSplitEra = 1;
  }

  const centerSplit = beat < 8.2 || beat >= 64;
  const isSymphony = beat >= 64;

  const geo62 = smooth01((beat - 40.2) / 1.8) * (1 - smooth01((beat - 51.5) / 1.8));
  const geo63 = smooth01((beat - 64) / 3.5);
  const geodesicWeight = Math.max(geo62, geo63);

  const ret62 = smooth01((beat - 51.8) / 1.8) * (1 - smooth01((beat - 63.2) / 1.4));
  const ret63 = smooth01((beat - 65.5) / 3.5);
  const retinaRingsWeight = Math.max(ret62, ret63);

  return {
    symEra,
    symBlend,
    leftSplitEra,
    centerSplit,
    isSymphony,
    geodesicWeight,
    retinaRingsWeight
  };
}
