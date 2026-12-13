/**
 * Brute-force route finder for the headless simulator (dev tool, not part of CI).
 *
 *   npm run route-search -- <chapter 0-7> [--beam 24] [--grid 0.5] [--window 6] [--levels 60] [--from <route>]
 *     [--holds 0,0.5,1] [--sec-holds 0,2] [--no-secondary] [--focus <fromBeat>,<toBeat>] [--qualia-weight 25]
 *
 * Beam search over appended inputs: run the route, look at where the hero dies, try adding one
 * input (tap / hold, jump / secondary) on the beat grid shortly before that point, keep the best
 * K routes by (pass, qualia, progress). Prints the best route as a RouteStep[] literal to paste into
 * scripts/routes/<slug>.ts (then hand-tidy and comment it).
 */
import { compileChapter } from '../src/chapters';
import type { EraId } from '../src/core/types';
import type { RouteStep } from './routes/types';
import { ROUTE_SLUGS, lookupRoute } from './routes';
import { runSim, type SimResult } from './sim-core';

interface Node {
  route: RouteStep[];
  result: SimResult;
  score: number;
  parent: string;
}

let qualiaWeight = 25;
const JUMP_HOLDS = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3];
const SECONDARY_HOLDS = [0, 0.5, 1, 2, 3, 4];

function argList(args: string[], name: string, def: number[]): number[] {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1].split(',').map(Number) : def;
}

function argNum(args: string[], name: string, def: number): number {
  const i = args.indexOf(name);
  return i >= 0 ? Number(args[i + 1]) : def;
}

function key(route: RouteStep[]): string {
  return route.map((s) => `${s.beat}${s.action[0]}${s.hold ?? 0}`).join(',');
}

function score(r: SimResult, route: RouteStep[]): number {
  const offGrid = route.filter((s) => s.beat * 2 !== Math.round(s.beat * 2)).length;
  const held = route.reduce((sum, s) => sum + (s.hold ?? 0), 0);
  return (r.pass ? 1e4 : 0) + r.qualia * qualiaWeight + r.beat - route.length * 0.02 - offGrid * 0.05 - held * 0.03;
}

function fmt(route: RouteStep[]): string {
  const lines = route.map((s) => {
    const hold = s.hold ? `, hold: ${s.hold}` : '';
    return `  { beat: ${s.beat}, action: '${s.action}'${hold} },`;
  });
  return `[\n${lines.join('\n')}\n]`;
}

/** True when args[i] is the value of a preceding `--flag` (so it is not the positional chapter). */
const isFlagValue = (args: string[], i: number): boolean => i > 0 && args[i - 1].startsWith('--') && args[i - 1] !== '--no-secondary';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const info = lookupRoute(args.find((a, i) => !a.startsWith('--') && !isFlagValue(args, i)) ?? '');
  if (!info) {
    console.error(`usage: npm run route-search -- <era id 0-7 | ${ROUTE_SLUGS.join(' | ')}> [--beam K] [--grid G] [--window W] [--levels L] [--from <era id | slug>]`);
    process.exit(2);
  }
  const n = info.era;
  const beam = argNum(args, '--beam', 24);
  qualiaWeight = argNum(args, '--qualia-weight', 25);
  const grid = argNum(args, '--grid', 0.5);
  const window = argNum(args, '--window', 6);
  const levels = argNum(args, '--levels', 60);
  const fromIdx = args.indexOf('--from');
  // --focus a,b: only insert / drop inputs in beats [a, b] (e.g. to hunt a missed qualia)
  const focusArg = argList(args, '--focus', []);
  const focus = focusArg.length === 2 ? (focusArg as [number, number]) : null;
  const jumpHolds = argList(args, '--holds', JUMP_HOLDS);
  const secondaryHolds = args.includes('--no-secondary') ? [] : argList(args, '--sec-holds', SECONDARY_HOLDS);

  const chapter = compileChapter(n as EraId);
  const quiet = { verbose: false, log: () => {} };
  const evalRoute = (route: RouteStep[], parent = ''): Node => {
    const result = runSim(chapter, route, quiet);
    return { route, result, score: score(result, route), parent };
  };

  let start: RouteStep[] = [];
  if (fromIdx >= 0) {
    const fromKey = args[fromIdx + 1] ?? '';
    // an era id / slug resolves through the map; any other name is an experimental route file
    const fromName = lookupRoute(fromKey)?.slug ?? fromKey;
    if (!/^[a-z0-9-]+$/.test(fromName) || fromName === 'index' || fromName === 'types' || fromName === 'all') {
      console.error(`invalid --from "${fromKey}"`);
      process.exit(2);
    }
    const mod = (await import(`./routes/${fromName}.ts`)) as { route?: RouteStep[] };
    if (!mod.route) {
      console.error(`no route module scripts/routes/${fromName}.ts`);
      process.exit(2);
    }
    start = mod.route;
  }

  let frontier: Node[] = [evalRoute(start)];
  const seen = new Set<string>([key(start)]);
  let best = frontier[0];
  let sims = 0;
  const t0 = Date.now();

  for (let level = 0; level < levels; level++) {
    const children: Node[] = [];
    for (const node of frontier) {
      if (node.result.pass && node.result.qualia === chapter.totalQualia) continue;
      const end = focus ? focus[1] : node.result.pass ? chapter.totalBeats : node.result.beat;
      const from = focus ? focus[0] : Math.max(0, Math.ceil((end - window) / grid) * grid);
      const tryRoute = (route: RouteStep[]): void => {
        const k = key(route);
        if (seen.has(k)) return;
        seen.add(k);
        sims++;
        children.push(evalRoute(route, key(node.route)));
      };
      // moves: insert one input on the grid in [end - window, end] …
      for (let b = from; b <= end + 1e-9; b += grid) {
        const beat = Math.round(b * 1000) / 1000;
        const actions: RouteStep[] = jumpHolds.map((h) => ({ beat, action: 'jump' as const, ...(h ? { hold: h } : {}) }));
        for (const h of secondaryHolds) actions.push({ beat, action: 'secondary', ...(h ? { hold: h } : {}) });
        for (const step of actions) tryRoute([...node.route, step].sort((a, c) => a.beat - c.beat));
      }
      // … or drop one input inside that window
      node.route.forEach((s, i) => {
        if (s.beat >= from && s.beat <= end) tryRoute(node.route.filter((_, j) => j !== i));
      });
    }
    if (!children.length) break;
    children.push(...frontier); // elitism: a parent survives if all its children are worse
    children.sort((a, b) => b.score - a.score);
    // keep diversity: at most 3 children sharing the same parent prefix
    const kept: Node[] = [];
    const perParent = new Map<string, number>();
    for (const c of children) {
      const p = c.parent;
      const cnt = perParent.get(p) ?? 0;
      if (cnt >= 3) continue;
      perParent.set(p, cnt + 1);
      kept.push(c);
      if (kept.length >= beam) break;
    }
    frontier = kept;
    if (frontier[0].score > best.score) best = frontier[0];
    const r = best.result;
    console.error(
      `level ${level}: best ${r.pass ? 'PASS' : 'fail'} beat ${r.beat.toFixed(2)} qualia ${r.qualia}/${r.totalQualia} ` +
        `(${best.route.length} inputs, ${sims} sims, ${((Date.now() - t0) / 1000).toFixed(1)}s)`
    );
    if (r.pass && r.qualia === chapter.totalQualia) break;
  }

  console.log(`// best: ${best.result.pass ? 'PASS' : 'FAIL'} qualia ${best.result.qualia}/${best.result.totalQualia} beat ${best.result.beat.toFixed(2)}`);
  console.log(fmt(best.route));
}

void main();
