import * as THREE from 'three';
import { GOLD } from '../../theme';
import type { LevelItem } from '../../../core/types';
import { itemLayout } from '../common';
import type { BuiltItem, ItemBuildContext } from '../types';

/** Ch II double_slit gate: the twin-slit optical apparatus (group origin on the floor). */
export function buildDoubleSlitGate(item: LevelItem, ctx: ItemBuildContext, col: number): BuiltItem {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  // Iconic Double-Slit optical apparatus: elevated twin luminous vertical slits above a solid pedestal when requireAperture is set!
  const baseH = item.requireAperture ? item.y : 0;
  const slitTall = item.requireAperture ? item.h : 6.2;
  const slitCenterY = baseH + slitTall * 0.5;
  const baffleMat = new THREE.MeshStandardMaterial({
    color: 0x0c222c,
    emissive: 0x123846,
    emissiveIntensity: 0.55,
    roughness: 0.4,
    metalness: 0.4
  });
  const slitGlowMat = new THREE.MeshBasicMaterial({ color: col });
  const slitWashMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide
  });
  const railMat = new THREE.MeshBasicMaterial({ color: GOLD });

  if (baseH > 0.1) {
    const pedGeom = new THREE.BoxGeometry(1.22, baseH, 0.84);
    const ped = new THREE.Mesh(
      pedGeom,
      new THREE.MeshStandardMaterial({
        color: 0x0a1720,
        emissive: 0x261a14,
        emissiveIntensity: 0.45,
        roughness: 0.5,
        metalness: 0.4
      })
    );
    ped.position.y = baseH * 0.5;
    const pedWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(pedGeom),
      new THREE.LineBasicMaterial({ color: GOLD })
    );
    pedWire.position.y = baseH * 0.5;
    grp.add(ped, pedWire);
  }

  // Outer baffle columns + central divider creating two distinct vertical slits
  for (const ox of [-0.52, 0.0, 0.52]) {
    const w = ox === 0 ? 0.18 : 0.22;
    const colMesh = new THREE.Mesh(new THREE.BoxGeometry(w, slitTall, 0.68), baffleMat);
    colMesh.position.set(ox, slitCenterY, 0);
    grp.add(colMesh);
  }
  // Two glowing cyan-gold vertical slits between the baffles
  for (const sx of [-0.26, 0.26]) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, slitTall - 0.36, 0.18), slitGlowMat);
    slit.position.set(sx, slitCenterY, 0);
    grp.add(slit);
  }
  // Top & bottom optical aperture frame rails
  for (const ry of [baseH + 0.1, baseH + slitTall - 0.1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.2, 0.86), railMat);
    rail.position.y = ry;
    grp.add(rail);
  }
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(1.2, slitTall), slitWashMat);
  wash.position.y = slitCenterY;
  grp.add(wash);
  grp.position.set(cx, 0, zPos);
  return { mesh: grp };
}

/** Ch II observer_gate: the golden photon detector framing its measurement window (origin on the floor). */
export function buildObserverGate(item: LevelItem, ctx: ItemBuildContext, col: number): BuiltItem {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  // Bespoke Golden Photon Detector: solid lower & upper housings framing the active golden measurement window!
  const winBottom = item.requireAperture ? item.y : 0.45;
  const winTop = item.requireAperture ? item.y + item.h : 5.95;
  const winH = Math.max(1.2, winTop - winBottom);
  const winCenterY = winBottom + winH * 0.5;
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x261d0e,
    emissive: 0x6a4610,
    emissiveIntensity: 0.48,
    metalness: 0.65,
    roughness: 0.28
  });
  const goldMat = new THREE.MeshBasicMaterial({ color: col });

  // Lower solid detector pedestal (0 .. winBottom)
  const lowH = Math.max(0.42, winBottom);
  const lowGeom = new THREE.BoxGeometry(1.22, lowH, 0.9);
  const lowPed = new THREE.Mesh(lowGeom, housingMat);
  lowPed.position.y = lowH * 0.5;
  const lowWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(lowGeom),
    new THREE.LineBasicMaterial({ color: col })
  );
  lowWire.position.y = lowH * 0.5;
  const lowLens = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.22, 16), goldMat);
  lowLens.position.y = winBottom + 0.04;
  grp.add(lowPed, lowWire, lowLens);

  // Upper solid detector housing (winTop .. ceiling)
  const topCeil = item.requireAperture ? 8.6 : 6.4;
  const upH = Math.max(0.42, topCeil - winTop);
  const upGeom = new THREE.BoxGeometry(1.22, upH, 0.9);
  const upHousing = new THREE.Mesh(upGeom, housingMat);
  upHousing.position.y = winTop + upH * 0.5;
  const upWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(upGeom),
    new THREE.LineBasicMaterial({ color: col })
  );
  upWire.position.y = winTop + upH * 0.5;
  const upLens = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.36, 0.22, 16), goldMat);
  upLens.position.y = winTop - 0.04;
  grp.add(upHousing, upWire, upLens);

  // Crisp vertical measurement beam + translucent scan sheet across the open window
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.09, winH, 0.12), goldMat);
  beam.position.y = winCenterY;
  const scanPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, winH),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide
    })
  );
  scanPlane.position.y = winCenterY;
  const reticle = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.06, 8, 24),
    goldMat
  );
  reticle.rotation.y = -Math.PI * 0.42;
  reticle.position.y = winCenterY;
  grp.add(beam, scanPlane, reticle);
  grp.position.set(cx, 0, zPos);
  return { mesh: grp };
}
