# LIGHT AT LARGE — Technical Architecture

Three.js + TypeScript + Vite, a beat-locked rhythm-platformer. This document describes the code as it is. Story, item ontology and visual/audio laws live in `GUIDING_LIGHT.md`; the chapter-by-chapter spec lives in `LEVEL_DESIGN.md`.

---

## 1. Principle: Story → Chapters → Phases → Items

A chapter is not a flat bag of coordinates. Each `src/chapters/chN_*.ts` (N = era id) exports a `CHN_META: ChapterMeta` (title, year, bpm, baseSpeed, interlude prose, controls) and a `buildChapterN()` that drives a `ChapterBuilder`; The Palimpsest (era 7) is `palimpsest.ts` with `PALIMPSEST_META` / `buildPalimpsest()`:

```ts
const b = new ChapterBuilder(CH5_META);
b.phase('5.1', 'OUTER = INNER', 0, 23, 'intent: why this phase exists', () => {
  b.transmit(0.5, 18.0, 'HORIZON', 'voice line');
  b.hint(23.5, 'on-screen hint');
  b.capacitor(5.5, 0, 'boost');
  b.skyBridge(7.8, [1.8, 2.8, 3.6], 3.4, 2.9, { qualiaIndex: 2 });
});
return b.compile(...);
```

- `b.phase(id, name, startBeat, endBeat, intent, () => { ... })` is a closure: everything placed inside is tagged with that phase. Positions are authored in beats (`b.bx(beat)` = x), with `*AtX` variants for raw x.
- Primitives: `substrate`, `ceilingSubstrate`, `hazard`, `ceilingHazard`, `capacitor`, `relay`, `qualia`, `gate`, `irisGate`, `twinCue`, `twinShift`, `veilBeam`, `veilPillar`, `veilShutter`, `clockBeam`, `orbitalBridge`, `surrenderWall`, `eventHorizon`, `veilMembrane`, `corridorObstacle`; macros `stairs`, `skyBridge`, `waveChannel`; narrative `transmit`, `hint`.
- `compile()` returns a **`CompiledChapter`** (`core/types.ts`): `meta`, `lengthX`, `totalBeats`, `totalQualia`, `hasVeil`, `features`, `phases`, `transmissions`, `hints`, `items: LevelItem[]`.
- `CAMPAIGN` gives the walk order and the order in Advanced Studio. The stable era IDs are `1, 2, 3, 4, 7, 5, 0, 6`. Use these IDs for CLI routes and URL previews. Chapter V uses ID 7, Chapter VII uses ID 0, and the finale still uses ID 6.
- `src/chapters/index.ts`: `CHAPTER_CATALOG`, `compileChapter(era)`, `EPILOGUE_LINES`, `CHAPTER_CLOSURES` (telemetry / thesis / question per chapter; Ch VIII has none).

### Chapter features

`deriveChapterFeatures(meta, items, hasVeil)` (ChapterBuilder.ts) runs once at compile time and fills `CompiledChapter.features: ChapterFeatures`: `mirror`, `mirrorAtExit`, `twinSpace`, `twinCues`, `waveForm`, `interferenceChamber`, `busB`, `corridor3D`, `gravityFlip`, `irisGates`, `veil`, `veilObstacles`, `chrono`, `quantumPhase`. They are derived from the items (the only exception: `chrono` / era-6 phase shift follow the chapter id, mirroring `PhysicsEngine.updateEraAbilities`).

### Runtime item state

`LevelItem.triggered` / `collected` are per-attempt state. `resetChapterRuntimeState(chapter, checkpoint?)` is the single place that clears them; with a checkpoint it also marks one-shot kinds (`isOneShotItemKind`: gate, relay, capacitor, twin_cue) lying behind the checkpoint as consumed. Used by `main.ts` and `scripts/sim-core.ts`.

### Observer platforms

`observerMaterialize: true` on a **`substrate`** (opts of `b.substrate`) makes it render as a faint wireframe that materializes into a solid as the hero approaches: opacity ramps in from 13.5 u to 5 u ahead (`render/items/substrate.ts`). Render-only; physics treats it as a normal solid.

---

## 2. Directory layout

```text
light-at-large/
├── docs/                  GUIDING_LIGHT.md, LEVEL_DESIGN.md, ARCHITECTURE.md (this), PERFORMANCE.md
├── index.html, vite.config.ts, vitest.config.ts, eslint.config.js
├── tsconfig.json          src (strict)         tsconfig.scripts.json  scripts + tests
├── .github/workflows/ci.yml
├── src/
│   ├── main.ts            App: UiState machine, frame loop, URL preview/seek, dev autoplay
│   ├── style.css
│   ├── core/              pure simulation (no WebGL / audio)
│   │   ├── types.ts       EraId, ItemKind, GateKind, LevelItem, CompiledChapter, ChapterFeatures,
│   │   │                  HeroState, SimEvent, CheckpointState, RuntimeSnapshot
│   │   ├── PhysicsEngine.ts  120 Hz step: particle + wave form + observer + swept qualia + Echo Twin
│   │   ├── constants.ts   FLOOR_Y, CEILING_Y, WORLD_TOP_Y, HERO_SIZE, BUS_B_Z, CORRIDOR_LANE_WIDTH, corridorLaneZ, twinMirrorY
│   │   ├── hitboxes.ts    Aabb + per-kind hitbox helpers shared by physics, debug overlay, tools
│   │   ├── util.ts        assertNever (compile-time exhaustiveness guard)
│   │   ├── iris.ts        getIrisOpening(): breathing pupil shared by physics & renderer
│   │   ├── veil.ts        Ch VI Photon Frame: getShutterState, getClockBeamSegment, getOrbitalPos, getHorizonRollAngle
│   │   ├── quantum.ts     Ch VIII Mind at Large: stateless getCh6Choreography(beat) for 50/50 rift, era splices & symphony
│   │   ├── BeatClock.ts   musicTime → beat / 16th-step clock
│   │   ├── InputManager.ts  buffered keyboard / pointer input (edge presses queued)
│   │   └── GhostRecorder.ts best-run ghost trail
│   ├── chapters/          ChapterBuilder.ts (DSL, deriveChapterFeatures, resetChapterRuntimeState),
│   │                      ch0_afterimage … ch6_mind_at_large, palimpsest.ts (era 7), index.ts
│   ├── render/
│   │   ├── SceneManager.ts  facade: world, chapter build, per-frame update(FrameContext)
│   │   ├── CameraRig.ts     camera follow / focus / shake / FOV kicks
│   │   ├── TwinRenderer.ts  Echo Twin body + reflection
│   │   ├── HeroVisual.ts    hero body (particle cube <-> WaveRibbon)
│   │   ├── PortalFx.ts      gate-pass FX and the chapter-exit fly-in portal
│   │   ├── EventFx.ts       SimEvent -> visual FX (switch over event type & gate kind)
│   │   ├── PulseFx.ts       beat / ring pulses
│   │   ├── ItemLayer.ts     builds items via their module + shared fade / bob / reflection per frame
│   │   ├── ScreenFx.ts      flash / screen-wide impulses
│   │   ├── items/           one visual module per ItemKind; index.ts = ITEM_VISUALS registry
│   │   │   └── gate/, hazard/   sub-families (doorway, portal, measurement, mirrorExit...; causticKnot, tear)
│   │   ├── types.ts         FrameContext (+ ExitPose, ScreenImpulses, ExitCameraView)
│   │   ├── theme.ts         ERA_THEMES (skin palettes/mood), GATE_COLORS, shared colours
│   │   ├── dispose.ts       disposeObject3D + markShared (cached resources are never freed)
│   │   ├── WaveRibbon, VeilIris, VeilSingularity, OriginCathedral, RetinaAperture, EraTextures,
│   │   │   EnvironmentFactory, ParticleSystem, PostPipeline, RetinaEnvironment (Ch IV world),
│   │   │   Palimpsest, Afterimage, PhosphorAfterglow (Ch I), HeroRenderInterpolation
│   │   └── shaders/         skyBackdrop, postComposite, interference, tether, retina, afterimage, mind (.glsl.ts)
│   ├── audio/             SynthEngine (bus, filters, FFT), LeitmotifTracks, SfxEngine (SimEvent -> SFX)
│   ├── ui/                HudManager.ts (title, HUD, epilogue, Advanced Studio), PassageScreen.ts (closure →
│   │                      interlude → begin, incl. the #game-canvas collapse / aperture), fonts.ts (@fontsource)
│   └── debug/             DEV-only: DebugTools, DebugPanel, HitboxOverlay, PerfProbe, debug.css, types.ts
├── scripts/               headless tooling (Node, bundled by esbuild)
│   ├── sim-core.ts        runSim(chapter, route): PhysicsEngine without WebGL/audio
│   ├── sim-chapter.ts     CLI for one chapter       sim-all.ts  all eight reference routes
│   ├── route-search.ts    beam-search route finder  route-feeder.ts  RouteStep[] -> per-step input
│   └── routes/            types.ts (RouteStep), index.ts (era id ↔ slug map), all.ts, and one reference route per chapter named by slug (`pinhole.ts` … `mind-at-large.ts`)
└── tests/                 routes.test.ts, sim-harness.ts, __snapshots__/<slug>.events.txt
```

---

## 3. Frame loop and event flow

- **Fixed step.** `FIXED_DT = 1/120`. `LightAtLargeApp.loop` accumulates real `dt` and calls `fixedStep(sub, events, route)` per 120 Hz tick, which optionally merges a route's scripted presses and then calls `PhysicsEngine.step`. The **same `fixedStep`** drives the URL fast-forward (`fastForward`), so seek and play are identical. Edge presses are carried in `pendingPress` so a frame with zero sub-steps never drops one.
- **After the steps** (in `stepSimulation`): record ghost, advance `BeatClock` and trigger synth steps, then each `SimEvent` goes to `synth.playSfx` (SfxEngine) and the batch to `scene.processEvents` (EventFx). HUD reads a `RuntimeSnapshot`. `chapter_complete` calls `completeChapter()`.
- **Render.** One `scene.render(FrameContext)` per frame (`render/types.ts`); `SceneManager` hands it to CameraRig, TwinRenderer, HeroVisual, PortalFx, ItemLayer, etc.
- **Deaths.** `COLLAPSE_RESPAWN_DELAY` (or `1.25 s` for Ch VI Gargantua `singularity` capture spaghettification) after `collapse`, `restartAttempt` restores the last checkpoint (practice mode) or chapter start. The Palimpsest also saves the start of each phrase and resumes there on a collapse unless a newer practice checkpoint is available.

### UiState (main.ts)

Each state carries its own timers; `transition(next)` runs `exitState(old)`, `enterState(new)`, then clears input; `updateState` dispatches per frame. All three are `switch`es with `assertNever`.

| State | Meaning |
|---|---|
| `title` | Title; hero drifts as backdrop; Space starts the walk |
| `seeking` | URL preview: route module loading / fast-forwarding |
| `interlude` | Passage screen, next chapter seen through the aperture; waits for explicit input (0.5 s guard); a press during the reveal completes it, the next press runs the begin animation (`beginT`) and then enters `playing` |
| `playing` | Live simulation (carries `autoCpTimer` for practice checkpoints) |
| `finishing` | Fly-in into the final portal (Chapters I–VII; physics already finished; input ignored) |
| `finale` | Chapter VIII zero-cut `8.6 s` live Grand Finale (`OriginCathedral` alignment → Reverse Big Bang implosion → CRT reflection → Cosmic Eye Nebula) |
| `closure` | Passage screen, closure state; internal phase `exit` (world collapses into the point) → `card` (text, waits for presses) → `handoff` (only for epilogue / single-chapter targets: the world reopens) |
| `complete` | Single-chapter run finished; Advanced Studio over the scene |
| `epilogue` | Full-circle ending (single phosphor pixel) |

`TIMINGS` has `full` and `reduced` (prefers-reduced-motion) variants of the closure/finish/audio timings (`closureSettle`, `closureMusicFade`, `closureGuard`, `closureHandoff`, `closureSwap`, `finishFly`, `finishClosureDelay`, ambience fades). The passage's own visual timeline (collapse, glide, aperture, begin) lives in `ui/PassageScreen.ts` + its CSS; `showClosure()` and `begin()` return their durations to the state machine.

**Chapter-end flow:** `chapter_complete` → `completeChapter()` (best progress, ghost) → `finishing` (hero and twin drawn into the portal, release burst, then `finishClosureDelay`) → `closure`: the passage screen collapses the real canvas onto the hero's projected screen position (`SceneManager.heroScreenPosition()`; Ch I a CRT power-off, later eras an iris), the point glides to the centre, then telemetry / thesis / question / run record (`RunRecord`) appear; no auto-advance → hand-off to the `ClosureTarget`: `interlude` of the next chapter (walk mode, next entry in `CAMPAIGN`; the next chapter is built at the press while the world is collapsed, and the same screen morphs — the question becomes the epigraph and the point opens into an aperture onto the new world), `epilogue` (after Ch VIII), or `advanced` (single-chapter mode, the world reopens, then `complete`). Esc / menu during `finishing` or `closure` skips straight to the target.

**Passage and the canvas:** `PassageScreen` drives `#game-canvas` only through `data-pass` (`crt`, `iris`, `dark`, `aperture`, `begin`, `reopen`, and `rm-*` crossfades for reduced motion) plus inline `--pass-*` properties. The interlude's aperture is clipped around the next chapter's hero (`--pass-hx/-hy`, measured through `SceneManager.heroScreenPosition()` once the new chapter has rendered a frame) and the canvas is translated so the hero sits in the aperture; on begin the translate returns to 0 while the clip opens to fill the screen. Every state other than `closure` / `interlude` calls `passage.hide()` on enter, which removes all of it (no clip, transform, filter or opacity left behind).

---

## 4. Skin vs chapter rule

- **Gameplay visuals follow `chapter.features`.** Anything that conveys gameplay state (mirror/twin, interference chamber, bus B, Z corridor, iris, veil, chrono, quantum phase) is gated on `ChapterFeatures`, never on the skin, so any skin still shows the cues the level needs.
- **Palette and mood follow `visualEra`** (`effectiveVisualEra() = visualOverride ?? currentEra`; the Advanced Studio can restyle a chapter in another era's skin). `ERA_THEMES: Record<EraId, EraTheme>` in `render/theme.ts` holds palette, hero style, lights, wave ribbon, floor/ceiling; a missing era is a compile error. Decorative-only choices (e.g. the Ch II backdrop mood) deliberately stay on the skin.

---

## 5. Adding an item kind or gate kind

The compiler enforces most of this: each step below sits behind an exhaustive `switch` / `Record` / `satisfies`.

**New `ItemKind`**
1. `core/types.ts`: add to the `ItemKind` union (and any new `LevelItem` fields).
2. `chapters/ChapterBuilder.ts`: add a builder method; add the kind to `isOneShotItemKind` (assertNever).
3. `core/PhysicsEngine.ts` `resolveItems` switch (assertNever) and a hitbox helper in `core/hitboxes.ts` (shared with the debug overlay).
4. `render/items/<kind>.ts` exporting an `ItemVisualModule` (`build`, optional `update`), registered in `ITEM_VISUALS` in `render/items/index.ts` (missing entry = compile error).
5. If it emits a new `SimEvent` type: `EventFx.processEvents` and `SfxEngine.play` switches (assertNever).
6. If it gates visuals, add a flag to `ChapterFeatures` + `deriveChapterFeatures`, and consume the flag in the renderer.
7. Place it in a chapter, update the chapter's reference route in `scripts/routes/<slug>.ts` if needed, run the tests and update the golden snapshot deliberately (section 6).

**New `GateKind`**
1. `core/types.ts`: add to `GateKind`.
2. `render/theme.ts`: `GATE_COLORS` entry (Record, compile error if missing).
3. `PhysicsEngine.applyGate` switch (assertNever).
4. `EventFx.gateEventFx` switch (assertNever); SfxEngine reacts via the `gate` event's `detail`.
5. Visual: `render/items/gate/*` (`buildGateMesh` picks the geometry family; default is the doorway).
6. Features flag if it gates visuals; then sim route + golden snapshot as above.

---

## 6. Developing

### npm scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server (debug tools + dev autoplay enabled) |
| `npm run build` | `typecheck` then `vite build` |
| `npm run typecheck` | `tsc --noEmit` for `tsconfig.json` (src) and `tsconfig.scripts.json` (scripts + tests) |
| `npm run lint` | ESLint over the repo |
| `npm test` | Vitest: reference routes pass with expected qualia, golden event logs, determinism |
| `npm run sim -- <era id 0-7 \| slug> [--trace] [--quiet] [--route name]` | Headless run of one chapter's route (`scripts/routes/<name>.ts`, default the chapter's slug, e.g. `palimpsest`); prints PASS / FAIL with cause |
| `npm run sim:all` | All eight reference routes; non-zero exit on any failure |
| `npm run route-search -- <era id 0-7 \| slug> [--beam --grid --window --levels --from --holds --sec-holds --no-secondary --focus --qualia-weight]` | Beam-search finder that prints a `RouteStep[]` to paste into `scripts/routes/<slug>.ts` (not in CI) |

CI (`.github/workflows/ci.yml`, push/PR to main, Node 22): `npm ci` → typecheck → lint → test → build → `sim:all`.

### URL parameters

| Param | Effect |
|---|---|
| `?era=N&beat=B` | Load chapter N and fast-forward its reference route to beat B (real physics) |
| `?era=N&p=R` | Same, R = fraction of `totalBeats` (default 0, max 0.95) |
| `&autoplay=1` | Keep playing the reference route (also supports bare `/?autoplay=1` for Walk mode) |
| `&phase=retro` | Ch VIII: start in the retro quantum phase |
| `?closure=N` | Show chapter N's closure (passage screen); a press continues to the next interlude |
| `?interlude=N` | Show chapter N's interlude (no epigraph; the aperture opens from the point) |
| `?epilogue=1` | Show the monumental Cosmic Eye Nebula epilogue |
| `?finale=1` / `?finale=u` | Jump straight into Chapter VIII's live Grand Finale (at normalized progress `u` in `0..1`) |
| `?advanced=1` | Open the Advanced Studio |

### Debug tools (DEV only, `src/debug`, dynamically imported so production never bundles it)

Keys: `H` hitbox overlay, `` ` `` / `F1` state panel, `K` / `Pause` pause, `.` single fixed step, `[` / `]` timescale (0.25 / 0.5 / 1), `B` copy a `?era=N&beat=B` URL for the current moment. `window.__lal` exposes `app` plus console helpers (`seek(beat)`, `events()`, `toggleHitboxes()`, `togglePause()`, `perf(seconds)`, ...).

### Performance

Every chapter holds 120 fps at 3200×1800 on the reference machine; [PERFORMANCE.md](PERFORMANCE.md) has the baseline per chapter, the budgets, the rendering patterns to follow and a checklist for rendering changes. Measure with `await __lal.perf()` in the dev console (CPU / GPU ms per frame, draw calls, triangles, live GPU resources) before and after any change that touches rendering.

### Headless simulator and golden snapshots

`scripts/sim-core.ts` runs the real `PhysicsEngine` against a compiled chapter with a `RouteStep[]` (`beat`, `action: jump | secondary | left | right`, optional `hold` in beats), fed by `RouteFeeder` — the same feeder the in-browser autoplay uses. `tests/routes.test.ts` checks each route passes with `EXPECTED_QUALIA` and compares the serialised event log (`tests/sim-harness.ts`) to `tests/__snapshots__/<slug>.events.txt`.

A snapshot diff means gameplay changed. Update only when that is intended: `npx vitest run -u`, then review the diff of the `.events.txt` files before committing.

---

## 7. Design notes retained

- **Wave Form** (`WaveRibbon.ts`): a glowing ribbon (ring-buffer of recent points, photon crest head) with hold-to-rise / release-to-fall physics (`WAVE_THRUST`, `WAVE_GRAVITY`, clamped vy) so surfing waveguides feels fluid.
- **The Palimpsest** (Ch V) uses `core/palimpsest.ts` for the shared score and `hero.lightTrace` for actual heights. Physics, the visual staff and the piano replay the same phrases. The independent lower-rate `flightPath` feeds the cathedral. Only completed chapters contribute to the outer ring during a walk.
- **Veil & Photon Frame** (`core/veil.ts`, `VeilSingularity.ts`, `VeilIris.ts`, Ch VI): `hero.x` and `musicTime` stay strictly beat-locked while `SHIFT` freezes `veilTime` (and elastically catches back up on release) to govern shutters, rotating clock-hands, orbital bridges, the Cosmic Eye (an `irisGate` with `passGate: 'invert_y'`, an iris portal that applies the gate effect once when its pupil is passed), and the 180° Cosmic Horizon Roll (`getHorizonRollAngle`). The chapter opens in stark deep space approaching a 2-layer custom-GLSL Gargantua Black Hole (`VeilSingularity.ts`, screen-space Einstein lensing `uGravityWell` + concentric Einstein Ring dive `uHorizonDive`, near-miss pull, `1.25 s` spaghettification capture if `SHIFT` is missed, or Lorentz warp / bow shock / Doppler ghosts on escape). Beyond Gargantua, the living neural sky (`uVeilReveal`) and 3-ring Cathedral Astrolabe (`VeilIris.ts`) unfold in 4 staggered stages (`beats 8.0–17.5`), and each membrane shatters on `membrane_shatter` events (`veilMembranesLeft` 3 → 0), culminating in the Surrender Wall (`∞` Chrono halo) and 1974 CRT sky rift (`uVeilRiftCrack`).
- **Ch IV Retina:** `getIrisOpening(item, musicTime, bpm)` is the single source of truth for the pupil, used by physics and `RetinaAperture` (`IRIS_FORGIVENESS = 0.12 u`); crossing emits `iris_pass` (gold flare, chord). **Echo Twin** state (`mirrorActive`, `twinDelayBeats`, `twinY/twinVy/twinGrounded`, `twinPendingJumps`): `>0` echoes ground jumps, `0` in sync, `<0` leads on `twin_cue` markers, `twin_shift` gates change the delay; `mirror: 'bottom'` items live in twin space; in Wave Form the twin mirrors the hero.
- **Ch VIII Mind at Large & Grand Finale (*"The Observer Wakes Up"*):** `core/quantum.ts` (`getCh6Choreography(beat)`) provides stateless, seek-safe choreography for the Living 50/50 Quantum Rift (`uRiftSplitX`, cycling left-half era shaders `1987 → 1998 → 2024 → 1974` in Phase 6.3), expanding circular **Quantum Wavefront** (`uQuantumWave` launched from the hero's screen UV on `phase_shift`), poly-era sky (`uSymEra` / `uSymBlend`), Cosmic Mindscape 3D landmarks (`EnvironmentFactory.ts`), dual-polarity Hero/Echo Twin swaps (`HeroVisual.ts`, `TwinRenderer.ts`), phase-masked constructs/clock-hands/relays/spikes (`realityMask`), **Quantum Gravity Superposition** (`quantum_gravity_on`/`off` gates coupling `SHIFT` to both reality and floor/ceiling gravity polarity), and the 6-era polyphonic symphony (`SynthEngine.triggerStep(..., symphony)`). Looming across Phase 6.4 is the 42-unit Nested-Era `OriginCathedral`; crossing the Origin Aperture launches the zero-cut `8.6 s` `'finale'` state (`uFinaleFx`: chromatic Supernova Shockwave + brass-sub/super-saw blast → Reverse Big Bang radial vacuum implosion into pinpoint + breathless silence + lone 1974 square ping → fleeting curved 1974 CRT bezel reveal dissolving into the custom-GLSL `renderEpilogueCosmicEye` Nebula + `6.8 s` D-Major 9th cathedral choir), handing off seamlessly to the live Epilogue where a crystalline 1974 green phosphor pixel orbited by 5 gossamer era rings pulses dead-center inside the Eye's starry pupil.
