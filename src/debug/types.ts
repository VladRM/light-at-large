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
  /** The visual era (skin) being drawn: the Advanced Studio override, else the chapter's own era. */
  visualEra(): EraId;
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
  /**
   * Measures the live game for `seconds` (default 2.5): CPU and GPU time per frame, rAF frame gap, draw calls and
   * triangles per frame, live GPU resources. Logs a console.table and resolves with the numbers (docs/PERFORMANCE.md).
   */
  perf(seconds?: number): Promise<PerfResult>;
}

/** Mean and 95th percentile of a per-frame series. */
export interface PerfStat {
  mean: number;
  p95: number;
  max: number;
}

/** What `__lal.perf()` measured. Times are milliseconds per frame. */
export interface PerfResult {
  /** e.g. 'CHAPTER IV · THE RETINA'. */
  chapter: string;
  era: EraId;
  visualEra: EraId;
  uiState: string;
  seconds: number;
  frames: number;
  /** Mean frames per second over the window (from the rAF timestamps). */
  fps: number;
  /** Gap between consecutive rAF timestamps. */
  frameGapMs: PerfStat;
  /** Main-thread time of the app's frame work (input, sim, scene render calls, HUD). */
  cpuMs: PerfStat;
  /** GPU time of the frame's GL work (EXT_disjoint_timer_query_webgl2); null when the extension is missing. */
  gpuMs: PerfStat | null;
  /** GPU samples kept, and those dropped as disjoint or still pending when the run ended. */
  gpuSamples: number;
  gpuDropped: number;
  /** Per frame: every render() call of the frame summed (world, overlays, post passes). */
  drawCalls: PerfStat;
  triangles: PerfStat;
  programs: number;
  geometries: number;
  textures: number;
  /** Drawing-buffer size, e.g. '3200x1800', and devicePixelRatio. */
  canvas: string;
  dpr: number;
  /** Unmasked GPU renderer string when the browser exposes it. */
  gpu: string;
  /** Chrome only (performance.memory). */
  jsHeapMB: number | null;
  /** Set when the page was hidden during the run or frames came over 34 ms apart (throttled rAF skews the numbers). */
  warning: string | null;
}

/** The hooks main.ts calls each frame. */
export interface DebugHooks {
  /** Sim dt for this frame: 0 while paused, one fixed step when single-stepping, else rawDt × timescale. */
  simDt(rawDt: number): number;
  /** After the fixed-step loop of a playing frame: the events emitted and the number of steps run. */
  onSteps(events: readonly SimEvent[], steps: number): void;
  /** Once per frame, just before the scene renders. */
  onFrame(rawDt: number): void;
  /** First thing in each frame (`now`: the rAF timestamp); pairs with endFrame. Used by `perf()`. */
  beginFrame(now: number): void;
  /** Last thing in each frame, just before the next requestAnimationFrame. */
  endFrame(): void;
  readonly console: DebugConsoleApi;
}
