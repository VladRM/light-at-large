import { describe, expect, it } from 'vitest';
import type { EraId } from '../src/core/types';
import { applyAudioPlan, audioPlanOnEnter, type AudioPlanCtx, type AudioPlanTarget } from '../src/app/audioPlan';
import { TIMINGS } from '../src/app/timings';
import type { UiState } from '../src/app/uiState';

/**
 * Pins the audio written on every UI transition that occurs, as main.ts wrote it before the audio plan existed
 * (enterState cases + returnTitle's restoreMaster + beginGrandFinale's music fade). The only intended changes are
 * B1–B3 (none of them shows here: the closure ambience was already keyed on the chapter).
 */

class FakeSynth implements AudioPlanTarget {
  calls: string[] = [];
  playing = false;
  startInterludeMusic(era: EraId, fadeIn: number, delay: number) { this.calls.push(`ambience.start(${era},${fadeIn},${delay})`); this.playing = true; }
  stopInterludeMusic(fadeOut: number) { this.calls.push(`ambience.stop(${fadeOut})`); }
  isInterludeMusicPlaying() { return this.playing; }
  fadeInMusic(seconds: number) { this.calls.push(`music.fadeIn(${seconds})`); }
  fadeOutMusic(seconds: number, muffle: boolean) { this.calls.push(`music.fadeOut(${seconds},${muffle})`); }
  restoreMaster() { this.calls.push('music.restore'); }
}

const title: UiState = { name: 'title' };
const seeking: UiState = { name: 'seeking' };
const interlude = (era: EraId): UiState => ({ name: 'interlude', era, elapsed: 0, beginT: null, beginDur: 0 });
const playing: UiState = { name: 'playing', autoCpTimer: 0 };
const finishing: UiState = {
  name: 'finishing', t: 0, dur: 1, closureAt: 1.4, released: false, x0: 0, x1: 1, y0: 0, y1: 0, twinY0: 0, mirror: false, ease: 2
};
const finale = (fromStart: boolean): UiState => ({
  name: 'finale', t: 0, dur: 8.6, cue: -1, fromStart, x0: 0, y0: 0, x1: 1, y1: 1
});
const closure = (era: EraId, target: Extract<UiState, { name: 'closure' }>['target']): UiState => ({
  name: 'closure', era, target, record: null, fromPortal: true, phase: 'exit', exitDur: 0, t: 0, age: 0, sinceAdvance: 0, swapped: false
});
const complete: UiState = { name: 'complete' };
const epilogue: UiState = { name: 'epilogue', attempts: 3 };

function callsFor(prev: UiState, next: UiState, chapterEra: EraId, reduced = false): string[] {
  const ctx: AudioPlanCtx = { timings: reduced ? TIMINGS.reduced : TIMINGS.full, chapterEra };
  const synth = new FakeSynth();
  applyAudioPlan(synth, audioPlanOnEnter(next, prev, ctx));
  return synth.calls;
}

describe('audioPlanOnEnter (every transition that occurs)', () => {
  const cases: Array<[string, UiState, UiState, EraId, string[]]> = [
    // returnTitle (from anywhere, incl. the title itself under the studio): restoreMaster + the calm Chapter I track.
    ['playing → title', playing, title, 4, ['ambience.start(1,3,0)', 'music.restore']],
    ['complete → title', complete, title, 3, ['ambience.start(1,3,0)', 'music.restore']],
    ['epilogue → title', epilogue, title, 6, ['ambience.start(1,3,0)', 'music.restore']],
    ['interlude → title', interlude(2), title, 2, ['ambience.start(1,3,0)', 'music.restore']],
    ['title → title', title, title, 1, ['ambience.start(1,3,0)', 'music.restore']],
    ['closure → title', closure(2, { kind: 'interlude', era: 3 }), title, 2, ['ambience.start(1,3,0)', 'music.restore']],
    // Walk / chapter select / ?interlude=N.
    ['title → interlude', title, interlude(1), 1, ['ambience.start(1,2,0)']],
    ['playing → interlude (studio chapter select)', playing, interlude(5), 5, ['ambience.start(5,2,0)']],
    ['complete → interlude', complete, interlude(0), 0, ['ambience.start(0,2,0)']],
    ['epilogue → interlude (walk again)', epilogue, interlude(1), 1, ['ambience.start(1,2,0)']],
    ['closure → interlude', closure(4, { kind: 'interlude', era: 7 }), interlude(7), 7, ['ambience.start(7,2,0)']],
    // Play.
    ['interlude → playing', interlude(3), playing, 3, ['ambience.stop(1.5)', 'music.fadeIn(1)']],
    ['interlude → playing (reduced)', interlude(3), playing, 3, ['ambience.stop(0.8)', 'music.fadeIn(0.5)']],
    ['seeking → playing', seeking, playing, 4, ['ambience.stop(0.6)']],
    ['title → playing', title, playing, 2, ['ambience.stop(0.6)']],
    ['title → seeking (?era=N)', title, seeking, 4, ['ambience.stop(0.6)']],
    ['playing → seeking (debug seek)', playing, seeking, 4, ['ambience.stop(0.6)']],
    // Chapter end.
    ['playing → finishing', playing, finishing, 2, []],
    ['finishing → closure (walk)', finishing, closure(2, { kind: 'interlude', era: 3 }), 2,
      ['ambience.start(3,3,0.8)', 'music.fadeOut(2.6,true)']],
    ['finishing → closure (reduced)', finishing, closure(2, { kind: 'interlude', era: 3 }), 2,
      ['ambience.start(3,1.5,0.2)', 'music.fadeOut(1.2,true)']],
    ['finishing → closure (single chapter)', finishing, closure(4, { kind: 'advanced' }), 4,
      ['ambience.start(4,3,0.8)', 'music.fadeOut(2.6,true)']],
    ['finishing → closure (The Veil closes on silence)', finishing, closure(5, { kind: 'interlude', era: 0 }), 5,
      ['music.fadeOut(2.6,true)']],
    ['finishing → closure (The Afterimage)', finishing, closure(0, { kind: 'interlude', era: 6 }), 0,
      ['ambience.start(6,3,0.8)', 'music.fadeOut(2.6,true)']],
    ['playing → closure (Esc during the fly-in)', playing, closure(1, { kind: 'interlude', era: 2 }), 1,
      ['ambience.start(2,3,0.8)', 'music.fadeOut(2.6,true)']],
    ['title → closure (?closure=N)', title, closure(7, { kind: 'interlude', era: 5 }), 7,
      ['ambience.start(5,3,0.8)', 'music.fadeOut(2.6,true)']],
    ['closure → complete', closure(4, { kind: 'advanced' }), complete, 4, ['ambience.start(4,2,0)']],
    ['closure → complete (The Veil starts the ambience here)', closure(5, { kind: 'advanced' }), complete, 5,
      ['ambience.start(5,2,0)']],
    ['playing → finale', playing, finale(true), 6, ['ambience.stop(0.6)', 'music.fadeOut(1.55,false)']],
    ['title → finale (?finale=0.4)', title, finale(false), 6, ['ambience.stop(0.6)']],
    ['finale → epilogue', finale(true), epilogue, 6, ['ambience.start(1,2.4,0)']],
    ['closure → epilogue', closure(6, { kind: 'epilogue' }), epilogue, 6, ['ambience.start(1,2.4,0)']],
    ['title → epilogue (?epilogue=1)', title, epilogue, 1, ['ambience.start(1,2.4,0)']]
  ];
  for (const [name, prev, next, era, expected] of cases) {
    it(name, () => {
      const reduced = name.includes('(reduced)');
      expect(callsFor(prev, next, era, reduced)).toEqual(expected);
    });
  }
});

describe('applyAudioPlan on audio unlock', () => {
  it('starts the state ambience only when none is playing (?interlude=N had no AudioContext on enter)', async () => {
    const { applyAmbienceOnUnlock } = await import('../src/app/audioPlan');
    const plan = audioPlanOnEnter(interlude(4), title, { timings: TIMINGS.full, chapterEra: 4 });
    const synth = new FakeSynth();
    applyAmbienceOnUnlock(synth, plan);
    expect(synth.calls).toEqual(['ambience.start(4,2,0)']);
    applyAmbienceOnUnlock(synth, plan);
    expect(synth.calls).toEqual(['ambience.start(4,2,0)']);
  });

  it('never stops or fades anything on unlock', async () => {
    const { applyAmbienceOnUnlock } = await import('../src/app/audioPlan');
    const synth = new FakeSynth();
    applyAmbienceOnUnlock(synth, audioPlanOnEnter(playing, interlude(4), { timings: TIMINGS.full, chapterEra: 4 }));
    applyAmbienceOnUnlock(synth, audioPlanOnEnter(finale(true), playing, { timings: TIMINGS.full, chapterEra: 6 }));
    expect(synth.calls).toEqual([]);
  });
});
