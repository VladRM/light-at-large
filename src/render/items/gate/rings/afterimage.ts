import * as THREE from 'three';
import { portalCurrent } from '../afterimagePortal';
import type { RingBuild } from './types';

/** Ch VII (The Afterimage): a beat dial of sixteen ticks around the aperture, one for each beat kept by the water. */
export function afterimageRings({ col, ringTall, glowMat, doorway, spins }: RingBuild): void {
  // Sixteen ticks around the aperture, one for each beat kept by the water.
  const dial = new THREE.Group();
  spins.push({ obj: dial, speed: Math.PI / 4 });
  const r = ringTall * 0.46;
  glowMat.color.lerp(new THREE.Color(0xffffff), 0.20);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.042, 8, 64), glowMat);
  dial.add(portalCurrent(r, col));
  const hair = new THREE.Mesh(new THREE.TorusGeometry(r + 0.26, 0.016, 6, 56), glowMat);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xffe6d6 });
  const tick = new THREE.BoxGeometry(0.045, 0.12, 0.05);
  const marks = new THREE.InstancedMesh(tick, tickMat, 16);
  const markObj = new THREE.Object3D();
  for (let i = 0; i < 16; ++i) {
    const a = i * Math.PI / 8;
    markObj.position.set(-Math.sin(a) * (r + 0.2), Math.cos(a) * (r + 0.2), 0);
    markObj.rotation.z = a;
    markObj.scale.set(1, i % 4 === 0 ? 2 : 1, 1);
    markObj.updateMatrix();
    marks.setMatrixAt(i, markObj.matrix);
  }
  marks.instanceMatrix.needsUpdate = true;
  marks.computeBoundingSphere();
  dial.add(marks);
  doorway.add(rim, hair, dial);
}
