import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { ChapterFeatures, EraId, LevelItem } from '../src/core/types';
import { gateColor } from '../src/render/items/gate/portal';
import type { PortalInfo } from '../src/render/items/types';
import { buildChapterVisuals, ERAS } from './item-visuals-harness';

/**
 * The pre-refactor `portalInfo` (render/items/gate/portal.ts), kept verbatim as the reference: it re-derived the
 * portal frame from the gate kind and skin instead of reading it from the builders.
 */
function legacyPortalInfo(item: LevelItem, era: EraId, features: ChapterFeatures, mesh: THREE.Object3D): PortalInfo {
  const k = item.gateKind;
  const aperture = k === 'chapter_aperture';
  let y: number;
  let r: number;
  let rotY = era === 0 || era === 2 || era === 6 || era === 7 ? -Math.PI * 0.36 : -Math.PI * 0.42;
  let sx = 0.78;
  let color = gateColor(item, era);
  let twinColor: number | undefined;
  if (k === 'observer_gate') {
    const bottom = item.requireAperture ? item.y : 0.45;
    const top = item.requireAperture ? item.y + item.h : 5.95;
    y = (bottom + top) * 0.5;
    r = (top - bottom) * 0.46;
    sx = 0.6;
  } else if (k === 'z_unfold' && item.requireAperture) {
    y = item.y + item.h * 0.5;
    r = item.h * 0.5;
    rotY = Math.PI / 2;
    sx = 1.25;
  } else {
    y = mesh.position.y;
    const ringTall = item.requireAperture
      ? Math.min(item.h * 0.96, aperture ? 4.2 : 2.85)
      : aperture
        ? 4.8
        : 3.2;
    r = ringTall * 0.42;
    if (features.mirrorAtExit && aperture) {
      rotY = -Math.PI * 0.37;
      color = 0xffc84a;
      twinColor = 0xff9cc8;
    }
  }
  return { x: item.x + item.w * 0.5, y, z: mesh.position.z, r, rotY, sx, color, twinColor };
}

describe('gate portal frames', () => {
  it.each(ERAS)('chapter %i: every gate, in every skin, reports the frame the old derivation computed', (chapterEra) => {
    let checked = 0;
    for (const skin of ERAS) {
      const { visuals, ctx } = buildChapterVisuals(chapterEra, skin);
      for (const v of visuals) {
        if (v.item.kind !== 'gate') continue;
        // Double Slit always supplied its own portal; every other family used the legacy derivation.
        if (v.item.gateKind === 'double_slit') {
          expect(v.portal).toBeDefined();
          continue;
        }
        expect(v.portal).toEqual(legacyPortalInfo(v.item, skin, ctx.features, v.mesh));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
