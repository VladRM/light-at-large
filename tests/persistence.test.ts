import { describe, expect, it } from 'vitest';
import { compileChapter } from '../src/chapters';
import { PhosphorTrail } from '../src/render/Palimpsest';
import { runSim } from '../scripts/sim-core';
import { ROUTES, EXPECTED_QUALIA, routeSession } from './sim-harness';

const quiet = { verbose: false, log: () => {} };

describe('Persistence of Light', () => {
  it('records the CRT jump in Chapter I without drawing the line trail (the hero leaves a phosphor afterglow)', () => {
    const session = routeSession(1);
    const { chapter, engine } = session;
    // The line trail (PhosphorTrail) is part of The Palimpsest's visuals, built only for that chapter.
    expect(chapter.meta.id).not.toBe(7);
    expect(chapter.features.persistence).toBe(false);
    for (const beat of [3.7, 4.3]) {
      session.stepTo(beat);
      const { hero } = engine;
      expect(hero.y).toBeGreaterThan(1);
      // Still recorded: the CRT scope trace (PostPipeline) draws it.
      expect(hero.lightTrace.some(height => height > 1)).toBe(true);
    }
  });

  it('draws the Palimpsest recording line up to the live photon', () => {
    const session = routeSession(7);
    const { chapter, engine } = session;
    const trail = new PhosphorTrail();
    const positions = trail.mesh.geometry.attributes.position;
    const tip = positions.count / 2 - 1;
    session.stepTo(10);
    const { hero, musicTime } = engine;
    trail.update({ hero, chapter, musicTime });
    expect(trail.mesh.visible).toBe(true);
    expect(positions.getX(tip)).toBeCloseTo(hero.x + 0.5, 5);
  });

  it.each([[1, 4], [1, 16.75], [1, 31.7], [5, 54.4], [6, 126.9], [0, 39.5], [7, 44], [7, 105.5], [7, 118]] as const)(
    'restores the recorded path and contacts in chapter %i at beat %s', (n, beat) => {
      const session = routeSession(n);
      const { chapter, engine } = session;
      session.stepTo(beat);
      const checkpoint = session.checkpoint();
      if (n === 5) expect(checkpoint.chronoActive).toBe(true);
      session.stepTo(chapter.totalBeats);
      const first = engine.hero.lightTrace.slice();
      expect(checkpoint.lightTrace.length).toBeLessThan(first.length);
      session.restore(checkpoint);
      session.stepTo(chapter.totalBeats);
      expect(engine.hero.finished).toBe(true);
      expect(engine.hero.qualiaCollected).toBe(EXPECTED_QUALIA[n]);
      expect(engine.hero.lightTrace).toEqual(first);
    });

  it.each([
    [2, 14.1, 'hero', 'substrate'],
    [3, 12.9, 'hero', 'corridor_obstacle'],
    [4, 12.5, 'twin', 'hazard'],
    [5, 52.7, 'hero', 'veil_beam']
  ] as const)('requires the new chapter %i gesture at beat %s', (n, beat, who, kind) => {
    const result = runSim(compileChapter(n), ROUTES[n].filter(s => s.beat !== beat), quiet);
    expect(result.cause).toMatchObject({ who, kind });
  });

  it.each([[1, 0, 90], [2, 11, 22], [3, 12, 19], [4, 7, 20], [5, 47, 57]] as const)(
    'allows individual presses 0.15 beat either side of the new chapter %i timings', (n, start, end) => {
      const chapter = compileChapter(n);
      const route = ROUTES[n];
      for (const press of route.filter(step => step.beat >= start && step.beat <= end)) {
        for (const offset of [-0.15, 0.15]) {
          const alt = route.map(step => step === press ? { ...step, beat: step.beat + offset } : step);
          const result = runSim(chapter, alt, quiet);
          expect(result.pass, String(press.beat)).toBe(true);
          expect(result.qualia, String(press.beat)).toBe(EXPECTED_QUALIA[n]);
        }
      }
    });
});
