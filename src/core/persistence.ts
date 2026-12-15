import { asLightBridge } from './itemKinds';
import type { HeroState, LevelItem } from './types';

// Sample on the musical clock. Linear interpolation keeps the strip continuous
// across fixed steps even when the tempo isn't a divisor of 120 Hz.
export const TRACE_RATE = 24;
export function recordLight(samples: number[], beat: number, prevBeat: number, from: number, to: number) {
  while (samples.length <= beat * TRACE_RATE + 1e-8) {
    const t = Math.max(0, Math.min(1, (samples.length / TRACE_RATE - prevBeat) / (beat - prevBeat)));
    samples.push(from + (to - from) * t);
  }
}

export function traceHeight(samples: readonly number[], beat: number) {
  const pos = Math.min(samples.length - 1, Math.max(0, beat * TRACE_RATE));
  const i = Math.floor(pos);
  const a = samples[i] ?? 0;
  return a + ((samples[i + 1] ?? a) - a) * (pos - i);
}

export function lightSurface(item: LevelItem, samples: readonly number[], u: number) {
  const span = asLightBridge(item).recording;
  const offset = (span.end - span.start) * (span.reverse ? 1 - u : u);
  let y = traceHeight(samples, span.start + offset);
  if (span.blendFrom !== undefined) y = (y + traceHeight(samples, span.blendFrom + offset)) * 0.5;
  // Blend both ends into the landing elevation, regardless of takeoff timing.
  const k = Math.max(0, Math.min(1, Math.min(u, 1 - u) * 6));
  return item.y + k * k * (3 - 2 * k) * (span.lift + y * span.gain);
}

export function lightIsSolid(item: LevelItem, hero: Readonly<HeroState>) {
  const span = asLightBridge(item).recording;
  return (!span.freeze || hero.chronoActive) && hero.lightTrace.length > span.end * TRACE_RATE - 1e-6;
}
