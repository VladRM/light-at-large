import type {
  ChapterMeta,
  ChapterScore,
  CheckpointState,
  CompiledChapter,
  HeroState,
  LevelItem,
  SimEvent
} from './types';
import type { FrameInput } from './InputManager';
import { BUS_B_Z, CEILING_Y, corridorLaneZ, DEFAULT_CLOCK_BOOST, FLOOR_Y, twinMirrorY } from './constants';
import {
  aabbOverlap,
  capacitorTriggerBox,
  clockBeamHitsBox,
  corridorObstacleTop,
  gateApertureBox,
  HERO_BODY_LEFT,
  HERO_BODY_RIGHT,
  heroBodyBox,
  heroHurtbox,
  inSurrenderApproach,
  irisPupilBox,
  isItemActive,
  orbitalBridgeBox,
  outsideBroadphase,
  qualiaSweepHit,
  RELAY_REACH,
  solidBox,
  hazardHitbox,
  veilHitbox,
  veilShutterApertureBox
} from './hitboxes';
import {
  CHRONO_DRAIN_RATE,
  CHRONO_MIN_ACTIVATION,
  CHRONO_RECHARGE_RATE,
  VEIL_CATCHUP_GAIN,
  VEIL_CATCHUP_MIN_SPEED
} from './veil';
import { bladeBox, inFreefall, VOID_LIMIT, trackInset, tunnelSection, wellAcceleration } from './quantumFlight';
import { assertNever } from './util';
import { struck } from './palimpsest';
import { lightIsSolid, lightSurface, recordLight } from './persistence';
import { observerBridgeOffset, recordObserverTrace } from './observerBridges';
import { asLightBridge } from './itemKinds';

export const GRAVITY = 52.0;
export const JUMP_VY = 18.2;          // Max jump height = 3.185u (generous & crisp)
export const HIGH_CAPACITOR_VY = 22.8;
export const RELAY_VY = 17.6;

// Smooth Wave Form kinematics (uncollapsed glowing light ribbon!)
export const WAVE_CREST_ACCEL = 33.0;
export const WAVE_TROUGH_ACCEL = 26.5;
export const WAVE_MAX_VY = 10.6;
export const WAVE_DAMPING = 0.992;

export const COYOTE_TIME = 0.095;
export const JUMP_BUFFER_TIME = 0.135;

export function getItemY(item: LevelItem, musicTime: number, trace?: HeroState['observerTrace']): number {
  if (!item.bobAmp) return item.y + observerBridgeOffset(item, trace);
  return item.y + Math.sin(musicTime * (item.bobFreq ?? 3.2) + (item.bobPhase ?? 0)) * item.bobAmp;
}

export function createInitialHero(zenMode: boolean): HeroState {
  return {
    releasedPages: 0,
    lightTrace: [],
    flightPath: [],
    chapterRelays: 0,
    observerTrace: null,
    x: 0,
    y: FLOOR_Y,
    vy: 0,
    z: 0,
    targetZ: 0,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    grounded: true,
    gravityDir: 1,
    waveForm: false,
    clockBoost: 1.0,
    qualiaCollected: 0,
    coyoteTimer: COYOTE_TIME,
    jumpBufferTimer: 0,
    busLayer: 'a',
    inCorridor3D: false,
    corridorLane: -1,
    corridorZOffset: 0,
    mirrorActive: false,
    mirrorY: twinMirrorY(0),
    twinY: 0,
    twinVy: 0,
    twinGrounded: true,
    twinRotation: 0,
    twinDelayBeats: 1,
    twinPendingJumps: [],
    chronoActive: false,
    chronoEnergy: 1.0,
    chronoInfinite: false,
    veilTime: 0,
    surrenderPassed: false,
    quantumPhase: 'cosmic',
    quantumGravity: false,
    phaseCooldown: 0,
    shieldCharges: zenMode ? 3 : 0,
    invulnTimer: 0,
    alive: true,
    finished: false,
    deathTimer: 0,
    speedMultiplier: 1.0
  };
}

/**
 * How a body that now overlaps a solid box [bottom, top] arrived there, judged from its previous bottom
 * (the body is 1 u tall). With gravity `dir` = 1 the feet face down: 'land' = it came from above the top (within
 * `landReach`, and `canLand`), 'bump' = it came from below the bottom (within `bumpReach`). With `dir` = -1 the roles
 * of top and bottom swap. Anything else is 'face': a side hit. Shared by the hero's spans and lenses and the
 * Echo Twin's (the comparisons keep the exact operand order of the original per-site code).
 */
export type SolidContact = 'land' | 'bump' | 'face';

export function solidContact(
  prevBottom: number,
  top: number,
  bottom: number,
  landReach: number,
  bumpReach: number,
  canLand: boolean,
  dir: 1 | -1 = 1
): SolidContact {
  const prevTop = prevBottom + 1.0;
  if (dir === 1) {
    if (canLand && prevBottom >= top - landReach) return 'land';
    if (prevTop <= bottom + bumpReach) return 'bump';
  } else {
    if (canLand && prevTop <= bottom + landReach) return 'land';
    if (prevBottom >= top - bumpReach) return 'bump';
  }
  return 'face';
}

export interface CollapseCause {
  who: 'hero' | 'twin';
  item: LevelItem | null;
}

export class PhysicsEngine {
  public hero: HeroState;
  public musicTime = 0;
  public veilMembranesLeft = 3;
  /** Diagnostics: what caused the most recent collapse (or shield absorb). */
  public lastCollapse: CollapseCause | null = null;

  constructor(zenMode = false) {
    this.hero = createInitialHero(zenMode);
  }

  public reset(zenMode: boolean, checkpoint?: CheckpointState): void {
    this.hero = createInitialHero(zenMode);
    this.musicTime = 0;
    this.veilMembranesLeft = 3;
    this.lastCollapse = null;
    if (checkpoint) {
      const h = this.hero;
      const trace = checkpoint.observerTrace;
      h.observerTrace = trace ? { heights: trace.heights.slice(), observedAt: trace.observedAt } : null;
      h.releasedPages = checkpoint.releasedPages;
      h.lightTrace = checkpoint.lightTrace.slice();
      h.flightPath = checkpoint.flightPath.slice();
      h.chapterRelays = checkpoint.chapterRelays;
      h.grounded = checkpoint.grounded;
      h.coyoteTimer = checkpoint.coyoteTimer;
      h.jumpBufferTimer = checkpoint.jumpBufferTimer;
      h.phaseCooldown = checkpoint.phaseCooldown;
      h.qualiaCollected = checkpoint.qualiaCollected;
      h.speedMultiplier = checkpoint.speedMultiplier;
      h.x = checkpoint.x;
      h.y = checkpoint.y;
      h.vy = checkpoint.vy;
      h.rotation = checkpoint.rotation;
      h.scaleX = checkpoint.scaleX;
      h.scaleY = checkpoint.scaleY;
      h.gravityDir = checkpoint.gravityDir;
      h.waveForm = checkpoint.waveForm;
      h.clockBoost = checkpoint.clockBoost;
      h.busLayer = checkpoint.busLayer;
      h.inCorridor3D = checkpoint.inCorridor3D;
      h.corridorLane = checkpoint.corridorLane;
      h.corridorZOffset = checkpoint.corridorZOffset;
      h.targetZ = checkpoint.inCorridor3D
        ? corridorLaneZ(checkpoint.corridorLane)
        : checkpoint.busLayer === 'b'
          ? BUS_B_Z
          : 0;
      h.z = checkpoint.z;
      h.mirrorActive = checkpoint.mirrorActive;
      h.twinDelayBeats = checkpoint.twinDelayBeats;
      h.twinY = checkpoint.twinY;
      h.twinVy = checkpoint.twinVy;
      h.twinGrounded = checkpoint.twinGrounded;
      h.twinRotation = checkpoint.twinRotation;
      h.twinPendingJumps = checkpoint.twinPendingJumps.slice();
      h.mirrorY = twinMirrorY(h.twinY);
      h.quantumPhase = checkpoint.quantumPhase;
      h.quantumGravity = checkpoint.quantumGravity;
      h.chronoEnergy = checkpoint.chronoEnergy;
      h.chronoActive = checkpoint.chronoActive;
      h.chronoInfinite = checkpoint.chronoInfinite;
      this.musicTime = checkpoint.musicTime;
      h.veilTime = checkpoint.veilTime;
      this.veilMembranesLeft = checkpoint.veilMembranesLeft;
      h.surrenderPassed = checkpoint.surrenderPassed;
    }
  }

  public captureCheckpoint(chapter: CompiledChapter): CheckpointState {
    const h = this.hero;
    const trace = h.observerTrace;
    return {
      releasedPages: h.releasedPages,
      lightTrace: h.lightTrace.slice(),
      flightPath: h.flightPath.slice(),
      chapterRelays: h.chapterRelays,
      grounded: h.grounded,
      coyoteTimer: h.coyoteTimer,
      jumpBufferTimer: h.jumpBufferTimer,
      phaseCooldown: h.phaseCooldown,
      qualiaCollected: h.qualiaCollected,
      speedMultiplier: h.speedMultiplier,
      triggeredIds: chapter.items.filter(item => item.triggered).map(item => item.id),
      collectedIds: chapter.items.filter(item => item.collected).map(item => item.id),
      observerTrace: trace ? { heights: trace.heights.slice(), observedAt: trace.observedAt } : null,
      x: h.x,
      y: h.y,
      vy: h.vy,
      z: h.z,
      rotation: h.rotation,
      scaleX: h.scaleX,
      scaleY: h.scaleY,
      gravityDir: h.gravityDir,
      waveForm: h.waveForm,
      clockBoost: h.clockBoost,
      busLayer: h.busLayer,
      inCorridor3D: h.inCorridor3D,
      corridorLane: h.corridorLane,
      corridorZOffset: h.corridorZOffset,
      mirrorActive: h.mirrorActive,
      twinDelayBeats: h.twinDelayBeats,
      twinY: h.twinY,
      twinVy: h.twinVy,
      twinGrounded: h.twinGrounded,
      twinRotation: h.twinRotation,
      twinPendingJumps: h.twinPendingJumps.slice(),
      quantumPhase: h.quantumPhase,
      quantumGravity: h.quantumGravity,
      musicTime: this.musicTime,
      veilTime: h.veilTime,
      veilMembranesLeft: this.veilMembranesLeft,
      surrenderPassed: h.surrenderPassed,
      chronoActive: h.chronoActive,
      chronoInfinite: h.chronoInfinite,
      chronoEnergy: h.chronoEnergy
    };
  }

  public step(
    dt: number,
    chapter: CompiledChapter,
    input: FrameInput,
    events: SimEvent[]
  ): void {
    const h = this.hero;
    const meta = chapter.meta;

    if (!h.alive) {
      h.deathTimer += dt;
      return;
    }
    if (h.finished) return;

    this.updateSecondaryAbility(dt, chapter, input, events);

    // Hero and song stay strictly beat-locked.
    // In Ch V (Photon Frame, Δτ = 0), holding SHIFT freezes `veilTime` while the hero glides at full speed;
    // releasing SHIFT springs `veilTime` elastically forward back onto `musicTime`.
    const prevTime = this.musicTime;
    // Before the Veil clock advances: orbital bridges forgive a landing judged against last step's position.
    const prevVeilTime = h.veilTime;
    this.musicTime += dt;
    if (chapter.features.chrono) {
      if (!h.chronoActive) {
        const lag = this.musicTime - h.veilTime;
        if (lag > 0) {
          h.veilTime += Math.min(lag, dt * Math.max(VEIL_CATCHUP_MIN_SPEED, lag * VEIL_CATCHUP_GAIN));
        } else {
          h.veilTime = this.musicTime;
        }
      }
    } else {
      h.veilTime = this.musicTime;
    }

    const busMult = h.busLayer === 'b' ? 0.92 : 1.0;
    const zMult = h.inCorridor3D ? 1.12 : 1.0;
    const targetSpeed = busMult * zMult * h.clockBoost;
    h.speedMultiplier += (targetSpeed - h.speedMultiplier) * Math.min(1, dt * 10);

    const targetCorridorZ = h.inCorridor3D ? corridorLaneZ(h.corridorLane) : 0;
    h.targetZ = h.inCorridor3D
      ? targetCorridorZ
      : h.busLayer === 'b'
        ? BUS_B_Z
        : 0;
    h.z += (h.targetZ - h.z) * Math.min(1, dt * 16);
    h.corridorZOffset += (targetCorridorZ - h.corridorZOffset) * Math.min(1, dt * 18);

    if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);
    if (h.phaseCooldown > 0) h.phaseCooldown = Math.max(0, h.phaseCooldown - dt);

    if (input.primaryPressed) h.jumpBufferTimer = JUMP_BUFFER_TIME;
    else if (h.jumpBufferTimer > 0) h.jumpBufferTimer = Math.max(0, h.jumpBufferTimer - dt);

    if (h.grounded) h.coyoteTimer = COYOTE_TIME;
    else if (h.coyoteTimer > 0) h.coyoteTimer = Math.max(0, h.coyoteTimer - dt);

    const beat = this.musicTime * chapter.meta.bpm / 60;
    const freefall = h.quantumGravity && inFreefall(beat);
    const prevX = h.x;
    const prevY = h.y;
    const prevTwinY = h.twinY;
    h.x += chapter.meta.baseSpeed * h.speedMultiplier * dt;

    // Locomotion: Smooth WAVE FORM (Uncollapsed Light Ribbon) vs PARTICLE FORM (Discrete Hop)
    if (h.waveForm) {
      const accel = input.primaryHeld
        ? WAVE_CREST_ACCEL * h.gravityDir
        : -WAVE_TROUGH_ACCEL * h.gravityDir;
      h.vy = (h.vy + accel * dt) * WAVE_DAMPING;
      h.vy = Math.max(-WAVE_MAX_VY, Math.min(WAVE_MAX_VY, h.vy));
      h.y += h.vy * dt;

      const targetSlope = Math.atan2(h.vy, 14.5);
      h.rotation += (targetSlope - h.rotation) * Math.min(1, dt * 14);
    } else if (freefall) {
      // Away from the rails, steer by reversing the fall. The well bends this arc.
      let acceleration = -h.gravityDir * 3.2 + (3.8 - h.y) * 1.2;
      for (const item of chapter.items) {
        if (item.kind === 'gravity_well') {
          acceleration += wellAcceleration(item, h.x + 0.5, h.y + 0.5, h.quantumPhase === 'retro');
        }
      }
      h.vy += acceleration * dt;
      h.y += h.vy * dt;
      h.rotation -= 2.8 * h.gravityDir * dt;
      h.coyoteTimer = h.jumpBufferTimer = 0;
    } else {
      let consumedOnRelay = false;
      if (input.primaryPressed || (h.jumpBufferTimer > 0 && !h.grounded)) {
        consumedOnRelay = this.tryTriggerRelay(chapter, events);
      }

      if (!consumedOnRelay && (h.jumpBufferTimer > 0 || (input.primaryHeld && h.grounded))) {
        if (h.grounded || h.coyoteTimer > 0) {
          h.vy = JUMP_VY * h.gravityDir;
          h.grounded = false;
          h.coyoteTimer = 0;
          h.jumpBufferTimer = 0;
          if (meta.heroStyle === 'squash') {
            h.scaleX = 0.8;
            h.scaleY = 1.22;
          }
          events.push({ type: 'jump', x: h.x, y: h.y, z: h.z });
          // Echo Twin: ground jumps (incl. coyote) queue a twin jump in Echo (>0) / Sync (=0) modes
          if (h.mirrorActive && h.twinDelayBeats >= 0) {
            h.twinPendingJumps.push(this.musicTime + h.twinDelayBeats * (60 / chapter.meta.bpm));
          }
        }
      }

      h.vy -= GRAVITY * h.gravityDir * dt;
      h.vy = Math.max(-38, Math.min(38, h.vy));
      h.y += h.vy * dt;

      if (meta.heroStyle === 'crt') {
        // 1974 1-Bit CRT: zero rotation, stark quantized square
        h.rotation = 0;
      } else if (!h.grounded) {
        h.rotation -= 6.6 * h.gravityDir * dt;
      } else {
        const snap = Math.round(h.rotation / (Math.PI / 2)) * (Math.PI / 2);
        h.rotation += (snap - h.rotation) * Math.min(1, dt * 22);
      }
    }

    h.scaleX += (1.0 - h.scaleX) * Math.min(1, dt * 14);
    h.scaleY += (1.0 - h.scaleY) * Math.min(1, dt * 14);

    const wasGrounded = h.grounded;
    h.grounded = false;

    if (freefall) {
      if (h.y < -VOID_LIMIT || h.y > CEILING_Y + VOID_LIMIT) {
        this.handleCollapse(events, 'hero', null, 'void');
        if (!h.alive) return;
        h.y = Math.max(0, Math.min(CEILING_Y, h.y));
        h.vy = 0;
      }
    } else {
      this.resolveBounds(meta, events, wasGrounded, h.quantumGravity ? trackInset(beat) : 0);
    }
    this.resolveItems(chapter, prevX, prevY, prevVeilTime, events, wasGrounded);
    if (h.alive) this.updateTwin(dt, chapter, prevX, events);
    // The CRT still draws the recent flight even without any recorded platforms.
    if (h.alive && (meta.heroStyle === 'crt' || chapter.features.persistence)) {
      recordLight(h.lightTrace, beat, prevTime * chapter.meta.bpm / 60, prevY, h.y);
    }
    if (chapter.score && h.alive) {
      this.playScore(chapter.score, beat, prevTime * chapter.meta.bpm / 60, input, events);
    }
    if (h.alive && beat * 4 + 1e-8 >= h.flightPath.length) {
      h.flightPath.push(h.y);
    }
    if (chapter.observerTrace && h.alive && h.mirrorActive && h.waveForm) {
      const trace = h.observerTrace ??= { heights: [], observedAt: null };
      const beatsPerSecond = chapter.meta.bpm / 60;
      recordObserverTrace(
        trace,
        this.musicTime * beatsPerSecond,
        (this.musicTime - dt) * beatsPerSecond,
        prevTwinY,
        h.twinY
      );
    }

    h.mirrorY = twinMirrorY(h.twinY);

    if (h.x >= chapter.lengthX) {
      h.finished = true;
      events.push({ type: 'chapter_complete', x: h.x, y: h.y, z: h.z });
    }
  }

  /** The chapter's secondary-input ability (ChapterMeta.secondaryAbility / ChapterFeatures.chrono). */
  private updateSecondaryAbility(
    dt: number,
    chapter: CompiledChapter,
    input: FrameInput,
    events: SimEvent[]
  ): void {
    const h = this.hero;

    // Chapter III: 2-lane 3D Z-Corridor (tap Shift / Right-Click to switch Left <-> Right lane)
    if (h.inCorridor3D && input.secondaryPressed) {
      h.corridorLane = h.corridorLane === -1 ? 1 : -1;
      events.push({
        type: 'lane_switch',
        x: h.x,
        y: h.y,
        z: h.z,
        detail: h.corridorLane === -1 ? 'left' : 'right'
      });
    }

    // Chapter V: Photon Frame (hold Shift / Right-Click to freeze the Veil's clock; infinite inside Surrender zone)
    if (chapter.features.chrono) {
      const wasActive = h.chronoActive;
      let inSurrender = false;
      for (const item of chapter.items) {
        if (item.kind === 'surrender_wall' && inSurrenderApproach(item, h.x)) {
          inSurrender = true;
          break;
        }
      }
      const canHold = inSurrender || h.chronoEnergy > CHRONO_MIN_ACTIVATION || (wasActive && h.chronoEnergy > 0.005);
      if (input.secondaryHeld && canHold) {
        h.chronoActive = true;
        if (inSurrender) {
          h.chronoInfinite = true;
          h.chronoEnergy = Math.min(1.0, h.chronoEnergy + dt * 2.2);
        } else {
          h.chronoInfinite = false;
          h.chronoEnergy = Math.max(0, h.chronoEnergy - dt * CHRONO_DRAIN_RATE);
        }
      } else {
        h.chronoActive = false;
        h.chronoInfinite = false;
        h.chronoEnergy = Math.min(1.0, h.chronoEnergy + dt * CHRONO_RECHARGE_RATE);
      }
      if (!wasActive && h.chronoActive) {
        events.push({ type: 'chrono_enter', x: h.x, y: h.y, z: h.z });
      } else if (wasActive && !h.chronoActive) {
        const lag = Math.max(0, this.musicTime - h.veilTime);
        events.push({ type: 'chrono_release', x: h.x, y: h.y, z: h.z, detail: lag.toFixed(2) });
      }
    } else {
      h.chronoActive = false;
      h.chronoInfinite = false;
      h.chronoEnergy = 1.0;
    }

    // Chapter VI: Quantum Phase Superposition (tap Shift / Right-Click).
    // Inside Phase 6.3's Quantum Gravity zone, SHIFT flips BOTH reality AND gravity (1974 = ↓ Floor, ∞ = ↑ Ceiling)!
    if (chapter.meta.secondaryAbility === 'phaseShift' && input.secondaryPressed && h.phaseCooldown <= 0) {
      h.quantumPhase = h.quantumPhase === 'cosmic' ? 'retro' : 'cosmic';
      h.phaseCooldown = 0.13;
      if (h.quantumGravity && !h.waveForm) {
        const nextDir: 1 | -1 = h.quantumPhase === 'retro' ? 1 : -1;
        if (h.gravityDir !== nextDir) {
          h.gravityDir = nextDir;
          h.grounded = false;
          // Crisp immediate launch toward the newly polarized surface (1974 Floor ↓ or ∞ Cosmic Ceiling ↑)
          const beat = (this.musicTime + dt) * chapter.meta.bpm / 60;
          // A longer crossing gets a stronger launch so timing errors don't accumulate.
          const launch = 6.6 + Math.max(-2.2, Math.min(1.6, (h.y - 3.8) * nextDir - 3.6));
          h.vy = -nextDir * (inFreefall(beat) ? launch : 9);
        }
      }
      events.push({
        type: 'phase_shift',
        x: h.x,
        y: h.y,
        z: h.z,
        detail: h.quantumPhase
      });
    }
  }

  private resolveBounds(meta: ChapterMeta, events: SimEvent[], wasGrounded: boolean, inset: number): void {
    const h = this.hero;

    if (h.waveForm) {
      if (h.y <= FLOOR_Y) {
        h.y = FLOOR_Y;
        h.vy = Math.max(0, h.vy);
        h.grounded = true;
      } else if (h.y >= CEILING_Y) {
        h.y = CEILING_Y;
        h.vy = Math.min(0, h.vy);
      }
      return;
    }

    if (h.gravityDir === 1) {
      if (h.y <= FLOOR_Y + inset || (wasGrounded && inset > 0)) {
        h.y = FLOOR_Y + inset;
        h.vy = 0;
        h.grounded = true;
        if (!wasGrounded) this.onLand(meta, events);
      }
      if (h.y > CEILING_Y + 2.5) {
        h.y = CEILING_Y + 2.5;
        h.vy = 0;
      }
    } else {
      if (h.y >= CEILING_Y - inset || (wasGrounded && inset > 0)) {
        h.y = CEILING_Y - inset;
        h.vy = 0;
        h.grounded = true;
        if (!wasGrounded) this.onLand(meta, events);
      }
      if (h.y < FLOOR_Y) {
        h.y = FLOOR_Y;
        h.vy = 0;
      }
    }
  }

  private onLand(meta: ChapterMeta, events: SimEvent[]): void {
    const h = this.hero;
    if (meta.heroStyle === 'squash') {
      h.scaleX = 1.22;
      h.scaleY = 0.8;
    }
    events.push({ type: 'land', x: h.x, y: h.y, z: h.z });
  }

  private isItemActive(item: LevelItem): boolean {
    return isItemActive(item, this.hero);
  }

  private tryTriggerRelay(chapter: CompiledChapter, events: SimEvent[]): boolean {
    const h = this.hero;
    const hx = h.x + 0.5;
    const hy = h.y + 0.5;

    for (const item of chapter.items) {
      if (item.kind !== 'relay' || item.triggered) continue;
      if (!this.isItemActive(item)) continue;
      const iy = getItemY(item, this.musicTime);
      const dx = hx - (item.x + item.w * 0.5);
      const dy = hy - (iy + item.h * 0.5);
      if (dx * dx + dy * dy <= RELAY_REACH * RELAY_REACH) {
        item.triggered = true;
        h.jumpBufferTimer = 0;
        if (item.relayKind === 'polarity') {
          h.gravityDir = h.gravityDir === 1 ? -1 : 1;
          h.vy = 11.5 * h.gravityDir;
        } else if (item.relayKind === 'dash') {
          h.vy = 20.4 * h.gravityDir;
        } else {
          h.vy = RELAY_VY * h.gravityDir;
        }
        h.scaleX = 0.72;
        h.scaleY = 1.3;
        if (chapter.countOverclockRelays && h.clockBoost > 1) h.chapterRelays++;
        events.push({ type: 'relay', x: item.x, y: iy, z: h.z, detail: item.relayKind });
        return true;
      }
    }
    return false;
  }

  /**
   * Echo Twin: lives on its own flat plane under the glass at the hero's x.
   * Twin space: y = height above the twin floor (>= 0); world bottom = -twinY - 1.
   */
  private updateTwin(
    dt: number,
    chapter: CompiledChapter,
    prevX: number,
    events: SimEvent[]
  ): void {
    const h = this.hero;

    if (!h.mirrorActive) {
      h.twinY = 0;
      h.twinVy = 0;
      h.twinGrounded = true;
      h.twinPendingJumps.length = 0;
      h.twinRotation = 0;
      return;
    }

    // Lead mode cues (crossed by the hero's x); cues crossed in other modes are consumed silently.
    for (const item of chapter.items) {
      if (item.kind !== 'twin_cue' || item.triggered) continue;
      if (prevX < item.x && h.x >= item.x) {
        item.triggered = true;
        if (h.twinDelayBeats < 0 && !h.waveForm) h.twinPendingJumps.push(this.musicTime);
      }
    }

    const prevTwinY = h.twinY;

    if (h.waveForm) {
      // Wave Form: the twin mirrors the hero exactly — one wave, two sides of the glass.
      h.twinY = Math.max(0, h.y);
      h.twinVy = h.vy;
      h.twinGrounded = h.grounded;
      h.twinRotation = h.rotation;
      h.twinPendingJumps.length = 0;
      if (!this.resolveTwinWave(chapter, prevTwinY, events)) return;
      this.collectTwinQualia(chapter, prevX, prevTwinY, events);
      return;
    }

    // Resolve due jumps (keep a missed one pending up to JUMP_BUFFER_TIME, then drop it).
    let jumped = false;
    const pend = h.twinPendingJumps;
    for (let i = 0; i < pend.length; ) {
      const due = pend[i];
      if (this.musicTime + 1e-6 < due) {
        i++;
        continue;
      }
      if (!jumped && h.twinGrounded) {
        h.twinVy = JUMP_VY;
        h.twinGrounded = false;
        jumped = true;
        pend.splice(i, 1);
        events.push({ type: 'twin_jump', x: h.x, y: twinMirrorY(h.twinY), z: h.z });
        continue;
      }
      if (this.musicTime - due > JUMP_BUFFER_TIME) {
        pend.splice(i, 1);
        continue;
      }
      i++;
    }

    h.twinVy -= GRAVITY * dt;
    h.twinVy = Math.max(-38, Math.min(38, h.twinVy));
    h.twinY += h.twinVy * dt;
    if (h.twinY <= 0) {
      h.twinY = 0;
      h.twinVy = 0;
      h.twinGrounded = true;
    } else {
      h.twinGrounded = false;
    }
    if (!this.resolveTwinSpans(chapter, prevTwinY, events)) return;

    if (!h.twinGrounded) {
      h.twinRotation -= 6.6 * dt;
    } else {
      const snap = Math.round(h.twinRotation / (Math.PI / 2)) * (Math.PI / 2);
      h.twinRotation += (snap - h.twinRotation) * Math.min(1, dt * 22);
    }

    // Twin hazards: mirror 'bottom' hazards are authored in twin space (y = 0 on the twin floor).
    const twinHurt = heroHurtbox(h.x, h.twinY);
    for (const item of chapter.items) {
      if (item.kind !== 'hazard' || item.mirror !== 'bottom') continue;
      if (outsideBroadphase(item, h.x)) continue;
      if (!this.isItemActive(item)) continue;
      const iy = getItemY(item, this.musicTime);
      if (aabbOverlap(twinHurt, hazardHitbox(item, iy, h.x, this.musicTime))) {
        this.handleCollapse(events, 'twin', item);
        return;
      }
    }

    this.collectTwinQualia(chapter, prevX, prevTwinY, events);
  }

  /**
   * Particle Form twin-space glass spans (Ch IV): `mirror: 'bottom'` substrates raise the twin's own
   * floor. Same rule as the hero's spans in resolveItems: land on the top when falling onto it (or
   * within 0.52 u of it), bump the underside from below, collapse on the face. Walking off the edge
   * drops the twin. Only runs while `mirrorActive && !waveForm` (no other chapter authors twin-space
   * substrates). Returns false if the twin collapsed.
   */
  private resolveTwinSpans(chapter: CompiledChapter, prevTwinY: number, events: SimEvent[]): boolean {
    const h = this.hero;
    const pLeft = h.x + HERO_BODY_LEFT;
    const pRight = h.x + HERO_BODY_RIGHT;
    for (const item of chapter.items) {
      if (item.kind !== 'substrate' || item.mirror !== 'bottom') continue;
      if (outsideBroadphase(item, h.x)) continue;
      if (!this.isItemActive(item)) continue;
      const b = solidBox(item, getItemY(item, this.musicTime));
      const bBottom = b.minY;
      const bTop = b.maxY;
      if (!(pRight > b.minX && pLeft < b.maxX && h.twinY + 1.0 > bBottom && h.twinY < bTop)) continue;
      const contact = solidContact(prevTwinY, bTop, bBottom, 0.52, 0.36, h.twinVy <= 3.5);
      if (contact === 'land') {
        h.twinY = bTop;
        h.twinVy = 0;
        h.twinGrounded = true;
      } else if (contact === 'bump') {
        h.twinY = Math.max(0, bBottom - 1.0);
        h.twinVy = Math.min(0, h.twinVy);
      } else {
        this.handleCollapse(events, 'twin', item);
        return false;
      }
    }
    return true;
  }

  /**
   * Mirrored Wave Form (Ch IV finale): the twin's strand collides with twin-space items
   * (`mirror: 'bottom'`, authored in twin space). Its height IS the hero's height, so a twin-space
   * lens (substrate) binds the shared wave exactly like a hero-side lens: slide along its lip when
   * met from above/below (adjusting the hero too), collapse on its face; twin-space prisms collapse.
   * Only runs while `waveForm && mirrorActive`. Returns false if the twin collapsed.
   */
  private resolveTwinWave(chapter: CompiledChapter, prevTwinY: number, events: SimEvent[]): boolean {
    const h = this.hero;
    const pLeft = h.x + HERO_BODY_LEFT;
    const pRight = h.x + HERO_BODY_RIGHT;
    for (const item of chapter.items) {
      if (item.mirror !== 'bottom') continue;
      if (item.kind !== 'substrate' && item.kind !== 'hazard') continue;
      if (outsideBroadphase(item, h.x)) continue;
      if (!this.isItemActive(item)) continue;
      const iy = getItemY(item, this.musicTime);
      const tBottom = h.twinY;
      const tTop = h.twinY + 1.0;

      if (item.kind === 'substrate') {
        const b = solidBox(item, iy);
        const bBottom = b.minY;
        const bTop = b.maxY;
        if (!(pRight > b.minX && pLeft < b.maxX && tTop > bBottom && tBottom < bTop)) continue;
        const contact = solidContact(prevTwinY, bTop, bBottom, 0.44, 0.44, true);
        if (contact === 'land') {
          h.y = bTop;
          h.vy = Math.max(0, h.vy);
        } else if (contact === 'bump') {
          h.y = Math.max(FLOOR_Y, bBottom - 1.0);
          h.vy = Math.min(0, h.vy);
        } else {
          this.handleCollapse(events, 'twin', item);
          return false;
        }
        h.twinY = Math.max(0, h.y);
        h.twinVy = h.vy;
        continue;
      }

      if (aabbOverlap(heroHurtbox(h.x, tBottom), hazardHitbox(item, iy, h.x, this.musicTime))) {
        this.handleCollapse(events, 'twin', item);
        return false;
      }
    }
    return true;
  }

  private collectTwinQualia(
    chapter: CompiledChapter,
    prevX: number,
    prevTwinY: number,
    events: SimEvent[]
  ): void {
    const h = this.hero;
    for (const item of chapter.items) {
      if (item.kind !== 'qualia' || item.mirror !== 'bottom') continue;
      if (outsideBroadphase(item, h.x)) continue;
      if (!this.isItemActive(item)) continue;
      const iy = getItemY(item, this.musicTime);
      if (qualiaSweepHit(item, iy, prevX, h.x, prevTwinY, h.twinY)) {
        item.collected = true;
        h.qualiaCollected += 1;
        // World-space position of the twin-space pickup (twin space y = s -> world y = -s)
        events.push({ type: 'qualia', x: item.x + item.w * 0.5, y: -(iy + item.h * 0.5), z: h.z, detail: 'twin' });
      }
    }
  }

  private resolveItems(
    chapter: CompiledChapter,
    prevX: number,
    prevY: number,
    prevVeilTime: number,
    events: SimEvent[],
    wasGrounded: boolean
  ): void {
    const h = this.hero;

    const body = heroBodyBox(h.x, h.y);
    const pLeft = body.minX;
    const pRight = body.maxX;
    const pBottom = body.minY;
    const pTop = body.maxY;

    // Forgiving inner hurtbox
    const hurt = heroHurtbox(h.x, h.y);
    const hLeft = hurt.minX;
    const hRight = hurt.maxX;
    const hBottom = hurt.minY;

    for (const item of chapter.items) {
      if (outsideBroadphase(item, h.x)) continue;
      if (!this.isItemActive(item)) continue;

      const iy = getItemY(item, this.musicTime, h.observerTrace);

      switch (item.kind) {
        case 'qualia': {
          if (item.mirror === 'bottom') continue; // collected by the Echo Twin
          if (item.corridorLane !== undefined && (!h.inCorridor3D || h.corridorLane !== item.corridorLane)) {
            continue;
          }
          if (qualiaSweepHit(item, iy, prevX, h.x, prevY, h.y)) {
            item.collected = true;
            h.qualiaCollected += 1;
            events.push({ type: 'qualia', x: item.x + item.w * 0.5, y: iy + item.h * 0.5, z: h.z });
          }
          continue;
        }

        case 'light_bridge': {
          const u = (h.x + 0.5 - item.x) / item.w;
          if (u < 0 || u > 1 || h.vy > 0 || !lightIsSolid(item, h)) break;
          const top = lightSurface(item, h.lightTrace, u);
          // One-way ribbon. Keep contact down the back of a crest, but let
          // a jump leave immediately and allow passage beneath a raised span.
          const enterFrozenWave = asLightBridge(item).recording.freeze && wasGrounded && u <= 0.15;
          if (enterFrozenWave || (wasGrounded && Math.abs(prevY - top) < 0.35) ||
              (prevY >= top - 0.2 && h.y <= top)) {
            h.y = top;
            h.vy = 0;
            if (!wasGrounded && !h.grounded) this.onLand(chapter.meta, events);
            h.grounded = true;
            if (!item.triggered) {
              item.triggered = true;
              events.push({ type: 'trace_contact', x: h.x, y: top, z: h.z });
            }
          }
          break;
        }
        case 'phase_blade':
          if (aabbOverlap(hurt, bladeBox(item, h.x))) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          break;
        case 'phase_tunnel': {
          const cx = h.x + 0.5;
          if (cx < item.x || cx > item.x + item.w) break;
          const beat = cx / (chapter.meta.baseSpeed * 60 / chapter.meta.bpm);
          const opening = tunnelSection(beat, item.realityMask === 'retro');
          if (hurt.minY < opening.low || hurt.maxY > opening.high) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          break;
        }
        case 'gravity_eye':
          if (hRight > item.x && hLeft < item.x + item.w &&
              (hurt.minY < item.y - item.h / 2 || hurt.maxY > item.y + item.h / 2)) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          break;
        case 'gravity_well':
          if (Math.hypot(h.x + 0.5 - item.x - item.w / 2, h.y + 0.5 - item.y) < item.w / 2 + 0.3) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          break;
        case 'substrate': {
          // mirror 'bottom' lenses live in twin space and only bind the mirrored wave (see resolveTwinWave)
          if (item.mirror === 'bottom') continue;
          const b = solidBox(item, iy);
          const bLeft = b.minX;
          const bRight = b.maxX;
          const bBottom = b.minY;
          const bTop = b.maxY;

          if (pRight > bLeft && pLeft < bRight && pTop > bBottom && pBottom < bTop) {
            if (h.waveForm) {
              // Lens: the wave slides along its top / underside, never lands.
              const contact = solidContact(prevY, bTop, bBottom, 0.44, 0.44, true);
              if (contact === 'land') {
                h.y = bTop;
                h.vy = Math.max(0, h.vy);
              } else if (contact === 'bump') {
                h.y = bBottom - 1.0;
                h.vy = Math.min(0, h.vy);
              } else if (this.handleCollapse(events, 'hero', item)) {
                return;
              }
              continue;
            }

            const g = h.gravityDir;
            const contact = solidContact(prevY, bTop, bBottom, 0.52, 0.36, g === 1 ? h.vy <= 3.5 : h.vy >= -3.5, g);
            if (contact === 'face') {
              if (this.handleCollapse(events, 'hero', item)) return;
              break;
            }
            // Landing puts the feet on the surface they came from; a bump stops the head on the other one.
            const onTop = (contact === 'land') === (g === 1);
            h.y = onTop ? bTop : bBottom - 1.0;
            if (contact === 'land') {
              h.vy = 0;
              h.grounded = true;
              if (!wasGrounded) this.onLand(chapter.meta, events);
            } else {
              h.vy = onTop ? Math.max(0, h.vy) : Math.min(0, h.vy);
            }
          }
          break;
        }

        case 'hazard': {
          // mirror 'bottom' hazards live in twin space and only hit the Echo Twin (see updateTwin)
          if (item.mirror === 'bottom') continue;
          if (aabbOverlap(hurt, hazardHitbox(item, iy, h.x, this.musicTime))) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          break;
        }

        case 'capacitor': {
          if (item.triggered) break;
          if (aabbOverlap(body, capacitorTriggerBox(item, iy))) {
            item.triggered = true;
            h.grounded = false;
            if (item.capacitorKind === 'polarity') {
              h.gravityDir = h.gravityDir === 1 ? -1 : 1;
              h.vy = 13.5 * h.gravityDir;
            } else if (item.capacitorKind === 'high') {
              h.vy = HIGH_CAPACITOR_VY * h.gravityDir;
            } else {
              h.vy = JUMP_VY * 1.15 * h.gravityDir;
            }
            events.push({ type: 'capacitor', x: item.x, y: iy, z: h.z, detail: item.capacitorKind });
          }
          break;
        }

        case 'gate': {
          if (item.triggered) break;
          if (pRight > item.x && pLeft < item.x + item.w) {
            if (item.requireAperture) {
              const ap = gateApertureBox(item);
              const inAperture = pTop > ap.minY && pBottom < ap.maxY;
              if (inAperture) {
                item.triggered = true;
                this.applyGate(item, events);
              } else if (hRight > item.x + 0.12 && hLeft < item.x + item.w - 0.12) {
                const hitBase = item.dir === 'down' ? pBottom >= ap.maxY : pTop <= ap.minY;
                const hitTopHousing = item.gateKind === 'observer_gate' && pBottom >= ap.maxY;
                if (hitBase || hitTopHousing) {
                  if (this.handleCollapse(events, 'hero', item)) return;
                  break;
                }
              }
            } else {
              item.triggered = true;
              this.applyGate(item, events);
            }
          }
          break;
        }

        case 'corridor_obstacle': {
          if (!h.inCorridor3D) break;
          if (hRight > item.x && hLeft < item.x + item.w && item.lanes?.includes(h.corridorLane)) {
            if (hBottom < corridorObstacleTop(item, iy)) {
              if (this.handleCollapse(events, 'hero', item)) return;
              break;
            }
          }
          break;
        }

        case 'iris_gate': {
          // Floor-to-ceiling membrane; the hero's box must fit the breathing pupil while overlapping it.
          // In Ch V (The Veil), the Cosmic Eye breathes on veilTime so holding SHIFT holds the Eye open!
          const irisTime = chapter.features.veil ? h.veilTime : this.musicTime;
          const pupil = irisPupilBox(item, iy, irisTime, chapter.meta.bpm);
          if (hRight > item.x && hLeft < item.x + item.w) {
            if (pBottom < pupil.minY || pTop > pupil.maxY) {
              if (this.handleCollapse(events, 'hero', item)) return;
              break;
            }
          }
          // The Eye as portal (irisGate `passGate`, e.g. Ch V's Cosmic Eye -> invert_y): the first frame the body
          // enters the membrane inside the pupil, apply the gate once (same effect + 'gate' event as a portal).
          if (
            item.gateKind &&
            !item.triggered &&
            pRight > item.x &&
            pLeft < item.x + item.w &&
            pBottom >= pupil.minY &&
            pTop <= pupil.maxY
          ) {
            item.triggered = true;
            this.applyGate(item, events);
          }
          // The hero's whole box has just cleared the membrane: the light is through the pupil (once per crossing).
          const exitX = item.x + item.w;
          if (pLeft >= exitX && prevX + HERO_BODY_LEFT < exitX) {
            events.push({ type: 'iris_pass', x: exitX, y: iy, z: h.z });
          }
          break;
        }

        case 'veil_beam':
        case 'veil_pillar': {
          if (aabbOverlap(hurt, veilHitbox(item, iy))) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          break;
        }

        case 'veil_shutter': {
          if (hRight > item.x && hLeft < item.x + item.w) {
            const aperture = veilShutterApertureBox(item, h.veilTime, chapter.meta.bpm);
            const openSpan = aperture.maxY - aperture.minY;
            if (h.waveForm && openSpan >= 1.8) {
              // Wave Form lip-slide (matches waveChannel feel): grazing the top/bottom lip of an OPEN shutter
              // slides smoothly instead of instant-collapsing; closed shutters (openSpan < 1.8) remain strictly lethal.
              const prevBottom = prevY;
              const prevTop = prevY + 1.0;
              if (pBottom < aperture.minY) {
                if (prevBottom >= aperture.minY - 0.38) {
                  h.y = aperture.minY;
                  h.vy = Math.max(0, h.vy);
                } else {
                  if (this.handleCollapse(events, 'hero', item)) return;
                  break;
                }
              } else if (pTop > aperture.maxY) {
                if (prevTop <= aperture.maxY + 0.38) {
                  h.y = aperture.maxY - 1.0;
                  h.vy = Math.min(0, h.vy);
                } else {
                  if (this.handleCollapse(events, 'hero', item)) return;
                  break;
                }
              }
            } else if (pBottom < aperture.minY || pTop > aperture.maxY) {
              if (this.handleCollapse(events, 'hero', item)) return;
              break;
            }
          }
          break;
        }

        case 'clock_beam': {
          if (clockBeamHitsBox(item, h.veilTime, chapter.meta.bpm, hurt)) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          break;
        }

        case 'event_horizon': {
          // Gargantua's gravity sucks normal matter into the Event Horizon; hold SHIFT (Δτ = 0) to escape as Light!
          if (!h.chronoActive && hRight > item.x + 0.15 && hLeft < item.x + item.w - 0.15) {
            if (this.handleCollapse(events, 'hero', item, 'singularity')) return;
            break;
          }
          const midX = item.x + item.w * 0.5;
          if (!item.triggered && pLeft >= midX && prevX + HERO_BODY_LEFT < midX) {
            item.triggered = true;
            events.push({ type: 'singularity_pass', x: midX, y: item.y, z: h.z });
          }
          break;
        }

        case 'orbital_bridge': {
          const box = orbitalBridgeBox(item, h.veilTime, chapter.meta.bpm);
          if (pRight > box.minX && pLeft < box.maxX && pTop > box.minY && pBottom < box.maxY) {
            const prevBox = orbitalBridgeBox(item, prevVeilTime, chapter.meta.bpm);
            const prevBottom = prevY;
            const prevTop = prevY + 1.0;

            if (h.waveForm) {
              if (prevBottom >= box.maxY - 0.44 || prevBottom >= prevBox.maxY - 0.44) {
                h.y = box.maxY;
                h.vy = Math.max(0, h.vy);
              } else if (prevTop <= box.minY + 0.44 || prevTop <= prevBox.minY + 0.44) {
                h.y = box.minY - 1.0;
                h.vy = Math.min(0, h.vy);
              } else {
                if (this.handleCollapse(events, 'hero', item)) return;
                break;
              }
              continue;
            }

            if (h.gravityDir === 1 && (prevBottom >= box.maxY - 0.62 || prevBottom >= prevBox.maxY - 0.52)) {
              if (h.vy <= 4.5) {
                h.y = box.maxY;
                h.vy = 0;
                h.grounded = true;
                if (!wasGrounded) this.onLand(chapter.meta, events);
              } else {
                // Hero is actively jumping upward off this bridge as it catches up on SHIFT release: let feet clear cleanly.
                h.y = Math.max(h.y, box.maxY);
              }
            } else if (h.gravityDir === -1 && (prevTop <= box.minY + 0.62 || prevTop <= prevBox.minY + 0.52)) {
              if (h.vy >= -4.5) {
                h.y = box.minY - 1.0;
                h.vy = 0;
                h.grounded = true;
                if (!wasGrounded) this.onLand(chapter.meta, events);
              } else {
                h.y = Math.min(h.y, box.minY - 1.0);
              }
            } else if (h.gravityDir === 1 && prevTop <= box.minY + 0.4) {
              h.y = box.minY - 1.0;
              h.vy = Math.min(0, h.vy);
            } else if (h.gravityDir === -1 && prevBottom >= box.maxY - 0.4) {
              h.y = box.maxY;
              h.vy = Math.max(0, h.vy);
            } else {
              if (this.handleCollapse(events, 'hero', item)) return;
              break;
            }
          }
          break;
        }

        case 'surrender_wall': {
          if (!h.chronoActive && hRight > item.x + 0.15 && hLeft < item.x + item.w - 0.15) {
            if (this.handleCollapse(events, 'hero', item)) return;
            break;
          }
          const exitX = item.x + item.w;
          if (!item.triggered && pLeft >= exitX && prevX + HERO_BODY_LEFT < exitX) {
            item.triggered = true;
            h.surrenderPassed = true;
            this.veilMembranesLeft = 0;
            events.push({ type: 'surrender_pass', x: exitX, y: h.y + 0.5, z: h.z });
            events.push({ type: 'membrane_shatter', x: exitX, y: h.y + 0.5, z: h.z, detail: '3' });
          }
          break;
        }

        // Relays fire on press (tryTriggerRelay); twin cues are crossed in updateTwin.
        case 'relay':
        case 'twin_cue':
          break;

        default:
          assertNever(item.kind, 'PhysicsEngine.resolveItems');
      }
    }
  }

  private applyGate(item: LevelItem, events: SimEvent[]): void {
    const h = this.hero;
    switch (item.gateKind) {
      case 'double_slit':
        h.waveForm = true;
        h.gravityDir = 1;
        h.vy = Math.max(2.0, h.vy * 0.35);
        break;
      case 'observer_gate':
        if (h.observerTrace && h.observerTrace.observedAt === null) h.observerTrace.observedAt = this.musicTime;
        h.waveForm = false;
        h.rotation = 0;
        break;
      case 'trace_b':
        h.busLayer = 'b';
        break;
      case 'trace_a':
        h.busLayer = 'a';
        break;
      case 'invert_y':
        h.gravityDir = -1;
        h.vy = Math.max(h.vy, 5);
        break;
      case 'restore_y':
        h.gravityDir = 1;
        h.vy = Math.min(h.vy, -5);
        break;
      case 'z_fold':
        h.inCorridor3D = true;
        h.waveForm = false;
        h.corridorLane = -1;
        h.gravityDir = 1;
        break;
      case 'z_unfold':
        h.inCorridor3D = false;
        h.corridorLane = -1;
        break;
      case 'mirror_sync':
        h.mirrorActive = true;
        h.twinDelayBeats = item.twinDelay ?? 1;
        h.twinY = 0;
        h.twinVy = 0;
        h.twinGrounded = true;
        h.twinPendingJumps.length = 0;
        break;
      case 'twin_shift':
        h.twinDelayBeats = item.twinDelay ?? h.twinDelayBeats;
        h.twinPendingJumps.length = 0;
        break;
      case 'mirror_end':
        h.mirrorActive = false;
        break;
      case 'overclock':
        h.clockBoost = item.boost ?? DEFAULT_CLOCK_BOOST;
        break;
      case 'normal_clock':
        h.clockBoost = 1.0;
        break;
      case 'rift_auto':
        h.quantumPhase = h.quantumPhase === 'cosmic' ? 'retro' : 'cosmic';
        if (h.quantumGravity && !h.waveForm) {
          h.gravityDir = h.quantumPhase === 'retro' ? 1 : -1;
          h.grounded = false;
          h.vy = h.gravityDir === -1 ? Math.max(h.vy, 7.5) : Math.min(h.vy, -7.5);
        }
        events.push({ type: 'phase_shift', x: h.x, y: h.y, z: h.z, detail: h.quantumPhase });
        break;
      case 'quantum_gravity_on':
        h.quantumGravity = true;
        h.waveForm = false;
        h.gravityDir = h.quantumPhase === 'retro' ? 1 : -1;
        if (h.gravityDir === -1) h.vy = Math.max(h.vy, 6.5);
        break;
      case 'quantum_gravity_off':
        h.quantumGravity = false;
        h.gravityDir = 1;
        h.vy = Math.min(h.vy, -5.0);
        break;
      case 'veil_membrane': {
        const idx = item.membraneIndex ?? 1;
        const remaining = Math.max(0, 3 - idx);
        this.veilMembranesLeft = Math.min(this.veilMembranesLeft, remaining);
        events.push({ type: 'membrane_shatter', x: item.x, y: h.y + 0.5, z: h.z, detail: String(idx) });
        break;
      }
      case 'chapter_aperture':
        h.finished = true;
        events.push({ type: 'chapter_complete', x: h.x, y: h.y, z: h.z });
        return;
      case undefined:
        // Not reachable for builder-made gates (ChapterBuilder.gate always sets gateKind); kept a no-op
        // so a malformed item still emits its 'gate' event exactly as before.
        break;
      default:
        assertNever(item.gateKind, 'PhysicsEngine.applyGate');
    }
    events.push({ type: 'gate', x: item.x, y: h.y, z: h.z, detail: item.gateKind });
  }

  // A note is tested once, at the same sample the player sees on the upper staff.
  // Unlocking precedes contact so the doors can visibly part before the crossing.
  private playScore(score: ChapterScore, beat: number, prev: number, input: FrameInput, events: SimEvent[]): void {
    const h = this.hero;
    const crosses = (at: number) => prev < at && at <= beat;
    for (const note of score.shutters) {
      if (crosses(note.replayAt) && struck(h.lightTrace, note)) {
        events.push({ type: 'trace_contact', detail: 'unlock', x: h.x, y: 5.2, z: 0 });
      } else if (crosses(note.wall) && !struck(h.lightTrace, note)) {
        this.handleCollapse(events, 'hero', null, 'missed_note');
        return;
      }
    }
    const seal = score.seals[h.releasedPages];
    if (seal === undefined) return;
    if (input.secondaryPressed && beat >= seal - score.releaseWindow && prev < seal) {
      h.releasedPages++;
      events.push({ type: 'trace_contact', detail: 'release', x: h.x, y: h.y + 0.5, z: 0 });
    } else if (crosses(seal)) {
      this.handleCollapse(events, 'hero', null, 'sealed_page');
      if (h.alive) h.releasedPages++; // Zen Shield absorbed the wall.
    }
  }

  /**
   * A lethal hit. Returns true if the hero collapsed; false if the hit was absorbed (Zen shield charge, or still
   * invulnerable from the last one), in which case the caller keeps resolving the step.
   */
  private handleCollapse(
    events: SimEvent[],
    who: 'hero' | 'twin' = 'hero',
    item: LevelItem | null = null,
    detailOverride?: string
  ): boolean {
    const h = this.hero;
    if (h.invulnTimer > 0) return false;
    this.lastCollapse = { who, item };

    if (h.shieldCharges > 0) {
      h.shieldCharges -= 1;
      h.invulnTimer = 1.25;
      h.vy = h.waveForm ? 0 : 12.0 * h.gravityDir;
      events.push({ type: 'shield_absorb', x: h.x, y: h.y, z: h.z });
      return false;
    }

    h.alive = false;
    h.deathTimer = 0;
    events.push({
      type: 'collapse',
      x: h.x,
      y: who === 'twin' ? twinMirrorY(h.twinY) : h.y,
      z: h.z,
      detail: detailOverride ?? (who === 'twin' ? 'twin' : undefined)
    });
    return true;
  }
}
