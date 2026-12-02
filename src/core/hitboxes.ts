/**
 * Collision geometry shared by PhysicsEngine and any renderer debug overlay.
 *
 * Every function here is pure and returns the exact numbers physics compares against, so an overlay
 * that draws these boxes draws precisely what collides. Boxes are axis-aligned in the x/y plane,
 * in whatever space the caller's y lives in (world space for the hero, twin space for the Echo Twin —
 * see ChapterBuilder's TWIN-SPACE CONVENTION).
 *
 * NOTE: offsets are stored as explicit literals (0.76, 0.82 …) rather than derived (1 - 0.24) so the
 * floating-point results stay bit-identical to the original inline physics code.
 */
import type { LevelItem } from './types';

export interface Aabb {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Strict overlap test (touching edges do not overlap) — the comparison every hit check uses. */
export function aabbOverlap(a: Aabb, b: Aabb): boolean {
  return a.maxX > b.minX && a.minX < b.maxX && a.maxY > b.minY && a.minY < b.maxY;
}

// ---- Hero / Echo Twin --------------------------------------------------------------------------

/** Solid body (substrates, capacitors, gates, iris): inset 0.08 on x, full height. Offsets from the box origin. */
export const HERO_BODY_LEFT = 0.08;
export const HERO_BODY_RIGHT = 0.92;
/** Forgiving hurtbox (spikes, veil, corridor obstacles): inset 0.24 on x, 0.18 on y. Offsets from the box origin. */
export const HERO_HURT_LEFT = 0.24;
export const HERO_HURT_RIGHT = 0.76;
export const HERO_HURT_BOTTOM = 0.18;
export const HERO_HURT_TOP = 0.82;

/** Solid body box of a 1×1 hero (or twin) whose bottom-left corner is (x, y). */
export function heroBodyBox(x: number, y: number): Aabb {
  return { minX: x + HERO_BODY_LEFT, maxX: x + HERO_BODY_RIGHT, minY: y, maxY: y + 1.0 };
}

/** Forgiving inner hurtbox of a 1×1 hero (or twin) whose bottom-left corner is (x, y). */
export function heroHurtbox(x: number, y: number): Aabb {
  return {
    minX: x + HERO_HURT_LEFT,
    maxX: x + HERO_HURT_RIGHT,
    minY: y + HERO_HURT_BOTTOM,
    maxY: y + HERO_HURT_TOP
  };
}

// ---- Items -------------------------------------------------------------------------------------

/**
 * Lethal core of a spike (`hazard`) at bobbed y `iy`: middle half on x; on y the tip-side 72 % for
 * `dir: 'up'`, or the hanging 72 % for `dir: 'down'` (0.04 trimmed at the base).
 */
export function spikeHitbox(item: LevelItem, iy: number): Aabb {
  return {
    minX: item.x + item.w * 0.25,
    maxX: item.x + item.w * 0.75,
    minY: iy + (item.dir === 'down' ? item.h * 0.28 : 0.04),
    maxY: iy + (item.dir === 'down' ? item.h - 0.04 : item.h * 0.72)
  };
}

/** Ch V veil beam / pillar lethal box at bobbed y `iy`: inset 0.14 on x and 0.12 on y. */
export function veilHitbox(item: LevelItem, iy: number): Aabb {
  return {
    minX: item.x + 0.14,
    maxX: item.x + item.w - 0.14,
    minY: iy + 0.12,
    maxY: iy + item.h - 0.12
  };
}

// ---- Qualia pickup -----------------------------------------------------------------------------

/** Qualia pickup reach from the orb centre to the swept hero centre, per axis (inclusive). */
export const QUALIA_REACH_X = 1.5;
export const QUALIA_REACH_Y = 1.65;

/**
 * Swept pickup test: the hero's centre path this step is the box spanned by its old and new
 * bottom-left corners (+0.5); the orb is collected if the nearest point of that box lies within
 * QUALIA_REACH_X / QUALIA_REACH_Y of the orb centre. `iy` is the orb's bobbed y; y values are in
 * the collector's own space (world for the hero, twin space for the Echo Twin).
 */
export function qualiaSweepHit(
  item: LevelItem,
  iy: number,
  prevX: number,
  x: number,
  prevY: number,
  y: number
): boolean {
  const cx = item.x + item.w * 0.5;
  const cy = iy + item.h * 0.5;
  const minPx = Math.min(prevX, x) + 0.5;
  const maxPx = Math.max(prevX, x) + 0.5;
  const minPy = Math.min(prevY, y) + 0.5;
  const maxPy = Math.max(prevY, y) + 0.5;
  const nearX = Math.max(minPx, Math.min(cx, maxPx));
  const nearY = Math.max(minPy, Math.min(cy, maxPy));
  return Math.abs(nearX - cx) <= QUALIA_REACH_X && Math.abs(nearY - cy) <= QUALIA_REACH_Y;
}

/**
 * For overlays: the region the hero's CENTRE must reach to collect the orb (centre ± reach).
 * Equivalent to qualiaSweepHit up to floating-point rounding at the exact boundary.
 */
export function qualiaPickupBox(item: LevelItem, iy: number): Aabb {
  const cx = item.x + item.w * 0.5;
  const cy = iy + item.h * 0.5;
  return { minX: cx - QUALIA_REACH_X, maxX: cx + QUALIA_REACH_X, minY: cy - QUALIA_REACH_Y, maxY: cy + QUALIA_REACH_Y };
}

// ---- Broadphase --------------------------------------------------------------------------------

/** Items are only tested while they overlap [heroX - BEHIND, heroX + AHEAD] on x. */
export const BROADPHASE_BEHIND = 2.4;
export const BROADPHASE_AHEAD = 3.4;

/** True when the item is outside the collision window around the hero's x (skip it this step). */
export function outsideBroadphase(item: LevelItem, heroX: number): boolean {
  return item.x + item.w < heroX - BROADPHASE_BEHIND || item.x > heroX + BROADPHASE_AHEAD;
}
