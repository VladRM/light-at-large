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
import { asOrbitalBridge } from './itemKinds';
import type { HeroState, LevelItem } from './types';
import { getIrisOpening, IRIS_FORGIVENESS } from './iris';
import {
  CLOCK_BEAM_HALF_THICKNESS,
  clockHandLengths,
  getClockBeamSegment,
  getOrbitalPos,
  getShutterState,
  SHUTTER_FORGIVENESS
} from './veil';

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

// A charged contact closes as you approach. Retinal tissue contracts in
// travelling pulses. Their maximum extension stays inside the authored cell.
export function hazardReach(item: LevelItem, heroX: number, time: number) {
  if (item.visualStyle === 'caustic_knot') return 1;
  const distance = Math.abs(item.x - heroX);
  const approach = Math.min(1, Math.max(0, (distance - 0.8) / 7));
  switch (item.faultEra) {
    case 1: return 1 - 0.34 * approach;
    case 2: return 1 - 0.62 * approach;
    case 3: return 1 - 0.45 * approach;
    case 4: return 0.82 + 0.18 * Math.cos(time * 4.8 - item.x * 0.81);
    case 6: return 1 - 0.5 * approach;
    case undefined:
    case 0:
    case 7:
    case 5: return 1;
  }
}

export function hazardHitbox(item: LevelItem, iy: number, heroX: number, time: number): Aabb {
  const height = item.h * hazardReach(item, heroX, time);
  return {
    minX: item.x + item.w * 0.25,
    maxX: item.x + item.w * 0.75,
    minY: iy + (item.dir === 'down' ? item.h - height * 0.72 : height * 0.04),
    maxY: iy + (item.dir === 'down' ? item.h - height * 0.04 : height * 0.72)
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

/** Solid block (substrate, hero or twin space) at bobbed y `iy`: the full item rectangle, tested against the body box. */
export function solidBox(item: LevelItem, iy: number): Aabb {
  return { minX: item.x, maxX: item.x + item.w, minY: iy, maxY: iy + item.h };
}

/** Capacitor trigger at bobbed y `iy`: the item rectangle extended 0.35 upward, tested against the body box. */
export function capacitorTriggerBox(item: LevelItem, iy: number): Aabb {
  return { minX: item.x, maxX: item.x + item.w, minY: iy, maxY: iy + item.h + 0.35 };
}

/**
 * `requireAperture` gate: the window (un-bobbed `item.y`) the body box must stay strictly inside on y while it
 * overlaps the gate's x span. Outside it, the base / observer housing can collapse the hero (see resolveItems).
 */
export function gateApertureBox(item: LevelItem): Aabb {
  return { minX: item.x, maxX: item.x + item.w, minY: item.y + 0.12, maxY: item.y + item.h - 0.12 };
}

/** Ch III corridor obstacle at bobbed y `iy`: the hurtbox bottom must be at or above this (low bars: 1.0). */
export function corridorObstacleTop(item: LevelItem, iy: number): number {
  return item.corridorKind === 'low_bar' ? 1.0 : iy + item.h;
}

/**
 * Iris gate pupil at bobbed y `iy` (pupil centre): while the hurtbox overlaps the membrane on x, the body box must
 * stay within [minY, maxY] (opening ± IRIS_FORGIVENESS).
 */
export function irisPupilBox(item: LevelItem, iy: number, musicTime: number, bpm: number): Aabb {
  const half = getIrisOpening(item, musicTime, bpm) * 0.5;
  return { minX: item.x, maxX: item.x + item.w, minY: iy - half - IRIS_FORGIVENESS, maxY: iy + half + IRIS_FORGIVENESS };
}

/**
 * Ch V `veil_shutter` safe aperture window at `veilTime`: while the hero hurtbox overlaps the shutter on x,
 * the body box must stay inside [minY, maxY] (opening ± SHUTTER_FORGIVENESS).
 */
export function veilShutterApertureBox(item: LevelItem, veilTime: number, bpm: number): Aabb {
  const s = getShutterState(item, veilTime, bpm);
  return {
    minX: item.x,
    maxX: item.x + item.w,
    minY: s.gapBottom - SHUTTER_FORGIVENESS,
    maxY: s.gapTop + SHUTTER_FORGIVENESS
  };
}

/** Ch V `orbital_bridge` solid platform box at `veilTime`. */
export function orbitalBridgeBox(item: LevelItem, veilTime: number, bpm: number): Aabb {
  const p = getOrbitalPos(item, veilTime, bpm);
  return { minX: p.x, maxX: p.x + item.w, minY: p.y, maxY: p.y + item.h };
}

/**
 * Exact segment-vs-expanded-AABB overlap test (Liang-Barsky slab method) for Ch V rotating `clock_beam`.
 * Expands `box` by `CLOCK_BEAM_HALF_THICKNESS` on all sides and tests the hands' centreline segment
 * (hour-hand tip -> hub -> minute-hand tip; both hands are lethal along their whole length).
 */
export function clockBeamHitsBox(item: LevelItem, veilTime: number, bpm: number, box: Aabb): boolean {
  const seg = getClockBeamSegment(item, veilTime, bpm);
  const r = CLOCK_BEAM_HALF_THICKNESS;
  const minX = box.minX - r;
  const maxX = box.maxX + r;
  const minY = box.minY - r;
  const maxY = box.maxY + r;
  const dx = seg.x1 - seg.x0;
  const dy = seg.y1 - seg.y0;

  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (seg.x0 < minX || seg.x0 > maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - seg.x0) * inv;
    let t2 = (maxX - seg.x0) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-8) {
    if (seg.y0 < minY || seg.y0 > maxY) return false;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - seg.y0) * inv;
    let t2 = (maxY - seg.y0) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return true;
}

/** Ch V `surrender_wall` approach zone (holding SHIFT inside this span flips the Chrono halo to ∞). */
export const SURRENDER_APPROACH_LEAD = 16.5;

export function inSurrenderApproach(item: LevelItem, heroX: number): boolean {
  return heroX >= item.x - SURRENDER_APPROACH_LEAD && heroX <= item.x + item.w + 2.0;
}

/** Relay reach: a press fires the relay while the hero centre is within this distance of the relay centre. */
export const RELAY_REACH = 1.6;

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
  const pad = item.kind === 'clock_beam' ? clockHandLengths(item).minuteLen : item.kind === 'orbital_bridge' ? Math.abs(asOrbitalBridge(item).veilAmpX) : 0;
  return item.x + item.w + pad < heroX - BROADPHASE_BEHIND || item.x - pad > heroX + BROADPHASE_AHEAD;
}

/**
 * Collision filter: collected items, items on the other PCB bus and items masked to the other quantum reality are
 * ignored (qualia are never reality-masked).
 */
export function isItemActive(item: LevelItem, hero: Pick<HeroState, 'busLayer' | 'quantumPhase'>): boolean {
  if (item.collected) return false;
  if (item.kind === 'qualia') {
    if (item.busLayer && item.busLayer !== 'both' && item.busLayer !== hero.busLayer) return false;
    return true;
  }
  if (item.busLayer && item.busLayer !== 'both' && item.busLayer !== hero.busLayer) return false;
  if (item.realityMask && item.realityMask !== 'any' && item.realityMask !== hero.quantumPhase) {
    return false;
  }
  return true;
}
