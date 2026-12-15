import type * as THREE from 'three';
import type { LevelItem } from '../../../core/types';
import type { ItemBuildContext } from '../types';

/** A substrate body material (the renderer drives its opacity for bus B, observer render-in and fades). */
export type SubstrateMat = THREE.Material & { opacity?: number; transparent?: boolean };

/** Everything a skin's substrate pieces read, fixed for one item's build. */
export interface SubstrateBuild {
  readonly item: LevelItem;
  readonly ctx: ItemBuildContext;
  /** The group every piece is added to (centred on the slab, before placement). */
  readonly grp: THREE.Group;
  /** Extrusion depth of the slab in this skin. */
  readonly depth: number;
  readonly isRetro: boolean;
  readonly isCosmic: boolean;
  /** Ch IV twin-space lens: lives under the glass for real, in the twin's rose palette. */
  readonly twinLens: boolean;
}

/** Ch VI observer bridges: the trims that fade in with the platform. */
export interface SubstrateTrim {
  obsTrim: THREE.MeshBasicMaterial[] | null;
}

/**
 * One skin's share of a substrate, in build order: its body material, its trim around the body, its signature
 * details and its outline. Every hook is optional; a skin without one gets the shared default.
 */
export interface SubstrateSkin {
  /** The body material of a non-masked substrate (null: the palette housing). Retina slabs and twin lenses come first. */
  body?(b: SubstrateBuild): SubstrateMat | null;
  /** Trim built right after the body (reality-masked items get their reality construct instead). */
  trim?(b: SubstrateBuild, out: SubstrateTrim): void;
  /** Signature details of the skin's own visual styles (built after the trim, for masked items too). */
  details?(b: SubstrateBuild): void;
  /** Outline colour of the skin's own visual styles (undefined: the shared rule). */
  wireColor?(b: SubstrateBuild): number | undefined;
  /** Whether the outline is translucent (dimmed with the body on bus B). */
  wireTransparent?(b: SubstrateBuild): boolean;
}
