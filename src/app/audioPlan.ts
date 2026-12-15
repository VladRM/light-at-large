import { CHAPTER_ENDING } from '../audio/chapterEnding';
import type { EraId } from '../core/types';
import { assertNever } from '../core/util';
import {
  AMBIENCE_QUICK_FADE,
  EPILOGUE_AMBIENCE_FADE,
  FINALE_MUSIC_FADE,
  INTERLUDE_AMBIENCE_FADE,
  TITLE_AMBIENCE_FADE,
  type Timings
} from './timings';
import type { UiState } from './uiState';

/**
 * The audio of each UI state, decided in one place. On every transition the app applies the plan of the state it
 * enters (`audioPlanOnEnter`); on the first user gesture (audio unlock) it re-applies the ambience of the current state,
 * since no AudioContext existed when that state was entered (e.g. `?interlude=N`).
 *
 * Three channels are written by the app:
 * - ambience: the interlude bed (InterludeAmbience), on its own bus;
 * - music: the beat-locked music bus (and the master filter / level restored with it);
 * - chrono: the Photon Frame pad / filter. Not part of the plan: the frame loop applies it once per frame from the
 *   live hero (`liveSim ? hero : off`), and the music fades release it.
 * Chapter-load resets (`SynthEngine.restoreMaster` in loadChapter) belong to the chapter, not to a state.
 */
export type AmbiencePlan =
  | { kind: 'start'; era: EraId; fade: number; delay: number }
  | { kind: 'stop'; fade: number }
  | { kind: 'keep' };

export type MusicPlan =
  | { kind: 'keep' }
  /** Back up from silence after an interlude (also undoes a muffle / master fade). */
  | { kind: 'fadeIn'; seconds: number }
  | { kind: 'fadeOut'; seconds: number; muffle: boolean }
  /** Master and music bus back to normal, filter open (title: the full reset). */
  | { kind: 'restore' };

export interface AudioPlan {
  ambience: AmbiencePlan;
  music: MusicPlan;
}

export interface AudioPlanCtx {
  timings: Pick<Timings, 'ambienceDelay' | 'ambienceFadeIn' | 'ambienceFadeOut' | 'musicFadeIn' | 'closureMusicFade'>;
  /** The loaded chapter (the chapter's era id, never the Reality Override skin). */
  chapterEra: EraId;
}

/** The subset of SynthEngine the plan writes. */
export interface AudioPlanTarget {
  startInterludeMusic(era: EraId, fadeIn: number, delay: number): void;
  stopInterludeMusic(fadeOut: number): void;
  isInterludeMusicPlaying(): boolean;
  fadeInMusic(seconds: number): void;
  fadeOutMusic(seconds: number, muffle: boolean): void;
  restoreMaster(): void;
}

const KEEP_AMBIENCE: AmbiencePlan = { kind: 'keep' };
const KEEP_MUSIC: MusicPlan = { kind: 'keep' };

function start(era: EraId, fade: number, delay = 0): AmbiencePlan {
  return { kind: 'start', era, fade, delay };
}

function stop(fade: number): AmbiencePlan {
  return { kind: 'stop', fade };
}

/** Pure: the audio for entering `next` from `prev`. */
export function audioPlanOnEnter(next: UiState, prev: UiState, ctx: AudioPlanCtx): AudioPlan {
  const T = ctx.timings;
  switch (next.name) {
    case 'title':
      // The full reset: the calm track in Chapter I colour (it carries on into the Chapter I intro).
      return { ambience: start(1, TITLE_AMBIENCE_FADE), music: { kind: 'restore' } };
    case 'seeking':
      return { ambience: stop(AMBIENCE_QUICK_FADE), music: KEEP_MUSIC };
    case 'complete':
      // The closure's ambience plays on under the Advanced Studio (idempotent). A chapter whose closure starts none
      // (The Veil closes on silence) gets it here.
      return { ambience: start(ctx.chapterEra, INTERLUDE_AMBIENCE_FADE), music: KEEP_MUSIC };
    case 'interlude':
      // Idempotent: after a closure the ambience is already playing.
      return { ambience: start(next.era, INTERLUDE_AMBIENCE_FADE), music: KEEP_MUSIC };
    case 'playing':
      return prev.name === 'interlude'
        ? { ambience: stop(T.ambienceFadeOut), music: { kind: 'fadeIn', seconds: T.musicFadeIn } }
        : { ambience: stop(AMBIENCE_QUICK_FADE), music: KEEP_MUSIC };
    case 'finishing':
      // The music plays on (its tail is sequenced) until the closure fades it.
      return { ambience: KEEP_AMBIENCE, music: KEEP_MUSIC };
    case 'finale':
      // Only the beat-locked music bus fades, so the cathedral sound design plays at full power.
      return {
        ambience: stop(AMBIENCE_QUICK_FADE),
        music: next.fromStart ? { kind: 'fadeOut', seconds: FINALE_MUSIC_FADE, muffle: false } : KEEP_MUSIC
      };
    case 'closure': {
      // The music recedes (muffled) while SFX such as the portal burst ring out; the next screen's ambience rises.
      const ambienceEra = next.target.kind === 'interlude' ? next.target.era : next.era;
      return {
        ambience: CHAPTER_ENDING[next.era].closureAmbience
          ? start(ambienceEra, T.ambienceFadeIn, T.ambienceDelay)
          : KEEP_AMBIENCE,
        music: { kind: 'fadeOut', seconds: T.closureMusicFade, muffle: true }
      };
    }
    case 'epilogue':
      // The Chapter I version of the interlude returns with the phosphor pixel.
      return { ambience: start(1, EPILOGUE_AMBIENCE_FADE), music: KEEP_MUSIC };
    default:
      return assertNever(next, 'audioPlanOnEnter');
  }
}

export function applyAudioPlan(synth: AudioPlanTarget, plan: AudioPlan): void {
  const a = plan.ambience;
  switch (a.kind) {
    case 'start':
      synth.startInterludeMusic(a.era, a.fade, a.delay);
      break;
    case 'stop':
      synth.stopInterludeMusic(a.fade);
      break;
    case 'keep':
      break;
    default:
      assertNever(a, 'applyAudioPlan.ambience');
  }
  const m = plan.music;
  switch (m.kind) {
    case 'fadeIn':
      synth.fadeInMusic(m.seconds);
      break;
    case 'fadeOut':
      synth.fadeOutMusic(m.seconds, m.muffle);
      break;
    case 'restore':
      synth.restoreMaster();
      break;
    case 'keep':
      break;
    default:
      assertNever(m, 'applyAudioPlan.music');
  }
}

/**
 * Audio unlock (first gesture): re-apply the current state's ambience if it should be playing and is not, because the
 * AudioContext did not exist when the state was entered. Nothing is stopped or faded here: the music bus and the
 * filter start at their normal levels with the context.
 */
export function applyAmbienceOnUnlock(synth: AudioPlanTarget, plan: AudioPlan): void {
  const a = plan.ambience;
  if (a.kind === 'start' && !synth.isInterludeMusicPlaying()) synth.startInterludeMusic(a.era, a.fade, a.delay);
}
