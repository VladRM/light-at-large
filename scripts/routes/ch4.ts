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

  // 4.2 ONE MOTION — the twin jumps with you (mirror_sync, delay 0); each mind has its own floor and roof
  { beat: 20, action: 'jump' }, // mirror_sync portal
  { beat: 23, action: 'jump' }, // (a) dotted run: twin prism …
  { beat: 24.5, action: 'jump' }, // … your prism …
  { beat: 26, action: 'jump' }, // … both (double under the glass)
  { beat: 28.5, action: 'jump' }, // (b) your prism + lift the twin onto its glass step
  { beat: 29.5, action: 'jump' }, // synapse tap over your bank (twin stays under its low roof)
  { beat: 32.5, action: 'jump' }, // off-beat after the twin's roof: both (twin's prism on its step)
  { beat: 35.5, action: 'jump' }, // (c) off-beat after YOUR roof: twin prism
  { beat: 36.5, action: 'jump' }, // synapse tap over your bank (twin under its low roof)
  { beat: 38.5, action: 'jump' }, // your prism → (d) climax chain …
  { beat: 40, action: 'jump' }, // … onto your span, twin prism …
  { beat: 41.5, action: 'jump' }, // … twin climbs its step, your prism on the span …
  { beat: 43, action: 'jump' }, // … both, on raised floors …
  { beat: 44.5, action: 'jump' }, // … off your span: both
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
