import * as THREE from 'three';
import type { RingBuild } from './types';

/** Ch V (The Palimpsest) chapter aperture: when the page is blank, a last illuminated initial hangs in the white. */
export function inkInitialRings({ ringTall, glowMat, fieldMat, doorway, spins }: RingBuild): void {
  // When the page is blank, a last illuminated initial hangs in the white.
  const ink = new THREE.MeshBasicMaterial({ color: 0x383057 });
  const radius = ringTall * 0.47;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(radius, 80), fieldMat);
  fieldMat.color.copy(ink.color);
  fieldMat.opacity = 0.38;
  lens.scale.x = 0.78;
  doorway.add(lens);
  for (let i = 0; i < 5; i++) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.08 * i, i ? 0.02 : 0.06, 8, 96), i % 2 ? glowMat : ink);
    orbit.scale.x = 0.78;
    orbit.rotation.y = Math.sin(i * 1.57) * 0.35;
    orbit.rotation.z = i * 0.22;
    doorway.add(orbit);
  }
  const dial = new THREE.Group();
  spins.push({ obj: dial, speed: 0.21 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const nib = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), i % 3 ? glowMat : ink);
    nib.position.set(-Math.sin(a) * radius * 1.28, Math.cos(a) * radius * 1.28, 0);
    nib.scale.y = i % 3 ? 1.8 : 3.2;
    nib.rotation.z = a;
    dial.add(nib);
  }
  doorway.add(dial);
}
