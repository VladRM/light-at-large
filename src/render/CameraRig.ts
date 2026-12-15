import * as THREE from 'three';
import { smooth01 } from './mathUtil';
import { gravityRoll, inFreefall } from '../core/quantumFlight';
import { afterimageRoll } from '../chapters/ch0_afterimage';
import { BUS_B_Z, WORLD_TOP_Y } from '../core/constants';
import type { ChapterFeatures, EraId } from '../core/types';
import { getHorizonRollAngle } from '../core/veil';
import type { ItemFrameOutputs } from './items/types';
import type { ScreenFx } from './ScreenFx';
import type { CollapseWho, ExitCameraView, FrameContext } from './types';

/**
 * Extra FOV (degrees) while a speed-boost gate is active: 16° per unit of boost up to ×1.25 (Ch I/II look),
 * then half that rate, so the faster gates (×1.35, ×1.5) widen the view without fish-eye distortion.
 */
function boostFovWidening(clockBoost: number): number {
  const boost = clockBoost - 1.0;
  return 16 * Math.min(boost, 0.25) + 8 * Math.max(0, boost - 0.25);
}

/** A camera framing to snap to (seek / respawn / closure): the hero's pose and the framing state at that moment. */
export interface CameraSnap {
  heroX: number;
  heroY: number;
  heroZ: number;
  visualEra: EraId;
  /** Hero progress through the chapter (0..1). */
  progress: number;
  /** Default false. */
  inCorridor3D?: boolean;
  /** Echo Twin active (default false). */
  mirrorActive?: boolean;
  /** Ch VI horizon roll (radians, default 0). */
  horizonRoll?: number;
}

/**
 * The dynamic camera rig: per-chapter / per-skin framings, the 3D-corridor orbit and Ch IV mirror blends, the Ch IV
 * aperture push-in, the chapter-exit swing onto the final portal, FOV kicks and shake.
 * Gameplay framings (bus B / Echo Twin / Chrono-Dilate) follow the chapter's features; the rest follow the skin.
 */
export class CameraRig {
  private camera: THREE.PerspectiveCamera;
  /** Reads `shake`, consumes `fovKick` (decays it). */
  private screen: Pick<ScreenFx, 'shake' | 'fovKick'>;
  private camPos = new THREE.Vector3(4, 3.8, 16);
  private camLook = new THREE.Vector3(4, 3.0, 0);
  private targetPos = new THREE.Vector3();
  private targetLook = new THREE.Vector3();
  private corridorK = 0;
  private mirrorK = 0;
  private horizonRoll = 0;
  public reducedMotion = false;

  constructor(camera: THREE.PerspectiveCamera, screen: Pick<ScreenFx, 'shake' | 'fovKick'>) {
    this.camera = camera;
    this.screen = screen;
  }

  /** 0..1 blend into the 3D Z-corridor orbit. */
  public get corridorBlend(): number {
    return this.corridorK;
  }

  /** 0..1 blend into the Ch IV dual-plane (Echo Twin) framing. */
  public get mirrorBlend(): number {
    return this.mirrorK;
  }

  /** Keep the lens and its charge ring clear of the screen edge at narrow widths. */
  private veilLookAhead(roll: number): number {
    return 7.2 + roll - 1.75 * (1 - smooth01((this.camera.aspect - 0.8) / 0.52));
  }

  public resetBlends(): void {
    this.corridorK = 0;
    this.mirrorK = 0;
    this.horizonRoll = 0;
    this.camera.up.set(0, 1, 0);
  }

  /** Place the camera on its framing at once (seek / closure), with the corridor / mirror blends settled. */
  public snap(s: Readonly<CameraSnap>, features: ChapterFeatures): void {
    const { heroX, heroY, heroZ, visualEra, progress } = s;
    const inCorridor3D = s.inCorridor3D ?? false;
    const mirrorActive = s.mirrorActive ?? false;
    const horizonRoll = s.horizonRoll ?? 0;
    this.corridorK = inCorridor3D ? 1 : 0;
    this.mirrorK = mirrorActive ? 1 : 0;
    if (inCorridor3D) {
      this.camPos.set(heroX - 6.8, heroY + 3.2, heroZ * 0.55);
      this.camLook.set(heroX + 11.0, 2.2, heroZ * 0.25);
    } else if (features.busB) {
      // Parallel-bus framing keeps bus B (z = BUS_B_Z) in view: gameplay, so it follows the chapter, not the skin.
      const mode7 = Math.max(0, (progress - 0.78) / 0.22);
      const layerB = Math.max(0, Math.min(1, heroZ / BUS_B_Z));
      this.camPos.set(
        heroX + 5.5 - mode7 * 3.6 - layerB * 0.6,
        3.8 + mode7 * 1.4 + layerB * 1.85,
        17.5 + layerB * 2.2 - mode7 * 2.0
      );
      this.camLook.set(heroX + 6.0 + mode7 * 2.4, 3.2 - layerB * 0.55, heroZ * 0.52);
    } else if (features.mirror) {
      // Dual-plane framing so the Echo Twin under the glass stays in view (gameplay: follows the chapter).
      const mb = this.mirrorK;
      this.camPos.set(
        heroX + 4.8,
        (3.15 + heroY * 0.16) * (1 - mb) + (1.35 + heroY * 0.1) * mb,
        16.8 + mb * 1.6
      );
      this.camLook.set(heroX + 6.2, 2.35 * (1 - mb) + 0.45 * mb, 0);
    } else if (features.chrono) {
      const stargate = smooth01((progress - 0.74) / 0.08);
      const rollK = Math.sin(Math.min(Math.PI, Math.abs(horizonRoll)) * 0.5);
      this.camPos.set(heroX + 4.0, 3.9 + heroY * 0.22, 16.4 + rollK * 2.4 + stargate * 1.5);
      this.camLook.set(heroX + this.veilLookAhead(rollK), 3.5 + heroY * 0.16, -1.2);
    } else if (visualEra === 3) {
      this.camPos.set(heroX + 2.4, 4.6 + heroY * 0.2, 16.5);
      this.camLook.set(heroX + 6.8, 3.0 + heroY * 0.18, 0);
    } else {
      this.camPos.set(heroX + 4.8, 3.8 + heroY * 0.15, 16.5);
      this.camLook.set(heroX + 6.0, 3.2, heroZ * 0.45);
    }
    this.horizonRoll = horizonRoll;
    if (Math.abs(this.horizonRoll) > 0.0005) {
      this.camera.up.set(-Math.sin(this.horizonRoll), Math.cos(this.horizonRoll), 0);
    } else {
      this.camera.up.set(0, 1, 0);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  /** Pull back from the pinpoint and leave a quiet area for the epilogue text. */
  public epilogue(pullback = 1): void {
    const p = smooth01(pullback);
    this.camera.up.set(0, 1, 0);
    const z = 2.6 + 10.6 * (1 - Math.pow(1 - p, 2.4));
    this.camera.fov = 58 - 16 * p;
    const halfHeight = z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) / this.camera.zoom;
    // Match the epilogue's portrait layout, which places the text below the pixel.
    const portrait = this.camera.aspect < 1;
    const x = portrait ? 0 : -0.48 * p * halfHeight * this.camera.aspect;
    const y = 2.48 - (portrait ? 0.64 : 0.04) * p * halfHeight;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(x, y, 0);
    this.camera.updateProjectionMatrix();
  }

  /**
   * One frame of the rig. `iris`: this frame's Ch IV aperture focus / flare (item updates); `exit`: the chapter-exit
   * portal framing.
   */
  public update(
    f: FrameContext,
    features: ChapterFeatures,
    iris: Readonly<ItemFrameOutputs>,
    exit: ExitCameraView,
    collapseWho: CollapseWho = null
  ): void {
    const { dt, time, hero, visualEra, progress } = f;
    const heroBeat = f.musicTime / (60 / f.chapter.meta.bpm);
    const bass = f.spectrum.bass;
    const pos = this.targetPos;
    const look = this.targetLook;
    let fov = 42;

    // Smooth cinematic 90° camera orbit blend into/out of the 3D Z-Corridor!
    const targetBlend = hero.inCorridor3D ? 1 : 0;
    const blendStep = dt * (hero.inCorridor3D ? 1.45 : 1.75);
    if (this.corridorK < targetBlend) {
      this.corridorK = Math.min(1, this.corridorK + blendStep);
    } else if (this.corridorK > targetBlend) {
      this.corridorK = Math.max(0, this.corridorK - blendStep);
    }

    if (this.corridorK > 0.001) {
      const cEase = smooth01(this.corridorK);
      const a0 = Math.atan2(2.4, 16.5);
      const a1 = -Math.PI * 0.5;
      const r0 = Math.hypot(2.4, 16.5);
      const r1 = 6.8;
      const ang = a0 + (a1 - a0) * cEase;
      const rad = r0 + (r1 - r0) * cEase;

      pos.set(
        hero.x + Math.sin(ang) * rad,
        (4.6 + hero.y * 0.2) * (1 - cEase) + (hero.y + 3.2) * cEase,
        Math.cos(ang) * rad + hero.corridorZOffset * 0.55 * cEase
      );
      look.set(
        hero.x + 6.8 * (1 - cEase) + 11.0 * cEase,
        (3.0 + hero.y * 0.18) * (1 - cEase) + 2.2 * cEase,
        hero.corridorZOffset * 0.25 * cEase
      );
      fov = 44 * (1 - cEase) + (58 + bass * 3.5) * cEase;
    } else if (features.busB) {
      // Gameplay framings (bus B / Echo Twin / Chrono-Dilate) follow the chapter and take precedence over the
      // skin-only framings (era 1 / era 3 / default) below.
      const mode7 = Math.max(0, (progress - 0.78) / 0.22);
      const layerB = Math.max(0, Math.min(1, hero.z / BUS_B_Z));
      pos.set(
        hero.x + 5.5 - mode7 * 3.6 - layerB * 0.6,
        3.8 + mode7 * 1.4 + layerB * 1.85,
        17.5 + layerB * 2.2 - mode7 * 2.0
      );
      look.set(hero.x + 6.0 + mode7 * 2.4, 3.2 - layerB * 0.55, hero.z * 0.52);
      fov = 38 + mode7 * 8 + layerB * 3;
    } else if (features.mirror) {
      // Smoothly transition into symmetric dual-plane framing during Phase 4.3 Mirror Resonance!
      const targetMirror = hero.mirrorActive ? 1 : 0;
      const mStep = dt * 2.4;
      if (this.mirrorK < targetMirror) {
        this.mirrorK = Math.min(1, this.mirrorK + mStep);
      } else if (this.mirrorK > targetMirror) {
        this.mirrorK = Math.max(0, this.mirrorK - mStep);
      }
      const mEase = smooth01(this.mirrorK);
      const symWide = features.quantumPhase ? smooth01((heroBeat - 65) / 6) : 0;
      const cathWide = features.quantumPhase ? smooth01((progress - 0.80) / 0.16) : 0;
      pos.set(
        hero.x + 4.8 - cathWide * 1.4,
        (3.15 + hero.y * 0.16) * (1 - mEase) + (1.35 + hero.y * 0.1) * mEase + symWide * 0.45 + cathWide * 0.85,
        16.8 + mEase * 1.6 + symWide * 1.2 + cathWide * 4.4
      );
      look.set(
        hero.x + 6.2 + symWide * 0.6 + cathWide * 2.2,
        (2.35 + hero.y * 0.08) * (1 - mEase) + 0.45 * mEase + symWide * 0.35 + cathWide * 0.8,
        -cathWide * 1.2
      );
      fov = 44 + mEase * 1.5 + symWide * 3.0 + cathWide * 7.0 + bass * 2.0;
      if (features.quantumPhase) {
        // Keep both strands in shot during the high crest, then give equal
        // headroom to the floor and ceiling before the first gravity swap.
        look.y *= 1 - mEase;
        fov += mEase * 7;
        const gravity = smooth01((heroBeat - 67) / 2.5) * (1 - smooth01((heroBeat - 116.4) / 2.8));
        look.y += (WORLD_TOP_Y / 2 - look.y) * gravity;
        pos.y += (WORLD_TOP_Y / 2 - pos.y) * gravity;
        const arc = this.reducedMotion ? 0 : Math.sin(gravityRoll(heroBeat));
        pos.z += 3.2 * arc + 1.8 * gravity;
        look.x -= 2.8 * arc;
        if (inFreefall(heroBeat)) {
          look.y += (hero.y - 3.8) * 0.11;
        }
      }
      if (f.chapter.meta.id === 0) {
        // Reveal both limits of the wave channel and centre the glass as the suns align.
        const align = smooth01((heroBeat - 56.5) / 11.5);
        look.y *= 1 - align;
        fov += align * 8;
        if (!this.reducedMotion) pos.z += 4.8 * smooth01((heroBeat - 96) / 8);
      }
    } else if (features.chrono) {
      // Ch V (THE VEIL): crisp Photon Frame zoom + wider inverted horizon framing + wider Stargate framing in Phase 5.4
      const stargate = smooth01((progress - 0.74) / 0.08);
      const rollK = Math.sin(Math.min(Math.PI, Math.abs(this.horizonRoll)) * 0.5);
      const chronoZoom = hero.chronoActive ? -1.8 * (1 - rollK) : 0;
      pos.set(hero.x + 4.0, 3.9 + hero.y * 0.22, 16.4 + chronoZoom + rollK * 2.4 + stargate * 1.5);
      look.set(hero.x + this.veilLookAhead(rollK), 3.5 + hero.y * 0.16, -1.2);
      fov = (hero.chronoActive ? 41 + rollK * 5 : 46) + rollK * 3.5 + stargate * 4.5 + bass * 2.6;
    } else if (f.chapter.meta.id === 7) {
      // Draw the second stave directly above the player, with both launch and landing in view.
      const fold = this.reducedMotion ? 0 : smooth01((heroBeat - 8) / 3) * (1 - smooth01((heroBeat - 13) / 3));
      const x = hero.x + 5.2 * (1 - fold);
      pos.set(x, 4.0, 17.6 + fold * 10);
      look.set(x, 3.65, 0);
      fov = 46;
    } else if (visualEra === 1) {
      pos.set(hero.x + 5.2, 3.6, 17.5);
      look.set(hero.x + 5.2, 3.6, 0);
      fov = 34;
    } else if (visualEra === 3) {
      pos.set(hero.x + 2.4, 4.6 + hero.y * 0.2, 16.5);
      look.set(hero.x + 6.8, 3.0 + hero.y * 0.18, 0);
      fov = 44;
    } else {
      pos.set(hero.x + 4.0 + Math.sin(time * 0.9) * 1.1, 4.0 + hero.y * 0.2, 16.5);
      look.set(hero.x + 6.8, 3.2 + hero.y * 0.15, 0);
      fov = 46 + bass * 2.8;
    }

    // Ch IV aperture: over the last ~2 beats the camera pushes in, lowers its FOV and centres on the pupil; on the
    // crossing it breathes outward with the flare, then eases back to the normal framing (camera only, no time change).
    if (iris.irisFocus > 0.001 && this.corridorK <= 0.001) {
      const w = iris.irisFocus * iris.irisFocus * (3 - 2 * iris.irisFocus);
      const fp = iris.irisFocusPos;
      pos.x -= 2.6 * w;
      pos.z -= 3.0 * w;
      pos.y += (fp.y + 0.5 - pos.y) * 0.35 * w;
      look.x += (fp.x + 1.0 - look.x) * 0.62 * w;
      look.y += (fp.y - look.y) * 0.45 * w;
      fov -= 5.5 * w;
    }

    // Ch V Gargantua Event Horizon: frames the colossal 26u black hole on approach, then plunges straight into
    // its shadow with a wide relativistic FOV surge through the Einstein Ring — OR locks onto the core if captured!
    if (!hero.alive && collapseWho === 'singularity' && iris.hasSingularity) {
      const sp = iris.singularityPos;
      const u = smooth01(hero.deathTimer / 0.72);
      pos.x += (sp.x - 1.5 - pos.x) * 0.55 * u;
      pos.y += (sp.y + 0.35 - pos.y) * 0.55 * u;
      pos.z -= 3.8 * u;
      look.x += (sp.x - look.x) * 0.85;
      look.y += (sp.y - look.y) * 0.75;
      fov -= 6.5 * u;
    } else if (iris.singularityFocus > 0.001 && this.corridorK <= 0.001) {
      const w = iris.singularityFocus * iris.singularityFocus * (3 - 2 * iris.singularityFocus);
      const sp = iris.singularityPos;
      const dive = iris.singularityDive;
      // Wide establishing breath early -> dramatic dolly plunge into the Event Horizon
      pos.z += (1.8 * (1 - dive) - 3.6 * dive) * w;
      pos.y += (sp.y + 0.4 - pos.y) * 0.32 * w;
      look.x += (sp.x - look.x) * 0.46 * w * (1 - dive * 0.65);
      look.y += (sp.y + 0.15 - look.y) * 0.38 * w;
      fov += 2.5 * w + 10.5 * dive;
    }
    fov += 6.5 * iris.irisFlare;

    // Chapter exit: the camera swings round to look into the final portal (more face-on) while the hero is drawn
    // in, then holds on it for the release. Ch IV mirror: framed on the glass so both halves stay in view.
    if (exit.focus > 0.001) {
      const w = smooth01(exit.focus);
      const P = exit.portal;
      const fy = exit.mirror ? 0.2 : P.y;
      if (this.corridorK <= 0.001) {
        pos.x += (P.x - 2.6 - pos.x) * w;
        pos.y += (fy + 0.9 - pos.y) * 0.55 * w;
        pos.z -= (exit.mirror ? 1.0 : 2.4) * w;
      }
      look.x += (P.x + 0.6 - look.x) * 0.9 * w;
      look.y += (fy - look.y) * 0.65 * w;
      fov -= 3 * w;
    }
    // Ch VI Grand Finale ("The Observer Wakes Up"): orbital plunge into the 42u OriginCathedral, then wide pullback!
    if (f.finaleProgress !== undefined) {
      const fu = f.finaleProgress;
      const cx = f.chapter.lengthX;
      const cy = 3.5;
      const alignU = smooth01(fu / 0.24);
      const implU = smooth01((fu - 0.24) / 0.28);
      // Swing behind & face-on to the monumental 42u Cathedral so all 5 concentric era rings fill the viewport!
      pos.set(cx - 2.0 * (1 - alignU), cy - 0.6 * (1 - alignU), 26.0 - 9.5 * alignU + 11.0 * implU);
      look.set(cx, cy, -2.8);
      fov = 54 + 24 * alignU - 14 * implU;
    }

    fov += this.screen.fovKick + exit.fovPunch;
    this.screen.fovKick = Math.max(0, this.screen.fovKick - dt * 10);

    if (hero.clockBoost > 1.05) fov += boostFovWidening(hero.clockBoost);

    const rate = Math.min(1, dt * (hero.inCorridor3D ? 8.5 : 10.5));
    this.camPos.lerp(pos, rate);
    this.camLook.lerp(look, rate);
    this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 8);
    this.camera.updateProjectionMatrix();

    // Ch V Phase 5.3 Cosmic Horizon Roll (Option 1B): true 3D camera-up roll driven by veilTime!
    // Holding SHIFT freezes the spinning universe mid-roll; releasing snaps it elastically back.
    const targetRoll =
      features.chrono && !this.reducedMotion && this.corridorK <= 0.001
        ? getHorizonRollAngle(hero.veilTime, heroBeat, f.chapter.meta.bpm)
        : 0;
    if (features.quantumPhase) {
      this.horizonRoll = this.reducedMotion ? 0 : gravityRoll(heroBeat);
    } else if (f.chapter.meta.id === 0) {
      this.horizonRoll = this.reducedMotion ? 0 : afterimageRoll(heroBeat);
    } else {
      this.horizonRoll += (targetRoll - this.horizonRoll) * Math.min(1, dt * 14);
    }
    if (Math.abs(this.horizonRoll) > 0.0005) {
      this.camera.up.set(-Math.sin(this.horizonRoll), Math.cos(this.horizonRoll), 0);
    } else {
      this.camera.up.set(0, 1, 0);
    }

    const sx = (Math.random() - 0.5) * this.screen.shake;
    const sy = (Math.random() - 0.5) * this.screen.shake;
    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }
}
