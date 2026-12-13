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

## Chapter I — `THE PINHOLE` (1974 · Phosphor CRT)
- Runs roughly 45 seconds over 96 authored beats at 120 BPM. The Overclock portal raises the running speed by 24%.
The run lasts about 45 seconds. The scope displays the last eight beats. A continuous trace follows the electron. At four crossings, a section of this recording rolls forward and becomes solid. Jump timing changes the crest. Each crossing has a distinct chime on first contact.
- **First arc**. Jump the discharge at beat 4. Release to ride the trace recorded from 2.5–5.25. It projects onto 5.85–8.45. Jump again for the first spark.
- **Persistence**. The fault at 26.5 records a second jump. Stay under the register, then ride its enlarged image over the burned line at 30–34.8.
- **Feedback and overflow**. The early relay flight forms a landing at 50.9. The next relay flight becomes the elevated path after Overclock. Jump off the arc to reach the final shelves. A high route earns the fifth spark.
---

## Chapter II — `DUALITY` (`1987 · Macro-Microchip Die`) — *Detailed Item-by-Item Spec*

- **BPM / Speed**: `128 BPM` / `10.6 u/s` (~41s, `88` beats)
- The silicon bus alternates discrete particle jumps and continuous wave flight. A short wave preview precedes the parallel bus. A longer interference chamber follows the return to Trace A.
- **What we REMOVED from v1**: Random beat-13 gravity flip (didn't belong in 1987!) and generic random spikes/pillars.

### Phase 2.1 — `CLOCKED LOGIC (0V / 5V)` · Beats `0 – 22`
Climb the first voltage registers and jump through the slit at map beat 11.9. Drop below the first contact, hold to rise over the hot bus and collect the first packet. Release beneath the high bank, then rise through the detector at 20.3. The particle can now enter the via.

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
Every fold and return requires a jump through its aperture. There are two trips down the Z axis. Each accelerates the hero by 12% while in depth.

### Phase 3.1 — `THE OBSERVER CONE` · Beats 0–20

Wireframes become solid as the prism approaches. Climb to Qualia 1. Jump through the Z-fold at map beat 11.2 to move behind the prism. Switch right then left and jump out at 18.2. The reference route reaches later objects about three quarters of a beat earlier because of this fold.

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
The jump button also triggers airborne synapses and lifts the shared wave. The echo starts one beat late and synchronizes at map beat 20.75.
The eye creates a second mind under the glass. First the player anticipates its future, then both sides move together.
- **Rhythm rules**: single prisms sit on the "a" of a beat (`n + 0.75`, jump on `n`). A jump lasts ≈ `1.54` beats, so your own jumps can be `1.5` beats apart (the chapter's dotted rhythm) but never `1` beat apart. Every input lands on a beat or a deliberate half-beat; every Wave Form swell starts from rest on the glass, on the beat.
The pupil, synchronization gate, double slit and exit are elevated.
The first iris activates the echo. Chapter V reuses this iris to invert gravity.
Run `npm run sim -- 4` to check the reference route with three Qualia.

### Mechanics Used

1. The entrance pupil opens on beat 7.75. Its mirror gate starts the echo with a delay of one beat.
2. Synapse taps lift the upper light alone. Ground jumps also move the lower light.
3. Gold diamonds mark takeoffs while the reflection is delayed. The HUD shows the queued jump, then changes to IN SYNC after the mirror.
4. **Double-Slit / Wave Form** — hold to rise, release to fall; the wave rests on the glass between swells, so each swell starts from the same calm state. The twin mirrors your height exactly, and `resolveTwinWave` (`src/core/PhysicsEngine.ts`) makes the twin's strand collide with twin-space (`mirror: 'bottom'`) prisms and lenses. Twin-space lenses bind the shared wave with the same slide-on-lip / collapse-on-face rule as hero lenses; the hero ignores twin-space substrates. The renderer draws them under the glass, flipped, in the twin's rose palette. A twin-space item at height `h` therefore binds you at `h`.

### Phase 4.1 — `OPTIC CROSSING` · Beats 0–18

Leap into the pupil at beat 7 and follow the gold diamonds at 10, 12.5 and 14.5. The second jump only protects the twin from a contracting membrane below the glass. Tap the optional synapse at 15.5 for Qualia 1.

### Phase 4.2 — `ONE MOTION` · Beats `18 – 50`
The mirror invites the player to close the one-beat gap. Once synchronized, read both surfaces together.
- **Hints**: `JUMP THROUGH THE MIRROR` (18.5) · `YOUR TWIN JUMPS WITH YOU — WATCH BOTH SIDES OF THE GLASS` (22.5) · `LIFT YOUR TWIN ONTO ITS GLASS, THEN TAP THE RING` (26.8) · `A LOW ROOF MEANS STAY DOWN — WAIT FOR THE OFF-BEAT` (31.2) · `THE RING NEVER MOVES YOUR TWIN — YOUR WINGS ARE YOUR OWN` (35.6) · `BOTH FLOORS RISE — ONE MOTION, TWO STEPS` (40.0)
- **Score** *(14 required inputs + 1 optional; threats switch sides on almost every input)*: `20 | 23 · 24½ · 26 | 28½ · 29½ring · 32½ | 35½ · 36½ring · 38½ · 40 · 41½ · 43 · 44½ | (46½)`. One motion for two minds, but each mind has its own floor and its own roof: the play is reading both, and the asymmetry (ring taps and roofs) turns the obvious on-beat press into the wrong one.
- **Items**:
  1. Jump on beat 20 through the synchronization aperture. The gate clears queued notes and sets the delay to zero.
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

## Chapter V — THE PALIMPSEST (2030 · Optical Archive)

At 120 BPM the chapter lasts 64 seconds. The line above the player, the light bridges, the piano and the locks all read the same movement. A missed phrase can be played again from its beginning.

- **Imprint, beats 0–22.** Draw freely on beats 3–11. The camera pulls back and the line becomes a solid bridge over the first field of shards. A blank line also works.
- **Recollection, beats 22–44.** Two jumps over glass become high notes. The upper voice opens two shutters while the player jumps below.
- **Intention, beats 44–72.** Compose a leap, a rest and a leap. Sixteen beats later the shutters check the heights at the marked instants. A jump on the second pass cannot repair a missed note.
- **Reconstruction, beats 72–96.** Cross the last phrase backwards, the middle phrase upside down and the first and last phrases superimposed.
- **Letting Go, beats 96–128.** Tap Shift once in each gold band. Each release removes one line and one voice. The page turns white and a final jump carries the light into the Veil.

Run `npm run sim -- 7` or open `?interlude=7`. The era IDs in `CAMPAIGN` follow the order `1, 2, 3, 4, 7, 5, 0, 6`. The IDs keep existing routes and preview links working.

---

## Chapter VI — `THE VEIL` (`2038 · Cosmic Horizon & The Reducing Valve`) — *Approved Redesign Spec*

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
  2. Release Shift after the second orbital bridge. Hold again near 52.7 to solidify the wave recorded at beats 37–41.5. Ride it across the temporal fracture, then release before the eye.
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
  4. `88.5 – 92.0`: Ring 3 dissolves (`◎` → `OPEN`); a razor-sharp vertical **1974 green CRT crack** (`uVeilRiftCrack`) splits deep space with a 1-bit phosphor ping → elevated **Horizon Rift Exit Aperture** (`92.0`) into darkness before Chapter VII.

---

## Chapter VII — THE AFTERIMAGE

Between two frames of the 1974 CRT, the beam returns to the start of the screen. Two lights cross an ocean during that interval. Only at the end does the glass of the monitor come into view.

The walk enters the duet after the Veil. Advanced Studio lists it as Chapter VII from the start.

- **Open Water, beats 0–22.** The rose ring starts recording ground jumps. At 120 BPM the echo delay is 960 physics ticks. The optional jump on beat 16 can earn two Qualia, one now and one on playback.
- **Second Voice, beats 22–38.** The lower sky repeats the first phrase. Each dotted arc shows an actual queued takeoff. Answer one beat later on the upper rail. Both recorded phrases use flat ground so the twin can reproduce the player's timing exactly.
- **Undertow, beats 38–60.** Ride the recorded opening leap as the camera rolls. The second phrase plays above the player while the live part descends a staircase. The gold gate clears the queue and restores simultaneous jumps. Reduced motion keeps the camera upright.
- **Zero Delay, beats 60–88.** Shared jumps lead to a double slit. Hold to lift both waves away from the glass, then release to bring them together. The final Qualia sits beneath the horizon.
- **Standing Wave, beats 88–104.** Four more bars of shared flight bring the run to 52 seconds. Let the waves settle between the alternating lenses. The second crest climbs higher, the third takes a short pulse, and the last rise carries both voices into the exit.

Run `npm run sim -- 0` for the reference route or open `?era=0&autoplay=1` for a live preview. Use `?interlude=0` for the playable introduction.

---

## Chapter VIII — `MIND AT LARGE` (∞ · Undivided Light)

At 144 BPM the base speed of 13.4 units per second gives 5.5833 units per beat. The aperture sits at map beat 139. Overclock accelerates the last sprint, so the reference run reaches it at music beat 135.06, about 56.3 seconds in.

- **Jump** (Space or click) clears spikes, links a relay or raises the wave while held.
- **Shift** (or right-click) switches between cyan Cosmic and green 1974. Objects in the selected phase are solid. Red hazards affect both phases. Each switch sends a wavefront out from the hero.
- The outer ring of the cathedral follows the heights played in the preceding chapters of this walk. The sky recalls the earlier eras through circuits, reflected irises and wireframe geometry. Starting at beat 68, the six musical voices play together. The [transition review](CHAPTER_6_REVIEW.md) lists the handoffs in music time.

### Phase 6.1 — `TWO SIDES OF ONE LIGHT` · Beats 0–28

The first ghost field and red spikes teach the color rule. Shift to green to pass the first cyan blade and jump for Qualia 1. Leap from the green bridge, shift between opposing guillotines at beat 17 and catch the cyan relay. The next pair leads straight into the spinning clock hand. The blades extend as the hero approaches.

### Phase 6.2 — `THE PRISM` · Beats 28–68

1. **Impossible Tunnel**. Enter the slit at map beat 29. Follow the bright ribbon. Split diamonds mark the two exchanges between channels. Ride the cyan crest for Qualia 2 and return to green as the paths cross again.
2. **Mirrored Wave**. The twin appears across the glass at 42.2. Both paths use the selected phase for collisions. Clear the low knot and twin wall together, phase through the paired cyan walls and thread the iris at 51.8.
3. **Observer Bridges**. The detector at 54.2 freezes the reflected wave. Samples from beats 45, 48 and 51 adjust the three landing heights by up to 0.3 units. Jump through the mirror exit and cross the bridges, switching between blades above the third.

### Phase 6.3 — `SYMPHONY OF ALL AGES` · Beats 68–91

After the gravity gate, green pulls toward the floor and cyan toward the ceiling. The rails twist together and the view rolls through a half turn. Hop over the red spikes, jump as the faces approach and switch in midair at beat 82.3. The view levels out before the rails end. Reduced motion keeps the horizon fixed throughout.

### Phase 6.3b — `FALLING THROUGH INFINITY` · Beats 91–118

The rails disappear. Shift at the chevrons to reverse the fall through three progressively smaller gold rings. The black hole attracts green and repels cyan. Pass above its core for Qualia 3, reverse again and return to green before landing. Jump through the gravity exit to restore ordinary movement.

### Phase 6.4 — `THE PINHOLE WAS ALWAYS OPEN` · Map beats 118–139

Overclock increases speed to 1.24×. The capacitor launches the hero through the green and cyan relay chain. Each relay opens another layer of the cathedral. The curve around the black hole becomes the final golden runway. Six incarnations of light orbit its center and converge before the burst. Shift between the last blades and leap into the aperture.

The cathedral samples the run every quarter beat. Its stained glass and filaments follow the player's heights and the mirrored wave. During the 8.6-second finale (3.4 seconds in reduced motion), the window fractures, 18,000 particles burst outward, gather into an eye and collapse to a point. The 1974 ping leads into the cosmic eye and epilogue.

---
