import type { RouteStep } from './types';

/**
 * Chapter III reference route for `npm run sim -- 3` — completes THE INTERFACE with all 3 qualia.
 * Space (held = auto-hop / wave crest) plus Shift / Right-Click ('secondary') to toggle between
 * Left (-1) and Right (+1) lanes in the 2-lane Z-corridor (starts on Left lane -1 on z_fold).
 * Inside the corridor the hero runs 1.12× faster than the item grid, so obstacles at item beat B
 * arrive around music beat 41 + (B − 41) / 1.12 (see src/chapters/ch3_interface.ts).
 */
export const route: RouteStep[] = [
  // 3.1 — observer-materialised steps over the spike pairs
  { beat: 3, action: 'jump', hold: 3 }, // hold: hop up the 6.1 / 7.6 steps …
  { beat: 8.5, action: 'jump', hold: 2 }, // … onto 9.1 → Qualia #1 (9.45), on toward the 11.4 relay
  { beat: 11, action: 'jump' }, // relay over the 11.1 spikes onto 12.9; high capacitor 15.8 → 17.3

  // 3.2 — inverted gravity (invert_y portal at 20.5)
  { beat: 19, action: 'jump' }, // up through the elevated invert_y aperture
  { beat: 23.5, action: 'jump', hold: 3 }, // ceiling steps 26.2 / 27.7 → Qualia #2 (28.05)
  { beat: 29.5, action: 'jump' }, // 30.8 relay …
  { beat: 31.5, action: 'jump', hold: 3 }, // … onto 32.3 and along the ceiling
  { beat: 37, action: 'jump', hold: 3 }, // drop through the restore_y portal (37.6) and hop to the z_fold

  // 3.3 THE THIRD AXIS (2-LANE Z-CORRIDOR) — z_fold portal at 41 (enters on Left lane -1)
  { beat: 43.5, action: 'secondary' }, // Left → Right (+1): dodge Left bulkhead (45.6)
  { beat: 46.2, action: 'secondary' }, // Right → Left (-1): dodge Right bulkhead (47.8)
  { beat: 48.25, action: 'jump' }, // jump dual-lane laser tripwire (50.0)
  { beat: 50.0, action: 'secondary' }, // Left → Right (+1): dodge Left bulkhead (52.2)
  { beat: 52.0, action: 'secondary' }, // Right → Left (-1): dodge Right bulkhead (54.2)
  { beat: 54.0, action: 'jump' }, // jump dual-lane laser tripwire (56.4)
  { beat: 55.6, action: 'secondary' }, // Left → Right (+1): dodge Left bulkhead (58.4)
  { beat: 57.4, action: 'secondary' }, // Right → Left (-1): zig-zag Right bulkhead (60.2)
  { beat: 59.0, action: 'secondary' }, // Left → Right (+1): zig-zag Left bulkhead (62.0)
  { beat: 60.8, action: 'jump' }, // jump final laser tripwire (64.0)
  { beat: 62.2, action: 'secondary' }, // Right → Left (-1): dodge final Right bulkhead (66.4) → Qualia #3!
  { beat: 65.0, action: 'jump' }, // through the wide 2-lane z_unfold exit arch (69.2)

  // 3.4 BREAKING THE VIEWPORT — double_slit at 72, five viewport frames
  { beat: 68.5, action: 'jump', hold: 1 }, // up through the elevated double slit → wave; frame 1 low
  { beat: 72, action: 'jump', hold: 1 }, // frame 2 high (77.3)
  { beat: 76, action: 'jump', hold: 2 }, // frame 3 deep low (80.0) → frame 4 high (82.7)
  { beat: 79, action: 'jump', hold: 2 },
  { beat: 84.5, action: 'jump', hold: 2 } // frame 5 vanishing centre (85.4) → exit aperture
];
