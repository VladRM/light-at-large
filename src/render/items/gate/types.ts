import type * as THREE from 'three';
import type { PedestalGlass, PortalInfo } from '../types';

/** A doorway piece that spins about its own axis (rad/s, on the beat clock in the Afterimage skin). */
export interface SpinRing {
  obj: THREE.Object3D;
  speed: number;
}

/** Ch IV mirror exit portal: what pulses with the beat and warms on approach. */
export interface MirrorPortalParts {
  fields: THREE.MeshBasicMaterial[];
  ripples: THREE.Mesh[];
  rippleMats: THREE.MeshBasicMaterial[];
  seamMat: THREE.MeshBasicMaterial;
}

/** A gate's typed parts (updateGate). */
export interface GateParts {
  spins: SpinRing[];
  mirror?: MirrorPortalParts;
}

/**
 * What every gate-family builder hands back: the gate group, the portal frame its geometry was built from (the
 * one source of truth for the portal-pass FX and the chapter-exit fly-in), and the pieces the gate animates.
 */
export interface GateBuild {
  mesh: THREE.Object3D;
  portal: PortalInfo;
  /** The ring / doorway sub-groups (origin = ring centre) that flare, pop and collapse on a pass. */
  doorways: THREE.Object3D[];
  pedestalGlass: PedestalGlass[];
  spins: SpinRing[];
  mirror?: MirrorPortalParts;
  /** Double Slit: the particle-to-wave trail through the aperture. */
  slitFlow?: THREE.ShaderMaterial;
}
