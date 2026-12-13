import type { RouteStep } from './types';

/**
 * Chapter III reference route for `npm run sim -- 3` — completes THE INTERFACE with all 3 qualia.
 * Space (held = auto-hop / wave crest) plus Shift / Right-Click ('secondary') to toggle between
 * Left (-1) and Right (+1) lanes in the 2-lane Z-corridor (starts on Left lane -1 on z_fold).
 * Inside the corridor the hero runs 1.12× faster than the item grid, so obstacles at item beat B
 * in the second fold arrive around music beat 40.25 + (B − 41) / 1.12 (see src/chapters/ch3_interface.ts).
 */
export const route: RouteStep[] = [
  // 3.1 — observer-materialised steps over the spike pairs
  { beat: 3, action: 'jump', hold: 3 }, // hold: hop up the 6.1 / 7.6 steps …
  { beat: 8.5, action: 'jump', hold: 2 }, // … onto 9.1 → Qualia #1 (9.45), hop into the first Z-fold
  { beat: 12.9, action: 'secondary' },
  { beat: 14.85, action: 'secondary' },
  { beat: 16.8, action: 'jump' },
  { beat: 18.25, action: 'jump' }, // up through the elevated invert_y aperture
  { beat: 22.75, action: 'jump', hold: 3 }, // ceiling steps 26.2 / 27.7 → Qualia #2 (28.05)
  { beat: 28.75, action: 'jump' }, // 30.8 relay …
  { beat: 30.75, action: 'jump', hold: 3 }, // … onto 32.3 and along the ceiling
  { beat: 36.25, action: 'jump', hold: 3 }, // drop through the restore_y portal (37.6) and hop to the z_fold

  // 3.3 THE THIRD AXIS (2-LANE Z-CORRIDOR) — z_fold portal at 41 (enters on Left lane -1)
  { beat: 42.75, action: 'secondary' }, // Left → Right (+1): dodge Left bulkhead (45.6)
  { beat: 45.45, action: 'secondary' }, // Right → Left (-1): dodge Right bulkhead (47.8)
  { beat: 47.5, action: 'jump' }, // jump dual-lane laser tripwire (50.0)
  { beat: 49.25, action: 'secondary' }, // Left → Right (+1): dodge Left bulkhead (52.2)
  { beat: 51.25, action: 'secondary' }, // Right → Left (-1): dodge Right bulkhead (54.2)
  { beat: 53.25, action: 'jump' }, // jump dual-lane laser tripwire (56.4)
  { beat: 54.85, action: 'secondary' }, // Left → Right (+1): dodge Left bulkhead (58.4)
  { beat: 56.65, action: 'secondary' }, // Right → Left (-1): zig-zag Right bulkhead (60.2)
  { beat: 58.25, action: 'secondary' }, // Left → Right (+1): zig-zag Left bulkhead (62.0)
  { beat: 60.05, action: 'jump' }, // jump final laser tripwire (64.0)
  { beat: 61.45, action: 'secondary' }, // Right → Left (-1): dodge final Right bulkhead (66.4) → Qualia #3!
  { beat: 64.25, action: 'jump' }, // through the wide 2-lane z_unfold exit arch (69.2)

  // 3.4 BREAKING THE VIEWPORT — double_slit at 72, five viewport frames
  { beat: 67.75, action: 'jump', hold: 1 }, // up through the elevated double slit → wave; frame 1 low
  { beat: 71.25, action: 'jump', hold: 1 }, // frame 2 high (77.3)
  { beat: 75.25, action: 'jump', hold: 2 }, // frame 3 deep low (80.0) → frame 4 high (82.7)
  { beat: 78.25, action: 'jump', hold: 2 },
  { beat: 83.75, action: 'jump', hold: 2 } // frame 5 vanishing centre (85.4) → exit aperture
];
