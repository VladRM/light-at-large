/**
 * Contract between the app (src/main.ts) and the DEV-only debug tools (src/debug).
 * Type-only: main.ts imports these types, never the debug code itself (that is a dynamic import behind
 * `import.meta.env.DEV`, so production bundles do not contain it).
 */
import type { CompiledChapter, EraId, SimEvent } from '../core/types';
import type { PhysicsEngine } from '../core/PhysicsEngine';
import type { SceneManager } from '../render/SceneManager';

/** What the app exposes to the debug tools (read-mostly; closures so they always see the live values). */
export interface DebugContext {
  physics: PhysicsEngine;
  scene: SceneManager;
  /** The fixed physics step (seconds). */
  fixedDt: number;
  chapter(): CompiledChapter;
  era(): EraId;
  /** UiState name ('title', 'playing', …). */
  uiState(): string;
  /** In-page `?era=<current>&beat=B` fast-forward seek. */
  seek(beat: number): void;
}

/** Console API merged into `window.__lal` (DEV only). */
export interface DebugConsoleApi {
  physics: PhysicsEngine;
  scene: SceneManager;
  seek(beat: number): void;
  /** The last ~12 SimEvents (oldest first). */
  events(): SimEvent[];
  /** Toggles the hitbox overlay; returns the new visibility. */
  toggleHitboxes(): boolean;
  /** Toggles the sim pause; returns true when now paused. */
  togglePause(): boolean;
}

/** The hooks main.ts calls each frame. */
export interface DebugHooks {
  /** Sim dt for this frame: 0 while paused, one fixed step when single-stepping, else rawDt × timescale. */
  simDt(rawDt: number): number;
  /** After the fixed-step loop of a playing frame: the events emitted and the number of steps run. */
  onSteps(events: readonly SimEvent[], steps: number): void;
  /** Once per frame, just before the scene renders. */
  onFrame(rawDt: number): void;
  readonly console: DebugConsoleApi;
}
