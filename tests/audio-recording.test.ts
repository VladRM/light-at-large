import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InterludeAmbience } from '../src/audio/InterludeAmbience';
import { SynthEngine } from '../src/audio/SynthEngine';
import type { EraId, HeroState, SimEvent } from '../src/core/types';
import { FakeAudioContext, FakeNode, SeededRandom, installFakeWindow } from './fake-audio';

/**
 * Golden recordings of the synth's output graph. Each case drives the audio code against a recording fake context
 * (node creation order and types, every property / AudioParam automation call with its arguments, connections by
 * node id, start / stop times) with Math.random replaced by a seeded LCG. The SHA-256 comparison against
 * tests/fixtures/audio-recording.json is exact after rounding floating-point arguments to nine decimal places.
 * The reference is from before the chapter-vs-skin / voice-profile refactor.
 *
 * UPDATE_AUDIO_FIXTURE=1 rewrites the fixture; AUDIO_RECORD_DUMP=<dir> writes every full recording for diffing.
 */

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, 'fixtures', 'audio-recording.json');
const UPDATE = process.env.UPDATE_AUDIO_FIXTURE === '1';
const DUMP = process.env.AUDIO_RECORD_DUMP;

const ERAS: readonly EraId[] = [0, 1, 2, 3, 4, 5, 6, 7];
const PHASES = ['cosmic', 'retro'] as const;
type Phase = (typeof PHASES)[number];

interface SynthPrivate {
  ctx: FakeAudioContext;
  sfxBus: FakeNode;
  chronoInfinite: boolean;
  playKick(now: number, vel: number, era: EraId, gain?: number): void;
  playSnare(now: number, vel: number, era: EraId, gain?: number): void;
  playHat(now: number, vel: number, era: EraId, gain?: number): void;
  playBass(now: number, freq: number, era: EraId, gain?: number): void;
  playLead(now: number, freq: number, era: EraId, gain?: number): void;
  playArp(now: number, freq: number, era: EraId, gain?: number): void;
  playChord(now: number, notes: number[], era: EraId): void;
}

// Skin === chapter in every recorded case: the refactor must not change what an un-overridden chapter sounds like.
function triggerStep(synth: SynthEngine, step: number, era: EraId, phase: Phase, symphony: boolean, hero?: HeroState): void {
  synth.triggerStep(step, era, era, phase, symphony, hero);
}

function playSfx(synth: SynthEngine, ev: SimEvent, era: EraId, phase: Phase, beat?: number, pages?: number): void {
  synth.playSfx(ev, era, era, phase, beat, pages);
}

const rng = new SeededRandom();
const results: Record<string, string> = {};
const expected: Record<string, string> = existsSync(FIXTURE)
  ? (JSON.parse(readFileSync(FIXTURE, 'utf8')) as Record<string, string>)
  : {};

function canonicalAudioTrace(text: string): string {
  // Node/V8 versions can differ in the last bit of Math.pow. Ignore that noise without
  // changing operation order, node IDs, or the raw diagnostic dump.
  return text.replace(/(?<![\w.#])[-+]?(?:\d+\.\d+(?:e[+-]?\d+)?|\d+e[+-]?\d+)(?![\w.])/gi,
    (literal) => String(Number(Number(literal).toFixed(9))));
}

function record(name: string, log: readonly string[], exclude?: (line: string) => boolean): void {
  const lines = exclude ? log.filter((l) => !exclude(l)) : log;
  const text = lines.join('\n');
  const hash = createHash('sha256').update(canonicalAudioTrace(text)).digest('hex');
  results[name] = hash;
  if (DUMP) {
    mkdirSync(DUMP, { recursive: true });
    writeFileSync(join(DUMP, `${name.replace(/[^\w.-]+/g, '_')}.log`), text);
  }
  if (!UPDATE) {
    expect(expected[name], `fixture has no case ${name}`).toBeDefined();
    expect(hash, `recording ${name} changed`).toBe(expected[name]);
  }
}

/** A fresh, unlocked synth whose recording starts after its fixed bus graph. */
function freshSynth(): { synth: SynthEngine; s: SynthPrivate; log: string[] } {
  rng.reset();
  const synth = new SynthEngine();
  synth.unlock();
  const s = synth as unknown as SynthPrivate;
  return { synth, s, log: s.ctx.log };
}

/** A hero for the Palimpsest: a trace with regular upward impulses, pages released as the score goes on. */
function heroAt(step: number, trace: number[]): HeroState {
  const beat = step / 4;
  return { releasedPages: beat < 40 ? 0 : beat < 70 ? 1 : beat < 100 ? 2 : 3, lightTrace: trace } as unknown as HeroState;
}

const TRACE: number[] = Array.from({ length: 24 * 130 }, (_, i) => (i % 17 < 3 ? (i % 17) * 0.5 : 0));

const EVENTS: SimEvent[] = [
  { type: 'jump', x: 0, y: 0 },
  { type: 'land', x: 0, y: 0 },
  { type: 'relay', x: 0, y: 0 },
  { type: 'capacitor', x: 0, y: 0 },
  { type: 'gate', x: 0, y: 0 },
  { type: 'gate', x: 0, y: 0, detail: 'chapter_aperture' },
  { type: 'iris_pass', x: 0, y: 0 },
  { type: 'qualia', x: 0, y: 0 },
  { type: 'twin_jump', x: 0, y: 0 },
  { type: 'trace_contact', x: 0, y: 0 },
  { type: 'trace_contact', x: 0, y: 0, detail: 'unlock' },
  { type: 'trace_contact', x: 0, y: 0, detail: 'release' },
  { type: 'phase_shift', x: 0, y: 0, detail: 'retro' },
  { type: 'phase_shift', x: 0, y: 0, detail: 'cosmic' },
  { type: 'lane_switch', x: 0, y: 0, detail: 'right' },
  { type: 'lane_switch', x: 0, y: 0, detail: 'left' },
  { type: 'chrono_enter', x: 0, y: 0 },
  { type: 'chrono_release', x: 0, y: 0, detail: '0.8' },
  { type: 'chrono_release', x: 0, y: 0 },
  { type: 'membrane_shatter', x: 0, y: 0, detail: '1' },
  { type: 'membrane_shatter', x: 0, y: 0, detail: '2' },
  { type: 'membrane_shatter', x: 0, y: 0, detail: '3' },
  { type: 'singularity_pass', x: 0, y: 0 },
  { type: 'surrender_pass', x: 0, y: 0 },
  { type: 'shield_absorb', x: 0, y: 0 },
  { type: 'collapse', x: 0, y: 0 },
  { type: 'collapse', x: 0, y: 0, detail: 'singularity' },
  { type: 'chapter_complete', x: 0, y: 0 }
];

it('normalizes floating-point noise without hiding a scheduled change', () => {
  const cue = 'osc#440.frequency.setValueAtTime(783.9908719634985,12.6)';
  const stop = 'osc#440.stop(13.1)';
  expect(canonicalAudioTrace(cue)).toBe(canonicalAudioTrace(cue.replace('4985', '4986')));
  expect(canonicalAudioTrace(cue)).not.toBe(canonicalAudioTrace(cue.replace('783.', '784.')));
  expect(canonicalAudioTrace(cue)).not.toBe(canonicalAudioTrace(cue.replace('12.6)', '12.7)')));
  expect(canonicalAudioTrace(cue + '\n' + stop)).not.toBe(canonicalAudioTrace(stop + '\n' + cue));
});

describe('audio recordings match the pre-refactor golden fixture', () => {
  let restore: () => void;

  beforeEach(() => {
    restore = installFakeWindow();
    vi.spyOn(Math, 'random').mockImplementation(rng.next);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    restore();
  });
  afterAll(() => {
    if (UPDATE) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      const sorted = Object.fromEntries(Object.keys(results).sort().map((k) => [k, results[k]]));
      writeFileSync(FIXTURE, `${JSON.stringify(sorted, null, 1)}\n`);
    }
  });

  it('(a) every synth voice for every era id', () => {
    for (const era of ERAS) {
      const voices: Array<[string, (s: SynthPrivate) => void]> = [
        ['kick', (s) => s.playKick(1, 0.8, era, 0.7)],
        ['snare', (s) => s.playSnare(1, 0.8, era, 0.7)],
        ['hat', (s) => s.playHat(1, 0.8, era, 0.7)],
        ['bass', (s) => s.playBass(1, 73.42, era, 0.7)],
        ['lead', (s) => s.playLead(1, 293.66, era, 0.7)],
        ['arp', (s) => s.playArp(1, 587.33, era, 0.7)],
        ['chord', (s) => s.playChord(1, [50, 57, 62, 65], era)]
      ];
      for (const [name, play] of voices) {
        const { s, log } = freshSynth();
        const from = log.length;
        play(s);
        record(`voice/${name}/e${era}`, log.slice(from));
      }
    }
  });

  it('(b) triggerStep for every chapter over the whole score', () => {
    const variants: Array<{ era: EraId; phase: Phase; symphony: boolean; infinite: boolean }> = [];
    for (const era of ERAS) {
      if (era === 6) {
        for (const phase of PHASES) for (const symphony of [false, true]) variants.push({ era, phase, symphony, infinite: false });
      } else if (era === 5) {
        for (const infinite of [false, true]) variants.push({ era, phase: 'cosmic', symphony: false, infinite });
      } else {
        variants.push({ era, phase: 'cosmic', symphony: false, infinite: false });
      }
    }
    for (const v of variants) {
      const { synth, s, log } = freshSynth();
      s.chronoInfinite = v.infinite;
      const from = log.length;
      for (let step = 0; step < 520; step++) {
        s.ctx.currentTime = 1 + step * 0.1;
        triggerStep(synth, step, v.era, v.phase, v.symphony, heroAt(step, TRACE));
      }
      record(`step/e${v.era}/${v.phase}${v.symphony ? '/symphony' : ''}${v.infinite ? '/infinite' : ''}`, log.slice(from));
    }
  });

  it('(c) playSfx for every event in every era and quantum phase', () => {
    for (const era of ERAS) {
      for (const phase of PHASES) {
        const { synth, s, log } = freshSynth();
        const from = log.length;
        EVENTS.forEach((ev, i) => {
          s.ctx.currentTime = 1 + i;
          playSfx(synth, ev, era, phase, 10 + i * 4, i % 4);
        });
        record(`sfx/e${era}/${phase}`, log.slice(from));
      }
    }
  });

  it('(d) every Grand Finale stage (onended wiring excluded: the release wiring is checked separately)', () => {
    for (const stage of ['align', 'implode', 'ping', 'awaken'] as const) {
      const { synth, log } = freshSynth();
      const from = log.length;
      synth.playFinaleStage(stage);
      record(`finale/${stage}`, log.slice(from), (l) => l.endsWith('.onended set'));
    }
  });

  it('(e) interlude ambience for every era', () => {
    for (const era of ERAS) {
      rng.reset();
      const ctx = new FakeAudioContext();
      const amb = new InterludeAmbience(ctx as unknown as AudioContext, ctx.destination as unknown as AudioNode);
      amb.start(era, 3, 0);
      for (let k = 1; k <= 60; k++) {
        ctx.currentTime = 1 + k * 0.2;
        (amb as unknown as { tick(): void }).tick();
      }
      record(`ambience/e${era}`, ctx.log);
    }
    // Re-tinting a playing bed (the non-idle branch), then stopping it.
    rng.reset();
    const ctx = new FakeAudioContext();
    const amb = new InterludeAmbience(ctx as unknown as AudioContext, ctx.destination as unknown as AudioNode);
    amb.start(3, 2, 1.5);
    ctx.currentTime = 4;
    amb.start(0, 2);
    ctx.currentTime = 6;
    amb.start(7, 1);
    ctx.currentTime = 7;
    amb.stop(1.5);
    record('ambience/restart', ctx.log);
  });
});
