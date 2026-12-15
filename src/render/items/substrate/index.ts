import * as THREE from 'three';
import type { EraId, LevelItem } from '../../../core/types';
import { bridgeRevealProgress } from '../../../core/observerBridges';
import { BRIDGE_COLORS } from '../../ObserverBridges';
import { buildAfterimageGlass } from '../afterimageGlass';
import { FLARE_EMISSIVE, FLARE_WIRE, lockInFlare, itemLayout } from '../common';
import { SUBSTRATE_HOUSING } from '../eraParams';
import { addRetinaSlabEdges, isRetinaSlab, retinaSlabMaterials, updateRetinaSlab } from '../retinaSlab';
import type { BuiltItemWith, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from '../types';
import { CHIP_SUBSTRATE } from './chip';
import { CRT_SUBSTRATE } from './crt';
import { MIND_SUBSTRATE } from './mind';
import { cosmicConstruct, retroConstruct } from './reality';
import { RETINA_SUBSTRATE } from './retina';
import type { SubstrateBuild, SubstrateMat, SubstrateSkin, SubstrateTrim } from './types';
import { VECTOR_SUBSTRATE } from './vector';

/**
 * Each skin's share of a substrate (src/render/items/substrate/<skin>.ts). The Afterimage (0) builds its own glass
 * (afterimageGlass.ts) instead; skins without an entry use the shared palette housing and outline.
 */
const SUBSTRATE_SKINS: Record<EraId, SubstrateSkin> = {
  0: {},
  1: CRT_SUBSTRATE,
  2: CHIP_SUBSTRATE,
  3: VECTOR_SUBSTRATE,
  4: RETINA_SUBSTRATE,
  5: {},
  6: MIND_SUBSTRATE,
  7: {}
};

export interface SubstrateParts {
  /** The outline's material (null for the Afterimage glass, which has none); recoloured by observer render-in. */
  wire: THREE.LineBasicMaterial | null;
  /** Ch VI observer bridges: rail / keel / rib trims faded in with the platform. */
  obsTrim: THREE.MeshBasicMaterial[] | null;
  /** Ch VI cosmic monolith collars, precessing about their own axes (index = collar number). */
  collars: THREE.Object3D[];
  /** Observer render-in lock-in pop: when it started, and the body's emissive to settle back to. */
  pop: { start: number | undefined; baseEmissive: number | undefined; baseK: number | undefined };
}

function newParts(wire: THREE.LineBasicMaterial | null): SubstrateParts {
  return { wire, obsTrim: null, collars: [], pop: { start: undefined, baseEmissive: undefined, baseK: undefined } };
}

/** Ch IV twin-space lens body (under the glass, in the twin's rose palette). */
function twinLensBody(): SubstrateMat {
  return new THREE.MeshStandardMaterial({
    color: 0x1a0a1e,
    emissive: 0x4a0c40,
    emissiveIntensity: 0.62,
    roughness: 0.18,
    metalness: 0.8
  });
}

/** High-contrast dark-core housings for reality-masked items (so their phosphor / starlight trim pops), else the palette. */
function housingBody({ item, ctx, isRetro, isCosmic }: SubstrateBuild): SubstrateMat {
  const finish = SUBSTRATE_HOUSING[ctx.era];
  const col = isRetro ? 0x072613 : isCosmic ? 0x07172e : ctx.palette.sub;
  return new THREE.MeshStandardMaterial({
    color: col,
    emissive: isRetro ? 0x126630 : isCosmic ? 0x0c4478 : ctx.palette.edge,
    emissiveIntensity: isRetro || isCosmic ? 0.62 : finish.emissiveIntensity,
    roughness: isRetro ? 0.34 : finish.roughness,
    metalness: isRetro ? 0.35 : finish.metalness,
    transparent: isRetro || isCosmic || Boolean(item.observerMaterialize),
    opacity: item.observerMaterialize ? 0.08 : 1.0
  });
}

function buildSubstrate(item: LevelItem & { kind: 'substrate' }, ctx: ItemBuildContext): BuiltItemWith<SubstrateParts> {
  if (ctx.era === 0) return { ...buildAfterimageGlass(item), parts: newParts(null) };
  const { cx, cy, zPos, depth } = itemLayout(item, ctx.era);
  const { era } = ctx;
  const skin = SUBSTRATE_SKINS[era];
  const grp = new THREE.Group();
  const geom = new THREE.BoxGeometry(item.w, item.h, depth);
  const isRetro = item.realityMask === 'retro';
  const isCosmic = item.realityMask === 'cosmic';
  // Ch IV twin-space lens (mirror 'bottom'): lives under the glass for real, in the twin's rose palette.
  // Gameplay (which side of the glass it belongs to), so it follows the chapter and wins over every skin —
  // except reality-masked Ch VI walls, which keep their Cosmic (Cyan) / 1974 (Green) identity on both sides.
  const twinLens = ctx.features.twinSpace && item.mirror === 'bottom' && !isRetro && !isCosmic;
  const b: SubstrateBuild = { item, ctx, grp, depth, isRetro, isCosmic, twinLens };
  // Ch IV Retina slabs: one shared smoked-plum glass shader per side of the glass (items whose material the
  // renderer drives per item — observer render-in, near fades, bus B — keep their own material).
  const retinaSlab =
    era === 4 &&
    !isRetro &&
    !isCosmic &&
    !item.observerMaterialize &&
    !item.hiddenUntilNear &&
    item.busLayer !== 'b';
  const retina = retinaSlab ? retinaSlabMaterials(twinLens) : null;
  if (retinaSlab) addRetinaSlabEdges(geom, item.h, item.visualStyle === 'optical_aperture' && item.y >= 0.5);

  const mat: SubstrateMat = retina
    ? retina.body
    : twinLens
      ? twinLensBody()
      : skin.body?.(b) ?? housingBody(b);
  grp.add(new THREE.Mesh(geom, mat));

  const parts = newParts(null);
  if (isRetro) retroConstruct(b);
  else if (isCosmic) parts.collars = cosmicConstruct(b);
  else if (skin.trim) {
    const trim: SubstrateTrim = { obsTrim: null };
    skin.trim(b, trim);
    parts.obsTrim = trim.obsTrim;
  }

  // Bespoke architectural details of the skin's signature substrates
  skin.details?.(b);

  const wireCol = isRetro
    ? 0x66ff99
    : isCosmic
      ? 0x88f8ff
      : item.observerMaterialize
        ? 0x44f0ff
        : skin.wireColor?.(b) ?? (twinLens ? 0xff8fb8 : ctx.palette.edge);
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(geom),
    retina?.wire ??
      new THREE.LineBasicMaterial({
        color: wireCol,
        transparent: skin.wireTransparent?.(b) ?? false,
        opacity: 1
      })
  );
  grp.add(wire);
  parts.wire = wire.material;
  if (item.mirror === 'bottom') {
    // TWIN SPACE: world span [-(y+h), -y]; flipped so the lens lip still faces the twin's opening.
    grp.rotation.z = Math.PI;
    grp.position.set(cx, -cy, zPos);
  } else {
    grp.position.set(cx, cy, zPos);
  }
  return { mesh: grp, solidMat: mat, parts };
}

function updateSubstrate(v: ItemVisual<SubstrateParts>, f: ItemFrameContext): void {
  const it = v.item;
  const { time, hero } = f;
  if (v.glass) {
    const u = v.glass.uniforms;
    u.uTime.value = f.reducedMotion ? 0 : f.musicTime;
    u.uPulse.value = f.reducedMotion ? 0 : Math.exp(-5 * f.beatPhase);
    u.uLight.value.set(hero.x + 0.5, it.mirror === 'bottom' ? hero.mirrorY + 0.5 : hero.y + 0.5);
    return;
  }
  if (isRetinaSlab(v.solidMat)) {
    updateRetinaSlab(v.solidMat, f);
    return;
  }
  const parts = v.parts;
  const busB = f.features.busB;
  // Ch II Parallel Bus depth dimming: Trace A becomes translucent while hero rides Trace B!
  if (busB && it.busLayer === 'a' && v.solidMat && typeof v.solidMat.opacity === 'number') {
    const onB = hero.busLayer === 'b';
    v.solidMat.opacity = onB ? (it.visualStyle === 'transistor_lock' ? 0.26 : 0.34) : 1.0;
    if (v.lockMats) for (const m of v.lockMats) m.opacity = onB ? 0.34 : 0.85;
  }

  // Ch III OBSERVER PLATFORMS: wireframe outline flares bright white-cyan as it locks into solid 3D geometry!
  if (it.observerMaterialize && v.solidMat && typeof v.solidMat.opacity === 'number') {
    const distAhead = it.x - hero.x;
    const observedAt = hero.observerTrace?.observedAt;
    const bridgeIndex = it.observerBridge;
    const hasTrace = bridgeIndex !== undefined && observedAt != null;
    const t = hasTrace
      ? f.reducedMotion ? 1 : bridgeRevealProgress(bridgeIndex, (f.musicTime - observedAt) / f.secPerBeat)
      : Math.max(0, Math.min(1, 1 - (distAhead - 5.0) / 8.5));
    v.solidMat.opacity = 0.06 + t * 0.94;
    const wire = parts.wire;
    if (wire) {
      if (t > 0.15 && t < 0.88) wire.color.setHex(0xa8fcff);
      else if (t >= 0.88) wire.color.setHex(bridgeIndex === undefined ? 0x00e5ff : BRIDGE_COLORS[bridgeIndex]);
      else wire.color.setHex(0x2884a8);
    }
    // Lock-in LIGHT pop (no scale change): the first frame t crosses 0.88 the emissive + outline flare toward
    // white-cyan, then settle back (fast attack, ease-out decay ~0.3s). Re-arms when t drops below 0.88.
    const pop = parts.pop;
    if (parts.obsTrim) {
      for (let i = 0; i < parts.obsTrim.length; i++) parts.obsTrim[i].opacity = 0.12 + t * 0.84;
    }
    const sm = v.solidMat as THREE.MeshStandardMaterial;
    if (sm.isMeshStandardMaterial && pop.baseEmissive === undefined) {
      pop.baseEmissive = sm.emissive.getHex();
      pop.baseK = sm.emissiveIntensity;
    }
    let flare = 0;
    if (t >= 0.88 && !f.reducedMotion) {
      if (pop.start === undefined) pop.start = time;
      flare = lockInFlare(time - pop.start);
    } else if (pop.start !== undefined) {
      pop.start = undefined;
    }
    if (sm.isMeshStandardMaterial && pop.baseEmissive !== undefined) {
      sm.emissive.setHex(pop.baseEmissive).lerp(FLARE_EMISSIVE, flare * 0.55);
      sm.emissiveIntensity = (pop.baseK ?? 0.5) + 0.55 * flare;
    }
    if (flare > 0 && wire) wire.color.lerp(FLARE_WIRE, flare);
  }

  // Ch VI ∞ Cosmic Starlight Prism Monolith: gently precessing diamond collars!
  const collars = parts.collars;
  for (let idx = 0; idx < collars.length; idx++) {
    collars[idx].rotation.z = time * (idx % 2 === 0 ? 1.15 : -1.05) + idx * 0.8;
  }
}

export const substrate: ItemVisualModule<'substrate', SubstrateParts> = { build: buildSubstrate, update: updateSubstrate };
