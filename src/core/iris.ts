import type { LevelItem } from './types';

/** Collision forgiveness for iris gates (world units on each side of the pupil). */
export const IRIS_FORGIVENESS = 0.12;

/**
 * Current pupil opening (world units) of an `iris_gate`.
 *
 * u = frac((beat - phase) / period)        // 0 on an open beat, 0.5 half a period away
 * c = ((1 + cos(2πu)) / 2)^2                // smooth peak: 1 at u = 0, 0 at u = 0.5
 * opening = min + (max - min) * c
 *
 * max = item.h, min = item.irisMinOpening ?? 0.5, period = item.irisPeriodBeats ?? 1,
 * phase = item.irisPhaseBeats ?? 0. Physics AND renderer must both use this function.
 */
export function getIrisOpening(item: LevelItem, musicTime: number, bpm: number): number {
  const maxOpen = item.h;
  const minOpen = Math.min(maxOpen, item.irisMinOpening ?? 0.5);
  const period = item.irisPeriodBeats && item.irisPeriodBeats > 0 ? item.irisPeriodBeats : 1;
  const phase = item.irisPhaseBeats ?? 0;
  const beat = musicTime / (60 / bpm);
  const t = (beat - phase) / period;
  const u = t - Math.floor(t);
  const k = 0.5 * (1 + Math.cos(2 * Math.PI * u));
  return minOpen + (maxOpen - minOpen) * k * k;
}
