import type { EraId, HeroState, SimEvent } from '../core/types';
import { LEITMOTIF_TRACKS, midiToFreq } from './LeitmotifTracks';
import { InterludeAmbience } from './InterludeAmbience';
import { PalimpsestScore } from './PalimpsestScore';
import { SfxEngine } from './SfxEngine';
import { releaseVoice } from './voice';

/** The Veil's step music fades from VEIL_OUTRO_START to VEIL_OUTRO_END (chapter exit is ~beat 92). */
const VEIL_OUTRO_START = 84;
const VEIL_OUTRO_END = 91.5;
/** Below this factor a note is inaudible, so it is not scheduled at all. */
const VEIL_OUTRO_CUTOFF = 0.02;

/** Pure per-step gain for the Veil outro: 1 before the fade, cosine-eased down to 0 at the end. */
export function veilOutroGain(beat: number): number {
  if (beat <= VEIL_OUTRO_START) return 1;
  if (beat >= VEIL_OUTRO_END) return 0;
  const t = (beat - VEIL_OUTRO_START) / (VEIL_OUTRO_END - VEIL_OUTRO_START);
  return 0.5 * (1 + Math.cos(Math.PI * t));
}

export interface SpectrumData {
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  bars: Float32Array;
}

export class SynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  /** Interlude ambience: straight into the compressor, so muffling / chrono never touch it (mute still does). */
  private ambienceBus: GainNode | null = null;
  private ambience: InterludeAmbience | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfx: SfxEngine | null = null;
  private palimpsest: PalimpsestScore | null = null;
  private bins = new Uint8Array(64);
  private spectrum: SpectrumData = {
    bass: 0,
    mid: 0,
    treble: 0,
    energy: 0,
    bars: new Float32Array(32)
  };
  private muted = false;
  private pitchFactor = 1.0;
  private chronoPadGain: GainNode | null = null;
  private chronoPadActive = false;
  private chronoInfinite = false;

  public unlock(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;

      const comp = this.ctx.createDynamicsCompressor();
      this.compressor = comp;
      comp.threshold.value = -10;
      comp.knee.value = 12;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.value = 18000;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.bins = new Uint8Array(this.analyser.frequencyBinCount);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.85;
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.95;
      this.ambienceBus = this.ctx.createGain();
      this.ambienceBus.gain.value = 1;

      this.musicBus.connect(this.masterFilter);
      this.masterFilter.connect(comp);
      this.sfxBus.connect(comp);
      this.ambienceBus.connect(this.compressor);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.noiseBuffer = this.makeNoise(this.ctx);
      this.sfx = new SfxEngine(this.ctx, this.sfxBus, this.noiseBuffer);
      this.palimpsest = new PalimpsestScore(this.ctx, this.musicBus, this.sfxBus);
      this.ambience = new InterludeAmbience(this.ctx, this.ambienceBus);

      // Ch V Photon Frame: continuous glassy D-Dorian sustain pad (silent until SHIFT is held)
      this.chronoPadGain = this.ctx.createGain();
      this.chronoPadGain.gain.value = 0.0001;
      const padFilter = this.ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 2600;
      padFilter.connect(this.chronoPadGain);
      this.chronoPadGain.connect(this.sfxBus);
      const padFreqs = [293.66, 440.0, 659.25, 698.46, 880.0];
      for (let i = 0; i < padFreqs.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = i < 2 ? 'triangle' : 'sine';
        osc.frequency.value = padFreqs[i];
        osc.detune.value = (i % 2 === 0 ? -5 : 5) * (1 + i * 0.25);
        const voiceGain = this.ctx.createGain();
        voiceGain.gain.value = i < 2 ? 0.022 : 0.015;
        osc.connect(voiceGain);
        voiceGain.connect(padFilter);
        osc.start();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  /** Smoothly fade the master output to silence (chapter-end closure). */
  public fadeOutMaster(seconds: number): void {
    this.setChronoState(false, false);
    if (!this.masterGain || !this.ctx) return;
    const g = this.masterGain.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + Math.max(0.05, seconds));
  }

  /**
   * Smoothly fade only the music bus to silence, keeping SFX (e.g. Ch VI Grand Finale sound design) at full volume.
   * `muffle` also sweeps the music lowpass down (~550 Hz) over the same time, so it recedes as if behind a wall.
   */
  public fadeOutMusic(seconds: number, muffle = false): void {
    this.setChronoState(false, false);
    if (!this.musicBus || !this.ctx) return;
    const dur = Math.max(0.05, seconds);
    const g = this.musicBus.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + dur);
    if (muffle && this.masterFilter) {
      const f = this.masterFilter.frequency;
      const from = Math.max(20, f.value);
      f.cancelScheduledValues(t);
      f.setValueAtTime(from, t);
      f.exponentialRampToValueAtTime(550, t + dur);
    }
  }

  /** Bring the music bus back up from silence (after an interlude); also undoes any muffle / master fade. */
  public fadeInMusic(seconds = 1): void {
    if (!this.musicBus || !this.ctx) return;
    const t = this.ctx.currentTime;
    const mg = this.musicBus.gain;
    mg.cancelScheduledValues(t);
    mg.setValueAtTime(0, t);
    mg.linearRampToValueAtTime(0.85, t + Math.max(0.02, seconds));
    if (this.masterGain) {
      const g = this.masterGain.gain;
      const from = g.value;
      g.cancelScheduledValues(t);
      g.setValueAtTime(from, t);
      g.setTargetAtTime(this.muted ? 0 : 0.72, t, 0.05);
    }
    this.resetMasterFilter(t);
  }

  /** Bring both the master output and music bus back to their normal levels (respects mute); filter fully open. */
  public restoreMaster(seconds = 0.3): void {
    this.setChronoState(false, false);
    if (!this.masterGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.masterGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(this.muted ? 0 : 0.72, t + Math.max(0.02, seconds));
    if (this.musicBus) {
      const mg = this.musicBus.gain;
      mg.cancelScheduledValues(t);
      mg.setValueAtTime(mg.value, t);
      mg.linearRampToValueAtTime(0.85, t + Math.max(0.02, seconds));
    }
    this.resetMasterFilter(t);
  }

  private resetMasterFilter(t: number): void {
    if (!this.masterFilter) return;
    const f = this.masterFilter.frequency;
    const from = f.value;
    f.cancelScheduledValues(t);
    f.setValueAtTime(from, t);
    f.setTargetAtTime(18000, t, 0.035);
  }

  /** Era-flavoured interlude ambience (idempotent: an already-playing piece just keeps going). */
  public startInterludeMusic(era: EraId, fadeIn = 3, delay = 0): void {
    if (!this.ctx) return;
    this.ambience?.start(era, fadeIn, delay);
  }

  public stopInterludeMusic(fadeOut = 1.5): void {
    if (!this.ctx) return;
    this.ambience?.stop(fadeOut);
  }

  public isInterludeMusicPlaying(): boolean {
    return this.ambience?.isPlaying() ?? false;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  public setTimeScale(scale: number): void {
    this.pitchFactor = 0.78 + 0.22 * scale;
    if (!this.masterFilter || !this.ctx || this.chronoPadActive) return;
    const cut = scale < 0.95 ? 580 + (scale - 0.5) * 3200 : 18000;
    this.masterFilter.frequency.setTargetAtTime(Math.max(420, cut), this.ctx.currentTime, 0.04);
  }

  /**
   * Ch V Photon Frame audio: the song stays 100% on the beat, while holding SHIFT sweeps drums/bass into a
   * submerged cosmic heartbeat (720 Hz lowpass) and blooms a crystalline D-Dorian sustain chord overhead.
   */
  public setChronoState(active: boolean, infinite = false): void {
    this.chronoPadActive = active;
    this.chronoInfinite = infinite;
    if (!this.ctx || !this.masterFilter) return;
    const t = this.ctx.currentTime;
    const targetCut = active ? (infinite ? 520 : 720) : 18000;
    this.masterFilter.frequency.setTargetAtTime(targetCut, t, active ? 0.045 : 0.035);
    if (this.chronoPadGain) {
      const targetGain = active ? (infinite ? 1.45 : 0.95) : 0.0001;
      this.chronoPadGain.gain.setTargetAtTime(targetGain, t, active ? 0.06 : 0.14);
    }
  }

  public triggerStep(
    stepIndex: number,
    eraId: EraId,
    quantumPhase: 'cosmic' | 'retro',
    symphony = false,
    hero?: Readonly<HeroState>
  ): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer || this.ctx.state !== 'running') return;

    if (eraId === 7) {
      this.palimpsest?.step(stepIndex, hero);
      return;
    }

    const beat = stepIndex / 4;
    const afterimage = eraId === 0;
    const now = this.ctx.currentTime;
    // The Veil's step music fades out over its last beats (stateless, per-step gain, so seeking or a
    // respawn can never leave a bus stuck) and the final membrane closes on silence. The first notes
    // in the ocean can then arrive alone, without the Veil's percussion under them.
    const og = eraId === 5 ? veilOutroGain(beat) : 1;
    if (og < VEIL_OUTRO_CUTOFF) return;
    if (afterimage && (beat < 1.5 || beat >= 100)) {
      if (beat === 101.5) this.playRetrace(now);
      if (beat === 103) this.playLead(now, midiToFreq(62), 1);
      return;
    }

    const symAll = eraId === 6 && symphony;
    const synthEra: EraId = eraId === 6 && !symAll && quantumPhase === 'retro' ? 1 : eraId;
    const track = LEITMOTIF_TRACKS[eraId];
    const s16 = ((stepIndex % 16) + 16) % 16;
    const s32 = ((stepIndex % 32) + 32) % 32;
    const s64 = ((stepIndex % 64) + 64) % 64;
    const bar = Math.floor(s64 / 16);

    // During Ch V Surrender Wall (chronoInfinite), strip percussion so only the transcendent harmonic chord floats!
    const stripDrums = (eraId === 5 && this.chronoInfinite) ||
      (afterimage && (beat < 4 || (beat >= 37.5 && beat < 41) || (beat >= 56 && beat < 60)));
    if (!stripDrums) {
      if (track.kick[s16] > 0) {
        this.playKick(now, track.kick[s16], synthEra, og);
        if (symAll && s16 === 0) this.playKick(now, track.kick[s16] * 0.45, 1);
      }
      if (track.snare[s16] > 0) this.playSnare(now, track.snare[s16], synthEra, og);
      if (track.hat[s16] > 0) this.playHat(now, track.hat[s16], synthEra, og);
    }

    const bass = track.bass[s32];
    if (bass !== null && !(afterimage && stripDrums)) {
      const f = midiToFreq(bass) * this.pitchFactor;
      this.playBass(now, f, synthEra, og);
      if (symAll && quantumPhase === 'retro') this.playBass(now, f, 1);
    }

    const lead = track.lead[s64];
    if (lead !== null) {
      const f = midiToFreq(lead) * this.pitchFactor;
      this.playLead(now, f, synthEra, og);
      // The reflection answers one beat later, then locks to the lead at the gold ring.
      if (afterimage && beat >= 24) {
        const answer = track.lead[(s64 + (beat < 56 ? 60 : 0)) % 64];
        if (answer !== null) this.playLead(now, midiToFreq(answer + 12) * this.pitchFactor, 0);
      }
      // Symphony of All Ages: unite the 1974 1-bit phosphor square voice with the ∞ cosmic choir!
      if (symAll) {
        this.playLead(now, quantumPhase === 'retro' ? f : f * 0.5, 1);
      }
    }

    const arp = track.arp[s16];
    if (arp !== null && (synthEra >= 2 || (afterimage && beat >= 60 && beat < 100))) {
      this.playArp(now, midiToFreq(arp) * this.pitchFactor, symAll ? 2 : synthEra, og);
    }

    if (s16 === 0 && (synthEra >= 3 || afterimage) && !(eraId === 5 && beat >= 84)) {
      const chord = track.chords[bar];
      if (chord) this.playChord(now, chord, synthEra);
    }
  }

  public playSfx(
    ev: SimEvent,
    era: EraId,
    quantumPhase: 'cosmic' | 'retro',
    beat?: number,
    releasedPages?: number
  ): void {
    if (!this.sfx || !this.ctx || this.ctx.state !== 'running') return;
    if (era === 7 && this.palimpsest?.playEvent(ev, beat, releasedPages)) return;
    if ((era === 0 || era === 5) &&
      (ev.type === 'chapter_complete' || (ev.type === 'gate' && ev.detail === 'chapter_aperture'))) return;
    this.sfx.play(ev, era, quantumPhase);
  }

  private playRetrace(now: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(2380, now + 0.39);
    filter.type = 'lowpass';
    filter.frequency.value = 2300;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.028, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.5);
    releaseVoice(osc, [filter, gain]);
  }

  public playFinaleStage(stage: 'align' | 'implode' | 'ping' | 'awaken'): void {
    if (!this.sfx || !this.ctx || this.ctx.state !== 'running') return;
    this.sfx.playFinaleStage(stage);
  }

  public getSpectrum(): SpectrumData {
    if (!this.analyser || !this.ctx || this.ctx.state !== 'running') {
      this.spectrum.bass *= 0.9;
      this.spectrum.mid *= 0.9;
      this.spectrum.treble *= 0.9;
      this.spectrum.energy *= 0.9;
      return this.spectrum;
    }

    this.analyser.getByteFrequencyData(this.bins);
    let b = 0, m = 0, t = 0;
    for (let i = 0; i < 32; i++) {
      const v = this.bins[i] / 255;
      this.spectrum.bars[i] = v;
      if (i < 6) b += v;
      else if (i < 18) m += v;
      else t += v;
    }
    this.spectrum.bass = b / 6;
    this.spectrum.mid = m / 12;
    this.spectrum.treble = t / 14;
    this.spectrum.energy = this.spectrum.bass * 0.5 + this.spectrum.mid * 0.35 + this.spectrum.treble * 0.15;
    return this.spectrum;
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  private playKick(now: number, vel: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = era === 1 ? 'square' : 'sine';
    const dur = era >= 4 ? 0.19 : 0.12;
    osc.frequency.setValueAtTime(era >= 4 ? 155 : era === 1 ? 120 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(era >= 4 ? 38 : 48, now + dur * 0.7);
    g.gain.setValueAtTime((era >= 4 ? 0.42 : 0.28) * vel * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.01);
    releaseVoice(osc, [g]);
  }

  private playSnare(now: number, vel: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = era === 1 ? 1100 : era >= 4 ? 2200 : 1700;
    f.Q.value = era === 1 ? 2.5 : 0.9;
    const g = this.ctx.createGain();
    const dur = era >= 4 ? 0.14 : 0.09;
    g.gain.setValueAtTime((era === 1 ? 0.16 : 0.24) * vel * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    n.connect(f);
    f.connect(g);
    g.connect(this.musicBus);
    n.start(now);
    n.stop(now + dur + 0.01);
    releaseVoice(n, [f, g]);
  }

  private playHat(now: number, vel: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = era === 1 ? 4500 : 7500;
    const g = this.ctx.createGain();
    const dur = era >= 4 ? 0.045 : 0.03;
    g.gain.setValueAtTime(0.085 * vel * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    n.connect(hp);
    hp.connect(g);
    g.connect(this.musicBus);
    n.start(now);
    n.stop(now + dur + 0.01);
    releaseVoice(n, [hp, g]);
  }

  private playBass(now: number, freq: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = era === 1 ? 'square' : era === 2 ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(era === 1 ? 800 : era >= 4 ? 1400 : 950, now);
    f.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    f.Q.value = era >= 4 ? 4.2 : 1.5;
    const dur = era >= 4 ? 0.19 : 0.15;
    g.gain.setValueAtTime((era === 1 ? 0.15 : 0.24) * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(f);
    f.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.01);
    const sources: OscillatorNode[] = [osc];

    if (era >= 5) {
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq * 1.007, now);
      osc2.connect(f);
      osc2.start(now);
      osc2.stop(now + dur + 0.01);
      sources.push(osc2);
    }
    releaseVoice(sources, [f, g]);
  }

  private playLead(now: number, freq: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus) return;
    const detunes = era >= 5 ? [-10, 0, 10] : era >= 4 ? [-6, 6] : [0];
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(era === 1 ? 2400 : era >= 4 ? 5200 : 3400, now);
    f.frequency.exponentialRampToValueAtTime(1100, now + 0.22);
    const g = this.ctx.createGain();
    const dur = era === 0 ? 0.86 : era === 1 ? 0.14 : 0.24;
    g.gain.setValueAtTime(((era === 1 ? 0.13 : 0.14) * gain) / detunes.length, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    f.connect(g);
    g.connect(this.musicBus);
    const sources: OscillatorNode[] = [];
    for (const d of detunes) {
      const osc = this.ctx.createOscillator();
      osc.type = era === 0 ? 'sine' : era <= 2 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.value = d;
      osc.connect(f);
      osc.start(now);
      osc.stop(now + dur + 0.02);
      sources.push(osc);
    }
    releaseVoice(sources, [f, g]);
  }

  private playArp(now: number, freq: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = era === 2 ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime((era >= 5 ? 0.075 : 0.06) * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.1);
    releaseVoice(osc, [g]);
  }

  private playChord(now: number, notes: number[], era: EraId): void {
    if (!this.ctx || !this.musicBus) return;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(era >= 5 ? 2400 : 1400, now);
    f.frequency.exponentialRampToValueAtTime(650, now + 1.2);
    const g = this.ctx.createGain();
    const dur = 1.45;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(era >= 5 ? 0.09 : 0.065, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    f.connect(g);
    g.connect(this.musicBus);
    const sources: OscillatorNode[] = [];
    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = era === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(midi) * this.pitchFactor, now);
      osc.detune.value = (Math.random() - 0.5) * 14;
      osc.connect(f);
      osc.start(now);
      osc.stop(now + dur + 0.05);
      sources.push(osc);
    }
    releaseVoice(sources, [f, g]);
  }
}
