import type { RouteStep } from './types';

/**
 * Chapter V reference route for `npm run sim -- 5` — completes THE VEIL with all 3 qualia.
 * Jumps and Wave Form holds only: every Veil beam / pillar is cleared by geometry, so this route
 * never needs Chrono-Dilate (it only slows time; beams are lethal either way). On beats /
 * half-beats (see src/chapters/ch5_veil.ts).
 */
export const route: RouteStep[] = [
  // 5.1 OUTER = INNER — jumping at 5 skips the 5.5 boost capacitor so we can climb the bridge
  { beat: 5, action: 'jump' },
  { beat: 6.5, action: 'jump' }, // onto sky-bridge span 1 (7.8, y 1.8) …
  { beat: 7.5, action: 'jump', hold: 2 }, // … held: hop spans 2 and 3 → Qualia #1; relay / substrate pass overhead

  // 5.2 FIRST MEMBRANE — double_slit at 25 → wave
  { beat: 27, action: 'jump', hold: 0.75 }, // crest into the raised channel (29) and back down under the 32.5 beam
  { beat: 31, action: 'jump', hold: 3 }, // long crest over the 32.5 beam, sink into the low channel (36) → Qualia #2
  { beat: 41, action: 'jump', hold: 0.75 }, // under the high 39.5 beam, lift into channel 43; observer_gate 46.5

  // 5.3 SECOND MEMBRANE — inverted rail (invert_y at 50)
  { beat: 53, action: 'jump' }, // ceiling spike at 54
  { beat: 59, action: 'jump' }, // past the 57.5 beam onto the 60.5 ceiling ledge → Qualia #3 (61)
  { beat: 64, action: 'jump' }, // ceiling spikes at 65; restore_y at 68.5

  // 5.4 OPENING THE APERTURE — overclock 71.8
  { beat: 73.5, action: 'jump' }, // over the 75 veil pillar; high capacitor 78.5 launches over relay / ledge
  { beat: 84, action: 'jump' } // off the 83.6 ledge, over the last floor beam (88) into the aperture
];
