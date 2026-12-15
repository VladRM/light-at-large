import type { EraId } from '../core/types';
import type { RunRecord } from '../ui/PassageScreen';

export type ClosurePhase = 'exit' | 'card' | 'handoff';
export type ClosureTarget = { kind: 'interlude'; era: EraId } | { kind: 'epilogue' } | { kind: 'advanced' };

// ---- app-level state table ------------------------------------------------
// Each state carries its own timers. `transition()` runs the old state's exit and the new state's enter
// (HUD show/hide, input clearing, the state's audio plan); `updateState()` dispatches the per-frame update.
export type UiState =
  | { name: 'title' }
  /** URL preview: the chapter is loaded and the route module is being fetched for the fast-forward. */
  | { name: 'seeking' }
  | {
      name: 'interlude';
      era: EraId;
      elapsed: number;
      /** Seconds into the begin animation (aperture fills the screen); null while waiting for the press. */
      beginT: number | null;
      beginDur: number;
    }
  | { name: 'playing'; autoCpTimer: number }
  /** Fly-in into the final portal (hero is animated here; physics is already finished). */
  | {
      name: 'finishing';
      t: number;
      dur: number;
      closureAt: number;
      released: boolean;
      x0: number;
      x1: number;
      y0: number;
      y1: number;
      twinY0: number;
      mirror: boolean;
      ease: number;
    }
  /** Chapter VIII 8.6 s zero-cut Grand Finale ("The Observer Wakes Up") flowing seamlessly into the Epilogue. */
  | {
      name: 'finale';
      t: number;
      dur: number;
      /** Highest audio cue already triggered (-1 = none, 0 = align, then FINALE_CUES). */
      cue: number;
      /** Started from its beginning (not a mid-finale URL preview): the beat-locked music fades out under it. */
      fromStart: boolean;
      x0: number;
      y0: number;
      x1: number;
      y1: number;
    }
  | {
      name: 'closure';
      era: EraId;
      target: ClosureTarget;
      record: RunRecord | null;
      fromPortal: boolean;
      phase: ClosurePhase;
      /** Length of the 'exit' phase: the world collapsing into the point (set on enter). */
      exitDur: number;
      /** Time in the current phase. */
      t: number;
      /** Total time in the closure (drives the music tail). */
      age: number;
      sinceAdvance: number;
      /** The target has been revealed (next chapter built / epilogue shown). */
      swapped: boolean;
    }
  /** A single chapter was completed: nothing to resume; the Advanced Studio is shown over the finished scene. */
  | { name: 'complete' }
  | { name: 'epilogue'; attempts: number };

export type UiStateName = UiState['name'];
export type StateOf<N extends UiStateName> = Extract<UiState, { name: N }>;
