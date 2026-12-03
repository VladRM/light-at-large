import type { ItemKind } from '../../core/types';
import { capacitor } from './capacitor';
import { corridor } from './corridor';
import { gate } from './gate';
import { hazard } from './hazard';
import { iris } from './iris';
import { qualia } from './qualia';
import { relay } from './relay';
import { substrate } from './substrate';
import { twinCue } from './twinCue';
import type { ItemVisualModule } from './types';
import {
  clockBeamVisual,
  eventHorizonVisual,
  orbitalBridgeVisual,
  surrenderWallVisual,
  veil,
  veilShutterVisual
} from './veil';

/**
 * Item kind -> its visual module (build + per-frame update). Adding a kind to ItemKind without an entry here
 * is a compile error.
 */
export const ITEM_VISUALS = {
  substrate,
  hazard,
  capacitor,
  relay,
  qualia,
  gate,
  corridor_obstacle: corridor,
  iris_gate: iris,
  twin_cue: twinCue,
  veil_beam: veil,
  veil_pillar: veil,
  veil_shutter: veilShutterVisual,
  clock_beam: clockBeamVisual,
  orbital_bridge: orbitalBridgeVisual,
  surrender_wall: surrenderWallVisual,
  event_horizon: eventHorizonVisual
} satisfies { [K in ItemKind]: ItemVisualModule<K> };

/** The module of a kind, widened for dispatch on a runtime `item.kind`. */
export function itemVisualModule(kind: ItemKind): ItemVisualModule {
  return ITEM_VISUALS[kind];
}
