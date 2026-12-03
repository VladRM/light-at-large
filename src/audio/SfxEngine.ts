import type { EraId, SimEvent } from '../core/types';
import { assertNever } from '../core/util';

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
      case 'twin_jump':
        // Soft, slightly lower echo of the jump sound
        this.tone(now, 'sine', 240, 510, 0.12, 0.055);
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
      case 'iris_pass':
        this.irisPass(now);
        break;
      case 'phase_shift':
        this.tone(now, ev.detail === 'retro' ? 'square' : 'sawtooth', ev.detail === 'retro' ? 1100 : 190, ev.detail === 'retro' ? 180 : 1200, 0.13, 0.18);
        break;
      case 'lane_switch':
        this.tone(now, 'triangle', 420, 640, 0.055, 0.1);
        break;
      case 'chrono_enter':
        // Crystalline time-freeze chime: crisp glassy fifth blooming downward into stillness
        this.tone(now, 'sine', 1174.66, 587.33, 0.26, 0.12);
        this.tone(now + 0.02, 'triangle', 880, 440, 0.28, 0.09);
        break;
      case 'chrono_release': {
        // Elastic celestial clockwork snap-forward whoosh scaled to time lag
        const lag = Math.min(1.5, Math.max(0.15, parseFloat(ev.detail ?? '0.4') || 0.4));
        const dur = 0.14 + lag * 0.14;
        this.tone(now, 'triangle', 260, 780 + lag * 240, dur, 0.11);
        this.tone(now + 0.03, 'sine', 587.33, 1174.66, dur * 0.85, 0.08);
        break;
      }
      case 'membrane_shatter':
        this.membraneShatter(now, ev.detail ?? '1');
        break;
      case 'singularity_pass':
        this.singularityPass(now);
        break;
      case 'surrender_pass':
        this.surrenderCrack(now);
        break;
      case 'shield_absorb':
        this.tone(now, 'sine', 640, 220, 0.24, 0.22);
        break;
      case 'collapse':
        if (ev.detail === 'singularity') this.singularityCapture(now);
        else this.collapse(now, e);
        break;
      case 'chapter_complete':
        [293.66, 440, 587.33, 739.99, 880].forEach((f, i) =>
          this.tone(now + i * 0.05, 'triangle', f, f, 0.9, 0.11)
        );
        break;
      case 'land':
        // Silent by design: landing is felt through squash & stretch, not sound.
        break;
      default:
        assertNever(ev.type, 'SfxEngine.play');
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

  /**
   * Ch IV: the light passes through the pupil into the eye. An airy filtered-noise whoosh rising through the
   * aperture, a soft sub swell, and a warm D-Dorian bloom (D3 A3 E4 F4 A4 + a high D6 shimmer) that swells in
   * and rings out like light filling the lens.
   */
  private irisPass(now: number): void {
    const ctx = this.ctx;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(380, now);
    bp.frequency.exponentialRampToValueAtTime(3600, now + 0.32);
    bp.frequency.exponentialRampToValueAtTime(900, now + 1.1);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(0.16, now + 0.18);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.out);
    noise.start(now);
    noise.stop(now + 1.2);

    // Sub swell (D2 settling)
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, now);
    sub.frequency.exponentialRampToValueAtTime(73.42, now + 0.5);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.exponentialRampToValueAtTime(0.2, now + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    sub.connect(sg);
    sg.connect(this.out);
    sub.start(now);
    sub.stop(now + 0.95);

    // Warm chord bloom through a lowpass that opens as it swells
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(600, now);
    lp.frequency.exponentialRampToValueAtTime(4200, now + 0.35);
    lp.frequency.exponentialRampToValueAtTime(1500, now + 2.0);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, now);
    cg.gain.exponentialRampToValueAtTime(0.11, now + 0.22);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    lp.connect(cg);
    cg.connect(this.out);
    const notes = [146.83, 220.0, 329.63, 349.23, 440.0];
    for (let i = 0; i < notes.length; i++) {
      for (const detune of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = i < 2 ? 'triangle' : 'sine';
        o.frequency.value = notes[i];
        o.detune.value = detune;
        o.connect(lp);
        o.start(now + i * 0.018);
        o.stop(now + 2.25);
      }
    }
    this.tone(now + 0.06, 'sine', 1174.66, 1174.66, 1.3, 0.035);
    this.tone(now + 0.12, 'sine', 1760, 1760, 1.0, 0.02);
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

  /** Ch V: monumental Veil ring shattering into cascading crystalline D-Dorian harmonics + sub drop. */
  private membraneShatter(now: number, idx: string): void {
    const pitchBoost = idx === '3' ? 1.5 : idx === '2' ? 1.25 : 1.0;
    this.tone(now, 'sine', 110 * pitchBoost, 48, 0.55, 0.22);
    const bells = [293.66, 440, 587.33, 659.25, 880, 1174.66];
    bells.forEach((f, i) => {
      this.tone(now + i * 0.035, 'sine', f * pitchBoost, f * pitchBoost * 1.01, 0.72 - i * 0.05, 0.09);
    });
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(1800, now);
    bp.frequency.exponentialRampToValueAtTime(5200, now + 0.28);
    bp.frequency.exponentialRampToValueAtTime(700, now + 0.85);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.exponentialRampToValueAtTime(0.16, now + 0.06);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.out);
    noise.start(now);
    noise.stop(now + 0.9);
  }

  /** Ch V Gargantua capture: accelerating downward gravitational pitch-suck culminating in a deep implosion crunch. */
  private singularityCapture(now: number): void {
    // 1. Gravitational redshift stretch & vacuum pull (0.0 -> 0.66 s)
    this.tone(now, 'sine', 380, 48, 0.68, 0.22);
    this.tone(now + 0.04, 'sawtooth', 190, 38, 0.64, 0.1);
    const pullNoise = this.ctx.createBufferSource();
    pullNoise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(160, now + 0.66);
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(0.02, now);
    pg.gain.exponentialRampToValueAtTime(0.18, now + 0.58);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    pullNoise.connect(bp);
    bp.connect(pg);
    pg.connect(this.out);
    pullNoise.start(now);
    pullNoise.stop(now + 0.75);

    // 2. Implosion crunch at the singularity core (+0.65 s)
    const imp = now + 0.65;
    this.tone(imp, 'sine', 110, 26, 0.45, 0.32);
    const crunch = this.ctx.createBufferSource();
    crunch.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, imp);
    lp.frequency.exponentialRampToValueAtTime(120, imp + 0.32);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.24, imp);
    cg.gain.exponentialRampToValueAtTime(0.001, imp + 0.36);
    crunch.connect(lp);
    lp.connect(cg);
    cg.connect(this.out);
    crunch.start(imp);
    crunch.stop(imp + 0.38);
  }

  /** Ch V opening: plunging straight into Gargantua -> monumental gravitational sub-drop + whoosh + cyan D-Dorian bloom. */
  private singularityPass(now: number): void {
    this.tone(now, 'sine', 115, 36, 1.15, 0.28);
    this.tone(now + 0.02, 'triangle', 146.83, 146.83, 1.55, 0.1);
    const notes = [293.66, 440.0, 587.33, 659.25, 880.0, 1174.66];
    notes.forEach((f, i) => {
      this.tone(now + i * 0.032, 'sine', f, f * 1.008, 1.35 - i * 0.08, 0.075);
    });
    // Relativistic horizon crossing whoosh (bandpass noise swell)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(220, now);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 0.35);
    bp.frequency.exponentialRampToValueAtTime(340, now + 1.1);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.exponentialRampToValueAtTime(0.14, now + 0.14);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.out);
    noise.start(now);
    noise.stop(now + 1.2);
  }

  /** Ch V climax: Surrender Wall dissolves -> shimmering open chord + unmistakable 1974 1-bit phosphor ping! */
  private surrenderCrack(now: number): void {
    const chord = [293.66, 440, 523.25, 659.25, 880];
    chord.forEach((f, i) => {
      this.tone(now + i * 0.025, 'sine', f, f, 1.4, 0.085);
    });
    // The 1974 Pinhole reveals itself on the far side of deep space: stark square-wave CRT ping
    this.tone(now + 0.14, 'square', 587.33, 587.33, 0.16, 0.11);
    this.tone(now + 0.34, 'square', 880.0, 880.0, 0.22, 0.09);
  }
}
