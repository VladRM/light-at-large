/**
 * Headless item-visual builds for the render/items tests: builds every item of a chapter in any skin through
 * the real `buildItemVisual` (no WebGL needed: three only creates CPU-side objects until something renders),
 * with stand-in era textures. Also a deterministic serialisation of a built visual for structural comparisons.
 */
import * as THREE from 'three';
import { compileChapter } from '../src/chapters';
import type { CompiledChapter, EraId } from '../src/core/types';
import { buildItemVisual } from '../src/render/ItemLayer';
import { collectCausticKnotKeys } from '../src/render/items/hazard/causticKnot';
import type { ItemBuildContext, ItemVisual } from '../src/render/items/types';
import { ERA_THEMES } from '../src/render/theme';
import type { EraTextureSet } from '../src/render/EraTextures';
import { markShared } from '../src/render/dispose';

export const ERAS: readonly EraId[] = [0, 1, 2, 3, 4, 5, 6, 7];

function fakeTexture(name: string): THREE.CanvasTexture {
  const t = new THREE.Texture() as THREE.CanvasTexture;
  t.name = name;
  return markShared(t);
}

let textures: EraTextureSet | null = null;
let pulseRing: THREE.BufferGeometry | null = null;

/** The build context SceneManager.buildChapter makes, with stand-in textures. */
export function itemBuildContext(chapter: CompiledChapter, skin: EraId): ItemBuildContext {
  textures ??= {
    pcbTraceA: fakeTexture('pcbTraceA'),
    pcbTraceB: fakeTexture('pcbTraceB'),
    pcbFloor: fakeTexture('pcbFloor'),
    polyPanel: fakeTexture('polyPanel'),
    corridorDeck: fakeTexture('corridorDeck')
  };
  pulseRing ??= markShared(new THREE.RingGeometry(0.84, 1.0, 40));
  return {
    beatWidth: chapter.meta.baseSpeed * (60 / chapter.meta.bpm),
    era: skin,
    chapterId: chapter.meta.id,
    palette: ERA_THEMES[skin].palette,
    tex: textures,
    features: chapter.features,
    pulseRingGeom: pulseRing,
    causticKnotKeys: collectCausticKnotKeys(chapter.items)
  };
}

export interface BuiltChapter {
  chapter: CompiledChapter;
  ctx: ItemBuildContext;
  group: THREE.Group;
  visuals: ItemVisual[];
}

/**
 * Builds every item of chapter `chapterEra` in skin `skin`. `onItem` runs right before each item's build
 * (e.g. to note the global id counters).
 */
export function buildChapterVisuals(
  chapterEra: EraId,
  skin: EraId,
  onItem?: (index: number) => void,
  chapter: CompiledChapter = compileChapter(chapterEra)
): BuiltChapter {
  const ctx = itemBuildContext(chapter, skin);
  const group = new THREE.Group();
  const visuals: ItemVisual[] = [];
  chapter.items.forEach((item, i) => {
    onItem?.(i);
    visuals.push(buildItemVisual(item, ctx, group));
  });
  return { chapter, ctx, group, visuals };
}
