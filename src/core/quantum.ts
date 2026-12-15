import type { EraId } from './types';
import { smooth01 } from './math';

export interface Ch6Choreography {
  /** Which Echo Era sky blends into the ∞ Cosmos backdrop (1..5). */
  symEra: EraId;
  /** 0..1 blend strength of the Echo Era sky layer. */
  symBlend: number;
  /** Which era post-shader runs on the left half of the Living Quantum Rift (1..4). */
  leftSplitEra: EraId;
  /** True during opening (0..8) and Symphony/Return (68 to the end): rift locks near center 50/50. */
  centerSplit: boolean;
  /** True from beat 68 onward: all 6 era synths unite in polyphonic Symphony of All Ages. */
  isSymphony: boolean;
  /** Distant 1998 wireframe geodesic visibility in the Cosmic Mindscape (0..1). */
  geodesicWeight: number;
  /** Distant 2024 retinal optical iris rings visibility in the Cosmic Mindscape (0..1). */
  retinaRingsWeight: number;
}

/**
 * Stateless, seek-safe visual & audio choreography for Chapter VIII (MIND AT LARGE, 143.1 beats of road).
 * Derived purely from the current musical beat so seeking, checkpoints, and normal play match exactly.
 * Writes into `out` when given (per-frame callers reuse one object) and returns it; otherwise returns a fresh object.
 */
export function getCh6Choreography(beat: number, out?: Ch6Choreography): Ch6Choreography {
  // Phase 6.1 (0..28): Two Sides of One Light (1974 CRT <-> ∞ Cosmos parkour + mid-air relay + clock-hand)
  // Phase 6.2a (28..42): 1987 Interlocking Wave Tunnels
  // Phase 6.2b (42..57): 2024 Quantum Mirrored Wave Duet + Breathing Retinal Eye
  // Phase 6.2c (57..68): 1998+2038 Observer Bridges + Spinning Quantum Clock-Hands
  // Phase 6.3 (68..118): Symphony of All Ages (Quantum Gravity Superposition + 50/50 split cycling eras!)
  // Phase 6.4 (118..143.1): The Pinhole Was Always Open (Overclock Double-Relay Cathedral Sprint -> Origin Aperture)

  // Stretch the symphony across the twist and freefall, then rejoin the sprint.
  if (beat > 68) beat = beat < 118 ? 68 + (beat - 68) * 26 / 50 : beat - 24;

  let symEra: EraId = 5;
  let symBlend = 0;
  let leftSplitEra: EraId = 1;

  if (beat < 28) {
    symEra = 5;
    symBlend = 0;
    leftSplitEra = 1;
  } else if (beat < 42) {
    symEra = 2;
    symBlend = smooth01((beat - 28) / 2.0) * (1 - smooth01((beat - 40.6) / 1.4));
    leftSplitEra = 1;
  } else if (beat < 57) {
    symEra = 4;
    symBlend = smooth01((beat - 42) / 1.8) * (1 - smooth01((beat - 55.6) / 1.4));
    leftSplitEra = 1;
  } else if (beat < 68) {
    symEra = 3;
    symBlend = smooth01((beat - 57) / 1.8) * (1 - smooth01((beat - 66.8) / 1.2));
    leftSplitEra = 1;
  } else if (beat < 77) {
    // 6.3 Bar 1: 1987 Chip splices onto the left half of the 50/50 rift
    symEra = 2;
    symBlend = 0.65 * smooth01((beat - 68) / 1.5) * (1 - smooth01((beat - 76) / 1.0));
    leftSplitEra = beat >= 69.5 ? 2 : 1;
  } else if (beat < 84) {
    // 6.3 Bar 2: 1998 3dfx splices onto the left half
    symEra = 3;
    symBlend = 0.68 * smooth01(beat - 77) * (1 - smooth01(beat - 83));
    leftSplitEra = 3;
  } else if (beat < 92.5) {
    // 6.3 Bar 3: 2024 Retina splices onto the left half
    symEra = 4;
    symBlend = 0.65 * smooth01(beat - 84) * (1 - smooth01(beat - 91.5));
    leftSplitEra = 4;
  } else {
    // 6.4 The Pinhole Was Always Open: full-circle 1974 CRT | ∞ Cosmos unity toward the 42u OriginCathedral!
    symEra = 5;
    symBlend = 0;
    leftSplitEra = 1;
  }

  const centerSplit = beat < 8.2 || beat >= 68;
  const isSymphony = beat >= 68;

  const geo62 = smooth01((beat - 56.8) / 1.8) * (1 - smooth01((beat - 67.2) / 1.2));
  const geo63 = smooth01((beat - 68) / 3.5) * (1 - smooth01((beat - 90) / 4));
  const geodesicWeight = Math.max(geo62, geo63);

  const ret62 = smooth01((beat - 41.8) / 1.8) * (1 - smooth01((beat - 56.2) / 1.4));
  const ret63 = smooth01((beat - 69.5) / 3.5) * (1 - smooth01((beat - 90) / 4));
  const retinaRingsWeight = Math.max(ret62, ret63);

  if (!out) return { symEra, symBlend, leftSplitEra, centerSplit, isSymphony, geodesicWeight, retinaRingsWeight };

  out.symEra = symEra;
  out.symBlend = symBlend;
  out.leftSplitEra = leftSplitEra;
  out.centerSplit = centerSplit;
  out.isSymphony = isSymphony;
  out.geodesicWeight = geodesicWeight;
  out.retinaRingsWeight = retinaRingsWeight;
  return out;
}
