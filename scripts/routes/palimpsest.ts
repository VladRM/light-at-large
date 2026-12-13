import type { RouteStep } from './types';

// The first phrase is free. The next two form the upper voice of the duet. Pairs ~1.55 beats
// apart are linked jumps (landing to takeoff). Each gold band gets one SHIFT; the third is in
// mid-air. After the Overclock gate (jump on 112) the hero runs 24% faster than the beat.
export const route: RouteStep[] = [
  { beat: 5, action: 'jump' }, { beat: 8, action: 'jump' },
  { beat: 24, action: 'jump' }, { beat: 26, action: 'jump' }, { beat: 28, action: 'jump' },
  { beat: 33.4, action: 'jump' }, { beat: 34.95, action: 'jump' },
  { beat: 38.3, action: 'jump' }, { beat: 39.85, action: 'jump' },
  { beat: 47, action: 'jump' }, { beat: 52, action: 'jump' },
  { beat: 55.6, action: 'jump' }, { beat: 56.5, action: 'jump' }, { beat: 59.4, action: 'jump' },
  { beat: 62.3, action: 'jump' }, { beat: 63.85, action: 'jump' },
  { beat: 66.7, action: 'jump' }, { beat: 68.25, action: 'jump' }, { beat: 70.3, action: 'jump' },
  { beat: 78.85, action: 'jump' }, { beat: 80.45, action: 'jump' }, { beat: 87.1, action: 'jump' },
  { beat: 96.5, action: 'jump' }, { beat: 98.3, action: 'jump' }, { beat: 99.9, action: 'secondary' },
  { beat: 101.6, action: 'jump' }, { beat: 103.15, action: 'jump' }, { beat: 104.9, action: 'secondary' },
  { beat: 107, action: 'jump' }, { beat: 108.55, action: 'jump' }, { beat: 109.5, action: 'secondary' },
  { beat: 110.1, action: 'jump' },
  { beat: 112, action: 'jump' },
  { beat: 114.5, action: 'jump' }, { beat: 116.5, action: 'jump' },
  { beat: 119, action: 'jump' }, { beat: 120.75, action: 'jump' }, { beat: 122.5, action: 'jump' },
  { beat: 124.05, action: 'jump' }, { beat: 125.6, action: 'jump' }
];
