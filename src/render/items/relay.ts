import * as THREE from 'three';
import type { LevelItem } from '../../core/types';
import { itemLayout } from './common';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

function buildRelay(item: LevelItem & { kind: 'relay' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const { era } = ctx;
  // Visual Clarity Rule: Always HOLLOW pulsing Electric-Cyan / Magenta / Emerald target — unmistakable from solid Gold Qualia!
  const grp = new THREE.Group();
  const col =
    era === 1
      ? 0xffffff
      : item.relayKind === 'dash'
        ? 0xff44cc
        : item.relayKind === 'polarity'
          ? 0x44ffaa
          : 0x38f2ff;
  const ringMat = new THREE.MeshBasicMaterial({ color: col });
  const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });

  if (era === 1) {
    grp.add(
      new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 8, 24), ringMat),
      new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20), innerMat)
    );
  } else if (era === 2) {
    // Ch II (1987 Microchip): Octagonal Etched IC Logic Relay with 4 radial copper-cyan pins
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.07, 6, 8), ringMat);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 6, 8), innerMat);
    grp.add(outer, inner);
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2;
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.1), ringMat);
      pin.position.set(Math.cos(ang) * 0.62, Math.sin(ang) * 0.62, 0);
      pin.rotation.z = ang;
      grp.add(pin);
    }
  } else if (era === 3) {
    // Ch III (1998 3D Engine): Dual Counter-Rotating 3D Axis Vector Gimbal
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.065, 6, 8), ringMat);
    const gimbal = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 8), innerMat);
    gimbal.userData.isGimbal = true;
    grp.add(outer, gimbal);
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2 + Math.PI / 4;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), innerMat);
      tick.position.set(Math.cos(ang) * 0.56, Math.sin(ang) * 0.56, 0);
      tick.rotation.z = ang;
      grp.add(tick);
    }
  } else if (era === 4) {
    // Ch IV (2024 Retina): Smooth Luminous Photonic Synapse Iris with 6 delicate filament spokes
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.06, 10, 28), ringMat);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.038, 8, 24), innerMat);
    grp.add(outer, inner);
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.04), innerMat);
      spoke.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0);
      spoke.rotation.z = ang;
      grp.add(spoke);
    }
  } else if (era === 5) {
    // Ch V (2038 Veil): Starlight Orbital Slingshot Halo with inclined counter-orbit ring
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 10, 28), ringMat);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.038, 8, 24), innerMat);
    orbit.rotation.x = 0.85;
    orbit.userData.isGimbal = true;
    grp.add(outer, orbit);
  } else {
    // Ch VI (∞ Mind at Large): Superposition Square (1974) + Circle (∞) Hollow Harmonic Ring
    const circle = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 10, 28), ringMat);
    const sq = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 6, 4), innerMat);
    sq.rotation.z = Math.PI / 4;
    sq.userData.isGimbal = true;
    grp.add(circle, sq);
  }

  grp.position.set(cx, cy, zPos);
  return { mesh: grp };
}

function updateRelay(v: ItemVisual, f: ItemFrameContext): void {
  const it = v.item;
  const { time } = f;
  v.mesh.rotation.z = time * 2.6;
  v.mesh.scale.setScalar(it.triggered ? 0.01 : 1.0 + f.bass * 0.2);
  for (const child of v.mesh.children) {
    if (child.userData.isGimbal) {
      child.rotation.x = time * 3.4 + it.id;
      child.rotation.y = time * 2.4;
    }
  }
}

export const relay: ItemVisualModule<'relay'> = { build: buildRelay, update: updateRelay };
