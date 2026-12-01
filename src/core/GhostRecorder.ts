import type { EraId, GhostSample } from './types';

export class GhostRecorder {
  private current: GhostSample[] = [];
  private bestByEra = new Map<EraId, GhostSample[]>();
  private lastX = -999;

  public startRun(): void {
    this.current = [];
    this.lastX = -999;
  }

  public record(x: number, y: number, z: number, rot: number): void {
    if (x - this.lastX >= 0.35) {
      this.current.push({ x, y, z, rot });
      this.lastX = x;
    }
  }

  public commitIfBest(eraId: EraId): void {
    if (this.current.length < 4) return;
    const prev = this.bestByEra.get(eraId);
    const curMax = this.current[this.current.length - 1].x;
    const prevMax = prev && prev.length > 0 ? prev[prev.length - 1].x : 0;
    if (curMax > prevMax) {
      this.bestByEra.set(eraId, this.current.slice());
    }
  }

  public sampleBestAtX(eraId: EraId, x: number): GhostSample | null {
    const best = this.bestByEra.get(eraId);
    if (!best || best.length < 2) return null;
    if (x < best[0].x || x > best[best.length - 1].x) return null;

    let lo = 0;
    let hi = best.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (best[mid].x <= x) lo = mid;
      else hi = mid;
    }
    const a = best[lo];
    const b = best[hi];
    const t = Math.max(0, Math.min(1, (x - a.x) / Math.max(0.0001, b.x - a.x)));
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
      rot: a.rot + (b.rot - a.rot) * t
    };
  }
}
