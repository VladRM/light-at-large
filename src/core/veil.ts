import { smooth01 } from './math';
import { asOrbitalBridge } from './itemKinds';
import type { LevelItem } from './types';

/** Collision forgiveness on each side of a `veil_shutter` aperture (world units). */
export const SHUTTER_FORGIVENESS = 0.14;

/** Forgiving half-thickness of a rotating `clock_beam` laser bar (world units). */
export const CLOCK_BEAM_HALF_THICKNESS = 0.22;

/** Generous ~4.85-beat continuous Photon Frame hold capacity at 140 BPM (~2.08 s). */
export const CHRONO_DRAIN_RATE = 0.48;

/** Crisp ~1.6-beat recharge on release (~0.69 s). */
export const CHRONO_RECHARGE_RATE = 1.45;

/** Minimum energy required to enter Photon Frame (prevents flicker at 0). */
export const CHRONO_MIN_ACTIVATION = 0.06;

/** Elastic catch-up parameters when releasing SHIFT (veilTime springs back to musicTime). */
export const VEIL_CATCHUP_MIN_SPEED = 4.5;
export const VEIL_CATCHUP_GAIN = 10.5;

/** Chapter V Phase 5.3 Cosmic Horizon Roll beat anchors (in beats). */
export const CH5_ROLL_IN_START = 58.4;
export const CH5_ROLL_IN_END = 59.9;
export const CH5_ROLL_OUT_START = 68.7;
export const CH5_ROLL_OUT_END = 70.0;

export interface ShutterState {
  centerY: number;
  opening: number;
  gapBottom: number;
  gapTop: number;
}

/**
 * Current opening of a `veil_shutter` driven by `veilTime`.
 *
 * - `'breathing'`: centred on `item.y`, opening smoothly oscillates between `veilMin` (default 0.35)
 *   and `item.h` (max opening), peaking at `veilBeat ≡ phase (mod period)`.
 * - `'gliding'`: fixed opening `item.h`, centre glides smoothly between `item.y` (at `veilBeat ≡ phase`)
 *   and `veilMaxY` (half a period later).
 *
 * Physics, renderer, and HitboxOverlay must all call this single source of truth. Writes into `out` when given
 * (per-frame callers reuse one object) and returns it; otherwise returns a fresh object.
 */
export function getShutterState(item: LevelItem, veilTime: number, bpm: number, out?: ShutterState): ShutterState {
  const period = item.veilPeriodBeats && item.veilPeriodBeats > 0 ? item.veilPeriodBeats : 2;
  const phase = item.veilPhaseBeats ?? 0;
  const beat = veilTime / (60 / bpm);
  const t = (beat - phase) / period;
  const u = t - Math.floor(t);

  if (item.shutterMode === 'gliding') {
    const lo = item.y;
    const hi = item.veilMaxY ?? item.y + 3.2;
    const k = 0.5 * (1 - Math.cos(2 * Math.PI * u));
    return writeShutter(out, lo + (hi - lo) * k, item.h);
  }

  const maxOpen = item.h;
  const minOpen = Math.min(maxOpen, item.veilMin ?? 0.35);
  const k = 0.5 * (1 + Math.cos(2 * Math.PI * u));
  return writeShutter(out, item.y, minOpen + (maxOpen - minOpen) * k * k);
}

function writeShutter(out: ShutterState | undefined, centerY: number, opening: number): ShutterState {
  const s = out ?? { centerY: 0, opening: 0, gapBottom: 0, gapTop: 0 };
  s.centerY = centerY;
  s.opening = opening;
  s.gapBottom = centerY - opening * 0.5;
  s.gapTop = centerY + opening * 0.5;
  return s;
}

/**
 * A `clock_beam` is a watch face at "6 o'clock": two collinear hands pointing in opposite directions from the
 * hub, a long slender minute hand and a short, broad hour hand. Both are lethal along their whole length.
 * Hour-hand length as a fraction of the minute hand (the minute hand reaches `item.h / 2`, the dial radius).
 */
export const CLOCK_HOUR_HAND_RATIO = 0.6;

/** Hand reaches of a `clock_beam`: minute = dial radius (`item.h / 2`), hour = `CLOCK_HOUR_HAND_RATIO` of it. */
export function clockHandLengths(item: Pick<LevelItem, 'h'>): { minuteLen: number; hourLen: number } {
  const minuteLen = item.h * 0.5;
  return { minuteLen, hourLen: minuteLen * CLOCK_HOUR_HAND_RATIO };
}

export interface ClockBeamSegment {
  /** Hub (dial centre). */
  cx: number;
  cy: number;
  /** Direction the minute hand points (radians, 0 = +x, CCW positive); the hour hand points at `angle + π`. */
  angle: number;
  /** Minute-hand reach from the hub (= dial radius, `item.h / 2`). */
  minuteLen: number;
  /** Hour-hand reach from the hub (`minuteLen * CLOCK_HOUR_HAND_RATIO`). */
  hourLen: number;
  /** Hour-hand tip. */
  x0: number;
  y0: number;
  /** Minute-hand tip. */
  x1: number;
  y1: number;
}

/**
 * Current angle and hand tips of a rotating `clock_beam` driven by `veilTime`. The lethal segment runs from the
 * hour-hand tip (`x0, y0`) through the hub to the minute-hand tip (`x1, y1`).
 *
 * `veilPeriodBeats` is the beats per half-turn (π radians). At `veilBeat ≡ phase (mod 2·period)` the hands lie flat
 * with the minute hand pointing +x (3 o'clock side); one period later they are flat again but swapped (minute hand
 * on −x). Half a period after `phase` the hands stand vertical: minute hand UP for `spinDir = +1`, DOWN for `-1`
 * (and the other way round one period later). A full visual cycle is therefore `2 · period` beats.
 *
 * Physics, renderer, and HitboxOverlay must all call this single source of truth. Writes into `out` when given
 * (per-frame callers reuse one object) and returns it; otherwise returns a fresh object.
 */
export function getClockBeamSegment(
  item: LevelItem,
  veilTime: number,
  bpm: number,
  out?: ClockBeamSegment
): ClockBeamSegment {
  const period = item.veilPeriodBeats && item.veilPeriodBeats > 0 ? item.veilPeriodBeats : 2;
  const phase = item.veilPhaseBeats ?? 0;
  const spinDir = item.veilSpinDir ?? 1;
  const beat = veilTime / (60 / bpm);
  const angle = ((beat - phase) / period) * Math.PI * spinDir;
  const cx = item.x + item.w * 0.5;
  const cy = item.y;
  // clockHandLengths, inlined (no allocation).
  const minuteLen = item.h * 0.5;
  const hourLen = minuteLen * CLOCK_HOUR_HAND_RATIO;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const seg = out ?? { cx: 0, cy: 0, angle: 0, minuteLen: 0, hourLen: 0, x0: 0, y0: 0, x1: 0, y1: 0 };
  seg.cx = cx;
  seg.cy = cy;
  seg.angle = angle;
  seg.minuteLen = minuteLen;
  seg.hourLen = hourLen;
  seg.x0 = cx - ux * hourLen;
  seg.y0 = cy - uy * hourLen;
  seg.x1 = cx + ux * minuteLen;
  seg.y1 = cy + uy * minuteLen;
  return seg;
}

export interface OrbitalPos {
  /** Bottom-left x of the solid platform box. */
  x: number;
  /** Bottom-left y of the solid platform box. */
  y: number;
  /** Orbital phase angle (radians). */
  angle: number;
}

/**
 * Current world position of an `orbital_bridge` driven by `veilTime`.
 *
 * At `veilBeat ≡ phase (mod period)`, `angle = 0` so `y = item.y + ampY` (peak height) and `x = item.x`.
 * Half a period later, `y = item.y - ampY` (trough). Writes into `out` when given (per-frame callers reuse one
 * object) and returns it; otherwise returns a fresh object.
 */
export function getOrbitalPos(item: LevelItem, veilTime: number, bpm: number, out?: OrbitalPos): OrbitalPos {
  const orbit = asOrbitalBridge(item);
  const period = orbit.veilPeriodBeats > 0 ? orbit.veilPeriodBeats : 3;
  const phase = orbit.veilPhaseBeats;
  const beat = veilTime / (60 / bpm);
  const angle = ((beat - phase) / period) * Math.PI * 2;
  const ampY = orbit.veilAmpY;
  const ampX = orbit.veilAmpX;
  const p = out ?? { x: 0, y: 0, angle: 0 };
  p.x = item.x + Math.sin(angle) * ampX;
  p.y = item.y + Math.cos(angle) * ampY;
  p.angle = angle;
  return p;
}

/**
 * Chapter V Phase 5.3 Cosmic Horizon Roll angle (radians, 0 = upright, π = inverted), driven by `veilTime`.
 *
 * - Rolls 0 -> π across CH5_ROLL_IN_START..CH5_ROLL_IN_END during the invert_y lift through the Cosmic Eye's pupil
 *   (the Eye at beat 58.5 is the invert_y portal; SHIFT held through it delays the roll until release).
 * - Locks dead steady at π while inverted so the player can cleanly read Right -> Left flow.
 * - Rolls π -> 0 across CH5_ROLL_OUT_START..CH5_ROLL_OUT_END back onto Phase 5.4's runway.
 * - Safety envelope: fades cleanly to 0 if hero has already passed into Phase 5.4 (`heroBeat >= 70.2`).
 */
export function getHorizonRollAngle(veilTime: number, heroBeat: number, bpm: number): number {
  if (heroBeat < CH5_ROLL_IN_START - 0.5 || heroBeat > 71.5) return 0;
  const veilBeat = veilTime / (60 / bpm);
  if (veilBeat <= CH5_ROLL_IN_START) return 0;

  let roll: number;
  if (veilBeat < CH5_ROLL_IN_END) {
    roll = Math.PI * smooth01((veilBeat - CH5_ROLL_IN_START) / (CH5_ROLL_IN_END - CH5_ROLL_IN_START));
  } else if (veilBeat <= CH5_ROLL_OUT_START) {
    roll = Math.PI;
  } else if (veilBeat < CH5_ROLL_OUT_END) {
    const back = smooth01((veilBeat - CH5_ROLL_OUT_START) / (CH5_ROLL_OUT_END - CH5_ROLL_OUT_START));
    roll = Math.PI * (1 - back);
  } else {
    roll = 0;
  }

  // Smooth safety settle if player held SHIFT all the way into Phase 5.4's Stargate entrance
  if (heroBeat > 70.2) {
    roll *= 1 - smooth01((heroBeat - 70.2) / 1.1);
  }
  return roll;
}
