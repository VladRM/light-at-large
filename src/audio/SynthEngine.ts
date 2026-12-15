import type { EraId, HeroState, SimEvent } from '../core/types';
import { CHAPTER_ENDING, outroGain } from './chapterEnding';
import { LEITMOTIF_TRACKS, midiToFreq } from './LeitmotifTracks';
import { InterludeAmbience } from './InterludeAmbience';
import { PalimpsestScore } from './PalimpsestScore';
import { SfxEngine } from './SfxEngine';
import { VOICE_PROFILE } from './voiceProfile';
import { releaseVoice } from './voice';

/** Below this outro gain a note is inaudible, so it is not scheduled at all. */
const OUTRO_CUTOFF = 0.02;

/** The Veil's outro gain per beat (see CHAPTER_ENDING[5].outro). */
export function veilOutroGain(beat: number): number {
  return outroGain(beat, CHAPTER_ENDING[5].outro);
}

/** Chrono (Photon Frame) state as applied to the audio graph: released, held, held at the Surrender Wall. */
type ChronoState = 'off' | 'held' | 'infinite';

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
  private chronoPadGain: GainNode | null = null;
  /** The chrono state last requested (triggerStep reads chronoInfinite). */
  private chronoPadActive = false;
  private chronoInfinite = false;
  /** The chrono state last written to the graph; null = nothing applied yet (no AudioContext). */
  private chronoApplied: ChronoState | null = null;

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
      // The graph starts released: pad at 0.0001, master filter open at 18000.
      this.chronoApplied = 'off';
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

  /**
   * Smoothly fade only the music bus to silence, keeping SFX (e.g. Ch VI Grand Finale sound design) at full volume.
   * `muffle` also sweeps the music lowpass down (~550 Hz) over the same time, so it recedes as if behind a wall.
   */
  public fadeOutMusic(seconds: number, muffle = false): void {
    this.releaseChrono();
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
      // The chrono stays 'off' (released above): the app calls setChronoState(off) every frame in every state, and
      // that must not re-open the filter under this muffle. The next held Photon Frame (a change) writes it again.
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
    this.releaseChrono();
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
    // Same filter target as a released chrono; a held one must be written again by the next setChronoState call.
    if (this.chronoApplied !== 'off') this.chronoApplied = null;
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

  /**
   * Ch V Photon Frame audio: the song stays 100% on the beat, while holding SHIFT sweeps drums/bass into a
   * submerged cosmic heartbeat (720 Hz lowpass) and blooms a crystalline D-Dorian sustain chord overhead.
   * Called every frame: only a change from the state last applied to the graph writes automation (setTargetAtTime
   * is memoryless, so re-writing the same target changes nothing).
   */
  public setChronoState(active: boolean, infinite = false): void {
    this.chronoPadActive = active;
    this.chronoInfinite = infinite;
    const next = this.requestedChrono();
    if (next === this.chronoApplied) return;
    this.applyChrono(next);
  }

  private requestedChrono(): ChronoState {
    if (!this.chronoPadActive) return 'off';
    return this.chronoInfinite ? 'infinite' : 'held';
  }

  /** Force the Photon Frame released (always writes, whatever was applied before). */
  private releaseChrono(): void {
    this.chronoPadActive = false;
    this.chronoInfinite = false;
    this.applyChrono('off');
  }

  private applyChrono(state: ChronoState): void {
    if (!this.ctx || !this.masterFilter) return;
    const active = state !== 'off';
    const infinite = state === 'infinite';
    const t = this.ctx.currentTime;
    const targetCut = active ? (infinite ? 520 : 720) : 18000;
    this.masterFilter.frequency.setTargetAtTime(targetCut, t, active ? 0.045 : 0.035);
    if (this.chronoPadGain) {
      const targetGain = active ? (infinite ? 1.45 : 0.95) : 0.0001;
      this.chronoPadGain.gain.setTargetAtTime(targetGain, t, active ? 0.06 : 0.14);
    }
    this.chronoApplied = state;
  }

  /**
   * Schedule one 16th-note step of the chapter's score.
   *
   * CHAPTER (`chapterEra`, never the Reality Override skin): which score plays (the Palimpsest's own score for 7,
   * LEITMOTIF_TRACKS otherwise), the Afterimage's beat structure (era 0), the chapter outro and its chord cutoff
   * (CHAPTER_ENDING), the Veil's drumless Surrender Wall (era 5), the Symphony of All Ages and the quantum phase
   * (both Ch VIII mechanics, era 6).
   * SKIN (`skinEra`): the timbre the notes are played with (VOICE_PROFILE), including whether it has an arp and
   * chord voice; the retro quantum phase swaps it for the 1974 voice.
   */
  public triggerStep(
    stepIndex: number,
    chapterEra: EraId,
    skinEra: EraId,
    quantumPhase: 'cosmic' | 'retro',
    symphony = false,
    hero?: Readonly<HeroState>
  ): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer || this.ctx.state !== 'running') return;

    // CHAPTER: The Palimpsest plays its own piano score (LEITMOTIF_TRACKS has no era 7).
    if (chapterEra === 7) {
      this.palimpsest?.step(stepIndex, hero);
      return;
    }

    const beat = stepIndex / 4;
    // CHAPTER: The Afterimage's beat structure (silent intro, retrace and last note, drumless windows, the answer).
    const afterimage = chapterEra === 0;
    const now = this.ctx.currentTime;
    // CHAPTER: the outro (The Veil's step music fades out over its last beats; stateless, per-step gain, so seeking
    // or a respawn can never leave a bus stuck) and the final membrane closes on silence. The first notes in the
    // ocean can then arrive alone, without the Veil's percussion under them.
    const outro = CHAPTER_ENDING[chapterEra].outro;
    const og = outroGain(beat, outro);
    if (og < OUTRO_CUTOFF) return;
    if (afterimage && (beat < 1.5 || beat >= 100)) {
      if (beat === 101.5) this.playRetrace(now);
      if (beat === 103) this.playLead(now, midiToFreq(62), 1);
      return;
    }

    // CHAPTER: the Symphony of All Ages and the quantum phase are Ch VIII mechanics; the retro phase plays the
    // 1974 voice. SKIN: otherwise the notes take the skin's voice.
    const symAll = chapterEra === 6 && symphony;
    const synthEra: EraId = chapterEra === 6 && !symAll && quantumPhase === 'retro' ? 1 : skinEra;
    const voice = VOICE_PROFILE[synthEra];
    // CHAPTER: the notes follow the chapter's score.
    const track = LEITMOTIF_TRACKS[chapterEra];
    const s16 = ((stepIndex % 16) + 16) % 16;
    const s32 = ((stepIndex % 32) + 32) % 32;
    const s64 = ((stepIndex % 64) + 64) % 64;
    const bar = Math.floor(s64 / 16);

    // CHAPTER: during Ch V Surrender Wall (chronoInfinite), strip percussion so only the transcendent harmonic chord
    // floats; the Afterimage drops its drums in its quiet windows.
    const stripDrums = (chapterEra === 5 && this.chronoInfinite) ||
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
      const f = midiToFreq(bass);
      this.playBass(now, f, synthEra, og);
      if (symAll && quantumPhase === 'retro') this.playBass(now, f, 1);
    }

    const lead = track.lead[s64];
    if (lead !== null) {
      const f = midiToFreq(lead);
      this.playLead(now, f, synthEra, og);
      // CHAPTER: the reflection answers one beat later, then locks to the lead at the gold ring.
      if (afterimage && beat >= 24) {
        const answer = track.lead[(s64 + (beat < 56 ? 60 : 0)) % 64];
        if (answer !== null) this.playLead(now, midiToFreq(answer + 12), 0);
      }
      // Symphony of All Ages: unite the 1974 1-bit phosphor square voice with the ∞ cosmic choir!
      if (symAll) {
        this.playLead(now, quantumPhase === 'retro' ? f : f * 0.5, 1);
      }
    }

    // SKIN: whether the voice has an arp; CHAPTER: the Afterimage's arp window.
    const arp = track.arp[s16];
    if (arp !== null && (voice.arp || (afterimage && beat >= 60 && beat < 100))) {
      this.playArp(now, midiToFreq(arp), symAll ? 2 : synthEra, og);
    }

    // SKIN: whether the voice has chords; CHAPTER: the Afterimage always has them, and no chord starts once the
    // chapter's outro has begun.
    if (s16 === 0 && (voice.chords || afterimage) && !(outro && beat >= outro.startBeat)) {
      const chord = track.chords[bar];
      if (chord) this.playChord(now, chord, synthEra);
    }
  }

  /**
   * Play a simulation event's SFX.
   *
   * CHAPTER (`chapterEra`): the Palimpsest's own piano answers (era 7), the muted chapter-exit SFX
   * (CHAPTER_ENDING.muteExitSfx), and in SfxEngine the Afterimage's pitched jumps (era 0), Ch VIII's skipped
   * chapter_complete fanfare and its retro phase switching to the 1974 voice (era 6).
   * SKIN (`skinEra`): the voice (waveforms, pitches) every other SFX is played with.
   */
  public playSfx(
    ev: SimEvent,
    chapterEra: EraId,
    skinEra: EraId,
    quantumPhase: 'cosmic' | 'retro',
    beat?: number,
    releasedPages?: number
  ): void {
    if (!this.sfx || !this.ctx || this.ctx.state !== 'running') return;
    if (chapterEra === 7 && this.palimpsest?.playEvent(ev, beat, releasedPages)) return;
    if (CHAPTER_ENDING[chapterEra].muteExitSfx &&
      (ev.type === 'chapter_complete' || (ev.type === 'gate' && ev.detail === 'chapter_aperture'))) return;
    this.sfx.play(ev, chapterEra, skinEra, quantumPhase);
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
    const v = VOICE_PROFILE[era].kick;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = v.wave;
    const dur = v.dur;
    osc.frequency.setValueAtTime(v.f0, now);
    osc.frequency.exponentialRampToValueAtTime(v.f1, now + dur * 0.7);
    g.gain.setValueAtTime(v.level * vel * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.01);
    releaseVoice(osc, [g]);
  }

  private playSnare(now: number, vel: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const v = VOICE_PROFILE[era].snare;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = v.freq;
    f.Q.value = v.q;
    const g = this.ctx.createGain();
    const dur = v.dur;
    g.gain.setValueAtTime(v.level * vel * gain, now);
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
    const v = VOICE_PROFILE[era].hat;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = v.freq;
    const g = this.ctx.createGain();
    const dur = v.dur;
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
    const v = VOICE_PROFILE[era].bass;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = v.wave;
    osc.frequency.setValueAtTime(freq, now);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(v.cutoff, now);
    f.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    f.Q.value = v.q;
    const dur = v.dur;
    g.gain.setValueAtTime(v.level * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(f);
    f.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    if (!v.doubled) {
      releaseVoice(osc, [f, g]);
      return;
    }
    // A second, slightly sharp saw thickens the bass.
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.007, now);
    osc2.connect(f);
    osc2.start(now);
    osc2.stop(now + dur + 0.01);
    releaseVoice([osc, osc2], [f, g]);
  }

  private playLead(now: number, freq: number, era: EraId, gain = 1): void {
    if (!this.ctx || !this.musicBus) return;
    const v = VOICE_PROFILE[era].lead;
    const detunes = v.detunes;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(v.cutoff, now);
    f.frequency.exponentialRampToValueAtTime(1100, now + 0.22);
    const g = this.ctx.createGain();
    const dur = v.dur;
    g.gain.setValueAtTime((v.level * gain) / detunes.length, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    f.connect(g);
    g.connect(this.musicBus);
    const sources: OscillatorNode[] = [];
    for (const d of detunes) {
      const osc = this.ctx.createOscillator();
      osc.type = v.wave;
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
    const v = VOICE_PROFILE[era].arpVoice;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = v.wave;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(v.level * gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.1);
    releaseVoice(osc, [g]);
  }

  private playChord(now: number, notes: number[], era: EraId): void {
    if (!this.ctx || !this.musicBus) return;
    const v = VOICE_PROFILE[era].chord;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(v.cutoff, now);
    f.frequency.exponentialRampToValueAtTime(650, now + 1.2);
    const g = this.ctx.createGain();
    const dur = 1.45;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(v.level, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    f.connect(g);
    g.connect(this.musicBus);
    const sources: OscillatorNode[] = [];
    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = v.wave;
      osc.frequency.setValueAtTime(midiToFreq(midi), now);
      osc.detune.value = (Math.random() - 0.5) * 14;
      osc.connect(f);
      osc.start(now);
      osc.stop(now + dur + 0.05);
      sources.push(osc);
    }
    releaseVoice(sources, [f, g]);
  }
}
