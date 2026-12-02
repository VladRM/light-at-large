import * as THREE from 'three';
import { CORRIDOR_LANE_WIDTH } from '../../../core/constants';
import type { LevelItem } from '../../../core/types';
import { itemLayout } from '../common';
import type { BuiltItem, ItemBuildContext } from '../types';

/** Ch III z_unfold exit (requireAperture): the 3-lane corridor arch spanning Z (origin on the floor). */
export function buildCorridorArchGate(item: LevelItem, ctx: ItemBuildContext, col: number): BuiltItem {
  const { cx } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  // Ch III Wide 3-Lane 3D Corridor Exit Arch: spans all 3 lanes across Z above a low jumpable pedestal!
  const spanZ = CORRIDOR_LANE_WIDTH * 3.1;
  const pedH = item.y;
  const archH = item.h;
  const pedGeom = new THREE.BoxGeometry(0.95, pedH, spanZ);
  const ped = new THREE.Mesh(
    pedGeom,
    new THREE.MeshStandardMaterial({
      color: 0x1a1438,
      emissive: 0x552414,
      emissiveIntensity: 0.45,
      flatShading: true
    })
  );
  ped.position.y = pedH * 0.5;
  const pedWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(pedGeom),
    new THREE.LineBasicMaterial({ color: col })
  );
  pedWire.position.y = pedH * 0.5;
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.14, spanZ + 0.12),
    new THREE.MeshBasicMaterial({ color: col })
  );
  collar.position.y = pedH - 0.04;

  // Left, right, and top glowing viewport arch beams spanning all 3 lanes
  const archMat = new THREE.MeshBasicMaterial({ color: col });
  for (const sz of [-spanZ * 0.5, spanZ * 0.5]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, archH, 0.32), archMat);
    post.position.set(0, pedH + archH * 0.5, sz);
    grp.add(post);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, spanZ + 0.32), archMat);
  topBeam.position.set(0, pedH + archH, 0);
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(spanZ, archH),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide
    })
  );
  sheet.rotation.y = Math.PI / 2;
  sheet.position.set(0, pedH + archH * 0.5, 0);
  grp.add(ped, pedWire, collar, topBeam, sheet);
  grp.position.set(cx, 0, 0);
  return { mesh: grp };
}
