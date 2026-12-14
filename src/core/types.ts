export type EraId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type PlayMode = 'walk' | 'chapter';
export type BusLayer = 'a' | 'b' | 'both';
export type RealityPhase = 'any' | 'retro' | 'cosmic';
export type MirrorSide = 'top' | 'bottom' | 'both';
export type CorridorLane = -1 | 1;

export interface ControlSpec {
  keys: string;
  action: string;
  /** Keyboard key shown as a keycap. */
  key: 'SPACE' | 'SHIFT';
  /** Mouse button that does the same thing. */
  mouse: 'left' | 'right';
  /** How the input is used: a press, a hold, or a tap toggle. */
  mode: 'press' | 'hold' | 'tap';
  /** Tiny looping illustration of what the light does. */
  anim: 'hop' | 'wave' | 'lane' | 'twin' | 'freeze' | 'phase';
  /** First chapter in which this mechanic appears (marked "new" in the legend). */
  isNew?: boolean;
  /** Short legend line, sentence case. Wrap the mechanic's key term in *asterisks* to highlight it. */
  legend: string;
}

export interface StoryTransmission {
  beatStart: number;
  beatEnd: number;
  speaker: string;
  text: string;
}

export interface ChapterMeta {
  id: EraId;
  chapterNum: string;
  title: string;
  year: string;
  eraName: string;
  subtitle: string;
  tagline: string;
  bpm: number;
  baseSpeed: number;
  accentHex: string;
  interludeProse: string;
  controls: ControlSpec[];
}

export type ItemKind =
  | 'light_bridge'
  | 'phase_blade'
  | 'phase_tunnel'
  | 'gravity_eye'
  | 'gravity_well'
  | 'substrate'
  | 'hazard'
  | 'capacitor'
  | 'relay'
  | 'gate'
  | 'qualia'
  | 'corridor_obstacle'
  | 'iris_gate'
  | 'twin_cue'
  | 'veil_beam'
  | 'veil_pillar'
  | 'veil_shutter'
  | 'clock_beam'
  | 'orbital_bridge'
  | 'surrender_wall'
  | 'event_horizon';

export type GateKind =
  | 'double_slit'
  | 'observer_gate'
  | 'trace_b'
  | 'trace_a'
  | 'invert_y'
  | 'restore_y'
  | 'z_fold'
  | 'z_unfold'
  | 'mirror_sync'
  | 'mirror_end'
  | 'twin_shift'
  | 'overclock'
  | 'normal_clock'
  | 'rift_auto'
  | 'quantum_gravity_on'
  | 'quantum_gravity_off'
  | 'veil_membrane'
  | 'chapter_aperture';

export type SubstrateVisualStyle =
  | 'transistor_lock'
  | 'interference_fringe'
  | 'destructive_node'
  | 'z_riser'
  | 'viewport_frame'
  | 'optical_aperture'
  /** Hazard-only (Ch IV mirrored Wave Form): a caustic light-knot in place of the era-4 prism. Render-only. */
  | 'caustic_knot';

export interface LevelItem {
  id: number;
  phaseId: string;
  kind: ItemKind;
  x: number;
  y: number;
  w: number;
  h: number;
  faultEra?: EraId;
  dir?: 'up' | 'down';
  capacitorKind?: 'boost' | 'high' | 'polarity';
  relayKind?: 'excite' | 'dash' | 'polarity';
  /** gate: what passing it does. iris_gate (optional): the gate effect applied once when the hero enters the
   *  membrane inside the pupil — the Eye itself is the portal (Ch V Cosmic Eye -> 'invert_y'). */
  gateKind?: GateKind;
  busLayer?: BusLayer;
  realityMask?: RealityPhase;
  mirror?: MirrorSide;
  lanes?: CorridorLane[];
  /** Optional single corridor lane for non-obstacle corridor items (e.g. Ch III Qualia #3). */
  corridorLane?: CorridorLane;
  corridorKind?: 'wall' | 'low_bar';
  observerMaterialize?: boolean;
  recording?: { start: number; end: number; gain: number; lift: number; freeze: boolean; reverse?: boolean; blendFrom?: number };
  observerBridge?: 0 | 1 | 2;
  visualStyle?: SubstrateVisualStyle;
  openingHeight?: number;
  requireAperture?: boolean;
  bobAmp?: number;
  bobFreq?: number;
  bobPhase?: number;
  /** mirror_sync / twin_shift gates: twin echo delay in beats (>0 echo, 0 sync, <0 lead). */
  twinDelay?: number;
  /** overclock gates: running-speed multiplier set on pass (default DEFAULT_CLOCK_BOOST). */
  boost?: number;
  /** iris_gate: opening at full contraction (h = opening at full dilation, y = pupil centre). */
  irisMinOpening?: number;
  /** iris_gate: beats per breathing cycle (default 1). */
  irisPeriodBeats?: number;
  /** iris_gate: fully open when (beat − irisPhaseBeats) is a multiple of irisPeriodBeats (default 0). */
  irisPhaseBeats?: number;
  /** Ch V veil_shutter: 'breathing' (opening oscillates) or 'gliding' (window slides vertically). */
  shutterMode?: 'breathing' | 'gliding';
  /** Ch V veil_shutter (breathing): minimum opening at full contraction. */
  veilMin?: number;
  /** Ch V veil_shutter (gliding): upper centre Y of the sliding aperture. */
  veilMaxY?: number;
  /** Ch V veil items: beats per cycle (shutter/orbital full cycle; clock_beam half-turn π). */
  veilPeriodBeats?: number;
  /** Ch V veil items: phase offset in beats. */
  veilPhaseBeats?: number;
  /** Ch V clock_beam: rotation direction (+1 CCW, -1 CW). */
  veilSpinDir?: 1 | -1;
  /** Ch V orbital_bridge: vertical / horizontal orbit radius around anchor (x, y). */
  veilAmpY?: number;
  veilAmpX?: number;
  /** Ch V veil_membrane gate: which concentric Veil ring (1 = outer, 2 = middle, 3 = inner) shatters. */
  membraneIndex?: 1 | 2 | 3;
  /** Render-only: item stays hidden until the hero is near. Physics ignores it. */
  hiddenUntilNear?: boolean;
  // Runtime mutable state
  triggered?: boolean;
  collected?: boolean;
}

export interface WorldHint {
  x: number;
  text: string;
}

export interface PhaseSummary {
  id: string;
  name: string;
  startBeat: number;
  endBeat: number;
  intent: string;
}

/**
 * Gameplay structures a chapter contains, derived once at compile time (ChapterBuilder.deriveChapterFeatures)
 * from its items and gates. The renderer should gate gameplay-relevant visuals on these flags rather than on
 * the cosmetic `visualEra` skin, so any skin still shows the cues the level actually needs.
 */
export interface ChapterFeatures {
  persistence: boolean;
  /** Echo Twin duet: the chapter has a `mirror_sync` gate, so `hero.mirrorActive` can become true (Ch IV). */
  mirror: boolean;
  /** The Echo Twin is still active at the exit: the last mirror_sync / mirror_end gate is a mirror_sync,
   *  so the exit aperture must be readable from both sides of the glass. */
  mirrorAtExit: boolean;
  /** Items authored in twin space (`mirror: 'bottom'` hazards, qualia or substrates) exist. */
  twinSpace: boolean;
  /** Lead-mode `twin_cue` markers exist. */
  twinCues: boolean;
  /** Wave Form section: the chapter has a `double_slit` gate. */
  waveForm: boolean;
  /** Double-slit interference chamber: a `double_slit` gate with an `observer_gate` more than 8 u after it
   *  (the exact rule SceneManager.buildChapter uses to size its backdrop). */
  interferenceChamber: boolean;
  /** Parallel bus B: a `trace_b` gate or any item on bus layer 'b' (Ch II). */
  busB: boolean;
  /** Z-fold 2-lane corridor: the chapter has a `z_fold` gate (Ch III). */
  corridor3D: boolean;
  /** Gravity can invert: an `invert_y` gate or a polarity relay / capacitor. */
  gravityFlip: boolean;
  /** Breathing iris (pupil) gates exist (Ch IV). */
  irisGates: boolean;
  /** Dissolving Veil membranes (= `hasVeil`, Ch V) — PhysicsEngine counts veilMembranesLeft only then. */
  veil: boolean;
  /** Veil beams / pillars exist (Ch V obstacles). */
  veilObstacles: boolean;
  /** Chrono-Dilate is available. Physics enables it by chapter id (PhysicsEngine.updateEraAbilities: era 5),
   *  so this is the one flag necessarily derived from `meta.id`. */
  chrono: boolean;
  /** Quantum phase can change: era-6 manual phase shift (PhysicsEngine.updateEraAbilities), a `rift_auto` gate,
   *  or items masked to one reality ('retro' / 'cosmic'). */
  quantumPhase: boolean;
}

export interface CompiledChapter {
  meta: ChapterMeta;
  lengthX: number;
  totalBeats: number;
  totalQualia: number;
  hasVeil: boolean;
  /** Derived gameplay structures (see ChapterFeatures). */
  features: ChapterFeatures;
  phases: PhaseSummary[];
  transmissions: StoryTransmission[];
  hints: WorldHint[];
  items: LevelItem[];
}

export interface ObserverTrace {
  heights: number[];
  /** Music time at which the detector locked the trace, in seconds. */
  observedAt: number | null;
}

export interface CheckpointState {
  releasedPages?: number;
  lightTrace?: number[];
  flightPath?: number[];
  chapterRelays?: number;
  grounded?: boolean;
  coyoteTimer?: number;
  phaseCooldown?: number;
  qualiaCollected?: number;
  speedMultiplier?: number;
  collectedIds?: number[];
  triggeredIds?: number[];
  observerTrace?: ObserverTrace | null;
  x: number;
  y: number;
  vy: number;
  gravityDir: 1 | -1;
  waveForm: boolean;
  clockBoost: number;
  busLayer: 'a' | 'b';
  inCorridor3D: boolean;
  corridorLane: CorridorLane;
  mirrorActive: boolean;
  twinDelayBeats: number;
  twinY: number;
  twinVy: number;
  twinGrounded: boolean;
  twinRotation: number;
  twinPendingJumps: number[];
  quantumPhase: 'cosmic' | 'retro';
  quantumGravity: boolean;
  musicTime: number;
  veilTime: number;
  veilMembranesLeft: number;
  surrenderPassed: boolean;
  chronoActive?: boolean;
  chronoInfinite?: boolean;
  chronoEnergy: number;
}

export interface HeroState {
  releasedPages: number;
  lightTrace: number[];
  /** Height samples for the cathedral, four per beat for every chapter in the walk. */
  flightPath: number[];
  chapterRelays: number;
  observerTrace: ObserverTrace | null;
  x: number;
  y: number;
  vy: number;
  z: number;
  targetZ: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  grounded: boolean;
  gravityDir: 1 | -1;
  waveForm: boolean; // false = Collapsed Particle, true = Uncollapsed Smooth Wave Ribbon!
  clockBoost: number;
  qualiaCollected: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  busLayer: 'a' | 'b';
  inCorridor3D: boolean;
  corridorLane: CorridorLane;
  corridorZOffset: number;
  mirrorActive: boolean;
  /** World-space bottom of the Echo Twin's box (= -twinY - 1). */
  mirrorY: number;
  /** Echo Twin height above its own (glass) floor, twin space, >= 0. */
  twinY: number;
  twinVy: number;
  twinGrounded: boolean;
  twinRotation: number;
  /** >0 echo (twin jumps N beats after hero), 0 sync, <0 lead (twin jumps on twin_cue items). */
  twinDelayBeats: number;
  /** musicTime stamps at which queued twin jumps become due. */
  twinPendingJumps: number[];
  chronoActive: boolean;
  chronoEnergy: number;
  /** Ch V Surrender Wall zone: holding SHIFT overflows the finite halo into infinite gold-white (∞). */
  chronoInfinite: boolean;
  /** Ch V elastic beat-locked Veil clock (freezes when chronoActive, springs back to musicTime on release). */
  veilTime: number;
  /** Ch V Phase 5.4: true once the hero has glided through the Surrender Wall (triggers 1974 CRT crack). */
  surrenderPassed: boolean;
  quantumPhase: 'cosmic' | 'retro';
  /** Ch VI Phase 6.3: true inside the Quantum Gravity zone where 1974 = Floor (g=+1) & ∞ Cosmic = Ceiling (g=-1). */
  quantumGravity: boolean;
  phaseCooldown: number;
  shieldCharges: number;
  invulnTimer: number;
  alive: boolean;
  finished: boolean;
  deathTimer: number;
  speedMultiplier: number;
  timeScale: number;
}

export interface SimEvent {
  type:
    | 'jump'
    | 'land'
    | 'relay'
    | 'capacitor'
    | 'gate'
    | 'iris_pass'
    | 'qualia'
    | 'twin_jump'
    | 'trace_contact'
    | 'phase_shift'
    | 'lane_switch'
    | 'chrono_enter'
    | 'chrono_release'
    | 'membrane_shatter'
    | 'singularity_pass'
    | 'surrender_pass'
    | 'shield_absorb'
    | 'collapse'
    | 'chapter_complete';
  x: number;
  y: number;
  z?: number;
  detail?: string;
}

export interface GhostSample {
  x: number;
  y: number;
  z: number;
  rot: number;
}

export interface RuntimeSnapshot {
  scoreMiss: boolean;
  releasedPages: number;
  eraId: EraId;
  visualOverride: EraId | null;
  playMode: PlayMode;
  practiceMode: boolean;
  zenMode: boolean;
  progress: number;
  attempt: number;
  bestProgress: Record<EraId, number>;
  beat: number;
  beatPhase: number;
  cameraRoll: number;
  timeScale: number;
  chronoEnergy: number;
  chronoActive: boolean;
  chronoInfinite: boolean;
  quantumPhase: 'cosmic' | 'retro';
  quantumGravity: boolean;
  waveForm: boolean;
  gravityDir: 1 | -1;
  clockBoost: number;
  busLayer: 'a' | 'b';
  inCorridor3D: boolean;
  mirrorActive: boolean;
  twinDelayBeats: number;
  twinPendingJumps: readonly number[];
  qualiaCollected: number;
  totalQualia: number;
  veilMembranesLeft: number; // 3 -> 2 -> 1 -> 0 in Chapter V
  checkpointCount: number;
  activePhaseName: string;
  activeStory: StoryTransmission | null;
  activeHint: string | null;
}
