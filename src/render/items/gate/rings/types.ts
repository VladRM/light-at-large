import type * as THREE from 'three';
import type { EraId, LevelItem } from '../../../../core/types';
import type { SpinRing } from '../types';

/** Spin rate (rad/s) of a doorway piece that does not name its own. */
export const DEFAULT_SPIN = 1.4;

/** What a skin's doorway rings build into (see doorway.ts). */
export interface RingBuild {
  readonly item: LevelItem;
  readonly era: EraId;
  /** The gate's colour in this skin. */
  readonly col: number;
  /** Height of the ring (the aperture's vertical extent). */
  readonly ringTall: number;
  /** The doorway's shared glowing-ring and translucent-field materials (a skin may retint them). */
  readonly glowMat: THREE.MeshBasicMaterial;
  readonly fieldMat: THREE.MeshBasicMaterial;
  /** The doorway group (origin = ring centre, turned to face the approaching player): the rings go here. */
  readonly doorway: THREE.Group;
  /** The gate group: camera-facing glyphs above the doorway go here (added before the doorway itself). */
  readonly grp: THREE.Group;
  /** Spinning pieces, animated by updateGate. */
  readonly spins: SpinRing[];
}

export type RingBuilder = (b: RingBuild) => void;
