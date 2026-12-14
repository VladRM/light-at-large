import * as THREE from 'three';
import { quantumPanel } from '../quantumPanel';
import { glassPrism } from '../afterimageGlass';
import { portalCurrent } from './afterimagePortal';
import { OVERCLOCK_COLORS } from './portal';
import { BUS_B_Z } from '../../../core/constants';
import type { LevelItem } from '../../../core/types';
import { itemLayout } from '../common';
import type { BuiltItem, ItemBuildContext } from '../types';
import { buildMirrorExitPortal } from './mirrorExit';

/**
 * Every other gate: the per-skin 3D portal doorway (origin = ring centre), plus the twin-mode glyph, the emitter
 * pedestal of aperture gates, the Ch II via conduit, and the Ch IV mirror exit portal (mirrorExit.ts).
 */
export function buildDoorwayGate(item: LevelItem, ctx: ItemBuildContext, col: number): BuiltItem {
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
    buildMirrorExitPortal(grp, item, ringCenterY, ringTall, era === 0);
    grp.position.set(cx, ringCenterY, zPos);
    return { mesh: grp };
  }

  // True 3D portal doorway oriented along the +X travel axis (facing the approaching player, NOT flat toward camera!)
  const doorway = new THREE.Group();
  doorway.rotation.y = era === 0 || era === 2 || era === 6 || era === 7 ? -Math.PI * 0.36 : -Math.PI * 0.42;
  doorway.userData.isDoorway = true;

  if (era === 7 && item.gateKind === 'chapter_aperture') {
    // When the page is blank, a last illuminated initial hangs in the white.
    const ink = new THREE.MeshBasicMaterial({ color: 0x383057 });
    const radius = ringTall * 0.47;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(radius, 80), fieldMat);
    fieldMat.color.copy(ink.color);
    fieldMat.opacity = 0.38;
    lens.scale.x = 0.78;
    doorway.add(lens);
    for (let i = 0; i < 5; i++) {
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.08 * i, i ? 0.02 : 0.06, 8, 96), i % 2 ? glowMat : ink);
      orbit.scale.x = 0.78;
      orbit.rotation.y = Math.sin(i * 1.57) * 0.35;
      orbit.rotation.z = i * 0.22;
      doorway.add(orbit);
    }
    const dial = new THREE.Group();
    dial.userData.isSpinRing = true;
    dial.userData.spinSpeed = 0.21;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const nib = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), i % 3 ? glowMat : ink);
      nib.position.set(-Math.sin(a) * radius * 1.28, Math.cos(a) * radius * 1.28, 0);
      nib.scale.y = i % 3 ? 1.8 : 3.2;
      nib.rotation.z = a;
      dial.add(nib);
    }
    doorway.add(dial);
  } else if (era === 1) {
    // Ch I (1974 CRT): Stark monochrome phosphor oscilloscope doorway ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.44, 0.12, 10, 28), glowMat);
    ring.scale.set(0.76, 1.0, 1.0);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.42, 24), fieldMat);
    glow.scale.set(0.76, 1.0, 1.0);
    doorway.add(ring, glow);
  } else if (era === 2) {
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
  } else if (era === 3) {
    // Ch III (1998 3D Engine): Crisp 3D Octagonal Beveled Vector Portal opening toward the approaching player!
    const outerOct = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * 0.47, 0.15, 6, 8),
      new THREE.MeshStandardMaterial({
        color: 0x1b1844,
        emissive: 0x123258,
        emissiveIntensity: 0.55,
        flatShading: true
      })
    );
    outerOct.scale.set(0.78, 1.0, 1.0);
    const innerOct = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * 0.41, 0.075, 6, 8),
      glowMat
    );
    innerOct.scale.set(0.76, 1.0, 1.0);
    for (const sx of [-ringTall * 0.4, ringTall * 0.4]) {
      const pylon = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, ringTall * 0.52, 0.42),
        new THREE.MeshStandardMaterial({
          color: 0x181438,
          emissive: col,
          emissiveIntensity: 0.28,
          flatShading: true
        })
      );
      pylon.position.x = sx;
      doorway.add(pylon);
    }
    const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.41, 8), fieldMat);
    field.scale.set(0.76, 1.0, 1.0);
    doorway.add(outerOct, innerOct, field);
  } else if (era === 4) {
    // Ch IV (2024 Retina): Sleek 3D Obsidian & Gold Optical Lens Iris Arch
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * 0.46, 0.15, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0x100c1e,
        emissive: 0x3a2010,
        emissiveIntensity: 0.45,
        metalness: 0.88,
        roughness: 0.16
      })
    );
    bezel.scale.set(0.78, 1.0, 1.0);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.4, 0.07, 10, 32), glowMat);
    innerRing.scale.set(0.78, 1.0, 1.0);
    const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.4, 28), fieldMat);
    field.scale.set(0.78, 1.0, 1.0);
    doorway.add(bezel, innerRing, field);
  } else if (era === 0) {
    // Sixteen ticks around the aperture, one for each beat kept by the water.
    const dial = new THREE.Group();
    dial.userData.isSpinRing = true;
    dial.userData.spinSpeed = Math.PI / 4;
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
  } else if (era === 5) {
    // Ch V (2038 Veil): Concentric 3D Cosmic Membrane Aperture
    const outer = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.48, 0.085, 10, 32), glowMat);
    outer.scale.set(0.78, 1.0, 1.0);
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * 0.37, 0.05, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
    );
    inner.scale.set(0.78, 1.0, 1.0);
    inner.userData.isSpinRing = true;
    const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.44, 28), fieldMat);
    field.scale.set(0.78, 1.0, 1.0);
    doorway.add(outer, inner, field);
  } else {
    // Ch VI (∞ Mind at Large): Sculpted Superposition Architectural Portals
    const isOrigin = item.gateKind === 'chapter_aperture';
    const isQGrav = item.gateKind === 'quantum_gravity_on' || item.gateKind === 'quantum_gravity_off';
    const isOverclock = item.gateKind === 'overclock';
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x0d1224,
      emissive: isOverclock ? (era === 7 ? 0x4a3a14 : era === 6 ? 0x14403a : 0x4a2408) : 0x162c48,
      emissiveIntensity: 0.55,
      metalness: 0.84,
      roughness: 0.18
    });
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * (isOrigin ? 0.54 : 0.49), isOrigin ? 0.16 : 0.13, 10, 32),
      bezelMat
    );
    bezel.scale.set(0.78, 1.0, 1.0);
    doorway.add(bezel);
    const outerWire = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * (isOrigin ? 0.58 : 0.54), 0.018, 6, 64),
      new THREE.MeshBasicMaterial({ color: col })
    );
    outerWire.scale.x = 0.78;
    doorway.add(outerWire);

    if (isQGrav) {
      // Quantum Gravity Superposition Gate: Upper ∞ Cosmic Cyan arc + Lower 1974 Green arc + spinning prism!
      const topArc = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * 0.43, 0.085, 10, 24, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0x5ef2ff })
      );
      topArc.scale.set(0.78, 1.0, 1.0);
      const botArc = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * 0.43, 0.085, 10, 24, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0x44ff77 })
      );
      botArc.rotation.z = Math.PI;
      botArc.scale.set(0.78, 1.0, 1.0);
      const equator = new THREE.Mesh(
        new THREE.BoxGeometry(ringTall * 0.72, 0.055, 0.14),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      const spinSq = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * 0.34, 0.048, 6, 4),
        new THREE.MeshBasicMaterial({ color: 0xb8faff, transparent: true, opacity: 0.9 })
      );
      spinSq.scale.set(0.78, 1.0, 1.0);
      spinSq.userData.isSpinRing = true;
      spinSq.userData.spinSpeed = item.gateKind === 'quantum_gravity_on' ? 1.8 : -1.5;
      const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.41, 28), fieldMat);
      field.scale.set(0.78, 1.0, 1.0);
      doorway.add(topArc, botArc, equator, spinSq, field);

      // Camera-facing opposing gravity chevrons above doorway (↑ Cyan Cosmic Ceiling, ↓ Green 1974 Floor)
      const qGlyph = new THREE.Group();
      const upChev = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.32, 3),
        new THREE.MeshBasicMaterial({ color: 0x5ef2ff })
      );
      upChev.position.set(0, 0.22, 0);
      const dnChev = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.32, 3),
        new THREE.MeshBasicMaterial({ color: 0x44ff77 })
      );
      dnChev.rotation.z = Math.PI;
      dnChev.position.set(0, -0.22, 0);
      if (item.gateKind === 'quantum_gravity_off') {
        upChev.rotation.z = Math.PI;
        upChev.material.color.setHex(0xffcb76);
        dnChev.material.color.setHex(0xffcb76);
      }
      qGlyph.add(upChev, dnChev);
      qGlyph.position.set(0, ringTall * 0.5 + 0.55, 0.3);
      grp.add(qGlyph);
    } else if (isOverclock) {
      // Overclock / Accelerando / Unbound speed gate: blazing outer ring (amber; gold in era 7, mint in era 6) + spinning 6-spoke velocity halo!
      const outer = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.43, 0.09, 10, 32), glowMat);
      outer.scale.set(0.78, 1.0, 1.0);
      const turbine = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * 0.34, 0.055, 6, 6),
        new THREE.MeshBasicMaterial({ color: era === 7 ? 0xfff1d2 : era === 6 ? 0xe6fff8 : 0xfff0a8 })
      );
      turbine.scale.set(0.78, 1.0, 1.0);
      turbine.userData.isSpinRing = true;
      turbine.userData.spinSpeed = 3.2;
      const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.41, 28), fieldMat);
      field.scale.set(0.78, 1.0, 1.0);
      doorway.add(outer, turbine, field);
      // Forward speed-chevrons above the Overclock portal
      const chevGrp = new THREE.Group();
      const cMat = new THREE.MeshBasicMaterial({ color: OVERCLOCK_COLORS[era] ?? 0xffc850 });
      for (const ox of [-0.24, 0.0, 0.24]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 3), cMat);
        cone.rotation.z = -Math.PI / 2;
        cone.position.x = ox;
        chevGrp.add(cone);
      }
      chevGrp.position.set(0, ringTall * 0.5 + 0.48, 0.3);
      grp.add(chevGrp);
    } else {
      // Standard & Origin Superposition Gate: 1974 Green Square + ∞ Cosmic Circle + Spinning Hex Halo
      const sq = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * (isOrigin ? 0.52 : 0.47), isOrigin ? 0.11 : 0.08, 6, 4),
        new THREE.MeshBasicMaterial({ color: 0x44ff77 })
      );
      sq.rotation.z = Math.PI / 4;
      sq.scale.set(0.78, 1.0, 1.0);
      const circ = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * (isOrigin ? 0.43 : 0.39), isOrigin ? 0.09 : 0.072, 10, 32),
        glowMat
      );
      circ.scale.set(0.78, 1.0, 1.0);
      const innerHex = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * (isOrigin ? 0.31 : 0.29), 0.05, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0x80f8ff, transparent: true, opacity: 0.88 })
      );
      innerHex.scale.set(0.78, 1.0, 1.0);
      innerHex.userData.isSpinRing = true;
      innerHex.userData.spinSpeed = isOrigin ? 1.6 : 1.25;
      const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * (isOrigin ? 0.43 : 0.39), 28), fieldMat);
      field.scale.set(0.78, 1.0, 1.0);
      doorway.add(sq, circ, innerHex, field);
      if (isOrigin) {
        const coreDot = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.32, 0.32),
          new THREE.MeshBasicMaterial({ color: 0x44ff77 })
        );
        doorway.add(coreDot);
      }
    }
  }
  grp.add(doorway);

  // Echo Twin mode glyph above the doorway (camera-facing): gold dot = you, rose dot = the twin under the glass.
  // Echo: twin trails behind. Lead: twin is ahead. Sync: twin directly below you.
  // Gameplay cue (the twin mode the gate switches to): shown in every skin, the 1974 one included.
  if (isTwinGate) {
    const glyph = new THREE.Group();
    const dotGeom = new THREE.CircleGeometry(0.15, 18);
    const youDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: era === 0 ? 0x8fffea : 0xffd27a }));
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
    glyph.userData.isTwinGlyph = true;
    grp.add(glyph);
  }

  // Solid emitter pedestal: floor-mounted (dir='up') OR ceiling-mounted (dir='down' for inverted gravity!)
  if (item.requireAperture && !(era === 7 && item.gateKind === 'chapter_aperture')) {
    const isCeil = item.dir === 'down';
    const pedH = isCeil ? Math.max(0.25, 8.6 - (item.y + item.h)) : item.y;
    if (era === 0 && pedH > 0.1) {
      const pedestal = glassPrism(1.06, pedH, 0.72, twinGateDelay > 0);
      pedestal.position.y = -ringCenterY + pedH * 0.5;
      pedestal.userData.pedestalGlass = { twin: false };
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
  return { mesh: grp };
}
