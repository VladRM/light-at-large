import type { EraId, SimEvent } from '../core/types';

export class SfxEngine {
  private ctx: AudioContext;
  private out: AudioNode;
  private noiseBuffer: AudioBuffer;

  constructor(ctx: AudioContext, out: AudioNode, noiseBuffer: AudioBuffer) {
    this.ctx = ctx;
    this.out = out;
    this.noiseBuffer = noiseBuffer;
  }

  public play(ev: SimEvent, era: EraId, quantumPhase: 'cosmic' | 'retro'): void {
    const e: EraId = era === 6 && quantumPhase === 'retro' ? 1 : era;
    const now = this.ctx.currentTime;

    switch (ev.type) {
      case 'jump':
        this.tone(now, e <= 2 ? 'square' : 'sine', e === 1 ? 260 : 320, e === 1 ? 520 : 680, 0.09, 0.12);
        break;
      case 'relay':
        this.tone(now, e <= 2 ? 'square' : 'triangle', 587.33, 880, 0.12, 0.14);
        this.tone(now + 0.03, 'triangle', 880, 1174.66, 0.13, 0.11);
        break;
      case 'capacitor':
        this.tone(now, e <= 2 ? 'square' : 'sawtooth', 220, 880, 0.16, 0.14);
        break;
      case 'qualia':
        [880, 1174.66, 1760].forEach((f, i) =>
          this.tone(now + i * 0.045, e <= 2 ? 'square' : 'sine', f, f * 1.03, 0.17, 0.13)
        );
        break;
      case 'gate':
        this.sweepGate(now, e);
        break;
      case 'shatter_start':
        this.tone(now, 'sawtooth', 720, 110, 0.14, 0.15);
        break;
      case 'shatter_impact':
        this.tone(now, 'sine', 150, 36, 0.3, 0.36);
        break;
      case 'harmonic_bloom':
        this.harmonicBloom(now);
        break;
      case 'phase_shift':
        this.tone(now, ev.detail === 'retro' ? 'square' : 'sawtooth', ev.detail === 'retro' ? 1100 : 190, ev.detail === 'retro' ? 180 : 1200, 0.13, 0.18);
        break;
      case 'lane_switch':
        this.tone(now, 'triangle', 420, 640, 0.055, 0.1);
        break;
      case 'shield_absorb':
        this.tone(now, 'sine', 640, 220, 0.24, 0.22);
        break;
      case 'collapse':
        this.collapse(now, e);
        break;
      case 'chapter_complete':
        [293.66, 440, 587.33, 739.99, 880].forEach((f, i) =>
          this.tone(now + i * 0.05, 'triangle', f, f, 0.9, 0.11)
        );
        break;
    }
  }

  private tone(
    start: number,
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    vol: number
  ): void {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    if (f0 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g);
    g.connect(this.out);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private sweepGate(now: number, era: EraId): void {
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = era <= 2 ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(940, now + 0.22);
    f.type = 'bandpass';
    f.frequency.setValueAtTime(420, now);
    f.frequency.exponentialRampToValueAtTime(2600, now + 0.22);
    f.Q.value = 3.0;
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(f);
    f.connect(g);
    g.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private harmonicBloom(now: number): void {
    // Warm golden harmonic chord bloom as decoherence barrier phase-locks and dissolves!
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(this.out);
    noise.start(now);
    noise.stop(now + 0.22);

    [587.33, 880, 1174.66, 1760].forEach((f, i) =>
      this.tone(now + i * 0.025, 'sine', f, f * 1.02, 0.26, 0.1)
    );
  }

  private collapse(now: number, era: EraId): void {
    this.tone(now, era <= 2 ? 'square' : 'sawtooth', era === 1 ? 210 : 290, 40, 0.26, 0.24);
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(era === 1 ? 1400 : 3000, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.2, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.out);
    noise.start(now);
    noise.stop(now + 0.25);
  }
}
