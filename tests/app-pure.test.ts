import { describe, expect, it } from 'vitest';
import { CAMPAIGN, compileChapter } from '../src/chapters';
import { chapterAperture, closureTarget, runRecord } from '../src/app/closure';
import { FINALE_CUES, finaleCuesPastAt, nextFinaleCue } from '../src/app/finale';
import { activeHint, activePhase, activeTransmission, fillHudSnapshot, type HudSnapshotInput } from '../src/app/hudSnapshot';
import { createInitialHero } from '../src/core/PhysicsEngine';
import type { EraId, RuntimeSnapshot } from '../src/core/types';

describe('closureTarget', () => {
  it('walk: the next chapter of the campaign, then the epilogue', () => {
    for (let i = 0; i < CAMPAIGN.length - 1; i++) {
      expect(closureTarget('walk', CAMPAIGN[i])).toEqual({ kind: 'interlude', era: CAMPAIGN[i + 1] });
    }
    expect(closureTarget('walk', 6)).toEqual({ kind: 'epilogue' });
  });
  it('single chapter: the studio, except Ch VIII which ends in the epilogue', () => {
    for (const era of [0, 1, 2, 3, 4, 5, 7] as EraId[]) expect(closureTarget('chapter', era)).toEqual({ kind: 'advanced' });
    expect(closureTarget('chapter', 6)).toEqual({ kind: 'epilogue' });
  });
});

describe('runRecord', () => {
  it('walk always shows the record with attempts', () => {
    expect(runRecord(0, 0, 'walk', 4)).toEqual({ qualia: 0, total: 0, attempts: 4 });
    expect(runRecord(3, 2, 'walk', 1)).toEqual({ qualia: 2, total: 3, attempts: 1 });
  });
  it('single chapter: only with qualia, without attempts', () => {
    expect(runRecord(0, 0, 'chapter', 4)).toBeNull();
    expect(runRecord(3, 1, 'chapter', 4)).toEqual({ qualia: 1, total: 3, attempts: null });
  });
});

describe('FINALE_CUES', () => {
  it('pins the stages and thresholds', () => {
    expect(FINALE_CUES.map((c) => [c.cue, c.at, c.stage])).toEqual([[1, 0.19, 'implode'], [2, 0.53, 'ping'], [3, 0.59, 'awaken']]);
  });
  it('a mid-finale preview skips the cues it starts after (one comparison: u > at)', () => {
    expect(finaleCuesPastAt(0)).toBe(-1);
    expect(finaleCuesPastAt(0.19)).toBe(-1);
    expect(finaleCuesPastAt(0.2)).toBe(1);
    expect(finaleCuesPastAt(0.53)).toBe(1);
    expect(finaleCuesPastAt(0.55)).toBe(2);
    expect(finaleCuesPastAt(0.6)).toBe(3);
    expect(finaleCuesPastAt(0.99)).toBe(3);
  });
  it('next cue after each state', () => {
    expect(nextFinaleCue(-1)?.stage).toBe('implode');
    expect(nextFinaleCue(0)?.stage).toBe('implode');
    expect(nextFinaleCue(1)?.stage).toBe('ping');
    expect(nextFinaleCue(2)?.stage).toBe('awaken');
    expect(nextFinaleCue(3)).toBeNull();
  });
});

describe('HUD snapshot helpers', () => {
  it('every chapter has an aperture lookup that does not throw', () => {
    for (const era of CAMPAIGN) {
      const ch = compileChapter(era);
      const a = chapterAperture(ch);
      if (a) expect(a.kind).toBe('gate');
    }
  });

  it('phase, transmission and hint lookups', () => {
    const ch = compileChapter(1);
    const first = ch.phases[0];
    expect(activePhase(ch, first.startBeat)).toBe(first.name);
    expect(activePhase(ch, 1e9)).toBe(ch.phases[ch.phases.length - 1].name);
    const tr = ch.transmissions[0];
    if (tr) expect(activeTransmission(ch, tr.beatStart)).toBe(tr);
    expect(activeTransmission(ch, -1)).toBeNull();
    const hint = ch.hints[0];
    if (hint) expect(activeHint(ch, hint.x)).not.toBeNull();
    expect(activeHint(ch, -1e6)).toBeNull();
  });

  it('fillHudSnapshot copies the inputs and hides story / hints when not live', () => {
    const ch = compileChapter(1);
    const hero = createInitialHero(false);
    const tr = ch.transmissions[0];
    const src: HudSnapshotInput = {
      era: 1, visualOverride: 4, playMode: 'walk', practiceMode: true, zenMode: false, reducedMotion: false,
      progress: 0.25, attempt: 3, bestProgress: { 0: 0, 1: 0.5, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 },
      beat: tr ? tr.beatStart : 4, beatPhase: 0.5, veilMembranesLeft: 3, checkpointCount: 2, live: true
    };
    const snap = {} as RuntimeSnapshot;
    expect(fillHudSnapshot(snap, src, hero, ch)).toBe(snap);
    expect(snap).toMatchObject({
      eraId: 1, visualOverride: 4, playMode: 'walk', practiceMode: true, progress: 0.25, attempt: 3,
      beat: src.beat, beatPhase: 0.5, checkpointCount: 2, totalQualia: ch.totalQualia, cameraRoll: 0, scoreMiss: false
    });
    if (tr) expect(snap.activeStory).toBe(tr);
    src.live = false;
    fillHudSnapshot(snap, src, hero, ch);
    expect(snap.activeStory).toBeNull();
    expect(snap.activeHint).toBeNull();
  });
});
