import * as THREE from 'three';
import type { LevelItem } from '../core/types';
import { getItemY } from '../core/PhysicsEngine';
import { itemVisualModule } from './items';
import { smooth01 } from './mathUtil';
import type { FadeMat, ItemBuildContext, ItemFrameContext, ItemVisual } from './items/types';

/**
 * Build one item through its kind's module (src/render/items) plus the kind-independent bookkeeping (Ch IV
 * under-glass reflection, fade / bus-B / quantum-phase material lists). The item (and its reflection) go into `group`.
 */
export function buildItemVisual(item: LevelItem, ctx: ItemBuildContext, group: THREE.Group): ItemVisual {
  const built = itemVisualModule(item.kind).build(item, ctx);
  group.add(built.mesh);
  const twinSpace =
    item.mirror === 'bottom' &&
    (item.kind === 'hazard' || item.kind === 'qualia' || item.kind === 'substrate');

  // Ch IV Retina: faint reflections of the hero's world under the obsidian glass.
  // Twin-space items are NOT reflected (they live under the glass for real). Chapter 0 (The Afterimage) only
  // sets features.mirror for its mirror_sync gate, so it skips the (useless, transparent) reflection clones.
  // Keyed on the chapter (`chapterId`), not the skin.
  let mirrorMesh: THREE.Object3D | undefined;
  let mirrorMat: THREE.MeshBasicMaterial | undefined;
  let mirrorBaseOpacity = 0;
  if (
    ctx.features.mirror &&
    ctx.chapterId !== 0 &&
    !twinSpace &&
    (item.kind === 'substrate' || item.kind === 'hazard')
  ) {
    // Neutral warm amber (never the twin's rose/magenta danger colour) so reflections never read as twin hazards.
    mirrorBaseOpacity = item.kind === 'substrate' ? 0.16 : 0.1;
    mirrorMat = new THREE.MeshBasicMaterial({
      color: item.kind === 'substrate' ? 0xffb84d : 0xc8874a,
      transparent: true,
      opacity: mirrorBaseOpacity,
      depthWrite: false
    });
    // The clone only bobs with the item (updateItemVisuals); nothing animates its parts, so it needs none.
    mirrorMesh = built.mesh.clone();
    mirrorMesh.position.y = -built.mesh.position.y;
    mirrorMesh.scale.y = -built.mesh.scale.y;
    const mm = mirrorMat;
    mirrorMesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) (child as THREE.Mesh).material = mm;
      else if ((child as THREE.LineSegments).isLineSegments) child.visible = false;
    });
    group.add(mirrorMesh);
  }

  const v: ItemVisual = {
    ...built,
    parts: built.parts,
    item,
    mirrorMesh,
    mirrorMat,
    mirrorBaseOpacity,
    baseY: built.mesh.position.y,
    ySign: twinSpace ? -1 : 1,
    passAge: -1
  };

  // hiddenUntilNear: collect every material once (iris gates fade through their own uniforms)
  if (item.hiddenUntilNear && !v.iris) {
    const mats = new Set<FadeMat>();
    built.mesh.traverse((o) => {
      const m = (o as THREE.Mesh).material as FadeMat | FadeMat[] | undefined;
      if (!m) return;
      for (const mm of Array.isArray(m) ? m : [m]) {
        if (typeof mm.opacity === 'number') mats.add(mm);
      }
    });
    v.fadeMats = [...mats];
    v.fadeBase = v.fadeMats.map((m) => m.opacity);
    for (const m of v.fadeMats) m.transparent = true;
  }

  // Bus-B depth dimming / quantum-phase opacity: collect the materials once (no per-frame traversal).
  if (item.visualStyle === 'transistor_lock') {
    const extra = new Set<FadeMat>();
    built.mesh.traverse((o) => {
      const m = (o as THREE.Mesh).material as FadeMat | undefined;
      if (m && m !== v.solidMat && m.transparent && typeof m.opacity === 'number') extra.add(m);
    });
    v.lockMats = [...extra];
  }
  if (!built.field && item.realityMask && item.realityMask !== 'any') {
    const phaseMats = new Set<FadeMat>();
    built.mesh.traverse((o) => {
      const m = (o as THREE.Mesh).material as FadeMat | undefined;
      if (m && typeof m.opacity === 'number') phaseMats.add(m);
    });
    v.phaseMats = [...phaseMats];
    v.phaseBase = v.phaseMats.map((m) => m.opacity);
    v.phaseBaseEmissive = v.phaseMats.map((m) => {
      const std = m as unknown as THREE.MeshStandardMaterial;
      return std.isMeshStandardMaterial ? std.emissiveIntensity : 0;
    });
  }

  return v;
}

/**
 * Per frame: the shared fade / reflection / bob / quantum-phase handling of every item; the rest happens in each
 * kind's module (src/render/items: bus-B dimming, observer render-in, spins, pulses, portals, apertures...).
 * `frame` is filled once by the caller; `fade` / `bobDy` are set per item. `reflectK` scales the Ch IV reflections.
 */
export function updateItemVisuals(visuals: readonly ItemVisual[], frame: ItemFrameContext, reflectK: number): void {
  const { hero, musicTime } = frame;
  for (const v of visuals) {
    const it = v.item;
    // During the camera orbit, cleared geometry is between the lens and
    // the player. Retire it as soon as the hero clears its far face.
    const behind = hero.inCorridor3D && it.x + it.w < hero.x;
    if (it.collected || behind) {
      v.mesh.visible = false;
      if (v.mirrorMesh) v.mirrorMesh.visible = false;
      continue;
    }

    // hiddenUntilNear: invisible until ~6u ahead of the hero, fades in over ~2u.
    let fade = 1;
    if (it.hiddenUntilNear) {
      fade = smooth01((6 - (it.x - hero.x)) / 2);
      if (v.fadeMats && v.fadeBase) {
        for (let i = 0; i < v.fadeMats.length; i++) v.fadeMats[i].opacity = v.fadeBase[i] * fade;
      }
    }
    const waitingForDetector = it.observerBridge !== undefined && hero.observerTrace?.observedAt === null;
    v.mesh.visible = fade > 0.002 && !waitingForDetector;
    if (v.mirrorMesh && v.mirrorMat) {
      const reflectOpacity = v.mirrorBaseOpacity * reflectK * fade;
      // Near-invisible clones (Ch VI fades them out) are not worth a draw call.
      v.mirrorMesh.visible = v.mesh.visible && reflectOpacity >= 0.004;
      v.mirrorMat.opacity = reflectOpacity;
    }
    if (!v.mesh.visible) continue;

    let bobDy = 0;
    if ((it.bobAmp && it.kind !== 'iris_gate') || it.observerBridge !== undefined) {
      bobDy = getItemY(it, musicTime, hero.observerTrace) - it.y;
      v.mesh.position.y = v.baseY + v.ySign * bobDy;
      if (v.mirrorMesh) v.mirrorMesh.position.y = -(v.baseY + bobDy);
    }

    frame.fade = fade;
    frame.bobDy = bobDy;
    itemVisualModule(it.kind).update?.(v, frame);

    if (v.phaseMats && v.phaseBase && v.phaseBaseEmissive) {
      const solid = it.realityMask === hero.quantumPhase;
      // Dormant relays already switch to hollow dashes. Keep those readable against both skies.
      const mult = solid || it.kind === 'relay' ? 1 : 0.14;
      const k = Math.min(1, frame.dt * 24);
      for (let i = 0; i < v.phaseMats.length; i++) {
        const m = v.phaseMats[i];
        m.transparent = true;
        const targetOp = v.phaseBase[i] * mult;
        m.opacity += (targetOp - m.opacity) * k;
        const std = m as unknown as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          const targetEm = solid ? v.phaseBaseEmissive[i] : v.phaseBaseEmissive[i] * 0.08;
          std.emissiveIntensity += (targetEm - std.emissiveIntensity) * k;
        }
      }
    }
  }
}
