import * as THREE from 'three';
import { quantumPanel } from '../quantumPanel';
import { glassPrism } from '../afterimageGlass';
import { BUS_B_Z } from '../../../core/constants';
import type { LevelItem } from '../../../core/types';
import { itemLayout } from '../common';
import { DOORWAY_ROT_Y, TWIN_GLYPH_YOU } from '../eraParams';
import type { ItemBuildContext, PedestalGlass } from '../types';
import { buildMirrorExitPortal } from './mirrorExit';
import { DOORWAY_PORTAL_R, DOORWAY_SX } from './portal';
import { APERTURE_RINGS, DOORWAY_RINGS } from './rings';
import type { GateBuild, SpinRing } from './types';

/**
 * Every other gate: the per-skin 3D portal doorway (origin = ring centre; rings in ./rings/<skin>.ts), plus the
 * twin-mode glyph, the emitter pedestal of aperture gates, the Ch II via conduit, and the Ch IV mirror exit portal
 * (mirrorExit.ts).
 */
export function buildDoorwayGate(item: LevelItem, ctx: ItemBuildContext, col: number): GateBuild {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const { era } = ctx;
  const isTwinGate = item.gateKind === 'twin_shift' || item.gateKind === 'mirror_sync';
  const twinGateDelay = item.twinDelay ?? (item.gateKind === 'mirror_sync' ? 1 : 0);
  const grp = new THREE.Group();
  const tall = item.gateKind === 'chapter_aperture' ? 4.8 : 3.2;
  const ringCenterY = item.requireAperture ? item.y + item.h * 0.5 : Math.max(2.2, cy);
  const ringTall = item.requireAperture
    ? Math.min(item.h * 0.96, item.gateKind === 'chapter_aperture' ? 4.2 : 2.85)
    : tall;

  const glowMat = new THREE.MeshBasicMaterial({ color: col });
  const fieldMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide
  });

  if (ctx.features.mirrorAtExit && item.gateKind === 'chapter_aperture') {
    // Ch IV exit: the Retinal Horizon as a MIRROR PORTAL spanning both sides of the glass.
    // Gameplay: the twin is still active at the exit, so the aperture must read from both sides in any skin.
    const mirror = buildMirrorExitPortal(grp, item, ringCenterY, ringTall, era === 0);
    grp.position.set(cx, ringCenterY, zPos);
    return {
      mesh: grp,
      portal: { x: cx, y: ringCenterY, z: zPos, ...mirror.ring },
      doorways: mirror.doorways,
      pedestalGlass: mirror.pedestalGlass,
      spins: [],
      mirror: mirror.parts
    };
  }

  // True 3D portal doorway oriented along the +X travel axis (facing the approaching player, NOT flat toward camera!)
  const doorway = new THREE.Group();
  doorway.rotation.y = DOORWAY_ROT_Y[era];
  const spins: SpinRing[] = [];
  const pedestalGlass: PedestalGlass[] = [];
  const rings = (item.gateKind === 'chapter_aperture' ? APERTURE_RINGS[era] : undefined) ?? DOORWAY_RINGS[era];
  rings({ item, era, col, ringTall, glowMat, fieldMat, doorway, grp, spins });
  grp.add(doorway);

  // Echo Twin mode glyph above the doorway (camera-facing): gold dot = you, rose dot = the twin under the glass.
  // Echo: twin trails behind. Lead: twin is ahead. Sync: twin directly below you.
  // Gameplay cue (the twin mode the gate switches to): shown in every skin, the 1974 one included.
  if (isTwinGate) {
    const glyph = new THREE.Group();
    const dotGeom = new THREE.CircleGeometry(0.15, 18);
    const youDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: TWIN_GLYPH_YOU[era] }));
    const twinDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: col === 0xfff0c8 ? 0xffffff : col }));
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.035),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7 })
    );
    youDot.position.set(0, 0.24, 0);
    const twinOffX = twinGateDelay > 0 ? -0.38 : twinGateDelay < 0 ? 0.38 : 0;
    twinDot.position.set(twinOffX, -0.24, 0);
    glyph.add(glass, youDot, twinDot);
    if (twinGateDelay < 0) {
      // Leading chevron next to the twin dot
      const chev = new THREE.Mesh(new THREE.CircleGeometry(0.11, 3), twinDot.material);
      chev.position.set(twinOffX + 0.27, -0.24, 0);
      glyph.add(chev);
    }
    glyph.position.set(0, ringTall * 0.5 + 0.55, 0.3);
    grp.add(glyph);
  }

  // Solid emitter pedestal: floor-mounted (dir='up') OR ceiling-mounted (dir='down' for inverted gravity!)
  if (item.requireAperture && !(era === 7 && item.gateKind === 'chapter_aperture')) {
    const isCeil = item.dir === 'down';
    const pedH = isCeil ? Math.max(0.25, 8.6 - (item.y + item.h)) : item.y;
    if (era === 0 && pedH > 0.1) {
      const pedestal = glassPrism(1.06, pedH, 0.72, twinGateDelay > 0);
      pedestal.position.y = -ringCenterY + pedH * 0.5;
      pedestalGlass.push({ mat: pedestal.material, twin: false });
      grp.add(pedestal);
    } else if (pedH > 0.1) {
      const pedGeom = new THREE.BoxGeometry(1.06, pedH, 0.72);
      const pedMat =
        era === 1
          ? new THREE.MeshBasicMaterial({ color: 0x06160a })
          : new THREE.MeshStandardMaterial({
              color: 0x0d1b24,
              emissive: 0x1a1426,
              emissiveIntensity: 0.45,
              roughness: 0.45,
              metalness: 0.4
            });
      const ped = new THREE.Mesh(pedGeom, era === 6 ? quantumPanel(1.06, pedH, col) : pedMat);
      ped.position.y = isCeil
        ? (item.y + item.h + pedH * 0.5) - ringCenterY
        : -ringCenterY + pedH * 0.5;
      const pedWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(pedGeom),
        new THREE.LineBasicMaterial({ color: col })
      );
      pedWire.position.y = ped.position.y;
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.14, 0.82),
        new THREE.MeshBasicMaterial({ color: col })
      );
      collar.position.y = isCeil
        ? (item.y + item.h + 0.05) - ringCenterY
        : -ringCenterY + pedH - 0.05;
      grp.add(ped, pedWire, collar);
    }
  }

  // Ch II Silicon Via / Return Via: physical Z-axis copper/violet trace conduit linking Trace A (z=0) & Trace B (z=BUS_B_Z)!
  if (item.gateKind === 'trace_b' || item.gateKind === 'trace_a') {
    const isToB = item.gateKind === 'trace_b';
    const yOff = -ringCenterY + 0.08;
    const zDir = isToB ? -1 : 1;
    const bridgeMat = new THREE.MeshBasicMaterial({ color: col });
    const deckMat = new THREE.MeshBasicMaterial({
      color: isToB ? 0x3b1f73 : 0x164a3a,
      transparent: true,
      opacity: 0.92
    });
    const conduit = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 4.5), deckMat);
    conduit.position.set(0, yOff, zDir * 2.2);
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 4.5), bridgeMat);
    leftRail.position.set(-0.62, yOff + 0.02, zDir * 2.2);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 4.5), bridgeMat);
    rightRail.position.set(0.62, yOff + 0.02, zDir * 2.2);
    const padStart = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.34), bridgeMat);
    padStart.position.set(0, yOff + 0.02, 0);
    const padEnd = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.34), bridgeMat);
    padEnd.position.set(0, yOff + 0.02, zDir * -BUS_B_Z);
    grp.add(conduit, leftRail, rightRail, padStart, padEnd);
  }
  grp.position.set(cx, ringCenterY, zPos);
  const portal = {
    x: cx,
    y: ringCenterY,
    z: zPos,
    r: ringTall * DOORWAY_PORTAL_R,
    rotY: doorway.rotation.y,
    sx: DOORWAY_SX,
    color: col
  };
  return { mesh: grp, portal, doorways: [doorway], pedestalGlass, spins };
}
