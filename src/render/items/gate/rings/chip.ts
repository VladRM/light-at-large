import * as THREE from 'three';
import type { RingBuild } from './types';

/** Ch II (1987 Microchip Die): IC gate arch, twin ceramic-copper side pillars facing the player. */
export function chipRings({ ringTall, glowMat, fieldMat, doorway }: RingBuild): void {
  // Ch II (1987 Microchip Die): 3D Architectural IC Gate Arch — twin ceramic-copper side pillars facing the player!
  const frameW = 1.9;
  const colMat = new THREE.MeshStandardMaterial({
    color: 0x10222a,
    emissive: 0x1a2838,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    metalness: 0.45
  });
  for (const sx of [-frameW * 0.45, frameW * 0.45]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, ringTall, 0.42), colMat);
    pillar.position.x = sx;
    const trace = new THREE.Mesh(new THREE.BoxGeometry(0.1, ringTall - 0.16, 0.48), glowMat);
    trace.position.x = sx * 0.78;
    doorway.add(pillar, trace);
  }
  for (const ry of [-ringTall * 0.48, ringTall * 0.48]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.18, 0.2, 0.5), colMat);
    cap.position.y = ry;
    const capEdge = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.22, 0.08, 0.54), glowMat);
    capEdge.position.y = ry;
    doorway.add(cap, capEdge);
  }
  const field = new THREE.Mesh(new THREE.PlaneGeometry(frameW * 0.74, ringTall * 0.9), fieldMat);
  doorway.add(field);
}
