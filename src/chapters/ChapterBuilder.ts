import { BeatClock } from '../core/BeatClock';
import { CEILING_Y } from '../core/PhysicsEngine';
import type {
  BusLayer,
  ChapterMeta,
  CompiledChapter,
  GateKind,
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
  visualStyle?: SubstrateVisualStyle;
  openingHeight?: number;
  bobAmp?: number;
  bobFreq?: number;
  bobPhase?: number;
}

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

  public substrateAtX(x: number, y: number, w = 2.8, h = 1.0, opts: ItemOpts = {}): this {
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
      visualStyle: opts.visualStyle,
      openingHeight: opts.openingHeight,
      bobAmp: opts.bobAmp,
      bobFreq: opts.bobFreq,
      bobPhase: opts.bobPhase
    });
    return this;
  }

  public substrate(beat: number, y: number, w = 2.8, h = 1.0, opts: ItemOpts = {}): this {
    return this.substrateAtX(this.bx(beat), y, w, h, opts);
  }

  public ceilingSubstrate(beat: number, w = 3.4, drop = 1.1, opts: ItemOpts = {}): this {
    return this.substrateAtX(this.bx(beat), CEILING_Y + 1.0 - drop, w, drop, opts);
  }

  public hazardAtX(x: number, y = 0, count = 1, opts: ItemOpts = {}): this {
    for (let i = 0; i < count; i++) {
      this.items.push({
        id: this.nextId++,
        phaseId: this.currentPhaseId,
        kind: 'hazard',
        x: x + i * 1.0,
        y,
        w: 1.0,
        h: 1.0,
        dir: opts.dir ?? 'up',
        busLayer: opts.busLayer ?? 'a',
        realityMask: opts.realityMask ?? 'any',
        mirror: opts.mirror ?? 'top',
        bobAmp: opts.bobAmp,
        bobFreq: opts.bobFreq,
        bobPhase: opts.bobPhase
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
      realityMask: 'any'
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
    dir: 'up' | 'down' = 'up'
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
      realityMask: 'any'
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
    const ceilTop = CEILING_Y + 1.0;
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
    lanes: (-1 | 0 | 1)[],
    corridorKind: 'wall' | 'low_bar' = 'wall'
  ): this {
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'corridor_obstacle',
      x: this.bx(beat),
      y: 0,
      w: 1.0,
      h: corridorKind === 'low_bar' ? 0.9 : 3.4,
      lanes,
      corridorKind,
      busLayer: 'both',
      realityMask: 'any'
    });
    return this;
  }

  public shatterSequence(
    padBeat: number,
    targetBeat: number,
    wallBeat: number,
    withQualia = false,
    opts?: {
      targetY?: number;
      wallH?: number;
      useRelay?: boolean;
      relayBeat?: number;
      relayY?: number;
    }
  ): this {
    if (opts?.useRelay) {
      this.relay(opts.relayBeat ?? padBeat, opts.relayY ?? 2.3, 'excite');
    } else {
      this.capacitor(padBeat, 0, 'high');
    }
    const ty = opts?.targetY ?? 3.6;
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'resonance_target',
      x: this.bx(targetBeat),
      y: ty,
      w: 1.4,
      h: 1.4,
      busLayer: 'a',
      realityMask: 'any'
    });
    if (withQualia) {
      this.qualia(targetBeat, ty + 0.35);
    }
    this.items.push({
      id: this.nextId++,
      phaseId: this.currentPhaseId,
      kind: 'decoherence_wall',
      x: this.bx(wallBeat),
      y: 0,
      w: 1.25,
      h: opts?.wallH ?? 4.8,
      busLayer: 'a',
      realityMask: 'any'
    });
    return this;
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
      phases: this.phases,
      transmissions: this.transmissions,
      hints: this.hints,
      items: this.items
    };
  }
}

export function resetChapterRuntimeState(chapter: CompiledChapter): void {
  for (const item of chapter.items) {
    item.triggered = false;
    item.shattered = false;
    item.collected = false;
  }
}
