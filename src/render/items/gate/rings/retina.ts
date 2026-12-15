import * as THREE from 'three';
import type { RingBuild } from './types';

/** Ch IV (2024 Retina): obsidian & gold optical lens iris arch. */
export function retinaRings({ ringTall, glowMat, fieldMat, doorway }: RingBuild): void {
  // Ch IV (2024 Retina): Sleek 3D Obsidian & Gold Optical Lens Iris Arch
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.46, 0.15, 12, 32),
    new THREE.MeshStandardMaterial({
      color: 0x100c1e,
      emissive: 0x3a2010,
      emissiveIntensity: 0.45,
      metalness: 0.88,
      roughness: 0.16
    })
  );
  bezel.scale.set(0.78, 1.0, 1.0);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.4, 0.07, 10, 32), glowMat);
  innerRing.scale.set(0.78, 1.0, 1.0);
  const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.4, 28), fieldMat);
  field.scale.set(0.78, 1.0, 1.0);
  doorway.add(bezel, innerRing, field);
}
