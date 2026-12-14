/**
 * World constants shared by physics, rendering and tools. Change them here only;
 * importers must never re-type these literals.
 */

/** z of the rear PCB trace (bus B, Chapter II) — gate `trace_b` moves the hero here. */
export const BUS_B_Z = -4.4;

/** World floor: the hero's bottom rests here under normal gravity. */
export const FLOOR_Y = 0.0;
/** Ceiling line: the hero's bottom rests here under inverted gravity (and ceiling spikes hang from it). */
export const CEILING_Y = 7.6;
/** Top of the playfield (= CEILING_Y + hero height): floor-to-ceiling walls and wave channels end here. */
export const WORLD_TOP_Y = CEILING_Y + 1.0;

/** Speed multiplier of a speed-boost gate (item kind 'overclock') that sets no `boost` of its own. */
export const DEFAULT_CLOCK_BOOST = 1.25;

/** Hero (and Echo Twin) box edge length, world units. */
export const HERO_SIZE = 1.0;

/** Ch III Z-fold 2-lane corridor: z distance between the Left (-1) and Right (+1) lane centres. */
export const CORRIDOR_LANE_WIDTH = 2.8;

/** Ch III Z-fold 2-lane corridor: world z of lane -1 (left) or +1 (right), symmetric about z = 0. */
export function corridorLaneZ(lane: -1 | 1): number {
  return lane * (CORRIDOR_LANE_WIDTH * 0.5);
}

/**
 * Ch IV Echo Twin: world-space bottom of the twin's box for a twin-space height `twinY`
 * (twin space y = height above the twin's own floor under the glass; world bottom = -twinY - 1).
 */
export function twinMirrorY(twinY: number): number {
  return -twinY - 1.0;
}
