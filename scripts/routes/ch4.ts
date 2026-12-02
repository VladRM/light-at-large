import type { RouteStep } from './types';

/**
 * Chapter IV reference route for `npm run sim -- 4` — completes THE RETINA with all 3 qualia.
 * Jumps only (one button). Every input is on a beat or a deliberate half-beat
 * (see src/chapters/ch4_retina.ts).
 */
export const route: RouteStep[] = [
  // 4.1 OPTIC CROSSING — the retina (raised iris 7.75): jump on 7
  { beat: 7, action: 'jump' },
  // optic nerve: jump, then synapse taps every 1.5 beats; 15.5 = optional 4th node (Qualia #1)
  { beat: 10, action: 'jump' },
  { beat: 11, action: 'jump' },
  { beat: 12.5, action: 'jump' },
  { beat: 14, action: 'jump' },
  { beat: 15.5, action: 'jump' }, // optional → Qualia #1

  // 4.2 THE ECHO
  { beat: 20, action: 'jump' }, // mirror_sync portal
  { beat: 23, action: 'jump' }, // (a) one jump saves both
  { beat: 25, action: 'jump' },
  { beat: 28, action: 'jump' }, // (b) for the twin
  { beat: 30, action: 'jump' },
  { beat: 33, action: 'jump' }, // (c) for the twin …
  { beat: 34.5, action: 'jump' }, // … then for me
  { beat: 37, action: 'jump' }, // optional → Qualia #2 (twin space)
  { beat: 40, action: 'jump' }, // (d) onto glass span 1
  { beat: 41.5, action: 'jump' }, // onto glass span 2
  { beat: 43, action: 'jump' }, // off the glass
  { beat: 44.5, action: 'jump' }, // synapse tap (no echo)

  // 4.3 THE CALL
  { beat: 49, action: 'jump' }, // lead portal
  { beat: 53, action: 'jump' }, // answers (one beat after each call)
  { beat: 56, action: 'jump' },
  { beat: 59, action: 'jump' },
  { beat: 60.5, action: 'jump' },
  { beat: 64, action: 'jump' },
  { beat: 65.5, action: 'jump' }, // free call → Qualia #3
  { beat: 67, action: 'jump' },

  // 4.4 COHERENT HORIZON
  { beat: 71, action: 'jump' }, // twin_shift 0.5
  { beat: 73, action: 'jump' }, // half-beat echo
  { beat: 74.5, action: 'jump' },
  { beat: 78, action: 'jump' }, // twin_shift 0
  { beat: 81, action: 'jump' }, // unison
  { beat: 83, action: 'jump' },
  { beat: 85, action: 'jump' }, // double_slit → wave
  { beat: 87, action: 'jump', hold: 1 }, // swell 1 → crest lens 88.75
  { beat: 91, action: 'jump', hold: 0.5 }, // small hop → lens 92
  { beat: 93, action: 'jump', hold: 0.75 } // swell 3 → through the exit aperture
];
