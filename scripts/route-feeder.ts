import type { RouteStep } from './routes/types';

/** Subset of FrameInput the route drives. */
export interface RouteInputFlags {
  primaryHeld: boolean;
  primaryPressed: boolean;
  secondaryHeld: boolean;
  secondaryPressed: boolean;
}

/**
 * Converts a RouteStep[] into per-120Hz-step button flags. Shared by scripts/sim-core.ts and the
 * dev-only autoplay in src/main.ts so both behave identically: a press lands on the first fixed
 * step whose end time reaches beat * 60/bpm; held for 1 step unless `hold` (in beats).
 */
export class RouteFeeder {
  private steps: RouteStep[];
  private next = 0;
  private primaryHoldUntil = -1;
  private secondaryHoldUntil = -1;
  private readonly spb: number;

  constructor(route: RouteStep[], bpm: number) {
    this.steps = [...route].sort((a, b) => a.beat - b.beat);
    this.spb = 60 / bpm;
  }

  /** A checkpoint includes the input on its own tick. Continue outstanding
   * holds without injecting a second press at the restart. */
  seek(musicTime: number): void {
    this.next = 0;
    this.primaryHoldUntil = -1;
    this.secondaryHoldUntil = -1;
    if (musicTime <= 0) return;
    while (this.next < this.steps.length && this.steps[this.next].beat * this.spb <= musicTime + 1e-9) {
      const step = this.steps[this.next++];
      if (!step.hold) continue;
      const end = (step.beat + step.hold) * this.spb;
      if (step.action === 'jump') this.primaryHoldUntil = Math.max(this.primaryHoldUntil, end);
      else this.secondaryHoldUntil = Math.max(this.secondaryHoldUntil, end);
    }
  }

  /** Merge the scripted flags for the step ending at `stepEnd` (music seconds) into `input`. */
  apply(stepEnd: number, input: RouteInputFlags): void {
    const { spb, steps } = this;
    while (this.next < steps.length && stepEnd >= steps[this.next].beat * spb - 1e-9) {
      const s = steps[this.next++];
      const holdUntil = s.hold ? (s.beat + s.hold) * spb : -1;
      switch (s.action) {
        case 'jump':
          input.primaryPressed = true;
          input.primaryHeld = true;
          this.primaryHoldUntil = Math.max(this.primaryHoldUntil, holdUntil);
          break;
        case 'secondary':
          input.secondaryPressed = true;
          input.secondaryHeld = true;
          this.secondaryHoldUntil = Math.max(this.secondaryHoldUntil, holdUntil);
          break;
      }
    }
    if (stepEnd <= this.primaryHoldUntil) input.primaryHeld = true;
    if (stepEnd <= this.secondaryHoldUntil) input.secondaryHeld = true;
  }
}
