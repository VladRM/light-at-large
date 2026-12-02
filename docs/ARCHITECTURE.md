# LIGHT AT LARGE — Clean-Slate Technical Architecture

This document defines the clean-slate architecture for rebuilding **MINDASH** directly around the `Story → Levels → Phases → Items` Guiding Light—free of legacy prototype debt while preserving every battle-tested physics, audio, and WebGL2 lesson.

---

## 1. Core Architectural Principle: Story & Phase First

In the clean architecture, a level is **not** a flat bag of anonymous coordinates. Every chapter is explicitly modeled as:

```ts
export interface ChapterDefinition {
  eraId: EraId;
  chapterNum: string;
  title: string;
  yearLabel: string;
  bpm: number;
  baseSpeed: number;
  interludeProse: string;
  controls: { keys: string; action: string }[];
  phases: PhaseDefinition[];
}

export interface PhaseDefinition {
  id: string;
  name: string;
  startBeat: number;
  endBeat: number;
  intent: string; // Why this phase exists in the story
  transmissions: { beatStart: number; beatEnd: number; speaker: string; text: string }[];
  hint?: { beat: number; text: string };
  build: (b: ChapterBuilder) => void;
}
```

This enforces **`Story → Levels → Phases → Items`** directly in TypeScript: you can inspect any chapter file and immediately read its story arc, phase transitions, voice lines, and intentional items in one clean place.

---

## 2. Clean Directory Layout

```text
/Users/vlad.rosca/per/mindash/
├── docs/
│   ├── GUIDING_LIGHT.md          # Story Bible, Item Ontology, Visual/Audio Laws
│   ├── LEVEL_DESIGN.md           # Chapter -> Phase -> Item specification
│   └── ARCHITECTURE.md           # This technical blueprint
├── index.html
├── package.json                  # Keep existing Vite + TypeScript + Three.js deps
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.ts                   # App state machine (Title -> Interlude -> Playing -> Epilogue)
    ├── style.css                 # Minimalist 1974 Title, Interlude, Evolving HUD, Advanced Studio
    ├── core/
    │   ├── types.ts              # EraId, ChapterDefinition, PhaseDefinition, Item types, PlayerState
    │   ├── BeatClock.ts          # Sample-accurate musicTime -> beat & 16th-note clock
    │   ├── InputManager.ts       # Buffered keyboard/pointer input (Space/Enter/Click, Shift, A/D)
    │   ├── PhysicsEngine.ts      # 120Hz Particle + Smooth Wave Ribbon + Observer + Swept Qualia + Ch IV Echo Twin
    │   ├── iris.ts               # Ch IV getIrisOpening(): pupil breathing formula shared by physics & renderer
    │   └── GhostRecorder.ts      # Best-run translucent ghost trail
    ├── audio/
    │   ├── SynthEngine.ts        # Web Audio master bus, Chrono filter automation, live FFT
    │   ├── LeitmotifTracks.ts    # One evolving musical theme across 6 synthesis eras
    │   └── SfxEngine.ts          # Era-matched procedural SFX (quantized ticks -> harmonic chimes)
    ├── render/
    │   ├── SceneManager.ts       # Three.js world, dynamic camera rig, Particle Cube <-> Wave Ribbon
    │   ├── WaveRibbon.ts         # Flowing glowing sinusoidal light ribbon mesh for Wave Form!
    │   ├── VeilIris.ts           # Chapter V rotating concentric Reducing Valve (dissolves per phase!)
    │   ├── RetinaAperture.ts     # Ch IV cinematic entrance retina: aperture membrane, lens field & lens stack, approach focus + crossing flare
    │   ├── EraTextures.ts        # Crisp calm procedural pixel/PCB/vector textures (NearestFilter)
    │   ├── EnvironmentFactory.ts # Calm era-authentic backdrops (CRT, PCB Die, 3D Void, Retina, Cosmos)
    │   ├── ParticleSystem.ts     # Instanced pooled sparks & harmonic coherence blooms
    │   ├── PostPipeline.ts       # Offscreen RT + master multi-era GLSL composite pass
    │   └── shaders/
    │       ├── skyBackdrop.glsl.ts   # Era-specific calm skies (CRT -> Silicon -> Fog -> Retina -> Aurora)
    │       └── postComposite.glsl.ts # 1974 CRT, 1987 Pixel, 1998 Bayer, 2024 Bloom, 2038 Chrono, ∞ Rift
    ├── chapters/
    │   ├── ChapterBuilder.ts     # Kinematic DSL: stairs, skyBridge, waveChannel, observerSteps, qualia
    │   ├── ch1_pinhole.ts        # 1974 Phosphor CRT
    │   ├── ch2_duality.ts        # 1987 Macro-Microchip Die & Double-Slit Wave
    │   ├── ch3_interface.ts      # 1998 3D Engine & Observer Platforms
    │   ├── ch4_retina.ts         # 2024 Retina: single cinematic entrance Retina (iris gate), Echo Twin (echo → lead → unison), wave finale
    │   ├── ch5_veil.ts           # 2038 Cosmic Horizon & The Reducing Valve
    │   ├── ch6_mind_at_large.ts  # ∞ Non-Dual Quantum Rift Finale & Full-Circle Ending
    │   └── index.ts              # Chapter registry + compiler (ChapterDefinition -> CompiledLevel)
    └── ui/
        └── HudManager.ts         # Spoiler-free Title, Wait-for-Input Interludes, HUD, Hidden Advanced Studio

/scripts/
├── sim-chapter.ts                # CLI: npm run sim -- <N> [--trace] [--quiet] [--route name]
├── sim-core.ts                   # Headless simulator core (PhysicsEngine + compiled chapter, no WebGL/audio)
└── routes/                       # Input routes (ch<N>.ts reference route; --route <name> for others)
```

---

## 3. Key New Technical Systems

1. **Smooth `WaveRibbon.ts` (Uncollapsed Wave Form)**:
   - Replaces the old spaceship model with a **dynamic glowing ribbon mesh** (ring-buffer of recent `(x, y, z)` points forming a tapered luminous wave strip + glowing photon crest head!).
   - Physics in Wave Form: smooth, responsive hold-to-rise / release-to-fall acceleration (`WAVE_THRUST`, `WAVE_GRAVITY`, clamped vertical velocity with silky damping) so surfing silicon waveguides and cosmic apertures feels hypnotic and fluid.
2. **Observer Platforms (`observerOnly: true` on `block`)**:
   - In Chapter III, Observer Platforms render as faint cyan wireframe outlines when `entity.x - player.x > 11.0`, then **smoothly materialize into solid shaded 3D polygons** as your light approaches within `11.0 → 5.0` units—physically illustrating that rendered reality solidifies under observation!
3. **The Dissolving Veil (`VeilIris.ts`)**:
   - Replaces the old aggressive "Architect Boss" with a serene, monumental **Concentric Geometric Iris** of 3 nested rotating translucent rings hovering in the cosmic aurora.
   - As `progress` crosses Phase 5.2 → 5.3 → 5.4, each outer ring visibly cracks, expands outward, and dissolves into shimmering stardust—leaving the central cosmic aperture wide open!
4. **Chapter IV Retina Systems (`iris.ts`, `PhysicsEngine.ts`)**:
   - **Iris module (`src/core/iris.ts`)**: `getIrisOpening(item, musicTime, bpm)` is the single source of truth for the breathing pupil of an `iris_gate`; physics and renderer both call it. `IRIS_FORGIVENESS = 0.12 u`.
   - **Echo Twin state** (`mirrorActive`, `twinDelayBeats`, `twinY/twinVy/twinGrounded`, `twinPendingJumps`): the mirror is no longer a pure reflection but a second simulated mind on its own plane. `twinDelayBeats > 0` echoes your ground jumps, `0` jumps in sync, `< 0` leads on `twin_cue` markers; `twin_shift` gates change the delay. `mirror: 'bottom'` hazards and Qualia live in twin space and only affect or are collected by the twin; in Wave Form the twin mirrors the hero.
   - The renderer draws the single entrance iris gate via `src/render/RetinaAperture.ts` (8-blade optical aperture whose opening always equals `getIrisOpening`), with an approach camera push-in and an `iris_pass` SimEvent (emitted by PhysicsEngine when the hero fully clears the gate) that triggers a gold lens flare (post shader) and a swelling chord in SfxEngine.
5. **Headless Simulator (`scripts/`)**:
   - `npm run sim -- <N> [--trace] [--quiet] [--route name]` plays chapter N through the real `PhysicsEngine` with a scripted input route (`scripts/routes/ch<N>.ts`, or `scripts/routes/<name>.ts` via `--route`) and prints `PASS  qualia 3/3` or a `FAIL` line with the cause. Core in `scripts/sim-core.ts`, CLI in `scripts/sim-chapter.ts`. Currently the reference route exists for Chapter IV (`scripts/routes/ch4.ts`).
6. **Full-Circle Epilogue Scene**:
   - Completing Chapter VI transitions gently to a serene cosmos holding a **single calm 1974 green phosphor pixel** pulsing softly at the center—delivering the Analytic Idealism punchline visually as well as in prose.

---

## 4. Phased Build & Verification Plan

We build cleanly from solid ground up, verifying every milestone before moving to the next:

1. **Milestone 1 — Clean Core Engine & Chapter I (`THE PINHOLE`)**:
   - Wipe legacy `src/` (keeping `package.json`, `vite.config.ts`, `tsconfig.json`, `docs/`), build `BeatClock`, `InputManager`, `PhysicsEngine` (Particle + Smooth Wave + Observer + Swept Qualia), `SynthEngine`, `PostPipeline`, `HudManager` (spoiler-free Title, Wait-for-Input Interludes with explicit controls, hidden Advanced Studio), and Chapter I.
   - *Gate*: `tsc --noEmit && vite build`, automated kinematic + Qualia sweep test, headless Chrome visual verification.
2. **Milestone 2 — Chapters II (`DUALITY`) & III (`THE INTERFACE`)**:
   - Build clean **1987 Macro-Microchip Die** textures/backdrop, `WaveRibbon.ts`, Double-Slit transitions, clean **1998 Minimalist 3D Void**, **Observer Platforms**, and clean 3D Corridor.
   - *Gate*: Clearance & Qualia tests + headless Chrome visual verification confirming calm, crisp figure-ground hierarchy.
3. **Milestone 3 — Chapters IV (`THE RETINA`), V (`THE VEIL`) & VI (`MIND AT LARGE`)**:
   - Build Iris Gates and the Echo Twin (a second mind under the obsidian glass), `VeilIris.ts` dissolving concentric membranes + Chrono-Dilate, Live Quantum Rift split-screen Superposition, and the Full-Circle 1974-pixel-in-cosmos Epilogue.
   - *Gate*: Full 6-chapter kinematic audit (`0` issues), `18/18` Qualia pickup test, `npm run build`, and headless Chrome visual audit across all 6 chapters + Title + Interlude + Advanced Studio.
