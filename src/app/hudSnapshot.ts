import { hasMissedNote } from '../core/palimpsest';
import { gravityRoll } from '../core/quantumFlight';
import type { CompiledChapter, EraId, HeroState, PlayMode, RuntimeSnapshot, StoryTransmission } from '../core/types';

/** The chapter phase shown in the HUD at `beat` (the last phase after the end; the title if there is none). */
export function activePhase(chapter: CompiledChapter, beat: number): string {
  for (const ph of chapter.phases) {
    if (beat >= ph.startBeat && beat <= ph.endBeat) return ph.name;
  }
  return chapter.phases[chapter.phases.length - 1]?.name ?? chapter.meta.title;
}

export function activeTransmission(chapter: CompiledChapter, beat: number): StoryTransmission | null {
  for (const tr of chapter.transmissions) {
    if (beat >= tr.beatStart && beat <= tr.beatEnd) return tr;
  }
  return null;
}

/** The world hint near `heroX`. Markers can be authored out of order: a newer instruction takes priority at once. */
export function activeHint(chapter: CompiledChapter, heroX: number): string | null {
  let latest = -Infinity;
  let hint: string | null = null;
  for (const h of chapter.hints) {
    if (heroX >= h.x - 2 && heroX <= h.x + 24 && h.x > latest) {
      latest = h.x;
      hint = h.text;
    }
  }
  return hint;
}

/** App-side inputs of the HUD snapshot. The app keeps one instance and updates it in place (no per-frame object). */
export interface HudSnapshotInput {
  era: EraId;
  visualOverride: EraId | null;
  playMode: PlayMode;
  practiceMode: boolean;
  zenMode: boolean;
  reducedMotion: boolean;
  progress: number;
  attempt: number;
  bestProgress: Record<EraId, number>;
  /** BeatClock.currentBeat / beatPhase. */
  beat: number;
  beatPhase: number;
  veilMembranesLeft: number;
  checkpointCount: number;
  /** Playing and not under the studio: story transmissions and hints show. */
  live: boolean;
}

/**
 * Fill the reused HUD snapshot (HudManager / AdvancedStudio only read the latest one; nothing retains an old one).
 */
export function fillHudSnapshot(
  snap: RuntimeSnapshot,
  src: Readonly<HudSnapshotInput>,
  hero: Readonly<HeroState>,
  chapter: CompiledChapter
): RuntimeSnapshot {
  const h = hero;
  snap.eraId = src.era;
  snap.visualOverride = src.visualOverride;
  snap.playMode = src.playMode;
  snap.practiceMode = src.practiceMode;
  snap.zenMode = src.zenMode;
  snap.progress = src.progress;
  snap.attempt = src.attempt;
  snap.bestProgress = src.bestProgress;
  snap.beat = src.beat;
  snap.releasedPages = h.releasedPages;
  snap.scoreMiss = chapter.score !== undefined && hasMissedNote(chapter.score, h.lightTrace, snap.beat);
  snap.beatPhase = src.beatPhase;
  snap.cameraRoll = src.era === 6 && !src.reducedMotion ? gravityRoll(src.beat) : 0;
  snap.chronoEnergy = h.chronoEnergy;
  snap.chronoActive = h.chronoActive;
  snap.chronoInfinite = h.chronoInfinite;
  snap.quantumPhase = h.quantumPhase;
  snap.quantumGravity = h.quantumGravity;
  snap.waveForm = h.waveForm;
  snap.gravityDir = h.gravityDir;
  snap.clockBoost = h.clockBoost;
  snap.busLayer = h.busLayer;
  snap.inCorridor3D = h.inCorridor3D;
  snap.mirrorActive = h.mirrorActive;
  snap.twinDelayBeats = h.twinDelayBeats;
  snap.twinPendingJumps = h.twinPendingJumps;
  snap.qualiaCollected = h.qualiaCollected;
  snap.totalQualia = chapter.totalQualia;
  snap.veilMembranesLeft = src.veilMembranesLeft;
  snap.checkpointCount = src.checkpointCount;
  snap.activePhaseName = activePhase(chapter, src.beat);
  snap.activeStory = src.live ? activeTransmission(chapter, src.beat) : null;
  snap.activeHint = src.live ? activeHint(chapter, h.x) : null;
  return snap;
}
