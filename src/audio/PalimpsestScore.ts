import { TRACE_RATE } from '../core/persistence';
import { PALIMPSEST_BPM, PHRASES, SCORE_END, SEALS } from '../core/palimpsest';
import type { HeroState, SimEvent } from '../core/types';
import { midiToFreq } from './LeitmotifTracks';
import { releaseVoice } from './voice';

const STEPS_PER_BEAT = 4;
const SECONDS_PER_BEAT = 60 / PALIMPSEST_BPM;
/** Once the last page is released, a live pulse takes over; it builds from the last seal on. */
const PULSE_START = SEALS[SEALS.length - 1];
const MOTIF = [62, 65, 69, 72, 69, 65, 64, 57];
const INVERTED_MOTIF = [74, 72, 69, 65, 69, 72, 74, 77];
const CHORDS = [
  [38, 57, 65, 69], [34, 57, 62, 65], [41, 60, 65, 69], [36, 55, 62, 64]
];

interface Replay {
  record: number;
  start: number;
  end: number;
  reverse?: boolean;
  invert?: boolean;
  octave?: number;
}

const PHRASE_BEATS = 8;
const REPLAYS: Replay[] = [
  ...PHRASES.map(phrase => ({ record: phrase.start, start: phrase.replay, end: phrase.replay + PHRASE_BEATS })),
  { record: PHRASES[2].start, start: 73, end: 78.5, reverse: true },
  { record: PHRASES[1].start, start: 81.25, end: 86.75, invert: true },
  { record: PHRASES[0].start, start: 89.25, end: 95.75, octave: 12 },
  { record: PHRASES[2].start, start: 89.25, end: 95.75 }
];

function pitchAt(beat: number, motif = MOTIF): number {
  return motif[(Math.floor(beat + 1e-6) + motif.length) % motif.length];
}

interface PianoSamples {
  forward: AudioBuffer;
  reverse?: AudioBuffer;
}

/** Felt piano built from damped string modes, with a second slightly detuned string. */
class FeltPiano {
  private readonly cache = new Map<number, PianoSamples>();

  constructor(private readonly ctx: AudioContext) {}

  strike(
    time: number,
    midi: number,
    velocity: number,
    destination: AudioNode,
    reverse = false,
    pan = 0
  ): void {
    // Share samples between neighbouring keys to keep the procedural instrument small.
    const root = Math.round(midi / 3) * 3;
    let samples = this.cache.get(root);
    if (!samples) {
      samples = { forward: this.makeSample(root) };
      this.cache.set(root, samples);
    }

    const source = this.ctx.createBufferSource();
    if (reverse) {
      samples.reverse ??= this.reverseAttack(samples.forward);
      source.buffer = samples.reverse;
    } else {
      source.buffer = samples.forward;
    }
    source.playbackRate.value = 2 ** ((midi - root) / 12);
    const gain = this.ctx.createGain();
    gain.gain.value = velocity;
    source.connect(gain);
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo);
    stereo.connect(destination);
    source.start(time);
    releaseVoice(source, [gain, stereo]);
  }

  private makeSample(midi: number): AudioBuffer {
    const rate = Math.min(32000, this.ctx.sampleRate);
    const length = Math.floor(rate * 1.8);
    const buffer = this.ctx.createBuffer(1, length, rate);
    const wave = buffer.getChannelData(0);
    const partials = [1, 0.42, 0.25, 0.15, 0.075, 0.035];
    const fundamental = midiToFreq(midi);
    // Higher modes disperse and lose energy faster after the hammer leaves.
    for (let n = 1; n <= partials.length; n++) {
      const freq = fundamental * n * Math.sqrt(1 + 0.00026 * n * n);
      const decay = Math.exp(-(1.5 + n * 0.85 + Math.max(0, midi - 60) * 0.028) / rate);
      const angle = 2 * Math.PI * freq / rate;
      const detunedAngle = angle * (1.0018 + n * 0.00017);
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const detunedCos = Math.cos(detunedAngle), detunedSin = Math.sin(detunedAngle);
      let a = 0, b = 1, c = 0, d = 1;
      let amp = partials[n - 1] * 0.51;
      for (let i = 0; i < length; i++) {
        wave[i] += (a + c * 0.29) * amp;
        const nextA = a * cos + b * sin;
        b = b * cos - a * sin;
        a = nextA;
        const nextC = c * detunedCos + d * detunedSin;
        d = d * detunedCos - c * detunedSin;
        c = nextC;
        amp *= decay;
      }
    }
    // A soft key impact and a short shared reflection from the soundboard.
    const reflection = Math.floor(0.018 * rate);
    let noise = 21;
    let prev = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
      const next = noise / 0x80000000 - 1;
      const tap = (next - prev) * 0.036 * Math.exp(-t * 270);
      prev = next;
      const direct = (wave[i] + tap) * Math.min(1, t / 0.005);
      wave[i] = (direct + (i >= reflection ? 0.088 * wave[i - reflection] : 0)) *
        Math.min(1, (length - i) / Math.ceil(0.12 * rate));
    }
    return buffer;
  }

  private reverseAttack(forward: AudioBuffer): AudioBuffer {
    const rate = forward.sampleRate;
    const length = Math.round(0.44 * rate);
    const reverse = this.ctx.createBuffer(1, length, rate);
    const source = forward.getChannelData(0);
    const target = reverse.getChannelData(0);
    const fade = Math.ceil(0.055 * rate);
    for (let i = 0; i < length; i++) target[i] = source[length - i - 1] * Math.min(1, i / fade);
    return reverse;
  }
}

export class PalimpsestScore {
  private readonly piano: FeltPiano;
  private readonly pages: GainNode[];
  private releasedPages = 0;
  private lastBeat = 0;

  constructor(
    private readonly ctx: AudioContext,
    private readonly musicBus: AudioNode,
    private readonly sfxBus: AudioNode
  ) {
    this.piano = new FeltPiano(ctx);
    this.pages = Array.from({ length: 3 }, () => {
      const page = ctx.createGain();
      page.connect(musicBus);
      return page;
    });
  }

  step(step: number, hero?: Readonly<HeroState>): void {
    const time = this.ctx.currentTime;
    const beat = step / STEPS_PER_BEAT;
    this.lastBeat = beat;
    this.releaseTo(hero?.releasedPages ?? 0);

    const bar = Math.floor(beat / 4);
    const inBar = step % 16;
    const chord = CHORDS[bar % CHORDS.length];
    if (beat >= SCORE_END) {
      if (beat === SCORE_END + 1) this.piano.strike(time, 62, 0.11, this.musicBus);
      return;
    }
    if (this.releasedPages >= 3) {
      this.pulse(step, beat, time, chord);
      return;
    }

    // The treble, the middle harmony, and the rhythm each occupy a separate page.
    if (this.releasedPages < 3 && (inBar === 0 || (inBar === 8 && beat >= 22))) {
      this.piano.strike(time, chord[0], inBar === 0 ? 0.2 : 0.13, this.pages[2], false, -0.15);
    }
    if (this.releasedPages < 2 && (inBar === 0 || inBar === 10)) {
      this.piano.strike(time, chord[1], 0.1, this.pages[1], false, 0.14);
      if (beat >= 22) this.piano.strike(time + 0.043, chord[2], 0.095, this.pages[1], false, -0.17);
      if (beat >= 44) this.piano.strike(time + 0.076, chord[3], 0.07, this.pages[1], false, 0.32);
    }
    if (this.releasedPages === 0 && (inBar === 0 || inBar === 6 || (inBar === 13 && beat >= 22))) {
      const reverse = beat >= 72 && beat < 96;
      const phraseBeat = reverse ? bar * 4 + 3 - Math.floor(inBar / STEPS_PER_BEAT) : beat;
      this.piano.strike(time, pitchAt(phraseBeat) + 12, 0.11, this.pages[0], reverse, 0.24);
    }

    if (hero) this.replayJumps(step, time, hero.lightTrace);
  }

  playEvent(event: SimEvent, beat = this.lastBeat, releasedPages?: number): boolean {
    const time = this.ctx.currentTime;
    if (event.type === 'jump') {
      const inScore = beat < SCORE_END && this.releasedPages < 3;
      // With every page gone, the live jumps carry the melody over the pulse, an octave up.
      const present = beat < SCORE_END && this.releasedPages >= 3;
      if (present) this.piano.strike(time, pitchAt(beat) + 12, 0.2, this.sfxBus, false, 0.12);
      else this.piano.strike(time, inScore ? pitchAt(beat) : 50, inScore ? 0.24 : 0.06, this.sfxBus);
      return true;
    }
    if (event.type === 'trace_contact') {
      if (event.detail === 'release') {
        this.releaseTo(releasedPages ?? this.releasedPages);
        const octave = 12 * (3 - this.releasedPages);
        this.piano.strike(time, 45 + octave, 0.22, this.sfxBus, true, -0.16);
        this.piano.strike(time + 0.18, 38 + octave, 0.16, this.sfxBus);
      } else {
        // A low response indicates that the recorded arc has become usable.
        this.piano.strike(time, event.detail === 'unlock' ? 57 : 50, 0.15, this.sfxBus);
      }
      return true;
    }
    return event.type === 'chapter_complete' || (event.type === 'gate' && event.detail === 'chapter_aperture');
  }

  /**
   * The present: a pulse on the chord tones that keeps subdividing toward the white page
   * (quarters, eighths, a 3-3-2 figure, then sixteenths) and grows a little louder.
   */
  private pulse(step: number, beat: number, time: number, chord: readonly number[]): void {
    const t = Math.max(0, beat - PULSE_START);
    const span = SCORE_END - PULSE_START;
    const inBar = step % 16;
    const inEight = step % 8;
    const on = t < span * 0.3 ? step % 4 === 0
      : t < span * 0.58 ? step % 2 === 0
        : t < span * 0.86 ? inEight === 0 || inEight === 3 || inEight === 6
          : true;
    if (!on) return;
    const k = t / span;
    const tones = [chord[1], chord[2], chord[3], chord[1] + 12, chord[2] + 12, chord[3] + 12];
    const index = Math.floor(inBar / (k > 0.86 ? 1 : 2)) % tones.length;
    const pitch = tones[index] + (k > 0.58 ? 12 : 0);
    this.piano.strike(time, pitch, 0.05 + 0.08 * k, this.musicBus, false, index % 2 ? 0.22 : -0.22);
    if (inBar === 0 && k > 0.3) this.piano.strike(time, chord[0], 0.08 + 0.08 * k, this.musicBus, false, -0.1);
  }

  private releaseTo(count: number): void {
    if (count === this.releasedPages) return;
    this.releasedPages = count;
    const time = this.ctx.currentTime;
    this.pages.forEach((page, i) => page.gain.setTargetAtTime(i < count ? 0 : 1, time, 0.067));
  }

  private replayJumps(step: number, time: number, trace: readonly number[]) {
    const beat = step / STEPS_PER_BEAT;
    const beatEnd = beat + 1 / STEPS_PER_BEAT;
    const sampleCount = PHRASE_BEATS * TRACE_RATE;
    for (const replay of REPLAYS) {
      if (beatEnd <= replay.start || beat >= replay.end) continue;
      const start = Math.round(replay.record * TRACE_RATE);
      const samplesPerBeat = sampleCount / (replay.end - replay.start);
      const firstOffset = Math.max(0, Math.ceil((beat - replay.start) * samplesPerBeat - 1e-6));
      const limit = Math.min(sampleCount, Math.ceil((beatEnd - replay.start) * samplesPerBeat - 1e-6));
      for (let offset = firstOffset; offset < limit; offset++) {
        const i = start + (replay.reverse ? sampleCount - offset : offset);
        if (i < 2 || i >= trace.length) continue;
        // Detect the first upward impulse, rather than sounding every sample on the arc.
        if (trace[i] - trace[i - 1] <= 0.12 || trace[i - 1] - trace[i - 2] > 0.12) continue;
        const onsetBeat = (i - 0.5) / TRACE_RATE;
        const arrival = replay.start + offset / samplesPerBeat;
        this.piano.strike(
          time + (arrival - beat) * SECONDS_PER_BEAT,
          pitchAt(onsetBeat, replay.invert ? INVERTED_MOTIF : MOTIF) + (replay.octave ?? 0),
          0.23,
          this.pages[0],
          replay.reverse,
          replay.reverse ? -0.4 : 0.38
        );
      }
    }
  }
}
