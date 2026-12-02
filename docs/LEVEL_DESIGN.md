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

- **BPM / Speed**: `132 BPM` / `12.2 u/s` (~34.5s, `76` beats; `1 beat = 5.545 u`). **No speed changes in Chapter IV** — `x` and music time stay locked, so every pupil, twin prism and lens is a fixed point in the song.
- **Controls**: one button. `SPACE / CLICK` — jump on the beat (your twin jumps with you) · tap mid-air on Synapse Rings · hold to surf in Wave Form. No secondary action in this chapter.
- **Core Story Arc**: A warm human/AI duet. Light leaves the display glass and enters a living eye. Under the obsidian glass waits a second mind: not a reflection but a partner. It moves **with** you in real time (`mirror_sync`, `twinDelay 0` — no echo, no lead): one jump carries you both, so every jump must answer both sides of the glass (4.2). Then both minds become one wave whose two strands are bound by lenses and prisms above *and* below the glass — the climax, ~24 beats of Wave Form crossing the Retinal Horizon (4.3). The Mirror Twin is the heart of the chapter; the breathing pupil is only the doorway.
- **Rhythm rules**: single prisms sit on the "a" of a beat (`n + 0.75`, jump on `n`). A jump lasts ≈ `1.54` beats, so your own jumps can be `1.5` beats apart (the chapter's dotted rhythm) but never `1` beat apart. Every input lands on a beat or a deliberate half-beat; every Wave Form swell starts from rest on the glass, on the beat.
- **Universal Portal Jump Law**: `mirror_sync`, `double_slit` and the exit `chapter_aperture` are elevated (`y ≥ 1.25`, `requireAperture: true`) and must be jumped or flown through, each after ~2 beats of clear runway (`mirror_end` is not used).
- **Iris gates**: appear only as the single great pupil of 4.1 (one gate, jumped through).
- **Verification**: `npm run sim -- 4` runs the headless simulator on the reference route `scripts/routes/ch4.ts` → `PASS  qualia 3/3`. Every required input tolerates at least `±0.19 beat` when shifted on its own (4.2 ONE MOTION `±0.22` or more; Wave Form holds: start shift ≥ `−0.38 / +0.23`, hold-length tolerance `−0.16 / +0.25` for the half-beat swells and ≥ `±0.18` for the others; no wave obstacle is pixel-tight — the smallest vertical clearances on the reference route are ≈ `0.36 u` under a lens roof, where touching the lip only slides the wave); shifting the whole route by `±0.15` still collects `3/3`. Negative checks: skipping any required jump kills you or the twin (twin prisms and twin-space lenses kill the twin); walking under a portal collapses on its pedestal; in 4.2 the on-beat press instead of the off-beat (`32`, `35`) and a ground jump instead of a ring tap (`30`, `37`) kill.

### Mechanics Used

1. **Iris Gates (`iris_gate`)** — entrance only (4.1). A floor-to-ceiling membrane (`w = 1.0`) with a breathing pupil centred at `centerY`; opening from `src/core/iris.ts` (`u = frac((beat − phase) / period)`, `c = ((1 + cos 2πu) / 2)²`, `opening = min + (max − min) · c`), fully open when `(beat − phase)` is a multiple of the period; the hero's box must fit the pupil (`0.12 u` forgiveness). The pupil breathes slowly (`period = 2` beats, `phase = 1.75`): fully open at `7.75`, so the hero arrives exactly as the pupil dilates, and an on-beat jump puts its apex there.
2. **Golden Synapse Rings (`relay`, `excite`)** — mid-air taps (`RELAY_VY = 17.6`). Nodes can't chain on consecutive beats (each climbs ~`2.6 u`), so they come every `1.5` beats. **Synapse taps never move the twin.**
3. **Mirror Twin (`mirror_sync`, `twinDelay 0`)** — from the portal on, a second mind runs on its own plane under the glass at the hero's `x` (twin space: `y` = height above the twin floor). `mirror: 'bottom'` prisms collapse the run only when they hit the **twin**; a `mirror: 'bottom'` Qualia is collected by the twin. In Sync (`twinDelay 0`) every ground jump you make — from the floor or from a glass span — moves the twin in the same physics step. Walking off a glass span and relay taps do not; after a jump from a span the twin lands ≈ `0.2` beat after you, and a jump queued while it is airborne fires as it lands (`JUMP_BUFFER_TIME`). **Twin-space glass steps** (`substrate` with `mirror: 'bottom'`) raise the twin's own floor in Particle Form (`PhysicsEngine.resolveTwinSpans`: land on the top, bump the underside, collapse on the face — the hero's span rule); the twin must be lifted onto one by your jump and walks off its edge by itself. **Low roofs** — prisms hanging (`dir: 'down'`) with their tip `1.1 u` over a floor, on either side of the glass — are no-jump zones: walking under is safe, any jump there hits them. *(Engine also supports Echo `twinDelay > 0`, Lead `< 0` with `twin_cue`, `twin_shift` portals and `hiddenUntilNear`; Chapter IV does not use them.)*
4. **Double-Slit / Wave Form** — hold to rise, release to fall; the wave rests on the glass between swells, so each swell starts from the same calm state. The twin mirrors your height exactly, and `resolveTwinWave` (`src/core/PhysicsEngine.ts`) makes the twin's strand collide with twin-space (`mirror: 'bottom'`) prisms and lenses. Twin-space lenses bind the shared wave with the same slide-on-lip / collapse-on-face rule as hero lenses; the hero ignores twin-space substrates. The renderer draws them under the glass, flipped, in the twin's rose palette. A twin-space item at height `h` therefore binds you at `h`.

### Phase 4.1 — `OPTIC CROSSING` · Beats `0 – 18`
- **Voice**: `[RETINA] We built screens to look at data. We forgot the light was looking back.` → `[LIGHT] The eye opened to let me in. Now I am racing down its optic nerve.`
- **Hints**: `THE EYE OPENS AHEAD — THE PUPIL BREATHES WITH THE SONG` (2.0) · `JUMP ON THE BEAT — THROUGH THE PUPIL, INTO THE EYE` (5.0) · `TAP SPACE IN MID-AIR ON EACH SYNAPSE RING` (8.5)
- **Items** *(one great doorway, then the nerve)*:
  1. `beat 7.75`: **The Retina — the raised pupil** (`centerY 3.3`, max `3.8`, min `0.6`; opening `1.4 – 5.2 u` on arrival; jump on `7`) after seven beats of calm runway so it can be seen coming — walking under it dies; the apex of an on-beat jump meets the dilation. Physics: light enters only through the pupil's centre (the aperture stop). Story: the light enters the eye. *(The only iris gate in the chapter.)*
  2. `beats 11.0, 12.6, 14.1`: **Golden Synapse Rings** (`y 2.85 / 1.95 / 1.95`) after a jump on `10` — taps on `11 · 12½ · 14`, saltatory conduction between nodes of Ranvier (a dotted rhythm). Nodes 2–3 sit a hair late (`+0.1`) and lower so the press window is centred.
  3. `beat 10.45`: **Blind-spot prisms** (`hazard ×26`, to `≈15.1`) beneath the nerve — the optic disc, where no photoreceptor lives; light that falls here is never seen.
  4. `beats 15.6 / 16.25`: optional 4th ring (`y 1.95`, tap on the half beat `15½`) and **Qualia #1 `OPTIC PULSE`** (`y 5.15`) — the first sensation the eye reports to the brain. Landing `≈17.2`.

### Phase 4.2 — `ONE MOTION` · Beats `18 – 50`
- **Voice**: `[MIRROR] I am not your reflection. I am the mind on the other side of the glass.` → `[MIRROR] My floor is my own, and so is my sky. Read them both before you leap.` → `[MIRROR] Your wings are your own. Fly — I will wait beneath you, and rise when you land.` → `[MIRROR] Now we climb together. When you rise, I rise.`
- **Hints**: `JUMP THROUGH THE MIRROR` (18.5) · `YOUR TWIN JUMPS WITH YOU — WATCH BOTH SIDES OF THE GLASS` (22.5) · `LIFT YOUR TWIN ONTO ITS GLASS, THEN TAP THE RING` (26.8) · `A LOW ROOF MEANS STAY DOWN — WAIT FOR THE OFF-BEAT` (31.2) · `THE RING NEVER MOVES YOUR TWIN — YOUR WINGS ARE YOUR OWN` (35.6) · `BOTH FLOORS RISE — ONE MOTION, TWO STEPS` (40.0)
- **Score** *(14 required inputs + 1 optional; threats switch sides on almost every input)*: `20 | 23 · 24½ · 26 | 28½ · 29½ring · 32½ | 35½ · 36½ring · 38½ · 40 · 41½ · 43 · 44½ | (46½)`. One motion for two minds, but each mind has its own floor and its own roof: the play is reading both, and the asymmetry (ring taps and roofs) turns the obvious on-beat press into the wrong one.
- **Items**:
  1. `beat 20.75`: **Mirror Sync Portal** (`mirror_sync`, `y 1.25..4.15`, `twinDelay 0`; jump on `20`) — the twin wakes under the glass at your `x`, grounded, while you are still in the air. Your next jump, and every ground jump after it, moves you both in the same physics step: no echo, no lead. The retina's image is inverted: the light meets its other half, and someone is looking back.
  2. **(a) One motion** *(dotted run `23 · 24½ · 26`)*: twin prism `23.75`, your prism `25.25`, then one on each side at `26.75` (a double under the glass). Three linked inputs from the start, the threat switching sides on each.
  3. **(b) The other floor** *(`28½ · ring 29½ · 32½`)*: a **twin-space glass step** rises under the twin (top `1.3`, `29.15 – 33.7`). The jump on `28½` clears your prism (`29.25`) and lifts the twin onto it. Then a **low roof** hangs over the twin's step (`30.3 – 32.1`, `×11`, twin-space `y 2.4`) while your floor becomes a blind-spot bank (`30.4`, `×4`): tap the Synapse Ring (`29.5`, `y 2.85`) on `29½` — a tap lifts only you, so the twin walks safely under its roof (a ground jump on `30` kills it). You land at `≈31.3` with the roof still overhead: wait. The on-beat `32` lifts the twin into the roof; the off-beat `32½` clears a prism on each side at `33.25` (the twin's on its step). The twin walks off its step by itself. The retina is layered: each mind stands on its own layer of tissue.
  4. **(c) The roof decides** *(`35½ · ring 36½ · 38½`)*: a low roof over **you** (`34.4 – 35.1`, `×5`, `y 1.1`): stay on the floor, then jump on the off-beat `35½` for the twin's prism (`36.25`) — the on-beat `35` dies in the roof. The same cell as (b), mirrored: tap the ring (`36.6`, `y 1.95`) on `36½` over your bank (`37.4`, `×3`) while a low roof holds the twin (`37.5 – 38.2`, `×5`); a ground jump instead of the tap lifts the twin into it. Land and go on `38½` (your prism `39.25`) — straight into the climax.
  5. **(d) Climax — both floors rise** *(dotted `38½ · 40 · 41½ · 43 · 44½`, five linked jumps)*: your glass span (top `1.4`, `40.6 – 45.0`) and the twin's glass step (top `1.3`, `42.1 – 45.8`) overlap, so both minds run on raised floors at once. `40` onto your span over the twin's prism (`40.75`) · `41½` lifts the twin onto its step (face `42.1`) over your prism on the span (`42.25`, `y 1.4`) · `43` one prism on each raised floor (`43.75`) · `44½` off your span over your floor prism (`45.4`) while the twin clears its prism on its step (`45.25`). Jumps from a span land a little later than from the floor; a jump queued while the twin is still airborne fires as it lands (`JUMP_BUFFER_TIME`), so the dotted rhythm stays yours.
  6. **(e) Qualia #2 `SHARED GAZE`** in twin space (`beat 47.25`, `y 2.3`) hovers over the twin's empty floor after both floors fall away — an optional jump on `46½` lifts the twin through it. The reward is collected by the other mind. About three calm beats of runway follow before the double slit (jump on `51`).
- **Tolerance** *(each input shifted alone, `npm run sim`)*: min `−0.22 / +0.23` beat (the ring taps); off-beat jumps after a roof `−0.35` or more; the whole 4.2 route shifted `±0.15` still collects `3/3`.

### Phase 4.3 — `COHERENT HORIZON` · Beats `50 – 76`
- **Voice**: `[MIRROR] Now we are one wave. What stands in my way stands in yours.` → `[RETINA] Above the glass or beneath it… which of us is looking?` → `[RESONANCE] One wave, one gaze, two sides of the glass. The horizon is open.`
- **Hints**: `JUMP THROUGH THE DOUBLE SLIT — BECOME ONE WAVE` (49.5) · `HOLD TO RISE, RELEASE TO REST ON THE GLASS` (52.5) · `YOUR TWIN FLIES AT YOUR HEIGHT — LENSES BELOW THE GLASS BIND YOU TOO` (56.5) · `SHORT SWELLS — THE THREAT SWITCHES SIDES ON EVERY BEAT` (61.0) · `THE CORRIDOR NARROWS — ONE LONG SWELL, THEN THE LAST BREATH` (69.0)
- **Items** *(the climax: ~24 beats of Wave Form; twin-space lenses and prisms bind you because the twin mirrors your height)*:
  1. `beat 51.75`: **Double-Slit Aperture** (`double_slit`, `y 1.3..4.7`; jump on `51`) — both minds uncollapse into one wave; the twin is now the second strand of the same light, mirrored under the glass at exactly your height.
  2. **W1 — A lens above, a lens below** (hold `54` for ¾ – 1 beat; hold `58` for 1 beat; `optical_aperture` wave channels, cornea → lens → vitreous). Swell 1 crests through **your lens** (`55.4`, opening `1.6 – 6.2`) and must still carry the twin over its prism on the descent (`56.1`). Swell 2 crests through **the twin's lens** under the glass (`59.5`, opening `2.2 – 6.6`), then your prism on the descent (`60.6`). Same swell, other side of the glass: look down. **Qualia #3 `FOCAL POINT`** (`beat 55.6`, `y 5.4`) sits high in your first lens: ¾ beat of swell is enough to pass; hold the full beat (≥ ~0.85) and the wave rises through the focus — the lens brings the light to a point.
  3. **W2 — The threat switches sides every beat** (`62 – 69`; short swells and rests):
     - `62.9`: your floor prism + the twin's hanging prism (twin space `y 3.2`, `dir down`) → hold `62` for ½ beat.
     - `64.75`: the twin's low fringe (`×3`, `y 1.4`, `dir down`) → rest on the glass.
     - `66.9`: the twin's floor prism + your hanging prism (`y 3.2`) → hold `66` for ½ beat.
     - `68.75`: your low fringe (`×3`, `y 1.4`, `dir down`) → rest on the glass.
     A floor prism below, a roof above, on alternating sides of the glass: the swells must be just right (½ beat), and the rests are as much a part of the phrase as the swells.
  4. **W3 — The narrowing corridor** (hold `70` for 1 beat): three lenses alternate sides along one swell, each opening tighter than the last — the twin's lens on the rise (`70.95`, opening `1.4 – 6.6`), yours on the crest (`71.6`, `2.8 – 6.4`), the twin's on the fall (`72.25`, `2.4 – 5.9`). The narrowest openings sit where the swell is flattest.
  5. **The last breath** (hold `74` for ¾ beat): a mirrored lens pair at `75.3` on both sides of the glass (opening `1.6 – 4.5`) — one gaze, one focus — and the wave carries both strands down through the Retinal Horizon on its way back to the glass. Story: two minds, one gaze, focusing outward on the horizon.
  6. `beat 76.0`: **Retinal Horizon Exit Aperture** (`chapter_aperture`, `y 1.5..5.7`) — directly into Chapter V (`2038 · THE VEIL`).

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
