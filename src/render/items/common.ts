import * as THREE from 'three';
import type { EraId, LevelItem } from '../../core/types';
import { BUS_B_Z, corridorLaneZ } from '../../core/constants';

/** World placement shared by every kind: hitbox centre, bus depth and the skin's slab depth. */
export interface ItemLayout {
  cx: number;
  cy: number;
  /** Bus B items (and the trace_a return via) sit on the far bus. */
  zPos: number;
  /** Extrusion depth of slab-like bodies in this skin. */
  depth: number;
}

export function itemLayout(item: LevelItem, era: EraId): ItemLayout {
  return {
    cx: item.x + item.w * 0.5,
    cy: item.y + item.h * 0.5,
    zPos:
      item.corridorLane !== undefined
        ? corridorLaneZ(item.corridorLane)
        : item.busLayer === 'b' || item.gateKind === 'trace_a'
          ? BUS_B_Z
          : 0,
    depth:
      item.visualStyle === 'z_riser'
        ? 1.4
        : era === 1
          ? 0.5
          : era === 2
            ? 0.9
            : 1.25
  };
}

/** Ch III lock-in light pop target colours (read-only). */
export const FLARE_EMISSIVE: Readonly<THREE.Color> = new THREE.Color(0x9fe6ff);
export const FLARE_WIRE: Readonly<THREE.Color> = new THREE.Color(0xeafcff);

/** Ch III lock-in light pop envelope: ~0.04s attack, ease-out decay to 0 at 0.32s. */
export function lockInFlare(age: number): number {
  if (age < 0) return 0;
  if (age < 0.04) return age / 0.04;
  const u = (age - 0.04) / 0.28;
  return u >= 1 ? 0 : (1 - u) * (1 - u);
}
