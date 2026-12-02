import type { RouteStep } from './types';

/**
 * Chapter I reference route for `npm run sim -- 1` — completes THE PINHOLE with all 3 qualia.
 * One button; holding it auto-hops on every landing (`hold: 2` = two quick hops up a staircase).
 * All inputs are on a beat or a half-beat (see src/chapters/ch1_pinhole.ts).
 */
export const route: RouteStep[] = [
  // 1.1 BOOT & CLOCK
  { beat: 5, action: 'jump' }, // voltage spike at 6
  { beat: 9, action: 'jump' }, // voltage spike at 10
  { beat: 12, action: 'jump', hold: 2 }, // hold: auto-hop up the 13.5 stairs …
  { beat: 14.5, action: 'jump' }, // … top step → Qualia #1

  // 1.2 LEAVING THE LINE — sky bridge from 22 over the spike row
  { beat: 21, action: 'jump', hold: 2 }, // hold: hop onto spans 1 and 2 …
  { beat: 23.5, action: 'jump' }, // … span 3 (2.6 high) → Qualia #2

  // 1.3 EXCITATION
  { beat: 35, action: 'jump', hold: 2 }, // boost capacitor 35.5 + held re-hop clears the 37 spikes onto 38.2
  { beat: 40, action: 'jump' }, // up to the 40.2 relay over the 40.5 spikes, onto 42.2
  { beat: 45.5, action: 'jump' }, // spike at 46.5
  { beat: 47.5, action: 'jump', hold: 2 }, // hold: hop up the floating 49 stairs → Qualia #3

  // 1.4 BUFFER OVERFLOW
  { beat: 54, action: 'jump' }, // through the elevated overclock portal (55.5)
  { beat: 57.5, action: 'jump' }, // spike at 59; then the 62 capacitor launches us
  { beat: 64, action: 'jump' }, // onto the 64.5 substrate
  { beat: 67.5, action: 'jump' } // over the last spike and through the exit aperture
];
