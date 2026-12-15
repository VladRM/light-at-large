import { describe, expect, it } from 'vitest';
import { parsePreviewUrl, seekTargetBeat, type SeekRequest } from '../src/app/previewUrl';

describe('parsePreviewUrl', () => {
  it('no parameters: the title', () => {
    expect(parsePreviewUrl('')).toEqual({ autoplay: false, target: { kind: 'title' } });
    expect(parsePreviewUrl('?era=')).toEqual({ autoplay: false, target: { kind: 'title' } });
  });

  it('era 0 (The Afterimage) is a valid chapter everywhere', () => {
    expect(parsePreviewUrl('?era=0').target).toMatchObject({ kind: 'seek', request: { era: 0, mode: 'chapter' } });
    expect(parsePreviewUrl('?interlude=0').target).toEqual({ kind: 'interlude', era: 0 });
    expect(parsePreviewUrl('?closure=0').target).toEqual({ kind: 'closure', era: 0 });
  });

  it('rejects out-of-range or non-integer eras', () => {
    for (const v of ['8', '-1', '1.5', 'x']) expect(parsePreviewUrl(`?era=${v}`).target).toEqual({ kind: 'title' });
    expect(parsePreviewUrl('?era=7').target).toMatchObject({ kind: 'seek', request: { era: 7 } });
  });

  it('seek parameters', () => {
    const t = parsePreviewUrl('?era=6&beat=42.5&phase=retro&autoplay=1');
    expect(t).toEqual({
      autoplay: true,
      target: { kind: 'seek', request: { era: 6, mode: 'chapter', beat: 42.5, p: null, retro: true, autoplay: true } }
    });
    expect(parsePreviewUrl('?era=3&p=0.3').target).toMatchObject({ request: { beat: null, p: 0.3 } });
    expect(parsePreviewUrl('?era=3&beat=abc').target).toMatchObject({ request: { beat: 0 } });
  });

  it('bare autoplay walks from Chapter I', () => {
    expect(parsePreviewUrl('?autoplay=1').target).toEqual({
      kind: 'seek',
      request: { era: 1, mode: 'walk', beat: null, p: null, retro: false, autoplay: true }
    });
  });

  it('finale progress', () => {
    expect(parsePreviewUrl('?finale=1').target).toEqual({ kind: 'finale', progress: 0 });
    expect(parsePreviewUrl('?finale=0.19').target).toEqual({ kind: 'finale', progress: 0.19 });
    expect(parsePreviewUrl('?finale=5').target).toEqual({ kind: 'finale', progress: 0.99 });
    expect(parsePreviewUrl('?finale=').target).toEqual({ kind: 'finale', progress: 0 });
  });

  it('precedence: advanced, epilogue, finale, closure, interlude, era', () => {
    expect(parsePreviewUrl('?advanced=1&epilogue=1&era=3').target).toEqual({ kind: 'advanced' });
    expect(parsePreviewUrl('?epilogue=1&finale=1').target).toEqual({ kind: 'epilogue' });
    expect(parsePreviewUrl('?finale=1&closure=2').target.kind).toBe('finale');
    expect(parsePreviewUrl('?closure=2&interlude=3').target.kind).toBe('closure');
    expect(parsePreviewUrl('?interlude=3&era=2').target.kind).toBe('interlude');
    expect(parsePreviewUrl('?advanced=1&autoplay=1')).toEqual({ autoplay: true, target: { kind: 'advanced' } });
  });
});

describe('seekTargetBeat', () => {
  const req = (beat: number | null, p: number | null): SeekRequest =>
    ({ era: 1, mode: 'chapter', beat, p, retro: false, autoplay: false });
  it('clamps beat to the chapter and p to 0..0.95', () => {
    expect(seekTargetBeat(req(40, null), 100)).toBe(40);
    expect(seekTargetBeat(req(400, null), 100)).toBe(100);
    expect(seekTargetBeat(req(-3, null), 100)).toBe(0);
    expect(seekTargetBeat(req(null, 0.5), 100)).toBe(50);
    expect(seekTargetBeat(req(null, 2), 100)).toBe(95);
    expect(seekTargetBeat(req(null, null), 100)).toBe(0);
    expect(seekTargetBeat(req(10, 0.5), 100)).toBe(10);
  });
});
