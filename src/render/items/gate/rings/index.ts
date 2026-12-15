import type { EraId } from '../../../../core/types';
import { afterimageRings } from './afterimage';
import { chipRings } from './chip';
import { crtRings } from './crt';
import { superpositionRings } from './mind';
import { inkInitialRings } from './palimpsest';
import { retinaRings } from './retina';
import type { RingBuilder } from './types';
import { vectorRings } from './vector';
import { veilRings } from './veil';

export type { RingBuild, RingBuilder } from './types';

/**
 * Each skin's doorway rings (one file per skin). The Palimpsest shares Mind at Large's superposition portals,
 * except for its chapter aperture (`APERTURE_RINGS`).
 */
export const DOORWAY_RINGS: Readonly<Record<EraId, RingBuilder>> = {
  0: afterimageRings,
  1: crtRings,
  2: chipRings,
  3: vectorRings,
  4: retinaRings,
  5: veilRings,
  6: superpositionRings,
  7: superpositionRings
};

/** Skins whose chapter aperture has rings of its own (instead of the skin's doorway rings). */
export const APERTURE_RINGS: Readonly<Partial<Record<EraId, RingBuilder>>> = {
  7: inkInitialRings
};
