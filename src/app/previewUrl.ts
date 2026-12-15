import type { EraId, PlayMode } from '../core/types';

/** What the URL asks the app to show on load. Every preview works in production builds (none is DEV-only). */
export type PreviewTarget =
  /** No preview: the title screen. */
  | { kind: 'title' }
  /** `?advanced=1`: the Advanced Studio over the title. */
  | { kind: 'advanced' }
  /** `?epilogue=1`. */
  | { kind: 'epilogue' }
  /** `?finale=u`: Chapter VIII's Grand Finale from progress u (`1` = from the start). */
  | { kind: 'finale'; progress: number }
  /** `?closure=N`: the closure of chapter N (walk mode). */
  | { kind: 'closure'; era: EraId }
  /** `?interlude=N`. */
  | { kind: 'interlude'; era: EraId }
  /** `?era=N` (single chapter) or a bare `?autoplay=1` (the walk from Chapter I): load, fast-forward, play. */
  | { kind: 'seek'; request: SeekRequest };

export interface SeekRequest {
  era: EraId;
  mode: PlayMode;
  /** `beat=B` (raw number; clamped to the chapter once it is loaded), or null. */
  beat: number | null;
  /** `p=R` (fraction of the chapter's beats; clamped to 0..0.95), or null. */
  p: number | null;
  /** `phase=retro` (Chapter VIII only). */
  retro: boolean;
  /** `autoplay=1`: the reference route keeps playing after the seek. */
  autoplay: boolean;
}

export interface PreviewUrl {
  /** `autoplay=1`: the reference route keeps driving the live game across chapters. */
  autoplay: boolean;
  target: PreviewTarget;
}

/** Zero is a playable chapter. An absent (or empty) parameter means none. */
function eraParam(p: URLSearchParams, key: string): EraId | null {
  const value = p.get(key);
  if (value === '0') return 0;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 7 ? n as EraId : null;
}

function numberParam(p: URLSearchParams, key: string): number | null {
  const value = p.get(key);
  return value === null ? null : Number(value) || 0;
}

/** Pure: `location.search` → the preview to show. The first matching key wins, in this order. */
export function parsePreviewUrl(search: string): PreviewUrl {
  const p = new URLSearchParams(search);
  const autoplay = p.get('autoplay') === '1';
  const target = ((): PreviewTarget => {
    if (p.get('advanced') === '1') return { kind: 'advanced' };
    if (p.get('epilogue') === '1') return { kind: 'epilogue' };
    const fin = p.get('finale');
    if (fin !== null) {
      return { kind: 'finale', progress: fin === '1' ? 0 : Math.max(0, Math.min(0.99, Number(fin) || 0)) };
    }
    const closure = eraParam(p, 'closure');
    if (closure !== null) return { kind: 'closure', era: closure };
    const interlude = eraParam(p, 'interlude');
    if (interlude !== null) return { kind: 'interlude', era: interlude };
    const era = eraParam(p, 'era');
    if (era === null && !autoplay) return { kind: 'title' };
    return {
      kind: 'seek',
      request: {
        era: era ?? 1,
        mode: era === null ? 'walk' : 'chapter',
        beat: numberParam(p, 'beat'),
        p: numberParam(p, 'p'),
        retro: p.get('phase') === 'retro',
        autoplay
      }
    };
  })();
  return { autoplay, target };
}

/** The seek's target beat once the chapter (and its length in beats) is known. 0 = the chapter start. */
export function seekTargetBeat(req: SeekRequest, totalBeats: number): number {
  if (req.beat !== null) return Math.max(0, Math.min(totalBeats, req.beat));
  if (req.p !== null) return totalBeats * Math.max(0, Math.min(0.95, req.p));
  return 0;
}
