/**
 * DEV-only frame profiler behind `__lal.perf(seconds)` (see docs/PERFORMANCE.md).
 *
 * The app calls beginFrame / endFrame around its whole frame (src/main.ts `loop`); while a run is active they record:
 * - the rAF frame gap (from the rAF timestamps),
 * - the main-thread time of the frame's work (performance.now() between the two hooks),
 * - the GPU time of every GL command issued in between, with one EXT_disjoint_timer_query_webgl2 TIME_ELAPSED query
 *   per frame (results arrive a few frames later; disjoint results are dropped),
 * - draw calls and triangles per frame: three resets `renderer.info` on every render() call and a frame has several
 *   (world, overlays, post passes), so `info.autoReset` is turned off for the run and info is reset once per frame.
 * Outside a run both hooks return at once. A run restores `info.autoReset` and deletes every query it created.
 */
import type * as THREE from 'three';
import type { DebugContext, PerfResult, PerfStat } from './types';

/** The parts of EXT_disjoint_timer_query_webgl2 used here (not in TypeScript's DOM lib). */
interface TimerQueryExt {
  readonly TIME_ELAPSED_EXT: number;
  readonly GPU_DISJOINT_EXT: number;
}

interface Run {
  endAt: number;
  /** After the window closes: when to stop waiting for pending GPU results. */
  drainUntil: number;
  collecting: boolean;
  lastNow: number;
  frameStart: number;
  /** Query begun in beginFrame and not yet ended. */
  open: WebGLQuery | null;
  pending: WebGLQuery[];
  gaps: number[];
  cpu: number[];
  gpu: number[];
  gpuDropped: number;
  calls: number[];
  tris: number[];
  prevAutoReset: boolean;
  hiddenSeen: boolean;
  safety: number;
  resolve: (r: PerfResult) => void;
}

/** How long to keep polling for GPU results after the window closes. */
const DRAIN_MS = 600;

function stat(values: readonly number[]): PerfStat {
  if (values.length === 0) return { mean: 0, p95: 0, max: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  let sum = 0;
  for (const v of sorted) sum += v;
  return {
    mean: sum / sorted.length,
    p95: sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)],
    max: sorted[sorted.length - 1]
  };
}

const r2 = (n: number): number => Math.round(n * 100) / 100;
const fmt = (s: PerfStat | null): string => (s ? `${r2(s.mean)} · ${r2(s.p95)}` : 'n/a');

export class PerfProbe {
  private run: Run | null = null;
  private readonly gl: WebGL2RenderingContext;
  private readonly timer: TimerQueryExt | null;
  private readonly gpuName: string;

  constructor(private readonly ctx: DebugContext) {
    this.gl = ctx.scene.renderer.getContext() as WebGL2RenderingContext;
    this.timer = this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerQueryExt | null;
    const info = this.gl.getExtension('WEBGL_debug_renderer_info');
    this.gpuName = String(
      (info ? this.gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null) ?? this.gl.getParameter(this.gl.RENDERER)
    );
  }

  private get info(): THREE.WebGLInfo {
    return this.ctx.scene.renderer.info;
  }

  /** Starts a run of `seconds` (clamped to 0.25..30); resolves when the frames and their GPU results are in. */
  public measure(seconds = 2.5): Promise<PerfResult> {
    if (this.run) return Promise.reject(new Error('[perf] a measurement is already running'));
    const secs = Math.max(0.25, Math.min(30, Number.isFinite(seconds) ? seconds : 2.5));
    return new Promise<PerfResult>((resolve) => {
      const info = this.info;
      const now = performance.now();
      this.run = {
        endAt: now + secs * 1000,
        drainUntil: Infinity,
        collecting: true,
        lastNow: -1,
        frameStart: 0,
        open: null,
        pending: [],
        gaps: [],
        cpu: [],
        gpu: [],
        gpuDropped: 0,
        calls: [],
        tris: [],
        prevAutoReset: info.autoReset,
        hiddenSeen: document.hidden,
        // Finishes with whatever was collected if frames stop arriving (hidden tab, a loop that threw).
        safety: window.setTimeout(() => this.finish(), secs * 1000 + DRAIN_MS + 2000),
        resolve
      };
      info.autoReset = false;
      info.reset();
    });
  }

  public beginFrame(now: number): void {
    const run = this.run;
    if (!run || !run.collecting) return;
    if (run.lastNow >= 0) run.gaps.push(now - run.lastNow);
    run.lastNow = now;
    this.info.reset();
    if (this.timer) {
      // A frame that threw before endFrame left its query open: close it (its result is dropped with the others).
      if (run.open) this.endQuery(run);
      const q = this.gl.createQuery();
      if (q) {
        this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT, q);
        run.open = q;
      }
    }
    run.frameStart = performance.now();
  }

  public endFrame(): void {
    const run = this.run;
    if (!run) return;
    if (run.collecting && run.lastNow >= 0) {
      run.cpu.push(performance.now() - run.frameStart);
      this.endQuery(run);
      run.calls.push(this.info.render.calls);
      run.tris.push(this.info.render.triangles);
      if (document.hidden) run.hiddenSeen = true;
      if (performance.now() >= run.endAt) {
        run.collecting = false;
        run.drainUntil = performance.now() + DRAIN_MS;
      }
    }
    this.poll(run);
    if (!run.collecting && (run.pending.length === 0 || performance.now() >= run.drainUntil)) this.finish();
  }

  private endQuery(run: Run): void {
    if (!run.open || !this.timer) return;
    this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);
    run.pending.push(run.open);
    run.open = null;
  }

  /** Collects the finished GPU queries (in order: a later query can't finish before an earlier one). */
  private poll(run: Run): void {
    const { gl, timer } = this;
    if (!timer || run.pending.length === 0) return;
    // GPU_DISJOINT_EXT is cleared on read: if set, every result that completed meanwhile is unreliable.
    const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT) as boolean;
    let done = 0;
    for (const q of run.pending) {
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      if (disjoint) run.gpuDropped++;
      else run.gpu.push((gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6);
      gl.deleteQuery(q);
      done++;
    }
    if (done > 0) run.pending.splice(0, done);
  }

  private finish(): void {
    const run = this.run;
    if (!run) return;
    this.run = null;
    window.clearTimeout(run.safety);
    if (run.open && this.timer) {
      this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);
      this.gl.deleteQuery(run.open);
      run.gpuDropped++;
    }
    for (const q of run.pending) this.gl.deleteQuery(q);
    run.gpuDropped += run.pending.length;
    const info = this.info;
    info.autoReset = run.prevAutoReset;

    const ctx = this.ctx;
    const meta = ctx.chapter().meta;
    const canvas = ctx.scene.renderer.domElement;
    const gap = stat(run.gaps);
    const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    const warnings: string[] = [];
    if (run.hiddenSeen) warnings.push('page was hidden (rAF throttled)');
    else if (gap.mean > 34) warnings.push('frame gap over 34 ms: rAF throttled (background pane/tab?) or frames too heavy');
    if (run.cpu.length < 10) warnings.push(`only ${run.cpu.length} frames`);
    const result: PerfResult = {
      chapter: `${meta.chapterNum} · ${meta.title}`,
      era: ctx.era(),
      visualEra: ctx.visualEra(),
      uiState: ctx.uiState(),
      seconds: r2(run.gaps.reduce((a, b) => a + b, 0) / 1000),
      frames: run.cpu.length,
      fps: gap.mean > 0 ? r2(1000 / gap.mean) : 0,
      frameGapMs: gap,
      cpuMs: stat(run.cpu),
      gpuMs: this.timer && run.gpu.length > 0 ? stat(run.gpu) : null,
      gpuSamples: run.gpu.length,
      gpuDropped: run.gpuDropped,
      drawCalls: stat(run.calls),
      triangles: stat(run.tris),
      programs: info.programs?.length ?? 0,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      canvas: `${canvas.width}x${canvas.height}`,
      dpr: window.devicePixelRatio,
      gpu: this.gpuName,
      jsHeapMB: memory ? r2(memory.usedJSHeapSize / 1048576) : null,
      warning: warnings.length > 0 ? warnings.join('; ') : null
    };

    console.info(
      `[perf] ${result.chapter} (era ${result.era}, visual ${result.visualEra}, ${result.uiState}) — ` +
        `${result.frames} frames, ${result.canvas} @ DPR ${result.dpr}, ${result.gpu}` +
        (this.timer ? '' : ' — EXT_disjoint_timer_query_webgl2 unavailable: no GPU times')
    );
    console.table({
      'frame gap ms': { mean: r2(gap.mean), p95: r2(gap.p95), max: r2(gap.max) },
      'CPU ms': { mean: r2(result.cpuMs.mean), p95: r2(result.cpuMs.p95), max: r2(result.cpuMs.max) },
      'GPU ms': result.gpuMs
        ? { mean: r2(result.gpuMs.mean), p95: r2(result.gpuMs.p95), max: r2(result.gpuMs.max) }
        : { mean: NaN, p95: NaN, max: NaN },
      'draw calls': { mean: Math.round(result.drawCalls.mean), p95: result.drawCalls.p95, max: result.drawCalls.max },
      triangles: { mean: Math.round(result.triangles.mean), p95: result.triangles.p95, max: result.triangles.max }
    });
    console.info(
      `[perf] fps ${result.fps} · CPU ${fmt(result.cpuMs)} · GPU ${fmt(result.gpuMs)} (mean · p95 ms, ` +
        `${result.gpuSamples} samples, ${result.gpuDropped} dropped) · programs ${result.programs} · ` +
        `geometries ${result.geometries} · textures ${result.textures}` +
        (result.jsHeapMB !== null ? ` · heap ${result.jsHeapMB} MB` : '')
    );
    if (result.warning) console.warn(`[perf] ${result.warning}`);
    run.resolve(result);
  }
}
