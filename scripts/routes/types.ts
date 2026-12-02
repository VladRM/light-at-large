/** One scripted input for the headless simulator (scripts/sim-chapter.ts). */
export interface RouteStep {
  /** Beat at which the press happens (applied on the first 120 Hz step reaching this beat). */
  beat: number;
  /**
   * 'jump' = primary (Space), 'secondary' = secondary (Shift / S / right-click),
   * 'left' / 'right' = Z-corridor lane switch (A / D, one-step press; `hold` is ignored).
   */
  action: 'jump' | 'secondary' | 'left' | 'right';
  /** Beats to keep the button held (wave form). Default: held for 1 frame. */
  hold?: number;
}
