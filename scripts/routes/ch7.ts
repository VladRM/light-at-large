import type { RouteStep } from './types';

// The first phrase is free. The next two form the upper voice of the duet.
export const route: RouteStep[] = [
  { beat: 5, action: 'jump' }, { beat: 8, action: 'jump' },
  { beat: 24, action: 'jump' }, { beat: 28, action: 'jump' },
  { beat: 36.4, action: 'jump' }, { beat: 40.85, action: 'jump' },
  { beat: 47, action: 'jump' }, { beat: 52, action: 'jump' },
  { beat: 56, action: 'jump' }, { beat: 58.75, action: 'jump' },
  { beat: 64.9, action: 'jump' }, { beat: 69.3, action: 'jump' },
  { beat: 79.15, action: 'jump' }, { beat: 87.3, action: 'jump' },
  { beat: 100, action: 'secondary' }, { beat: 103.7, action: 'jump' },
  { beat: 106, action: 'secondary' }, { beat: 109.5, action: 'jump' },
  { beat: 112, action: 'secondary' }, { beat: 127.25, action: 'jump' }
];
