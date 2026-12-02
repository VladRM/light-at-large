import type { RouteStep } from './types';

/**
 * Chapter III reference route for `npm run sim -- 3` — completes THE INTERFACE with all 3 qualia.
 * Space (held = auto-hop / wave crest) plus A / D lane switches in the Z-corridor ('left' /
 * 'right'). Inside the corridor the hero runs 1.12× faster than the item grid, so obstacles at item
 * beat B arrive around music beat 41 + (B − 41) / 1.12 (see src/chapters/ch3_interface.ts).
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

  // 3.3 THE THIRD AXIS (Z-CORRIDOR) — z_fold portal at 41
  { beat: 41, action: 'left' }, // → lane −1: dodge the centre bulkhead (45.6)
  { beat: 45.5, action: 'right' }, // → centre: thread 47.8 …
  { beat: 47.5, action: 'left' }, // … → lane −1 for the 52.2 chicane
  { beat: 48, action: 'jump' }, // laser tripwire 50.0
  { beat: 52, action: 'right' }, // S-chicane across to the right lane …
  { beat: 52.5, action: 'right' }, // … (54.2), hold right through 58.4
  { beat: 54.5, action: 'jump' }, // laser tripwire 56.4
  { beat: 57.5, action: 'left' }, // snap centre (60.4)
  { beat: 59.5, action: 'left' }, // snap left (62.4)
  { beat: 61.5, action: 'jump' }, // tripwire 64.2 …
  { beat: 62.5, action: 'right' }, // … realign centre → vanishing-point gate, Qualia #3 (66.4)
  { beat: 65, action: 'jump' }, // through the z_unfold exit arch (69.2)

  // 3.4 BREAKING THE VIEWPORT — double_slit at 72, five viewport frames
  { beat: 68.5, action: 'jump', hold: 1 }, // up through the elevated double slit → wave; frame 1 low
  { beat: 72, action: 'jump', hold: 1 }, // frame 2 high (77.3)
  { beat: 76, action: 'jump', hold: 2 }, // frame 3 deep low (80.0) → frame 4 high (82.7)
  { beat: 79, action: 'jump', hold: 2 },
  { beat: 84.5, action: 'jump', hold: 2 } // frame 5 vanishing centre (85.4) → exit aperture
];
