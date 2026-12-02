import * as THREE from 'three';
import type { LevelItem } from '../../core/types';
import { itemLayout } from './common';
import type { BuiltItem, ItemBuildContext, ItemVisualModule } from './types';

function buildVeil(item: LevelItem & { kind: 'veil_beam' | 'veil_pillar' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const col = item.kind === 'veil_beam' ? 0xff4488 : 0xffaa44;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(item.w, item.h, 1.05),
    new THREE.MeshBasicMaterial({ color: col })
  );
  m.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(item.w + 0.24, item.h + 0.24, 1.3),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.26 })
    )
  );
  m.position.set(cx, cy, zPos);
  return { mesh: m };
}

export const veil: ItemVisualModule<'veil_beam' | 'veil_pillar'> = { build: buildVeil };
