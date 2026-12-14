import { BeatClock } from '../core/BeatClock';
import { CEILING_Y, WORLD_TOP_Y } from '../core/constants';
import { assertNever } from '../core/util';
import type {
  BusLayer,
  ChapterFeatures,
  ChapterMeta,
  CheckpointState,
  CompiledChapter,
  CorridorLane,
  GateKind,
  ItemKind,
  LevelItem,
  MirrorSide,
  PhaseSummary,
  RealityPhase,
  StoryTransmission,
  SubstrateVisualStyle,
  WorldHint
} from '../core/types';

export interface ItemOpts {
  busLayer?: BusLayer;
  realityMask?: RealityPhase;
  mirror?: MirrorSide;
  dir?: 'up' | 'down';
  observerMaterialize?: boolean;
  observerBridge?: LevelItem['observerBridge'];
  visualStyle?: SubstrateVisualStyle;
  openingHeight?: number;
  bobAmp?: number;
  bobFreq?: number;
  bobPhase?: number;
  /** Render-only flag: item stays hidden until the hero is near (physics ignores it). */
  hiddenUntilNear?: boolean;
  /** mirror_sync / twin_shift gates: twin delay in beats. */
  twinDelay?: number;
  /** Ch III 2-lane corridor lane placement (e.g. for Qualia inside the 3D corridor). */
  corridorLane?: CorridorLane;
}

/**
 * TWIN-SPACE CONVENTION (Ch IV Echo Twin):
 * Items with `mirror: 'bottom'` (hazards, qualia, and substrates / wave channels) are authored in
 * TWIN SPACE: y is the height above the twin's own floor (the underside of the glass), y = 0 sits on
 * the twin floor, y must be >= 0. A twin-space span [y, y + h] maps to world space [-(y + h), -y].
 * `dir: 'up'` (default) points away from the twin floor (i.e. downward in world space) — exactly like
 * a floor spike for the hero. Twin-space substrates collide only with the twin: as glass spans that
 * raise its floor in Particle Form (PhysicsEngine.resolveTwinSpans) and as lenses in mirrored Wave Form
 * (PhysicsEngine.resolveTwinWave); the hero ignores them.
 */

export class ChapterBuilder {
  private meta: ChapterMeta;
  private items: LevelItem[] = [];
  private phases: PhaseSummary[] = [];
  private transmissions: StoryTransmission[] = [];
  private hints: WorldHint[] = [];
  private nextId = 1;
  private totalQualia = 0;
  private currentPhaseId = '0.0';

  constructor(meta: ChapterMeta) {
    this.meta = meta;
  }

  public bx(beat: number): number {
    return BeatClock.beatToX(beat, this.meta);
  }

  /**
   * Declares an intentional story phase — enforcing Story -> Levels -> Phases -> Items!
   */
  public phase(
    id: string,
    name: string,
    startBeat: number,
    endBeat: number,
    intent: string,
    buildFn: () => void
  ): this {
    this.currentPhaseId = id;
    this.phases.push({ id, name, startBeat, endBeat, intent });
    buildFn();
    return this;
  }

  public transmit(beatStart: number, beatEnd: number, speaker: string, text: string): this {
    this.transmissions.push({ beatStart, beatEnd, speaker, text });
    return this;
  }

  public hint(beat: number, text: string): this {
    this.hints.push({ x: this.bx(beat), text });
    return this;
  }

  /** Project a recorded interval of music onto a later span of world space. */
  public lightBridge(start: number, end: number, from: number, to: number,
    { gain = 1, lift = 0, base = 0, freeze = false, reverse = false, blendFrom }: {
      gain?: number; lift?: number; base?: number; freeze?: boolean; reverse?: boolean; blendFrom?: number;
    } = {}): void {
    this.items.push({
      id: this.nextId++, phaseId: this.currentPhaseId, kind: 'light_bridge',
      x: this.bx(start), w: this.bx(end - start), y: base, h: 0.1,
      recording: { start: from, end: to, gain, lift, freeze, reverse, blendFrom }
    });
  }

  public phaseBlade(beat: number, phase: 'retro' | 'cosmic', dir: 'up' | 'down', reach = 6.8): void {
    this.items.push({
      id: this.nextId++, phaseId: this.currentPhaseId, kind: 'phase_blade',
      x: this.bx(beat), y: dir === 'up' ? 0 : WORLD_TOP_Y - reach, w: 1.18, h: reach,
      dir, realityMask: phase
    });
  }

  public phaseTunnel(start: number, end: number): void {
    for (const phase of ['cosmic', 'retro'] as const) {
      this.items.push({
        id: this.nextId++, phaseId: this.currentPhaseId, kind: 'phase_tunnel',
        x: this.bx(start), y: 0, w: this.bx(end - start), h: WORLD_TOP_Y, realityMask: phase
      });
    }
  }

  public gravityEye(beat: number, center: number, opening: number): void {
    this.items.push({
      id: this.nextId++, phaseId: this.currentPhaseId, kind: 'gravity_eye',
      x: this.bx(beat) - 0.18, y: center, w: 0.36, h: opening
    });
  }

  public gravityWell(beat: number, center: number, radius: number): void {
    this.items.push({
      id: this.nextId++, phaseId: this.currentPhaseId, kind: 'gravity_well',
      x: this.bx(beat) - radius, y: center, w: radius * 2, h: radius * 2
    });
  }

  public substrateAtX(x: number, y: number, w = 2.8, h = 1.0, opts: ItemOpts = {}): this {
    if (opts.mirror === 'bottom' && y < 0) {
      throw new Error(
        `ChapterBuilder: mirror 'bottom' substrate at x=${x.toFixed(2)} has y=${y}; twin-space y must be >= 0`
      );
    }
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'substrate',
      x,
      y,
      w,
      h,
      busLayer: opts.busLayer ?? 'a',
      realityMask: opts.realityMask ?? 'any',
      mirror: opts.mirror ?? 'top',
      observerMaterialize: opts.observerMaterialize,
      observerBridge: opts.observerBridge,
      visualStyle: opts.visualStyle,
      openingHeight: opts.openingHeight,
      bobAmp: opts.bobAmp,
      bobFreq: opts.bobFreq,
      bobPhase: opts.bobPhase,
      hiddenUntilNear: opts.hiddenUntilNear
    });
    return this;
  }

  public substrate(beat: number, y: number, w = 2.8, h = 1.0, opts: ItemOpts = {}): this {
    return this.substrateAtX(this.bx(beat), y, w, h, opts);
  }

  public ceilingSubstrate(beat: number, w = 3.4, drop = 1.1, opts: ItemOpts = {}): this {
    return this.substrateAtX(this.bx(beat), WORLD_TOP_Y - drop, w, drop, opts);
  }

  public hazardAtX(x: number, y = 0, count = 1, opts: ItemOpts = {}): this {
    if (opts.mirror === 'bottom' && y < 0) {
      throw new Error(
        `ChapterBuilder: mirror 'bottom' hazard at x=${x.toFixed(2)} has y=${y}; twin-space y must be >= 0 (0 = twin floor)`
      );
    }
    for (let i = 0; i < count; i++) {
      this.items.push({
        id: this.nextId++,
        phaseId: this.currentPhaseId,
        kind: 'hazard',
        faultEra: this.meta.id,
        x: x + i * 1.0,
        y,
        w: 1.0,
        h: 1.0,
        dir: opts.dir ?? 'up',
        busLayer: opts.busLayer ?? 'a',
        realityMask: opts.realityMask ?? 'any',
        mirror: opts.mirror ?? 'top',
        visualStyle: opts.visualStyle,
        bobAmp: opts.bobAmp,
        bobFreq: opts.bobFreq,
        bobPhase: opts.bobPhase,
        hiddenUntilNear: opts.hiddenUntilNear
      });
    }
    return this;
  }

  public hazard(beat: number, y = 0, count = 1, opts: ItemOpts = {}): this {
    return this.hazardAtX(this.bx(beat), y, count, opts);
  }

  public ceilingHazard(beat: number, count = 1, opts: ItemOpts = {}): this {
    return this.hazardAtX(this.bx(beat), CEILING_Y, count, { ...opts, dir: 'down' });
  }

  public capacitor(beat: number, y = 0, capacitorKind: 'boost' | 'high' | 'polarity' = 'boost', opts: ItemOpts = {}): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'capacitor',
      x: this.bx(beat),
      y,
      w: 1.15,
      h: 0.35,
      capacitorKind,
      busLayer: opts.busLayer ?? 'a',
      realityMask: opts.realityMask ?? 'any'
    });
    return this;
  }

  public relay(beat: number, y: number, relayKind: 'excite' | 'dash' | 'polarity' = 'excite', opts: ItemOpts = {}): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'relay',
      x: this.bx(beat),
      y,
      w: 1.15,
      h: 1.15,
      relayKind,
      busLayer: opts.busLayer ?? 'a',
      realityMask: opts.realityMask ?? 'any'
    });
    return this;
  }

  public qualiaAtX(x: number, y: number, opts: ItemOpts = {}): this {
    if (opts.mirror === 'bottom' && y < 0) {
      throw new Error(
        `ChapterBuilder: mirror 'bottom' qualia at x=${x.toFixed(2)} has y=${y}; twin-space y must be >= 0`
      );
    }
    this.totalQualia++;
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'qualia',
      x,
      y,
      w: 1.0,
      h: 1.0,
      busLayer: opts.busLayer ?? 'a',
      realityMask: 'any',
      // only 'bottom' is meaningful for qualia (collected by the Echo Twin); others stay undefined
      mirror: opts.mirror === 'bottom' ? 'bottom' : undefined,
      corridorLane: opts.corridorLane,
      hiddenUntilNear: opts.hiddenUntilNear
    });
    return this;
  }

  public qualia(beat: number, y: number, opts: ItemOpts = {}): this {
    return this.qualiaAtX(this.bx(beat), y, opts);
  }

  public gate(
    beat: number,
    gateKind: GateKind,
    y = 1.4,
    h = 6.5,
    requireAperture = false,
    dir: 'up' | 'down' = 'up',
    opts: { twinDelay?: number; hiddenUntilNear?: boolean; membraneIndex?: 1 | 2 | 3; boost?: number } = {}
  ): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'gate',
      x: this.bx(beat),
      y,
      w: 1.25,
      h,
      dir,
      gateKind,
      requireAperture,
      busLayer: 'both',
      realityMask: 'any',
      twinDelay: opts.twinDelay,
      boost: opts.boost,
      membraneIndex: opts.membraneIndex,
      hiddenUntilNear: opts.hiddenUntilNear
    });
    return this;
  }

  /**
   * Kinematical flow-locked staircase: exact world-unit spacing so every step clears effortlessly!
   */
  public stairs(
    startBeat: number,
    steps: number,
    stepRise = 0.85,
    platW = 2.8,
    gapUnits = 2.6,
    opts: ItemOpts & { qualiaOnTop?: boolean; floating?: boolean } = {}
  ): this {
    let x = this.bx(startBeat);
    for (let i = 0; i < steps; i++) {
      const topY = (i + 1) * stepRise;
      if (opts.floating) {
        this.substrateAtX(x, topY - 0.65, platW, 0.65, opts);
      } else {
        this.substrateAtX(x, 0, platW, topY, opts);
      }
      if (opts.qualiaOnTop && i === steps - 1) {
        this.qualiaAtX(x + platW * 0.35, topY + 0.25, opts);
      }
      x += platW + gapUnits;
    }
    return this;
  }

  public skyBridge(
    startBeat: number,
    heights: number[],
    platW = 3.2,
    gapUnits = 2.7,
    opts: ItemOpts & { hazardsBelow?: boolean; qualiaIndex?: number } = {}
  ): this {
    let x = this.bx(startBeat);
    for (let i = 0; i < heights.length; i++) {
      const y = heights[i];
      this.substrateAtX(x, y, platW, 0.65, opts);
      if (opts.hazardsBelow && i > 0) {
        this.hazardAtX(x - gapUnits * 0.55, 0, 2, opts);
      }
      if (opts.qualiaIndex === i) {
        this.qualiaAtX(x + platW * 0.35, y + 0.9, opts);
      }
      x += platW + gapUnits;
    }
    return this;
  }

  /**
   * Smooth Wave Form channel (guaranteed >= 3.8u opening!).
   */
  public waveChannel(
    beat: number,
    gapBottom: number,
    gapHeight = 3.9,
    width = 1.5,
    opts: ItemOpts & { withQualia?: boolean } = {}
  ): this {
    const x = this.bx(beat);
    if (gapBottom > 0.3) {
      const withOpening =
        opts.visualStyle === 'interference_fringe' || opts.visualStyle === 'viewport_frame';
      this.substrateAtX(x, 0, width, gapBottom, {
        ...opts,
        openingHeight: withOpening ? gapHeight : undefined
      });
    }
    const topStart = gapBottom + gapHeight;
    const ceilTop = WORLD_TOP_Y;
    if (topStart < ceilTop - 0.3) {
      this.substrateAtX(x, topStart, width, ceilTop - topStart, opts);
    }
    if (opts.withQualia) {
      this.qualiaAtX(x + width * 0.25, gapBottom + gapHeight * 0.5 - 0.45, opts);
    }
    return this;
  }

  public corridorObstacle(
    beat: number,
    lanes: CorridorLane[],
    corridorKind: 'wall' | 'low_bar' = 'wall'
  ): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'corridor_obstacle',
      x: this.bx(beat),
      y: 0,
      w: 1.0,
      h: corridorKind === 'low_bar' ? 0.9 : 3.25,
      lanes,
      corridorKind,
      busLayer: 'both',
      realityMask: 'any'
    });
    return this;
  }

  /**
   * Ch IV breathing iris (pupil) gate: floor-to-ceiling membrane at bx(beat), w = 1.0, with a pupil
   * centred at `centerY` whose opening breathes between `minOpening` and `maxOpening`
   * (see getIrisOpening). Fully open when (beat − phaseBeats) is a multiple of periodBeats.
   * Because x and time are locked, the hero arrives at bx(beat) exactly on `beat`.
   * `passGate` (optional) turns the eye into a portal: that gate effect (see PhysicsEngine.applyGate) fires once,
   * the first frame the hero's body enters the membrane inside the pupil (stored as `gateKind`).
   */
  public irisGate(
    beat: number,
    centerY: number,
    maxOpening: number,
    opts: {
      minOpening?: number;
      periodBeats?: number;
      phaseBeats?: number;
      passGate?: GateKind;
      hiddenUntilNear?: boolean;
    } = {}
  ): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'iris_gate',
      x: this.bx(beat),
      y: centerY,
      w: 1.0,
      h: maxOpening,
      irisMinOpening: opts.minOpening ?? 0.5,
      irisPeriodBeats: opts.periodBeats ?? 1,
      irisPhaseBeats: opts.phaseBeats ?? 0,
      gateKind: opts.passGate,
      busLayer: 'both',
      realityMask: 'any',
      hiddenUntilNear: opts.hiddenUntilNear
    });
    return this;
  }

  /** Ch IV Lead mode: the Echo Twin jumps when the hero's x crosses bx(beat). */
  public twinCue(beat: number, opts: { hiddenUntilNear?: boolean } = {}): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'twin_cue',
      x: this.bx(beat),
      y: 0,
      w: 0.5,
      h: 0.5,
      busLayer: 'both',
      realityMask: 'any',
      hiddenUntilNear: opts.hiddenUntilNear
    });
    return this;
  }

  /** Ch IV: elevated jump-through gate that changes the twin delay (>0 echo, 0 sync, <0 lead). */
  public twinShift(beat: number, delayBeats: number, y = 1.25, h = 2.9): this {
    return this.gate(beat, 'twin_shift', y, h, true, 'up', { twinDelay: delayBeats });
  }

  public veilBeam(beat: number, y: number, w = 1.0, h = 2.6): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'veil_beam',
      x: this.bx(beat),
      y,
      w,
      h,
      busLayer: 'a',
      realityMask: 'any'
    });
    return this;
  }

  public veilPillar(beat: number, y: number, w = 1.3, h = 1.5): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'veil_pillar',
      x: this.bx(beat),
      y,
      w,
      h,
      busLayer: 'a',
      realityMask: 'any'
    });
    return this;
  }

  /** Ch V Clock-Aperture Shutter: breathing or gliding opening driven by `veilTime`. */
  public veilShutter(
    beat: number,
    centerOrLowY: number,
    opening: number,
    opts: {
      mode?: 'breathing' | 'gliding';
      minOpening?: number;
      maxY?: number;
      periodBeats?: number;
      phaseBeats?: number;
      w?: number;
    } = {}
  ): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'veil_shutter',
      x: this.bx(beat),
      y: centerOrLowY,
      w: opts.w ?? 1.15,
      h: opening,
      shutterMode: opts.mode ?? 'breathing',
      veilMin: opts.minOpening ?? 0.35,
      veilMaxY: opts.maxY,
      veilPeriodBeats: opts.periodBeats ?? 2,
      veilPhaseBeats: opts.phaseBeats ?? 0,
      busLayer: 'both',
      realityMask: 'any'
    });
    return this;
  }

  /**
   * Ch V Rotating Dissociative Clock-Hands driven by `veilTime`: a watch face at "6 o'clock" whose long minute hand
   * reaches `length / 2` (the dial radius) and whose short hour hand (`CLOCK_HOUR_HAND_RATIO` of that) points the
   * other way. Both hands are lethal. getClockBeamSegment documents how `periodBeats` / `phaseBeats` / `spinDir`
   * orient them.
   */
  public clockBeam(
    beat: number,
    centerY: number,
    length = 4.4,
    opts: { periodBeats?: number; phaseBeats?: number; spinDir?: 1 | -1; realityMask?: RealityPhase } = {}
  ): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'clock_beam',
      x: this.bx(beat),
      y: centerY,
      w: 0.9,
      h: length,
      veilPeriodBeats: opts.periodBeats ?? 2,
      veilPhaseBeats: opts.phaseBeats ?? 0,
      veilSpinDir: opts.spinDir ?? 1,
      busLayer: 'both',
      realityMask: opts.realityMask ?? 'any'
    });
    return this;
  }

  /**
   * Ch V Opening Monumental Event Horizon Singularity ("Gargantua"):
   * Solid tidal shear in linear time; holding SHIFT (Photon Frame, Δτ = 0) freezes the roaring black hole
   * into sapphire-cyan stillness and opens the Event Horizon so the hero plunges straight through into The Veil.
   */
  public eventHorizon(beat: number, w = 2.8, centerY = 2.6): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'event_horizon',
      x: this.bx(beat),
      y: centerY,
      w,
      h: WORLD_TOP_Y,
      busLayer: 'both',
      realityMask: 'any'
    });
    return this;
  }

  /** Ch V Orbiting Starlight Bridge: solid platform oscillating around (bx(beat), centerY) on `veilTime`. */
  public orbitalBridge(
    beat: number,
    centerY: number,
    w = 3.8,
    opts: { ampY?: number; ampX?: number; periodBeats?: number; phaseBeats?: number; h?: number } = {}
  ): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'orbital_bridge',
      x: this.bx(beat),
      y: centerY,
      w,
      h: opts.h ?? 0.65,
      veilAmpY: opts.ampY ?? 1.7,
      veilAmpX: opts.ampX ?? 0,
      veilPeriodBeats: opts.periodBeats ?? 3,
      veilPhaseBeats: opts.phaseBeats ?? 0,
      busLayer: 'both',
      realityMask: 'any'
    });
    return this;
  }

  /** Ch V Physical 3D Veil Membrane Aperture (elevated, jump-through): shatters Ring `membraneIndex`. */
  public veilMembrane(beat: number, membraneIndex: 1 | 2 | 3, y = 1.35, h = 3.3): this {
    return this.gate(beat, 'veil_membrane', y, h, true, 'up', { membraneIndex });
  }

  /** Ch V Phase 5.4 Unbroken Surrender Wall: solid in linear time, melts open while holding SHIFT. */
  public surrenderWall(beat: number, w = 2.4): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'surrender_wall',
      x: this.bx(beat),
      y: 0,
      w,
      h: WORLD_TOP_Y,
      busLayer: 'both',
      realityMask: 'any'
    });
    return this;
  }

  public compile(
    totalBeats: number,
    hasVeil = false,
    apertureOpts?: { y?: number; h?: number; requireAperture?: boolean }
  ): CompiledChapter {
    this.gate(
      totalBeats,
      'chapter_aperture',
      apertureOpts?.y ?? 1.6,
      apertureOpts?.h ?? 6.5,
      apertureOpts?.requireAperture ?? false
    );
    return {
      meta: this.meta,
      lengthX: this.bx(totalBeats),
      totalBeats,
      totalQualia: this.totalQualia,
      hasVeil,
      features: deriveChapterFeatures(this.meta, this.items, hasVeil),
      phases: this.phases,
      transmissions: this.transmissions,
      hints: this.hints,
      items: this.items
    };
  }
}

/**
 * Derives which gameplay structures a chapter contains from its items/gates (see ChapterFeatures for the
 * meaning of each flag). Pure; called once by ChapterBuilder.compile.
 */
export function deriveChapterFeatures(
  meta: ChapterMeta,
  items: readonly LevelItem[],
  hasVeil: boolean
): ChapterFeatures {
  // Gates, plus iris gates that double as a portal (irisGate `passGate`): both apply their gateKind on pass.
  const gates = items.filter((i) => i.kind === 'gate' || (i.kind === 'iris_gate' && i.gateKind !== undefined));
  const hasGate = (k: GateKind): boolean => gates.some((g) => g.gateKind === k);
  const hasKind = (k: ItemKind): boolean => items.some((i) => i.kind === k);

  // Same rule as SceneManager.buildChapter's interference backdrop (first slit / first detector).
  const slitGate = gates.find((g) => g.gateKind === 'double_slit');
  const detGate = gates.find((g) => g.gateKind === 'observer_gate');

  // Twin state at the exit: the right-most mirror_sync / mirror_end gate decides.
  let lastMirrorGate: LevelItem | undefined;
  for (const g of gates) {
    if (g.gateKind !== 'mirror_sync' && g.gateKind !== 'mirror_end') continue;
    if (!lastMirrorGate || g.x >= lastMirrorGate.x) lastMirrorGate = g;
  }

  return {
    persistence: hasKind('light_bridge'),
    mirror: hasGate('mirror_sync'),
    mirrorAtExit: lastMirrorGate?.gateKind === 'mirror_sync',
    twinSpace: items.some(
      (i) => i.mirror === 'bottom' && (i.kind === 'hazard' || i.kind === 'qualia' || i.kind === 'substrate')
    ),
    twinCues: hasKind('twin_cue'),
    waveForm: hasGate('double_slit'),
    interferenceChamber: Boolean(slitGate && detGate && detGate.x > slitGate.x + 8),
    busB: hasGate('trace_b') || items.some((i) => i.busLayer === 'b'),
    corridor3D: hasGate('z_fold'),
    gravityFlip:
      hasGate('invert_y') ||
      hasGate('quantum_gravity_on') ||
      items.some(
        (i) =>
          (i.kind === 'relay' && i.relayKind === 'polarity') ||
          (i.kind === 'capacitor' && i.capacitorKind === 'polarity')
      ),
    irisGates: hasKind('iris_gate'),
    veil: hasVeil,
    veilObstacles:
      hasKind('veil_beam') ||
      hasKind('veil_pillar') ||
      hasKind('veil_shutter') ||
      hasKind('clock_beam') ||
      hasKind('orbital_bridge') ||
      hasKind('surrender_wall') ||
      hasKind('event_horizon'),
    chrono: meta.id === 5,
    quantumPhase:
      meta.id === 6 ||
      hasGate('rift_auto') ||
      items.some((i) => i.realityMask === 'retro' || i.realityMask === 'cosmic')
  };
}

/**
 * One-shot items: consumed (`triggered`) the first time the hero passes or uses them. When resuming
 * from a checkpoint, the ones behind it are marked consumed so they cannot fire again.
 */
export function isOneShotItemKind(kind: ItemKind): boolean {
  switch (kind) {
    case 'gate':
    case 'relay':
    case 'capacitor':
    case 'twin_cue':
    case 'light_bridge': // only the contact chime is consumed
    case 'surrender_wall':
    case 'event_horizon':
      return true;
    case 'phase_blade':
    case 'phase_tunnel':
    case 'gravity_eye':
    case 'gravity_well':
    case 'substrate':
    case 'hazard':
    case 'qualia':
    case 'corridor_obstacle':
    case 'iris_gate':
    case 'veil_beam':
    case 'veil_pillar':
    case 'veil_shutter':
    case 'clock_beam':
    case 'orbital_bridge':
      return false;
    default:
      return assertNever(kind, 'isOneShotItemKind');
  }
}

/** Per-item one-shot test: one-shot kinds, plus iris gates that carry a pass gate (`gateKind`). */
export function isOneShotItem(item: Pick<LevelItem, 'kind' | 'gateKind'>): boolean {
  return isOneShotItemKind(item.kind) || (item.kind === 'iris_gate' && item.gateKind !== undefined);
}

/** How far behind a checkpoint's x a one-shot item must lie to count as already consumed. */
export const CHECKPOINT_CONSUMED_MARGIN = 0.5;

/**
 * Single source of truth for per-attempt item runtime state (`triggered`, `collected`).
 * New runs clear all flags. Practice restores exact item state, including relays
 * activated just ahead of the hero. Older checkpoints only have a position.
 */
export function resetChapterRuntimeState(
  chapter: CompiledChapter,
  checkpoint?: Pick<CheckpointState, 'x' | 'collectedIds' | 'triggeredIds'>
): void {
  for (const item of chapter.items) {
    item.collected = checkpoint?.collectedIds?.includes(item.id) ?? false;
    item.triggered = checkpoint?.triggeredIds?.includes(item.id) ??
      (!!checkpoint && item.x < checkpoint.x - CHECKPOINT_CONSUMED_MARGIN && isOneShotItem(item));
  }
}
