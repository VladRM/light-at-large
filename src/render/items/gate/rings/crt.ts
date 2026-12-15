import * as THREE from 'three';
import type { RingBuild } from './types';

/** Ch I (1974 CRT): stark monochrome phosphor oscilloscope ring. */
export function crtRings({ ringTall, glowMat, fieldMat, doorway }: RingBuild): void {
  // Ch I (1974 CRT): Stark monochrome phosphor oscilloscope doorway ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.44, 0.12, 10, 28), glowMat);
  ring.scale.set(0.76, 1.0, 1.0);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.42, 24), fieldMat);
  glow.scale.set(0.76, 1.0, 1.0);
  doorway.add(ring, glow);
}
