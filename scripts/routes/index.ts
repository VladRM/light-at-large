/**
 * Single source of truth for era id <-> route slug. Route files are scripts/routes/<slug>.ts and
 * their golden snapshots tests/__snapshots__/<slug>.events.txt. Data only: it imports no route
 * modules, so it is safe to load from the app, the CLIs and the tests.
 */
import type { EraId } from '../../src/core/types';

export interface RouteInfo {
  readonly era: EraId;
  readonly slug: string;
  /** Campaign chapter number (1-8) as shown to players. */
  readonly chapter: number;
}

/** Keyed by era id (which does not match the campaign number). Listed in campaign order. */
export const ROUTE_BY_ERA: Readonly<Record<EraId, RouteInfo>> = {
  1: { era: 1, slug: 'pinhole', chapter: 1 },
  2: { era: 2, slug: 'duality', chapter: 2 },
  3: { era: 3, slug: 'interface', chapter: 3 },
  4: { era: 4, slug: 'retina', chapter: 4 },
  7: { era: 7, slug: 'palimpsest', chapter: 5 },
  5: { era: 5, slug: 'veil', chapter: 6 },
  0: { era: 0, slug: 'afterimage', chapter: 7 },
  6: { era: 6, slug: 'mind-at-large', chapter: 8 }
};

export const ROUTE_SLUGS: readonly string[] = Object.values(ROUTE_BY_ERA).map((r) => r.slug);

export const routeSlug = (era: EraId): string => ROUTE_BY_ERA[era].slug;

export const snapshotName = (era: EraId): string => `${routeSlug(era)}.events.txt`;

/** Resolves an era id (number or numeric string) or a slug to its route info; undefined if unknown. */
export function lookupRoute(key: string | number): RouteInfo | undefined {
  const s = String(key).trim().toLowerCase();
  return Object.values(ROUTE_BY_ERA).find((r) => r.slug === s || String(r.era) === s);
}

/** "5 (veil)" style label for messages. */
export const routeLabel = (era: EraId): string => `${era} (${routeSlug(era)})`;
