import type { EraId } from '../../core/types';
import { GATE_COLORS } from '../theme';

/**
 * Per-skin scalar parameters of the item visuals: one compile-checked `Record<EraId, …>` per choice (a missing
 * skin is a compile error), instead of `era === …` chains in the builders. Structural per-skin choices (which
 * geometry a skin builds) stay in the builders' per-skin functions.
 */

/** Extrusion depth of slab-like bodies (substrates, hazard plinths) in each skin. */
export const SLAB_DEPTH: Readonly<Record<EraId, number>> = {
  0: 1.25,
  1: 0.5,
  2: 0.9,
  3: 1.25,
  4: 1.25,
  5: 1.25,
  6: 1.25,
  7: 1.25
};

/** Z-riser substrates (Ch II) keep their own depth in every skin. */
export const Z_RISER_DEPTH = 1.4;

const OPEN = -Math.PI * 0.36;
const EDGE_ON = -Math.PI * 0.42;

/**
 * Turn about Y of a portal doorway (faces the approaching player along +X). Also the portal frame's `rotY` of
 * the observer gate, which has no doorway of its own.
 */
export const DOORWAY_ROT_Y: Readonly<Record<EraId, number>> = {
  0: OPEN,
  1: EDGE_ON,
  2: OPEN,
  3: EDGE_ON,
  4: EDGE_ON,
  5: EDGE_ON,
  6: OPEN,
  7: OPEN
};

/** Ch IV mirror exit portal: a touch more open than the mirror_sync doorway, in every skin. */
export const MIRROR_EXIT_ROT_Y = -Math.PI * 0.37;

/** Recorded light bridge filament tint. */
export const LIGHT_BRIDGE_TINT: Readonly<Record<EraId, number>> = {
  0: 0x69fff2,
  1: 0x7aff97,
  2: 0x69fff2,
  3: 0x69fff2,
  4: 0x69fff2,
  5: 0x69fff2,
  6: 0xffcf78,
  7: 0xffcf78
};

/** Fault hazard tint (reality-masked faults keep their reality's colour in every skin). */
export const FAULT_TINT: Readonly<Record<EraId, number>> = {
  0: 0xff2354,
  1: 0x99ffce,
  2: 0xff2354,
  3: 0xff2354,
  4: 0xff3262,
  5: 0xff2354,
  6: 0xff2354,
  7: 0xff2354
};

/**
 * The speed-boost gate per skin: its hue (ACCELERANDO gold in the Palimpsest, UNBOUND mint in Mind at Large,
 * overclock orange elsewhere), and the superposition doorway's bezel emissive and spinning turbine colour.
 */
export interface OverclockStyle {
  color: number;
  bezelEmissive: number;
  turbine: number;
}

const OVERCLOCK_DEFAULT: OverclockStyle = { color: GATE_COLORS.overclock, bezelEmissive: 0x4a2408, turbine: 0xfff0a8 };

export const OVERCLOCK_STYLE: Readonly<Record<EraId, OverclockStyle>> = {
  0: OVERCLOCK_DEFAULT,
  1: OVERCLOCK_DEFAULT,
  2: OVERCLOCK_DEFAULT,
  3: OVERCLOCK_DEFAULT,
  4: OVERCLOCK_DEFAULT,
  5: OVERCLOCK_DEFAULT,
  6: { color: 0x7dffd6, bezelEmissive: 0x14403a, turbine: 0xe6fff8 },
  7: { color: 0xffda91, bezelEmissive: 0x4a3a14, turbine: 0xfff1d2 }
};

/** Echo Twin mode glyph: the colour of the "you" dot above a twin gate. */
export const TWIN_GLYPH_YOU: Readonly<Record<EraId, number>> = {
  0: 0x8fffea,
  1: 0xffd27a,
  2: 0xffd27a,
  3: 0xffd27a,
  4: 0xffd27a,
  5: 0xffd27a,
  6: 0xffd27a,
  7: 0xffd27a
};

/** Qualia gem material: monochrome white in the 1974 skin, gold elsewhere. */
export interface QualiaGold {
  color: number;
  emissive: number;
  emissiveIntensity: number;
}

const GOLD_GEM: QualiaGold = { color: 0xffd700, emissive: 0xffaa00, emissiveIntensity: 0.8 };

export const QUALIA_GOLD: Readonly<Record<EraId, QualiaGold>> = {
  0: GOLD_GEM,
  1: { color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.0 },
  2: GOLD_GEM,
  3: GOLD_GEM,
  4: GOLD_GEM,
  5: GOLD_GEM,
  6: GOLD_GEM,
  7: GOLD_GEM
};

/** The plain palette-coloured substrate housing: matte in the early skins, polished from 2024 on. */
export interface HousingFinish {
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
}

const MATTE: HousingFinish = { emissiveIntensity: 0.1, roughness: 0.6, metalness: 0.15 };
const POLISHED: HousingFinish = { emissiveIntensity: 0.25, roughness: 0.18, metalness: 0.82 };

export const SUBSTRATE_HOUSING: Readonly<Record<EraId, HousingFinish>> = {
  0: MATTE,
  1: MATTE,
  2: MATTE,
  3: MATTE,
  4: POLISHED,
  5: POLISHED,
  6: POLISHED,
  7: POLISHED
};
