/**
 * Runs every chapter's reference route (scripts/routes/<slug>.ts) through the headless simulator.
 *
 *   npm run sim:all
 *
 * Prints one PASS / FAIL line per chapter and exits non-zero if any chapter fails.
 */
import { CAMPAIGN, compileChapter } from '../src/chapters';
import { formatResult, runSim } from './sim-core';
import { ROUTE_BY_ERA } from './routes';
import { ROUTES } from './routes/all';

let failed = 0;
for (const n of CAMPAIGN) {
  const route = ROUTES[n];
  const chapter = compileChapter(n);
  const result = runSim(chapter, route, { verbose: false, log: () => {} });
  if (!result.pass) failed++;
  const title = `${ROUTE_BY_ERA[n].slug} (ch ${ROUTE_BY_ERA[n].chapter}, era ${n})`.padEnd(32);
  console.log(`${title} ${formatResult(result).replace(/\n/g, '\n' + ' '.repeat(33))}`);
}
if (failed) console.error(`\n${failed} chapter route(s) FAILED`);
process.exit(failed ? 1 : 0);
