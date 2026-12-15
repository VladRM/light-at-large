/** Fixed physics step (120 Hz). */
export const FIXED_DT = 1 / 120;
/** After a collapse, the attempt restarts this long after the hero died. */
export const COLLAPSE_RESPAWN_DELAY = 0.42;
/** Ch VI: a capture by the singularity (event horizon) plays its spaghettification longer before the respawn. */
export const SINGULARITY_RESPAWN_DELAY = 1.25;
export const AUTO_CHECKPOINT_SEC = 6.5;
export const INTERLUDE_GUARD_SEC = 0.5;
export const CLOSURE_MIN_ADVANCE_GAP = 0.25;
/** Upper bound on fixed steps for a URL fast-forward (a stuck route must not hang the tab). */
export const SEEK_MAX_STEPS = 200_000;

/**
 * Timings (seconds) that have a reduced-motion variant. The passage screen's own visual timeline (world collapse,
 * aperture, begin) lives in ui/PassageScreen.ts with its CSS; it reports its durations to the state machine.
 * closure*: chapter-end closure. finish*: fly-in into the final portal, then the delay (after the portal's release)
 * before the world collapses into the passage's point.
 * ambience* / musicFadeIn: interlude ambience (starts under the closure) and the chapter music's return on play.
 */
export interface Timings {
  /** Pause after the world has collapsed into the point, before the closure text starts. */
  closureSettle: number;
  /** The beat-locked music keeps playing (muffled, fading) this long into the closure. */
  closureMusicFade: number;
  closureGuard: number;
  /** Hand-off to a target other than the next interlude (epilogue / single chapter): the world reopens. */
  closureHandoff: number;
  /** When, during that hand-off, the target screen is revealed. */
  closureSwap: number;
  ambienceDelay: number;
  ambienceFadeIn: number;
  ambienceFadeOut: number;
  musicFadeIn: number;
  finishFly: number;
  finishClosureDelay: number;
  grandFinale: number;
}

export const TIMINGS: Record<'full' | 'reduced', Timings> = {
  full: {
    closureSettle: 0.3,
    closureMusicFade: 2.6,
    closureGuard: 1.2,
    closureHandoff: 1.3,
    closureSwap: 0.5,
    ambienceDelay: 0.8,
    ambienceFadeIn: 3.0,
    ambienceFadeOut: 1.5,
    musicFadeIn: 1.0,
    finishFly: 0.95,
    finishClosureDelay: 0.4,
    grandFinale: 8.6
  },
  reduced: {
    closureSettle: 0.15,
    closureMusicFade: 1.2,
    closureGuard: 0.6,
    closureHandoff: 0.6,
    closureSwap: 0.2,
    ambienceDelay: 0.2,
    ambienceFadeIn: 1.5,
    ambienceFadeOut: 0.8,
    musicFadeIn: 0.5,
    finishFly: 0.5,
    finishClosureDelay: 0.2,
    grandFinale: 3.4
  }
};

/** Short ambience fade when leaving the chapter flow (finale, URL seek, play without an interlude). */
export const AMBIENCE_QUICK_FADE = 0.6;
export const EPILOGUE_AMBIENCE_FADE = 2.4;
/** Title ambience fade-in (the calm track in Chapter I colour). */
export const TITLE_AMBIENCE_FADE = 3;
/** Ambience fade-in on an interlude (or the 'complete' studio) that did not inherit it from a closure. */
export const INTERLUDE_AMBIENCE_FADE = 2;
/** The beat-locked music bus fades this long at the start of the Grand Finale (its sound design plays alone). */
export const FINALE_MUSIC_FADE = 1.55;
