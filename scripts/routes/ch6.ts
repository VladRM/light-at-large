import type { RouteStep } from './types';

/**
 * Chapter VI reference route for `npm run sim -- 6` — completes MIND AT LARGE (115 beats) with all 3 qualia.
 * Pure 2-button mastery: Space (jump / synapse / wave) + Shift taps ('secondary', Quantum Phase — and
 * Quantum Gravity flip inside Phase 6.3!). Starts in ∞ Cosmic (Cyan).
 */
export const route: RouteStep[] = [
  // ---- 6.1 TWO SIDES OF ONE LIGHT (starts in Cosmic) ----
  { beat: 6.1, action: 'jump' }, // over solid dual-reality double spike at 6.8 (1974 spikes at 4.4 are ghost lines!)
  { beat: 8.2, action: 'secondary' }, // phase Cosmic -> Retro: Cosmic construct at 9.6 turns to mist
  { beat: 9.2, action: 'jump' }, // leap through mist -> Qualia #1 (10.0, y 2.3); Cosmic spikes at 12.6 are mist
  { beat: 14.6, action: 'jump' }, // onto 1974 Sky-Bridge (15.4, top 2.0)
  { beat: 16.4, action: 'jump' }, // leap off 1974 Sky-Bridge toward mid-air Cosmic Relay
  { beat: 17.0, action: 'secondary' }, // mid-air phase Retro -> Cosmic: materializes Cosmic Relay (17.9) & melts 1974 wall (19.2)!
  { beat: 17.8, action: 'jump' }, // link mid-air Cosmic Synapse Relay -> soar onto Cosmic Sky-Platform (20.1)!
  { beat: 23.4, action: 'secondary' }, // phase Cosmic -> Retro: slice straight through spinning Cosmic Clock-Hand (25.0)!

  // ---- 6.2 THE PRISM OF MEMORY (currently Retro) ----
  // 6.2a: 1987 Sloped Wave + Bobbing Interference Core
  { beat: 28.3, action: 'jump' }, // through elevated Double-Slit at 29.0 -> Wave Form
  { beat: 30.6, action: 'jump', hold: 0.7 }, // glide cleanly through lower wave channel (31.6)
  { beat: 33.0, action: 'secondary' }, // phase Retro -> Cosmic: 1974 full wall at 34.2 melts
  { beat: 34.3, action: 'jump', hold: 1.55 }, // crest cleanly above bobbing core (35.8) into high channel -> Qualia #2 (38.0)!
  { beat: 38.4, action: 'secondary' }, // phase Cosmic -> Retro: Cosmic full wall at 39.6 melts
  { beat: 40.8, action: 'jump', hold: 0.7 }, // stay centered entering mirror_sync (42.2) in Wave Form!

  // 6.2b: 2024 Quantum Mirrored Wave Duet + Breathing Retinal Eye (currently Retro, Wave Form)
  { beat: 43.8, action: 'secondary' }, // phase Retro -> Cosmic: twin-side 1974 wall at 45.2 melts!
  { beat: 43.8, action: 'jump', hold: 1.4 }, // crest above hero caustic knot (45.2)
  { beat: 47.0, action: 'secondary' }, // phase Cosmic -> Retro: both hero & twin Cosmic walls at 48.4 dissolve!
  { beat: 49.4, action: 'jump', hold: 0.9 }, // rise cleanly into Breathing Retinal Iris (51.8, center 3.6)
  { beat: 52.8, action: 'jump', hold: 0.6 }, // align into elevated Observer Gate (54.2) -> Particle Form
  { beat: 55.1, action: 'jump' }, // leap through elevated mirror_end (55.8)

  // 6.2c: 1998 Observer Bridges + 2038 Spinning Quantum Clock-Hand (currently Retro)
  { beat: 57.0, action: 'jump' }, // onto Observer Bridge 1 (57.8)
  { beat: 58.7, action: 'jump' }, // onto Observer Bridge 2 (59.9)
  { beat: 59.8, action: 'secondary' }, // mid-air phase Retro -> Cosmic: spinning 1974 Clock-Hand (61.1) melts!
  { beat: 61.1, action: 'jump' }, // hop onto Observer Bridge 3 (62.5)
  { beat: 62.5, action: 'secondary' }, // phase Cosmic -> Retro: Cosmic wall on Bridge 3 (63.7) melts!

  // ---- 6.3 SYMPHONY OF ALL AGES — QUANTUM GRAVITY SUPERPOSITION (currently Retro) ----
  { beat: 68.8, action: 'jump' }, // through elevated quantum_gravity_on (69.5): 1974 = Floor ↓, ∞ Cosmic = Ceiling ↑!
  { beat: 72.0, action: 'secondary' }, // SHIFT Retro -> Cosmic: launch UPWARD to ∞ Cosmic Ceiling past 1974 wall (73.6)!
  { beat: 76.7, action: 'jump' }, // inverted ceiling hop over ceiling double spike (77.4)
  { beat: 79.2, action: 'secondary' }, // SHIFT Cosmic -> Retro: drop DOWNWARD to 1974 Floor past Cosmic ceiling wall (80.6)!
  { beat: 83.2, action: 'secondary' }, // SHIFT Retro -> Cosmic: launch UPWARD through green blade (84.2) -> Qualia #3 (85.2)!
  { beat: 87.2, action: 'secondary' }, // SHIFT Cosmic -> Retro: drop DOWNWARD to 1974 Floor past Cosmic ceiling spikes (88.6)!
  { beat: 91.7, action: 'jump' }, // through elevated quantum_gravity_off (92.4)

  // ---- 6.4 THE PINHOLE WAS ALWAYS OPEN — OVERCLOCK CATHEDRAL SPRINT (currently Retro) ----
  { beat: 94.5, action: 'jump' }, // through elevated Overclock gate (95.2, 1.24x speed!)
  { beat: 99.1, action: 'jump' }, // link 1974 Green Relay 1 (100.4) after High Capacitor sky-launch (98.4)
  { beat: 99.8, action: 'secondary' }, // mid-air SHIFT Retro -> Cosmic: materialize Cosmic Cyan Relay 2 (102.2)!
  { beat: 100.6, action: 'jump' }, // link Cosmic Cyan Relay 2 -> soar onto elevated Starlight Runway (104.4)!
  { beat: 105.4, action: 'secondary' }, // final triumphant SHIFT Cosmic -> Retro: final spinning blade & curtain (109.8/110.6) dissolve!
  { beat: 110.4, action: 'jump' } // leap straight into the 42u Origin Aperture (115.0) -> THE OBSERVER WAKES UP!
];
