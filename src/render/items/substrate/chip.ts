import * as THREE from 'three';
import { CYAN, GOLD } from '../../theme';
import type { SubstrateBuild, SubstrateMat, SubstrateSkin } from './types';

/** Ch II (1987 Microchip Die): etched PCB traces and the bespoke transistor / interference silhouettes. */

function chipBody({ item, ctx, isRetro, isCosmic }: SubstrateBuild): SubstrateMat | null {
  if (isRetro || isCosmic) return null;
  if (item.visualStyle === 'transistor_lock') {
    // Bespoke Closed Transistor Gate (copper barrier with locked vertical ribs)
    return new THREE.MeshStandardMaterial({
      color: 0x3b2416,
      emissive: 0x6b3a16,
      emissiveIntensity: 0.42,
      roughness: 0.42,
      metalness: 0.48,
      transparent: true,
      opacity: 1
    });
  }
  if (item.visualStyle === 'interference_fringe') {
    // Bespoke Double-Slit Interference Fringe baffle (calm dark matte silicon + luminous aperture lip)
    return new THREE.MeshStandardMaterial({
      color: 0x0b1c26,
      emissive: 0x0d2d3c,
      emissiveIntensity: 0.48,
      roughness: 0.65,
      metalness: 0.25,
      transparent: true,
      opacity: 1
    });
  }
  if (item.visualStyle === 'destructive_node') {
    // Bespoke Central Destructive Interference Node (dark phase-cancellation core)
    return new THREE.MeshStandardMaterial({
      color: 0x09111d,
      emissive: 0x1b1c46,
      emissiveIntensity: 0.55,
      roughness: 0.5,
      metalness: 0.3,
      transparent: true,
      opacity: 1
    });
  }
  return new THREE.MeshStandardMaterial({
    map: item.busLayer === 'b' ? ctx.tex.pcbTraceB : ctx.tex.pcbTraceA,
    emissive:
      item.busLayer === 'b'
        ? 0x351a66
        : item.visualStyle === 'z_riser'
          ? 0x1e3838
          : 0x0d3034,
    emissiveIntensity: item.visualStyle === 'z_riser' ? 0.58 : 0.45,
    roughness: 0.5,
    metalness: 0.2,
    transparent: true,
    opacity: 1
  });
}

/** Closed transistor gate: three locked copper ribs and heavy end caps. */
function transistorLock({ item, grp, depth }: SubstrateBuild): void {
  const ribMat = new THREE.MeshBasicMaterial({
    color: 0xffb84d,
    transparent: true,
    opacity: 0.72
  });
  for (const ox of [-item.w * 0.28, 0, item.w * 0.28]) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, item.h - 0.3, depth + 0.08),
      ribMat
    );
    rib.position.x = ox;
    grp.add(rib);
  }
  const lockCapGeom = new THREE.BoxGeometry(item.w + 0.12, 0.22, depth + 0.12);
  const topCap = new THREE.Mesh(lockCapGeom, ribMat);
  topCap.position.y = item.h * 0.5 - 0.11;
  const botCap = new THREE.Mesh(lockCapGeom, ribMat);
  botCap.position.y = -item.h * 0.5 + 0.11;
  grp.add(topCap, botCap);
}

/** Interference fringe baffle (Ch II, and Ch VI's 1987 wave channel): luminous lip facing the open channel. */
export function interferenceFringe({ item, grp, depth }: SubstrateBuild): void {
  // Luminous constructive fringe lip facing the open wave channel
  const isLower = item.y < 0.5;
  const lipY = isLower ? item.h * 0.5 - 0.08 : -item.h * 0.5 + 0.08;
  const lip = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.08, 0.16, depth + 0.08),
    new THREE.MeshBasicMaterial({ color: CYAN })
  );
  lip.position.y = lipY;
  const softBand = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.04, 0.42, depth + 0.04),
    new THREE.MeshBasicMaterial({
      color: GOLD,
      transparent: true,
      opacity: 0.22
    })
  );
  softBand.position.y = isLower ? lipY - 0.24 : lipY + 0.24;
  grp.add(lip, softBand);

  // Whisper-soft constructive interference light band inside the 4.0u opening
  if (isLower && item.openingHeight && item.openingHeight > 1.0) {
    const openH = item.openingHeight;
    const openCenterY = item.h * 0.5 + openH * 0.5;
    const openWash = new THREE.Mesh(
      new THREE.PlaneGeometry(item.w * 0.96, openH),
      new THREE.MeshBasicMaterial({
        color: CYAN,
        transparent: true,
        opacity: 0.095,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    openWash.position.set(0, openCenterY, -0.05);
    grp.add(openWash);

    // Delicate horizontal bright constructive intensity ticks peaking at channel center
    const tickOffsets = [-openH * 0.26, 0, openH * 0.26];
    for (let ti = 0; ti < tickOffsets.length; ti++) {
      const isCenter = ti === 1;
      const tick = new THREE.Mesh(
        new THREE.PlaneGeometry(item.w * (isCenter ? 0.88 : 0.62), isCenter ? 0.07 : 0.045),
        new THREE.MeshBasicMaterial({
          color: isCenter ? GOLD : CYAN,
          transparent: true,
          opacity: isCenter ? 0.34 : 0.22,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      tick.position.set(0, openCenterY + tickOffsets[ti], 0.02);
      grp.add(tick);
    }
  }
}

/** Calm phase-cancellation nodal band across the center of the destructive node. */
function destructiveNode({ item, grp, depth }: SubstrateBuild): void {
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.08, 0.1, depth + 0.08),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.85 })
  );
  grp.add(band);
}

/** Outline of the interference fringe baffle, shared with Ch VI. */
export const FRINGE_WIRE = 0x38b8d8;

export const CHIP_SUBSTRATE: SubstrateSkin = {
  body: chipBody,
  details(b) {
    const style = b.item.visualStyle;
    if (style === 'transistor_lock') transistorLock(b);
    else if (style === 'interference_fringe') interferenceFringe(b);
    else if (style === 'destructive_node') destructiveNode(b);
  },
  wireColor({ item }) {
    if (item.visualStyle === 'interference_fringe') return FRINGE_WIRE;
    if (item.visualStyle === 'destructive_node') return CYAN;
    return undefined;
  },
  wireTransparent: ({ item }) => item.busLayer === 'a' && item.visualStyle === 'transistor_lock'
};
