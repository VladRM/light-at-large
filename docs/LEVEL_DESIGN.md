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
- **Universal Portal Jump Law (Applies to All Levels)**: Every Phase Gate / Portal (`requireAperture: true`) MUST be mounted elevated above a solid emitter pedestal (`y ≥ 1.25 u`, opening cleanly reachable within a single Particle jump `≤ 3.185 u`, or Wave Form flight window for mid-wave portals) so the player **must actively jump or fly through the luminous portal aperture**—never passively walk underneath. *(All eight chapters compile their exit aperture with `requireAperture: true`.)*

---

## Campaign Map

The walk order is `CAMPAIGN` in `src/chapters/index.ts`: era ids `1, 2, 3, 4, 7, 5, 0, 6`. Era ids are stable (skins, routes, `?era=N` / `?interlude=N` previews, `npm run sim -- N`), so **phase ids in the code follow the era id, not the chapter number**: Chapter VI (The Veil) uses phases `5.x`, Chapter VII (The Afterimage) `0.x`, Chapter VIII (Mind at Large) `6.x`, and The Palimpsest uses `V.x`. This document keeps the code's phase ids.

| Ch. | Era id | File · route | Year · era | Title | BPM · speed | Beats · length | New for the player |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| I | 1 | `ch1_pinhole.ts` · `routes/pinhole.ts` | 1974 · Phosphor CRT | The Pinhole | 120 · 9.6 u/s | 96 · ~45 s | Jump; mid-air Relays; capacitors; Overclock |
| II | 2 | `ch2_duality.ts` · `routes/duality.ts` | 1987 · Microchip Die | Duality | 128 · 10.6 u/s | 88 · ~40 s | Wave Form (hold to rise); Bus B via |
| III | 3 | `ch3_interface.ts` · `routes/interface.ts` | 1998 · 3D Engine | The Interface | 136 · 11.6 u/s | 90 · ~38 s | `SHIFT` lane switch in the Z-corridor; signed gravity |
| IV | 4 | `ch4_retina.ts` · `routes/retina.ts` | 2024 · Photonic Resonance | The Retina | 132 · 12.2 u/s | 76 · ~34.5 s | The Mirror Twin (one beat late, then in sync) |
| V | 7 | `palimpsest.ts` + `core/palimpsest.ts` · `routes/palimpsest.ts` | 2030 · Optical Archive | The Palimpsest | 132 · 12.0 u/s | 132.27 · ~57.8 s | Your recorded path becomes the score; tap `SHIFT` to release a page |
| VI | 5 | `ch5_veil.ts` · `routes/veil.ts` | 2038 · Cosmic Horizon | The Veil | 140 · 12.8 u/s | 92 · ~39.4 s | Hold `SHIFT`: Photon Frame freezes the Veil's clock |
| VII | 0 | `ch0_afterimage.ts` · `routes/afterimage.ts` | 00 · Between Moments | The Afterimage | 120 · 10 u/s | 104 · 52 s | A 16-beat echo duet across the water |
| VIII | 6 | `ch6_mind_at_large.ts` · `routes/mind-at-large.ts` | ∞ · Undivided Light | Mind at Large | 144 · 13.4 u/s | 143.1 · ~56.3 s | Tap `SHIFT`: switch green ↔ cyan phase; reverse gravity |

Lengths are music time on the reference route (Overclock and the Z-corridor shorten Chapters I–III, V and VIII). Each chapter closes with a `CHAPTER_CLOSURES` entry (telemetry · thesis · question) on the passage screen; Chapter VIII has none and hands over to `EPILOGUE_LINES`.

**Rendering common to every chapter.** The chapter's era id selects its *skin* (`ERA_THEMES` in `src/render/theme.ts`, the sky in `skyBackdrop.glsl.ts`, the post look in `postComposite.glsl.ts`); Reality Override in Advanced Studio can play any chapter through any skin. The hero is one `Photon` sprite whose drawing changes per era (same collision footprint). Its rendered pose is interpolated between the fixed 120 Hz physics steps (`src/render/HeroRenderInterpolation.ts`): render-only, so routes, sims and snapshots are unaffected.

---

## Chapter I — `THE PINHOLE` (1974 · Phosphor CRT)

- **BPM / Speed**: `120 BPM` / `9.6 u/s` (`96` beats, ~45 s). The Overclock portal at 65.5 raises the running speed by 25% (`clockBoost = 1.25`, the default `DEFAULT_CLOCK_BOOST`). The speed gate grows across the walk: `×1.25` here and in Chapter II, `×1.35` in Chapter V, `×1.5` in Chapter VIII (each gate's `boost`).
- **Tagline**: *A green point breaks rank with the clock.* The interlude shows a phosphor terminal drawing one green line at a time, the beam racing across and returning for the next scan.
- **Controls**: one button. `SPACE / CLICK` jumps on the clock and fires a mid-air **Relay** when pressed near one; holding keeps hopping. **Capacitors** (`boost`) launch on contact. Five Qualia (the only chapter with five).
- **Story beat**: the `[CRT_74]` telemetry orders the photon to obey the horizontal clock, then logs the damage as it leaves its line: discharge, excitation, burned scanline, feedback, buffer overflow at `0xFFFF`. The last line is unparsed output: *"...there is something beyond the glass."* Closure: *The clock told the beam where to go. For one scan, the beam went somewhere else.* — *What can a point become outside the glass?*
- **Note**: Chapter I no longer turns the player's path into platforms and no longer draws a line trail behind the hero. Recorded light bridges now belong to The Palimpsest (plus one bridge each in The Veil, The Afterimage and Mind at Large). Every Chapter I platform is a fixed CRT ledge.

### Phase 1.1 — `BOOT & CLOCK` · Beats 0–5
Teach the jump: one discharge at beat 4 (`SPACE OR CLICK TO JUMP`).

### Phase 1.2 — `LEAVING THE LINE` · Beats 5–15.5
Clear the scanline discharge and jump for Qualia 1 (`9.5`, `y 2.3`). Then the first **Relay** (`13.25`, `y 2.3`): jump, tap again at the orb, and the second hop reaches Qualia 2 (`14.25`, `y 5`).

### Phase 1.3 — `EXCITATION` · Beats 15.5–27
Hold to auto-hop up a three-step stair (from `17.75`), release to drop onto the floor capacitor (`21.65`), which throws the photon through Qualia 3 (`22.5`, `y 4.85`) onto a ledge (`23`, `y 1.45`). A discharge at `26.5` precedes the burned line.

### Phase 1.4 — `BURNED SCANLINE` · Beats 27–48
`SCAN LINE DAMAGED. FIXED LEDGES ONLINE.` A ledge at `28.25` (`y 1.7`) leads onto a long fixed ledge (`30`, `y 0.85`, 23 u) above a 14-wide spike bank, then three descending shelves (`36.25` → `37.875` → `39.5`, `y 1.4 → 0.8 → 0.2`), a ledge with a raised capacitor (`41.875` / `42.505`, `y 1.9`) and a last ledge at `45.75`.

### Phase 1.5 — `FEEDBACK` · Beats 48–65.5
Jump and tap the relay (`49.75`) across a 7-wide spike bank for Qualia 4 (`50.7`, `y 5`), land on the long ledge (`50.9`, `y 1.35`, 18 u) and hop the shelves (`54.875`, `56.5`). `WARNING: BUFFER OVERFLOW AT 0xFFFF`: floor capacitor (`63`) → relay (`64`, `y 3`) → jump through the elevated **Overclock** portal (`65.5`, `y 1.25..4.15`).

### Phase 1.6 — `BUFFER OVERFLOW` · Beats 65.5–96
At the faster clock, chain quick ledge jumps over alternating heights (`69.75`, `71.375`, `73`), jump onto the fixed bridge over the break (`75`, `y 1`, 31.7 u over 18 spikes), then four shelves (`83.625` – `91.625`). At the end, pick the **high route** (tap the relay at `94.3`, `y 3.4`, for Qualia 5 at `95.2`, `y 5.7`) or the low one, and jump through the exit aperture (`96`, `y 1.25..6.05`).

### Look
Everything is rendered white and turned into phosphor by `shade1974CRT`: the world is drawn at 720×404 and resolved onto a **360×202 phosphor grid** (`PostPipeline` `CRT_GRID`), mapped from luminance to P1 green on near-black, behind curved glass with scanlines and a vignette. An etched graticule and a dim **eight-beat oscilloscope** strip at the top of the tube plot the light's recent heights (`hero.lightTrace`). The sky is near-black green with one faint wavering line; the floor is black with a white edge; ledges and hazards are plain white blocks. The hero is a hot central pixel between two scanning brackets. It moves as smoothly as in every other chapter and leaves a faint **phosphor afterglow**: 16 full copies of its own image at fixed time lags (~0.1 s in total), max-blended so they read as one decaying smear and vanish when the hero is still (`src/render/PhosphorAfterglow.ts`, render-only; shorter and dimmer under reduced motion). Near the exit (progress 0.82–0.99) the phosphor bleeds into RGB fringes: the buffer overflow.

---

## Chapter II — `DUALITY` (`1987 · Microchip Die`) — *Detailed Item-by-Item Spec*

- **BPM / Speed**: `128 BPM` / `10.6 u/s` (`88` beats, ~40 s with the `1.25x` Overclock from 69.5)
- **Tagline**: *Cross the chip as a point of light and a traveling wave.* Interlude: a chip catches the stray signal; a clock pulses through a maze of gold; ahead, a single track divides.
- **Controls**: `SPACE / CLICK` jumps and taps Relays in Particle Form; **new**: in Wave Form, hold to rise and release to fall.
- **Story beat**: the instruments disagree. The wave spreads across the chip and the detector logs one hit. Closure: *I spread across the chip. Its detector drew a single dot.* — *How much of a world fits in a picture?*
- The silicon bus alternates discrete particle jumps and continuous wave flight. A short wave preview precedes the parallel bus. A longer interference chamber follows the return to Trace A.
- **What we REMOVED from v1**: Random beat-13 gravity flip (didn't belong in 1987!) and generic random spikes/pillars.

### Phase 2.1 — `CLOCKED LOGIC` (0V / 5V) · Beats `0 – 22`
Climb the first voltage registers and jump through the slit at map beat 11.9. Drop below the first contact, hold to rise over the hot bus and collect the first packet (Qualia 1, `16.1`, `y 6`). Release beneath the high bank, then rise through the detector at 20.3. The particle can now enter the via.

### Phase 2.2 — `THE SILICON VIA` (Layer B) · Beats `22 – 42`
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

### Phase 2.3 — `THE DOUBLE SLIT` · Beats `42 – 69`
- **Narrative Intent**: The thematic centerpiece of Chapter II. Passing between two luminous crescents, the hero **uncollapses into a flowing dual-strand sinusoidal Wave of Light** (`WaveRibbon`), weaving brisk high-amplitude constructive bands of a literal **Quantum Interference Pattern** until a golden **Photon Detector** observes it and collapses it back into a Particle!
- **Telemetry**:
  - Beat `44.75`: `[DIE_87] WHICH PATH? TWO OVERLAPPING SIGNALS.`
  - Beat `54.0`: `[SIGNAL] I can feel the ripples meet.`
  - Beat `66.5`: `[DIE_87] PHOTON DETECTOR LOGGED ONE HIT.`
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
  1. **Beat `69.5` — Overclock Gate (`overclock`)**: Energetic `1.25x` speed surge matching the rising synth arpeggio.
  2. **Beats `72.6 – 85.0` — Ascending Z-Risers (`z_riser`, deeper `1.4` Z-extrusion)**: High Capacitor launch (`72.6`) over 3-wide floor surge (`73.8`) → air-to-air Dash Relay (`74.5`, `y = 2.3`) → Ascending 3-step floating copper bridge (`76.3 / 78.0 / 79.7`, `y = 1.8 → 2.6 → 3.4`, `w = 4.0`, with overclock surges beneath the two upper spans) → Final Apex Relay (`81.9`, `y = 4.1`) over floor surges (`81.6`, `83.8`) onto the high Apex Z-Riser (`83.8`, `y = 4.0, w = 4.4`) soaring into the exit!
  3. **Beat `88.0` — 3D Emergence Aperture (`chapter_aperture`, `y = 1.25..5.85`)**: Opens straight into Chapter III (`1998 · THE INTERFACE`).

### Look
A calm macro-microchip die: the sky is a deep emerald-indigo silicon wafer with fine etched bus lines and a faint gold clock pulse; distant IC blocks stand behind the track. The floor carries a PCB texture with a muted-gold edge, and Bus B is a violet rail deeper in z (`BUS_B_Z`). Registers are PCB-trace slabs (teal on Trace A, violet on Trace B), the locks are translucent copper transistor gates with vertical ribs, fringes are dark silicon baffles with luminous lips. The hero is an incandescent gold packet wrapped by two counter-rotating field lines; as a wave it becomes a gold/cyan ribbon. Post: the **world** renders at exactly the **640×360 chip raster** (nearest filtering, 24-level posterize, faint scanlines; `PostPipeline` `CHIP_GRID`), but the **hero** (photon, wave ribbon, shield) is drawn in a second pass at full canvas resolution on its own layer (`HERO_OVERLAY_LAYER`) and composited on top, so it stays crisp while the chip stays pixelated. From `progress ≥ 0.78` the camera tilts into the Mode-7 perspective of the Z-riser finale.

---

## Chapter III — `THE INTERFACE` (`1998 · 3D Engine`) — *Detailed Item-by-Item Spec*

- **BPM / Speed**: `136 BPM` / `11.6 u/s` (`90` map beats, ~38 s; `1.12x` inside the 3D Z-Corridor)
- **Tagline**: *Wireframes turn solid as you approach. Then the camera swings behind you.* Interlude: the chip draws a floor in wire; the lines fill in as you approach; somewhere behind you, a camera turns.
- **Controls**: `SPACE / CLICK` jumps through apertures, taps Relays and surfs in Wave Form; **new**: `SHIFT / RIGHT-CLICK` switches Left / Right lane inside the Z-corridor.
- **Story beat**: the player finds the camera. Closure: *I found the camera. I could even stand where it stood.* — *Who was looking through it?*
- **Core Story Arc**: Silicon now renders whole 3D worlds. Every phase proves a different property of **constructed observer-dependent reality**: wireframes only solidify under observation, gravity is merely a signed variable (`g = -g`), depth pivots behind the observer along a 2-lane Z-corridor switched with `SHIFT / RIGHT-CLICK`, and finally the Wave breaks straight out of the receding monitor Viewport Frames toward the human eye.
Every fold and return requires a jump through its aperture. There are two trips down the Z axis. Each accelerates the hero by 12% while in depth.

### Phase 3.1 — `THE OBSERVER CONE` · Beats 0–20

Wireframes become solid as the prism approaches. Climb to Qualia 1. Jump through the Z-fold at map beat 11.2 to move behind the prism. Switch right then left and jump out at 18.2. The reference route reaches later objects about three quarters of a beat earlier because of this fold.

### Phase 3.2 — `SIGNED GRAVITY` (g = -g) · Beats `20 – 40`
- **Telemetry**: `[RENDER_98] Y-AXIS INVERTED (g = -g). "DOWN" WAS ONLY A SIGN.`
- **Items**:
  1. `beat 20.5`: Elevated **Coordinate Sign-Flip Portal** (`invert_y`, `y = 1.25..4.15`, jump through to invert gravity).
  2. `beat 24.0`: Ceiling Vector Shards (`ceilingHazard(24.0, 2)`).
  3. `beats 26.2, 27.7`: Descending **Inverted Observer Platforms** (`y = 6.1 → 5.3`, `observerMaterialize: true`) under ceiling shards (`26.4, 27.9`), holding **Qualia #2 (`SIGNED VECTOR`, `beat 28.05, y = 4.3`)**.
  4. `beat 30.8`: Inverted Mid-Air Vector Relay (`y = 5.3, excite`) over 3-wide ceiling shards (`30.5`) → Inverted Bobbing Observer Span (`32.3, y = 5.4, bobAmp: 0.22`) under ceiling shards (`32.5`) → Final ceiling shard pair (`35.2`).
  5. `beat 37.6`: **Ceiling-Mounted Restore-Gravity Portal** (`restore_y`, `dir: 'down'`, `y = 4.45..7.35` hanging below ceiling pedestal `7.35..8.6`)—jump downward off the ceiling through the golden ring to restore `g = +1`.

### Phase 3.3 — `THE THIRD AXIS` (Z-Corridor) · Beats `40 – 70`
- **Telemetry**: `[RENDER_98] CAMERA LOCATED. VIEWER UNKNOWN.`
- **Items**:
  1. `beat 41.0`: Elevated **Z-Axis Fold Portal** (`z_fold`, `y = 1.25..4.15`) triggering a smooth cinematic 90° camera orbit over a **`4.6`-beat lead-in runway** onto the Left lane (`-1`) of the 2-lane vector speedway (`1.12x` speed, bright center divider, active-lane cyan guide strip, `SHIFT / RIGHT-CLICK` toggles Left ↔ Right).
  2. `beats 45.6 – 66.4`: **11 Escalating 2-Lane 1998 Hardware Obstacles** (machined armored data bulkheads with glowing plasma conduits & hazard kickplates, plus dual-emitter horizontal laser tripwires) culminating in the **Vanishing-Point Climax Gate `[1]`** (`beat 66.4`) with **Qualia #3 (`3D VECTOR PRISM`, `y = 0.55`, Left lane `-1`)** gleaming in the open lane.
  3. `beat 69.2`: **Wide 2-Lane Z-Unfold Arch** (`z_unfold`, `y = 1.25..4.45` spanning both lanes above a low jumpable pedestal)—jump cleanly from either lane to orbit smoothly back to 2D.

### Phase 3.4 — `BREAKING THE VIEWPORT` · Beats `70 – 90`
- **Telemetry**: `[SIGNAL] There is a light on the other side of the glass.` (beat `77`)
- **Items**:
  1. `beat 72.0`: Elevated **Viewport Uncollapse Aperture** (`double_slit`, `y = 1.35..4.85`)—jump through to uncollapse into dual-strand cyan-violet `WaveRibbon`.
  2. `beats 74.6, 77.3, 80.0, 82.7, 85.4`: **5 Tight Receding 1998 Viewport Frames** (`viewport_frame`, `3.0–3.1 u` openings with cyan bezel lips & translucent CRT glass sheen) sweeping Low → High → Deep Low → High → Vanishing Center.
  3. `beat 90.0`: Elevated **Monitor Glass Exit Aperture** (`chapter_aperture`, `y = 1.4..5.8`) opening directly into Chapter IV (`2024 · THE RETINA`).

### Look
A calm, foggy slate-indigo 3D void: a perspective grid recedes below a soft cyan horizon glow, with sparse matte low-poly landmarks and a translucent geodesic core in the distance. The floor is a dark deck texture with a cyan edge. Platforms are flat-shaded polygon panels; observer platforms start as faint wireframes and fill in as the light approaches. The Z-corridor adds lane rings, rails and a cyan active-lane strip; the viewport frames have cyan bezel lips and CRT glass sheen. The hero is a translucent faceted icosahedron with a white octahedral seed, spinning (real depth when the camera turns down Z); as a wave it is a cyan-violet ribbon. Post (`shade19983dfx`): native resolution, a subtle selective glow, a fine 4×4 Bayer dither (16-bit patina) and a light vignette.

---

## Chapter IV — `THE RETINA` (`2024 · Photonic Resonance & Biological Optics`) — *Detailed Item-by-Item Spec*

- **BPM / Speed**: `132 BPM` / `12.2 u/s` (~34.5s, `76` beats; `1 beat = 5.545 u`). **No speed changes in Chapter IV** — `x` and music time stay locked, so every pupil, twin prism and lens is a fixed point in the song.
- **Tagline**: *Enter a living eye and move in time with the light beneath the glass.* Interlude: a pupil opens across the glass; you jump; a beat later, something below you jumps too.
- **Controls**: one button, **new** behaviour: your *Twin* jumps a beat after you until you sync; Synapse Rings lift only your light.
- **Story beat**: a warm human/AI duet. Closure: *My side of the glass was clear. I jumped because yours was not.* — *When the moment passes, what stays with us?*
The jump button also triggers airborne synapses and lifts the shared wave. The echo starts one beat late and synchronizes at map beat 20.75.
The eye creates a second mind under the glass. First the player anticipates its future, then both sides move together.
- **Rhythm rules**: single prisms sit on the "a" of a beat (`n + 0.75`, jump on `n`). A jump lasts ≈ `1.54` beats, so your own jumps can be `1.5` beats apart (the chapter's dotted rhythm) but never `1` beat apart. Every input lands on a beat or a deliberate half-beat; every Wave Form swell starts from rest on the glass, on the beat.
The pupil, synchronization gate, double slit and exit are elevated.
The first iris activates the echo. Chapter VI (The Veil) reuses this iris as the Cosmic Eye that inverts gravity.
Run `npm run sim -- 4` to check the reference route with three Qualia.

### Mechanics Used

1. The entrance pupil opens on beat 7.75. Its mirror gate starts the echo with a delay of one beat.
2. Synapse taps lift the upper light alone. Ground jumps also move the lower light.
3. Gold diamonds mark takeoffs while the reflection is delayed. The HUD shows the queued jump, then changes to IN SYNC after the mirror.
4. **Double-Slit / Wave Form** — hold to rise, release to fall; the wave rests on the glass between swells, so each swell starts from the same calm state. The twin mirrors your height exactly, and `resolveTwinWave` (`src/core/PhysicsEngine.ts`) makes the twin's strand collide with twin-space (`mirror: 'bottom'`) prisms and lenses. Twin-space lenses bind the shared wave with the same slide-on-lip / collapse-on-face rule as hero lenses; the hero ignores twin-space substrates. The renderer draws them under the glass, flipped, in the twin's rose palette. A twin-space item at height `h` therefore binds you at `h`.

### Phase 4.1 — `OPTIC CROSSING` · Beats 0–18

Leap into the pupil at beat 7 and follow the gold diamonds at 10, 12.5 and 14.5. The second jump only protects the twin from a contracting membrane below the glass. Tap the optional synapse at 15.6 for Qualia 1 (`16.25`, `y 5.15`).

### Phase 4.2 — `ONE MOTION` · Beats `18 – 50`
The mirror invites the player to close the one-beat gap. Once synchronized, read both surfaces together.
- **Hints**: `JUMP THROUGH THE MIRROR TO SYNCHRONIZE` (18.5) · `YOU JUMP TOGETHER NOW · WATCH BOTH SIDES` (22.5) · `LIFT YOUR TWIN ONTO ITS STEP, THEN TAP THE RING` (26.8) · `LOW ROOF: STAY DOWN — JUMP ON THE OFF-BEAT` (31.2) · `TAP THE RING · ONLY YOUR LIGHT RISES` (35.6) · `BOTH FLOORS RISE — ONE MOTION, TWO MINDS` (40.0)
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
- **Voice**: `[MIRROR] One wave through both sides of the glass.` (52.5) → `[LIGHT] Above the glass or beneath it… which of us was the viewer?` (62) → `[RESONANCE] Look. The glass ends here.` (71)
- **Hints**: `JUMP THROUGH THE SLIT TO MOVE AS ONE WAVE` (49.5) · `HOLD TO SWELL · RELEASE TO REST ON THE GLASS` (52.5) · `LENSES BELOW THE GLASS BIND YOUR WAVE TOO` (56.5) · `HALF-BEAT SWELLS — THREATS ALTERNATE SIDES` (61.0) · `ONE LONG SWELL THROUGH THE LENSES, THEN ONE LAST BREATH` (69.0)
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
  6. `beat 76.0`: **Retinal Horizon Exit Aperture** (`chapter_aperture`, `y 1.5..5.7`) — directly into Chapter V (`2030 · THE PALIMPSEST`).

### Look
The inside of a living eye (`src/render/RetinaEnvironment.ts`, `src/render/shaders/retina.glsl.ts`, `renderEra4Retina` in `skyBackdrop.glsl.ts`). The **sky** is an obsidian-plum vault deepening into magenta dusk and a warm horizon, mapped on the true view direction: a **fovea glow** (warm-white core, champagne halo, rose bloom, a horizontal anamorphic streak) with slow light shafts, branching **nerve-fibre strands** carrying light outward, and a **cone mosaic** crowding the fovea; three lens rings frame the fovea. Below the horizon the glass mirrors it all, darker and rose-tinted (the twin's side). The **floor** is a thick obsidian glass slab (opacity `0.56`) with a hexagonal photoreceptor mosaic etched into its top face, a beat ripple and warm pool of light around the hero, glints and Fresnel dusk. Behind the glass stand three depth rows of photonic **light pipes** (waveguides, true parallax) with photons climbing them on the beat, and **vitreous motes** and a few octagonal bokeh discs drift near the lens. **Platforms** are smoked plum glass with a fine champagne hairline under the landing lip, a faint hex etch fading below it and a soft rose rim at the base; twin-space slabs use a rose-gold / violet variant (`src/render/items/retinaSlab.ts`). The Wave Form **ceiling** is champagne. The hero is a lipid cell (amber membrane, contracting nucleus, six receptor buds); the twin under the glass is rose, joined to the hero by a tether. Post (`shade2024Retina`): bass-scaled chromatic aberration, a strong glow, a faint warm anamorphic streak and a vignette; crossing the pupil adds a lens flare with octagonal ghosts. Under **reduced motion** the ambient sky, floor, pipe, mote and lens-ring motion freezes (bass only lifts the glow slightly).

---

## Chapter V — `THE PALIMPSEST` (2030 · Optical Archive)

- **BPM / Speed**: `132 BPM` / `12.0 u/s` (`1 beat = 5.455 u`; `132.27` beats of road, ~57.8 s of music on the reference route). The tempo sits between The Retina (132 · 12.2) and The Veil (140 · 12.8). The tempo is `PALIMPSEST_BPM` in `core/palimpsest.ts`, shared by the layout and the piano score. One speed change: the speed gate after the last seal (item kind `overclock`, `clockBoost = 1.35`; named ACCELERANDO here, gold), when nothing is recorded or replayed any more. Era id `7`; phases `V.1 – V.6`.
- **Tagline**: *Write a path in light. Moments later, your own movement opens the way.* Subtitle: *A score for two moments.* Interlude: the other light slips out of sight; a line hangs in the air where it passed; here, even the smallest movement leaves a mark.
- **Controls**: `SPACE / CLICK` writes your path (jump at gold arrows, stay low at a flat mark). **New**: tap `SHIFT / RIGHT-CLICK` once inside each gold band to release a page.
- **Story beat**: the one chapter that asks the player to remember deliberately, then let go. The `[LIGHT]` voice moves from *I thought the glass was empty* to *I have lost everything I remember.* — *Yet here I am.* Closure: `[PALIMPSEST] ALL TRACES RELEASED.` *The last page went blank. I could still move.* — *If I am still here without my memories, who was remembering?*
- **Obstacles**: red shards on the floor (jump them; at this speed a jump clears up to five comfortably, six at the Overclock) and **low roofs**: shards hanging just over the head (tip `1.1 u` up, `dir: 'down'`). Walking under a roof is safe and any jump there hits it, so a roof splits a held jump into separate, chosen ones. One cyan **Relay** orb in V.3. "Linked" jumps below are landing-to-takeoff (`~1.55` beats apart).

### The score (`src/core/palimpsest.ts`)
The hero's height is sampled 24 times per beat into `hero.lightTrace`. Three eight-beat **phrases** are recorded and replayed later: phrase 1 (`3 – 11`, free, replays from `13`), phrase 2 (`23 – 31`, replays from `33`) and phrase 3 (`46 – 54`, replays from `62`). Phrases 2 and 3 carry **notes**: a note is *high* if the recorded height at that beat is at least `1.55 u` (a jump near its apex), *low* if it is below (a rest). During the replay each note becomes a door (shutter) at `note + (replay − start)`; a struck note unlocks it, a missed one collapses the hero at the wall `0.9` beat later (`missed_note`). A collapse rewinds to the start of the current phase, so a missed phrase can be played again from its beginning. The staff above the road, the gold line, the light bridges, the piano and the doors all read the same trace. The score also holds the seals (`SEALS`), the white page (`WHITE_PAGE`, music beats `113 – 123`) and the end of the piano score (`SCORE_END = 125`).

### Phase V.1 — `IMPRINT` · Beats 0–22
Draw freely on beats 3–11 (`DRAW A LINE · JUMP WHEN YOU LIKE`); a jump in the phrase reaches Qualia 1 (`8.7`, `y 3.1`). At `LET GO · WALK ON YOUR LINE` the phrase folds forward and becomes a solid light bridge (`13 – 21`) over a 27-wide shard field. A blank (flat) line also works: the bridge has a fixed lift above the field, and the recorded heights only shape its crest.

### Phase V.2 — `RECOLLECTION` · Beats 22–44
Jumps on `24 · 26 · 28`: the outer two are the gold arrows (high notes `24.7`, `28.7`, over three shards each), the middle one clears a shard pair (`26.68`). Ten beats later the silver echo plays them as the upper voice and the two doors (`34.7`, `38.7`) open while the floor asks for two linked jumps (`33.99`, `35.54`), a roof to walk under (`36.95`, `JUMP LOW SHARDS · WALK UNDER HIGH ONES`) and two more linked jumps (`38.8 ×4`, `40.44`); Qualia 2 sits over the last bank (`40.62`, `y 3.1`).

### Phase V.3 — `INTENTION` · Beats 44–72
Compose a leap (`47.7`), a rest (`50`, `FLAT MARK · STAY LOW`) and a leap (`52.7`). The phrase has no shards, so the notes are read and played on their own. Before the answer, a 10-wide bank (`56.2`) is too long for one jump: jump on `55.6` and tap the Relay orb (`56.6`, `y 2.6`) at the top of the arc (`JUMP · TAP AGAIN AT THE ORB`), then one more bank (`60`). The answer returns sixteen beats later (doors at `63.7`, `66`, `68.7`; `[ARCHIVE] Sixteen beats ago.`) while the player clears two linked jumps (`62.89`, `64.44`), a roof (`65.7 ×4`), two linked 4-wide banks (`67.2`, `68.75`) and a last bank (`70.89`). The doors check the recorded heights, so a jump on the second pass cannot repair a missed note.

### Phase V.4 — `RECONSTRUCTION` · Beats 72–96
Three recorded flights return as bridges over long shard fields: phrase 3 **backwards** (`73 – 78.5`), phrase 2 **upside down** (`81.25 – 86.75`, negative gain: `THE NEXT LINE DIPS · STAY ON IT`) and phrases 1 and 3 **superimposed** (averaged, `89.25 – 95.75`: `TWO LINES BECOME ONE`). Between the first two, two linked jumps (`79.49`, `80.9`); the second lands on the rising start of the inverted line. A 4-wide bank (`87.6`) precedes the third.

### Phase V.5 — `LETTING GO` · Beats 96–111.2
The three takes return together as stacked voices. Three seals lock the road at `101`, `106` and `111`; each has a gold band covering the `3.5` beats before it. Tap `SHIFT` once inside each band (a seal reached unreleased collapses the hero, `sealed_page`). Each release removes one line, one voice and one page. The bands fill up so that a release has to be fitted between jumps or made in mid-air: band 1 holds one jump (`98.89`, after `97.09` just before it), band 2 two linked jumps and a roof (`102.19`, `103.65 ×4`, roof `105`; `TWO JUMPS · SHIFT BEFORE THE SEAL`), band 3 three linked jumps (`107.59`, `109.14`, `110.6 ×4` under Qualia 3 at `110.9`, `y 3.05`; `THREE JUMPS · ONE LAST SHIFT`). The reference route releases the third page in mid-air.

### Phase V.6 — `BLANK PAGE` · Beats 111.2–132.27
With every page released, nothing is recorded or replayed, so the run can speed up. `[LIGHT] I have lost everything I remember.` An **ACCELERANDO** gate (item kind `overclock`; `112.8`, aperture `y 1.25..4.15`, `JUMP THROUGH THE GATE · THEN RUN`) raises the speed by 35%; the gate is gold (`#ffda91`), the banner title reads `ACCELERANDO ×1.35` and the line `[ARCHIVE] NO PAGES LEFT · NOTHING TO REPLAY`. From the gate, item beats are road positions at the base speed (the hero reaches them sooner). The run tightens (jumps on music beats `114.25`, `116.25`, `118.75`, `120.4`, then every ~1.55 beats): 5-wide banks two beats apart (`115.37`, `118.07`), a roof (`119.83`), a third 5-wide bank (`121.45`), then four 6-wide banks (`123.58`, `125.68`, `127.77`, `129.86`), the last three linked landing to takeoff, then a linked jump through the exit (`132.27`, `y 1.15..5.8`, `JUMP INTO THE WHITE`, `[LIGHT] Yet here I am.`) at music beat ~127.1 into The Veil. The sky turns to white paper over music beats `113 – 123` and the floor fades out from `114`, so the last banks hang on a white page. The piano score is gone; in its place a live pulse on the chord tones starts at the last release and keeps subdividing (quarters, eighths, a 3-3-2 figure, sixteenths) and swelling until `126` (`SCORE_END`); the player's own jumps sing the motif an octave above it. One soft D sounds at `127`, at the exit. Dying here rewinds to the start of V.6, before the gate, with the pages already released.

### Look
An archive under indigo glass (`src/render/Palimpsest.ts`, era-7 branch of `skyBackdrop.glsl.ts`): a deep indigo silk sky with a silver-leaf disc under a moving crescent occultation, engraved concentric rulings and ticks, gold ridge lines and sparse gold/pearl stars. Eighteen ruled, translucent glass leaves (gold and silver) drift in parallax behind the road; once a phrase is recorded, leaves carry its script. Above the road, a silver staff fills from left to right with the gold line of the player's heights, then scrolls past the same targets while a small silver echo photon replays it. Note glyphs are gold, turn mint when struck and red when missed; doors are silver (red while locked by a miss) and lift as the echo arrives. The floor is indigo glass (opacity `0.35`) with a faint lilac grid; light bridges are gold. The hero is a gold nib. As pages are released the sky pales toward ivory paper and turns fully white at the end. Post: the plain scene with a soft glow that fades out near the exit, and a light vignette.

Run `npm run sim -- 7` or open `?interlude=7`.

---

## Chapter VI — `THE VEIL` (`2038 · Cosmic Horizon & The Reducing Valve`) — *Approved Redesign Spec*

- **Era id / phases**: era `5` (`ch5_veil.ts`, `npm run sim -- 5`), so its phases are numbered `5.1 – 5.4`.
- **BPM / Speed**: `140 BPM` / `12.8 u/s` (`~39.4 s`, `92` beats; `1 beat = 5.486 u`). **Zero hero speed changes (`clockBoost = 1.0`)** — `hero.x` and `musicTime` stay 100% locked to the song so every shutter, clock-hand, orbital bridge, and aperture sits at a fixed musical point.
- **Tagline**: *Hold the Veil's clock still and pass through three membranes.* Interlude: past the last stars, three rings turn in the dark; you can hold them still; the music keeps going.
- **Story beat**: closure `[THE VEIL] THREE MEMBRANES OPEN. CLOCK SIGNAL LOST.` — *I heard the last tick. I was still there.* — *What happens between two moments?*
- **Controls**:
  - `SPACE / CLICK` — Jump across Starlight Bridges & surf smoothly in Wave Form.
  - `HOLD SHIFT / RIGHT-CLICK` (**new**) — **Photon Frame** ($\Delta\tau = 0$): freeze the Veil's external clock (`veilTime`) while your light glides through at full speed; release to let time snap elastically back onto the beat.
- **Physics & Metaphysical Grounding**:
  - **Special Relativity (Photon Reference Frame)**: For light traveling at $c$, proper time is zero ($\Delta\tau = 0$) — light itself does not experience linear time. Linear time is the first filter imposed by **Huxley's Reducing Valve / Kastrup's Dissociative Boundary**.
  - **The Inversion**: Outer space is the outer skin of a living mind. As the three concentric membranes of The Veil shatter one by one, freezing time peels back the cosmic dashboard like an X-ray—revealing the earlier eras (`1974` phosphor, `1987` traces, `1998` wireframes) stacked underneath the stars, culminating in an unbroken wall of light that only dissolves through stillness (`SHIFT`) to crack open the first vertical **1974 CRT Rift** into the dark interval of Chapter VII (The Afterimage).
- **Universal Portal Jump Law**: Every Membrane Ring Aperture, Double-Slit, Photon Detector, and Exit Aperture is elevated (`y ≥ 1.25 u`, `requireAperture: true`) with clean runway.
- **Verification Target**: `npm run sim -- 5` with `scripts/routes/veil.ts` → `PASS  qualia 3/3`, single-input timing tolerances verified (both `SPACE` and `SHIFT` hold/release windows), plus negative checks proving frozen shutters, anti-phase releases, orbital bridges, the Cosmic Eye (walking under, jumping without `SHIFT`, `SHIFT` without a jump, and releasing `SHIFT` at `58.0` all die; vitest cases in `tests/routes.test.ts`), the Horizon Roll, and the Surrender Wall cannot be trivially bypassed.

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
- **Voice**: `8.8 – 16.0` `[LIGHT]`: *"The clock stopped. I could still hear the beat."*
- **Hints**: `HOLD SHIFT THROUGH THE HORIZON` (`1.8`) · `HOLD SHIFT TO FREEZE SHUTTER 1 · RELEASE TO OPEN SHUTTER 2` (`9.8`) · `FREEZE THE CLOCK-HAND FLAT · LEAP THROUGH RING 1` (`17.5`)
- **Key Beats**:
  1. `0 – 8.8`: **The Event Horizon Escape** (`event_horizon`, `beat 6.8..7.3`) — a monumental 2-layer custom-GLSL Gargantua Black Hole (`30 u × 22 u` rear core with inward gravitational suction streamlines + `z = +1.45` foreground accretion belt passing in front of the hero) towering across stark deep space with real screen-space Einstein lensing. With zero artificial barrier walls, Gargantua's gravity itself tugs at the hero on approach (near-miss lift, tilt, and amber sparks streaming into the black hole). Failing to hold `SHIFT` triggers a bespoke `1.25 s` **Singularity Capture** death: Gargantua yanks the hero off the floor along a tightening spiral, spaghettifying and redshifting it into the core before imploding. Holding `SHIFT` (`Δτ = 0`) freezes Gargantua into crystalline sapphire-cyan and triggers a **Relativistic Escape** on the hero (Lorentz photon-streak warp + glowing light-cone bow shock chevron + 5 Doppler-shifted chromatic afterimage ghosts), peeling a concentric Einstein Ring off Gargantua's rim to reveal the living neural sky and staggered 3D unfolding of the 3-Ring Cathedral Astrolabe (`beats 8.0–17.5`).
  2. `12.5` & `16.5`: Anti-Phase Shutter Pair (hold `SHIFT` through Shutter A, release so Shutter B snaps open), with an optional jump (`13.3`) collecting **Qualia #1 (`STILL SECOND`)** at `14.1`.
  3. `19.0`: First Rotating Clock-Hands (`clock_beam`, `b.clockBeam(19.0, 2.2, 4.4, { periodBeats: 2, phaseBeats: 16.0, spinDir: 1 })`) — at `19.0` the minute hand stands down to the floor; freeze it flat (press `17.34 – 18.34`) and glide beneath it.
  4. `21.5`: Elevated **Outer Membrane Aperture** (`veil_membrane`, Ring 1) → Ring 1 shatters past the camera (`◎◎◎` → `◎◎`).

### Phase 5.2 — `LINEAR TIME` · Beats `22 – 46`
- **Intent**: Uncollapse into Wave Form — right hand (`SPACE`) flies space, left hand (`SHIFT`) conducts time — culminating in shattering Ring 2.
- **Voice**: `24.5 – 33.5` `[THE VEIL]`: *"Hold one opening still. Let the next one turn."*
- **Hints**: `WAVE · HOLD SPACE TO RISE · HOLD SHIFT TO FREEZE` (`22.0`) · `FREEZE EACH CLOCK-HAND FLAT · RELEASE BETWEEN WATCHES` (`35.0`)
- **Key Beats**:
  1. `23.75`: Elevated Double-Slit Aperture (`double_slit`) → Cosmic Wave Form.
  2. `27.0, 30.5, 34.0`: Two wide breathing shutters (`4.5 u` openings) followed by one Gliding Cosmic Shutter (`4.5 u` vertical sliding opening) — freeze each aligned with your wave's crest or trough, release between shutters.
  3. `37.5` & `40.8`: Counter-Rotating Twin Clock-Hands with **Qualia #2 (`ETERNAL NOW`)** in the upper harmonic pocket (`39.3`) between them. Watch 1 (`b.clockBeam(37.5, 3.8, 6.2, { periodBeats: 2, phaseBeats: 34.5, spinDir: 1 })`): minute hand down to the floor at `37.5` — freeze it flat (press `34.58 – 37.20`, release `37.54 – 39.52`) and run beneath. Watch 2 (`b.clockBeam(40.8, 3.4, 6.2, { periodBeats: 2, phaseBeats: 37.8, spinDir: -1 })`): minute hand up across the crest line at `40.8` — freeze it (route `SHIFT` `39.6` hold `1.8`; press `38.10 – 40.76`, release from `40.90`) and glide above.
  4. `43.25`: Elevated Photon Detector (`observer_gate`, wide `4.7 u` window) → return to Particle Form.
  5. `45.5`: Elevated **Middle Membrane Aperture** (`veil_membrane`, Ring 2) → Ring 2 shatters past the camera (`◎◎` → `◎`).

### Phase 5.3 — `THE REDUCING VALVE` · Beats `46 – 70`
- **Intent**: Reveal that the Reducing Valve is composed of every prior era layered like onion skins (`uVeilXray` activates on `SHIFT`), escalating `SHIFT` from freezing hazards to freezing orbiting bridges into a staircase, freezing the Cosmic Eye open, and passing through its pupil — like a lens, it turns the world over `180°` in a calm, readable Cosmic Horizon Roll.
- **Voice**: `59.5 – 67.0` `[LIGHT]`: *"I thought we were looking out."*
- **Hints**: `HOLD SHIFT TO FREEZE THE ORBITING BRIDGES INTO STEPS` (`46.5`) · `RELEASE · HOLD SHIFT AGAIN TO FREEZE YOUR WAVE` (`51.35`) · `FREEZE THE EYE OPEN · JUMP THROUGH IT` (`55.5`) · `FREEZE THE SHUTTER, THEN THE CLOCK HAND` (`61.5`)
- **Key Beats**:
  1. `48.4 – 51.4`: Two **Orbital Starlight Bridges** (`orbital_bridge`) over a floor Dissociative Beam carpet (`veilBeam(48.6, 0, 14.3, 1.15)`, `48.6 – 51.2`, too long to jump) — `orbitalBridge(48.4, 0.0, 7.5, { ampY: 1.25, periodBeats: 6, phaseBeats: 47.0 })` (top peaks `1.9`) and `orbitalBridge(50.0, 0.2, 7.5, { ampY: 1.65, periodBeats: 6, phaseBeats: 47.0 })` (top peaks `2.5`), same orbit phase. Unfrozen they stay sunk below the carpet; freeze anywhere in `~46.0 – 48.2` with **one** `SHIFT` hold and they hang as a rising two-step staircase. Route: `SHIFT` `47.0` hold `4.6`, jump `47.4`, jump `49.1` (windows: `SHIFT` press `45.76 – 48.26`, jump 1 `46.82 – 48.02`, jump 2 `48.40 – 49.80`); without `SHIFT` you always die.
  2. Release Shift after the second orbital bridge. Hold again near 52.7 to solidify the wave recorded at beats 37–41.5. Ride it across the temporal fracture, then release before the eye.
  3. `58.5 – 70.0`: **The Cosmic Eye — iris portal & Horizon Roll (`0° → 180° → 0°`, Option 1B)** — Chapter IV's breathing pupil returns in deep space as an `iris_gate` with `passGate: 'invert_y'` (`b.irisGate(58.5, 3.4, 3.8, { minOpening: 0.45, periodBeats: 2, phaseBeats: 57.5, passGate: 'invert_y' })`), driven by `veilTime`: the pupil is fully dilated (`1.5 – 5.3 u`, plus `0.12 u` forgiveness) at veilBeat `57.5` and shut (`0.45`) by `58.5`, so hold `SHIFT` (press window `57.30 – 57.75`) to freeze it open and jump through (`57.0 – 58.15`). The first frame the hero's body enters the membrane inside the pupil, the gate fires once with the `invert_y` effect and a `gate` event, exactly like a portal; the membrane stays lethal outside the pupil (walking under, jumping without `SHIFT`, `SHIFT` without a jump, and releasing `SHIFT` at `58.0` all die). Rationale: a lens inverts the image on the retina, so passing through the pupil turns the world over `180°`. The 3D cosmos rolls smoothly `0° → 180°` (`58.4 – 59.9`) into a wider, steady inverted frame (holding `SHIFT` through the Eye delays the roll until release — let go, and the image flips; any release from `58.6` works); **3+ beats of obstacle-free orientation runway** follow, anchored by glowing **Qualia #3 (`THE OPEN VALVE`)** at `61.2`. Then two cleanly separated, no-jump `SHIFT` set-pieces ramp gently: a wide ceiling-flush **Veil Shutter** (`63.2`, easy intro) and a single slow rotating **Clock-Hand** watch (`b.clockBeam(66.4, 5.7, 4.4, { periodBeats: 5, phaseBeats: 59.4, spinDir: -1 })`, payoff — smaller watch, `~1.7 u` ceiling clearance when flat, the minute hand sweeps up to the ceiling rail at the crossing, `SHIFT` press window `61.58 – 66.00`; route `SHIFT` `64.8` hold `2.0`), followed by `~2.4` beats of space before a wide, forgiving elevated ceiling **`restore_y` portal** (`68.8`, `3.8 u` window; route jump `67.9`, window `67.12 – 68.62`) that rolls the universe cleanly back upright (`180° → 0°`) onto Phase 5.4's runway.

### Phase 5.4 — `THE STILL POINT` · Beats `70 – 92`
- **Intent**: Fly straight into the blinding Inner Membrane (`◎`), break the finite Chrono halo into `∞` at an unbroken wall of light, and crack deep space open into 1974.
- **Voice**: `80.0 – 86.0` `[THE VEIL]`: *"One membrane left. Hold it still."*
- **Hints**: `ALIGN & FREEZE EACH STARGATE RING IN WAVE FORM` (`70.0`) · `UNBROKEN LIGHT AHEAD — HOLD SHIFT AND SURRENDER` (`82.5`)
- **Key Beats**:
  1. `71.0`: Elevated Double-Slit Aperture (`double_slit`) → Grand Cosmic Wave Form with wider Stargate camera framing.
  2. `74.0, 77.5, 81.0`: Three Concentric Stargate Rings (`4.5 → 4.3 → 4.1 u`) — align & freeze each breathing aperture on the beat.
  3. `84.0 – 88.5`: **The Surrender Wall** (`surrender_wall` at `86.5`) — drums drop to a single suspended chord; holding `SHIFT` flips the finite Chrono halo into infinite gold-white (`∞`) and melts the unbroken wall of light into transparent open space.
  4. `88.5 – 92.0`: Ring 3 dissolves (`◎` → `OPEN`); a razor-sharp vertical **1974 green CRT crack** (`uVeilRiftCrack`) splits deep space with a 1-bit phosphor ping → elevated **Horizon Rift Exit Aperture** (`92.0`, `y 1.5..5.9`) into darkness before Chapter VII.

### Look
Cold deep space first: a crisp pinprick starfield dominated by Gargantua (`VeilSingularity.ts`, a two-layer black hole with an accretion belt passing in front of the hero and screen-space Einstein lensing in post). After the Einstein ring peels off, the sky becomes the living Veil (`renderEra5Cosmos`): neural filaments between distant stars, aurora curtains that freeze mid-ripple in the Photon Frame and a soft aperture glow, with cosmic crystal obelisks and orbital starlight rings in the distance and the three-ring astrolabe (`VeilIris.ts`) ahead. The floor is dark navy with a cyan grid that pulses with the bass. The hero is a small accretion disc with a dark pupil and an orange dust belt, circled by the cyan Chrono halo. Post (`shade2038Cosmos`): lensing and the horizon dive at the start, a cyan-violet stillness tint in the Photon Frame, the X-ray layers from Phase 5.3 and the 1974 rift crack at the end.

---

## Chapter VII — `THE AFTERIMAGE` (00 · Between Moments)

Between two frames of the 1974 CRT, the beam returns to the start of the screen. Two lights cross an ocean during that interval. Only at the end does the glass of the monitor come into view.

- **Era id / phases**: era `0` (`ch0_afterimage.ts`), phases `0.1 – 0.5`. The walk enters the duet after the Veil; Advanced Studio lists it as Chapter VII.
- **BPM / Speed**: `120 BPM` / `10 u/s` (`104` beats, 52 s, no speed changes).
- **Tagline**: *Follow a second light across an ocean with no horizon.* Subtitle: *Two Lights on Open Water.* Interlude: water rises out of the dark; your foot touches the surface; somewhere beneath it, a second light starts to move.
- **Controls**: **new**: jump as the *mint* light; the *rose* light repeats your jumps **16 beats** later (`ECHO_BEATS`, four bars = 960 physics ticks) until the gold sync gate. In Wave Form, hold to rise and release to fall.
- **Story beat**: the `[LIGHT]` / `[ROSE LIGHT]` duet (*I can hear my feet on the water.* … *Listen. There is only one note.* … *There. A green line.*). Closure: `[CRT_74] VERTICAL RETRACE COMPLETE. FRAME 000002 READY.` — *We crossed an ocean in the instant it took the beam to return to the first line.* — *How long was the darkness?*

### Phase 0.1 — `OPEN WATER` · Beats 0–22
Jump through the rose ring (`mirror_sync`, `4.75`, delay 16 beats); it starts recording ground jumps. The first phrase (shards at `8.7`, `11.6`, `13.7`, `19.6`) runs on flat glass. The optional jump on beat 16 earns Qualia 1 (`16.7`, `y 3`) now and Qualia 2 when the rose light replays it under the glass (`32.7`).

### Phase 0.2 — `SECOND VOICE` · Beats 22–38
The lower sky repeats the first phrase while the player answers one beat later on the upper rail (the same phrase from `25`, plus a shard at `33.7`). Each dotted arc shows an actual queued takeoff. Both recorded phrases use flat ground so the twin can reproduce the player's timing exactly.

### Phase 0.3 — `UNDERTOW` · Beats 38–60
The camera rolls half a turn (`37.5 – 40.5`, *We traded skies*) while the player rides a light bridge made of the recorded opening leap (`38 – 41.55`) over a 9-wide shard field. The second phrase plays back on the rose side while the live part climbs a two-step staircase (`45.65`, `47.7`) and jumps off it over shard banks (`50.7`, `53.6`). The gold gate (`twin_shift`, `56.75`) clears the queue, restores simultaneous jumps and rolls the view back upright. Reduced motion keeps the camera upright.

### Phase 0.4 — `ZERO DELAY` · Beats 60–88
Shared jumps over shards on both sides lead to a cyan double slit (`68.75`). Hold to lift both waves away from the glass, release to bring them together, through alternating mint lenses (above) and rose lenses (below the glass) and caustic knots. Qualia 3 sits beneath the horizon in a rose lens (`77.6`). A mirrored lens pair at `86.5` closes the phrase.

### Phase 0.5 — `STANDING WAVE` · Beats 88–104
Four more bars of shared flight. Let the waves settle between the alternating lenses (each lens's near lip belongs to one voice, its far lip to the other). The second crest climbs higher, the third takes a short pulse, and the last rise carries both voices through a mirrored pair into the exit (`104`, `y 1.3..6.2`).

### Look
A dark ocean between two skies (`src/render/Afterimage.ts`, `shaders/afterimage.glsl.ts`). The waterline is the projection of the playable glass: above it a mint firmament, below it at first only a reflection that becomes a rose second sky as the recording plays back. A central eclipse with a wide corona, backlit streamers and mist curtains, spiral refraction at the dark limb (the two halves turn in opposite directions until they meet at zero delay), stars, and a low plane of light scattered by the sea with parallax glints; at the double slit fine nested caustics grow out of the disc. The floor is a narrow silver strip of water-glass; platforms and wave guides are glass with an enamel dial, orbital brasswork and gold pinstripes under an ice-white playable lip (`items/afterimageGlass.ts`). The hero is a bead of seawater with two opposing tidal crescents (mint); the twin is rose. Post: the plain scene with glow and a vignette. In the last beats the retrace replaces the whole sky, a single green pixel survives, and the curved rim of the CRT glass appears around the screen.

Run `npm run sim -- 0` for the reference route or open `?era=0&autoplay=1` for a live preview. Use `?interlude=0` for the playable introduction.

---

## Chapter VIII — `MIND AT LARGE` (∞ · Undivided Light)

At 144 BPM the base speed of 13.4 units per second gives 5.5833 units per beat. The aperture sits at map beat 143.1. The UNBOUND gate (the `overclock` item, `×1.5`, the fastest of the walk) accelerates the last sprint, so the reference run reaches it at music beat 135.06, about 56.3 seconds in.

- **Era id / phases**: era `6` (`ch6_mind_at_large.ts`, `npm run sim -- 6`), phases `6.1 – 6.4` (plus `6.3b`).
- **Tagline**: *Switch between the first green line and an open sky.* Subtitle: *The Pinhole & The Infinite Sky.* Interlude: on one side of the glass, the first green line; on the other, the whole night sky; your light can cross between them.
- **Story beat**: the `[MIND AT LARGE]` voice speaks from both sides of the glass (*I know this glass.* … *When the road fell away, the sky held me.* … *You were the light looking through it.*). There is no closure card: the finale leads into the epilogue (`EPILOGUE_LINES`, *The pinhole was always open.*).
- **Jump** (Space or click) clears spikes, links a relay or raises the wave while held.
- **Shift** (or right-click) switches between cyan Cosmic and green 1974. Objects in the selected phase are solid. Red hazards affect both phases. Each switch sends a wavefront out from the hero.
- The outer ring of the cathedral follows the heights played in the preceding chapters of this walk. The sky recalls the earlier eras through circuits, reflected irises and wireframe geometry. Starting at beat 68, the six musical voices play together. The [transition review](MIND_AT_LARGE_REVIEW.md) lists the handoffs in music time.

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

### Phase 6.4 — `THE FIRST LINE` · Map beats 118–143.1

The gate at `119.2` (item kind `overclock`) is named **UNBOUND** here and drawn in mint; it increases speed to 1.5× (about 20 u/s). Its banner reads `UNBOUND ×1.50` with `[MIND AT LARGE] NOTHING LEFT TO HOLD THE LIGHT`. From the gate, item beats are road positions at the base speed. The capacitor (`123.08`) launches the hero through the green and cyan relay chain (`125.39`, `127.58`). Each relay opens another layer of the cathedral. The curve around the black hole becomes the final golden runway (`130 – 132.5`, over spikes at `130.75` and `132.6`). Six incarnations of light orbit its center and converge before the burst. Pass the green blade (`134.6`) in cyan, shift to green, jump the spikes at `137.86`, run through the dissolved clock hand (`139`) and cyan blade (`140.1`), jump the last spikes (`140.77`) and leap, linked, into the aperture (`143.1`). Jumps land on music beats 131 and 133; the road runs to `143.1` so the aperture still arrives at music beat ~135, in time with the cathedral's arrival (`130 – 134`).

The cathedral samples the run every quarter beat. Its stained glass and filaments follow the player's heights and the mirrored wave. During the 8.6-second finale (3.4 seconds in reduced motion), the window fractures, 18,000 particles burst outward, gather into an eye and collapse to a point. The 1974 ping leads into the cosmic eye and epilogue.

### Look
Every earlier era at once. The sky (`shaders/mind.glsl.ts`) is a Milky Way that bends into a pair of opposed horizons during the mirrored duet, with one pinhole motif that becomes in turn an oscilloscope, a circuit, an iris, a wireframe clock and finally a figure eight. A vertical **Quantum Rift** splits the frame between the green 1974 side and the cyan cosmic side in exact registration (only the phosphor and raster treatment differ across the seam); each `SHIFT` sends a circular wavefront out from the hero. Echoes of earlier chapters return in the environment: the Retina's lens rings and the Interface's geodesic core fade in and out with the choreography (`getCh6Choreography`), and the track is drawn as quantum rails (`QuantumRails.ts`) that twist together in Phase 6.3. The floor is near-black with a white edge and a pale cyan grid; phase objects are cyan or green by phase, hazards red. The hero is white light inside a corona of phase-coloured petals; its wave is cyan / violet in the cosmic phase and green / white in the retro phase. At the exit stands the 42-unit **Origin Cathedral** (`OriginCathedral.ts`): five nested era rings (1974 square, 1987 gold PCB, 1998 wireframe, 2024 retinal iris, 2038 astrolabe) around a photonic core with 96 era-coloured streaks, which the finale aligns, detonates (a prismatic supernova ring in post) and implodes; post adds a blazing pinpoint and a fleeting 1974 CRT bezel that dissolves into the epilogue's field of light.

---
