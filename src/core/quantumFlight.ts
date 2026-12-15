import { WORLD_TOP_Y } from './constants';
import type { LevelItem } from './types';

export const VOID_START = 91;
export const VOID_END = 110.3;
export const VOID_LIMIT = 2.35;
// Intended reversals, in musical beats and world heights. Each points to the next pull.
export const FALL_CUES = [
  [91.2, 0.55], [93.25, 8.15], [95.25, 0.6], [97.25, 8.05], [99.25, 0.7],
  [101.25, 8.15], [103, 1.7], [104.9, 8.15], [106.3, 0.7], [108.45, 8.35]
] as const;

export function inFreefall(beat: number): boolean {
  return beat >= VOID_START && beat < VOID_END;
}

function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

// The two edges of the half-twisted track converge, then diverge on the far side.
export function trackInset(beat: number): number {
  const turn = smooth((beat - 78) / 8) * Math.PI;
  return 2.45 * Math.sin(turn) ** 2;
}

export function gravityRoll(beat: number): number {
  return Math.PI * (smooth((beat - 73) / 5) - smooth((beat - 85.8) / 4.4));
}

// Each channel has its own centreline. Wide junctions let the player exchange paths.
const channels = [
  // Beat, green centre, cyan centre, half clearance
  [29.6, 2.5, 6.6, 2.65], [30.5, 1.1, 6.5, 2.1], [31.8, 2.8, 6.8, 1.87],
  [32.65, 1.9, 4.7, 2.17], [33.15, 1.3, 1.3, 2.25], [33.6, 1.9, 1.2, 2.05],
  [34.5, 6.6, 1.35, 2.1], [35.3, 6.9, 3.35, 2.35], [36.35, 1.4, 6.9, 2.15],
  [37.2, 1.25, 6.5, 2.23], [38, 1.8, 3.65, 2.3], [38.5, 1.65, 1.65, 2.35],
  [39.25, 1.15, 5.3, 2.05], [40.7, 1.45, 6.7, 2.16], [41.45, 2.6, 6.7, 2.55]
] as const;

/** First and last channel beat: the Ch VIII phase tunnel spans exactly these (ch6_mind_at_large). */
export const TUNNEL_START = channels[0][0];
export const TUNNEL_END = channels[channels.length - 1][0];

export function tunnelSection(beat: number, retro: boolean) {
  let i = 1;
  while (i < channels.length - 1 && channels[i][0] < beat) i++;
  const a = channels[i - 1], b = channels[i];
  const t = smooth((beat - a[0]) / (b[0] - a[0]));
  const k = retro ? 1 : 2;
  const center = a[k] + t * (b[k] - a[k]);
  const radius = a[3] + t * (b[3] - a[3]);
  return { low: center - radius, high: center + radius };
}

export function bladeBox(item: LevelItem, heroX: number) {
  const reach = item.h * (1 - 0.57 * smooth((Math.abs(item.x - heroX) - 2.2) / 14));
  const minY = item.dir === 'up' ? 0 : WORLD_TOP_Y - reach;
  return { minX: item.x, maxX: item.x + item.w, minY, maxY: minY + reach };
}

// Forward travel stays locked to the score. Only the vertical component bends around the core.
export function wellAcceleration(item: LevelItem, x: number, y: number, retro: boolean): number {
  const dx = item.x + item.w / 2 - x;
  const dy = item.y - y;
  const radius = Math.hypot(dx, dy);
  const falloff = 1 - smooth((radius - 2) / 10);
  return (retro ? 1 : -1) * 29 * falloff * dy / Math.max(1, radius);
}
