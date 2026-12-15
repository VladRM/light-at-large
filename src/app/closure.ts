import { CAMPAIGN } from '../chapters';
import type { CompiledChapter, EraId, LevelItem, PlayMode } from '../core/types';
import type { RunRecord } from '../ui/PassageScreen';
import type { ClosureTarget } from './uiState';

/** Where a finished chapter's closure leads: the next interlude (walk), the epilogue (after Ch VIII) or the studio. */
export function closureTarget(mode: PlayMode, era: EraId): ClosureTarget {
  const next = CAMPAIGN[CAMPAIGN.indexOf(era) + 1];
  if (mode === 'walk' && next !== undefined) return { kind: 'interlude', era: next };
  return era === 6 ? { kind: 'epilogue' } : { kind: 'advanced' };
}

/** The closure's run record; null when there is nothing to show (single chapter without qualia). */
export function runRecord(totalQualia: number, qualiaCollected: number, mode: PlayMode, attempt: number): RunRecord | null {
  if (totalQualia <= 0 && mode !== 'walk') return null;
  return { qualia: qualiaCollected, total: totalQualia, attempts: mode === 'walk' ? attempt : null };
}

/** The chapter's final portal (the fly-in / finale target), if it has one. */
export function chapterAperture(chapter: CompiledChapter): LevelItem | null {
  return chapter.items.find((i) => i.kind === 'gate' && i.gateKind === 'chapter_aperture') ?? null;
}
