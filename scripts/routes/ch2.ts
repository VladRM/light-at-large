import type { RouteStep } from './types';

/**
 * Chapter II reference route for `npm run sim -- 2` — completes DUALITY with all 3 qualia.
 * One button: particle jumps (held = auto-hop on landing) and Wave Form holds (crest while held,
 * fall to the trough on release). On beats / half-beats (see src/chapters/ch2_duality.ts).
 */
export const route: RouteStep[] = [
  // 2.1 CLOCKED LOGIC
  { beat: 3.5, action: 'jump', hold: 3 }, // hold: hop the 4.2 register, the 6.0 resistors, onto 7.9 …
  { beat: 8, action: 'jump' }, // … up to the bobbing 9.5 register
  { beat: 11, action: 'jump', hold: 1.5 }, // relay vault over the 11.6 trench, hop off the 13.1 pad
  // boost capacitor 14.5 → elevated register 15.8 → Qualia #1
  { beat: 18, action: 'jump', hold: 1.5 }, // 19.0 relay over the 18.6 valley onto the pre-gate register

  // 2.2 THE SILICON VIA (LAYER B)
  { beat: 22, action: 'jump', hold: 1.5 }, // through the elevated trace_b via (22.5), hop the 24.9 arcs
  { beat: 27, action: 'jump', hold: 1.5 }, // 27.6 relay onto the 28.9 register …
  { beat: 30, action: 'jump' }, // … Qualia #2 (hidden bus signal), on to the 30.8 span
  // high capacitor 33.8 → 35.3 landing
  { beat: 39, action: 'jump', hold: 1.5 }, // 38.6 arcs, then through the trace_a return via (40.5)

  // 2.3 THE DOUBLE-SLIT EXPERIMENT
  { beat: 44, action: 'jump', hold: 1 }, // jump through the double slit (43.0) → wave; crest …
  { beat: 47.5, action: 'jump', hold: 1 }, // … fringe 2 high crest (48.6)
  { beat: 52, action: 'jump', hold: 3 }, // long crest over the destructive node → Qualia #3 (54.5, y 5.95)
  { beat: 56.5, action: 'jump', hold: 0.75 }, // fringe 4 high crest (57.4)
  { beat: 59.5, action: 'jump', hold: 0.5 }, // fringe 5 deep trough (60.2) — short lift only
  { beat: 63.5, action: 'jump', hold: 2 }, // fringe 6 convergence (63.0) → through the observer gate (66.0)

  // 2.4 ALLOCATING THE Z-AXIS
  { beat: 69.5, action: 'jump' }, // through the overclock portal (69.5); high capacitor 72.6
  { beat: 75.5, action: 'jump', hold: 2.75 }, // hop across all three Z-risers (76.3–79.7)
  { beat: 79.85, action: 'jump' }, // off the third riser and over the 81.6 resistors …
  { beat: 81.25, action: 'jump' }, // … tap the apex relay onto the last riser
  { beat: 84.5, action: 'jump' } // jump from the runout into the exit
];
