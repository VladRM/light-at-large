import type { EraId } from '../core/types';
import { midiToFreq } from './LeitmotifTracks';

// Calm, procedural "between chapters" bed: slow pad (Dm - Bb - F/C - C), quiet
// D drone and sparse glass bells through a damped feedback delay. No drums.

const CHORDS: number[][] = [
  [50, 57, 62, 65],
  [46, 53, 58, 62],
  [48, 53, 57, 65],
  [48, 55, 60, 64],
];
// LEAD_FULL contour, an octave up.
const BELL_NOTES: number[] = [74, 77, 81, 77, 84, 81, 77, 74, 82, 81, 77, 79];

const CHORD_LEN = 7;
const PAD_ATTACK = 2;
const PAD_RELEASE = 3.5;
const LOOKAHEAD = 1.2;
const TICK_MS = 200;
const OUTPUT_LEVEL = 0.35;

interface EraTint {
  readonly bellWave: OscillatorType;
  readonly bellCutoff: number;
  readonly padCutoff: number;
  readonly level?: number;
}

const BRIGHT: EraTint = { bellWave: 'sine', bellCutoff: 6000, padCutoff: 1250 };

/** Each era's colour of the ambience, keyed by era id (a missing era is a compile error). */
const AMBIENCE_TINT: Record<EraId, EraTint> = {
  0: { bellWave: 'sine', bellCutoff: 2300, padCutoff: 700, level: 0.19 },
  1: { bellWave: 'triangle', bellCutoff: 1800, padCutoff: 900 },
  2: { bellWave: 'triangle', bellCutoff: 3200, padCutoff: 1000 },
  3: BRIGHT,
  4: BRIGHT,
  5: BRIGHT,
  6: BRIGHT,
  7: { bellWave: 'triangle', bellCutoff: 2000, padCutoff: 880, level: 0.26 }
};

type State = 'idle' | 'playing' | 'stopping';

interface Graph {
  fade: GainNode;
  level: GainNode;
  padFilter: BiquadFilterNode;
  padGain: GainNode;
  bellBus: GainNode;
  delay: DelayNode;
  feedback: GainNode;
  loopFilter: BiquadFilterNode;
  sendPad: GainNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  drone: OscillatorNode[];
  droneGain: GainNode;
}

export class InterludeAmbience {
  private state: State = 'idle';
  private g: Graph | null = null;
  private tint: EraTint = AMBIENCE_TINT[3];
  private timer: number | null = null;
  private stopTimer: number | null = null;
  private nextChord = 0;
  private chordIdx = 0;
  private nextBell = 0;
  private bellIdx = 0;
  private live = new Set<OscillatorNode>();

  constructor(private ctx: AudioContext, private destination: AudioNode) {}

  start(era: EraId, fadeIn = 3, delay = 0): void {
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      this.tint = AMBIENCE_TINT[era];
      if (this.stopTimer !== null) {
        window.clearTimeout(this.stopTimer);
        this.stopTimer = null;
      }
      const wasIdle = this.state === 'idle' || !this.g;
      if (wasIdle) {
        this.build();
        this.chordIdx = 0;
        this.bellIdx = 0;
        this.nextChord = now + delay;
        this.nextBell = now + delay + 2.5;
      } else {
        if (this.nextChord < now) this.nextChord = now;
        if (this.nextBell < now) this.nextBell = now;
      }
      const g = this.g!;
      g.level.gain.setTargetAtTime(this.tint.level ?? OUTPUT_LEVEL, now, 0.4);
      g.padFilter.frequency.setTargetAtTime(this.tint.padCutoff, now, 1.5);
      const p = g.fade.gain;
      p.cancelScheduledValues(now);
      p.setValueAtTime(wasIdle ? 0 : p.value, now);
      if (delay > 0) p.setValueAtTime(wasIdle ? 0 : p.value, now + delay);
      p.linearRampToValueAtTime(1, now + delay + Math.max(0.05, fadeIn));
      this.state = 'playing';
      if (this.timer === null) {
        this.timer = window.setInterval(() => this.tick(), TICK_MS);
      }
      this.tick();
    } catch {
      /* never throw */
    }
  }

  stop(fadeOut = 1.5): void {
    try {
      if (this.state === 'idle' || !this.g) return;
      const now = this.ctx.currentTime;
      const p = this.g.fade.gain;
      const cur = p.value;
      p.cancelScheduledValues(now);
      p.setValueAtTime(cur, now);
      p.linearRampToValueAtTime(0, now + Math.max(0.05, fadeOut));
      this.state = 'stopping';
      if (this.stopTimer !== null) window.clearTimeout(this.stopTimer);
      this.stopTimer = window.setTimeout(() => {
        this.stopTimer = null;
        this.teardown();
      }, Math.max(0.05, fadeOut) * 1000 + 120);
    } catch {
      this.teardown();
    }
  }

  isPlaying(): boolean {
    return this.state !== 'idle';
  }

  // ------------------------------------------------------------------

  private build(): void {
    const ctx = this.ctx;
    const fade = ctx.createGain();
    fade.gain.value = 0;
    const level = ctx.createGain();
    level.gain.value = this.tint.level ?? OUTPUT_LEVEL;
    fade.connect(level);
    level.connect(this.destination);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = this.tint.padCutoff;
    padFilter.Q.value = 0.5;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.55;
    padFilter.connect(padGain);
    padGain.connect(fade);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start();

    const bellBus = ctx.createGain();
    bellBus.gain.value = 0.9;
    bellBus.connect(fade);

    const delay = ctx.createDelay(2);
    delay.delayTime.value = 0.52;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.35;
    const loopFilter = ctx.createBiquadFilter();
    loopFilter.type = 'lowpass';
    loopFilter.frequency.value = 2200;
    const sendPad = ctx.createGain();
    sendPad.gain.value = 0.18;
    const wet = ctx.createGain();
    wet.gain.value = 0.8;
    bellBus.connect(delay);
    padGain.connect(sendPad);
    sendPad.connect(delay);
    delay.connect(loopFilter);
    loopFilter.connect(feedback);
    feedback.connect(delay);
    loopFilter.connect(wet);
    wet.connect(fade);

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.07;
    droneGain.connect(fade);
    const drone: OscillatorNode[] = [];
    for (const [midi, amp] of [[38, 1], [45, 0.35]] as const) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = midiToFreq(midi);
      const a = ctx.createGain();
      a.gain.value = amp;
      o.connect(a);
      a.connect(droneGain);
      o.start();
      drone.push(o);
    }

    this.g = { fade, level, padFilter, padGain, bellBus, delay, feedback, loopFilter, sendPad, lfo, lfoGain, drone, droneGain };
    // wet gain node is owned by the graph via connections; keep reference alive through closure
    void wet;
  }

  private teardown(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    const g = this.g;
    this.g = null;
    this.state = 'idle';
    for (const o of this.live) {
      try { o.stop(); } catch { /* already stopped */ }
    }
    this.live.clear();
    if (!g) return;
    const stopOsc = (o: OscillatorNode) => {
      try { o.stop(); } catch { /* ignore */ }
      try { o.disconnect(); } catch { /* ignore */ }
    };
    stopOsc(g.lfo);
    g.drone.forEach(stopOsc);
    for (const n of [g.fade, g.level, g.padFilter, g.padGain, g.bellBus, g.delay, g.feedback, g.loopFilter, g.sendPad, g.lfoGain, g.droneGain]) {
      try { n.disconnect(); } catch { /* ignore */ }
    }
  }

  private track(osc: OscillatorNode, ...nodes: AudioNode[]): void {
    this.live.add(osc);
    osc.onended = () => {
      this.live.delete(osc);
      try { osc.disconnect(); } catch { /* ignore */ }
      for (const n of nodes) {
        try { n.disconnect(); } catch { /* ignore */ }
      }
    };
  }

  private tick(): void {
    try {
      if (this.state !== 'playing' || !this.g) return;
      const horizon = this.ctx.currentTime + LOOKAHEAD;
      while (this.nextChord < horizon) {
        this.scheduleChord(this.nextChord, CHORDS[this.chordIdx % CHORDS.length]);
        this.chordIdx++;
        this.nextChord += CHORD_LEN;
      }
      while (this.nextBell < horizon) {
        if (Math.random() > 0.2) {
          this.scheduleBell(this.nextBell, BELL_NOTES[this.bellIdx % BELL_NOTES.length]);
        }
        this.bellIdx++;
        this.nextBell += 1.6 + Math.random() * 1.6;
      }
    } catch {
      /* never throw */
    }
  }

  private scheduleChord(t: number, notes: number[]): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const end = t + CHORD_LEN + PAD_RELEASE;
    const wave: OscillatorType = this.tint.padCutoff > 1100 ? 'triangle' : 'sine';
    for (const midi of notes) {
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.06, t + PAD_ATTACK);
      env.gain.setValueAtTime(0.06, t + CHORD_LEN - 0.5);
      env.gain.linearRampToValueAtTime(0.0001, end);
      env.connect(g.padFilter);
      [-5, 5].forEach((cents, i) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'sine' : wave;
        o.frequency.value = midiToFreq(midi);
        o.detune.value = cents;
        o.connect(env);
        this.track(o, ...(i === 1 ? [env] : []));
        o.start(t);
        o.stop(end + 0.1);
      });
    }
  }

  private scheduleBell(t: number, midi: number): void {
    const g = this.g;
    if (!g) return;
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const decay = 2.5 + Math.random() * 1.5;
    const peak = 0.07 + Math.random() * 0.03;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = this.tint.bellCutoff;
    filt.connect(g.bellBus);
    const parts: Array<[number, number, OscillatorType]> = [
      [1, 1, this.tint.bellWave],
      [2.76, 0.18, 'sine'],
      [5.4, 0.07, 'sine'],
    ];
    parts.forEach(([mul, amp, type], i) => {
      const env = ctx.createGain();
      const d = decay / (1 + i * 0.7);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak * amp, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + d);
      env.connect(filt);
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f * mul;
      o.connect(env);
      this.track(o, env, ...(i === 0 ? [filt] : []));
      o.start(t);
      o.stop(t + d + 0.1);
    });
  }
}
