import type { SpectrumData } from '../audio/SynthEngine';
import type { CompiledChapter, EraId, GhostSample, HeroState } from '../core/types';
import type { PortalInfo } from './items/types';

/**
 * Everything main.ts hands the renderer for one frame (built once per frame at the single `render` call) and
 * SceneManager passes down to its subsystems. Read-only for the renderer.
 */
export interface FrameContext {
  /** Real (unscaled) seconds since the previous frame. */
  readonly dt: number;
  /** Real seconds since start: the animation clock. */
  readonly time: number;
  /** Music-locked simulation time (seconds). */
  readonly musicTime: number;
  readonly journey?: readonly number[];
  readonly hero: Readonly<HeroState>;
  readonly chapter: CompiledChapter;
  /** The visual skin (may differ from the chapter's own era). */
  readonly visualEra: EraId;
  readonly spectrum: SpectrumData;
  /** Hero progress through the chapter (0..1). */
  readonly progress: number;
  readonly veilMembranesLeft: number;
  /** Best-run ghost at the hero's x (null = none). */
  readonly ghost: GhostSample | null;
  /** The epilogue scene replaces the chapter world. */
  readonly epilogue: boolean;
  readonly epilogueAcknowledged: boolean;
  /** Ch VI Grand Finale normalized progress (0..1) while the 8.6 s live cinematic runs, else undefined. */
  readonly finaleProgress?: number;
}

/** Who collapsed last (the survivor stays visible while the other fractures; 'singularity' = sucked into Gargantua). */
export type CollapseWho = 'hero' | 'twin' | 'singularity' | null;

/** Ch V Gargantua gravitational tug / relativistic escape / capture core passed to HeroVisual. */
export interface SingularityHeroState {
  readonly coreX: number;
  readonly coreY: number;
  readonly coreZ: number;
  /** 0..1 near-miss gravitational tug while approaching WITHOUT SHIFT. */
  readonly pull: number;
  /** 0..1 relativistic escape effect while escaping Gargantua on SHIFT. */
  readonly escape: number;
}

/** Screen-wide impulses FX code raises (flash -> post pipeline, shake + FOV kick -> camera rig). */
export interface ScreenImpulses {
  triggerFlash(amount?: number): void;
  addShake(amount: number): void;
  /** Small camera FOV kick (degrees), e.g. on every portal pass; keeps the strongest pending kick. */
  kickFov(amount: number): void;
}

/** The chapter-exit pose the hero / twin visuals follow (owned by PortalFx). */
export interface ExitPose {
  /** The hero (and twin) are being drawn into the final portal. */
  readonly flying: boolean;
  /** The portal has released its burst: the bodies are gone. */
  readonly released: boolean;
  /** Accumulated spin (radians) of the bodies being drawn in. */
  readonly spin: number;
  /** Body size while being drawn in (1 = normal, 0 = gone). */
  shrink(): number;
}

/** What the camera rig needs to know about the chapter exit (owned by PortalFx). */
export interface ExitCameraView {
  /** 0..1 ease towards the final portal framing. */
  readonly focus: number;
  /** Ch IV mirror exit: frame on the glass so both halves stay in view. */
  readonly mirror: boolean;
  readonly portal: Readonly<PortalInfo>;
  /** FOV kick (degrees) of the release burst. */
  readonly fovPunch: number;
}
