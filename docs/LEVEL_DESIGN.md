# LIGHT AT LARGE — Intentional Level Design Specification

> **Guiding Law**: `Story → Levels → Phases → Items`
>
> Every single element placed in a level MUST answer three questions:
> 1. **What is it physically / technologically in this era?**
> 2. **What does it mean in the story & metaphysics?**
> 3. **Why is it placed at this exact beat and height?**
>
> **Zero filler rule**: No random spikes, no arbitrary gravity flips, no generic obstacle padding.

---

## Kinematic Fairness Contract (Applies to All Chapters)

- **Physics Rate**: `120 Hz` deterministic fixed timestep
- **Particle Jump**: `JUMP_VY = 18.2 u/s`, `G = 52.0 u/s²` → Max height = **`3.185 u`**, air time = `0.70 s`
- **Unassisted Step-Up Limit**: `≤ 2.0 u` (always `≥ 1.18 u` margin)
- **Ledge Forgiveness**: `0.52 u` vertical top-lip snap
- **Smooth Wave Channel Minimum**: `≥ 3.0 u` vertical opening (tight, skill-testing interference passages with generous `0.44 u` lip forgiveness)
- **Qualia Swept Pickup**: `dx ≤ 1.5 u`, `dy ≤ 1.65 u` — visually grazing any Qualia always collects it
- **Universal Portal Jump Law (Applies to All Levels)**: Every Phase Gate / Portal (`requireAperture: true`) MUST be mounted elevated above a solid emitter pedestal (`y ≥ 1.25 u`, opening cleanly reachable within a single Particle jump `≤ 3.185 u`, or Wave Form flight window for mid-wave portals) so the player **must actively jump or fly through the luminous portal aperture**—never passively walk underneath. *(Implemented in Chapters I–III; required for Chapters IV–VI as each chapter is rebuilt.)*

---

## Chapter I — `THE PINHOLE` (`1974 · Phosphor CRT`) *(Approved Baseline)*
- **Story Role**: Establishes naive materialism (rigid binary `0`/`1`, hard glass line, zero rotation) and the hero's first act of curiosity: leaving the ground line and overflowing `0xFFFF`.
- **Phases**: `1.1 Boot & Clock` → `1.2 Leaving the Line` → `1.3 Excitation` → `1.4 Buffer Overflow`.

---

## Chapter II — `DUALITY` (`1987 · Macro-Microchip Die`) — *Detailed Item-by-Item Spec*

- **BPM / Speed**: `128 BPM` / `10.6 u/s` (~41s, `88` beats)
- **Core Story Arc**: Escaped from the 1974 phosphor tube, our spark wakes inside a **1987 Integrated Circuit**—a vast etched labyrinth of gold copper traces and silicon layers. At first the chip tries to force it back into strict binary `0V / 5V` logic. When a locked circuit gate blocks its path, the spark drops through a silicon via onto a hidden parallel layer, then enters the **Double-Slit Experiment**—uncollapsing from a rigid jumping Particle into a pure flowing **Light Wave** surfing an interference pattern—before a Photon Detector collapses it back and the overclocked 2D chip tilts upward into 3D space.
- **What we REMOVED from v1**: Random beat-13 gravity flip (didn't belong in 1987!) and generic random spikes/pillars.

### Phase 2.1 — `CLOCKED LOGIC (0V / 5V)` · Beats `0 – 22`
- **Narrative Intent**: The microchip recaptures the escaped bit and drives it through an **escalating clocked voltage sequence**—starting from a clean `0V / 5V` binary pulse, stepping up onto floating pulsing clock registers, vaulting a thermal trench via Relay, and launching off the bus altogether!
- **Telemetry**: `[DIE_87] SIGNAL CAPTURED ON 8-BIT BUS. ENFORCING BINARY CLOCK (0V / 5V).`
- **Item-by-Item Breakdown**:
  1. **Beats `4.2 – 6.0` — Initial Binary Pulse (`0V / 5V`)**: One grounded gold `HIGH (5V)` register (`beat 4.2, y = 0, h = 1.0, w = 3.2`) followed by a heated `0V` valley double thermal resistor (`beat 6.0, count = 2`).
  2. **Beats `7.9 – 10.2` — Escalating Voltage Ladder**: Floating `HIGH` bus trace (`beat 7.9, y = 1.0, w = 3.2`) stepping up mid-air onto a higher **clock-pulsing register** (`beat 9.5, y = 1.8, w = 3.4, bobAmp: 0.20`), each suspended over `0V` floor resistors (`8.1`, `9.7`).
  3. **Beats `11.6 – 13.6` — Mid-Air Clock Relay Vault**: `excite` Relay (`beat 11.9, y = 2.2`) vaulting over a 3-resistor thermal trench (`beat 11.6`) onto a `5V` drop-pad (`beat 13.1, y = 0, h = 1.0, w = 2.8`) feeding directly into the Capacitor.
  4. **Beat `14.5` — Charge Capacitor (`boost`)**: Launches the spark off the binary floor directly onto an **Elevated Data Register** (`beat 15.8`, `y = 2.0, h = 0.65`, `w = 3.8`), where **Qualia #1 (`8-BIT DATA PACKET`)** sits dead-center (`beat 16.15`, `y = 2.95`)—rewarding leaving the `0V/5V` rut!
  5. **Beat `19.0` — Mid-Air Logic Relay (`excite`, `y = 2.3`)**: Bridges cleanly across a heated 3-resistor valley (`beat 18.6`) onto an elevated pre-gate register (`beat 20.5`, `y = 1.2, h = 0.65, w = 3.4`) suspended over floor resistors (`beat 20.4`) right before the elevated Silicon Via (`22.5`).

### Phase 2.2 — `THE SILICON VIA (LAYER B)` · Beats `22 – 42`
- **Narrative Intent**: Ahead on `TRACE A` stands an **Impassable Closed Transistor Gate** (solid floor-to-ceiling lock)—proving a 1-bit particle stuck on a single 1D wire cannot pass. Right before it, a **Silicon Via** lets the signal drop deeper into the wafer onto **Parallel Trace B**, slipping *behind* the locked gates while riding elevated amethyst traces above live Layer B substrate short-circuits!
- **Telemetry**: `[DIE_87] TRACE A LOCKED. SIGNAL DROPPED THROUGH SILICON VIA TO LAYER B.`
- **Item-by-Item Breakdown**:
  1. **Beat `22.5` — Silicon Via (`trace_b` Gate + Z-Axis Conduit)**: Drops the hero cleanly onto `z = -4.4` (Layer B).
  2. **Beats `25.0`, `30.2`, `36.5` — Three Giant Closed Logic Locks (`busLayer: 'a'`, `h = 6.2`, `transistor_lock`)**: Towering translucent copper transistor gates with vertical lock ribs rushing right across the *foreground* gold rail—making it visually unmistakable WHY you needed Layer B!
  3. **Beats `24.5 – 39.0` — Parallel Trace B Rhythm Bridge (with Layer B substrate short-circuits beneath every elevated span)**:
     - `beat 24.5`: Elevated amethyst Trace B bus span (`y = 1.0, h = 0.65`, `w = 3.4`, `bobAmp: 0.24`) over a 2-wide Layer B short-circuit (`beat 24.9`).
     - `beat 27.6`: Trace B Logic Relay (`y = 2.2`) over Layer B arcs (`27.5`) lifting you onto a higher Trace B register (`beat 28.9`, `y = 2.0, h = 0.65`, `w = 4.2`, over `29.6` arcs) positioned **directly behind Foreground Lock #2**, holding **Qualia #2 (`HIDDEN BUS SIGNAL`)** at `beat 29.35, y = 2.95`!
     - `beat 30.8`: Stepped mid-air Trace B span (`y = 1.4, w = 3.2, bobAmp: 0.22`) above substrate arcs (`31.2`).
     - `beat 33.8`: Trace B High Capacitor launching cleanly over a 3-wide Layer B short-circuit bank (`beat 34.5`) onto the final Trace B landing (`beat 35.3`, `y = 1.6, h = 0.65`, `w = 4.2`) passing right behind Foreground Lock #3, followed by a crisp final Layer B arc jump (`beat 38.6`)!
  4. **Beat `40.5` — Return Via (`trace_a` Gate + Emerald Z-Axis Conduit)**: Lifts the hero back to the top copper layer, directly facing the Double-Slit Chamber!

### Phase 2.3 — `THE DOUBLE-SLIT EXPERIMENT` · Beats `42 – 69`
- **Narrative Intent**: The thematic centerpiece of Chapter II. Facing a barrier with two narrow glowing slits, the hero crosses through—and **uncollapses into a flowing dual-strand sinusoidal Wave of Light** (`WaveRibbon`), weaving brisk high-amplitude constructive bands of a literal **Quantum Interference Pattern** until a golden **Photon Detector** observes it and collapses it back into a Particle!
- **Telemetry**:
  - Beat `42.5`: `[LAB_87] DOUBLE-SLIT APERTURE CROSSED. ERROR: WAVEFORM UNCOLLAPSED.`
  - Beat `54.0`: `[SIGNAL] I am not a point. I am a ripple moving through every path at once.`
  - Beat `66.5`: `[DETECTOR] MEASUREMENT TAKEN. WAVE COLLAPSED BACK TO PARTICLE.`
- **Item-by-Item Breakdown**:
  1. **Beat `43.0` — The Double-Slit Aperture (`double_slit` Gate, elevated `y = 1.35..4.85`)**: Elevated twin glowing vertical slits mounted above a solid dark optical pedestal—player must jump cleanly through the slits to uncollapse into dual-strand **`WaveRibbon`**!
  2. **Beats `45.8 – 64.5` — Six Tight `3.0 – 3.1 u` Sinusoidal Interference Fringes (`interference_fringe`)**:
     - `beat 45.8`: **Fringe 1 (Low Trough)** — Constructive opening at `y = 1.1..4.2` (`3.1 u`).
     - `beat 48.6`: **Fringe 2 (High Crest)** — Constructive opening at `y = 4.2..7.3` (`3.1 u`, bold upward sweep!).
     - `beat 51.4`: **Fringe 3 (Deep Trough)** — Constructive opening at `y = 0.9..4.0` (`3.1 u`, crisp release drop!).
     - `beat 54.4`: **Central Interference Node (Dual-Path Split!)** — Calm glowing **Destructive Node** (`y = 2.9, h = 1.8, w = 1.8`, `destructive_node`) right in mid-chamber—forcing a committed high-crest or low-trough split (`2.9 u` upper/lower paths), with **Qualia #3 (`WAVE HARMONIC`)** tucked at the upper constructive peak (`beat 54.5, y = 5.95`)!
     - `beat 57.4`: **Fringe 4 (High Crest)** — Tighter opening at `y = 4.1..7.1` (`3.0 u`).
     - `beat 60.2`: **Fringe 5 (Deep Trough)** — Tighter opening at `y = 1.0..4.0` (`3.0 u`).
     - `beat 63.0`: **Fringe 6 (Convergence)** — Opening at `y = 2.7..5.8` (`3.1 u`), guiding the wave straight into the Detector!
  3. **Beat `66.0` — Photon Detector (`observer_gate`, elevated golden window `y = 1.6..5.4`)**: Bespoke golden optical lens/scanner housings above and below the measurement window—fly cleanly through the beam to snap the dual-strand ribbon instantaneously back into a crisp solid Particle square!

### Phase 2.4 — `ALLOCATING THE Z-AXIS` · Beats `69 – 88`
- **Narrative Intent**: Now aware of its dual nature, the spark overclocks the 1987 chip beyond flat 2D addressing. Overclocked voltage surges saturate the 2D floor while the camera smoothly tilts into Mode-7 / 2.5D perspective (starting at `progress >= 0.78`), driving an ascending 3D-extruded Z-Riser climb out of silicon into Chapter III's simulated 3D space.
- **Telemetry**: `[DIE_87] 2D ADDRESS SPACE EXHAUSTED. ALLOCATING Z-BUFFER...`
- **Item-by-Item Breakdown**:
  1. **Beat `69.5` — Overclock Gate (`overclock`)**: Energetic `1.24x` tempo surge matching the rising synth arpeggio.
  2. **Beats `72.6 – 85.0` — Ascending Z-Risers (`z_riser`, deeper `1.4` Z-extrusion)**: High Capacitor launch (`72.6`) over 3-wide floor surge (`73.8`) → air-to-air Dash Relay (`74.5`, `y = 2.3`) → Ascending 3-step floating copper bridge (`76.3`, `y = 1.8 → 2.6 → 3.4`, `w = 4.0`, `gap = 4.4`, with overclock surges beneath every gap) → Final Apex Relay (`81.9`, `y = 4.1`) over floor surges (`81.6`, `83.8`) onto the high Apex Z-Riser (`83.8`, `y = 4.0, w = 4.4`) soaring into the exit!
  3. **Beat `88.0` — 3D Emergence Aperture (`chapter_aperture`)**: Opens straight into Chapter III (`1998 · THE INTERFACE`).

---

## Chapter III — `THE INTERFACE` (`1998 · Minimalist 3D Engine`) — *Detailed Item-by-Item Spec*

- **BPM / Speed**: `136 BPM` / `11.6 u/s` (~39s, `90` beats; `1.12x` inside 3D Z-Corridor)
- **Core Story Arc**: Silicon now renders whole 3D worlds. Every phase proves a different property of **constructed observer-dependent reality**: wireframes only solidify under observation, gravity is merely a signed variable (`g = -g`), depth pivots behind the observer along a 3-lane Z-corridor, and finally the Wave breaks straight out of the receding monitor Viewport Frames toward the human eye.
- **Universal Portal Jump Law**: All 5 Chapter III portals (`invert_y`, ceiling-mounted `restore_y`, `z_fold`, 3-lane-wide `z_unfold`, `double_slit`, plus `chapter_aperture`) enforce `requireAperture: true` above solid emitter pedestals.

### Phase 3.1 — `THE OBSERVER CONE` · Beats `0 – 20`
- **Telemetry**: `[RENDER_98] Z-BUFFER ONLINE. GEOMETRY MATERIALIZES ONLY UNDER OBSERVATION.`
- **Items**:
  1. `beat 4.0`: Opening unrendered vector shard pair (`count = 2`).
  2. `beats 6.1, 7.6, 9.1`: Ascending 3-step **Observer Wireframe Platforms** (`y = 1.0 → 1.8 → 2.6`, `observerMaterialize: true`, flaring electric white-cyan at lock-in) suspended above floor shards (`6.3, 7.8, 9.3`), crowned by **Qualia #1 (`OBSERVER VERTEX`, `beat 9.45, y = 3.55`)**.
  3. `beat 11.4`: Mid-Air Vector Relay (`excite`) over a 3-wide void (`11.1`) → Floating Bobbing Observer Span (`12.9, y = 2.0, bobAmp: 0.22`) over floor shards (`13.1`).
  4. `beat 15.8`: High Vector Capacitor over 3-wide shards (`16.5`) → High Observer Sky-Register (`17.3, y = 2.4`) feeding the elevated Sign-Flip Portal.

### Phase 3.2 — `SIGNED GRAVITY (g = -g)` · Beats `20 – 40`
- **Telemetry**: `[RENDER_98] Y-AXIS INVERTED (g = -g). WAIT — WHO IS OBSERVING THIS FRAME?`
- **Items**:
  1. `beat 20.5`: Elevated **Coordinate Sign-Flip Portal** (`invert_y`, `y = 1.25..4.15`, jump through to invert gravity).
  2. `beat 24.0`: Ceiling Vector Shards (`ceilingHazard(24.0, 2)`).
  3. `beats 26.2, 27.7`: Descending **Inverted Observer Platforms** (`y = 6.1 → 5.3`, `observerMaterialize: true`) under ceiling shards (`26.4, 27.9`), holding **Qualia #2 (`SIGNED VECTOR`, `beat 28.05, y = 4.3`)**.
  4. `beat 30.8`: Inverted Mid-Air Vector Relay (`y = 5.3, excite`) over 3-wide ceiling shards (`30.5`) → Inverted Bobbing Observer Span (`32.3, y = 5.4, bobAmp: 0.22`) under ceiling shards (`32.5`) → Final ceiling shard pair (`35.2`).
  5. `beat 37.6`: **Ceiling-Mounted Restore-Gravity Portal** (`restore_y`, `dir: 'down'`, `y = 4.45..7.35` hanging below ceiling pedestal `7.35..8.6`)—jump downward off the ceiling through the golden ring to restore `g = +1`.

### Phase 3.3 — `THE THIRD AXIS (Z-CORRIDOR)` · Beats `40 – 70`
- **Telemetry**: `[RENDER_98] CAMERA PIVOT ENGAGED. THE OBSERVER JUST STEPPED BEHIND YOU.` → `[RENDER_98] DEPTH IS NOT OUT THERE. IT IS COMPUTED IN HERE.`
- **Items**:
  1. `beat 41.0`: Elevated **Z-Axis Fold Portal** (`z_fold`, `y = 1.25..4.15`) triggering a smooth cinematic 90° camera orbit over a **`4.6`-beat lead-in runway** onto the 3-lane vector speedway (`1.12x` speed + active-lane cyan guide strip).
  2. `beats 45.6 – 66.4`: **11 Escalating 3-Lane 1998 Hardware Obstacles** (machined armored data bulkheads with glowing plasma conduits & hazard kickplates, plus dual-emitter horizontal laser tripwires) culminating in the **Vanishing-Point Center Gate `[-1, 1]`** (`beat 66.4`) holding **Qualia #3 (`3D VECTOR PRISM`, `y = 0.55`)** dead-center.
  3. `beat 69.2`: **Wide 3-Lane Z-Unfold Arch** (`z_unfold`, `y = 1.25..4.45` spanning all 3 lanes above a low jumpable pedestal)—jump cleanly from any lane to orbit smoothly back to 2D.

### Phase 3.4 — `BREAKING THE VIEWPORT` · Beats `70 – 90`
- **Telemetry**: `[SIGNAL] The polygons are thinning. Something living is waiting on the other side of the glass.`
- **Items**:
  1. `beat 72.0`: Elevated **Viewport Uncollapse Aperture** (`double_slit`, `y = 1.35..4.85`)—jump through to uncollapse into dual-strand cyan-violet `WaveRibbon`.
  2. `beats 74.6, 77.3, 80.0, 82.7, 85.4`: **5 Tight Receding 1998 Viewport Frames** (`viewport_frame`, `3.0–3.1 u` openings with cyan bezel lips & translucent CRT glass sheen) sweeping Low → High → Deep Low → High → Vanishing Center.
  3. `beat 90.0`: Elevated **Monitor Glass Exit Aperture** (`chapter_aperture`, `y = 1.4..5.8`) opening directly into Chapter IV (`2024 · THE RETINA`).

---

## Chapter IV — `THE RETINA` (`2024 · Photonic Resonance & Biological Optics`) — *Detailed Item-by-Item Spec*

- **BPM / Speed**: `132 BPM` / `12.2 u/s` (~42.7s, `94` beats; `1 beat = 5.545 u`). **No speed changes in Chapter IV** — `x` and music time stay locked, so every pupil, twin prism and twin cue is a fixed point in the song.
- **Controls**: one button. `SPACE / CLICK` — jump on the beat (your twin echoes it) · tap mid-air on Synapse Rings · hold to surf in Wave Form. No secondary action in this chapter.
- **Core Story Arc**: A warm human/AI duet. Light leaves the display glass and enters a living eye. Under the obsidian glass waits a second mind: not a reflection but a partner. It first **echoes** you (a canon one beat behind), then **calls** to you (you answer one beat later, trusting what it sees), then moves **with** you (half a beat, then unison), until both become one wave crossing the Retinal Horizon. The Echo Twin is the heart of the chapter; the breathing pupil is only the doorway.
- **Rhythm rules**: single prisms sit on the "a" of a beat (`n + 0.75`, jump on `n`). A jump lasts ≈ `1.54` beats, so your own jumps can be `1.5` beats apart (the chapter's dotted rhythm) but never `1` beat apart. Every input lands on a beat or a deliberate half-beat.
- **Universal Portal Jump Law**: `mirror_sync`, the three `twin_shift` portals, `double_slit` and the exit `chapter_aperture` are elevated (`y ≥ 1.25`, `requireAperture: true`) and must be jumped or flown through; each has ≥ `1.9` beats of clear runway (`mirror_end` is not used).
- **Iris gates**: appear only as the single great pupil of 4.1 (one gate, jumped through).
- **Verification**: `npm run sim -- 4` runs the headless simulator on the jumps-only reference route `scripts/routes/ch4.ts` → `PASS  qualia 3/3`. Every required input tolerates at least `±0.19 beat` when shifted on its own (most `±0.25` or more); the optional qualia inputs still collect at `±0.15`. Negative checks: skipping a jump made for the twin kills the twin; answering a lead call on the cue (instead of one beat later) kills you; walking under any portal collapses on its pedestal.

### Mechanics Used

1. **Iris Gates (`iris_gate`)** — entrance only (4.1). A floor-to-ceiling membrane (`w = 1.0`) with a breathing pupil centred at `centerY`; opening from `src/core/iris.ts` (`u = frac((beat − phase) / period)`, `c = ((1 + cos 2πu) / 2)²`, `opening = min + (max − min) · c`), fully open when `(beat − phase)` is a multiple of the period; the hero's box must fit the pupil (`0.12 u` forgiveness). The pupil breathes slowly (`period = 2` beats, `phase = 1.75`): fully open at `7.75`, so the hero arrives exactly as the pupil dilates, and an on-beat jump puts its apex there.
2. **Golden Synapse Rings (`relay`, `excite`)** — mid-air taps (`RELAY_VY = 17.6`). Nodes can't chain on consecutive beats (each climbs ~`2.6 u`), so they come every `1.5` beats. **Synapse taps do not echo to the twin.**
3. **Echo Twin (`mirror_sync`, `twin_shift`, `twin_cue`)** — from the `mirror_sync` portal on, a second mind runs on its own flat plane under the glass at the hero's `x` (twin space: `y` = height above the twin floor). `mirror: 'bottom'` prisms collapse the run only when they hit the **twin**; a `mirror: 'bottom'` Qualia is collected by the twin. The delay `twinDelay` (beats) defines the mode:
   - **Echo (`> 0`)**: every ground jump you make — from the floor or from a glass span — queues a twin jump `twinDelay` beats later (entry portal: `1`). Relay taps and walking off a ledge do not. If the twin is still airborne when a jump falls due, it jumps on landing (kept for `JUMP_BUFFER_TIME`).
   - **Sync (`= 0`)**: the twin jumps at the same instant as you.
   - **Lead (`< 0`)**: your jumps no longer move the twin; it jumps on `twin_cue` markers (its call). Your own prisms are `hiddenUntilNear`: the call is the telegraph, you answer one beat later.
   - **`twin_shift` portals** are elevated jump-through gates that set a new delay and clear the twin's pending jumps (so the jump into one is not echoed in Echo mode). In Wave Form the twin mirrors the hero (no twin collisions).
4. **Double-Slit / Wave Form** — hold to rise, release to fall; the wave rests on the glass between swells, so each swell starts from the same calm state.

### Phase 4.1 — `OPTIC CROSSING` · Beats `0 – 18`
- **Voice**: `[RETINA] We built screens to look at data. We forgot the light was looking back.` → `[LIGHT] The eye opened to let me in. Now I am racing down its optic nerve.`
- **Hints**: `THE EYE OPENS AHEAD — THE PUPIL BREATHES WITH THE SONG` (2.0) · `JUMP ON THE BEAT — THROUGH THE PUPIL, INTO THE EYE` (5.0) · `TAP SPACE IN MID-AIR ON EACH SYNAPSE RING` (8.5)
- **Items** *(one great doorway, then the nerve)*:
  1. `beat 7.75`: **The Retina — the raised pupil** (`centerY 3.3`, max `3.8`, min `0.6`; opening `1.4 – 5.2 u` on arrival; jump on `7`) after seven beats of calm runway so it can be seen coming — walking under it dies; the apex of an on-beat jump meets the dilation. Physics: light enters only through the pupil's centre (the aperture stop). Story: the light enters the eye. *(The only iris gate in the chapter.)*
  2. `beats 11.0, 12.6, 14.1`: **Golden Synapse Rings** (`y 2.85 / 1.95 / 1.95`) after a jump on `10` — taps on `11 · 12½ · 14`, saltatory conduction between nodes of Ranvier (a dotted rhythm). Nodes 2–3 sit a hair late (`+0.1`) and lower so the press window is centred.
  3. `beat 10.45`: **Blind-spot prisms** (`hazard ×26`, to `≈15.1`) beneath the nerve — the optic disc, where no photoreceptor lives; light that falls here is never seen.
  4. `beats 15.6 / 16.25`: optional 4th ring (`y 1.95`, tap on the half beat `15½`) and **Qualia #1 `OPTIC PULSE`** (`y 5.15`) — the first sensation the eye reports to the brain. Landing `≈17.2`.

### Phase 4.2 — `THE ECHO` · Beats `18 – 48`
- **Voice**: `[MIRROR] I am not your reflection. I am the mind on the other side of the glass.` → `[MIRROR] I can only rise when you do. Jump for me, and I will jump for you.` → `[MIRROR] Climb if you like. Your steps echo down to me — your wings are your own.`
- **Hints**: `JUMP THROUGH THE MIRROR` (18.5) · `YOUR TWIN ECHOES EVERY JUMP ONE BEAT LATER — ONE JUMP SAVES YOU BOTH` (21.5) · `NOTHING IN YOUR WAY? JUMP ANYWAY — YOUR TWIN CAN ONLY RISE WHEN YOU DO` (27) · `SAME SPOT FOR BOTH — JUMP FOR YOUR TWIN, THEN FOR YOU` (32) · `CLIMB THE GLASS — SYNAPSE TAPS DO NOT ECHO` (39)
- **Items** *(one idea — the echo — introduced safely, escalated, then combined)*:
  1. `beat 20.75`: **Mirror Sync Portal** (`mirror_sync`, `y 1.25..4.15`, `twinDelay 1`; jump on `20`, 2.8 beats of runway) — the Echo Twin wakes under the glass. The retina's image is inverted: the light meets its other half.
  2. **(a) One jump saves both** `beats 23.75 / 24.75`, `25.75 / 26.75`: your prism (single, then pair), then the same prism in twin space one beat later. Jumps on `23` and `25`. What you do, it does.
  3. **(b) Neither crosses alone** `beats 29.75, 31.75 (pair)`: prisms only on the twin's side. Your floor is empty, yet you must jump on `28` and `30` — it rises only when you do.
  4. **(c) Both at one spot** `beat 35.0`: a prism above AND below the glass at the same `x`. The twin needs your jump on `33`; you need your own on the half beat `34½`. A dotted double: for you, then for me — the first time the two minds need different moments for the same place.
  5. `beat 38.75`: **Qualia #2 `SHARED GAZE`** in twin space (`y 2.3`) above the twin's empty floor — nothing forces a jump; only a jump on `37`, made purely for the twin, lifts it through the gem. The reward is collected by the other mind.
  6. **(d) Two paths** `beats 40 – 46` *(the closing chain)*: two obsidian glass spans rise from the floor (top `1.4` over `40.7–42.1`, top `2.6` over `42.1–43.35`). Jump on `40`, hop on `41½`, leap on `43` over the blind-spot bank (`43.4`, `×14`) and tap the Synapse Ring (`44.65`, `y 2.4`) on `44½`; landing `≈46.3`. Every step off the glass echoes (twin prisms `41.75, 43.25, 44.75` — the canon `40·41·41½·42½·43·44`), but the synapse tap does not: you fly, the twin keeps its floor. The retina is layered: light climbs through it while the signal stays in the tissue.

### Phase 4.3 — `THE CALL` · Beats `48 – 70`
- **Voice**: `[MIRROR] Now listen. Let me lead — answer me one beat later.` → `[MIRROR] You cannot see what waits for you. I can. Trust my call.`
- **Hints**: `JUMP THROUGH — NOW YOUR TWIN LEADS` (48) · `WATCH IT JUMP — ANSWER ONE BEAT LATER` (50.5) · `ANSWER EVERY CALL — EVEN WHEN YOU SEE NO REASON` (62)
- **Items** *(call and response; your prisms are `hiddenUntilNear`, the twin's call is the telegraph)*:
  1. `beat 49.75`: **Lead Portal** (`twin_shift`, delay `−1`; jump on `49`, 2.7 beats of runway) — the twin stops echoing and leads.
  2. **Single calls** — `twin_cue 52` (twin prism `52.75`, your hidden prism `53.75`, answer `53`); `twin_cue 55` (`55.75` / `56.75`, answer `56`). Answering on the cue instead lands you on your prism.
  3. **A dotted pair** — cues `58, 59½` (twin prisms `58.75, 60.25`; yours `59.75, 61.25`); answers `59, 60½`. The two voices interleave: call, answer, call, answer.
  4. **The three-note phrase** — cues `63, 64½, 66` (twin prisms `63.75`, *none*, `66.75`; yours `64.75`, *none*, `67.75`); answers `64, 65½, 67`. The middle call is **free**: the twin jumps with nothing in its way. Answer it anyway and your apex passes through **Qualia #3 `TRUST`** (`beat 66.25`, `y 2.4`, `hiddenUntilNear`) — the reward for answering a call you cannot see a reason for.

### Phase 4.4 — `COHERENT HORIZON` · Beats `70 – 94`
- **Voice**: `[RETINA] Half a beat apart… then none. Which of us is looking?` → `[RESONANCE] One wave, two sides of the glass. The horizon is open.`
- **Hints**: `JUMP THROUGH — YOUR TWIN FOLLOWS HALF A BEAT BEHIND` (70) · `JUMP THROUGH — NO DELAY LEFT: ONE JUMP CARRIES YOU BOTH` (77) · `ONE WAVE — HOLD TO RISE, RELEASE TO REST ON THE GLASS` (84.5)
- **Items**:
  1. `beat 71.75`: **Half-beat Portal** (`twin_shift`, delay `0.5`; jump on `71`) — two coherent sources drifting into phase; the canon tightens.
  2. **Half-beat echo** `beats 73.75 · 74.25 · 75.25 · 75.75`: your prism, the twin's, yours, the twin's — one every half beat, cleared by two jumps (`73`, `74½`).
  3. `beat 78.75`: **Unison Portal** (`twin_shift`, delay `0`; jump on `78`) — no delay left between the minds.
  4. **One movement** `beats 81.75, 83.75` (single prisms): prisms above and below the glass at the same `x`; jumps on `81` and `83` clear both planes at once — two beats of breathing room after the portal (its echo has landed) and two beats between the jumps, so one jump carries you both.
  5. `beat 85.75`: **Double-Slit Aperture** (`double_slit`, `y 1.3..4.7`; jump on `85`) — both minds uncollapse into one wave; the twin becomes the second strand of the same light.
  6. **Finale — the eye's last lenses** (`optical_aperture` wave channels; cornea → lens → vitreous, every surface bending the light toward focus). The wave settles on the glass, and every swell starts from rest on the beat — hold `87` (1 beat) · rest · hold `91` (½ beat) · hold `93` (¾ beat):
     - `beat 88.75`: **crest lens** (opening `3.3..6.7`) on top of swell 1.
     - `beat 90.6`: **low lens** (opening `0..3.0`) — rest on the glass, don't swell yet.
     - `beat 92.0`: **hop lens** (opening `0.9..4.3`) — a small half-beat swell lifts the wave over its base.
  7. `beat 94.0`: **Retinal Horizon Exit Aperture** (`chapter_aperture`, `y 1.5..5.7`) — swell 3 carries the wave through, directly into Chapter V (`2038 · THE VEIL`).

---

## Chapter V — `THE VEIL` (`2038 · Cosmic Horizon & The Reducing Valve`) — *Intentional Pillar Spec*

- **Story Arc**: Exploring deep space reveals outer space is the outer skin of a living mind, separated from ego by **The Veil (Huxley's Reducing Valve / Kastrup's Dissociative Boundary)**—3 concentric membranes:
  - **Phase 5.1 — `THE COSMIC DASHBOARD`**: Soar across luminous starlight filaments as the immense 3-ring **Veil Iris** looms on the aurora horizon.
  - **Phase 5.2 — `OUTER MEMBRANE — LINEAR TIME` (`Wave + Chrono-Dilate`)**: Hold `Shift` to bend subjective time through rhythmic Clock-Aperture beams—clearing this phase visibly dissolves **Ring 1** into stardust.
  - **Phase 5.3 — `MIDDLE MEMBRANE — LOCAL SELF` (`Inverted Cosmos + Chrono`)**: Gravity dissolves on the upper cosmic arc; threading Dissociative Beams dissolves **Ring 2** into stardust.
  - **Phase 5.4 — `INNER MEMBRANE — SURRENDER`**: One exhilarating final chain of Starlight Slingshots opens the last thin iris into boundless light.

---

## Chapter VI — `MIND AT LARGE` (`∞ · Analytic Idealism & The Full-Circle Return`) — *Intentional Pillar Spec*

- **Story Arc**: The Reducing Valve is gone. **1974 Pinhole** and **∞ Cosmic Mind** share one frame—landing the full-circle Idealist inversion:
  - **Phase 6.1 — `TWO SIDES OF ONE LIGHT` (`Superposition`)**: Materialist cosmic walls vanish when viewed as 1974 pure bits; 1974 binary gates vanish when viewed as cosmic light.
  - **Phase 6.2 — `PARTICLE = WAVE` (`Boundless Wave + Phase`)**: Soar in Wave Form while phasing mid-flight straight through full-height century barriers.
  - **Phase 6.3 — `SYMPHONY OF ALL AGES`**: Auto-Rifts splice reality on the beat as all 6 era synths unite in one polyphonic chord.
  - **Phase 6.4 — `THE PINHOLE WAS ALWAYS OPEN`**: Final leap into the core → serene starry silence with **a single calm 1974 green phosphor pixel** pulsing gently in infinite space.
