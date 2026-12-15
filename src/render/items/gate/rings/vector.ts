import * as THREE from 'three';
import type { RingBuild } from './types';

/** Ch III (1998 3D Engine): octagonal beveled vector portal opening toward the approaching player. */
export function vectorRings({ col, ringTall, glowMat, fieldMat, doorway }: RingBuild): void {
  // Ch III (1998 3D Engine): Crisp 3D Octagonal Beveled Vector Portal opening toward the approaching player!
  const outerOct = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.47, 0.15, 6, 8),
    new THREE.MeshStandardMaterial({
      color: 0x1b1844,
      emissive: 0x123258,
      emissiveIntensity: 0.55,
      flatShading: true
    })
  );
  outerOct.scale.set(0.78, 1.0, 1.0);
  const innerOct = new THREE.Mesh(
    new THREE.TorusGeometry(ringTall * 0.41, 0.075, 6, 8),
    glowMat
  );
  innerOct.scale.set(0.76, 1.0, 1.0);
  for (const sx of [-ringTall * 0.4, ringTall * 0.4]) {
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, ringTall * 0.52, 0.42),
      new THREE.MeshStandardMaterial({
        color: 0x181438,
        emissive: col,
        emissiveIntensity: 0.28,
        flatShading: true
      })
    );
    pylon.position.x = sx;
    doorway.add(pylon);
  }
  const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.41, 8), fieldMat);
  field.scale.set(0.76, 1.0, 1.0);
  doorway.add(outerOct, innerOct, field);
}
