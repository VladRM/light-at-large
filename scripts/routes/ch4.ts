import type { RouteStep } from './types';

/**
 * Chapter IV reference route for `npm run sim -- 4` — completes THE RETINA with all 3 qualia.
 * One button: jumps, synapse taps, and Wave Form holds. Every input is on a beat or a deliberate
 * half-beat (see src/chapters/ch4_retina.ts).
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

  // 4.2 ONE MOTION — the twin jumps with you (mirror_sync, delay 0)
  { beat: 20, action: 'jump' }, // mirror_sync portal
  { beat: 23, action: 'jump' }, // (a) above
  { beat: 25, action: 'jump' }, // below
  { beat: 27, action: 'jump' }, // both
  { beat: 29, action: 'jump' }, // (b) dotted phrase: below …
  { beat: 30.5, action: 'jump' }, // … above …
  { beat: 32, action: 'jump' }, // … both (double)
  { beat: 35, action: 'jump' }, // (c) onto the glass span (twin over its prism)
  { beat: 36.5, action: 'jump' }, // for the twin (your span is clear)
  { beat: 38, action: 'jump' }, // both (prism on the span + under the glass)
  { beat: 41, action: 'jump' }, // (d) twin prism …
  { beat: 42, action: 'jump' }, // … synapse tap over the blind-spot bank (yours alone)
  { beat: 45, action: 'jump' }, // (e) both
  { beat: 46.5, action: 'jump' }, // optional → Qualia #2 (twin space)

  // 4.3 COHERENT HORIZON — one wave on both sides of the glass
  { beat: 51, action: 'jump' }, // double_slit → wave
  { beat: 54, action: 'jump', hold: 1 }, // W1 swell 1 → your lens 55.4 (a full beat for Qualia #3; ¾ also passes)
  { beat: 58, action: 'jump', hold: 1 }, // swell 2 → twin lens 59.5
  { beat: 62, action: 'jump', hold: 0.5 }, // W2 half-beat swell (rest on 64)
  { beat: 66, action: 'jump', hold: 0.5 }, // half-beat swell (rest on 68)
  { beat: 70, action: 'jump', hold: 1 }, // W3 the narrowing corridor
  { beat: 74, action: 'jump', hold: 0.75 } // the last breath → mirrored lenses → exit aperture
];
