import type { EraId, LevelItem } from '../../../core/types';
import { GATE_COLORS } from '../../theme';
import { OVERCLOCK_STYLE } from '../eraParams';

/** Doorway rings are drawn this wide in their own plane (the portal frame's `sx`). */
export const DOORWAY_SX = 0.78;
/** Portal frame radius of a doorway, as a fraction of its ring height (just outside the inner ring). */
export const DOORWAY_PORTAL_R = 0.42;

export function twinModeColor(delayBeats: number): number {
  // echo -> rose, lead -> white-gold, sync -> gold
  return delayBeats > 0 ? 0xff7eb6 : delayBeats < 0 ? 0xfff0c8 : 0xffc84a;
}

/** The gate's colour in a skin (its portal frame's `color` unless the family overrides it). */
export function gateColor(item: LevelItem, era: EraId): number {
  if (era === 1) return 0xffffff;
  if (era === 7 && item.gateKind === 'chapter_aperture') return 0xb08747;
  if (item.gateKind === 'overclock') return OVERCLOCK_STYLE[era].color;
  if (item.gateKind === 'twin_shift' || item.gateKind === 'mirror_sync') {
    return twinModeColor(item.twinDelay ?? (item.gateKind === 'mirror_sync' ? 1 : 0));
  }
  return GATE_COLORS[item.gateKind ?? 'chapter_aperture'];
}
