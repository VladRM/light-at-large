import type { LevelItem, ObserverTrace } from './types';

export const BRIDGE_SAMPLE_BEATS = [45, 48, 51] as const;
export const TRACE_FIRST_BEAT = 43.5;
export const TRACE_SAMPLES_PER_BEAT = 8;
export const TRACE_SAMPLE_COUNT = 9 * TRACE_SAMPLES_PER_BEAT + 1;

export function recordObserverTrace(
  trace: ObserverTrace,
  beat: number,
  previousBeat: number,
  previousHeight: number,
  height: number
): void {
  while (trace.heights.length < TRACE_SAMPLE_COUNT) {
    const sampleBeat = TRACE_FIRST_BEAT + trace.heights.length / TRACE_SAMPLES_PER_BEAT;
    if (sampleBeat > beat + 1e-8) break;
    const t = Math.max(0, Math.min(1, (sampleBeat - previousBeat) / (beat - previousBeat)));
    trace.heights.push(previousHeight + (height - previousHeight) * t);
  }
}

export function observerBridgeOffset(item: LevelItem, trace?: ObserverTrace | null): number {
  if (item.observerBridge === undefined || trace == null || trace.observedAt === null) return 0;
  const index = (BRIDGE_SAMPLE_BEATS[item.observerBridge] - TRACE_FIRST_BEAT) * TRACE_SAMPLES_PER_BEAT;
  const height = trace.heights[index] ?? 2.2;
  return Math.max(-1, Math.min(1, (height - 2.2) / 2.2)) * 0.3;
}

export function observerHeightAt(trace: ObserverTrace, beat: number): number | undefined {
  return trace.heights[Math.round((beat - TRACE_FIRST_BEAT) * TRACE_SAMPLES_PER_BEAT)];
}

/** Stagger the three bridge reveals across the detector-to-mirror-exit runway. */
export function bridgeRevealProgress(index: number, elapsedBeats: number): number {
  const freeze = 0.18;
  const t = Math.max(0, Math.min(1, (elapsedBeats - freeze - index * 0.18) / (1.25 + index * 0.23)));
  return t * t * (3 - 2 * t);
}
