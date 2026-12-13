/**
 * Headless chapter simulator.
 *
 *   npm run sim -- <era id 0-7 | slug> [--trace] [--quiet] [--route <name>]   (e.g. `-- 7` or `-- palimpsest`)
 *
 * Builds the chapter, steps PhysicsEngine at 120 Hz with the scripted route from
 * scripts/routes/<slug>.ts (or scripts/routes/<name>.ts with --route), and prints PASS / FAIL.
 */
import { compileChapter } from '../src/chapters';
import type { EraId } from '../src/core/types';
import type { RouteStep } from './routes/types';
import { formatResult, runSim } from './sim-core';
import { ROUTE_SLUGS, lookupRoute } from './routes';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const trace = args.includes('--trace');
  const quiet = args.includes('--quiet');
  const routeIdx = args.indexOf('--route');
  const routeName = routeIdx >= 0 ? args[routeIdx + 1] : undefined;
  const positional = args.filter((a, i) => !a.startsWith('--') && (routeIdx < 0 || i !== routeIdx + 1));
  const info = positional[0] === undefined ? undefined : lookupRoute(positional[0]);
  if (!info) {
    console.error(`usage: npm run sim -- <era id 0-7 | ${ROUTE_SLUGS.join(' | ')}> [--trace] [--quiet] [--route <name>]`);
    process.exit(2);
  }
  const n = info.era;

  const name = routeName ?? info.slug;
  // Any scripts/routes/<name>.ts is allowed with --route (experimental routes); reject the non-route modules.
  if (!/^[a-z0-9-]+$/.test(name) || name === 'index' || name === 'types' || name === 'all') {
    console.error(`invalid route name "${name}"`);
    process.exit(2);
  }
  let route: RouteStep[];
  try {
    // esbuild bundles every scripts/routes/*.ts matching this pattern (including index.ts, types.ts and
    // all.ts, which export no `route`; those names are rejected above and `mod.route` is checked below).
    const mod = (await import(`./routes/${name}.ts`)) as { route?: RouteStep[] };
    if (!mod.route) throw new Error('no route export');
    route = mod.route;
  } catch {
    console.error(`no route module scripts/routes/${name}.ts (re-run npm run sim after adding it)`);
    process.exit(2);
  }

  const chapter = compileChapter(n as EraId);
  console.log(
    `SIM ${info.slug} (ch ${info.chapter}, era ${n}) "${chapter.meta.title}"  ${chapter.meta.bpm} BPM  ${chapter.meta.baseSpeed} u/s  ` +
      `${chapter.totalBeats} beats  route ${name} (${route.length} inputs)`
  );
  const result = runSim(chapter, route, { trace, verbose: !quiet });
  console.log(formatResult(result));
  process.exit(result.pass ? 0 : 1);
}

void main();
