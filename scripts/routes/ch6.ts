import type { RouteStep } from './types';

/**
 * Chapter VI reference route for `npm run sim -- 6` — completes MIND AT LARGE with all 3 qualia.
 * Jump / wave holds on Space, Quantum Phase taps on Shift ('secondary'). The hero starts in the
 * ∞ Cosmic layer; cosmic-only walls are passable from 1974 Retro and vice versa
 * (see src/chapters/ch6_mind_at_large.ts).
 */
export const route: RouteStep[] = [
  // 6.1 SUPERPOSITION
  { beat: 5, action: 'jump' }, // over the double spike at 6
  { beat: 6.5, action: 'secondary' }, // phase → Retro: the cosmic wall at 12.5 turns to mist
  { beat: 12.5, action: 'jump' }, // leap through the cosmic wall → Qualia #1 (13.0, y 2.2)
  { beat: 14, action: 'secondary' }, // phase → Cosmic before the retro wall at 20 (sky bridge needs no input)

  // 6.2 BOUNDLESS WAVE — double_slit at 31.5 turns the hero into a wave
  { beat: 33.5, action: 'jump', hold: 0.75 }, // swell through channel 1 …
  { beat: 33.5, action: 'secondary' }, // … and phase → Retro for the full-height cosmic wall at 39.5
  { beat: 38.5, action: 'jump', hold: 3 }, // long crest → Qualia #2 (40.0, y 4.2), glide through channel 2
  { beat: 41.5, action: 'secondary' }, // phase → Cosmic for the retro wall at 47.5; observer_gate at 51.5

  // 6.3 ECHO OF ALL AGES — inverted rail (invert_y at 55); rift_auto at 62 phases us back to Retro
  { beat: 58, action: 'jump' }, // over the ceiling spike at 59
  { beat: 63.5, action: 'jump' }, // over the ceiling substrate at 65
  { beat: 68.5, action: 'jump' }, // over the ceiling spike at 69.5; restore_y at 72.5

  // 6.4 THE RETURN — overclock 76.5, high capacitor 79.5 launch
  { beat: 82, action: 'jump' } // onto the 84.3 ledge → Qualia #3 (84.7); the final cosmic wall is mist from Retro
];
