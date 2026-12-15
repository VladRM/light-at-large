import type { ChapterMeta } from './types';

/**
 * Music time (seconds) → beats at `bpm`. The one conversion used everywhere (app, HUD, debug tools), written exactly
 * as BeatClock computes `currentBeat`, so a beat derived from `musicTime` always equals the clock's.
 */
export function beatAt(musicTime: number, bpm: number): number {
  return musicTime / (60 / bpm);
}

/** At most this many 16th steps are emitted per update (a long frame or a seek must not burst the sequencer). */
const MAX_STEPS_PER_UPDATE = 4;

export class BeatClock {
  public bpm: number;
  public secondsPerBeat: number;
  public currentBeat = 0;
  public beatPhase = 0;
  public stepIndex = -1;
  /** Reused output of `update` (no per-frame allocation). */
  private readonly steps: number[] = [];

  constructor(bpm = 120) {
    this.bpm = bpm;
    this.secondsPerBeat = 60 / bpm;
  }

  public setBpm(bpm: number): void {
    this.bpm = bpm;
    this.secondsPerBeat = 60 / bpm;
  }

  public reset(): void {
    this.currentBeat = 0;
    this.beatPhase = 0;
    this.stepIndex = -1;
  }

  /**
   * Advance to `musicTime` and return the 16th steps crossed since the last update (oldest first). After a rewind the
   * step under the new time is emitted again; more than MAX_STEPS_PER_UPDATE crossed steps are capped to the first ones
   * and the rest are skipped. The returned array is reused: it is only valid until the next call.
   */
  public update(musicTime: number): readonly number[] {
    const t = Math.max(0, musicTime);
    this.currentBeat = t / this.secondsPerBeat;
    this.beatPhase = this.currentBeat - Math.floor(this.currentBeat);

    const targetStep = Math.floor(this.currentBeat * 4);
    const steps = this.steps;
    steps.length = 0;

    if (targetStep < this.stepIndex) {
      this.stepIndex = targetStep - 1;
    }

    const capped = Math.min(targetStep, this.stepIndex + MAX_STEPS_PER_UPDATE);
    while (this.stepIndex < capped) {
      this.stepIndex++;
      steps.push(this.stepIndex);
    }
    this.stepIndex = targetStep;
    return steps;
  }

  public static beatToX(beat: number, meta: ChapterMeta): number {
    return beat * (60 / meta.bpm) * meta.baseSpeed;
  }
}
