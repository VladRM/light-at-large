import * as THREE from 'three';
import { GOLD, TRACE_B_VIOLET } from '../../theme';
import type { LevelItem } from '../../../core/types';
import { itemLayout } from '../common';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from '../types';
import { buildCausticKnot } from './causticKnot';
import { getCh3TrapAssets } from './renderTear';

function buildHazard(item: LevelItem & { kind: 'hazard' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const { era, palette: pal } = ctx;
  const isRetro = item.realityMask === 'retro';
  const isCosmic = item.realityMask === 'cosmic';
  const col = isRetro ? 0x44ff77 : isCosmic ? 0x38f2ff : pal.haz;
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

  // Ch I (1974 CRT): Authentic stark monochrome oscilloscope voltage spike
  if (era === 1) {
    const geom = new THREE.ConeGeometry(item.w * 0.48, item.h, 3);
    const m = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    m.rotation.y = Math.PI / 4;
    place(m);
    return { mesh: m };
  }

  const grp = new THREE.Group();

  if (era === 0) {
    // Shards erupt from a crack in the glass. One tall, white-hot point between two ruby facets.
    const shard = new THREE.ConeGeometry(0.29, 1, 4);
    const ruby = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vLocal;
        void main() {
          float h = vLocal.y + 0.5;
          float x = vLocal.x / max(0.001,0.29*(1.0-h));
          vec3 ruby = mix(vec3(0.57,0.025,0.17),vec3(1.0,0.085,0.17),step(0.0,x));
          float glint = abs(h-0.18-abs(x)*0.38);
          ruby *= 0.72+0.29*step(0.18+abs(x)*0.38,h);
          ruby += vec3(0.95,0.34,0.12)*(0.32*exp(-glint*15.0)+0.48*pow(h,2.0));
          ruby += vec3(1.0,0.86,0.60)*smoothstep(0.65,1.0,h);
          gl_FragColor = vec4(ruby,1.0);
        }
      `
    });
    const edges = new THREE.EdgesGeometry(shard);
    const hot = new THREE.LineBasicMaterial({ color: 0xffae88 });
    for (const side of [-1, 0, 1]) {
      const fin = new THREE.Mesh(shard, ruby);
      fin.add(new THREE.LineSegments(edges, hot));
      fin.rotation.z = -side * 0.46;
      if (side) fin.scale.set(0.62, 0.68, 0.72);
      fin.position.set(0.26 * side, side ? -0.17 : 0, side ? -0.04 : 0.1);
      grp.add(fin);
    }
    const fault = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.76), new THREE.MeshBasicMaterial({ color: 0xff6379 }));
    fault.position.y = -0.46;
    grp.add(fault);
  } else if (era === 2 && !isRetro && !isCosmic) {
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
  } else if (era === 3 && !isRetro && !isCosmic) {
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
  } else if (era === 4 && !isRetro && !isCosmic) {
    // Ch IV (2024 Retina): Photonic Phase-Fault Optical Prism (dark obsidian housing + twin refractive fins + laser core!)
    // Hero's danger = gold collar + crimson core. Twin's danger (under the glass) = rose-gold collar + magenta core.
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: twinSpace ? 0x1a0a1e : 0x100c1e,
      emissive: twinSpace ? 0x4a0c40 : 0x2a0f1a,
      emissiveIntensity: twinSpace ? 0.7 : 0.52,
      metalness: 0.85,
      roughness: 0.18
    });
    const goldMat = new THREE.MeshBasicMaterial({ color: twinSpace ? 0xffa6cf : 0xffb84d });
    const faultCol = twinSpace ? 0xff3cc8 : 0xff3348;
    const faultMat = new THREE.MeshBasicMaterial({ color: faultCol });
    const hotCoreMat = new THREE.MeshBasicMaterial({ color: twinSpace ? 0xffe2fa : 0xffe8d8 });

    // Beveled obsidian emitter base + luminous optical collar
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.74), obsidianMat);
    base.position.y = -0.41;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.78), goldMat);
    collar.position.y = -0.3;

    // Twin angled smoked-obsidian refractive housing fins framing the vertical phase-fault beam
    for (const sx of [-0.24, 0.24]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.56), obsidianMat);
      fin.position.set(sx, 0.04, 0);
      fin.rotation.z = sx < 0 ? -0.22 : 0.22;
      const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.6), faultMat);
      finEdge.position.set(sx * 0.72, 0.06, 0);
      finEdge.rotation.z = sx < 0 ? -0.22 : 0.22;
      grp.add(fin, finEdge);
    }

    // Central glowing crimson-rose phase-fault energy beam + incandescent focus crystal tip
    const coreBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.18), faultMat);
    coreBeam.position.y = 0.08;
    const hotLine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.22), hotCoreMat);
    hotLine.position.y = 0.08;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), faultMat);
    tip.position.y = 0.44;
    grp.add(base, collar, coreBeam, hotLine, tip);
  } else if (era === 6 || isRetro || isCosmic) {
    // Ch VI (∞ Mind at Large): 3 Distinct Sculpted Hazard Silhouettes by Reality!
    if (isRetro) {
      // 1974 CRT Phosphor Voltage Spire: dark emerald socket + stepped pixel-pyramid + glowing scan-rings
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x062010,
        emissive: 0x105528,
        emissiveIntensity: 0.65,
        roughness: 0.35,
        metalness: 0.3,
        transparent: true,
        opacity: 0.96
      });
      const greenMat = new THREE.MeshBasicMaterial({ color: 0x44ff77, transparent: true, opacity: 0.94 });
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xd0ffde, transparent: true, opacity: 0.95 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.72), baseMat);
      base.position.y = -0.41;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.76), greenMat);
      collar.position.y = -0.31;
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.5), baseMat);
      tier1.position.y = -0.17;
      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.36), greenMat);
      tier2.position.y = 0.07;
      const tier3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.22), greenMat);
      tier3.position.y = 0.29;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), tipMat);
      tip.position.y = 0.44;
      const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.036, 6, 4), tipMat);
      scanRing.rotation.x = Math.PI / 2;
      scanRing.rotation.z = Math.PI / 4;
      scanRing.position.y = -0.04;
      scanRing.userData.isHazardOrbit = true;
      grp.add(base, collar, tier1, tier2, tier3, tip, scanRing);
    } else if (isCosmic) {
      // ∞ Cosmic Starlight Prism Shard: sapphire emitter pedestal + faceted cyan lance + twin orbiting halos
      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x071830,
        emissive: 0x0c4478,
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.85,
        transparent: true,
        opacity: 0.96
      });
      const lanceGeom = new THREE.OctahedronGeometry(0.42, 0);
      const lance = new THREE.Mesh(
        lanceGeom,
        new THREE.MeshStandardMaterial({
          color: 0x1ee2ff,
          emissive: 0x00b8ff,
          emissiveIntensity: 0.95,
          roughness: 0.14,
          metalness: 0.45,
          transparent: true,
          opacity: 0.92,
          flatShading: true
        })
      );
      lance.scale.set(0.58, 1.15, 0.58);
      lance.position.y = 0.04;
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(lanceGeom),
        new THREE.LineBasicMaterial({ color: 0xccf8ff, transparent: true, opacity: 0.9 })
      );
      wire.scale.copy(lance.scale);
      wire.position.copy(lance.position);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.18, 6), pedMat);
      base.position.y = -0.41;
      const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.038, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: 0.88 })
      );
      ringA.rotation.x = Math.PI * 0.44;
      ringA.position.y = -0.1;
      ringA.userData.isHazardOrbit = true;
      const ringB = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.028, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xdcffff, transparent: true, opacity: 0.85 })
      );
      ringB.rotation.x = -Math.PI * 0.4;
      ringB.position.y = 0.14;
      ringB.userData.isHazardOrbit = true;
      ringB.userData.orbitDir = -1;
      grp.add(base, lance, wire, ringA, ringB);
    } else {
      // Dual-Reality Singularity Thorn (lethal in BOTH realities): obsidian emitter + twin fangs + blazing crimson spine!
      const obsMat = new THREE.MeshStandardMaterial({
        color: 0x160a1c,
        emissive: 0x420b28,
        emissiveIntensity: 0.65,
        metalness: 0.86,
        roughness: 0.18
      });
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xff2862,
        emissive: 0xff1e56,
        emissiveIntensity: 1.0,
        metalness: 0.35,
        roughness: 0.2,
        flatShading: true
      });
      const hotMat = new THREE.MeshBasicMaterial({ color: 0xffe4ec });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xff9a52 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.72), obsMat);
      base.position.y = -0.41;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.76), goldMat);
      collar.position.y = -0.3;

      for (const sx of [-0.23, 0.23]) {
        const fang = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.36), obsMat);
        fang.position.set(sx, -0.02, 0);
        fang.rotation.z = sx < 0 ? -0.24 : 0.24;
        grp.add(fang);
      }

      const bladeGeom = new THREE.OctahedronGeometry(0.42, 0);
      const blade = new THREE.Mesh(bladeGeom, bladeMat);
      blade.scale.set(0.54, 1.18, 0.54);
      blade.position.y = 0.06;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.78, 0.16), hotMat);
      spine.position.y = 0.08;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.036, 6, 18), goldMat);
      ring.rotation.x = Math.PI * 0.45;
      ring.position.y = -0.08;
      ring.userData.isHazardOrbit = true;
      grp.add(base, collar, blade, spine, ring);
    }
  } else {
    // Ch V (2038 Veil): Dissociative Energy Lance
    const lance = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.44, 0),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.0,
        flatShading: true
      })
    );
    lance.scale.set(0.62, 1.12, 0.62);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.045, 6, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        opacity: 0.85
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.18;
    grp.add(lance, ring);
  }

  place(grp);
  return { mesh: grp };
}

function updateHazard(v: ItemVisual, f: ItemFrameContext): void {
  const it = v.item;
  const { time, visualEra } = f;
  if (it.visualStyle === 'caustic_knot') {
    // Caustic splinters crackle for the first ~0.14 beat after each beat (a sharp, stepped jolt, then stillness).
    const splinterPhase = f.beatPhase;
    const splinterCrackle = splinterPhase < 0.14 ? 1 - splinterPhase / 0.14 : 0;
    const splinterTick = Math.floor(time * 28);
    // Caustic splinter: dead still between beats; on the beat the shards jolt outward with a stepped jitter
    // and the fracture lines flash hot, then snap back.
    const ud = v.mesh.userData as { splinterHot?: THREE.MeshBasicMaterial[]; splinterHotBase?: THREE.Color[] };
    for (const child of v.mesh.children) {
      const sd = child.userData as { splinterShard?: boolean; baseRot?: number; seed?: number };
      if (!sd.splinterShard) continue;
      const j = Math.sin((splinterTick + (sd.seed ?? 0)) * 91.7 + it.id * 13.1);
      child.rotation.z = (sd.baseRot ?? 0) + splinterCrackle * j * 0.09;
      child.scale.set(1, 1 + splinterCrackle * (0.07 + 0.05 * Math.abs(j)), 1);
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
  } else if (visualEra === 6) {
    // Ch VI: crisp orbital spin on hazard containment halos
    for (const child of v.mesh.children) {
      if (child.userData.isHazardOrbit) {
        const dir = (child.userData.orbitDir as number) ?? 1;
        child.rotation.z = time * 2.4 * dir + it.id * 0.7;
      }
    }
  }
}

export const hazard: ItemVisualModule<'hazard'> = { build: buildHazard, update: updateHazard };
