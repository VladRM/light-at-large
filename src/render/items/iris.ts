import { RetinaAperture } from '../RetinaAperture';
import type { LevelItem } from '../../core/types';
import { itemLayout } from './common';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

function buildIris(item: LevelItem & { kind: 'iris_gate' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, zPos } = itemLayout(item, ctx.era);
  // Ch IV monumental photonic aperture (see RetinaAperture): opening = getIrisOpening, centred on getItemY.
  const aperture = new RetinaAperture(item, cx, zPos);
  return { mesh: aperture.root, iris: aperture };
}

/** Ch IV & Ch V photonic aperture: animate (on veilTime in Ch V so SHIFT freezes the Eye open!) and gather focus/flare. */
function updateIris(v: ItemVisual, f: ItemFrameContext): void {
  const ap = v.iris!;
  const irisTime = f.features.veil ? f.hero.veilTime : f.musicTime;
  ap.update(f.dt, f.time, irisTime, f.bpm, f.baseSpeed * f.secPerBeat, f.hero.x, f.fade,
    f.features.veil && f.hero.chronoActive);
  const out = f.out;
  if (ap.focus > out.irisFocus) {
    out.irisFocus = ap.focus;
    out.irisFocusPos.copy(ap.centre);
  }
  if (ap.flare > out.irisFlare) {
    out.irisFlare = ap.flare;
    out.irisFlarePos.copy(ap.centre);
  }
}

export const iris: ItemVisualModule<'iris_gate'> = { build: buildIris, update: updateIris };
