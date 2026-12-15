import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SynthEngine } from '../src/audio/SynthEngine';
import { type FakeAudioContext, type FakeNode, installFakeWindow } from './fake-audio';

interface SynthInternals {
  ctx: FakeAudioContext;
  masterFilter: FakeNode;
  chronoPadGain: FakeNode;
  chronoPadActive: boolean;
  chronoInfinite: boolean;
}

/** Automation calls on the two chrono-driven params (the master filter cutoff and the pad gain). */
function chronoWrites(s: SynthInternals): number {
  const ids = [s.masterFilter.frequency.id, s.chronoPadGain.gain.id];
  return s.ctx.log.filter((l) => ids.some((id) => l.startsWith(`${id}.`))).length;
}

describe('SynthEngine chrono (Photon Frame) release', () => {
  let restore: () => void;

  beforeEach(() => {
    restore = installFakeWindow();
  });
  afterEach(() => {
    restore();
  });

  function unlocked(): { synth: SynthEngine; s: SynthInternals } {
    const synth = new SynthEngine();
    synth.unlock();
    return { synth, s: synth as unknown as SynthInternals };
  }

  function heldChrono(): { synth: SynthEngine; s: SynthInternals } {
    const { synth, s } = unlocked();
    synth.setChronoState(true, true);
    expect(s.chronoPadGain.gain.settled()).toBeCloseTo(1.45);
    expect(s.masterFilter.frequency.settled()).toBe(520);
    return { synth, s };
  }

  it('restoreMaster (new chapter / title) releases a held Photon Frame', () => {
    const { synth, s } = heldChrono();
    s.ctx.currentTime = 2;
    synth.restoreMaster();
    expect(s.chronoPadActive).toBe(false);
    expect(s.chronoInfinite).toBe(false);
    expect(s.chronoPadGain.gain.settled()).toBeLessThan(0.001);
    expect(s.masterFilter.frequency.settled()).toBe(18000);
  });

  it('the chapter-end fades release it too', () => {
    const { synth, s } = heldChrono();
    s.ctx.currentTime = 2;
    synth.fadeOutMusic(2.6, true);
    expect(s.chronoInfinite).toBe(false);
    expect(s.chronoPadGain.gain.settled()).toBeLessThan(0.001);
  });

  it('repeated identical calls (every frame) add no automation', () => {
    const { synth, s } = heldChrono();
    const before = chronoWrites(s);
    for (let i = 0; i < 120; i++) {
      s.ctx.currentTime = 2 + i / 60;
      synth.setChronoState(true, true);
    }
    expect(chronoWrites(s)).toBe(before);
    // Released and idle: the graph starts released, so a released state never writes either.
    const fresh = unlocked();
    const idle = chronoWrites(fresh.s);
    for (let i = 0; i < 60; i++) fresh.synth.setChronoState(false, false);
    expect(chronoWrites(fresh.s)).toBe(idle);
  });

  it('a change of state applies', () => {
    const { synth, s } = heldChrono();
    synth.setChronoState(true, false);
    expect(s.masterFilter.frequency.settled()).toBe(720);
    expect(s.chronoPadGain.gain.settled()).toBeCloseTo(0.95);
    synth.setChronoState(false, false);
    expect(s.masterFilter.frequency.settled()).toBe(18000);
    expect(s.chronoPadGain.gain.settled()).toBeLessThan(0.001);
    expect(s.chronoPadActive).toBe(false);
  });

  it('a forced release after a held state applies, and the next hold applies again', () => {
    const { synth, s } = heldChrono();
    synth.setChronoState(true, true);
    synth.restoreMaster();
    expect(s.chronoPadGain.gain.settled()).toBeLessThan(0.001);
    synth.setChronoState(true, true);
    expect(s.chronoPadGain.gain.settled()).toBeCloseTo(1.45);
    expect(s.masterFilter.frequency.settled()).toBe(520);
  });

  it('restoreMaster and fadeOutMusic write the release even when already released', () => {
    const { synth, s } = unlocked();
    let before = chronoWrites(s);
    synth.restoreMaster();
    expect(chronoWrites(s)).toBeGreaterThan(before);
    expect(s.ctx.log).toContain(`${s.chronoPadGain.gain.id}.setTarget(0.0001,1,0.14)`);
    before = chronoWrites(s);
    synth.fadeOutMusic(1);
    expect(chronoWrites(s)).toBeGreaterThan(before);
  });

  it('the per-frame release call never re-opens the closure muffle; a new hold still applies', () => {
    const { synth, s } = unlocked();
    synth.setChronoState(true, false);
    synth.fadeOutMusic(1, true);
    expect(s.masterFilter.frequency.settled()).toBe(550);
    const before = chronoWrites(s);
    synth.setChronoState(false, false);
    synth.setChronoState(false, false);
    expect(chronoWrites(s)).toBe(before);
    expect(s.masterFilter.frequency.settled()).toBe(550);
    synth.setChronoState(true, false);
    expect(s.masterFilter.frequency.settled()).toBe(720);
  });

  it('after fadeInMusic resets the filter under a held chrono, the hold is written again', () => {
    const { synth, s } = unlocked();
    synth.setChronoState(true, true);
    synth.fadeInMusic(1);
    expect(s.masterFilter.frequency.settled()).toBe(18000);
    synth.setChronoState(true, true);
    expect(s.masterFilter.frequency.settled()).toBe(520);
  });

  it('a hold requested before the AudioContext exists applies once it does', () => {
    const synth = new SynthEngine();
    synth.setChronoState(true, false);
    synth.unlock();
    const s = synth as unknown as SynthInternals;
    expect(s.masterFilter.frequency.settled()).toBe(18000);
    synth.setChronoState(true, false);
    expect(s.masterFilter.frequency.settled()).toBe(720);
    expect(s.chronoPadGain.gain.settled()).toBeCloseTo(0.95);
  });
});
