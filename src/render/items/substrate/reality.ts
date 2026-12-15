import * as THREE from 'three';
import type { SubstrateBuild } from './types';

/**
 * Ch VI Dual-Reality Quantum Constructs: high-contrast architectural silhouettes for reality-masked substrates in
 * every skin (1974 CRT Monolith vs ∞ Starlight Prism). Gameplay identity, so they win over the skin's own trim.
 */

/** 1974 CRT Phosphor Lattice Monolith (tall) or phosphor sky-bridge (low), around the dark emerald housing. */
export function retroConstruct({ item, grp, depth }: SubstrateBuild): void {
  // 1974 CRT Phosphor Lattice Monolith: dark emerald core + blazing phosphor scan-rungs + side rails + terminal caps
  const barMat = new THREE.MeshBasicMaterial({
    color: 0x8cffae,
    transparent: true,
    opacity: 0.88
  });
  const capMat = new THREE.MeshBasicMaterial({
    color: 0x44ff77,
    transparent: true,
    opacity: 0.94
  });
  const hiMat = new THREE.MeshBasicMaterial({
    color: 0xd8ffe4,
    transparent: true,
    opacity: 0.92
  });
  if (item.h >= 2.0) {
    // Twin crisp vertical oscilloscope rail strips framing the dark emerald body
    for (const sx of [-item.w * 0.44, item.w * 0.44]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, item.h - 0.3, depth + 0.08), capMat);
      rail.position.x = sx;
      grp.add(rail);
    }
    // Evenly spaced glowing phosphor scan-rungs
    const barCount = Math.max(4, Math.min(10, Math.floor(item.h * 1.35)));
    for (let i = 0; i < barCount; i++) {
      const f = (i + 0.5) / barCount - 0.5;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.84, 0.09, depth + 0.1), barMat);
      bar.position.y = f * (item.h * 0.86);
      grp.add(bar);
    }
    // Heavy CRT emitter caps + white-green terminal strips
    for (const sy of [-item.h * 0.5 + 0.12, item.h * 0.5 - 0.12]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.26, 0.22, depth + 0.16), capMat);
      cap.position.y = sy;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.3, 0.07, depth + 0.2), hiMat);
      tip.position.y = sy;
      grp.add(cap, tip);
    }
  } else {
    // Horizontal 1974 CRT phosphor sky-bridge: glowing deck + pixel truss ribs + terminal end-caps
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.1, 0.13, depth + 0.12), hiMat);
    topDeck.position.y = item.h * 0.5 - 0.05;
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.94, 0.075, depth + 0.08), capMat);
    botTrim.position.y = -item.h * 0.5 + 0.04;
    grp.add(topDeck, botTrim);
    const ribCount = Math.max(3, Math.floor(item.w / 1.1));
    for (let i = 0; i < ribCount; i++) {
      const rx = ((i + 0.5) / ribCount - 0.5) * (item.w - 0.5);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, item.h * 0.72, depth + 0.08), barMat);
      rib.position.x = rx;
      grp.add(rib);
    }
    for (const sx of [-item.w * 0.5 + 0.08, item.w * 0.5 - 0.08]) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, item.h + 0.12, depth + 0.14), capMat);
      endCap.position.x = sx;
      grp.add(endCap);
    }
  }
}

/**
 * ∞ Cosmic Starlight Prism Monolith (tall) or starlight sky-bridge (low), around the deep sapphire housing.
 * Returns the monolith's diamond collars (precessing in updateSubstrate), in order; none for the sky-bridge.
 */
export function cosmicConstruct({ item, grp, depth }: SubstrateBuild): THREE.Object3D[] {
  const collars: THREE.Object3D[] = [];
  // ∞ Cosmic Starlight Prism Monolith: deep sapphire core + incandescent vertical beam + animated diamond collars
  const veinMat = new THREE.MeshBasicMaterial({
    color: 0xdcffff,
    transparent: true,
    opacity: 0.92
  });
  const collarMat = new THREE.MeshBasicMaterial({
    color: 0x38e8ff,
    transparent: true,
    opacity: 0.88
  });
  const sheathMat = new THREE.MeshBasicMaterial({
    color: 0x22c8ff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  if (item.h >= 2.0) {
    const vein = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(0.22, item.w * 0.24), item.h * 0.94, depth + 0.12),
      veinMat
    );
    const sheath = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(0.56, item.w * 0.52), item.h * 0.9, depth + 0.08),
      sheathMat
    );
    grp.add(vein, sheath);
    const collarCount = Math.max(2, Math.min(4, Math.floor(item.h / 2.0)));
    for (let i = 0; i < collarCount; i++) {
      const f = collarCount === 1 ? 0 : (i / (collarCount - 1) - 0.5) * 0.64;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(item.w * 0.66, 0.065, 6, 4), collarMat);
      collar.rotation.x = Math.PI * 0.42;
      collar.rotation.z = Math.PI / 4 + i * 0.4;
      collar.position.y = f * item.h;
      collars.push(collar);
      grp.add(collar);
    }
    // Faceted starlight apex caps
    for (const sy of [-item.h * 0.5 + 0.12, item.h * 0.5 - 0.12]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.24, 0.2, depth + 0.16), collarMat);
      cap.position.y = sy;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.3, 0.065, depth + 0.2), veinMat);
      rim.position.y = sy;
      grp.add(cap, rim);
    }
  } else {
    // Horizontal ∞ Cosmic starlight sky-bridge: incandescent crest + crystal diamond nodes + cyan under-keel
    const crest = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.1, 0.13, depth + 0.12), veinMat);
    crest.position.y = item.h * 0.5 - 0.05;
    const under = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.9, 0.08, depth + 0.08), collarMat);
    under.position.y = -item.h * 0.5 + 0.04;
    grp.add(crest, under);
    const nodeCount = Math.max(3, Math.floor(item.w / 1.5));
    for (let i = 0; i < nodeCount; i++) {
      const nx = ((i + 0.5) / nodeCount - 0.5) * (item.w - 0.7);
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), collarMat);
      node.scale.set(1.15, 0.65, 1.0);
      node.position.set(nx, 0, depth * 0.5 + 0.04);
      grp.add(node);
    }
    for (const sx of [-item.w * 0.5 + 0.08, item.w * 0.5 - 0.08]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, item.h + 0.12, depth + 0.14), collarMat);
      cap.position.x = sx;
      grp.add(cap);
    }
  }
  return collars;
}
