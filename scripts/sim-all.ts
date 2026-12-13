/**
 * Runs every chapter's reference route (scripts/routes/ch<N>.ts) through the headless simulator.
 *
 *   npm run sim:all
 *
 * Prints one PASS / FAIL line per chapter and exits non-zero if any chapter fails.
 */
import { CAMPAIGN, compileChapter } from '../src/chapters';
import type { EraId } from '../src/core/types';
import type { RouteStep } from './routes/types';
import { formatResult, runSim } from './sim-core';
import { route as ch0 } from './routes/ch0';
import { route as ch1 } from './routes/ch1';
import { route as ch2 } from './routes/ch2';
import { route as ch3 } from './routes/ch3';
import { route as ch4 } from './routes/ch4';
import { route as ch5 } from './routes/ch5';
import { route as ch6 } from './routes/ch6';
import { route as ch7 } from './routes/ch7';

const ROUTES: Record<EraId, RouteStep[]> = { 0: ch0, 1: ch1, 2: ch2, 3: ch3, 4: ch4, 5: ch5, 6: ch6, 7: ch7 };

let failed = 0;
for (const n of CAMPAIGN) {
  const route = ROUTES[n];
  const chapter = compileChapter(n);
  const result = runSim(chapter, route, { verbose: false, log: () => {} });
  if (!result.pass) failed++;
  const title = `ch${n} ${chapter.meta.title}`.padEnd(20);
  console.log(`${title} ${formatResult(result).replace(/\n/g, '\n' + ' '.repeat(21))}`);
}
if (failed) console.error(`\n${failed} chapter route(s) FAILED`);
process.exit(failed ? 1 : 0);
