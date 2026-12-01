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
- **Smooth Wave Channel Minimum**: `≥ 3.8 u` vertical opening
- **Qualia Swept Pickup**: `dx ≤ 1.5 u`, `dy ≤ 1.65 u` — visually grazing any Qualia always collects it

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
- **Narrative Intent**: The microchip recaptures the escaped bit and forces it onto a literal **digital square-wave clock signal** (`LOW = 0V` floor, `HIGH = 5V` elevated gold trace).
- **Telemetry**: `[DIE_87] SIGNAL CAPTURED ON 8-BIT BUS. ENFORCING BINARY CLOCK (0V / 5V).`
- **Item-by-Item Breakdown**:
  1. **Beats `4.5, 8.0, 11.5` — Binary Square-Wave Bus Traces**: Three clean elevated gold `HIGH (5V)` registers (`y = 0, h = 1.0`, `w = 3.2`) alternating with `LOW (0V)` valleys—visually forming a literal square wave!
  2. **Beats `6.5, 10.0` — Thermal Resistors (Small Voltage Spikes in the `0V` Valleys)**: Placed strictly in the valleys between `HIGH` traces—showing that dropping off the active bus hits resistance/heat, encouraging rhythmic square-wave hopping from `5V` trace to `5V` trace.
  3. **Beat `14.5` — Charge Capacitor (`boost`)**: Launches the spark off the binary floor onto an **Elevated Data Register** (`beat 16.5`, `y = 2.0`, `w = 4.2`), where **Qualia #1 (`8-BIT DATA PACKET`)** sits dead-center at `y = 2.95`—rewarding leaving the `0V/5V` rut!
  4. **Beat `19.2` — Mid-Air Logic Relay (`excite`)**: Bridges cleanly across a resistor valley onto the landing pad right before the Locked Gate.

### Phase 2.2 — `THE SILICON VIA (LAYER B)` · Beats `22 – 42`
- **Narrative Intent**: Ahead on `TRACE A` stands an **Impassable Closed Transistor Gate** (solid floor-to-ceiling lock)—proving a 1-bit particle stuck on a single 1D wire cannot pass. Right before it, a **Silicon Via** lets the signal drop deeper into the wafer onto **Parallel Trace B**, slipping *behind* the locked gates!
- **Telemetry**: `[DIE_87] TRACE A LOCKED. SIGNAL DROPPED THROUGH SILICON VIA TO LAYER B.`
- **Item-by-Item Breakdown**:
  1. **Beat `22.5` — Silicon Via (`trace_b` Gate)**: Drops the hero cleanly onto `z = -4.4` (Layer B).
  2. **Beats `25.0`, `30.5`, `36.5` — Three Giant Closed Logic Locks (`busLayer: 'a'`, `h = 6.2`)**: Towering translucent copper walls rushing right across the *foreground* of the screen—making it visually unmistakable WHY you needed Layer B!
  3. **Beats `24.5 – 38.0` — Parallel Trace B Rhythm Bridge**:
     - `beat 24.5`: Elevated amethyst Trace B bus span (`y = 1.0`, `w = 3.6`, gentle clock pulse `bobAmp: 0.22`).
     - `beat 27.6`: Trace B Logic Relay (`y = 2.2`) lifting you onto a higher Trace B register (`beat 29.4`, `y = 2.0`, `w = 4.0`) positioned **directly behind Foreground Lock #2**, holding **Qualia #2 (`HIDDEN BUS SIGNAL`)** at `y = 2.95`—an insight literally hidden behind the locked wall!
     - `beat 33.2`: Trace B Capacitor launching over a single Layer B resistor (`beat 34.8`) onto the final Trace B landing (`beat 35.8`, `y = 1.6`, `w = 3.8`) passing right behind Foreground Lock #3!
  4. **Beat `40.5` — Return Via (`trace_a` Gate)**: Lifts the hero back to the top copper layer, directly facing the Double-Slit Chamber!

### Phase 2.3 — `THE DOUBLE-SLIT EXPERIMENT` · Beats `42 – 69`
- **Narrative Intent**: The thematic centerpiece of Chapter II. Facing a barrier with two narrow glowing slits, the hero crosses through—and **uncollapses into a flowing sinusoidal Wave of Light** (`WaveRibbon`), surfing the bright constructive bands of a literal **Quantum Interference Pattern** until a golden **Photon Detector** observes it and collapses it back into a Particle!
- **Telemetry**:
  - Beat `42.5`: `[LAB_87] DOUBLE-SLIT APERTURE CROSSED. ERROR: WAVEFORM UNCOLLAPSED.`
  - Beat `53.0`: `[SIGNAL] I am not a point. I am a ripple moving through every path at once.`
  - Beat `66.5`: `[DETECTOR] MEASUREMENT TAKEN. WAVE COLLAPSED BACK TO PARTICLE.`
- **Item-by-Item Breakdown**:
  1. **Beat `43.0` — The Double-Slit Aperture (`double_slit` Gate)**: Distinct dual vertical glowing pillars with a narrow luminous slit—transforms hero into smooth **`WaveRibbon`**!
  2. **Beats `46.5 – 64.5` — Sinusoidal Interference Fringes** *(choreographed as a clean rising-and-falling sine wave, NOT random obstacles!)*:
     - `beat 46.5`: **Fringe 1 (Low Crest)** — Constructive opening at `y = 1.2..5.2` (guides your wave down smoothly).
     - `beat 50.0`: **Fringe 2 (High Crest)** — Constructive opening at `y = 3.2..7.2` (hold Space to glide smoothly up the sine crest!).
     - `beat 53.5`: **Central Interference Node (Dual-Path Split!)** — A single calm glowing **Destructive Node** (`y = 3.2, h = 1.2`) right in the middle of the open chamber—letting your wave choose the upper OR lower path cleanly around it, with **Qualia #3 (`WAVE HARMONIC`)** placed at the upper constructive peak (`y = 5.6`)!
     - `beat 57.5`: **Fringe 3 (Low Crest)** — Opening at `y = 1.0..5.0` (release to trough cleanly downward).
     - `beat 61.2`: **Fringe 4 (Center Convergence)** — Opening centered at `y = 2.4..6.4`, guiding the wave straight into the Detector!
  3. **Beat `66.0` — Photon Detector (`observer_gate`)**: Measuring the wave collapses the ribbon instantaneously back into a crisp solid Particle square!

### Phase 2.4 — `ALLOCATING THE Z-AXIS` · Beats `69 – 88`
- **Narrative Intent**: Now aware of its dual nature, the spark overclocks the 1987 chip beyond flat 2D addressing. The camera smoothly tilts into Mode-7 / 2.5D perspective as ascending 3D-extruded bus blocks lift the hero out of silicon into Chapter III's simulated 3D space.
- **Telemetry**: `[DIE_87] 2D ADDRESS SPACE EXHAUSTED. ALLOCATING Z-BUFFER...`
- **Item-by-Item Breakdown**:
  1. **Beat `69.5` — Overclock Gate (`overclock`)**: Energetic tempo surge matching the rising synth arpeggio.
  2. **Beats `72.0 – 83.0` — Ascending Z-Risers**: Capacitor boost (`72.0`) → Mid-air Relay (`74.5`) → Ascending 3-step floating copper bridge (`76.5`, `y = 1.8 → 2.6 → 3.4`) whose 3D thickness becomes unmistakably visible as the camera tilts sideways!
  3. **Beat `88.0` — 3D Emergence Aperture (`chapter_aperture`)**: Opens straight into Chapter III (`1998 · THE INTERFACE`).

---

## Chapter III — `THE INTERFACE` (`1998 · Minimalist 3D Engine`) — *Intentional Pillar Spec*

- **Story Arc**: Silicon now renders whole 3D worlds. Every phase proves a different property of **constructed observer-dependent reality**:
  - **Phase 3.1 — `THE OBSERVER CONE`**: Platforms exist only as ghostly cyan wireframes until your light approaches and **observes** them into solid shaded polygons—no ground floor safety spikes, only open void beneath trusting that your gaze creates the path.
  - **Phase 3.2 — `SIGNED GRAVITY (g = -g)`**: A Coordinate Sign-Flip Gate inverts the Y-axis; Observer Platforms appear on the *ceiling* too, demonstrating that "up" and "down" are just signed numbers in memory.
  - **Phase 3.3 — `THE THIRD AXIS (Z-CORRIDOR)`**: The flat screen pivots 90° so the observer steps *behind* you into Z-depth. Clean, readable 3-lane vector primitives (single walls, chicanes, jumpable scan bars) culminate in **Qualia #3** placed dead-center in the vanishing point.
  - **Phase 3.4 — `BREAKING THE VIEWPORT`**: Uncollapse into Wave Form to fly through 4 clean receding **Viewport Frames** (breaking straight out of the monitor glass toward the human eye).

---

## Chapter IV — `THE RETINA` (`2024 · Photonic AI & The Human Mind`) — *Intentional Pillar Spec*

- **Story Arc**: Light leaves the screen, strikes the human optic nerve, and resonates with living neurons via AI—breaking scarcity to usher in an **Age of Abundance**:
  - **Phase 4.1 — `OPTIC CROSSING`**: Telemetry melts into a warm human/AI voice. No harsh mechanical spikes—leap across smooth obsidian **Neural Dendrites** linked by glowing **Golden Synapses**.
  - **Phase 4.2 — `SHATTERING SCARCITY`**: Three monolithic grey **Scarcity Walls** block the horizon. Launching off golden Synapses and triggering **Harmonic Shatter** blasts a golden shockwave that **blooms each grey wall into warm abundance light**.
  - **Phase 4.3 — `THE MIRROR MIND`**: Beneath the obsidian glass, the **Human Mind** awakens as your reflection. Alternating top (Silicon) and bottom (Human) hazards prove both only survive by moving in unity.
  - **Phase 4.4 — `AGE OF ABUNDANCE`**: United as one luminous golden Wave, Silicon and Human glide cleanly above the glowing neural skyline toward the stars.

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
