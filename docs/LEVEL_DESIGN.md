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
- Runs roughly 45 seconds over 96 authored beats at 120 BPM. The Overclock portal raises the running speed by 24%.
- **Boot & Clock → Leaving the Line → Excitation** introduces jumping over a single spike, riding a boost pad, collecting coins, tapping a Jump Orb in mid-air, and holding and releasing jump on the stairs.
- **Signal Trace → Feedback** combines low passages, descending shelves, and a raised boost pad. A jump and orb tap cross the long spike bank before a pad and orb launch the player through Overclock.
- **Buffer Overflow** opens with two quick jumps between ledges. After another boost and a low passage, staggered shelves lead to a choice at the exit. A floor jump clears the portal, and the higher orb route adds a fifth coin.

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
- **Narrative Intent**: The thematic centerpiece of Chapter II. Passing between two luminous crescents, the hero **uncollapses into a flowing dual-strand sinusoidal Wave of Light** (`WaveRibbon`), weaving brisk high-amplitude constructive bands of a literal **Quantum Interference Pattern** until a golden **Photon Detector** observes it and collapses it back into a Particle!
- **Telemetry**:
  - At beat `44.75`, `[LAB_87] DOUBLE-SLIT APERTURE CROSSED. ERROR: WAVEFORM UNCOLLAPSED.`
  - Beat `54.0`: `[SIGNAL] I am not a point. I am a ripple moving through every path at once.`
  - Beat `66.5`: `[DETECTOR] MEASUREMENT TAKEN. WAVE COLLAPSED BACK TO PARTICLE.`
- **Item-by-Item Breakdown**:
  1. At beat `43.0`, jump through the **Double-Slit Aperture** (`double_slit`, `y = 1.35..4.85`). Twin crescents frame the opening above the pedestal. A dotted particle trail enters from the left and splits into two wave strands on the right, previewing the transformation into **`WaveRibbon`**.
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
- **Core Story Arc**: Silicon now renders whole 3D worlds. Every phase proves a different property of **constructed observer-dependent reality**: wireframes only solidify under observation, gravity is merely a signed variable (`g = -g`), depth pivots behind the observer along a 2-lane Z-corridor switched with `SHIFT / RIGHT-CLICK`, and finally the Wave breaks straight out of the receding monitor Viewport Frames toward the human eye.
- **Universal Portal Jump Law**: All 5 Chapter III portals (`invert_y`, ceiling-mounted `restore_y`, `z_fold`, 2-lane-wide `z_unfold`, `double_slit`, plus `chapter_aperture`) enforce `requireAperture: true` above solid emitter pedestals.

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
  1. `beat 41.0`: Elevated **Z-Axis Fold Portal** (`z_fold`, `y = 1.25..4.15`) triggering a smooth cinematic 90° camera orbit over a **`4.6`-beat lead-in runway** onto the Left lane (`-1`) of the 2-lane vector speedway (`1.12x` speed, bright center divider, active-lane cyan guide strip, `SHIFT / RIGHT-CLICK` toggles Left ↔ Right).
  2. `beats 45.6 – 66.4`: **11 Escalating 2-Lane 1998 Hardware Obstacles** (machined armored data bulkheads with glowing plasma conduits & hazard kickplates, plus dual-emitter horizontal laser tripwires) culminating in the **Vanishing-Point Climax Gate `[1]`** (`beat 66.4`) with **Qualia #3 (`3D VECTOR PRISM`, `y = 0.55`, Left lane `-1`)** gleaming in the open lane.
  3. `beat 69.2`: **Wide 2-Lane Z-Unfold Arch** (`z_unfold`, `y = 1.25..4.45` spanning both lanes above a low jumpable pedestal)—jump cleanly from either lane to orbit smoothly back to 2D.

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
- **Iris gates**: Chapter IV has only the single great pupil of 4.1 (one gate, jumped through, no `passGate`). Chapter V reuses the iris as a portal (the Cosmic Eye, see Phase 5.3).
- **Verification**: `npm run sim -- 4` runs the headless simulator on the reference route `scripts/routes/ch4.ts` → `PASS  qualia 3/3`. Every required input tolerates at least `±0.19 beat` when shifted on its own (4.2 ONE MOTION `±0.22` or more; Wave Form holds: start shift ≥ `−0.38 / +0.23`, hold-length tolerance `−0.16 / +0.25` for the half-beat swells and ≥ `±0.18` for the others; no wave obstacle is pixel-tight — the smallest vertical clearances on the reference route are ≈ `0.36 u` under a lens roof, where touching the lip only slides the wave); shifting the whole route by `±0.15` still collects `3/3`. Negative checks: skipping any required jump kills you or the twin (twin prisms and twin-space lenses kill the twin); walking under a portal collapses on its pedestal; in 4.2 the on-beat press instead of the off-beat (`32`, `35`) and a ground jump instead of a ring tap (`30`, `37`) kill.

### Mechanics Used

1. **Iris Gates (`iris_gate`)** — entrance only in this chapter (4.1; Chapter V reuses the builder primitive with `passGate: 'invert_y'` as the Cosmic Eye portal, see Phase 5.3). A floor-to-ceiling membrane (`w = 1.0`) with a breathing pupil centred at `centerY`; opening from `src/core/iris.ts` (`u = frac((beat − phase) / period)`, `c = ((1 + cos 2πu) / 2)²`, `opening = min + (max − min) · c`), fully open when `(beat − phase)` is a multiple of the period; the hero's box must fit the pupil (`0.12 u` forgiveness). The pupil breathes slowly (`period = 2` beats, `phase = 1.75`): fully open at `7.75`, so the hero arrives exactly as the pupil dilates, and an on-beat jump puts its apex there.
2. **Golden Synapse Rings (`relay`, `excite`)** — mid-air taps (`RELAY_VY = 17.6`). Nodes can't chain on consecutive beats (each climbs ~`2.6 u`), so they come every `1.5` beats. **Synapse taps never move the twin.**
3. **Mirror Twin (`mirror_sync`, `twinDelay 0`)** — from the portal on, a second mind runs on its own plane under the glass at the hero's `x` (twin space: `y` = height above the twin floor). `mirror: 'bottom'` prisms collapse the run only when they hit the **twin**; a `mirror: 'bottom'` Qualia is collected by the twin. In Sync (`twinDelay 0`) every ground jump you make — from the floor or from a glass span — moves the twin in the same physics step. Walking off a glass span and relay taps do not; after a jump from a span the twin lands ≈ `0.2` beat after you, and a jump queued while it is airborne fires as it lands (`JUMP_BUFFER_TIME`). **Twin-space glass steps** (`substrate` with `mirror: 'bottom'`) raise the twin's own floor in Particle Form (`PhysicsEngine.resolveTwinSpans`: land on the top, bump the underside, collapse on the face — the hero's span rule); the twin must be lifted onto one by your jump and walks off its edge by itself. **Low roofs** — prisms hanging (`dir: 'down'`) with their tip `1.1 u` over a floor, on either side of the glass — are no-jump zones: walking under is safe, any jump there hits them. *(Engine also supports Echo `twinDelay > 0`, Lead `< 0` with `twin_cue`, `twin_shift` portals and `hiddenUntilNear`; Chapter IV does not use them.)*
4. **Double-Slit / Wave Form** — hold to rise, release to fall; the wave rests on the glass between swells, so each swell starts from the same calm state. The twin mirrors your height exactly, and `resolveTwinWave` (`src/core/PhysicsEngine.ts`) makes the twin's strand collide with twin-space (`mirror: 'bottom'`) prisms and lenses. Twin-space lenses bind the shared wave with the same slide-on-lip / collapse-on-face rule as hero lenses; the hero ignores twin-space substrates. The renderer draws them under the glass, flipped, in the twin's rose palette. A twin-space item at height `h` therefore binds you at `h`.

### Phase 4.1 — `OPTIC CROSSING` · Beats `0 – 18`
- **Voice**: `[RETINA] We built screens to look at data. We forgot the light was looking back.` → `[LIGHT] The eye opened to let me in. Now I am racing down its optic nerve.`
- **Hints**: `THE EYE OPENS AHEAD — THE PUPIL BREATHES WITH THE SONG` (2.0) · `JUMP ON THE BEAT — THROUGH THE PUPIL, INTO THE EYE` (5.0) · `TAP SPACE IN MID-AIR ON EACH SYNAPSE RING` (8.5)
- **Items** *(one great doorway, then the nerve)*:
  1. `beat 7.75`: **The Retina — the raised pupil** (`centerY 3.3`, max `3.8`, min `0.6`; opening `1.4 – 5.2 u` on arrival; jump on `7`) after seven beats of calm runway so it can be seen coming — walking under it dies; the apex of an on-beat jump meets the dilation. Physics: light enters only through the pupil's centre (the aperture stop). Story: the light enters the eye. *(The only iris gate in this chapter.)*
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

## Chapter V — `THE VEIL` (`2038 · Cosmic Horizon & The Reducing Valve`) — *Approved Redesign Spec*

- **BPM / Speed**: `140 BPM` / `12.8 u/s` (`~39.4 s`, `92` beats; `1 beat = 5.486 u`). **Zero hero speed changes (`clockBoost = 1.0`)** — `hero.x` and `musicTime` stay 100% locked to the song so every shutter, clock-hand, orbital bridge, and aperture sits at a fixed musical point.
- **Controls**:
  - `SPACE / CLICK` — Jump, link Orbital Slingshots & surf smoothly in Wave Form.
  - `HOLD SHIFT / RIGHT-CLICK` — **Photon Frame** ($\Delta\tau = 0$): freeze the Veil's external clock (`veilTime`) while your light glides through at full speed; release to let time snap elastically back onto the beat.
- **Physics & Metaphysical Grounding**:
  - **Special Relativity (Photon Reference Frame)**: For light traveling at $c$, proper time is zero ($\Delta\tau = 0$) — light itself does not experience linear time. Linear time is the first filter imposed by **Huxley's Reducing Valve / Kastrup's Dissociative Boundary**.
  - **The Inversion**: Outer space is the outer skin of a living mind. As the three concentric membranes of The Veil shatter one by one, freezing time peels back the cosmic dashboard like an X-ray—revealing the previous four eras (`1974`–`2024`) stacked underneath the stars, culminating in an unbroken wall of light that only dissolves through stillness (`SHIFT`) to crack open the first vertical **1974 CRT Rift** into Chapter VI.
- **Universal Portal Jump Law**: Every Membrane Ring Aperture, Double-Slit, Photon Detector, and Exit Aperture is elevated (`y ≥ 1.25 u`, `requireAperture: true`) with clean runway.
- **Verification Target**: `npm run sim -- 5` with `scripts/routes/ch5.ts` → `PASS  qualia 3/3`, single-input timing tolerances verified (both `SPACE` and `SHIFT` hold/release windows), plus negative checks proving frozen shutters, anti-phase releases, orbital bridges, the Cosmic Eye (walking under, jumping without `SHIFT`, `SHIFT` without a jump, and releasing `SHIFT` at `58.0` all die; vitest cases in `tests/routes.test.ts`), the Horizon Roll, and the Surrender Wall cannot be trivially bypassed.

### Core Mechanics & Engine Systems

1. **Elastic Beat-Locked `veilTime` + Generous Diegetic Halo (`src/core/PhysicsEngine.ts`, `src/core/veil.ts`, `src/render/HeroVisual.ts`)**:
   - `hero.x`, hero physics, and `musicTime` **never slow down**.
   - **While `SHIFT` is held (`chronoActive === true`)**: `veilTime` freezes solid (`d(veilTime)/dt = 0`). All Veil mechanisms lock in place at the exact pose when `SHIFT` was pressed.
   - **When `SHIFT` is released (`chronoActive === false`)**: `veilTime` springs elastically forward to rejoin `musicTime` over `~0.28 s` (`veilTime += min(lag, dt * max(4.5, lag * 10.5))`). Frozen objects visually zip forward into lock with the downbeat, preventing cumulative phase drift across phrases while preserving crisp hold → release timing puzzles.
   - **Diegetic Chrono Halo (Option 2A)**: A 24-segment glowing cyan arc orbits the hero (`HeroVisual.ts`) and syncs with the `PHOTON FRAME` strip in `HudManager.ts`. Generous `~4.85`-beat continuous hold capacity (`~2.08 s` — far wider than any `1–1.5`-beat obstacle hold) with crisp `~1.6`-beat recharge on release. Inside the Phase 5.4 **Surrender Wall** approach zone, holding `SHIFT` **reverses drain into an infinite gold-white flare (`∞`)**, visually breaking the finite gauge as the Veil stops resisting.
   - **Audio (`SynthEngine.ts` + `SfxEngine.ts`)**: The 140 BPM pulse stays locked. Holding `SHIFT` sweeps drums/bass into a submerged heartbeat (`720 Hz` lowpass) while blooming a crystalline sustained D-Dorian chord; releasing snaps the filter open with a velocity-scaled clockwork whoosh.
2. **Clock-Aperture Shutters (`veil_shutter`)**:
   - Opposing top/bottom cosmic blades driven by `veilTime` via `src/core/veil.ts` (single source of truth for physics & rendering). Two modes: **Breathing** (opening widens/closes on the beat) and **Gliding** (a generous `4.5 u` window slides vertically). Wave Form includes `0.38 u` lip-slide forgiveness on open shutters. Frozen shutters display a crisp cyan-white crystalline rim.
3. **Rotating Dissociative Clock-Hands (`clock_beam`)**:
   - Pocket watches at "6 o'clock" pivoting around `(x, centerY)` on `veilTime`: a long slender lance-tipped **minute hand** reaching the dial radius (`length / 2`) and a short, broad leaf-shaped **hour hand** (`CLOCK_HOUR_HAND_RATIO = 0.6` of it) pointing the opposite way, over a faint dial (ring at the minute hand's reach, 12 hour ticks, crown and bow; the dial counter-rolls with the Horizon Roll so 12 o'clock stays on top). Both hands are lethal along their whole length and nothing else is: `getClockBeamSegment` returns the honest hour-tip → hub → minute-tip segment, checked with an oriented-segment Liang-Barsky hurtbox test (`CLOCK_BEAM_HALF_THICKNESS = 0.22`). `periodBeats` is a half-turn, so the full watch cycle is `2 × periodBeats` (the long hand alternates up/down when vertical); each instance's `phaseBeats` is chosen so the minute hand is the one sweeping the play line at the crossing. Freeze it flat to glide cleanly past, then release to let the hands sweep clear.
4. **Orbital Starlight Bridges (`orbital_bridge`)**:
   - Curved starlight platforms orbiting along faint dotted celestial paths on `veilTime`. Two bridges share one orbit phase (`periodBeats: 6`), so a single `SHIFT` hold freezes both: unfrozen they stay sunk below the carpet, frozen they hang as a rising two-step staircase you hop across (with toe-clear jump forgiveness on `SHIFT` release).
5. **Cosmic Horizon Roll (`CameraRig.ts` + `veilTime`, Option 1B)**:
   - True 3D camera-up roll (`0° → 180° → 0°`, zero viewport corner clipping) driven by `veilTime` during Phase 5.3 (`beats 58.5 – 70.0`). Jumping through the Cosmic Eye (`iris_gate` with `passGate: 'invert_y'`, `58.5`; `SHIFT` held to freeze the pupil open) launches the hero to the ceiling as the cosmos rolls smoothly `0° → 180°` (`58.4 – 59.9`; holding `SHIFT` through the Eye delays the roll until release) into a rock-steady, wider inverted camera framing (suppressing `SHIFT` zoom-in while upside-down). Over **3 full beats of obstacle-free orientation runway** follow (anchored by glowing Qualia #3 at `61.2`) before two cleanly separated no-jump `SHIFT` set-pieces (a wide ceiling-flush shutter at `63.2` and a single slow rotating clock-hand at `66.4`), followed by `~2.4` beats of space into a wide, forgiving elevated `restore_y` portal (`68.8`, `3.8 u` window) that rolls the universe smoothly upright (`180° → 0°`) onto Phase 5.4's runway.
6. **Physical 3D Veil Membranes (`veil_membrane` + upgraded `VeilIris.ts`)**:
   - Cathedral-scale 3-ring astronomical astrolabe that unfolds in 4 staggered stages across `beats 8.0 – 17.5` after escaping Gargantua: Ring 1 (hexagonal brass-rose clockwork), Ring 2 (octagonal violet horizon), Ring 3 (24-segment cyan-white optical iris). Each ring pairs with an elevated play-line portal (or the Surrender Wall for Ring 3); crossing it emits `membrane_shatter` and explodes that ring past the camera into stardust (`◎◎◎` → `◎◎` → `◎` → `OPEN`).
7. **X-Ray Reality Shader (`uVeilXray`) & 1974 Rift Crack (`uVeilRiftCrack`)**:
   - Starting in Phase 5.3, holding `SHIFT` turns the low-luminance deep-space backdrop translucent, revealing ghostly `1974` green phosphor oscilloscope traces, `1987` gold PCB lines, and `1998` cyan wireframes beneath the aurora.
   - Clearing the Surrender Wall in Phase 5.4 ramps `uVeilRiftCrack` (`0 → 1`), splitting a razor-sharp vertical `shade1974CRT` tear down the cosmic sky accompanied by a single 1974 1-bit phosphor ping.
8. **The Surrender Wall (`surrender_wall`)**:
   - Floor-to-ceiling unbroken curtain of luminous white-gold light at the climax of Phase 5.4. Solid in linear time; melts into passable shimmering stardust only while holding `SHIFT` (entering the Still Point, where the finite Chrono halo breaks into `∞`).

### Phase 5.1 — `THE OUTER SKIN` · Beats `0 – 22`
- **Intent**: Begin in stark, cold deep space approaching a colossal, screen-filling Gargantua Black Hole (`event_horizon`) that serves as both the gateway into The Veil and the diegetic origin of the Photon Frame (`SHIFT`), then teach releasing `SHIFT` with Anti-Phase Shutters before shattering Ring 1.
- **Voice**:
  - `0.5 – 7.6` `[HORIZON]`: *"We flew outward into deep space—straight toward an Event Horizon where time stops."*
  - `8.8 – 21.5` `[THE VEIL]`: *"Beyond the Horizon lies the outer skin of a living mind. Release SHIFT to let time snap back."*
- **Hints**: `AHEAD: GARGANTUA — ITS GRAVITY WILL PULL YOU INTO THE EVENT HORIZON` (`0.8`) · `HOLD SHIFT TO BECOME LIGHT (Δτ = 0) — ESCAPE THE BLACK HOLE` (`3.8`) · `ANTI-PHASE SHUTTERS — HOLD SHIFT TO FREEZE THE FIRST, RELEASE SO THE SECOND OPENS` (`9.8`) · `FREEZE THE CLOCK-HAND FLAT — THEN JUMP THROUGH THE OUTER MEMBRANE` (`17.5`)
- **Key Beats**:
  1. `0 – 8.8`: **The Event Horizon Escape** (`event_horizon`, `beat 6.8..7.3`) — a monumental 2-layer custom-GLSL Gargantua Black Hole (`30 u × 22 u` rear core with inward gravitational suction streamlines + `z = +1.45` foreground accretion belt passing in front of the hero) towering across stark deep space with real screen-space Einstein lensing. With zero artificial barrier walls, Gargantua's gravity itself tugs at the hero on approach (near-miss lift, tilt, and amber sparks streaming into the black hole). Failing to hold `SHIFT` triggers a bespoke `1.25 s` **Singularity Capture** death: Gargantua yanks the hero off the floor along a tightening spiral, spaghettifying and redshifting it into the core before imploding. Holding `SHIFT` (`Δτ = 0`) freezes Gargantua into crystalline sapphire-cyan and triggers a **Relativistic Escape** on the hero (Lorentz photon-streak warp + glowing light-cone bow shock chevron + 5 Doppler-shifted chromatic afterimage ghosts), peeling a concentric Einstein Ring off Gargantua's rim to reveal the living neural sky and staggered 3D unfolding of the 3-Ring Cathedral Astrolabe (`beats 8.0–17.5`).
  2. `12.5` & `16.5`: Anti-Phase Shutter Pair (hold `SHIFT` through Shutter A, release so Shutter B snaps open), with an optional jump (`13.3`) collecting **Qualia #1 (`STILL SECOND`)** at `14.1`.
  3. `19.0`: First Rotating Clock-Hands (`clock_beam`, `b.clockBeam(19.0, 2.2, 4.4, { periodBeats: 2, phaseBeats: 16.0, spinDir: 1 })`) — at `19.0` the minute hand stands down to the floor; freeze it flat (press `17.34 – 18.34`) and glide beneath it.
  4. `21.5`: Elevated **Outer Membrane Aperture** (`veil_membrane`, Ring 1) → Ring 1 shatters past the camera (`◎◎◎` → `◎◎`).

### Phase 5.2 — `LINEAR TIME` · Beats `22 – 46`
- **Intent**: Uncollapse into Wave Form — right hand (`SPACE`) flies space, left hand (`SHIFT`) conducts time — culminating in shattering Ring 2.
- **Voice**:
  - `22.5 – 33.5` `[THE VEIL]`: *"Time is how separation measures itself. Hold one breath open—then let the cosmos catch up."*
  - `34.0 – 45.5` `[LIGHT]`: *"My body is the wave. My stillness is the clock."*
- **Hints**: `JUMP THROUGH DOUBLE-SLIT — SPACE FLIES SPACE, SHIFT HOLDS TIME` (`22.0`) · `FREEZE EACH CLOCK-HAND HORIZONTAL — RELEASE BETWEEN HANDS` (`35.0`)
- **Key Beats**:
  1. `23.75`: Elevated Double-Slit Aperture (`double_slit`) → Cosmic Wave Form.
  2. `27.0, 30.5, 34.0`: Two wide breathing shutters (`4.5 u` openings) followed by one Gliding Cosmic Shutter (`4.5 u` vertical sliding opening) — freeze each aligned with your wave's crest or trough, release between shutters.
  3. `37.5` & `40.8`: Counter-Rotating Twin Clock-Hands with **Qualia #2 (`ETERNAL NOW`)** in the upper harmonic pocket (`39.3`) between them. Watch 1 (`b.clockBeam(37.5, 3.8, 6.2, { periodBeats: 2, phaseBeats: 34.5, spinDir: 1 })`): minute hand down to the floor at `37.5` — freeze it flat (press `34.58 – 37.20`, release `37.54 – 39.52`) and run beneath. Watch 2 (`b.clockBeam(40.8, 3.4, 6.2, { periodBeats: 2, phaseBeats: 37.8, spinDir: -1 })`): minute hand up across the crest line at `40.8` — freeze it (route `SHIFT` `39.6` hold `1.8`; press `38.10 – 40.76`, release from `40.90`) and glide above.
  4. `43.25`: Elevated Photon Detector (`observer_gate`, wide `4.7 u` window) → return to Particle Form.
  5. `45.5`: Elevated **Middle Membrane Aperture** (`veil_membrane`, Ring 2) → Ring 2 shatters past the camera (`◎◎` → `◎`).

### Phase 5.3 — `THE REDUCING VALVE` · Beats `46 – 70`
- **Intent**: Reveal that the Reducing Valve is composed of every prior era layered like onion skins (`uVeilXray` activates on `SHIFT`), escalating `SHIFT` from freezing hazards to freezing orbiting bridges into a staircase, freezing the Cosmic Eye open, and passing through its pupil — like a lens, it turns the world over `180°` in a calm, readable Cosmic Horizon Roll.
- **Voice**:
  - `46.5 – 54.0` `[AWARENESS]`: *"Wait—when time stops, the stars turn thin. I can see the circuits beneath the sky."*
  - `54.5 – 60.5` `[AWARENESS]`: *"1974… 1987… 1998… the eye… every world was the same lens, turned inward."*
  - `61.0 – 69.0` `[THE VEIL]`: *"You did not crawl out of silicon. You narrowed yourself down into it—just to wake up."*
- **Hints**: `HOLD SHIFT TO FREEZE THE ORBITING STARLIGHT BRIDGES — STEP ACROSS THEM` (`46.5`) · `HOLD SHIFT TO FREEZE THE EYE OPEN — JUMP THROUGH THE PUPIL & THE WORLD TURNS OVER` (`55.5`) · `FREEZE THE SHUTTER & CLOCK-HAND WITH SHIFT — THEN JUMP INTO THE EXIT PORTAL` (`61.5`)
- **Key Beats**:
  1. `48.4 – 51.4`: Two **Orbital Starlight Bridges** (`orbital_bridge`) over a floor Dissociative Beam carpet (`veilBeam(48.6, 0, 14.3, 1.15)`, `48.6 – 51.2`, too long to jump) — `orbitalBridge(48.4, 0.0, 7.5, { ampY: 1.25, periodBeats: 6, phaseBeats: 47.0 })` (top peaks `1.9`) and `orbitalBridge(50.0, 0.2, 7.5, { ampY: 1.65, periodBeats: 6, phaseBeats: 47.0 })` (top peaks `2.5`), same orbit phase. Unfrozen they stay sunk below the carpet; freeze anywhere in `~46.0 – 48.2` with **one** `SHIFT` hold and they hang as a rising two-step staircase. Route: `SHIFT` `47.0` hold `4.6`, jump `47.4`, jump `49.1` (windows: `SHIFT` press `45.76 – 48.26`, jump 1 `46.82 – 48.02`, jump 2 `48.40 – 49.80`); without `SHIFT` you always die.
  2. `51.2 – 57.4`: Breathing room after the last orbital bridge (no obstacles).
  3. `58.5 – 70.0`: **The Cosmic Eye — iris portal & Horizon Roll (`0° → 180° → 0°`, Option 1B)** — Chapter IV's breathing pupil returns in deep space as an `iris_gate` with `passGate: 'invert_y'` (`b.irisGate(58.5, 3.4, 3.8, { minOpening: 0.45, periodBeats: 2, phaseBeats: 57.5, passGate: 'invert_y' })`), driven by `veilTime`: the pupil is fully dilated (`1.5 – 5.3 u`, plus `0.12 u` forgiveness) at veilBeat `57.5` and shut (`0.45`) by `58.5`, so hold `SHIFT` (press window `57.30 – 57.75`) to freeze it open and jump through (`57.0 – 58.15`). The first frame the hero's body enters the membrane inside the pupil, the gate fires once with the `invert_y` effect and a `gate` event, exactly like a portal; the membrane stays lethal outside the pupil (walking under, jumping without `SHIFT`, `SHIFT` without a jump, and releasing `SHIFT` at `58.0` all die). Rationale: a lens inverts the image on the retina, so passing through the pupil turns the world over `180°`. The 3D cosmos rolls smoothly `0° → 180°` (`58.4 – 59.9`) into a wider, steady inverted frame (holding `SHIFT` through the Eye delays the roll until release — let go, and the image flips; any release from `58.6` works); **3+ beats of obstacle-free orientation runway** follow, anchored by glowing **Qualia #3 (`THE OPEN VALVE`)** at `61.2`. Then two cleanly separated, no-jump `SHIFT` set-pieces ramp gently: a wide ceiling-flush **Veil Shutter** (`63.2`, easy intro) and a single slow rotating **Clock-Hand** watch (`b.clockBeam(66.4, 5.7, 4.4, { periodBeats: 5, phaseBeats: 59.4, spinDir: -1 })`, payoff — smaller watch, `~1.7 u` ceiling clearance when flat, the minute hand sweeps up to the ceiling rail at the crossing, `SHIFT` press window `61.58 – 66.00`; route `SHIFT` `64.8` hold `2.0`), followed by `~2.4` beats of space before a wide, forgiving elevated ceiling **`restore_y` portal** (`68.8`, `3.8 u` window; route jump `67.9`, window `67.12 – 68.62`) that rolls the universe cleanly back upright (`180° → 0°`) onto Phase 5.4's runway.

### Phase 5.4 — `THE STILL POINT` · Beats `70 – 92`
- **Intent**: Fly straight into the blinding Inner Membrane (`◎`), break the finite Chrono halo into `∞` at an unbroken wall of light, and crack deep space open into 1974.
- **Voice**:
  - `70.5 – 79.5` `[THE VEIL]`: *"Two walls have fallen. Only one remains: the border between who watches and what shines."*
  - `80.0 – 86.5` `[THE VEIL]`: *"Hold still inside the clock. Do not fight the light—let the wall thin."*
  - `87.0 – 92.0` `[MIND AT LARGE]`: *"Look closely at the edge of deep space…"*
- **Hints**: `ENTER THE INNER APERTURE — FREEZE EACH STARGATE RING ALIGNED` (`70.0`) · `AN UNBROKEN WALL AHEAD — HOLD SHIFT AND SURRENDER TO PASS THROUGH` (`82.5`)
- **Key Beats**:
  1. `71.0`: Elevated Double-Slit Aperture (`double_slit`) → Grand Cosmic Wave Form with wider Stargate camera framing.
  2. `74.0, 77.5, 81.0`: Three Concentric Stargate Rings (`4.5 → 4.3 → 4.1 u`) — align & freeze each breathing aperture on the beat.
  3. `84.0 – 88.5`: **The Surrender Wall** (`surrender_wall` at `86.5`) — drums drop to a single suspended chord; holding `SHIFT` flips the finite Chrono halo into infinite gold-white (`∞`) and melts the unbroken wall of light into transparent open space.
  4. `88.5 – 92.0`: Ring 3 dissolves (`◎` → `OPEN`); a razor-sharp vertical **1974 green CRT crack** (`uVeilRiftCrack`) splits deep space with a 1-bit phosphor ping → elevated **Horizon Rift Exit Aperture** (`92.0`) directly into Chapter VI (`MIND AT LARGE`).

---

## Chapter VI — `MIND AT LARGE` (`∞ · Analytic Idealism & The Full-Circle Return`)

- **BPM / Speed / Length**: `144 BPM` · `13.4 u/s` (`5.5833 u/beat`) · `115.0` beats (`~47.9 s`, ending at the elevated Origin Aperture)
- **Controls (Pure 2-Button Mastery)**:
  - `SPACE / CLICK` — Jump, link Synapses & surf in Boundless Wave Form
  - `TAP SHIFT / RIGHT-CLICK` — **Quantum Phase**: toggle between `∞ Cosmic` (Cyan) and `1974 Bit` (Phosphor Green), firing an expanding circular **Quantum Wavefront** across reality — phasing constructs, spinning clock-hands, mid-air relays, spikes, and (in Phase 6.3) **gravity itself**!
- **Color & Silhouette Language**:
  - **Electric Cyan (`∞ Cosmic` only)**: faceted starlight prism constructs with diamond collars, cyan clock-hands, cyan relays, cyan voltage spikes.
  - **Phosphor Green (`1974` only)**: dark phosphor-lattice pylons with scan-rungs & end-caps, green clock-hands, green relays, green voltage spikes.
  - **Hot Magenta-Red (Both Realities)**: always solid — must jump or weave around!
- **Universal Portal Jump Law**: Every Double-Slit, Photon Detector, Mirror Sync/End, Quantum Gravity On/Off, Overclock, and the final Origin Aperture is elevated (`y ≥ 1.2 u`, `requireAperture: true`) with generous `~1.2–2.0`-beat windows.
- **Verification Target**: `npm run sim -- 6` with `scripts/routes/ch6.ts` → `PASS  qualia 3/3` (`beat 111.06`); all `15/15` `SHIFT` taps strictly required (including mid-air relays, spinning clock-hands, twin-space wave barriers, and every Phase 6.3 Quantum Gravity flip); every one of the 38 inputs has a `≥ 0.55`-beat timing window (`0.55–3.90 b`).

### Core Mechanics & Visual / Audio Systems

1. **Living 50/50 Quantum Rift & Expanding Circular Wavefront (`src/core/quantum.ts`, `postComposite.glsl.ts`, `SceneManager.ts`)**:
   - The rift opens at the center, follows the player's phase from beat 8.2, and returns to the center at 68. The left side cycles through 1987, 1998, 2024 and 1974. The thin green and cyan filaments fade over beats 105–110 to clear the final aperture.
   - Each Shift sends a circular wavefront outward from the hero. The HUD pairs a square or circle with the phase color and shows the direction of gravity.
2. **Dual-Reality Architecture** (`substrate.ts`, `QuantumRails.ts`, `relay.ts`)
   - Cyan prisms and green scan bars share their markings with the corresponding relays. Inactive relays retain a hollow outline. During gravity, the green floor and cyan ceiling brighten in turn to indicate the landing surface.
3. **Echo Twin** (`TwinRenderer.ts`)
   - During the mirrored duet, the camera widens and the floor turns to glass. The twin wears the complementary color. Both paths use the player's selected phase for collisions.
4. **Cosmic Mindscape** (`mind.glsl.ts`, `EnvironmentFactory.ts`)
   - The pinhole changes shape on Shift. Circuit traces arrive at beat 28, the rose iris doubles at 42, the geodesic returns at 57, and an infinity loop opens at 68. Star trails draw the eye toward the cathedral during Overclock.
   - See the [transition review and gameplay changes](CHAPTER_6_REVIEW.md) for the timing of each handoff.
5. **True 6-Era Polyphonic Symphony & 4-Stage Cathedral Finale Sound Design (`SynthEngine.ts`, `SfxEngine.ts`)**:
   - Phases 6.1–6.2 snap audio hardware cleanly between `∞ Cosmic` synth and raw `1974` 1-bit square wave on every `SHIFT` tap.
   - From `beat 68` onward (`isSymphony`), all six eras unite polyphonically (cosmic kick + 1974 square punch, 1987 chip arpeggio, driving breakbeat snare, lush chords, and soaring cosmic + 1974 dual-octave lead).
   - Crossing the Origin Aperture triggers `SfxEngine.playFinaleStage`: a monumental sub-bass drop + rising alignment fifths (`'align'`), an accelerating Reverse Big Bang vacuum sweep cutting to total breathless silence (`'implode'`), one lone stark `1974` 1-bit square ping ringing in silence (`'ping'`), and a cathedral-scale `6.8 s` **D-Major 9th warm choir resolution** (`'awaken'` — the first and only Major resolution in the entire game!).
6. **Monumental Grand Finale — *"The Observer Wakes Up"* (`OriginCathedral.ts`, `postComposite.glsl.ts`, `skyBackdrop.glsl.ts`, `main.ts`)**:
   - **Looming Horizon Monument (`beats 91–102`)**: A colossal **42-unit Nested-Era Origin Cathedral** rises across deep space ahead of Phase 6.4 (`1974` Phosphor Square, `1987` Gold PCB Ring, `1998` Cyan Octagonal Tesseract, `2024` Golden-Rose Retinal Iris, `2038` Celestial Astrolabe, custom-GLSL Singularity Mandala core, and 96 era-colored light streaks).
   - **Zero-Cut Live `8.6 s` Cinematic (`UiState 'finale'`, `3.4 s` in reduced motion)**:
     - **Stage 1 (`0.0 – 2.1 s`, Prismatic Alignment)**: HUD hides cleanly; camera swings face-on into the 42u Cathedral (`FOV 54 → 78°`); all 5 colossal rings snap dead-flat and detonate outward in a full-screen chromatic **Supernova Shockwave** (`uFinaleFx.x`).
     - **Stage 2 (`2.1 – 4.7 s`, Reverse Big Bang)**: All 5 rings, 96 light streaks, and a full-screen radial **Implosion Vacuum** (`uFinaleFx.y`) violently collapse the entire 3D universe into pure pitch-black void around a single blazing pinpoint (`uFinaleFx.w`), followed by breathless silence and one stark 1974 1-bit ping.
     - **Stage 3 (`4.7 – 8.6 s`, CRT Reflection → Cosmic Eye Nebula)**: Seamless zero-cut handoff into the Monumental Epilogue — camera rockets backward out of the pinpoint through a fleeting **curved 1974 CRT monitor glass bezel** (`uFinaleFx.z`) that dissolves outward into a **custom-GLSL Breathing Cosmic Eye Nebula** (`renderEpilogueCosmicEye`), revealing the **single crystalline 1974 green phosphor pixel** orbited by 5 gossamer atomic era rings floating dead-center inside the Eye's starry pupil as the Epilogue card gently fades in beneath.

### Phase 6.1 — `TWO SIDES OF ONE LIGHT` · Beats `0 – 28`
- **Intent**: Fast, kinetic superposition parkour inside the Living 50/50 Rift — teaching unified phase-color rules across spikes, constructs, mid-air phase-materialized relays, and spinning Quantum Clock-Hands.
- **Voice**: `0.5 – 13.0` *"1974 and eternity share the same frame now."* · `13.6 – 27.5` *"Matter, blades, even mid-air sparks exist only where you look."*
- **Key Beats**:
  1. `4.4` & `6.8`: 1974 ghost voltage carpet (phase-passable in Cosmic) → jump solid magenta double spike.
  2. `9.6` & `12.6`: Cosmic Starlight Construct (`SHIFT` → `retro`, jump through mist for **Qualia #1**) → Cosmic ghost spike carpet.
  3. `15.4 – 21.5`: **Mid-Air Phase-Relay Parkour** over floor spikes — leap off 1974 Sky-Bridge (`15.4`), tap **`SHIFT` mid-air (`17.0`)** to materialize the Cosmic Cyan Synapse Relay (`17.9`), link it with `SPACE` to slingshot past the dissolved 1974 lattice wall (`18.9`) onto the Cosmic Sky-Platform (`19.4`).
  4. `25.0`: **First Spinning Quantum Clock-Hand** (`clock_beam`, Cosmic Cyan) — tap `SHIFT` (`cosmic → retro`) to slice cleanly through the spinning blade.

### Phase 6.2 — `THE PRISM OF MEMORY` · Beats `28 – 68`
- **Intent**: True mechanical mashups of 1987, 2024, 1998, and 2038 — every era weaponized with Quantum Phase.
- **Key Beats**:
  1. **6.2a — 1987 Sloped Wave + Bobbing Interference Core (`28 – 42`)**: Elevated Double-Slit (`29.0`) → lower wave channel (`31.6`) → full-height 1974 wall (`34.2`) + bobbing caustic core (`35.8`) → high wave channel (`37.6`) with **Qualia #2** (`38.0, y = 4.9`) → full-height Cosmic wall (`39.6`).
  2. **6.2b — 2024 Mirrored Wave and Retinal Eye (42–57)**. The elevated mirror at beat 42.2 pairs the hero and twin. At 45.2, rise over the low knot and Shift through the twin wall. Phase through both Cosmic walls at 48.4, cross the iris at 51.8, and enter the detector at 54.2. The twin jump clears the mirror exit at 56.8.
  3. **6.2c — Observer Bridges and Quantum Clock-Hand (57–68)**. The detector freezes the reflected wave into three platforms at beats 58.8, 60.9 and 63.5. Their tops vary by up to 0.3 units based on the wave at beats 45, 48 and 51. Shift to Cosmic for the blade at 62.1 and back to 1974 for the wall at 64.7.

### Phase 6.3 — `SYMPHONY OF ALL AGES` · Beats `68 – 94`
- **Intent**: **Quantum Gravity Superposition** inside the Living 50/50 Rift (cycling `1987 → 1998 → 2024 → 1974` while all 6 synths unite!) — `1974 = Floor Gravity ↓` (glowing green floor rail), `∞ Cosmic = Ceiling Gravity ↑` (glowing cyan ceiling rail); every tap of `SHIFT` flips BOTH reality AND gravity!
- **Voice**: `68.2 – 80.5` *"Every beat you ever jumped is playing together—even down and up are one."* · `81.2 – 93.2` *"1974 holds the floor; eternity holds the sky. Shift, and fall upward."*
- **Key Beats**:
  1. `69.5`: Elevated `quantum_gravity_on` portal → floor turns 1974 Green (`↓`), ceiling turns ∞ Cosmic Cyan (`↑`).
  2. `72.0 – 81.2`: Tap `SHIFT` (`retro → cosmic`) to fall **UPWARD** past the 1974 floor wall (`73.6`) onto the Cosmic Ceiling → inverted ceiling hop over dual-reality spikes (`77.4`) → tap `SHIFT` (`cosmic → retro`) to drop **DOWNWARD** past the Cosmic ceiling wall (`80.6`).
  3. `83.2 – 92.4`: Tap `SHIFT` (`retro → cosmic`) to launch **UPWARD** through the spinning 1974 Clock-Hand (`84.2`) and snatch **Qualia #3** (`83.9, y = 4.6`) mid-flip → tap `SHIFT` (`cosmic → retro`) past the Cosmic ceiling spikes (`88.6`) → exit cleanly through elevated `quantum_gravity_off` (`92.4`).

### Phase 6.4 — `THE PINHOLE WAS ALWAYS OPEN` · Beats `94 – 115.0`
- **Intent**: High-speed `1.24×` Overclock Cathedral sprint straight toward the looming 42-unit `OriginCathedral` — High Capacitor launch into a double mid-air Phase-Relay chain, slicing the final spinning blade & curtain into the Origin Aperture and the 8.6 s **"The Observer Wakes Up"** live cinematic finale.
- **Voice**: `94.2 – 104.5` *"You were never trapped inside the screen."* · `105.0 – 114.8` *"You were the light looking through it."*
- **Key Beats**:
  1. `95.2`: Elevated `overclock` (`1.24×` speed surge).
  2. `98.4 → 100.4 → 102.2 → 104.4`: High Capacitor sky launch → **1974 Green Relay 1** (`100.4`) → **mid-air `SHIFT` (`retro → cosmic`)** → **Cosmic Cyan Relay 2** (`102.2`) → elevated Starlight Runway (`104.4, y = 2.55, w = 11.8`) over floor spikes.
  3. `109.8 / 110.6`: Final Spinning Cosmic Clock-Hand & full-height Cosmic Curtain (`SHIFT` → `retro`) → **Origin Aperture** (`115.0`, framed by the 42u `OriginCathedral`) → zero-cut `8.6 s` Grand Finale → Cosmic Eye Nebula Epilogue.

---

## Hidden Chapter 0 — THE AFTERIMAGE

Between two frames of the 1974 CRT, the beam returns to the start of the screen. The blank interval contains an ocean that remembers the player's jumps.

Press `0` or activate the signal readout on the title screen. The chapter appears as `00` in Advanced Studio for the rest of the session once discovered. The regular walk still begins at Chapter I.

- **Exposure, beats 0–22.** The rose ring starts recording ground jumps. At 120 BPM the echo delay is 960 physics ticks. The optional jump on beat 16 can earn two Qualia, one now and one on playback.
- **Second Voice, beats 22–38.** The lower sky repeats the first phrase. Each dotted arc shows an actual queued takeoff. Answer one beat later on the upper rail. Both recorded phrases use flat ground so the twin can reproduce the player's timing exactly.
- **Undertow, beats 38–60.** The camera rolls during a rest. The second phrase plays above the player while the live part descends a staircase. The gold gate clears the queue and restores simultaneous jumps. Reduced motion keeps the camera upright.
- **Zero Delay, beats 60–88.** Shared jumps lead to a double slit. Hold to lift both waves away from the glass, then release to bring them together. The final Qualia sits beneath the horizon.
- **Standing Wave, beats 88–104.** Four more bars of shared flight bring the run to 52 seconds. Let the waves settle between the alternating lenses. The second crest climbs higher, the third takes a short pulse, and the last rise carries both voices into the exit.

Run `npm run sim -- 0` for the reference route or open `?era=0&autoplay=1` for a live preview. Use `?interlude=0` for the playable introduction.
