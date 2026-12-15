import * as THREE from 'three';
import type { LevelItem } from '../../core/types';
import { itemLayout } from './common';
import type { BuiltItemWith, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

interface RelayParts {
  /** Ch VI reality-coded relays: the active target and its hollow dormant outline (shown while phased out). */
  active?: THREE.Group;
  dormant?: THREE.Group;
  /** Tumbling inner gimbals and spinning, throbbing cores of the active target. */
  gimbals: THREE.Object3D[];
  cores: THREE.Object3D[];
}

function buildRelay(item: LevelItem & { kind: 'relay' }, ctx: ItemBuildContext): BuiltItemWith<RelayParts> {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const { era } = ctx;
  // Visual Clarity Rule: Always HOLLOW pulsing Electric-Cyan / Magenta / Emerald target — unmistakable from solid Gold Qualia!
  const grp = new THREE.Group();
  const isRetro = item.realityMask === 'retro';
  const isCosmic = item.realityMask === 'cosmic';
  const col =
    era === 1
      ? 0xffffff
      : isRetro
        ? 0x44ff77
        : isCosmic
          ? 0x5ef2ff
          : item.relayKind === 'dash'
            ? 0xff44cc
            : item.relayKind === 'polarity'
              ? 0x44ffaa
              : 0x38f2ff;
  const ringMat = new THREE.MeshBasicMaterial({ color: col });
  const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
  const parts: RelayParts = { gimbals: [], cores: [] };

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
    parts.gimbals.push(gimbal);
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
    parts.gimbals.push(orbit);
    grp.add(outer, orbit);
  } else {
    // Ch VI (∞ Mind at Large): Reality-Coded Quantum Relays with unmistakable Active vs. Dormant Ghost states!
    // 1974 Retro = angular Phosphor Square target; ∞ Cosmic = circular Starlight Halo.
    // Active = blazing white-hot core + spinning gimbal + outer brackets/nodes + additive aura.
    // Dormant (phased out) = shrunk, slow-drifting HOLLOW DASHED OUTLINE with zero core (never reads as actionable!).
    const activeGrp = new THREE.Group();
    const dormantGrp = new THREE.Group();
    const auraMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    if (isRetro) {
      // 1974 PHOSPHOR SQUARE RELAY (Active)
      const sqOuter = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.062, 6, 4), ringMat);
      sqOuter.rotation.z = Math.PI / 4;
      const sqGimbal = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.042, 6, 4), innerMat);
      parts.gimbals.push(sqGimbal);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), coreMat);
      core.rotation.z = Math.PI / 4;
      parts.cores.push(core);
      const aura = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.72, 4), auraMat);
      aura.rotation.z = Math.PI / 4;
      activeGrp.add(sqOuter, sqGimbal, core, aura);
      // 4 crisp corner pixel brackets
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2 + Math.PI / 4;
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.09), ringMat);
        br.position.set(Math.cos(ang) * 0.66, Math.sin(ang) * 0.66, 0);
        br.rotation.z = ang + Math.PI / 2;
        activeGrp.add(br);
      }

      // 1974 PHOSPHOR SQUARE RELAY (Dormant: hollow broken dashed square perimeter, no core!)
      const dashMat = new THREE.MeshBasicMaterial({
        color: 0x30e86a,
        transparent: true,
        opacity: 0.78
      });
      const half = 0.44;
      for (let s = 0; s < 4; s++) {
        for (const offset of [-0.21, 0.21]) {
          const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.05), dashMat);
          if (s === 0) dash.position.set(offset, half, 0);
          else if (s === 1) dash.position.set(offset, -half, 0);
          else if (s === 2) {
            dash.position.set(half, offset, 0);
            dash.rotation.z = Math.PI / 2;
          } else {
            dash.position.set(-half, offset, 0);
            dash.rotation.z = Math.PI / 2;
          }
          dormantGrp.add(dash);
        }
      }
    } else if (isCosmic) {
      // ∞ COSMIC STARLIGHT HALO RELAY (Active)
      const circle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 10, 32), ringMat);
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 8, 24), innerMat);
      orbit.rotation.x = 0.85;
      parts.gimbals.push(orbit);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), coreMat);
      parts.cores.push(core);
      const aura = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.76, 28), auraMat);
      activeGrp.add(circle, orbit, core, aura);
      // 4 orbiting starlight diamond nodes
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2;
        const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), innerMat);
        node.position.set(Math.cos(ang) * 0.65, Math.sin(ang) * 0.65, 0);
        activeGrp.add(node);
      }

      // ∞ COSMIC STARLIGHT HALO RELAY (Dormant: hollow 10-dash pure-cyan ring — reads as spectral cyan even on 1974 CRT!)
      const dashMat = new THREE.MeshBasicMaterial({
        color: 0x66eeff,
        transparent: true,
        opacity: 0.82
      });
      const segs = 10;
      const arcSpan = (Math.PI * 2) / segs;
      for (let i = 0; i < segs; i++) {
        const dash = new THREE.Mesh(
          new THREE.TorusGeometry(0.56, 0.047, 6, 5, arcSpan * 0.58),
          dashMat
        );
        dash.rotation.z = i * arcSpan;
        dormantGrp.add(dash);
      }
    } else {
      // Dual-reality superposition relay (always active)
      const circle = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 10, 28), ringMat);
      const sq = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 6, 4), innerMat);
      sq.rotation.z = Math.PI / 4;
      parts.gimbals.push(sq);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), coreMat);
      parts.cores.push(core);
      activeGrp.add(circle, sq, core);
    }

    dormantGrp.visible = false;
    grp.add(activeGrp, dormantGrp);
    parts.active = activeGrp;
    parts.dormant = dormantGrp;
  }

  grp.position.set(cx, cy, zPos);
  return { mesh: grp, parts };
}

function updateRelay(v: ItemVisual<RelayParts>, f: ItemFrameContext): void {
  const it = v.item;
  const { time } = f;
  const parts = v.parts;
  const hasMask = it.realityMask === 'retro' || it.realityMask === 'cosmic';
  const isSolid = !hasMask || it.realityMask === f.hero.quantumPhase;

  if (parts.active && parts.dormant) {
    parts.active.visible = isSolid;
    parts.dormant.visible = !isSolid;
  }

  if (it.triggered) {
    v.mesh.scale.setScalar(0.01);
    return;
  }

  if (isSolid) {
    v.mesh.rotation.z = time * 2.6;
    v.mesh.scale.setScalar(1.0 + f.bass * 0.22);
    for (let i = 0; i < parts.gimbals.length; i++) {
      const g = parts.gimbals[i];
      g.rotation.x = time * 3.4 + it.id;
      g.rotation.y = time * 2.4;
    }
    for (let i = 0; i < parts.cores.length; i++) {
      const c = parts.cores[i];
      c.rotation.y = time * 4.2;
      c.scale.setScalar(0.92 + Math.sin(time * 9.0 + it.id) * 0.16);
    }
  } else {
    // Phased-out dormant relay: shrunk hollow dashed outline drifting slowly (zero bass pulse!)
    v.mesh.rotation.z = f.reducedMotion ? 0 : time * 0.42;
    v.mesh.scale.setScalar(0.98);
  }
}

export const relay: ItemVisualModule<'relay', RelayParts> = { build: buildRelay, update: updateRelay };
