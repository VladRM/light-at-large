/** Every committed reference route keyed by era id (static imports; see index.ts for the slug map). */
import type { EraId } from '../../src/core/types';
import type { RouteStep } from './types';
import { route as pinhole } from './pinhole';
import { route as duality } from './duality';
import { route as iface } from './interface';
import { route as retina } from './retina';
import { route as palimpsest } from './palimpsest';
import { route as veil } from './veil';
import { route as afterimage } from './afterimage';
import { route as mindAtLarge } from './mind-at-large';

export const ROUTES: Record<EraId, RouteStep[]> = {
  0: afterimage,
  1: pinhole,
  2: duality,
  3: iface,
  4: retina,
  5: veil,
  6: mindAtLarge,
  7: palimpsest
};
