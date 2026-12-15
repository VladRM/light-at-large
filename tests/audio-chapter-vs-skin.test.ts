import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SynthEngine } from '../src/audio/SynthEngine';
import type { EraId, HeroState, SimEvent } from '../src/core/types';
import { type FakeAudioContext, type FakeNode, installFakeWindow } from './fake-audio';

interface SynthPrivate {
  ctx: FakeAudioContext;
  sfxBus: FakeNode;
  musicBus: FakeNode;
}

let restore: () => void;
beforeEach(() => {
  restore = installFakeWindow();
});
afterEach(() => {
  restore();
});

function synth(): { synth: SynthEngine; s: SynthPrivate } {
  const engine = new SynthEngine();
  engine.unlock();
  return { synth: engine, s: engine as unknown as SynthPrivate };
}

const HERO = { releasedPages: 0, lightTrace: [] } as unknown as HeroState;

/** The recording of steps [from, to) of a chapter played in a skin. */
function steps(chapter: EraId, skin: EraId, from: number, to: number, phase: 'cosmic' | 'retro' = 'cosmic'): string[] {
  const { synth: engine, s } = synth();
  const start = s.ctx.log.length;
  for (let step = from; step < to; step++) engine.triggerStep(step, chapter, skin, phase, false, HERO);
  return s.ctx.log.slice(start);
}

function sfx(chapter: EraId, skin: EraId, ev: SimEvent, phase: 'cosmic' | 'retro' = 'cosmic'): string[] {
  const { synth: engine, s } = synth();
  const start = s.ctx.log.length;
  engine.playSfx(ev, chapter, skin, phase, 10, 0);
  return s.ctx.log.slice(start);
}

const created = (log: string[]) => log.filter((l) => l.startsWith('create '));
/** Only the chord voice ramps its gain linearly. */
const chords = (log: string[]) => log.filter((l) => l.includes('.gain.linearRamp('));
const APERTURE: SimEvent = { type: 'gate', x: 0, y: 0, detail: 'chapter_aperture' };
const COMPLETE: SimEvent = { type: 'chapter_complete', x: 0, y: 0 };

describe('chapter-structural audio follows the chapter, not the Reality Override skin (B1)', () => {
  it('The Veil in the Ch VIII skin still fades out: no chord from beat 84, no note from beat 91.5', () => {
    expect(chords(steps(5, 6, 84 * 4, 92 * 4))).toHaveLength(0);
    expect(created(steps(5, 6, 91.5 * 4, 100 * 4))).toHaveLength(0);
    // ...while the Veil's notes before the outro do take the skin's voice.
    expect(created(steps(5, 6, 0, 64)).length).toBeGreaterThan(0);
    // Control: Ch VIII itself starts a chord at beat 84.
    expect(chords(steps(6, 6, 84 * 4, 84 * 4 + 1))).toHaveLength(1);
  });

  it('Ch VIII in the Veil skin keeps playing after beat 92', () => {
    expect(created(steps(6, 5, 92 * 4, 96 * 4)).length).toBeGreaterThan(0);
  });

  it('The Afterimage in another skin keeps its structure; another chapter in the Afterimage skin does not take it', () => {
    expect(created(steps(0, 3, 0, 6))).toHaveLength(0);
    expect(created(steps(0, 3, 101.5 * 4, 101.5 * 4 + 1)).length).toBeGreaterThan(0);
    expect(created(steps(3, 0, 0, 6)).length).toBeGreaterThan(0);
  });

  it('The Afterimage in the Ch III skin mutes the chapter-exit SFX', () => {
    expect(created(sfx(0, 3, APERTURE))).toHaveLength(0);
    expect(created(sfx(0, 3, COMPLETE))).toHaveLength(0);
  });

  it('Ch III in the Veil skin plays the aperture-gate SFX and the fanfare', () => {
    expect(created(sfx(3, 5, APERTURE)).length).toBeGreaterThan(0);
    expect(created(sfx(3, 5, COMPLETE)).length).toBeGreaterThan(0);
  });

  it('Ch I in the Palimpsest skin plays the leitmotif (not the piano score) in the skin voice, without throwing', () => {
    const log = steps(1, 7, 0, 256);
    expect(log.some((l) => l.startsWith('create pan#'))).toBe(false);
    // The skin's voice: a three-oscillator saw lead (VOICE_PROFILE[7]).
    expect(log.filter((l) => /^osc#\d+\.detune\.value=-10$/.test(l)).length).toBeGreaterThan(0);
    expect(log.some((l) => l.endsWith('.type=sawtooth'))).toBe(true);
    // Jumps in the Palimpsest skin are the skin's SFX, not the piano.
    expect(created(sfx(1, 7, { type: 'jump', x: 0, y: 0 }))).toHaveLength(2);
  });

  it('The Palimpsest in another skin still plays its piano score', () => {
    expect(steps(7, 3, 0, 64).some((l) => l.startsWith('create pan#'))).toBe(true);
  });

  it('a skin of the Afterimage gives another chapter its square SFX voice, without the pitched jump notes', () => {
    const log = sfx(3, 0, { type: 'jump', x: 0, y: 0 });
    expect(created(log)).toHaveLength(2);
    expect(log).toContain('osc#23.type=square');
    expect(log.some((l) => l.includes('.frequency.setValueAtTime(320,'))).toBe(true);
  });

  it("Ch VIII's retro phase plays the 1974 voice in any skin; other chapters ignore the phase", () => {
    expect(steps(6, 3, 0, 1, 'retro')).toContain('osc#23.type=square');
    expect(steps(3, 3, 0, 1, 'retro')).toContain('osc#23.type=sine');
  });
});

describe('SfxEngine.playFinaleStage releases its voices', () => {
  it('every node a stage creates is disconnected once its sources end; the shared bus never is', () => {
    for (const stage of ['align', 'implode', 'ping', 'awaken'] as const) {
      const { synth: engine, s } = synth();
      const first = s.ctx.nodes.length;
      engine.playFinaleStage(stage);
      const nodes = s.ctx.nodes.slice(first);
      for (const n of nodes) {
        if (n.id.startsWith('osc#') || n.id.startsWith('src#')) {
          expect(n.onended, `${stage}: ${n.id} has no release`).toBeTypeOf('function');
          n.onended?.();
        }
      }
      for (const n of nodes) expect(n.disconnected, `${stage}: ${n.id} still connected`).toBeGreaterThan(0);
      expect(s.sfxBus.disconnected).toBe(0);
    }
  });
});
