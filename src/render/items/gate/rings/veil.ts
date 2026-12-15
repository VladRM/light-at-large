import * as THREE from 'three';
import { DEFAULT_SPIN, type RingBuild } from './types';

/** Ch VI (2038 Veil): concentric cosmic membrane aperture. */
export function veilRings({ ringTall, glowMat, fieldMat, doorway, spins }: RingBuild): void {
  // Ch V (2038 Veil): Concentric 3D Cosmic Membrane Aperture
  const outer = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.48, 0.085, 10, 32), glowMat);
  outer.scale.set(0.78, 1.0, 1.0);
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.37, 0.05, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
  );
  inner.scale.set(0.78, 1.0, 1.0);
  spins.push({ obj: inner, speed: DEFAULT_SPIN });
  const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.44, 28), fieldMat);
  field.scale.set(0.78, 1.0, 1.0);
  doorway.add(outer, inner, field);
}
