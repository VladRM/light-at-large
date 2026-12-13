import type { RouteStep } from './types';

/**
 * Chapter I reference route for `npm run sim -- 1` — completes THE PINHOLE with all 5 qualia.
 * One button; holding it auto-hops up the steps, while a fresh press activates a nearby relay.
 */
export const route: RouteStep[] = [
  { beat: 3.25, action: 'jump' }, // clear the first discharge
  { beat: 8.75, action: 'jump' }, // collect the first coin after landing
  { beat: 12.5, action: 'jump' }, // jump toward the practice orb
  { beat: 13.25, action: 'jump' }, // tap again for the second coin

  { beat: 16.75, action: 'jump', hold: 3 }, // climb, then release to drop onto the coin's boost pad
  { beat: 25.75, action: 'jump' }, // clear the discharge before the burned line
  { beat: 27.6, action: 'jump' }, // reach the first fixed ledge
  { beat: 35.5, action: 'jump' }, // land on the descending shelves
  { beat: 40.7, action: 'jump' }, // leap to the raised boost pad

  { beat: 48.95, action: 'jump' },
  { beat: 49.7, action: 'jump' }, // orb across the long spike bank
  { beat: 54.2, action: 'jump' }, // hop between shelves
  { beat: 59.65, action: 'jump' },
  { beat: 63.9, action: 'jump' }, // tap the orb off the pad and through Overclock

  { beat: 67.9, action: 'jump' },
  { beat: 69.6, action: 'jump' }, // jump again from the landing shelf
  { beat: 72.55, action: 'jump' }, // land on the bridge over the break
  { beat: 78.95, action: 'jump' }, // jump from the fixed bridge
  { beat: 81.05, action: 'jump' },
  { beat: 85.6, action: 'jump' },
  { beat: 87.6, action: 'jump' },
  { beat: 88.65, action: 'jump' } // take the high route through the exit
];
