import type { LevelItem, LightBridgeItem, OrbitalBridgeItem } from './types';

/**
 * Checked narrowing of a LevelItem to its per-kind shape. The builder always produces the full shape, so these only
 * throw on a hand-made, malformed item; they never allocate.
 */
export function asLightBridge(item: LevelItem): LightBridgeItem {
  if (item.kind !== 'light_bridge' || item.recording === undefined) {
    throw new Error(`item #${item.id} (${item.kind}) is not a light_bridge with a recording`);
  }
  return item as LightBridgeItem;
}

export function asOrbitalBridge(item: LevelItem): OrbitalBridgeItem {
  if (
    item.kind !== 'orbital_bridge' ||
    item.veilAmpY === undefined ||
    item.veilAmpX === undefined ||
    item.veilPeriodBeats === undefined ||
    item.veilPhaseBeats === undefined
  ) {
    throw new Error(`item #${item.id} (${item.kind}) is not a fully specified orbital_bridge`);
  }
  return item as OrbitalBridgeItem;
}
