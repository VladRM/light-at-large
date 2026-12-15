# Performance

Every chapter currently holds a steady 120 fps at 3200×1800 on the reference machine, with GPU headroom left. This page is how to keep it that way: the baseline, the budgets, the patterns the renderer already relies on, how to measure, and a checklist for rendering changes.

The rule of thumb: **measure before and after any change that touches rendering, on the same machine, with `__lal.perf()`**.

---

## 1. Baseline

Measured 2026-12-13 at commit `b48c941`: Apple M5 (ANGLE Metal), Chrome-based browser, 1600×900 CSS at DPR 2 (3200×1800 canvas), 120 Hz display, `?era=N&p=0.3&autoplay=1`, 300 frames each. Times are ms per frame.

| Chapter (`?era=`) | CPU mean | GPU mean · p95 | Draw calls | Triangles |
|---|---|---|---|---|
| I The Pinhole (1) | 0.8 | 1.7 · 3.5 | 35 | 1.3k |
| II Duality (2) | 0.8 | 1.3 · 3.4 | 71 | 1.4k |
| III The Interface (3) | 0.9 | 2.0 · 3.8 | 37 | 0.9k |
| IV The Retina (4) | 0.8 | 3.4 · 5.6 | 56 | 4.9k |
| V The Palimpsest (7) | 0.7 | 2.4 · 4.1 | 42 | 5.5k |
| VI The Veil (5) | 1.3 | 2.4 · 4.2 | 138 | 7.7k |
| VII The Afterimage (0) | 0.7 | 4.0 · 6.2 | 25 | 0.9k |
| VIII Mind at Large (6) | 0.9–1.4 | 5.1 · 7.3 | 20–70 | 4.8–7.8k |

`?era=` takes the era id, not the chapter number (campaign order: `CAMPAIGN` in `src/chapters/index.ts`). All chapters ran at 120 fps (frame gap mean 8.33 ms, p95 ≤ 9.3 ms). Live geometries (62–64) and textures (4–5) and the JS heap stayed flat across repeated chapter loads.

GPU time is the constraint; CPU is far from it. Integrated GPUs are roughly 4–5× slower than the reference, so the heaviest chapters (VIII, VII, IV) set the bar: 5 ms here is about 20–25 ms there.

## 2. Budgets

On the reference setup above:

| What | Budget |
|---|---|
| Frame rate | Steady 120 fps: frame gap mean 8.33 ms, p95 ≤ 9.5 ms |
| GPU per chapter | p95 ≤ 7.5 ms, mean ≤ 5.5 ms (Chapter VIII is already at the bar: anything added there must be paid for there) |
| GPU regression | No chapter's GPU mean rises by more than 15 % or 0.5 ms (whichever is larger) without a stated reason in the commit message |
| CPU per frame | mean ≤ 2 ms, p95 ≤ 3 ms |
| Draw calls | ≤ 150 per frame in any chapter; a new item kind costs a few draws per instance at most (repeated pieces are merged or instanced) |
| Triangles | ≤ 10k per frame (not the bottleneck today; pixels are) |
| Allocations | None per frame in `update` / `render` paths |
| Shader compiles | None during play: `programs` from `perf()` does not grow after a chapter has loaded |
| GPU memory | Geometry and texture counts return to the same value after reloading the same chapter |

## 3. Patterns the renderer already uses

Follow these; each names the code that shows how.

**Draw fewer, bigger things**
- **Merge static geometry per material.** Repeated static pieces become one geometry and one draw call: `bakeMerged` / `placed` in `src/render/mergeStatic.ts` (used by `RetinaEnvironment`, `items/corridor.ts`, `items/hazard/index.ts`, `items/veil.ts`, `OriginCathedral`). Pieces that must still move get their motion in the vertex shader instead of being separate objects: `src/render/items/hazard/splinterMerge.ts` (each caustic shard jolts about its own pivot; ~200 → ~70 draws in Ch VII).
- **Instance what repeats and moves.** `InstancedMesh` for particles (`ParticleSystem`), Ch VII traces and doorway ticks (`Afterimage.ts`, `items/gate/doorway.ts`), cathedral streaks (`OriginCathedral.ts`). Upload only the used range: `clearUpdateRanges()` + `addUpdateRange(0, n * 16)` in `ParticleSystem.update`.
- **One shared material plus a per-vertex attribute, not a material per item.** `src/render/items/retinaSlab.ts`: one `ShaderMaterial` per side of the glass for every slab, with per-item data in the `aEdge` attribute; `bakeMerged` can write a `color` attribute for the same purpose.
- **Hide what contributes nothing.** `TwinRenderer` hides the twin halo at zero opacity; Ch VII skips the Ch IV reflection clones.

**Animate on the GPU**
- **A few uniforms per frame, not per-mesh JS updates.** `RetinaEnvironment.update` sets a handful of uniforms; placement, wrapping and animation of pipes and motes run in the vertex shader. Shared materials update once per frame (`updateRetinaSlab` stamps `frameStamp`).
- **Reduced motion freezes time uniforms** rather than adding branches or alternate code paths: `updateRetinaSlab` (`uTime` / `uPulse` → 0), `RetinaEnvironment.update` (fixed still time/beat), the shared sky's `uTime` / `uBass` via the per-era `skyClock` in `ERA_RENDER` (`src/render/eraRender.ts`, applied in `SceneManager.updateSky`).

**Shade fewer pixels**
- **Coarse eras render at their grid size, not canvas size.** `PostPipeline.configureTargets`, driven by `ERA_RENDER[era].target` (`src/render/eraRender.ts`): era 1 renders the world at 2× `CRT_GRID`, era 2 at exactly `CHIP_GRID` (nearest filtering). Only the hero is drawn at canvas size over the chip raster (`HERO_OVERLAY_LAYER`, `renderHero`).
- **Glow once per frame at reduced size.** `PostPipeline.glowRt` is half the canvas (the CRT grid in era 1), shaded once and read by the composite with one tap; the pass is skipped where the era has no glow (era 2). Per-era radius / threshold / bass gain are `ERA_RENDER[era].glow` (`GlowParams`).
- **Soft sky layers at half resolution.** `SkySoftPass` (eras 5 and 6) and the Ch VII soft sky in `Afterimage.ts` (`AFTERIMAGE_SOFT_SCALE`) both render through `ReducedRenderTarget` (`src/render/ReducedRenderTarget.ts`) and shade the smooth fbm layers at half size and keep only thin lines and stars at full size.
- **Early-out in shaders where a block contributes nothing** (`mindStars` and the skipped instrument in `shaders/mind.glsl.ts`).
- **No canvas MSAA** (`antialias: false` in `SceneManager`): the canvas only receives the full-screen composite. DPR is capped at 2.

**Memory and hitches**
- **Era-specific render targets are created lazily and freed on leaving the era.** `PostPipeline.heroRt` (era 2 only), `ReducedRenderTarget` (created on first `render`, freed by `dispose`; used by `SkySoftPass` and `Afterimage`), `Afterimage.dispose` (called from `SceneManager.buildChapter` for the eras that don't use them).
- **Shared resources are flagged, chapter resources are freed.** `buildChapter` runs `disposeObject3D` on the previous chapter; caches that outlive a chapter are wrapped in `markShared` (`src/render/dispose.ts`) so they survive, e.g. the slab materials, the render-tear and fault geometries, `PulseFx` geometries, era textures.
- **Precompile at chapter build.** `PostPipeline.precompile` compiles every material of the scene, hidden objects included, so nothing compiles mid-play. Caveat: three keys lit programs on the light count, so it compiles a second time without the lights that live in toggled groups (the hero's light), and puts every light on `HERO_OVERLAY_LAYER` so the era-2 hero pass reuses the same programs. A new pass with its own scene needs its own `precompile` call (as the Ch VII sky and `SkySoftPass` have).

**No per-frame garbage**
- Reuse objects: the HUD snapshot (`hudSnap` in `src/app/LightAtLargeApp.ts`, filled in place by `fillHudSnapshot` in `src/app/hudSnapshot.ts`), scratch vectors/colours at module level (`_obj`, `_col` in `mergeStatic.ts`), `ParticleSystem.dummy`.
- Fixed-size typed arrays and ring buffers: `HeroRenderInterpolation` (`Float64Array` pose buffers), `PhosphorHistory` in `PhosphorAfterglow.ts` (no allocation after construction).
- Don't rewrite unchanged DOM: `HudManager.setText` skips equal text; echo-strip notes are pooled.
- In hot paths avoid `new`, array/object literals, closures, spread, `map`/`filter`, and template strings that run every frame.

## 4. How to measure

`__lal.perf(seconds = 2.5)` (DEV only, `src/debug/PerfProbe.ts`) measures the live game and logs a table; it resolves with the numbers. It reports CPU ms per frame of the app's frame work, GPU ms per frame (`EXT_disjoint_timer_query_webgl2`, disjoint samples dropped), the rAF frame gap, draw calls and triangles per frame (every render pass summed), live programs/geometries/textures, canvas size, DPR and GPU name.

1. `npm run dev`, open the page in a Chromium browser on the reference machine.
2. Set the viewport to 1600×900 CSS (DevTools device toolbar or a window of that size) and check the `canvas` field of the result: it is the drawing buffer the numbers refer to.
3. Load `http://localhost:5173/?era=N&p=0.3&autoplay=1`. Autoplay keeps the hero alive; without it the hero dies and the chapter restarts mid-measurement.
4. Keep the tab visible and in front. Hidden or background tabs throttle rAF; `perf()` sets `warning` when the page was hidden or frames came more than 34 ms apart.
5. Wait ~3 s for the chapter to settle, then in the console: `await __lal.perf()`. Run it two or three times and take the typical run; GPU p95 is noisier than the mean.
6. Do the same for every chapter the change can affect, before and after the change, and compare with the baseline table. Use the same machine, viewport and `p` for both.

**Leaks:** in one tab, run `__lal.app.loadChapter(4)` a few times (any era id), then `await __lal.perf(1)` and compare `geometries` / `textures` (and `jsHeapMB`) between rounds. They must come back to the same values.

**Shader hitches:** `programs` must not grow between two runs in the same chapter. A first-use compile also shows up as a single long frame (`frameGapMs.max`, `cpuMs.max`).

## 5. Checklist for a rendering change

- [ ] Measured the affected chapters before and after with `__lal.perf()` on the same setup; within the budgets of §2.
- [ ] No per-frame `new`, closures, array/object literals or string building in `update` / `render` paths; scratch objects are reused.
- [ ] Repeated static pieces merged (`bakeMerged`) or instanced; no new per-item materials where a shared one plus an attribute works.
- [ ] Animation in shaders via a few uniforms; reduced motion freezes the time uniforms.
- [ ] New render targets are allocated lazily, sized to what the era actually needs, and freed when the era is left.
- [ ] New shared caches are `markShared`; everything else is freed by `disposeObject3D` on chapter change (counts stable across reloads).
- [ ] New passes or scenes are precompiled at chapter build (`PostPipeline.precompile`); `programs` stays flat during play.
- [ ] `npm run test:e2e` passes (headless smoke test of the production build: every era, the finale, the epilogue, the Studio and autoplay boot with a WebGL2 context and no `console.error` / `pageerror`, which is where three.js reports shader compile errors).
- [ ] If numbers legitimately changed, the baseline table above is updated (date, commit, setup).
