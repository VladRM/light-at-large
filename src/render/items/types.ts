import type * as THREE from 'three';
import type { ChapterFeatures, EraId, HeroState, ItemKind, LevelItem } from '../../core/types';
import type { EraTextureSet } from '../EraTextures';
import type { RetinaAperture } from '../RetinaAperture';
import type { VeilSingularity } from '../VeilSingularity';
import type { EraPalette } from '../theme';

/** A material whose opacity the renderer drives (hiddenUntilNear fades, bus-B dimming, quantum phase). */
export type FadeMat = THREE.Material & { opacity: number };

/** The item's main body material (substrates), dimmed / materialized per frame. */
export type SolidMat = THREE.Material & { opacity?: number; transparent?: boolean };

/** Ch IV twin_cue glyph on the twin's plane. */
export interface CueFx {
  glyph: THREE.Mesh;
  glyphMat: THREE.MeshBasicMaterial;
  lineMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  wasTriggered: boolean;
  flashStart: number | null;
}

/** Portal frame of a gate, in world space. */
export interface PortalInfo {
  x: number;
  y: number;
  z: number;
  /** Aperture radius (vertical semi-axis). */
  r: number;
  /** Rotation about Y of the portal plane (the doorway's own orientation). */
  rotY: number;
  /** Horizontal squash of the ring in its own plane (doorways are drawn 0.78 wide). */
  sx: number;
  color: number;
  /** Ch IV mirror exit portal: the rose half under the glass (centred at y = -this.y). */
  twinColor?: number;
}

/** A gate's emitter-pedestal glass material, lit by the hero (or, `twin`, by the twin under the glass). */
export interface PedestalGlass {
  mat: THREE.ShaderMaterial;
  twin: boolean;
}

/** What a kind's `build` hands back: the scene object plus the handles its per-frame update needs. */
export interface BuiltItem {
  mesh: THREE.Object3D;
  solidMat?: SolidMat;
  /** Chapter 0 beveled glass, lit by the nearest voice. */
  glass?: THREE.ShaderMaterial;
  field?: THREE.ShaderMaterial;
  iris?: RetinaAperture;
  singularity?: VeilSingularity;
  cue?: CueFx;
  /** Gates: where/how the hero passes through it (portal-pass FX + chapter-exit fly-in target). */
  portal?: PortalInfo;
  /** Double Slit: the particle-to-wave trail through the aperture. */
  slitFlow?: THREE.ShaderMaterial;
  /** Gates: the ring/doorway sub-groups (origin = ring centre) that flare, pop and collapse on a pass. */
  doorways?: THREE.Object3D[];
  /** Gates: emitter-pedestal glass materials (collected at build time) lit by the hero each frame; `twin` = lives under the glass. */
  pedestalGlass?: PedestalGlass[];
}

/** A built item as the renderer tracks it (BuiltItem + the kind-independent bookkeeping of SceneManager). */
export interface ItemVisual<P = unknown> extends BuiltItem {
  /**
   * The kind's own typed handles into `mesh` (collected by `build`, read back by its `update`; see
   * `ItemVisualModule`). They belong to `mesh` only: the Ch IV reflection clone is never animated and has none.
   */
  parts: P;
  item: LevelItem;
  mirrorMesh?: THREE.Object3D;
  /** Single shared material of the under-glass reflection (Ch IV), faded while the Echo Twin is active. */
  mirrorMat?: THREE.MeshBasicMaterial;
  mirrorBaseOpacity: number;
  baseY: number;
  /** -1 for twin-space items (mirror 'bottom'): authored y grows DOWN in world space. */
  ySign: 1 | -1;
  /** hiddenUntilNear: every material of the item with its authored opacity. */
  fadeMats?: FadeMat[];
  fadeBase?: number[];
  /** Seconds since the hero passed through this portal (-1 = idle). */
  passAge: number;
  /** transistor_lock: its other translucent materials (dimmed with the solid while the hero rides bus B). */
  lockMats?: FadeMat[];
  /** Reality-masked items: every material and its authored opacity, scaled solid / ghostly with the quantum phase. */
  phaseMats?: FadeMat[];
  phaseBase?: number[];
  phaseBaseEmissive?: number[];
}

/** Everything a kind's `build` may read, fixed for the whole chapter build. */
export interface ItemBuildContext {
  readonly beatWidth: number;
  /** The visual skin (may differ from the chapter's own era under a Reality Override). */
  readonly era: EraId;
  /** The chapter's own era id (`chapter.meta.id`), for choices that follow the chapter rather than the skin. */
  readonly chapterId: EraId;
  readonly palette: EraPalette;
  readonly tex: EraTextureSet;
  /** Gameplay structures of the chapter (they win over the skin). */
  readonly features: ChapterFeatures;
  /** Shared (markShared) unit ring geometry. */
  readonly pulseRingGeom: THREE.BufferGeometry;
  /** Keys (hazard/causticKnot.ts causticKnotKey) of every caustic_knot hazard of the chapter, for fringe links. */
  readonly causticKnotKeys: ReadonlySet<string>;
}

/** Per-frame results the item updates accumulate for the renderer (reset by SceneManager every frame). */
export interface ItemFrameOutputs {
  /** Brightness of the Chapter V astrolabe behind an approaching Double Slit. */
  astrolabeOpacity: number;
  /** Strongest Ch IV aperture camera focus of the frame, and its centre. */
  irisFocus: number;
  readonly irisFocusPos: THREE.Vector3;
  /** Strongest Ch IV / Ch V aperture crossing flare of the frame, its centre, and optional tint. */
  irisFlare: number;
  readonly irisFlarePos: THREE.Vector3;
  irisFlareTint?: THREE.Color;
  /** Ch V Gargantua Event Horizon camera dive, screen-space lensing, hero tug/escape & Deep-Space -> Veil reveal. */
  singularityFocus: number;
  singularityLens: number;
  singularityPull: number;
  singularityEscape: number;
  singularityDive: number;
  singularityDivePhase: number;
  singularityReveal: number;
  singularityAstrolabe: number;
  hasSingularity: boolean;
  readonly singularityPos: THREE.Vector3;
}

/**
 * Everything a kind's `update` may read. SceneManager fills it once per frame (and `fade` / `bobDy` per item)
 * and reuses the object; updates only write to `out`.
 */
export interface ItemFrameContext {
  dt: number;
  time: number;
  musicTime: number;
  reducedMotion: boolean;
  slitTrailOpacity: number;
  hero: Readonly<HeroState>;
  visualEra: EraId;
  features: ChapterFeatures;
  bpm: number;
  baseSpeed: number;
  secPerBeat: number;
  /** spectrum.bass */
  bass: number;
  /** Fraction (0..1) of the current music beat. */
  beatPhase: number;
  /** The chapter-exit portal (drawn into by the fly-in) and its doorway scale this frame. */
  exitVisual: ItemVisual | null;
  exitDoorScale: number;
  /** Of the item being updated: hiddenUntilNear fade (1 = fully shown). */
  fade: number;
  /** Of the item being updated: bob offset from its authored y (0 without bobAmp). */
  bobDy: number;
  readonly out: ItemFrameOutputs;
}

/** `parts` is required when the kind declares a parts type, optional (and absent) when it has none. */
export type WithParts<P> = undefined extends P ? { parts?: P } : { parts: P };

/** A `build` result carrying the kind's typed parts (`BuiltItem` itself for kinds without parts). */
export type BuiltItemWith<P> = BuiltItem & WithParts<P>;

/**
 * One item kind's visuals. `P` is the type of the handles `build` collects (`parts`) and `update` reads back,
 * so updates never scan `children` or cast `userData`.
 */
export interface ItemVisualModule<K extends ItemKind = ItemKind, P = undefined> {
  /** Build the item's scene object (positioned in world space). */
  build(item: LevelItem & { kind: K }, ctx: ItemBuildContext): BuiltItemWith<P>;
  /** Kind-specific per-frame animation (after the shared fade / bob / reflection handling). */
  update?(v: ItemVisual<P>, ctx: ItemFrameContext): void;
}
