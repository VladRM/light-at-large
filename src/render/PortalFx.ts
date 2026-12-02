import * as THREE from 'three';
import type { EraId, HeroState } from '../core/types';
import type { ItemVisual, PortalInfo } from './items/types';
import type { ParticleSystem } from './ParticleSystem';
import type { PulseFx } from './PulseFx';
import { ERA_THEMES, WHITE } from './theme';
import type { ExitCameraView, ExitPose, ScreenImpulses } from './types';
import type { WaveRibbon } from './WaveRibbon';

function smooth01(t: number): number {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/** Chapter-exit fly-in / release phases. */
const EXIT_NONE = 0;
const EXIT_FLYING = 1;
const EXIT_RELEASED = 2;

const TWIN_ROSE = 0xff9cc8;

/** What PortalFx drives besides its own meshes. */
export interface PortalFxDeps {
  readonly pulses: Pick<PulseFx, 'spawnPortal' | 'discGeom'>;
  readonly particles: ParticleSystem;
  readonly screen: ScreenImpulses;
  /** The hero light brightens as the hero becomes a point of light. */
  readonly heroLight: { setLightBoost(extra: number): void };
  /** Wave Form ribbons (hero + twin) that are absorbed into the portal with the bodies. */
  readonly ribbons: readonly WaveRibbon[];
}

/**
 * Portal FX: the shared "went through a doorway" pulse of every gate pass, and the chapter exit — the hero (and the
 * Ch IV twin) drawn into the final portal (fly-in progress driven by main.ts), the release burst and the collapse.
 */
export class PortalFx implements ExitPose, ExitCameraView {
  /** prefers-reduced-motion: the portal FX keep their shakes / flashes gentle. */
  public reducedMotion = false;

  private deps: PortalFxDeps;
  private state = EXIT_NONE;
  private u = 0;
  private age = 0;
  private spinAcc = 0;
  private implodeTimer = 0;
  private chargeRings = 0;
  private exitVisual: ItemVisual | null = null;
  private exitPortal: PortalInfo = { x: 0, y: 0, z: 0, r: 1.6, rotY: -Math.PI * 0.42, sx: 0.78, color: 0xffffff };
  private exitMirror = false;
  private accent = 0xffffff;
  private focusK = 0;
  private flareK = 0;
  private fovPunchK = 0;
  private flareWhite = new THREE.Color(0xffffff);
  /** Release lens flare: world centre and tint (see `flare`). */
  public readonly flarePos = new THREE.Vector3();
  public readonly flareTint = new THREE.Color();
  // The light the hero (and the Ch IV twin) becomes as the final portal draws it in.
  private glow: THREE.Group;
  private glowHalo: THREE.MeshBasicMaterial;
  private glowCore: THREE.MeshBasicMaterial;
  private twinGlow: THREE.Group;
  private twinGlowHalo: THREE.MeshBasicMaterial;
  private twinGlowCore: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene, deps: PortalFxDeps) {
    this.deps = deps;
    const disc = deps.pulses.discGeom;
    const makeGlow = (): { grp: THREE.Group; halo: THREE.MeshBasicMaterial; core: THREE.MeshBasicMaterial } => {
      const halo = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const core = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const grp = new THREE.Group();
      const haloMesh = new THREE.Mesh(disc, halo);
      const coreMesh = new THREE.Mesh(disc, core);
      coreMesh.scale.setScalar(0.34);
      coreMesh.position.z = 0.02;
      grp.add(haloMesh, coreMesh);
      grp.visible = false;
      scene.add(grp);
      return { grp, halo, core };
    };
    const g1 = makeGlow();
    this.glow = g1.grp;
    this.glowHalo = g1.halo;
    this.glowCore = g1.core;
    const g2 = makeGlow();
    this.twinGlow = g2.grp;
    this.twinGlowHalo = g2.halo;
    this.twinGlowCore = g2.core;
  }

  // ---- ExitPose / ExitCameraView ------------------------------------------------------------------

  public get flying(): boolean {
    return this.state === EXIT_FLYING;
  }

  public get released(): boolean {
    return this.state === EXIT_RELEASED;
  }

  public get spin(): number {
    return this.spinAcc;
  }

  /** Hero (and twin) size while being drawn in (1 = normal). */
  public shrink(): number {
    if (this.state === EXIT_FLYING) return 1 - 0.94 * smooth01((this.u - 0.12) / 0.88);
    return this.state === EXIT_RELEASED ? 0 : 1;
  }

  public get focus(): number {
    return this.focusK;
  }

  public get mirror(): boolean {
    return this.exitMirror;
  }

  public get portal(): Readonly<PortalInfo> {
    return this.exitPortal;
  }

  public get fovPunch(): number {
    return this.fovPunchK;
  }

  /** Release lens flare strength (0 = none). */
  public get flare(): number {
    return this.flareK;
  }

  /** The exit portal's visual while the exit runs (its doorways are scaled by `doorScale`). */
  public get visual(): ItemVisual | null {
    return this.exitVisual;
  }

  /** Scale of the exit portal's rings: charging while the hero is drawn in, then flare and collapse. */
  public doorScale(time: number): number {
    if (this.state === EXIT_FLYING) {
      const u = this.u;
      return 1 + 0.12 * u + 0.035 * Math.sin(time * 38) * u;
    }
    const b = this.age;
    if (b < 0.09) return 1.12 + 0.5 * (b / 0.09);
    return Math.max(0.001, 1.62 * (1 - smooth01((b - 0.09) / 0.5)));
  }

  // ---- gate pass ------------------------------------------------------------------------------------

  /** Shared portal-pass FX of a gate's doorway (`mirrorChapter`: Ch IV duet, the twin passes the reflection). */
  public passFx(v: ItemVisual, hero: Readonly<HeroState> | undefined, mirrorChapter: boolean): void {
    const P = v.portal;
    if (!P) return;
    v.passAge = 0;
    const rm = this.reducedMotion;
    const bodyY = hero ? hero.y + 0.5 : P.y;
    const bodyZ = hero ? hero.z : P.z;
    this.emitPass(P, P.y, P.color, bodyY, bodyZ, 24);
    // Ch IV duet: the twin goes through the rose reflection of the same portal under the glass.
    if (mirrorChapter && hero?.mirrorActive) {
      this.emitPass(P, -P.y, TWIN_ROSE, hero.mirrorY + 0.5, bodyZ, 16);
    }
    this.deps.screen.addShake(rm ? 0.03 : 0.08);
    this.deps.screen.triggerFlash(rm ? 0.05 : 0.14);
    if (!rm) this.deps.screen.kickFov(3.2);
  }

  /** The shared "I went through something" FX at one portal centre (cy) for a body passing at bodyY. */
  private emitPass(P: PortalInfo, cy: number, color: number, bodyY: number, bodyZ: number, sparks: number): void {
    const pulses = this.deps.pulses;
    const particles = this.deps.particles;
    // Shockwave in the portal's own plane + a brief surge across its field
    pulses.spawnPortal('portal_ring', P.x, cy, P.z, color, P.rotY, P.sx, 0.5, P.r * 1.0, P.r * 2.7, 0.95);
    pulses.spawnPortal('portal_ring', P.x, cy, P.z, 0xffffff, P.rotY, P.sx, 0.36, P.r * 0.9, P.r * 1.75, 0.65, 0.05);
    pulses.spawnPortal('portal_disc', P.x, cy, P.z, color, P.rotY, P.sx, 0.3, P.r * 0.92, P.r * 1.06, 0.5);
    // Camera-facing ripple around the body, so the pass reads even where the doorway is seen edge-on
    pulses.spawnPortal('portal_ring', P.x, bodyY, bodyZ + 0.15, color, 0, 1, 0.42, 0.45, 2.3, 0.55);
    // Sparks pulled through along the travel direction
    particles.spray(P.x + 0.15, bodyY, bodyZ, sparks, color, 12, 0.5, 0.15, 0.45);
    particles.spray(P.x + 0.15, bodyY, bodyZ, Math.round(sparks * 0.4), 0xffffff, 16, 0.3, 0.1, 0.3);
  }

  // ---- chapter exit: drawn into the final portal ------------------------------------------------

  /**
   * Start drawing the hero (and the Ch IV twin) into the final portal `v` (null: a portal just ahead of the hero).
   * Returns the portal centre.
   */
  public begin(
    v: ItemVisual | null,
    hero: Readonly<HeroState>,
    visualEra: EraId,
    mirrorChapter: boolean
  ): { x: number; y: number; z: number } {
    this.clear();
    const P = this.exitPortal;
    if (v?.portal) {
      Object.assign(P, v.portal);
    } else {
      P.x = hero.x + 1.1;
      P.y = hero.y + 0.5;
      P.z = hero.z;
      P.r = 1.6;
      P.rotY = -Math.PI * 0.42;
      P.sx = 0.78;
      P.color = 0xffffff;
      P.twinColor = undefined;
    }
    this.exitVisual = v;
    this.state = EXIT_FLYING;
    this.exitMirror = mirrorChapter && hero.mirrorActive;
    this.accent = P.color === WHITE ? ERA_THEMES[visualEra].palette.accent : P.color;

    // Contact: the portal catches the light
    const rm = this.reducedMotion;
    const pulses = this.deps.pulses;
    pulses.spawnPortal('portal_ring', P.x, P.y, P.z, this.accent, P.rotY, P.sx, 0.45, P.r, P.r * 2.0, 0.8);
    pulses.spawnPortal('portal_disc', P.x, P.y, P.z, this.accent, P.rotY, P.sx, 0.35, P.r * 0.95, P.r * 1.05, 0.45);
    if (this.exitMirror) {
      const tc = P.twinColor ?? TWIN_ROSE;
      pulses.spawnPortal('portal_ring', P.x, -P.y, P.z, tc, P.rotY, P.sx, 0.45, P.r, P.r * 2.0, 0.7);
      pulses.spawnPortal('portal_disc', P.x, -P.y, P.z, tc, P.rotY, P.sx, 0.35, P.r * 0.95, P.r * 1.05, 0.4);
    }
    this.deps.screen.triggerFlash(rm ? 0.06 : 0.18);
    this.deps.screen.addShake(rm ? 0.03 : 0.1);
    return { x: P.x, y: P.y, z: P.z };
  }

  /** Fly-in progress (0..1), driven by main.ts while it moves the hero into the portal. */
  public setProgress(u: number): void {
    if (this.state === EXIT_FLYING) this.u = Math.max(0, Math.min(1, u));
  }

  /** The hero is in: the portal releases the big burst and collapses. */
  public release(): void {
    if (this.state !== EXIT_FLYING) return;
    this.state = EXIT_RELEASED;
    this.age = 0;
    this.u = 1;
    const P = this.exitPortal;
    const rm = this.reducedMotion;
    this.emitBurst(P.y, this.accent, 1);
    if (this.exitMirror) this.emitBurst(-P.y, P.twinColor ?? TWIN_ROSE, 0.7);
    this.deps.screen.triggerFlash(rm ? 0.3 : 0.8);
    this.deps.screen.addShake(rm ? 0.06 : 0.45);
    this.flareK = rm ? 0.45 : 1.0;
    this.flarePos.set(P.x, this.exitMirror ? 0 : P.y, P.z);
    this.flareTint.setHex(this.accent).lerp(this.flareWhite, 0.35);
    if (!rm) this.fovPunchK = 7;
  }

  private emitBurst(cy: number, color: number, k: number): void {
    const P = this.exitPortal;
    const r = P.r;
    const pulses = this.deps.pulses;
    const particles = this.deps.particles;
    // Shockwaves in the portal's plane (staggered), then camera-facing ones that sweep the whole frame
    pulses.spawnPortal('portal_ring', P.x, cy, P.z, color, P.rotY, P.sx, 1.0, r, r * 9, 0.95);
    pulses.spawnPortal('portal_ring', P.x, cy, P.z, 0xffffff, P.rotY, P.sx, 0.75, r * 0.8, r * 6, 0.8, 0.06);
    pulses.spawnPortal('portal_ring', P.x, cy, P.z, color, P.rotY, P.sx, 1.3, r, r * 13, 0.6, 0.16);
    pulses.spawnPortal('portal_disc', P.x, cy, P.z, color, P.rotY, P.sx, 0.5, r * 0.9, r * 1.5, 0.85);
    pulses.spawnPortal('portal_ring', P.x, cy, P.z + 0.3, color, 0, 1, 1.1, 0.6, 15 * k, 0.85);
    pulses.spawnPortal('portal_ring', P.x, cy, P.z + 0.3, 0xffffff, 0, 1, 0.6, 0.4, 8 * k, 0.7, 0.04);
    // Bloom: a soft accent disc and a white-hot core
    pulses.spawnPortal('portal_disc', P.x, cy, P.z + 0.35, color, 0, 1, 0.55, 0.5, 4.5 * k, 0.75);
    pulses.spawnPortal('portal_disc', P.x, cy, P.z + 0.4, 0xffffff, 0, 1, 0.3, 0.3, 1.8 * k, 0.75);
    particles.burst(P.x, cy, P.z, Math.round(64 * k), color, 15, 0.26, 1.0);
    particles.burst(P.x, cy, P.z, Math.round(30 * k), 0xffffff, 10, 0.18, 0.8);
    // The release streams on through the portal, along the direction of travel
    particles.spray(P.x + 0.2, cy, P.z, Math.round(40 * k), color, 20, r * 0.8, 0.2, 0.8);
  }

  /** Abort / finish the exit: restore the portal's doorways, the hero light and the ribbons. */
  public clear(): void {
    if (this.exitVisual?.doorways) for (const d of this.exitVisual.doorways) d.scale.setScalar(1);
    this.exitVisual = null;
    this.state = EXIT_NONE;
    this.u = 0;
    this.age = 0;
    this.spinAcc = 0;
    this.implodeTimer = 0;
    this.chargeRings = 0;
    this.focusK = 0;
    this.flareK = 0;
    this.fovPunchK = 0;
    this.exitMirror = false;
    this.glow.visible = false;
    this.twinGlow.visible = false;
    this.deps.heroLight.setLightBoost(0);
    for (const rb of this.deps.ribbons) {
      rb.absorbScale = 1;
      rb.absorbPull = 0;
    }
  }

  public update(dt: number, time: number, hero: Readonly<HeroState>): void {
    if (this.state === EXIT_NONE) return;
    const P = this.exitPortal;
    const twinCol = P.twinColor ?? TWIN_ROSE;
    const hx = hero.x + 0.5;
    const hy = hero.y + 0.5;
    const { particles, pulses, heroLight, ribbons } = this.deps;
    if (this.state === EXIT_FLYING) {
      const u = this.u;
      this.focusK = Math.min(1, this.focusK + dt / 0.6);
      this.spinAcc += dt * (3 + 22 * u * u);
      const shrink = this.shrink();
      const pull = Math.min(1, dt * (2 + 16 * u));
      for (const rb of ribbons) {
        rb.absorbScale = shrink;
        rb.absorbPull = pull;
      }

      // Light drawn into the portal from all around
      this.implodeTimer += dt;
      while (this.implodeTimer >= 0.035) {
        this.implodeTimer -= 0.035;
        particles.implode(P.x, P.y, P.z + 0.2, 2, this.accent, P.r * 2.2, 0.14, 0.38);
        if (this.exitMirror) particles.implode(P.x, -P.y, P.z + 0.2, 1, twinCol, P.r * 2.2, 0.13, 0.38);
      }
      // Three rings contracting into the aperture over the fly-in
      const want = Math.min(3, Math.floor(u * 3) + 1);
      while (this.chargeRings < want) {
        this.chargeRings++;
        pulses.spawnPortal('portal_ring', P.x, P.y, P.z, this.accent, P.rotY, P.sx, 0.45, P.r * 2.6, P.r * 0.85, 0.75);
        if (this.exitMirror) {
          pulses.spawnPortal('portal_ring', P.x, -P.y, P.z, twinCol, P.rotY, P.sx, 0.45, P.r * 2.6, P.r * 0.85, 0.6);
        }
      }

      // The hero becomes a point of light
      const g = smooth01(u / 0.85);
      const flick = 0.07 * Math.sin(time * 31) * g;
      this.glow.visible = true;
      this.glow.position.set(hx, hy, hero.z + 0.6);
      this.glow.scale.setScalar(0.45 + 0.85 * g + flick);
      this.glowHalo.color.setHex(this.accent);
      this.glowHalo.opacity = 0.16 + 0.5 * g;
      this.glowCore.opacity = 0.3 + 0.7 * g;
      heroLight.setLightBoost(7 * g);
      this.twinGlow.visible = this.exitMirror;
      if (this.exitMirror) {
        this.twinGlow.position.set(hx, hero.mirrorY + 0.5, hero.z + 0.6);
        this.twinGlow.scale.setScalar(0.45 + 0.8 * g + flick);
        this.twinGlowHalo.color.setHex(twinCol);
        this.twinGlowHalo.opacity = 0.14 + 0.45 * g;
        this.twinGlowCore.opacity = 0.25 + 0.65 * g;
      }
    } else {
      this.age += dt;
      const b = this.age;
      // The point of light blooms out with the release, then is gone
      const f = Math.max(0, 1 - b / 0.35);
      this.glow.visible = f > 0;
      this.glow.scale.setScalar(1.6 + 7 * b);
      this.glowHalo.opacity = 0.66 * f;
      this.glowCore.opacity = f;
      this.twinGlow.visible = this.exitMirror && f > 0;
      this.twinGlow.scale.setScalar(1.5 + 6 * b);
      this.twinGlowHalo.opacity = 0.6 * f;
      this.twinGlowCore.opacity = 0.9 * f;
      heroLight.setLightBoost(7 * Math.max(0, 1 - b / 0.5));
      for (const rb of ribbons) rb.absorbScale = 0;
    }
    this.flareK = Math.max(0, this.flareK - dt * 1.1);
    this.fovPunchK *= Math.exp(-dt * 3.2);
  }
}
