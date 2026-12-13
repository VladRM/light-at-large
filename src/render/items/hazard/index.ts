import * as THREE from 'three';
import { GOLD, TRACE_B_VIOLET } from '../../theme';
import type { LevelItem } from '../../../core/types';
import { itemLayout } from '../common';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from '../types';
import { buildCausticKnot } from './causticKnot';
import { wrapAngle, type SplinterUniforms } from './splinterMerge';
import { makeFault } from './fault';
import { hazardReach } from '../../../core/hitboxes';
import { getCh3TrapAssets } from './renderTear';

function buildHazard(item: LevelItem & { kind: 'hazard' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const { era } = ctx;
  const isRetro = item.realityMask === 'retro';
  const isCosmic = item.realityMask === 'cosmic';
  // TWIN SPACE (mirror 'bottom'): y = height above the twin floor; world span [-(y+h), -y], flipped.
  // A default 'up' spike points away from the twin floor, i.e. DOWN in world space.
  const twinSpace = item.mirror === 'bottom';
  const place = (o: THREE.Object3D): void => {
    if (twinSpace) {
      o.rotation.z = item.dir === 'down' ? 0 : Math.PI;
      o.position.set(cx, -cy, zPos);
    } else {
      if (item.dir === 'down') o.rotation.z = Math.PI;
      o.position.set(cx, cy, zPos);
    }
  };

  // Ch IV mirrored Wave Form splinter: a render-only hazard style, so it depends on the item, not the skin
  // (updateHazard animates it by visualStyle too).
  if (item.visualStyle === 'caustic_knot' && !isRetro && !isCosmic) {
    const knot = new THREE.Group();
    buildCausticKnot(knot, item, twinSpace, ctx.causticKnotKeys);
    place(knot);
    return { mesh: knot };
  }

  if ((era !== 2 && era !== 3) || isRetro || isCosmic) {
    const fault = makeFault(item, era);
    place(fault.mesh);
    return fault;
  }

  const grp = new THREE.Group();
  if (era === 2) {
    // Ch II (1987 Microchip Die): Twin-Prong IC Short-Circuit Spark Gap (|⚡| silhouette, zero triangle cone!)
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x16222c,
      emissive: 0x26121c,
      emissiveIntensity: 0.5,
      roughness: 0.4,
      metalness: 0.45
    });
    const pinMat = new THREE.MeshBasicMaterial({ color: item.busLayer === 'b' ? TRACE_B_VIOLET : GOLD });
    const prongMat = new THREE.MeshStandardMaterial({
      color: 0x7b96a8,
      emissive: 0x2c4252,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.25
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff334e });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe078 });

    // Ceramic IC socket base + solder pads + crimson overheat LED
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.72), baseMat);
    base.position.y = -0.39;
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.76), glowMat);
    led.position.y = -0.38;
    grp.add(base, led);
    for (const sx of [-0.37, 0.37]) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.78), pinMat);
      pin.position.set(sx, -0.44, 0);
      grp.add(pin);
    }

    // Twin tall metallic vertical electrode prongs (distinct |  | rectangular spark-gap silhouette!)
    for (const px of [-0.3, 0.3]) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.24), prongMat);
      prong.position.set(px, 0.04, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.28), glowMat);
      cap.position.set(px, 0.4, 0);
      grp.add(prong, cap);
    }

    // Twin horizontal crackling short-circuit plasma bolts arcing across the electrode gap!
    const arcGrp = new THREE.Group();
    arcGrp.userData.isArc = true;

    const upperBoltA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.14), glowMat);
    upperBoltA.position.set(-0.13, 0.36, 0);
    upperBoltA.rotation.z = 0.28;
    const upperBoltB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.14), glowMat);
    upperBoltB.position.set(0.13, 0.32, 0);
    upperBoltB.rotation.z = -0.32;
    const upperCore = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.18), coreMat);
    upperCore.position.set(0, 0.35, 0);
    upperCore.rotation.z = -0.08;

    const lowerBolt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.14), glowMat);
    lowerBolt.position.set(0, 0.08, 0);
    lowerBolt.rotation.z = 0.14;
    const lowerCore = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.18), coreMat);
    lowerCore.position.set(0, 0.08, 0);
    lowerCore.rotation.z = 0.14;

    arcGrp.add(upperBoltA, upperBoltB, upperCore, lowerBolt, lowerCore);
    grp.add(arcGrp);
  } else {
    // Ch III (1998 3D Engine): Z-FIGHTING RENDER TEAR — a low cluster of jagged coplanar polygon fragments whose
    // faces flicker in crimson / slate-indigo stripes (two surfaces fighting for one depth), a jittering tip
    // vertex and a crisp crimson outline that disagrees with the fill. Footprint == physics spike hitbox:
    // local x in [-0.25, 0.25], from the floor (-0.5) up to +0.22 (= item.y + h*0.72); rotation PI flips it for dir 'down'.
    const trap = getCh3TrapAssets();
    const seed = Math.sin(item.id * 12.9898) * 43758.5453;
    const r = seed - Math.floor(seed);
    for (let i = 0; i < 3; i++) {
      const frag = new THREE.Mesh(trap.geoms[i], trap.mat);
      frag.rotation.y = (i * Math.PI) / 3 + r * 0.5;
      const outline = new THREE.LineSegments(trap.edges[i], trap.wireMat);
      outline.rotation.y = frag.rotation.y;
      grp.add(frag, outline);
    }
    // Flat corrupt-decal under the tear (paper-thin so it never reads as a step)
    const decal = new THREE.Mesh(trap.decalGeom, trap.decalMat);
    decal.position.y = -0.49;
    grp.add(decal);
  }

  place(grp);
  return { mesh: grp };
}

function updateHazard(v: ItemVisual, f: ItemFrameContext): void {
  const it = v.item;
  const { visualEra } = f;
  const time = f.reducedMotion ? 0 : f.musicTime;
  if (v.field) {
    v.field.uniforms.t.value = time;
    const mask = it.realityMask;
    v.field.uniforms.live.value = !mask || mask === 'any' || mask === f.hero.quantumPhase ? 1 : 0.2;
  }
  // Extend from the local base. Collision, rendering and the debug view
  // all read the same reach, including while the camera is inverted.
  const k = hazardReach(it, f.hero.x, f.musicTime);
  v.mesh.scale.y = k;
  v.mesh.position.y = v.baseY + v.ySign * (f.bobDy + (it.dir === 'down' ? -1 : 1) * (k - 1) / 2);
  const splinterU = v.mesh.userData.splinterUniforms as SplinterUniforms | undefined;
  if (f.reducedMotion) {
    // Reduced motion: caustic splinters stay dead still.
    if (splinterU) splinterU.uSplinterCrackle.value = 0;
    return;
  }
  if (it.visualStyle === 'caustic_knot') {
    // Caustic splinters crackle for the first ~0.14 beat after each beat (a sharp, stepped jolt, then stillness).
    const splinterPhase = f.beatPhase;
    const splinterCrackle = splinterPhase < 0.14 ? 1 - splinterPhase / 0.14 : 0;
    const splinterTick = Math.floor(time * 28);
    // Caustic splinter: dead still between beats; on the beat the shards jolt outward with a stepped jitter
    // and the fracture lines flash hot, then snap back.
    // Each shard turns about its own pivot by crackle * j * 0.09 and stretches along its length by
    // crackle * (0.07 + 0.05|j|), j = sin((tick + seed) * 91.7 + id * 13.1): done per vertex on the GPU
    // (hazard/splinterMerge.ts), so only the two uniforms change here.
    const ud = v.mesh.userData as { splinterHot?: THREE.MeshBasicMaterial[]; splinterHotBase?: THREE.Color[] };
    if (splinterU) {
      splinterU.uSplinterCrackle.value = splinterCrackle;
      splinterU.uSplinterPhase.value = wrapAngle(splinterTick * 91.7 + it.id * 13.1);
    }
    if (ud.splinterHot && ud.splinterHotBase) {
      const flick = splinterCrackle > 0 ? 1 + splinterCrackle * (splinterTick % 2 === 0 ? 0.6 : 0.25) : 1;
      for (let i = 0; i < ud.splinterHot.length; i++) {
        ud.splinterHot[i].color.copy(ud.splinterHotBase[i]).multiplyScalar(flick);
      }
    }
  } else if (visualEra === 2) {
    // Subtle 1987 chip-clock electrical crackle on Short-Circuit Arcs
    for (const child of v.mesh.children) {
      if (child.userData.isArc) {
        const tick = Math.floor(time * 6 + it.id * 3);
        child.scale.x = tick % 2 === 0 ? 1 : -1;
        child.scale.y = 0.94 + (tick % 3) * 0.04;
      }
    }
  }
}

export const hazard: ItemVisualModule<'hazard'> = { build: buildHazard, update: updateHazard };
