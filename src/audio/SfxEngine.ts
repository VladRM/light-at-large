import type { EraId, SimEvent } from '../core/types';
import { assertNever } from '../core/util';
import { releaseVoice } from './voice';
import { SFX_VOICE, type SfxVoice } from './voiceProfile';

export class SfxEngine {
  private ctx: AudioContext;
  private out: AudioNode;
  private noiseBuffer: AudioBuffer;

  constructor(ctx: AudioContext, out: AudioNode, noiseBuffer: AudioBuffer) {
    this.ctx = ctx;
    this.out = out;
    this.noiseBuffer = noiseBuffer;
  }

  /**
   * CHAPTER (`chapterEra`): the Afterimage's pitched jumps (0), Ch VIII's skipped chapter_complete fanfare and its
   * retro quantum phase playing the 1974 voice (6). SKIN (`voiceEra`): the voice (SFX_VOICE) everything else uses.
   */
  public play(ev: SimEvent, chapterEra: EraId, voiceEra: EraId, quantumPhase: 'cosmic' | 'retro'): void {
    const v = SFX_VOICE[chapterEra === 6 && quantumPhase === 'retro' ? 1 : voiceEra];
    const now = this.ctx.currentTime;

    if (chapterEra === 0 && (ev.type === 'jump' || ev.type === 'twin_jump')) {
      // Grounded jumps write pitched notes. Eight seconds later, the same event
      // sounds an octave higher from the other side of the glass.
      const f = ev.type === 'jump' ? 293.66 : 587.33;
      this.tone(now, 'sine', f * 0.75, f, 0.1, 0.1);
      this.tone(now + 0.05, 'sine', f * 1.5, f * 1.5, 0.48, 0.07);
      return;
    }
    switch (ev.type) {
      case 'jump':
        this.tone(now, v.jump.wave, v.jump.f0, v.jump.f1, 0.09, 0.12);
        break;
      case 'trace_contact':
        // Answer the takeoff with a quieter descending fifth as its arc returns.
        this.tone(now, v.traceContactWave, 880, 587.33, 0.13, 0.055);
        this.tone(now + 0.07, 'sine', 587.33, 587.33, 0.27, 0.068);
        break;
      case 'twin_jump':
        // Soft, slightly lower echo of the jump sound
        this.tone(now, 'sine', 240, 510, 0.12, 0.055);
        break;
      case 'relay':
        this.tone(now, v.relayWave, 587.33, 880, 0.12, 0.14);
        this.tone(now + 0.03, 'triangle', 880, 1174.66, 0.13, 0.11);
        break;
      case 'capacitor':
        this.tone(now, v.capacitorWave, 220, 880, 0.16, 0.14);
        break;
      case 'qualia':
        [880, 1174.66, 1760].forEach((f, i) =>
          this.tone(now + i * 0.045, v.qualiaWave, f, f * 1.03, 0.17, 0.13)
        );
        break;
      case 'gate':
        this.sweepGate(now, v);
        break;
      case 'iris_pass':
        this.irisPass(now);
        break;
      case 'phase_shift':
        if (ev.detail === 'retro') {
          this.tone(now, 'square', 880, 220, 0.11, 0.13);
          this.tone(now + 0.015, 'square', 440, 293.66, 0.12, 0.08);
        } else {
          this.tone(now, 'triangle', 293.66, 880, 0.14, 0.13);
          this.tone(now + 0.02, 'sine', 587.33, 1174.66, 0.18, 0.09);
        }
        break;
      case 'lane_switch':
        if (ev.detail === 'right') {
          this.tone(now, 'triangle', 420, 660, 0.065, 0.11);
        } else {
          this.tone(now, 'triangle', 580, 390, 0.065, 0.11);
        }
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
        else this.collapse(now, v);
        break;
      case 'chapter_complete':
        if (chapterEra !== 6) {
          [293.66, 440, 587.33, 739.99, 880].forEach((f, i) =>
            this.tone(now + i * 0.05, 'triangle', f, f, 0.9, 0.11)
          );
        }
        break;
      case 'land':
        // Silent by design: landing is felt through squash & stretch, not sound.
        break;
      default:
        assertNever(ev.type, 'SfxEngine.play');
    }
  }

  /**
   * Chapter VI Grand Finale ("The Observer Wakes Up") 4-stage cathedral sound design:
   * - 'align': monumental sub-bass drop + rising harmonic alignment + prismatic shockwave
   * - 'implode': Reverse Big Bang vacuum sweep accelerating upward into dead silence
   * - 'ping': one lone stark 1974 1-bit phosphor square ping (D5) ringing out alone in silence
   * - 'awaken': cathedral-scale 6.8 s D-Major 9th warm choir resolution (first Major chord of the game!)
   */
  public playFinaleStage(stage: 'align' | 'implode' | 'ping' | 'awaken'): void {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (stage === 'align') {
      // 1. Visceral Hans-Zimmer brass/sub braaam (D1 + D2 + A2 harmonics so it hits hard on every speaker!)
      const braamFilter = ctx.createBiquadFilter();
      braamFilter.type = 'lowpass';
      braamFilter.Q.value = 2.2;
      braamFilter.frequency.setValueAtTime(220, now);
      braamFilter.frequency.exponentialRampToValueAtTime(1750, now + 1.48);
      braamFilter.frequency.exponentialRampToValueAtTime(320, now + 2.2);
      const braamGain = ctx.createGain();
      braamGain.gain.setValueAtTime(0.001, now);
      braamGain.gain.exponentialRampToValueAtTime(0.42, now + 0.14);
      braamGain.gain.setValueAtTime(0.38, now + 1.45);
      braamGain.gain.exponentialRampToValueAtTime(0.001, now + 2.25);
      braamFilter.connect(braamGain);
      braamGain.connect(this.out);
      const braam: OscillatorNode[] = [];
      for (const [f, type, det] of [
        [36.71, 'sine', 0],
        [73.42, 'sawtooth', -8],
        [73.42, 'sawtooth', 8],
        [110.0, 'sawtooth', -6],
        [110.0, 'triangle', 6]
      ] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f * 0.985, now);
        o.frequency.exponentialRampToValueAtTime(f, now + 1.5);
        o.detune.value = det;
        o.connect(braamFilter);
        o.start(now);
        o.stop(now + 2.3);
        braam.push(o);
      }
      releaseVoice(braam, [braamFilter, braamGain]);

      // 2. Massive detuned 12-voice Super-Saw Cathedral Alignment Swell locking into harmonic unison
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.6;
      lp.frequency.setValueAtTime(480, now);
      lp.frequency.exponentialRampToValueAtTime(7600, now + 1.52);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.exponentialRampToValueAtTime(0.34, now + 1.48);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
      lp.connect(cg);
      cg.connect(this.out);
      const saws: OscillatorNode[] = [];
      for (const f of [146.83, 220.0, 293.66, 440.0, 587.33, 880.0]) {
        for (const det of [-11, 11]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(f * 0.94, now);
          o.frequency.exponentialRampToValueAtTime(f, now + 1.5);
          o.detune.value = det;
          o.connect(lp);
          o.start(now);
          o.stop(now + 2.35);
          saws.push(o);
        }
      }
      releaseVoice(saws, [lp, cg]);

      // 3. THE SUPERNOVA DETONATION (+1.50 s, right at ring alignment lock & chromatic shockwave!)
      const boomAt = now + 1.48;
      // Punchy bass cannon impact (190 Hz -> 30 Hz)
      const boom = ctx.createOscillator();
      const bg = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(195, boomAt);
      boom.frequency.exponentialRampToValueAtTime(30, boomAt + 0.68);
      bg.gain.setValueAtTime(0.001, boomAt);
      bg.gain.exponentialRampToValueAtTime(0.68, boomAt + 0.018);
      bg.gain.exponentialRampToValueAtTime(0.001, boomAt + 0.95);
      boom.connect(bg);
      bg.connect(this.out);
      boom.start(boomAt);
      boom.stop(boomAt + 1.0);
      releaseVoice(boom, [bg]);

      // Wide roaring supernova shockwave noise blast
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.Q.value = 0.85;
      bp.frequency.setValueAtTime(6200, boomAt);
      bp.frequency.exponentialRampToValueAtTime(280, boomAt + 1.15);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, boomAt);
      ng.gain.exponentialRampToValueAtTime(0.44, boomAt + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.0008, boomAt + 1.25);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.out);
      noise.start(boomAt);
      noise.stop(boomAt + 1.3);
      releaseVoice(noise, [bp, ng]);

      // Blazing high crystalline fifths ringing through the supernova blast
      this.tone(boomAt + 0.02, 'triangle', 587.33, 587.33, 0.9, 0.14);
      this.tone(boomAt + 0.03, 'triangle', 880.0, 880.0, 0.9, 0.12);
      this.tone(boomAt + 0.04, 'sine', 1174.66, 1174.66, 1.0, 0.1);
      return;
    }

    if (stage === 'implode') {
      // Reverse Big Bang Gravitational Vacuum: colossal upward roar + downward sub-tear -> RAZOR SILENCE CUT!
      const dur = 2.08;

      // Wide roaring noise vacuum swelling exponentially to a massive peak then snapping dead silent
      const noiseA = ctx.createBufferSource();
      noiseA.buffer = this.noiseBuffer;
      noiseA.loop = true;
      const lpA = ctx.createBiquadFilter();
      lpA.type = 'lowpass';
      lpA.Q.value = 1.4;
      lpA.frequency.setValueAtTime(220, now);
      lpA.frequency.exponentialRampToValueAtTime(6800, now + dur);
      const ngA = ctx.createGain();
      ngA.gain.setValueAtTime(0.002, now);
      ngA.gain.exponentialRampToValueAtTime(0.44, now + dur - 0.035);
      ngA.gain.linearRampToValueAtTime(0.0001, now + dur);
      noiseA.connect(lpA);
      lpA.connect(ngA);
      ngA.connect(this.out);
      noiseA.start(now);
      noiseA.stop(now + dur + 0.02);
      releaseVoice(noiseA, [lpA, ngA]);

      // Resonant metallic vortex sweep
      const noiseB = ctx.createBufferSource();
      noiseB.buffer = this.noiseBuffer;
      noiseB.loop = true;
      const bpB = ctx.createBiquadFilter();
      bpB.type = 'bandpass';
      bpB.Q.value = 3.6;
      bpB.frequency.setValueAtTime(240, now);
      bpB.frequency.exponentialRampToValueAtTime(4400, now + dur);
      const ngB = ctx.createGain();
      ngB.gain.setValueAtTime(0.001, now);
      ngB.gain.exponentialRampToValueAtTime(0.28, now + dur - 0.035);
      ngB.gain.linearRampToValueAtTime(0.0001, now + dur);
      noiseB.connect(bpB);
      bpB.connect(ngB);
      ngB.connect(this.out);
      noiseB.start(now);
      noiseB.stop(now + dur + 0.02);
      releaseVoice(noiseB, [bpB, ngB]);

      // Opposite-direction deep sub-bass gravitational undertow (95 Hz -> 28 Hz)
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(96, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + dur);
      sg.gain.setValueAtTime(0.005, now);
      sg.gain.exponentialRampToValueAtTime(0.46, now + dur - 0.04);
      sg.gain.linearRampToValueAtTime(0.0001, now + dur);
      sub.connect(sg);
      sg.connect(this.out);
      sub.start(now);
      sub.stop(now + dur + 0.02);
      releaseVoice(sub, [sg]);

      // 8-voice detuned sawtooth/triangle vortex converging exponentially into blinding D5/D6 unison!
      const vLp = ctx.createBiquadFilter();
      vLp.type = 'lowpass';
      vLp.frequency.setValueAtTime(600, now);
      vLp.frequency.exponentialRampToValueAtTime(8200, now + dur);
      const vg = ctx.createGain();
      vg.gain.setValueAtTime(0.002, now);
      vg.gain.exponentialRampToValueAtTime(0.32, now + dur - 0.035);
      vg.gain.linearRampToValueAtTime(0.0001, now + dur);
      vLp.connect(vg);
      vg.connect(this.out);
      const vortex: OscillatorNode[] = [];
      for (const [f0, f1] of [
        [73.42, 293.66],
        [146.83, 587.33],
        [220.0, 587.33],
        [329.63, 1174.66]
      ] as const) {
        for (const det of [-9, 9]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(f0, now);
          o.frequency.exponentialRampToValueAtTime(f1, now + dur);
          o.detune.value = det;
          o.connect(vLp);
          o.start(now);
          o.stop(now + dur + 0.02);
          vortex.push(o);
        }
      }
      releaseVoice(vortex, [vLp, vg]);
      return;
    }

    if (stage === 'ping') {
      // One stark, crystalline 1974 1-bit phosphor square ping ringing out alone in total silence!
      this.tone(now, 'square', 587.33, 587.33, 0.68, 0.14);
      this.tone(now + 0.01, 'sine', 1174.66, 1174.66, 0.95, 0.05);
      return;
    }

    // 'awaken': Serene, warm 6.8 s D-Major 9th cathedral choir — gentle & vast after the massive climax!
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(300, now);
    lp.frequency.exponentialRampToValueAtTime(2600, now + 1.9);
    lp.frequency.exponentialRampToValueAtTime(1050, now + 6.6);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, now);
    cg.gain.exponentialRampToValueAtTime(0.11, now + 1.25);
    cg.gain.setValueAtTime(0.1, now + 3.4);
    cg.gain.exponentialRampToValueAtTime(0.0008, now + 6.8);
    lp.connect(cg);
    cg.connect(this.out);

    const chord = [73.42, 110.0, 146.83, 185.0, 220.0, 329.63, 369.99, 587.33, 880.0];
    const choir: OscillatorNode[] = [];
    chord.forEach((freq, idx) => {
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = idx < 2 ? 'sine' : 'triangle';
        o.frequency.value = freq;
        o.detune.value = detune;
        o.connect(lp);
        o.start(now + idx * 0.045);
        o.stop(now + 6.85);
        choir.push(o);
      }
    });
    releaseVoice(choir, [lp, cg]);
    // Whisper-soft high D6 starlight shimmer
    this.tone(now + 0.55, 'sine', 1174.66, 1174.66, 4.4, 0.022);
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
    releaseVoice(osc, [g]);
  }

  private sweepGate(now: number, v: SfxVoice): void {
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = v.gateWave;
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
    releaseVoice(osc, [f, g]);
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
    releaseVoice(noise, [bp, ng]);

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
    releaseVoice(sub, [sg]);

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
    const chordOscs: OscillatorNode[] = [];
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
        chordOscs.push(o);
      }
    }
    releaseVoice(chordOscs, [lp, cg]);
    this.tone(now + 0.06, 'sine', 1174.66, 1174.66, 1.3, 0.035);
    this.tone(now + 0.12, 'sine', 1760, 1760, 1.0, 0.02);
  }

  private collapse(now: number, v: SfxVoice): void {
    this.tone(now, v.collapse.wave, v.collapse.f0, 40, 0.26, 0.24);
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(v.collapse.noiseCutoff, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.2, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.out);
    noise.start(now);
    noise.stop(now + 0.25);
    releaseVoice(noise, [lp, ng]);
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
    releaseVoice(noise, [bp, ng]);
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
    releaseVoice(pullNoise, [bp, pg]);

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
    releaseVoice(crunch, [lp, cg]);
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
    releaseVoice(noise, [bp, ng]);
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
