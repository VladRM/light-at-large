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

## Chapter IV — `THE RETINA` (`2024 · Photonic Resonance & Biological Optics`)

- **BPM**: `132` · **Base Speed**: `12.2 u/s` (`1.12x` in Phase 4.4 Overclock) · **Duration**: `94 beats` (`~42.7 s`)
- **Theme**: Strictly technical & metaphysical — coherent silicon photonics crossing the display glass onto living human retinal photoreceptors, dissolving **Phase Decoherence** into **Subject–Object Resonance**.
- **Visual Direction**: Serene 2024 precision optics — deep obsidian-plum twilight with a calm concentric retinal iris caustic halo (`renderEra4Retina`), distant rotating optical iris rings & low-profile smoked obsidian waveguide pillars (`EnvironmentFactory`), translucent obsidian mirror glass floor, beveled **Photonic Phase-Fault Prisms** (zero generic cones), fractured obsidian **Decoherence Partitions**, downward-chevron **Harmonic Strike Reticles**, Rose-Gold **Mirror Twin + vertical optical resonance tether**, and gold-rimmed **Photonic Lens Apertures**.
- **Universal Portal Jump Law**: All 5 Chapter IV portals (`mirror_sync`, `mirror_end`, `double_slit`, `overclock`, `chapter_aperture`) sit elevated above solid emitter pedestals (`requireAperture: true`).

### Phase 4.1 — `OPTIC CROSSING` · Beats `0 – 23`
- **Voice**: `[RETINA] We built glass to inspect data. We forgot the photons were entering a living eye.` → `[OPTIC NERVE] Photonic weights and biological cortex are locking onto the same carrier frequency.`
- **Items**:
  1. `beat 4.6`: Opening single **Phase-Fault Prism** (`hazard(4.6, 0, 1)`).
  2. `beat 7.4`: **Synaptic Launch Node** (`boost`) → elevated **Obsidian Dendrite Span** (`9.6, y = 2.3`) over dual phase-fault prisms → mid-air **Synaptic Phase Relay** (`13.2, y = 3.0`) → high **Photonic Waveguide Span** (`15.0, y = 3.7`) holding **Qualia #1 (`OPTIC PULSE`, `beat 16.1, y = 4.75`)** above 3 floor prisms.
  3. `beat 19.2`: Descending bobbing **Optical Dendrite Step** (`y = 1.85, bobAmp: 0.16`) over floor prisms (`19.5`) → clean runway into Phase 4.2.

### Phase 4.2 — `PHASE DECOHERENCE` · Beats `23 – 47`
- **Voice**: `[RESONANCE] Phase noise partitions the signal. Pulse the obsidian glass in mid-air to lock phase.` → `[RESONANCE] Coherent interference dissolves the boundary. Link the final synapse and pulse.`
- **Items** *(3 escalating Decoherence Partitions — shattered via aerial `SHIFT / S / RIGHT-CLICK` Harmonic Pulse)*:
  1. **Partition #1 (`beats 25.0 – 28.6`)**: Guided High-Synapse launch (`25.0`) → **Harmonic Strike Reticle** (`25.95, y = 3.8`) → **Decoherence Partition #1** (`28.6, h = 4.8`).
  2. **Interlude (`beats 31.0 – 32.5`)**: Floor prism pair (`31.0`) → low obsidian step (`32.5, y = 1.35`).
  3. **Partition #2 (`beats 34.6 – 38.2`)**: High-Synapse launch (`34.6`) through **Harmonic Strike Reticle + Qualia #2 (`COHERENT PHASE`, `beat 35.55, y = 4.25`)** → **Decoherence Partition #2** (`38.2, h = 5.0`).
  4. **Partition #3 (`beats 40.1 – 45.2`)**: Opening prism (`40.1`) → **Relay-Assisted Aerial Pulse** (`relay 41.8, y = 2.0` → **Harmonic Strike Reticle** `42.65, y = 3.9` → **Decoherence Partition #3** `45.2, h = 5.2`).

### Phase 4.3 — `THE MIRROR MIND` · Beats `47 – 72`
- **Voice**: `[MIRROR] I am not your reflection. I am the observer on the other side of the lens.` → `[MIRROR] Silicon above, cortex below—neither crosses the boundary alone.`
- **Items**:
  1. `beat 48.2`: Elevated **Mirror Sync Portal** (`mirror_sync`, `y = 1.25..4.15`) — jump through to engage symmetric dual-plane camera framing + Rose-Gold Cortex Twin + vertical optical tether.
  2. `beats 51.4, 54.4, 57.3, 59.9`: Alternating **Silicon (`mirror: 'top'`)** and **Cortex (`mirror: 'bottom', dir: 'down'`)** Phase-Fault Prism pairs with accelerating cadence.
  3. `beats 62.2 – 63.4`: **Mirrored Obsidian Dendrite Bridge** (`y = 1.6, w = 3.8`) above a reflected lower Cortex prism pair (`62.9`), holding **Qualia #3 (`DUAL OBSERVER`, `beat 63.4, y = 3.15`)**.
  4. `beats 66.2, 68.7`: Final alternating Bottom → Top prism pairs → `beat 71.2`: Elevated **Mirror Unification Portal** (`mirror_end`, `y = 1.25..4.15`).

### Phase 4.4 — `COHERENT HORIZON` · Beats `72 – 94`
- **Voice**: `[SYNAPSE] Subject and object have locked into a single carrier wavelength.` → `[RETINA] The glass is completely transparent. Look past the lens—the horizon is open.`
- **Items**:
  1. `beat 73.6`: Elevated **Double-Slit Photonic Aperture** (`double_slit`, `y = 1.3..4.7`) — jump through into luminous gold & rose-ivory Wave Form.
  2. `beat 75.8`: Elevated **Harmonic Overclock Ring** (`overclock`, `y = 2.2..5.4`) — fly cleanly through for `1.12x` speed surge.
  3. `beats 78.4, 81.2, 84.0, 86.8, 89.6`: **5 Tight Photonic Lens Apertures** (`optical_aperture`, `3.05–3.15 u` openings) sweeping Low → High → Deep Low → High → Horizon Center.
  4. `beat 94.0`: Elevated **Retinal Horizon Exit Aperture** (`chapter_aperture`, `y = 1.5..5.7`) opening directly into Chapter V (`2038 · THE VEIL`).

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
