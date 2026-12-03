/** One scripted input for the headless simulator (scripts/sim-chapter.ts). */
export interface RouteStep {
  /** Beat at which the press happens (applied on the first 120 Hz step reaching this beat). */
  beat: number;
  /**
   * 'jump' = primary (Space / Left-Click),
   * 'secondary' = secondary (Shift / S / E / Right-Click; toggles lanes in Ch III Z-corridor,
   * holds Photon Frame in Ch V, flips Quantum Phase in Ch VI).
   */
  action: 'jump' | 'secondary';
  /** Beats to keep the button held (wave form). Default: held for 1 frame. */
  hold?: number;
}
