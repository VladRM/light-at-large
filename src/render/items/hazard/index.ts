import * as THREE from 'three';
import { GOLD, TRACE_B_VIOLET } from '../../theme';
import type { LevelItem } from '../../../core/types';
import { itemLayout } from '../common';
import type { BuiltItemWith, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from '../types';
import { buildCausticKnot, type CausticKnotParts } from './causticKnot';
import { wrapAngle } from './splinterMerge';
import { makeFault } from './fault';
import { hazardReach } from '../../../core/hitboxes';
import { getCh3TrapAssets } from './renderTear';
import { markShared } from '../../dispose';
import { bakeMerged, placed, type GeomPiece } from '../../mergeStatic';

interface Ch2SparkGeoms {
  base: THREE.BufferGeometry;
  prongs: THREE.BufferGeometry;
  /** LED + solder pads + prong caps (vertex colours). */
  lit: THREE.BufferGeometry;
  /** Plasma bolts + hot cores (vertex colours), animated through their parent group. */
  arc: THREE.BufferGeometry;
}

const CH2_GLOW = 0xff334e;
const CH2_CORE = 0xffe078;
/** Per bus layer ('a' gold pads / 'b' violet pads): the baked Ch II spark-gap geometry, shared for the session. */
const ch2Spark = new Map<boolean, Ch2SparkGeoms>();

function getCh2Spark(busB: boolean): Ch2SparkGeoms {
  const hit = ch2Spark.get(busB);
  if (hit) return hit;
  const pinColor = busB ? TRACE_B_VIOLET : GOLD;
  const baseG = new THREE.BoxGeometry(0.86, 0.22, 0.72);
  const ledG = new THREE.BoxGeometry(0.24, 0.08, 0.76);
  const pinG = new THREE.BoxGeometry(0.16, 0.1, 0.78);
  const prongG = new THREE.BoxGeometry(0.14, 0.68, 0.24);
  const capG = new THREE.BoxGeometry(0.18, 0.12, 0.28);
  const boltG = new THREE.BoxGeometry(0.32, 0.11, 0.14);
  const upperCoreG = new THREE.BoxGeometry(0.52, 0.055, 0.18);
  const lowerBoltG = new THREE.BoxGeometry(0.52, 0.09, 0.14);
  const lowerCoreG = new THREE.BoxGeometry(0.46, 0.045, 0.18);
  const geoms: Ch2SparkGeoms = {
    // Ceramic IC socket base
    base: bakeMerged([placed(baseG, 0, -0.39, 0)]),
    // Twin tall metallic vertical electrode prongs (distinct |  | rectangular spark-gap silhouette!)
    prongs: bakeMerged([placed(prongG, -0.3, 0.04, 0), placed(prongG, 0.3, 0.04, 0)]),
    // Crimson overheat LED, solder pads and the glowing prong caps
    lit: bakeMerged([
      placed(ledG, 0, -0.38, 0, 0, 0, 0, CH2_GLOW),
      placed(pinG, -0.37, -0.44, 0, 0, 0, 0, pinColor),
      placed(pinG, 0.37, -0.44, 0, 0, 0, 0, pinColor),
      placed(capG, -0.3, 0.4, 0, 0, 0, 0, CH2_GLOW),
      placed(capG, 0.3, 0.4, 0, 0, 0, 0, CH2_GLOW)
    ]),
    arc: bakeMerged([
      placed(boltG, -0.13, 0.36, 0, 0, 0, 0.28, CH2_GLOW),
      placed(boltG, 0.13, 0.32, 0, 0, 0, -0.32, CH2_GLOW),
      placed(upperCoreG, 0, 0.35, 0, 0, 0, -0.08, CH2_CORE),
      placed(lowerBoltG, 0, 0.08, 0, 0, 0, 0.14, CH2_GLOW),
      placed(lowerCoreG, 0, 0.08, 0, 0, 0, 0.14, CH2_CORE)
    ])
  };
  for (const g of [baseG, ledG, pinG, prongG, capG, boltG, upperCoreG, lowerBoltG, lowerCoreG]) g.dispose();
  // Cached for the session and reused by every chapter build: flagged shared so chapter disposal keeps them.
  markShared(geoms.base);
  markShared(geoms.prongs);
  markShared(geoms.lit);
  markShared(geoms.arc);
  ch2Spark.set(busB, geoms);
  return geoms;
}

interface Ch2SparkMats {
  base: THREE.MeshStandardMaterial;
  prong: THREE.MeshStandardMaterial;
  /** Unlit vertex-coloured parts (static + arc). */
  lit: THREE.MeshBasicMaterial;
}

function makeCh2SparkMats(): Ch2SparkMats {
  return {
    base: new THREE.MeshStandardMaterial({
      color: 0x16222c,
      emissive: 0x26121c,
      emissiveIntensity: 0.5,
      roughness: 0.4,
      metalness: 0.45
    }),
    prong: new THREE.MeshStandardMaterial({
      color: 0x7b96a8,
      emissive: 0x2c4252,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.25
    }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true })
  };
}

let ch2SparkShared: Ch2SparkMats | null = null;

/**
 * Ch II spark-gap materials. Nothing animates them, so every plain hazard shares one session-cached set; items
 * whose materials the renderer fades per item (hiddenUntilNear / reality-masked / bus-B lock) get their own.
 */
function ch2SparkMaterials(item: LevelItem): Ch2SparkMats {
  const perItem =
    item.hiddenUntilNear === true ||
    item.visualStyle === 'transistor_lock' ||
    (item.realityMask !== undefined && item.realityMask !== 'any');
  if (perItem) return makeCh2SparkMats();
  if (!ch2SparkShared) {
    const m = makeCh2SparkMats();
    ch2SparkShared = { base: markShared(m.base), prong: markShared(m.prong), lit: markShared(m.lit) };
  }
  return ch2SparkShared;
}

interface Ch3TearMerged {
  /** The fragment shapes with the per-vertex attributes the baked-rotation shader needs. */
  geoms: THREE.BufferGeometry[];
  mat: THREE.ShaderMaterial;
  wireMat: THREE.LineBasicMaterial;
}

let ch3Tear: Ch3TearMerged | null = null;

/**
 * The Ch III render-tear fill for fragments baked into item space: same look as renderTear.ts's shader, but the
 * fragment's own (unrotated) xy comes in as `aLocal` and its local +x axis as `aAxis` (world x / z), so the tip
 * jitter still runs along the fragment plane. Shares the trap's uTime uniform (tickCh3Trap drives both).
 */
function getCh3TearMerged(): Ch3TearMerged {
  if (ch3Tear) return ch3Tear;
  const trap = getCh3TrapAssets();
  const geoms = trap.geoms.map((src) => {
    const g = src.clone();
    const pos = g.getAttribute('position');
    const local = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      local[i * 2] = pos.getX(i);
      local[i * 2 + 1] = pos.getY(i);
    }
    g.setAttribute('aLocal', new THREE.BufferAttribute(local, 2));
    // Placeholder, filled per item after the merge: the fragment's +x axis after its turn about Y is (cos, 0, -sin).
    g.setAttribute('aAxis', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
    return markShared(g);
  });
  const mat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute float aPlane;
      attribute vec2 aLocal;
      attribute vec2 aAxis;
      uniform float uTime;
      varying vec2 vLocal;
      varying float vPlane;
      void main() {
        vec3 p = position;
        // Jittering tip vertex (quantized to 12 Hz like a vertex-snapping software rasterizer)
        float q = floor(uTime * 12.0) + aPlane * 7.0;
        float j = step(0.1, aLocal.y) * (fract(sin(q * 7.13) * 917.3) - 0.5) * 0.07;
        p.x += j * aAxis.x;
        p.z += j * aAxis.y;
        p.y += abs(j) * 0.4;
        vLocal = aLocal;
        vPlane = aPlane;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: trap.mat.fragmentShader,
    uniforms: { uTime: trap.mat.uniforms.uTime },
    side: THREE.DoubleSide
  });
  // Created after the fill material so the outline still draws after the fill (opaque order follows material id).
  // Same colour as renderTear.ts's trap.wireMat.
  const wireMat = new THREE.LineBasicMaterial({ color: 0xff5a8c });
  ch3Tear = { geoms, mat: markShared(mat), wireMat: markShared(wireMat) };
  return ch3Tear;
}

interface HazardParts {
  /** Ch IV caustic splinter: its on-beat jolt uniforms and hot materials. */
  knot?: CausticKnotParts;
  /** Ch II spark gap: the plasma-bolt groups flipped / squashed on the chip clock. */
  arcs: THREE.Object3D[];
}

function buildHazard(item: LevelItem & { kind: 'hazard' }, ctx: ItemBuildContext): BuiltItemWith<HazardParts> {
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
    const parts = buildCausticKnot(knot, item, twinSpace, ctx.causticKnotKeys);
    place(knot);
    return { mesh: knot, parts: { knot: parts, arcs: [] } };
  }

  if ((era !== 2 && era !== 3) || isRetro || isCosmic) {
    const fault = makeFault(item, era);
    place(fault.mesh);
    return { ...fault, parts: { arcs: [] } };
  }

  const grp = new THREE.Group();
  const arcs: THREE.Object3D[] = [];
  if (era === 2) {
    // Ch II (1987 Microchip Die): Twin-Prong IC Short-Circuit Spark Gap (|⚡| silhouette, zero triangle cone!)
    // Static parts are baked per material (session-cached geometry, see getCh2Spark): ceramic socket, electrode
    // prongs, and every unlit part (overheat LED, solder pads, prong caps) as one vertex-coloured mesh.
    const spark = getCh2Spark(item.busLayer === 'b');
    const mats = ch2SparkMaterials(item);
    grp.add(
      new THREE.Mesh(spark.base, mats.base),
      new THREE.Mesh(spark.prongs, mats.prong),
      new THREE.Mesh(spark.lit, mats.lit)
    );
    // Twin horizontal crackling short-circuit plasma bolts arcing across the electrode gap (bolts + hot cores in
    // one mesh; updateHazard flips / squashes this group on the chip clock).
    const arcGrp = new THREE.Group();
    arcs.push(arcGrp);
    arcGrp.add(new THREE.Mesh(spark.arc, mats.lit));
    grp.add(arcGrp);
  } else {
    // Ch III (1998 3D Engine): Z-FIGHTING RENDER TEAR — a low cluster of jagged coplanar polygon fragments whose
    // faces flicker in crimson / slate-indigo stripes (two surfaces fighting for one depth), a jittering tip
    // vertex and a crisp crimson outline that disagrees with the fill. Footprint == physics spike hitbox:
    // local x in [-0.25, 0.25], from the floor (-0.5) up to +0.22 (= item.y + h*0.72); rotation PI flips it for dir 'down'.
    const trap = getCh3TrapAssets();
    const tear = getCh3TearMerged();
    const seed = Math.sin(item.id * 12.9898) * 43758.5453;
    const r = seed - Math.floor(seed);
    // The three fragments (and their outlines) baked at their per-item turn about Y: one mesh + one line set.
    const fragPieces: GeomPiece[] = [];
    const edgePieces: GeomPiece[] = [];
    for (let i = 0; i < 3; i++) {
      const ry = (i * Math.PI) / 3 + r * 0.5;
      fragPieces.push(placed(tear.geoms[i], 0, 0, 0, 0, ry, 0));
      edgePieces.push(placed(trap.edges[i], 0, 0, 0, 0, ry, 0));
    }
    const fragGeom = bakeMerged(fragPieces);
    // Each fragment's +x axis after its turn about Y, for the in-plane tip jitter (pieces are merged in order).
    const axis = fragGeom.getAttribute('aAxis') as THREE.BufferAttribute;
    for (let i = 0, o = 0; i < 3; i++) {
      const ry = (i * Math.PI) / 3 + r * 0.5;
      const n = tear.geoms[i].getAttribute('position').count;
      for (let k = 0; k < n; k++) axis.setXY(o + k, Math.cos(ry), -Math.sin(ry));
      o += n;
    }
    grp.add(
      new THREE.Mesh(fragGeom, tear.mat),
      new THREE.LineSegments(bakeMerged(edgePieces), tear.wireMat)
    );
    // Flat corrupt-decal under the tear (paper-thin so it never reads as a step)
    const decal = new THREE.Mesh(trap.decalGeom, trap.decalMat);
    decal.position.y = -0.49;
    grp.add(decal);
  }

  place(grp);
  return { mesh: grp, parts: { arcs } };
}

function updateHazard(v: ItemVisual<HazardParts>, f: ItemFrameContext): void {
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
  const knot = v.parts.knot;
  if (f.reducedMotion) {
    // Reduced motion: caustic splinters stay dead still.
    if (knot) knot.uniforms.uSplinterCrackle.value = 0;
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
    if (knot) {
      knot.uniforms.uSplinterCrackle.value = splinterCrackle;
      knot.uniforms.uSplinterPhase.value = wrapAngle(splinterTick * 91.7 + it.id * 13.1);
      const flick = splinterCrackle > 0 ? 1 + splinterCrackle * (splinterTick % 2 === 0 ? 0.6 : 0.25) : 1;
      for (let i = 0; i < knot.hot.length; i++) {
        knot.hot[i].color.copy(knot.hotBase[i]).multiplyScalar(flick);
      }
    }
  } else if (visualEra === 2) {
    // Subtle 1987 chip-clock electrical crackle on Short-Circuit Arcs
    const arcs = v.parts.arcs;
    for (let i = 0; i < arcs.length; i++) {
      const tick = Math.floor(time * 6 + it.id * 3);
      arcs[i].scale.x = tick % 2 === 0 ? 1 : -1;
      arcs[i].scale.y = 0.94 + (tick % 3) * 0.04;
    }
  }
}

export const hazard: ItemVisualModule<'hazard', HazardParts> = { build: buildHazard, update: updateHazard };
