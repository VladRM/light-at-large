import * as THREE from 'three';
import type { LevelItem } from '../../core/types';
import { itemLayout } from './common';
import { QUALIA_GOLD } from './eraParams';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

function buildQualia(item: LevelItem & { kind: 'qualia' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const { era } = ctx;
  // Visual Clarity Rule: Always SOLID SPINNING 3D GOLD / WHITE Gem/Medallion rotating on Y-axis!
  const grp = new THREE.Group();
  const gold = QUALIA_GOLD[era];
  const goldMat = new THREE.MeshStandardMaterial({
    color: gold.color,
    emissive: gold.emissive,
    emissiveIntensity: gold.emissiveIntensity,
    metalness: 0.86,
    roughness: 0.18
  });
  const gleamMat = new THREE.MeshBasicMaterial({ color: 0xfff6c2 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  if (era === 1) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 4), goldMat);
    disc.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 6, 4), whiteMat);
    grp.add(disc, rim);
  } else if (era === 2) {
    // Ch II (1987 Microchip): Solid Hexagonal Gold Data-Packet Wafer Medallion with raised diamond core
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 6), goldMat);
    hex.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.055, 6, 6), gleamMat);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), whiteMat);
    core.scale.set(1, 1, 0.48);
    grp.add(hex, rim, core);
  } else if (era === 3) {
    // Ch III (1998 3D Engine): Solid Faceted Golden 3D Vector Prism with crisp pale-gold specular edges!
    const prismGeom = new THREE.OctahedronGeometry(0.46, 0);
    const prism = new THREE.Mesh(
      prismGeom,
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffa800,
        emissiveIntensity: 0.85,
        metalness: 0.88,
        roughness: 0.16,
        flatShading: true
      })
    );
    prism.scale.set(0.86, 1.15, 0.86);
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(prismGeom),
      new THREE.LineBasicMaterial({ color: 0xfff6c2 })
    );
    wire.scale.copy(prism.scale);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 6, 8), gleamMat);
    belt.rotation.x = Math.PI / 2;
    grp.add(prism, wire, belt);
  } else if (era === 4) {
    // Ch IV (2024 Retina): Radiant Faceted Golden Synapse Core encircled by a tilted golden halo
    // (the twin's qualia keep the gold gem silhouette but wear a rose-gold halo)
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), goldMat);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.045, 8, 24),
      item.mirror === 'bottom' ? new THREE.MeshBasicMaterial({ color: 0xffc2b0 }) : gleamMat
    );
    halo.rotation.x = 0.6;
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), whiteMat);
    grp.add(gem, halo, spark);
  } else if (era === 5) {
    // Ch V (2038 Veil): Solid 4-Point Celestial Golden Starlight Crystal
    const vShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
    vShard.scale.set(0.52, 1.38, 0.52);
    const hShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
    hShard.scale.set(1.38, 0.52, 0.52);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), whiteMat);
    grp.add(vShard, hShard, core);
  } else {
    // Ch VI (∞ Mind at Large): Radiant Golden-White Dodecahedron Crown Gem with intersecting prism halos & specular wire!
    const gemGeom = new THREE.DodecahedronGeometry(0.4, 0);
    const gem = new THREE.Mesh(gemGeom, goldMat);
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(gemGeom),
      new THREE.LineBasicMaterial({ color: 0xfff8cc })
    );
    const rimA = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.044, 8, 28), gleamMat);
    rimA.rotation.x = 0.55;
    const rimB = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.036, 8, 4), whiteMat);
    rimB.rotation.x = -0.65;
    rimB.rotation.y = Math.PI / 4;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), whiteMat);
    grp.add(gem, wire, rimA, rimB, core);
  }

  // Twin-space qualia: authored centre height above the twin floor -> world y = -cy
  grp.position.set(cx, item.mirror === 'bottom' ? -cy : cy, zPos);
  return { mesh: grp };
}

function updateQualia(v: ItemVisual, f: ItemFrameContext): void {
  const it = v.item;
  const { time, bobDy } = f;
  v.mesh.rotation.y = time * 3.2;
  v.mesh.position.y = v.baseY + v.ySign * bobDy + Math.sin(time * 3.8 + it.id) * 0.14;
}

export const qualia: ItemVisualModule<'qualia'> = { build: buildQualia, update: updateQualia };
