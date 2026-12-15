/**
 * Chapter VIII Grand Finale audio cues, by finale progress u = t / dur (0..1). Cue 0 ('align') fires at the start (or,
 * if the audio was not running yet, while the hero still flies in: u < FINALE_ALIGN_UNTIL). The other cues fire once
 * u has passed `at`; a finale previewed from the middle (`?finale=u`) skips the cues it starts after.
 * One comparison everywhere: a cue is past when `u > at` (finaleCuePast).
 */
export type FinaleStage = 'align' | 'implode' | 'ping' | 'awaken';

export interface FinaleCue {
  /** Value of the finale state's `cue` once this cue has fired. */
  cue: number;
  at: number;
  stage: Exclude<FinaleStage, 'align'>;
}

export const FINALE_CUES: readonly FinaleCue[] = [
  // Stage 2: Reverse Big Bang implosion (the portal releases, flash + shake).
  { cue: 1, at: 0.19, stage: 'implode' },
  // The lone 1974 ping in the silence.
  { cue: 2, at: 0.53, stage: 'ping' },
  // Stage 3: the D-Major 9th choir.
  { cue: 3, at: 0.59, stage: 'awaken' }
];

/** The hero's fly-in into the Origin Core lasts this share of the finale; the align cue may still fire meanwhile. */
export const FINALE_ALIGN_UNTIL = 0.18;

export function finaleCuePast(u: number, cue: FinaleCue): boolean {
  return u > cue.at;
}

/** The highest cue already past at progress u (-1: none). */
export function finaleCuesPastAt(u: number): number {
  let cue = -1;
  for (const c of FINALE_CUES) if (finaleCuePast(u, c)) cue = c.cue;
  return cue;
}

/** The next cue to fire after `cue` (the finale state's value), or null once the last one has fired. */
export function nextFinaleCue(cue: number): FinaleCue | null {
  return FINALE_CUES[Math.max(0, cue)] ?? null;
}
