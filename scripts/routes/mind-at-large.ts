import { FALL_CUES } from '../../src/core/quantumFlight';
import type { RouteStep } from './types';

/**
 * Chapter VI reference route for `npm run sim -- 6` — completes MIND AT LARGE (143.1 beats of road) with all 3 qualia.
 * Pure 2-button mastery: Space (jump / synapse / wave) + Shift taps ('secondary', Quantum Phase — and
 * Quantum Gravity flip inside Phase 6.3!). Starts in ∞ Cosmic (Cyan).
 */
export const route: RouteStep[] = [
  // ---- 6.1 TWO SIDES OF ONE LIGHT (starts in Cosmic) ----
  { beat: 6.1, action: 'jump' }, // over solid dual-reality double spike at 6.8 (1974 spikes at 4.4 are ghost lines!)
  { beat: 8.2, action: 'secondary' }, // phase Cosmic -> Retro: Cosmic blade at 9.6 turns to mist
  { beat: 9.2, action: 'jump' }, // leap through mist -> Qualia #1 (10.0, y 2.3); Cosmic spikes at 12.6 are mist
  { beat: 14.6, action: 'jump' }, // onto 1974 Sky-Bridge (15.4, top 2.0)
  { beat: 16.4, action: 'jump' }, // leap off 1974 Sky-Bridge toward mid-air Cosmic Relay
  { beat: 17.0, action: 'secondary' }, // mid-air phase Retro -> Cosmic: clears the second blade and lights the relay
  { beat: 17.8, action: 'jump' }, // link mid-air Cosmic Synapse Relay -> soar onto Cosmic Sky-Platform (19.4)!
  { beat: 23.4, action: 'secondary' }, // phase Cosmic -> Retro: slice straight through spinning Cosmic Clock-Hand (25.0)!

  // ---- 6.2 THE PRISM OF MEMORY (currently Retro) ----
  // 6.2a: Interlocking wave tunnels
  { beat: 28.3, action: 'jump' }, // through elevated Double-Slit at 29.0 -> Wave Form
  { beat: 30.6, action: 'jump', hold: 0.7 }, // glide cleanly through lower wave channel (31.6)
  { beat: 33.0, action: 'secondary' }, // phase Retro -> Cosmic: take the cyan strand at the first overlap
  { beat: 34.3, action: 'jump', hold: 1.55 }, // rise through the high channel -> Qualia #2 (38.0)!
  { beat: 38.4, action: 'secondary' }, // phase Cosmic -> Retro: return to green at the second overlap
  { beat: 40.8, action: 'jump', hold: 0.7 }, // stay centered entering mirror_sync (42.2) in Wave Form!

  // 6.2b: 2024 Quantum Mirrored Wave Duet + Breathing Retinal Eye (currently Retro, Wave Form)
  { beat: 43.8, action: 'secondary' }, // phase Retro -> Cosmic: twin-side 1974 wall at 45.2 melts!
  { beat: 43.8, action: 'jump', hold: 1.4 }, // crest above hero caustic knot (45.2)
  { beat: 47.0, action: 'secondary' }, // phase Cosmic -> Retro: both hero & twin Cosmic walls at 48.4 dissolve!
  { beat: 49.4, action: 'jump', hold: 0.9 }, // rise cleanly into Breathing Retinal Iris (51.8, center 3.6)
  { beat: 52.8, action: 'jump', hold: 0.6 }, // align into elevated Observer Gate (54.2) -> Particle Form
  { beat: 56.1, action: 'jump' }, // leap through elevated mirror_end (56.8)

  // 6.2c: 1998 Observer Bridges + 2038 Spinning Quantum Clock-Hand (currently Retro)
  { beat: 58.0, action: 'jump' }, // onto Observer Bridge 1 (58.8)
  { beat: 59.7, action: 'jump' }, // onto Observer Bridge 2 (60.9)
  { beat: 60.8, action: 'secondary' }, // mid-air phase Retro -> Cosmic: spinning 1974 Clock-Hand (62.1) melts!
  { beat: 62.1, action: 'jump' }, // hop onto Observer Bridge 3 (63.5)
  { beat: 63.5, action: 'secondary' }, // phase Cosmic -> Retro: switch between the blades above Bridge 3

  // Möbius crossing, ceiling hops and the launch into open space.
  { beat: 68.8, action: 'jump' },
  { beat: 72, action: 'secondary' },
  { beat: 75.4, action: 'jump' },
  { beat: 78.7, action: 'secondary' },
  { beat: 81.55, action: 'jump' },
  { beat: 82.3, action: 'secondary' },
  { beat: 85.4, action: 'jump' },
  { beat: 88.5, action: 'secondary' },

  // Freefall: gravity changes sign without touching a surface.
  ...FALL_CUES.map(([beat]) => ({ beat, action: 'secondary' as const })),
  { beat: 112.5, action: 'jump' },
  { beat: 115.7, action: 'jump' },

  // ---- 6.4 THE PINHOLE WAS ALWAYS OPEN — OVERCLOCK CATHEDRAL SPRINT (currently Retro) ----
  { beat: 118.5, action: 'jump' }, // through the elevated UNBOUND gate (119.2, ×1.5 speed!)
  { beat: 123.1, action: 'jump' }, // link 1974 Green Relay 1 (124.4) after High Capacitor sky-launch (122.4)
  { beat: 123.8, action: 'secondary' }, // mid-air SHIFT Retro -> Cosmic: materialize Cosmic Cyan Relay 2 (126.2)!
  { beat: 124.6, action: 'jump' }, // link Cosmic Cyan Relay 2 -> soar onto elevated Starlight Runway (128.4)!
  { beat: 130, action: 'secondary' }, // SHIFT Cosmic -> Retro once past the green blade (134.6): clock-hand & cyan blade dissolve
  { beat: 131, action: 'jump' }, // over the first spike bank (137.86)
  { beat: 133, action: 'jump' }, // through the dissolved cyan blade, over the last spike bank (140.77)
  { beat: 134.55, action: 'jump' } // linked: leap straight into the 42u Origin Aperture (143.1) -> THE OBSERVER WAKES UP!
];
