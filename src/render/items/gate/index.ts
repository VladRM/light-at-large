import * as THREE from 'three';
import type { LevelItem } from '../../../core/types';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from '../types';
import { buildCorridorArchGate } from './corridorArch';
import { buildDoorwayGate } from './doorway';
import { buildDoubleSlitGate } from './doubleSlit';
import { buildObserverGate } from './measurement';
import { gateColor, portalInfo } from './portal';

/** The gate's geometry, by family. */
function buildGateMesh(item: LevelItem, ctx: ItemBuildContext): BuiltItem {
  const col = gateColor(item, ctx.era);
  if (item.gateKind === 'double_slit') return buildDoubleSlitGate(item, ctx, col);
  if (item.gateKind === 'observer_gate') return buildObserverGate(item, ctx, col);
  if (item.gateKind === 'z_unfold' && item.requireAperture) return buildCorridorArchGate(item, ctx, col);
  return buildDoorwayGate(item, ctx, col);
}

function buildGate(item: LevelItem & { kind: 'gate' }, ctx: ItemBuildContext): BuiltItem {
  const built = buildGateMesh(item, ctx);
  const doorways: THREE.Object3D[] = [];
  const pedestalGlass: NonNullable<BuiltItem['pedestalGlass']> = [];
  built.mesh.traverse((o) => {
    if (o.userData.isDoorway) doorways.push(o);
    if (o.userData.pedestalGlass) {
      pedestalGlass.push({ mat: (o as THREE.Mesh).material as THREE.ShaderMaterial, twin: o.userData.pedestalGlass.twin });
    }
  });
  return {
    ...built,
    portal: built.portal ?? portalInfo(item, ctx.era, ctx.features, built.mesh),
    doorways,
    pedestalGlass: pedestalGlass.length > 0 ? pedestalGlass : undefined
  };
}

function updateGate(v: ItemVisual, f: ItemFrameContext): void {
  const it = v.item;
  const { dt, time, hero, fade, beatPhase } = f;
  if (v.slitFlow) {
    v.slitFlow.uniforms.uTime.value = f.reducedMotion ? 0 : f.musicTime;
    v.slitFlow.uniforms.uFade.value = fade * f.slitTrailOpacity;
    if (f.features.veil) {
      const distance = Math.abs(it.x - hero.x);
      const backdrop = THREE.MathUtils.smoothstep(distance, 7, 17);
      f.out.astrolabeOpacity = Math.min(f.out.astrolabeOpacity, 0.10 + 0.90 * backdrop);
    }
  }
  if (v.pedestalGlass) {
    // Same inputs substrate glass gets: beat clock, beat pulse and the hero's light (twin glass follows the twin).
    const glassTime = f.reducedMotion ? 0 : f.musicTime;
    const pulse = f.reducedMotion ? 0 : Math.exp(-5 * beatPhase);
    for (const { mat, twin } of v.pedestalGlass) {
      mat.uniforms.uTime.value = glassTime;
      mat.uniforms.uPulse.value = pulse;
      mat.uniforms.uLight.value.set(hero.x + 0.5, (twin ? hero.mirrorY : hero.y) + 0.5);
    }
  }
  for (const child of v.mesh.children) {
    if (child.userData.isSpinRing) {
      child.rotation.z = time * 1.4;
    }
  }
  if (v.doorways) {
    for (const d of v.doorways) {
      for (const child of d.children) {
        if (child.userData.isSpinRing) {
          const speed = (child.userData.spinSpeed as number) ?? 1.4;
          const clock = f.visualEra === 0 ? (f.reducedMotion ? 0 : f.musicTime) : time;
          child.rotation.z = clock * speed;
        }
      }
    }
  }
  const mp = v.mesh.userData.mirrorPortal as
    | {
        fields: THREE.MeshBasicMaterial[];
        ripples: THREE.Mesh[];
        rippleMats: THREE.MeshBasicMaterial[];
        seamMat: THREE.MeshBasicMaterial;
      }
    | undefined;
  if (mp) {
    // Mirror exit portal: a ripple crosses both fields on every beat; the whole portal warms on approach.
    const near = Math.max(0, Math.min(1, (16 - (it.x - hero.x)) / 12));
    const pulse = (1 - beatPhase) * (1 - beatPhase);
    for (const m of mp.fields) m.opacity = (0.14 + 0.1 * near + 0.07 * pulse) * fade;
    const rs = 0.3 + 0.72 * beatPhase;
    for (const r of mp.ripples) r.scale.set(0.78 * rs, rs, rs);
    for (const m of mp.rippleMats) m.opacity = 0.6 * (1 - beatPhase) * (0.35 + 0.65 * near) * fade;
    mp.seamMat.opacity = (0.5 + 0.3 * near + 0.2 * pulse) * fade;
  }
  if (
    it.requireAperture ||
    it.gateKind === 'double_slit' ||
    it.gateKind === 'observer_gate' ||
    it.gateKind === 'trace_b' ||
    it.gateKind === 'trace_a'
  ) {
    v.mesh.scale.set(1.0 + f.bass * 0.08, 1.0, 1.0);
  } else {
    v.mesh.scale.set(1.0 + f.bass * 0.12, 1.0 + f.bass * 0.12, 1);
  }
  // Portal pass: the ring flares open (fast attack) and settles back in ~0.5 s.
  let pop = 0;
  if (v.passAge >= 0) {
    v.passAge += dt;
    const a = v.passAge;
    pop = a < 0.07 ? a / 0.07 : Math.exp(-(a - 0.07) * 7.5);
    if (a > 0.75) {
      v.passAge = -1;
      pop = 0;
    }
  }
  const doorScale = v === f.exitVisual ? f.exitDoorScale : 1 + 0.3 * pop;
  if (v.doorways && v.doorways.length > 0) {
    for (const d of v.doorways) d.scale.setScalar(doorScale);
  } else if (doorScale !== 1) {
    v.mesh.scale.x *= doorScale;
    v.mesh.scale.z *= doorScale;
  }
}

export const gate: ItemVisualModule<'gate'> = { build: buildGate, update: updateGate };
