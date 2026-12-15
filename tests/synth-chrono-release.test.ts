import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SynthEngine } from '../src/audio/SynthEngine';

/** Minimal AudioParam: remembers the automation timeline so a test can read where it settles. */
class FakeParam {
  public events: Array<{ kind: string; value: number; time: number }> = [];
  constructor(public value: number) {}
  setValueAtTime(value: number, time: number) { this.events.push({ kind: 'set', value, time }); return this; }
  linearRampToValueAtTime(value: number, time: number) { this.events.push({ kind: 'linear', value, time }); return this; }
  exponentialRampToValueAtTime(value: number, time: number) { this.events.push({ kind: 'exp', value, time }); return this; }
  setTargetAtTime(value: number, time: number) { this.events.push({ kind: 'target', value, time }); return this; }
  cancelScheduledValues(time: number) { this.events = this.events.filter((e) => e.time < time); return this; }
  /** The value the timeline converges to (the last scheduled event wins). */
  settled(): number {
    return this.events.length > 0 ? this.events[this.events.length - 1].value : this.value;
  }
}

class FakeNode {
  public gain = new FakeParam(1);
  public frequency = new FakeParam(350);
  public detune = new FakeParam(0);
  public Q = new FakeParam(1);
  public delayTime = new FakeParam(0);
  public threshold = new FakeParam(0);
  public knee = new FakeParam(0);
  public ratio = new FakeParam(1);
  public attack = new FakeParam(0);
  public release = new FakeParam(0);
  public reduction = 0;
  public type = '';
  public fftSize = 2048;
  public frequencyBinCount = 1024;
  public smoothingTimeConstant = 0;
  public buffer: unknown = null;
  public loop = false;
  public onended: (() => void) | null = null;
  connect() { return this; }
  disconnect() {}
  start() {}
  stop() {}
  getByteFrequencyData() {}
}

class FakeAudioContext {
  public state = 'running';
  public currentTime = 1;
  public sampleRate = 8000;
  public destination = new FakeNode();
  createGain() { return new FakeNode(); }
  createBiquadFilter() { return new FakeNode(); }
  createDynamicsCompressor() { return new FakeNode(); }
  createAnalyser() { return new FakeNode(); }
  createOscillator() { return new FakeNode(); }
  createBufferSource() { return new FakeNode(); }
  createDelay() { return new FakeNode(); }
  createStereoPanner() { return new FakeNode(); }
  createBuffer(_ch: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  resume() { return Promise.resolve(); }
}

interface SynthInternals {
  ctx: FakeAudioContext;
  masterFilter: FakeNode;
  chronoPadGain: FakeNode;
  chronoPadActive: boolean;
  chronoInfinite: boolean;
}

describe('SynthEngine chrono (Photon Frame) release', () => {
  const g = globalThis as unknown as { window?: unknown };
  let saved: unknown;

  beforeEach(() => {
    saved = g.window;
    g.window = { AudioContext: FakeAudioContext };
  });
  afterEach(() => {
    g.window = saved;
  });

  function heldChrono(): { synth: SynthEngine; s: SynthInternals } {
    const synth = new SynthEngine();
    synth.unlock();
    const s = synth as unknown as SynthInternals;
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
});
