import type { ChapterMeta } from './types';

export class BeatClock {
  public bpm: number;
  public secondsPerBeat: number;
  public currentBeat = 0;
  public beatPhase = 0;
  public stepIndex = -1;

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

  public update(musicTime: number): number[] {
    const t = Math.max(0, musicTime);
    this.currentBeat = t / this.secondsPerBeat;
    this.beatPhase = this.currentBeat - Math.floor(this.currentBeat);

    const targetStep = Math.floor(this.currentBeat * 4);
    const steps: number[] = [];

    if (targetStep < this.stepIndex) {
      this.stepIndex = targetStep - 1;
    }

    const capped = Math.min(targetStep, this.stepIndex + 4);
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
