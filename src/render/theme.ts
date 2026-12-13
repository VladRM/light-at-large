import type { EraId, GateKind } from '../core/types';

/**
 * Per-era (skin) look: palette, hero styling, lights, collapse burst, wave ribbon, floor and ceiling.
 * Pure palette / mood only — anything that conveys gameplay state is gated on `CompiledChapter.features`
 * in the renderer, never on the skin. `Record<EraId, EraTheme>` makes a missing era a compile error.
 */

// ---- shared named colours (use these instead of re-typing the hex) ----------------------------------
/** Signature cyan light (Ch V accent, wave ribbon, shield, default hero light). */
export const CYAN = 0x5ef2ff;
/** PCB gold (Ch II edges, observer gate, rails). */
export const GOLD = 0xffd24c;
export const WHITE = 0xffffff;
/** Bus B violet: trace_b gate, its via FX and the bus-B pins players see. */
export const TRACE_B_VIOLET = 0xd88cff;
/** Bus A (return via) green. */
export const TRACE_A_GREEN = 0x44ff99;

/** Gate colours (also the colour of each portal's pass flare and of the gate's event FX). */
export const GATE_COLORS: Record<GateKind, number> = {
  double_slit: CYAN,
  observer_gate: GOLD,
  trace_b: TRACE_B_VIOLET,
  trace_a: TRACE_A_GREEN,
  invert_y: 0x33ddff,
  restore_y: GOLD,
  z_fold: 0x00f0ff,
  z_unfold: 0xff8833,
  mirror_sync: 0xffb84d,
  mirror_end: CYAN,
  twin_shift: 0xffc84a,
  overclock: 0xff8833,
  normal_clock: 0x88ffaa,
  rift_auto: WHITE,
  quantum_gravity_on: 0x5ef2ff,
  quantum_gravity_off: GOLD,
  veil_membrane: 0xff70b8,
  chapter_aperture: WHITE
};

export interface EraPalette {
  /** Substrate body. */
  sub: number;
  /** Substrate edge / emissive. */
  edge: number;
  /** Hazard colour. */
  haz: number;
  /** Generic accent (jump sparks, exit portal flare). */
  accent: number;
}

export interface HeroStyle {
  color: number;
  emissive: number;
  emissiveIntensity: number;
  inner: number;
  wire: number;
}

export interface EraLights {
  ambient: number;
  sun: number;
  /** Hero point-light intensity (0 = off). */
  hero: number;
  heroColor: number;
}

export interface WaveStyle {
  primary: number;
  secondary: number;
  /** Secondary while the Echo Twin duet is active (the twin's ribbon owns rose). */
  duetSecondary?: number;
  /** Colours in the 'retro' quantum phase. */
  retroPrimary?: number;
  retroSecondary?: number;
}

export interface FloorStyle {
  color: number;
  edge: number;
  /** Floor edge while the hero rides bus B. */
  edgeOnB?: number;
  overlay: 'grid' | 'pcb' | 'deck';
  overlayColor: number;
  overlayOpacity: number;
  /** Extra overlay opacity per unit of bass. */
  overlayBassGain?: number;
  /** Translucent obsidian glass slab with this opacity (the skin's look; any mirror chapter also gets it). */
  glassOpacity?: number;
}

export interface EraTheme {
  palette: EraPalette;
  hero: HeroStyle;
  lights: EraLights;
  /** Hero collapse burst. */
  collapse: { count: number; color: number };
  wave: WaveStyle;
  ceiling: number;
  floor: FloorStyle;
}

/** Floor glass opacity of the 2024 Retina skin (also used for any chapter with the Echo Twin mirror). */
export const MIRROR_GLASS_OPACITY = 0.56;

export const ERA_THEMES: Record<EraId, EraTheme> = {
  7: {
    palette: { sub: 0x262252, edge: 0xffdd9b, haz: 0xff3769, accent: 0xffdda1 },
    hero: { color: WHITE, emissive: 0xffce65, emissiveIntensity: 1.4, inner: WHITE, wire: GOLD },
    lights: { ambient: 0.85, sun: 1.4, hero: 3.8, heroColor: 0xffd485 },
    collapse: { count: 44, color: 0xf3cbff },
    wave: { primary: 0xffdd9b, secondary: 0xb9abff },
    ceiling: 0xc3baff,
    floor: { color: 0x161335, edge: 0xe9eaff, overlay: 'grid', overlayColor: 0xcabfff, overlayOpacity: 0.09, glassOpacity: 0.35 }
  },
  0: {
    palette: { sub: 0x081329, edge: 0x8fffea, haz: 0xff3049, accent: 0x8fffea },
    hero: { color: 0x074858, emissive: 0x4effd4, emissiveIntensity: 1.15, inner: WHITE, wire: WHITE },
    lights: { ambient: 0.6, sun: 1.25, hero: 3.5, heroColor: 0x63ffe5 },
    collapse: { count: 40, color: 0x8fffea },
    wave: { primary: 0x69ffdf, secondary: 0xafeaff },
    ceiling: 0x467681,
    floor: {
      color: 0x070b1f, edge: 0x7ae2db, overlay: 'grid', overlayColor: 0x68bbff,
      overlayOpacity: 0.12, glassOpacity: 0.42
    }
  },
  1: {
    palette: { sub: WHITE, edge: WHITE, haz: WHITE, accent: WHITE },
    hero: { color: WHITE, emissive: WHITE, emissiveIntensity: 1.0, inner: 0x000000, wire: WHITE },
    lights: { ambient: 1.0, sun: 0.2, hero: 0.0, heroColor: CYAN },
    collapse: { count: 14, color: WHITE },
    wave: { primary: CYAN, secondary: 0xc088ff },
    ceiling: WHITE,
    floor: { color: 0x020603, edge: WHITE, overlay: 'grid', overlayColor: WHITE, overlayOpacity: 0 }
  },
  2: {
    palette: { sub: 0x16424c, edge: GOLD, haz: 0xff4b5c, accent: 0x38f2d4 },
    hero: { color: GOLD, emissive: 0xffa800, emissiveIntensity: 0.5, inner: 0x0c242a, wire: WHITE },
    lights: { ambient: 0.8, sun: 1.1, hero: 0.0, heroColor: CYAN },
    collapse: { count: 20, color: 0xd86a6e },
    wave: { primary: GOLD, secondary: CYAN },
    ceiling: GOLD,
    floor: {
      color: 0x091c22,
      // Muted gold (not hot orange): the hero, items and hazards stay the brightest things on screen
      edge: 0xb89a50,
      edgeOnB: 0x5e4e26,
      overlay: 'pcb',
      overlayColor: WHITE,
      overlayOpacity: 0.95
    }
  },
  3: {
    palette: { sub: 0x221c4a, edge: 0x00e5ff, haz: 0xff3b7d, accent: 0x00e5ff },
    hero: { color: 0x00e5ff, emissive: 0x0099dd, emissiveIntensity: 0.65, inner: 0x140d34, wire: WHITE },
    lights: { ambient: 0.8, sun: 1.1, hero: 0.0, heroColor: CYAN },
    collapse: { count: 38, color: 0xff3b7d },
    wave: { primary: CYAN, secondary: 0xc088ff },
    ceiling: 0x44ddff,
    floor: { color: 0x10132a, edge: 0x00e5ff, overlay: 'deck', overlayColor: WHITE, overlayOpacity: 0.95 }
  },
  4: {
    palette: { sub: 0x111022, edge: 0xffb84d, haz: 0xff3377, accent: 0xffb84d },
    hero: { color: 0x180e24, emissive: 0xffb84d, emissiveIntensity: 1.25, inner: WHITE, wire: GOLD },
    // Warm gold key light in the 2024 Retina (a cyan highlight on the obsidian glass read as a stray object)
    lights: { ambient: 0.58, sun: 1.5, hero: 4.0, heroColor: 0xffc870 },
    collapse: { count: 38, color: 0xff3377 },
    wave: { primary: 0xffb84d, secondary: 0xff66aa, duetSecondary: 0xfff0c8 },
    // Champagne, like the platforms' top hairline (the Ch III cyan read as a stray object here)
    ceiling: 0xffd8a8,
    floor: {
      color: 0x070512,
      edge: 0xffb84d,
      overlay: 'grid',
      overlayColor: 0xffb84d,
      // The square grid overlay is off: RetinaEnvironment etches a photoreceptor mosaic into this glass instead.
      overlayOpacity: 0,
      glassOpacity: MIRROR_GLASS_OPACITY
    }
  },
  5: {
    palette: { sub: 0x0e162a, edge: CYAN, haz: 0xff4488, accent: CYAN },
    hero: { color: 0x0a182c, emissive: CYAN, emissiveIntensity: 1.45, inner: WHITE, wire: 0x90f8ff },
    lights: { ambient: 0.58, sun: 1.5, hero: 4.0, heroColor: CYAN },
    collapse: { count: 38, color: 0xff4488 },
    wave: { primary: CYAN, secondary: 0xc088ff },
    ceiling: 0x44ddff,
    floor: {
      color: 0x060b18,
      edge: CYAN,
      overlay: 'grid',
      overlayColor: CYAN,
      overlayOpacity: 0.22,
      overlayBassGain: 0.25
    }
  },
  6: {
    palette: { sub: 0x121626, edge: WHITE, haz: 0xff4488, accent: CYAN },
    hero: { color: WHITE, emissive: 0x70f8ff, emissiveIntensity: 1.4, inner: 0x080c16, wire: WHITE },
    lights: { ambient: 0.58, sun: 1.5, hero: 4.0, heroColor: CYAN },
    collapse: { count: 38, color: 0xff4488 },
    wave: { primary: CYAN, secondary: 0xc088ff, retroPrimary: 0x44ff77, retroSecondary: WHITE },
    ceiling: 0x44ddff,
    floor: { color: 0x080814, edge: WHITE, overlay: 'grid', overlayColor: 0x90f0ff, overlayOpacity: 0.3 }
  }
};
