/**
 * Headless chapter simulator.
 *
 *   npm run sim -- <chapter 1-6> [--trace] [--quiet] [--route <name>]
 *
 * Builds the chapter, steps PhysicsEngine at 120 Hz with the scripted route from
 * scripts/routes/ch<N>.ts (or scripts/routes/<name>.ts with --route), and prints PASS / FAIL.
 */
import { compileChapter } from '../src/chapters';
import type { EraId } from '../src/core/types';
import type { RouteStep } from './routes/types';
import { formatResult, runSim } from './sim-core';

declare const process: { argv: string[]; exit(code: number): never };

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const trace = args.includes('--trace');
  const quiet = args.includes('--quiet');
  const routeIdx = args.indexOf('--route');
  const routeName = routeIdx >= 0 ? args[routeIdx + 1] : undefined;
  const positional = args.filter((a, i) => !a.startsWith('--') && (routeIdx < 0 || i !== routeIdx + 1));
  const n = Number(positional[0]);
  if (!(n >= 1 && n <= 6)) {
    console.error('usage: npm run sim -- <chapter 1-6> [--trace] [--quiet] [--route <name>]');
    process.exit(2);
  }

  const name = routeName ?? `ch${n}`;
  let route: RouteStep[];
  try {
    // esbuild bundles every scripts/routes/*.ts matching this pattern
    const mod = (await import(`./routes/${name}.ts`)) as { route: RouteStep[] };
    route = mod.route;
  } catch {
    console.error(`no route module scripts/routes/${name}.ts (re-run npm run sim after adding it)`);
    process.exit(2);
  }

  const chapter = compileChapter(n as EraId);
  console.log(
    `SIM chapter ${n} "${chapter.meta.title}"  ${chapter.meta.bpm} BPM  ${chapter.meta.baseSpeed} u/s  ` +
      `${chapter.totalBeats} beats  route ${name} (${route.length} inputs)`
  );
  const result = runSim(chapter, route, { trace, verbose: !quiet });
  console.log(formatResult(result));
  process.exit(result.pass ? 0 : 1);
}

void main();
