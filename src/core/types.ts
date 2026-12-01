export type EraId = 1 | 2 | 3 | 4 | 5 | 6;
export type PlayMode = 'walk' | 'chapter';
export type BusLayer = 'a' | 'b' | 'both';
export type RealityPhase = 'any' | 'retro' | 'cosmic';
export type MirrorSide = 'top' | 'bottom' | 'both';

export interface ControlSpec {
  keys: string;
  action: string;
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
  | 'substrate'
  | 'hazard'
  | 'capacitor'
  | 'relay'
  | 'gate'
  | 'qualia'
  | 'corridor_obstacle'
  | 'resonance_target'
  | 'decoherence_wall'
  | 'veil_beam'
  | 'veil_pillar';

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
  | 'overclock'
  | 'normal_clock'
  | 'rift_auto'
  | 'chapter_aperture';

export type SubstrateVisualStyle =
  | 'transistor_lock'
  | 'interference_fringe'
  | 'destructive_node'
  | 'z_riser'
  | 'viewport_frame'
  | 'optical_aperture';

export interface LevelItem {
  id: number;
  phaseId: string;
  kind: ItemKind;
  x: number;
  y: number;
  w: number;
  h: number;
  dir?: 'up' | 'down';
  capacitorKind?: 'boost' | 'high' | 'polarity';
  relayKind?: 'excite' | 'dash' | 'polarity';
  gateKind?: GateKind;
  busLayer?: BusLayer;
  realityMask?: RealityPhase;
  mirror?: MirrorSide;
  lanes?: (-1 | 0 | 1)[];
  corridorKind?: 'wall' | 'low_bar';
  observerMaterialize?: boolean;
  visualStyle?: SubstrateVisualStyle;
  openingHeight?: number;
  requireAperture?: boolean;
  bobAmp?: number;
  bobFreq?: number;
  bobPhase?: number;
  // Runtime mutable state
  triggered?: boolean;
  shattered?: boolean;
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

export interface CompiledChapter {
  meta: ChapterMeta;
  lengthX: number;
  totalBeats: number;
  totalQualia: number;
  hasVeil: boolean;
  phases: PhaseSummary[];
  transmissions: StoryTransmission[];
  hints: WorldHint[];
  items: LevelItem[];
}

export interface CheckpointState {
  x: number;
  y: number;
  vy: number;
  gravityDir: 1 | -1;
  waveForm: boolean;
  clockBoost: number;
  busLayer: 'a' | 'b';
  inCorridor3D: boolean;
  corridorLane: -1 | 0 | 1;
  mirrorActive: boolean;
  quantumPhase: 'cosmic' | 'retro';
  musicTime: number;
  chronoEnergy: number;
}

export interface HeroState {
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
  corridorLane: -1 | 0 | 1;
  corridorZOffset: number;
  mirrorActive: boolean;
  mirrorY: number;
  shatterActive: boolean;
  shatterWaveX: number;
  shatterWaveTimer: number;
  chronoActive: boolean;
  chronoEnergy: number;
  quantumPhase: 'cosmic' | 'retro';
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
    | 'qualia'
    | 'shatter_start'
    | 'shatter_impact'
    | 'harmonic_bloom'
    | 'phase_shift'
    | 'lane_switch'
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
  timeScale: number;
  chronoEnergy: number;
  chronoActive: boolean;
  quantumPhase: 'cosmic' | 'retro';
  waveForm: boolean;
  gravityDir: 1 | -1;
  clockBoost: number;
  busLayer: 'a' | 'b';
  inCorridor3D: boolean;
  mirrorActive: boolean;
  qualiaCollected: number;
  totalQualia: number;
  veilMembranesLeft: number; // 3 -> 2 -> 1 -> 0 in Chapter V
  checkpointCount: number;
  activePhaseName: string;
  activeStory: StoryTransmission | null;
  activeHint: string | null;
}
