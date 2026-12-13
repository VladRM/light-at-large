import type { RouteStep } from './types';

export const route: RouteStep[] = [
  ...[
    4, 8, 11, 13, 16, 19, // 16 is optional, pays out twice
    25, 28, 30, 33, 36,
    42, 45, 47, 50, 53, 56,
    61, 63, 65, 68
  ].map(beat => ({ beat, action: 'jump' as const })),
  { beat: 71, action: 'jump', hold: 0.9 },
  { beat: 76, action: 'jump', hold: 1 },
  { beat: 80, action: 'jump', hold: 0.58 },
  { beat: 85.25, action: 'jump', hold: 1 },
  { beat: 89, action: 'jump', hold: 0.9 },
  { beat: 93, action: 'jump', hold: 1.08 },
  { beat: 97, action: 'jump', hold: 0.65 },
  { beat: 101.25, action: 'jump', hold: 1 }
];
