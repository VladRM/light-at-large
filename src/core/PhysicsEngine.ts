import type {
  CheckpointState,
  CompiledChapter,
  EraId,
  HeroState,
  LevelItem,
  SimEvent
} from './types';
import type { FrameInput } from './InputManager';

export const GRAVITY = 52.0;
export const JUMP_VY = 18.2;          // Max jump height = 3.185u (generous & crisp)
export const HIGH_CAPACITOR_VY = 22.8;
export const RELAY_VY = 17.6;
export const SHATTER_VY = -36.0;

// Smooth Wave Form kinematics (uncollapsed glowing light ribbon!)
export const WAVE_CREST_ACCEL = 33.0;
export const WAVE_TROUGH_ACCEL = 26.5;
export const WAVE_MAX_VY = 10.6;
export const WAVE_DAMPING = 0.992;

export const CEILING_Y = 7.6;
export const FLOOR_Y = 0.0;
export const COYOTE_TIME = 0.095;
export const JUMP_BUFFER_TIME = 0.135;
export const CORRIDOR_LANE_WIDTH = 2.4;

export function getItemY(item: LevelItem, musicTime: number): number {
  if (!item.bobAmp) return item.y;
  return item.y + Math.sin(musicTime * (item.bobFreq ?? 3.2) + (item.bobPhase ?? 0)) * item.bobAmp;
}

export function createInitialHero(zenMode: boolean): HeroState {
  return {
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
    corridorLane: 0,
    corridorZOffset: 0,
    mirrorActive: false,
    mirrorY: 0,
    shatterActive: false,
    shatterWaveX: -999,
    shatterWaveTimer: 0,
    chronoActive: false,
    chronoEnergy: 1.0,
    quantumPhase: 'cosmic',
    phaseCooldown: 0,
    shieldCharges: zenMode ? 3 : 0,
    invulnTimer: 0,
    alive: true,
    finished: false,
    deathTimer: 0,
    speedMultiplier: 1.0,
    timeScale: 1.0
  };
}

export class PhysicsEngine {
  public hero: HeroState;
  public musicTime = 0;
  public veilMembranesLeft = 3;

  constructor(zenMode = false) {
    this.hero = createInitialHero(zenMode);
  }

  public reset(zenMode: boolean, checkpoint?: CheckpointState): void {
    this.hero = createInitialHero(zenMode);
    this.musicTime = 0;
    this.veilMembranesLeft = 3;
    if (checkpoint) {
      const h = this.hero;
      h.x = checkpoint.x;
      h.y = checkpoint.y;
      h.vy = checkpoint.vy;
      h.gravityDir = checkpoint.gravityDir;
      h.waveForm = checkpoint.waveForm;
      h.clockBoost = checkpoint.clockBoost;
      h.busLayer = checkpoint.busLayer;
      h.targetZ = checkpoint.busLayer === 'b' ? -4.4 : 0;
      h.z = h.targetZ;
      h.inCorridor3D = checkpoint.inCorridor3D;
      h.corridorLane = checkpoint.corridorLane;
      h.corridorZOffset = checkpoint.corridorLane * CORRIDOR_LANE_WIDTH;
      h.mirrorActive = checkpoint.mirrorActive;
      h.quantumPhase = checkpoint.quantumPhase;
      h.chronoEnergy = checkpoint.chronoEnergy;
      this.musicTime = checkpoint.musicTime;
    }
  }

  public captureCheckpoint(): CheckpointState {
    const h = this.hero;
    return {
      x: h.x,
      y: h.y,
      vy: h.vy,
      gravityDir: h.gravityDir,
      waveForm: h.waveForm,
      clockBoost: h.clockBoost,
      busLayer: h.busLayer,
      inCorridor3D: h.inCorridor3D,
      corridorLane: h.corridorLane,
      mirrorActive: h.mirrorActive,
      quantumPhase: h.quantumPhase,
      musicTime: this.musicTime,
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
    const era = chapter.meta.id;

    if (!h.alive) {
      h.deathTimer += dt;
      return;
    }
    if (h.finished) return;

    this.updateEraAbilities(dt, era, input, events);

    // Chrono-Dilate smoothly stretches subjective time
    const targetTimeScale = h.chronoActive ? 0.52 : 1.0;
    h.timeScale += (targetTimeScale - h.timeScale) * Math.min(1, dt * 13);
    const simDt = dt * h.timeScale;
    this.musicTime += simDt;

    const busMult = h.busLayer === 'b' ? 0.92 : 1.0;
    const zMult = h.inCorridor3D ? 1.12 : 1.0;
    const targetSpeed = busMult * zMult * h.clockBoost;
    h.speedMultiplier += (targetSpeed - h.speedMultiplier) * Math.min(1, dt * 10);

    h.targetZ = h.inCorridor3D
      ? h.corridorLane * CORRIDOR_LANE_WIDTH
      : h.busLayer === 'b'
        ? -4.4
        : 0;
    h.z += (h.targetZ - h.z) * Math.min(1, dt * 16);
    h.corridorZOffset +=
      (h.corridorLane * CORRIDOR_LANE_WIDTH - h.corridorZOffset) * Math.min(1, dt * 18);

    if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);
    if (h.phaseCooldown > 0) h.phaseCooldown = Math.max(0, h.phaseCooldown - dt);
    if (h.shatterWaveTimer > 0) {
      h.shatterWaveTimer = Math.max(0, h.shatterWaveTimer - dt);
      h.shatterWaveX += 40.0 * simDt;
      this.checkHarmonicShatter(chapter, events);
    }

    if (input.primaryPressed) h.jumpBufferTimer = JUMP_BUFFER_TIME;
    else if (h.jumpBufferTimer > 0) h.jumpBufferTimer = Math.max(0, h.jumpBufferTimer - dt);

    if (h.grounded) h.coyoteTimer = COYOTE_TIME;
    else if (h.coyoteTimer > 0) h.coyoteTimer = Math.max(0, h.coyoteTimer - dt);

    const prevX = h.x;
    const prevY = h.y;
    h.x += chapter.meta.baseSpeed * h.speedMultiplier * simDt;

    // Locomotion: Smooth WAVE FORM (Uncollapsed Light Ribbon) vs PARTICLE FORM (Discrete Hop)
    if (h.waveForm) {
      const accel = input.primaryHeld
        ? WAVE_CREST_ACCEL * h.gravityDir
        : -WAVE_TROUGH_ACCEL * h.gravityDir;
      h.vy = (h.vy + accel * simDt) * WAVE_DAMPING;
      h.vy = Math.max(-WAVE_MAX_VY, Math.min(WAVE_MAX_VY, h.vy));
      h.y += h.vy * simDt;

      const targetSlope = Math.atan2(h.vy, 14.5);
      h.rotation += (targetSlope - h.rotation) * Math.min(1, dt * 14);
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
          h.shatterActive = false;
          if (era >= 2) {
            h.scaleX = 0.8;
            h.scaleY = 1.22;
          }
          events.push({ type: 'jump', x: h.x, y: h.y, z: h.z });
        }
      }

      if (!h.shatterActive) {
        h.vy -= GRAVITY * h.gravityDir * simDt;
      }
      h.vy = Math.max(-38, Math.min(38, h.vy));
      h.y += h.vy * simDt;

      if (era === 1) {
        // 1974 1-Bit CRT: zero rotation, stark quantized square
        h.rotation = 0;
      } else if (!h.grounded) {
        h.rotation -= 6.6 * h.gravityDir * simDt;
      } else {
        const snap = Math.round(h.rotation / (Math.PI / 2)) * (Math.PI / 2);
        h.rotation += (snap - h.rotation) * Math.min(1, dt * 22);
      }
    }

    h.scaleX += (1.0 - h.scaleX) * Math.min(1, dt * 14);
    h.scaleY += (1.0 - h.scaleY) * Math.min(1, dt * 14);

    const wasGrounded = h.grounded;
    h.grounded = false;

    this.resolveBounds(era, events, wasGrounded);
    this.resolveItems(chapter, prevX, prevY, events, wasGrounded);

    h.mirrorY = -h.y - 1.0;

    // Chapter V: The Veil dissolves 1 concentric membrane per completed phase!
    if (chapter.hasVeil) {
      const pRatio = h.x / Math.max(1, chapter.lengthX);
      if (pRatio > 0.94) this.veilMembranesLeft = 0;
      else if (pRatio > 0.72) this.veilMembranesLeft = 1;
      else if (pRatio > 0.48) this.veilMembranesLeft = 2;
      else this.veilMembranesLeft = 3;
    }

    if (h.x >= chapter.lengthX) {
      h.finished = true;
      events.push({ type: 'chapter_complete', x: h.x, y: h.y, z: h.z });
    }
  }

  private updateEraAbilities(
    dt: number,
    era: EraId,
    input: FrameInput,
    events: SimEvent[]
  ): void {
    const h = this.hero;

    if (h.inCorridor3D) {
      if (input.laneLeftPressed && h.corridorLane > -1) {
        h.corridorLane = (h.corridorLane - 1) as -1 | 0 | 1;
        events.push({ type: 'lane_switch', x: h.x, y: h.y, z: h.z, detail: 'left' });
      }
      if (input.laneRightPressed && h.corridorLane < 1) {
        h.corridorLane = (h.corridorLane + 1) as -1 | 0 | 1;
        events.push({ type: 'lane_switch', x: h.x, y: h.y, z: h.z, detail: 'right' });
      }
    }

    // Chapter IV: Harmonic Shatter while airborne in Particle Form
    if (era === 4 && !h.waveForm && input.secondaryPressed && !h.grounded && !h.shatterActive) {
      h.shatterActive = true;
      h.vy = SHATTER_VY * h.gravityDir;
      h.scaleX = 0.65;
      h.scaleY = 1.45;
      events.push({ type: 'shatter_start', x: h.x, y: h.y, z: h.z });
    }

    // Chapter V: Chrono-Dilate (hold Shift / Right-Click to bend subjective time)
    if (era === 5) {
      if (input.secondaryHeld && h.chronoEnergy > 0.05) {
        h.chronoActive = true;
        h.chronoEnergy = Math.max(0, h.chronoEnergy - dt * 0.35);
      } else {
        h.chronoActive = false;
        h.chronoEnergy = Math.min(1.0, h.chronoEnergy + dt * 0.35);
      }
    } else {
      h.chronoActive = false;
      h.chronoEnergy = 1.0;
    }

    // Chapter VI: Quantum Phase Superposition (tap Shift / Right-Click)
    if (era === 6 && input.secondaryPressed && h.phaseCooldown <= 0) {
      h.quantumPhase = h.quantumPhase === 'cosmic' ? 'retro' : 'cosmic';
      h.phaseCooldown = 0.13;
      events.push({
        type: 'phase_shift',
        x: h.x,
        y: h.y,
        z: h.z,
        detail: h.quantumPhase
      });
    }
  }

  private resolveBounds(era: EraId, events: SimEvent[], wasGrounded: boolean): void {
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
      if (h.y <= FLOOR_Y) {
        h.y = FLOOR_Y;
        h.vy = 0;
        h.grounded = true;
        if (!wasGrounded) this.onLand(era, events);
      }
      if (h.y > CEILING_Y + 2.5) {
        h.y = CEILING_Y + 2.5;
        h.vy = 0;
      }
    } else {
      if (h.y >= CEILING_Y) {
        h.y = CEILING_Y;
        h.vy = 0;
        h.grounded = true;
        if (!wasGrounded) this.onLand(era, events);
      }
      if (h.y < FLOOR_Y) {
        h.y = FLOOR_Y;
        h.vy = 0;
      }
    }
  }

  private onLand(era: EraId, events: SimEvent[]): void {
    const h = this.hero;
    if (era >= 2) {
      h.scaleX = 1.22;
      h.scaleY = 0.8;
    }
    if (h.shatterActive) {
      h.shatterActive = false;
      h.shatterWaveX = h.x;
      h.shatterWaveTimer = 0.65;
      h.scaleX = 1.46;
      h.scaleY = 0.58;
      events.push({ type: 'shatter_impact', x: h.x, y: h.y, z: h.z });
    } else {
      events.push({ type: 'land', x: h.x, y: h.y, z: h.z });
    }
  }

  private isItemActive(item: LevelItem): boolean {
    const h = this.hero;
    if (item.shattered || item.collected) return false;
    if (item.kind === 'qualia') {
      if (item.busLayer && item.busLayer !== 'both' && item.busLayer !== h.busLayer) return false;
      return true;
    }
    if (item.busLayer && item.busLayer !== 'both' && item.busLayer !== h.busLayer) return false;
    if (item.realityMask && item.realityMask !== 'any' && item.realityMask !== h.quantumPhase) {
      return false;
    }
    return true;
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
      if (dx * dx + dy * dy <= 1.6 * 1.6) {
        item.triggered = true;
        h.jumpBufferTimer = 0;
        h.shatterActive = false;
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
        events.push({ type: 'relay', x: item.x, y: iy, z: h.z, detail: item.relayKind });
        return true;
      }
    }
    return false;
  }

  private checkHarmonicShatter(chapter: CompiledChapter, events: SimEvent[]): void {
    const h = this.hero;
    for (const item of chapter.items) {
      if (item.kind !== 'decoherence_wall' || item.shattered) continue;
      if (item.x >= h.x - 1.0 && item.x <= h.shatterWaveX + 3.2) {
        item.shattered = true;
        events.push({ type: 'harmonic_bloom', x: item.x, y: item.y + item.h * 0.5, z: h.z });
      }
    }
  }

  private resolveItems(
    chapter: CompiledChapter,
    prevX: number,
    prevY: number,
    events: SimEvent[],
    wasGrounded: boolean
  ): void {
    const h = this.hero;

    const pLeft = h.x + 0.08;
    const pRight = h.x + 0.92;
    const pBottom = h.y;
    const pTop = h.y + 1.0;

    // Forgiving inner hurtbox
    const hLeft = h.x + 0.24;
    const hRight = h.x + 0.76;
    const hBottom = h.y + 0.18;
    const hTop = h.y + 0.82;

    for (const item of chapter.items) {
      if (item.x + item.w < h.x - 2.4 || item.x > h.x + 3.4) continue;
      if (!this.isItemActive(item)) continue;

      const iy = getItemY(item, this.musicTime);

      if (item.kind === 'qualia') {
        const cx = item.x + item.w * 0.5;
        const cy = iy + item.h * 0.5;
        const minPx = Math.min(prevX, h.x) + 0.5;
        const maxPx = Math.max(prevX, h.x) + 0.5;
        const minPy = Math.min(prevY, h.y) + 0.5;
        const maxPy = Math.max(prevY, h.y) + 0.5;
        const nearX = Math.max(minPx, Math.min(cx, maxPx));
        const nearY = Math.max(minPy, Math.min(cy, maxPy));
        if (Math.abs(nearX - cx) <= 1.5 && Math.abs(nearY - cy) <= 1.65) {
          item.collected = true;
          h.qualiaCollected += 1;
          events.push({ type: 'qualia', x: cx, y: cy, z: h.z });
        }
        continue;
      }

      if (item.kind === 'substrate') {
        const bLeft = item.x;
        const bRight = item.x + item.w;
        const bBottom = iy;
        const bTop = iy + item.h;

        if (pRight > bLeft && pLeft < bRight && pTop > bBottom && pBottom < bTop) {
          const prevBottom = prevY;
          const prevTop = prevY + 1.0;

          if (h.waveForm) {
            if (prevBottom >= bTop - 0.44) {
              h.y = bTop;
              h.vy = Math.max(0, h.vy);
            } else if (prevTop <= bBottom + 0.44) {
              h.y = bBottom - 1.0;
              h.vy = Math.min(0, h.vy);
            } else {
              this.handleCollapse(events);
              return;
            }
            continue;
          }

          if (h.gravityDir === 1 && prevBottom >= bTop - 0.52 && h.vy <= 3.5) {
            h.y = bTop;
            h.vy = 0;
            h.grounded = true;
            if (!wasGrounded) this.onLand(chapter.meta.id, events);
          } else if (h.gravityDir === -1 && prevTop <= bBottom + 0.52 && h.vy >= -3.5) {
            h.y = bBottom - 1.0;
            h.vy = 0;
            h.grounded = true;
            if (!wasGrounded) this.onLand(chapter.meta.id, events);
          } else if (h.gravityDir === 1 && prevTop <= bBottom + 0.36) {
            h.y = bBottom - 1.0;
            h.vy = Math.min(0, h.vy);
          } else if (h.gravityDir === -1 && prevBottom >= bTop - 0.36) {
            h.y = bTop;
            h.vy = Math.max(0, h.vy);
          } else {
            this.handleCollapse(events);
            return;
          }
        }
      } else if (item.kind === 'hazard') {
        const isMirrorHazard = item.mirror === 'bottom';
        if (isMirrorHazard && !h.mirrorActive) continue;

        const targetBottom = isMirrorHazard ? -h.y - 1.0 + 0.18 : hBottom;
        const targetTop = isMirrorHazard ? -h.y - 0.18 : hTop;

        const sLeft = item.x + item.w * 0.25;
        const sRight = item.x + item.w * 0.75;
        const sBottom = iy + (item.dir === 'down' ? item.h * 0.28 : 0.04);
        const sTop = iy + (item.dir === 'down' ? item.h - 0.04 : item.h * 0.72);

        if (hRight > sLeft && hLeft < sRight && targetTop > sBottom && targetBottom < sTop) {
          this.handleCollapse(events);
          return;
        }
      } else if (item.kind === 'capacitor' && !item.triggered) {
        if (pRight > item.x && pLeft < item.x + item.w && pTop > iy && pBottom < iy + item.h + 0.35) {
          item.triggered = true;
          h.grounded = false;
          h.shatterActive = false;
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
      } else if (item.kind === 'gate' && !item.triggered) {
        if (pRight > item.x && pLeft < item.x + item.w) {
          if (item.requireAperture) {
            const inAperture =
              pTop > item.y + 0.12 && pBottom < item.y + item.h - 0.12;
            if (inAperture) {
              item.triggered = true;
              this.applyGate(item, events);
            } else if (hRight > item.x + 0.12 && hLeft < item.x + item.w - 0.12) {
              const hitBase =
                item.dir === 'down'
                  ? pBottom >= item.y + item.h - 0.12
                  : pTop <= item.y + 0.12;
              const hitTopHousing =
                item.gateKind === 'observer_gate' && pBottom >= item.y + item.h - 0.12;
              if (hitBase || hitTopHousing) {
                this.handleCollapse(events);
                return;
              }
            }
          } else {
            item.triggered = true;
            this.applyGate(item, events);
          }
        }
      } else if (item.kind === 'corridor_obstacle' && h.inCorridor3D) {
        if (hRight > item.x && hLeft < item.x + item.w && item.lanes?.includes(h.corridorLane)) {
          if (item.corridorKind === 'low_bar') {
            if (hBottom < 1.0) {
              this.handleCollapse(events);
              return;
            }
          } else if (hBottom < iy + item.h) {
            this.handleCollapse(events);
            return;
          }
        }
      } else if (item.kind === 'decoherence_wall' && !item.shattered) {
        if (hRight > item.x && hLeft < item.x + item.w && hTop > iy && hBottom < iy + item.h) {
          if (h.shatterActive || h.shatterWaveTimer > 0) {
            item.shattered = true;
            events.push({ type: 'harmonic_bloom', x: item.x, y: iy + item.h * 0.5, z: h.z });
          } else {
            this.handleCollapse(events);
            return;
          }
        }
      } else if (item.kind === 'veil_beam' || item.kind === 'veil_pillar') {
        const lLeft = item.x + 0.14;
        const lRight = item.x + item.w - 0.14;
        const lBottom = iy + 0.12;
        const lTop = iy + item.h - 0.12;
        if (hRight > lLeft && hLeft < lRight && hTop > lBottom && hBottom < lTop) {
          this.handleCollapse(events);
          return;
        }
      }
    }
  }

  private applyGate(item: LevelItem, events: SimEvent[]): void {
    const h = this.hero;
    switch (item.gateKind) {
      case 'double_slit':
        h.waveForm = true;
        h.gravityDir = 1;
        h.shatterActive = false;
        h.vy = Math.max(2.0, h.vy * 0.35);
        break;
      case 'observer_gate':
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
        h.corridorLane = 0;
        h.gravityDir = 1;
        break;
      case 'z_unfold':
        h.inCorridor3D = false;
        h.corridorLane = 0;
        break;
      case 'mirror_sync':
        h.mirrorActive = true;
        break;
      case 'mirror_end':
        h.mirrorActive = false;
        break;
      case 'overclock':
        h.clockBoost = 1.24;
        break;
      case 'normal_clock':
        h.clockBoost = 1.0;
        break;
      case 'rift_auto':
        h.quantumPhase = h.quantumPhase === 'cosmic' ? 'retro' : 'cosmic';
        events.push({ type: 'phase_shift', x: h.x, y: h.y, z: h.z, detail: h.quantumPhase });
        break;
      case 'chapter_aperture':
        h.finished = true;
        events.push({ type: 'chapter_complete', x: h.x, y: h.y, z: h.z });
        return;
    }
    events.push({ type: 'gate', x: item.x, y: h.y, z: h.z, detail: item.gateKind });
  }

  private handleCollapse(events: SimEvent[]): void {
    const h = this.hero;
    if (h.invulnTimer > 0) return;

    if (h.shieldCharges > 0) {
      h.shieldCharges -= 1;
      h.invulnTimer = 1.25;
      h.vy = h.waveForm ? 0 : 12.0 * h.gravityDir;
      events.push({ type: 'shield_absorb', x: h.x, y: h.y, z: h.z });
      return;
    }

    h.alive = false;
    h.deathTimer = 0;
    events.push({ type: 'collapse', x: h.x, y: h.y, z: h.z });
  }
}
