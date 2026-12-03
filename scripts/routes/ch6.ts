import type { RouteStep } from './types';

/**
 * Chapter VI reference route for `npm run sim -- 6` — completes MIND AT LARGE (108 beats) with all 3 qualia.
 * Pure 2-button mastery: Space (jump / synapse / wave) + Shift taps ('secondary', Quantum Phase).
 * The hero starts in ∞ Cosmic (Cyan); tapping Shift toggles to 1974 Retro (Green) and back.
 */
export const route: RouteStep[] = [
  // ---- 6.1 TWO SIDES OF ONE LIGHT (starts in Cosmic) ----
  { beat: 4.3, action: 'jump' }, // over the double spike at 5.0
  { beat: 7.5, action: 'secondary' }, // phase Cosmic -> Retro: Cosmic wall at 10.0 turns to mist
  { beat: 9.5, action: 'jump' }, // leap through mist wall -> Qualia #1 (10.35, y 2.2)
  { beat: 12.6, action: 'secondary' }, // phase Retro -> Cosmic: 1974 wall at 14.5 turns to mist
  { beat: 17.4, action: 'jump' }, // onto Cosmic Bridge 1 (18.2, top 2.0)
  { beat: 19.2, action: 'jump' }, // leap off Bridge 1 toward Bridge 2
  { beat: 19.4, action: 'secondary' }, // mid-air phase Cosmic -> Retro: wall at 19.9 vanishes, 1974 Bridge 2 solidifies!
  { beat: 21.6, action: 'jump' }, // step across onto 1974 Bridge 3 (23.0)

  // ---- 6.2 THE PRISM OF MEMORY (currently Retro) ----
  // 6.2a: 1987 Wave Memory
  { beat: 28.5, action: 'jump' }, // jump through elevated Double-Slit at 29.2 -> Wave Form
  { beat: 30.8, action: 'jump', hold: 0.7 }, // glide cleanly through wave channel at 32.2
  { beat: 33.6, action: 'secondary' }, // phase Retro -> Cosmic: 1974 full wall at 35.0 turns to mist
  { beat: 36.2, action: 'jump', hold: 1.2 }, // swell smoothly -> Qualia #2 (38.1, y 4.3)
  { beat: 36.5, action: 'secondary' }, // phase Cosmic -> Retro: Cosmic full wall at 37.8 turns to mist
  { beat: 39.0, action: 'jump', hold: 0.7 }, // align smoothly into elevated Observer Gate at 40.5

  // 6.2b: 1998 Observer Materializing Bridges (currently Retro)
  { beat: 42.4, action: 'jump' }, // onto Observer Bridge 1 (43.2)
  { beat: 44.1, action: 'jump' }, // onto Observer Bridge 2 (45.3)
  { beat: 45.2, action: 'secondary' }, // phase Retro -> Cosmic: 1974 wall on Bridge 2 (46.5) turns to mist
  { beat: 46.5, action: 'jump' }, // hop cleanly onto Observer Bridge 3 (47.9)

  // 6.2c: 2024 Echo Twin & Breathing Retinal Eye (currently Cosmic)
  { beat: 51.8, action: 'jump' }, // through elevated mirror_sync at 52.5 (Twin appears in 1974 Green!)
  { beat: 54.5, action: 'jump' }, // synced duet leap over twin spike pair at 55.2
  { beat: 56.6, action: 'secondary' }, // phase Cosmic -> Retro: both hero & twin Cosmic walls at 58.0 vanish!
  { beat: 60.2, action: 'jump' }, // jump cleanly through the Breathing Retinal Iris at 61.0
  { beat: 62.6, action: 'jump' }, // through elevated mirror_end at 63.3

  // ---- 6.3 SYMPHONY OF ALL AGES (currently Retro) ----
  { beat: 65.2, action: 'jump' }, // through elevated rift_auto #1 at 66.0 (auto-flips Retro -> Cosmic!)
  { beat: 70.6, action: 'jump' }, // over double spike at 71.4
  { beat: 72.7, action: 'jump' }, // through elevated rift_auto #2 at 73.5 (auto-flips Cosmic -> Retro!)
  { beat: 78.2, action: 'jump' }, // through elevated Double-Slit at 79.0 -> Symphonic Wave Finale
  { beat: 80.8, action: 'secondary' }, // phase Retro -> Cosmic: 1974 full wall at 82.2 turns to mist
  { beat: 83.8, action: 'jump', hold: 1.3 }, // crest smoothly -> Qualia #3 (85.7, y 4.6)
  { beat: 84.0, action: 'secondary' }, // phase Cosmic -> Retro: Cosmic full wall at 85.4 turns to mist
  { beat: 86.8, action: 'jump', hold: 0.8 }, // enter elevated Observer Gate at 88.5

  // ---- 6.4 THE PINHOLE WAS ALWAYS OPEN (currently Retro) ----
  { beat: 91.0, action: 'jump' }, // through elevated Overclock gate at 91.8 (1.24x speed surge!)
  { beat: 95.8, action: 'jump' }, // trigger Synapse Relay at 97.0 (mid-air from High Capacitor at 95.0) -> Starlight Runway!
  { beat: 99.6, action: 'secondary' }, // final phase Retro -> Cosmic: last 1974 curtain at 103.2 turns to mist!
  { beat: 103.4, action: 'jump' } // joyful final leap into the Origin Aperture at 107.2!
];
