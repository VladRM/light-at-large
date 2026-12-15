import * as THREE from 'three';
import { GOLD, TRACE_B_VIOLET } from '../theme';
import type { LevelItem } from '../../core/types';
import { itemLayout } from './common';
import type { BuiltItemWith, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

/** A piece that floats on its own sine about its rest height and swells with the bass. */
interface PulsePart {
  obj: THREE.Object3D;
  baseY: number;
}

interface CapacitorParts {
  pulses: PulsePart[];
}

function buildCapacitor(item: LevelItem & { kind: 'capacitor' }, ctx: ItemBuildContext): BuiltItemWith<CapacitorParts> {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const { era } = ctx;
  const col =
    item.capacitorKind === 'polarity'
      ? 0x44ddff
      : item.capacitorKind === 'high'
        ? 0xff55cc
        : GOLD;
  if (era === 1) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(item.w * 0.48, item.w * 0.56, 0.24, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    m.position.set(cx, item.y + 0.12, zPos);
    return { mesh: m, parts: { pulses: [] } };
  }
  const pulses: PulsePart[] = [];

  const grp = new THREE.Group();
  const glowMat = new THREE.MeshBasicMaterial({ color: col });
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide
  });

  if (era === 2) {
    // Ch II (1987 Microchip Die): Etched Copper Charge Capacitor Pad with parallel plates & pulsing chevron
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x102028,
      emissive: 0x1a3038,
      emissiveIntensity: 0.4,
      roughness: 0.45,
      metalness: 0.45
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.78), bodyMat);
    base.position.y = 0.07;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.56), glowMat);
    core.position.y = 0.17;
    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.68), bodyMat);
    topPlate.position.y = 0.25;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.72), glowMat);
    topRail.position.y = 0.29;
    // Copper/amethyst solder side pins
    const pinMat = new THREE.MeshBasicMaterial({ color: item.busLayer === 'b' ? TRACE_B_VIOLET : GOLD });
    for (const sx of [-0.6, 0.6]) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.82), pinMat);
      pin.position.set(sx, 0.06, 0);
      grp.add(pin);
    }
    // Subtle floating upward charge chevron
    const chev = new THREE.Group();
    pulses.push({ obj: chev, baseY: 0.5 });
    const cL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.08), glowMat);
    cL.position.set(-0.12, 0, 0);
    cL.rotation.z = 0.52;
    const cR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.08), glowMat);
    cR.position.set(0.12, 0, 0);
    cR.rotation.z = -0.52;
    chev.add(cL, cR);
    chev.position.y = 0.5;
    grp.add(base, core, topPlate, topRail, chev);
  } else if (era === 3) {
    // Ch III (1998 3D Engine): Beveled Octagonal Vector Booster Pad with hovering holographic thrust ring
    const padGeom = new THREE.CylinderGeometry(0.56, 0.68, 0.18, 8);
    const pad = new THREE.Mesh(
      padGeom,
      new THREE.MeshStandardMaterial({
        color: 0x1c1842,
        emissive: 0x163864,
        emissiveIntensity: 0.55,
        flatShading: true
      })
    );
    pad.position.y = 0.09;
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(padGeom),
      new THREE.LineBasicMaterial({ color: col })
    );
    wire.position.y = 0.09;
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8), glowMat);
    emitter.position.y = 0.2;
    const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 8), pulseMat);
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.y = 0.44;
    pulses.push({ obj: hoverRing, baseY: 0.44 });
    grp.add(pad, wire, emitter, hoverRing);
  } else if (era === 4) {
    // Ch IV (2024 Retina): Obsidian & Golden Photonic Synapse Dome
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.7, 0.14, 24),
      new THREE.MeshStandardMaterial({
        color: 0x120d22,
        emissive: 0x422410,
        emissiveIntensity: 0.4,
        metalness: 0.85,
        roughness: 0.18
      })
    );
    disc.position.y = 0.07;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.0,
        roughness: 0.15,
        metalness: 0.35
      })
    );
    dome.position.y = 0.12;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 8, 24), glowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.36;
    pulses.push({ obj: halo, baseY: 0.36 });
    grp.add(disc, dome, halo);
  } else if (era === 5) {
    // Ch V (2038 Veil): Cosmic Gravity Slingshot Cradle with twin curved thrust arcs
    const cradle = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.07, 8, 20, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0x14203a,
        emissive: col,
        emissiveIntensity: 0.55,
        metalness: 0.8,
        roughness: 0.2
      })
    );
    cradle.rotation.z = Math.PI;
    cradle.position.y = 0.48;
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.055, 8, 18, Math.PI * 0.85),
      glowMat
    );
    arc.rotation.z = Math.PI + Math.PI * 0.075;
    arc.position.y = 0.44;
    pulses.push({ obj: arc, baseY: 0.44 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pulseMat);
    core.position.y = 0.24;
    grp.add(cradle, arc, core);
  } else {
    // Ch VI (∞ Mind at Large): Sculpted Harmonic Superposition Launch Cradle
    const baseGeom = new THREE.CylinderGeometry(0.62, 0.74, 0.16, 8);
    const plate = new THREE.Mesh(
      baseGeom,
      new THREE.MeshStandardMaterial({
        color: 0x10142a,
        emissive: col,
        emissiveIntensity: 0.48,
        metalness: 0.85,
        roughness: 0.18,
        flatShading: true
      })
    );
    plate.position.y = 0.08;
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(baseGeom),
      new THREE.LineBasicMaterial({ color: col })
    );
    wire.position.y = 0.08;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pulseMat);
    core.position.y = 0.24;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 8, 24), glowMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.24;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 6, 4), pulseMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.44;
    pulses.push({ obj: ring2, baseY: 0.44 });
    // Floating upward plasma lift chevrons
    const lift = new THREE.Group();
    lift.position.y = 0.68;
    pulses.push({ obj: lift, baseY: 0.68 });
    for (const dy of [0, 0.18]) {
      const cL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), glowMat);
      cL.position.set(-0.11, dy, 0);
      cL.rotation.z = 0.52;
      const cR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), glowMat);
      cR.position.set(0.11, dy, 0);
      cR.rotation.z = -0.52;
      lift.add(cL, cR);
    }
    grp.add(plate, wire, core, ring1, ring2, lift);
  }

  grp.position.set(cx, item.y, zPos);
  return { mesh: grp, parts: { pulses } };
}

function updateCapacitor(v: ItemVisual<CapacitorParts>, f: ItemFrameContext): void {
  const { pulses } = v.parts;
  const bob = Math.sin(f.time * 5.2 + v.item.id) * 0.08;
  const swell = 1.0 + f.bass * 0.18;
  for (let i = 0; i < pulses.length; i++) {
    const p = pulses[i];
    p.obj.position.y = p.baseY + bob;
    p.obj.scale.setScalar(swell);
  }
}

export const capacitor: ItemVisualModule<'capacitor', CapacitorParts> = { build: buildCapacitor, update: updateCapacitor };
