import * as THREE from 'three';
import { smooth01 } from './mathUtil';
import { Photon } from './Photon';
import { ERA_RENDER } from './eraRender';
import { PhosphorAfterglow } from './PhosphorAfterglow';
import type { ChapterFeatures } from '../core/types';
import type { ParticleSystem } from './ParticleSystem';
import { HERO_OVERLAY_LAYER } from './PostPipeline';
import type { PulseFx } from './PulseFx';
import type { WaveRibbon, WaveRibbonFrame } from './WaveRibbon';
import { CYAN, ERA_THEMES, GOLD, type EraTheme } from './theme';
import type { CollapseWho, ExitPose, FrameContext, ScreenImpulses, SingularityHeroState } from './types';

const BOW_SHOCK_VERTEX = /* glsl */ `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BOW_SHOCK_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vLocal;
uniform float uTime;
uniform float uStrength;

void main() {
  if (uStrength <= 0.005) discard;
  vec2 p = vLocal;
  // Apex sits right ahead of the hero's leading nose (+0.95), sweeping backward (-x) in a relativistic light cone!
  float dx = 0.95 - p.x;
  if (dx < -0.25) discard;
  float coneHalfY = max(0.0, dx) * 0.62 + 0.14;
  float distToWing = abs(abs(p.y) - coneHalfY);
  float behindApex = smoothstep(-0.18, 0.22, dx);
  float tailFade = 1.0 - smoothstep(1.2, 3.2, dx);
  float wingCore = exp(-pow(distToWing / 0.075, 2.0)) * behindApex * tailFade;
  float wingGlow = exp(-pow(distToWing / 0.28, 2.0)) * behindApex * tailFade;

  // Fine Cherenkov ripples streaming back inside the cone
  float insideCone = smoothstep(coneHalfY + 0.1, coneHalfY - 0.15, abs(p.y)) * smoothstep(0.1, 0.7, dx) * tailFade;
  float ripple = 0.55 + 0.45 * sin(dx * 9.0 - uTime * 24.0);

  // Blinding blue-white nose flash at apex
  float nose = exp(-length(p - vec2(0.88, 0.0)) * 3.8);

  vec3 col = vec3(0.26, 0.90, 1.0) * (wingGlow * 0.85 + insideCone * ripple * 0.26)
           + vec3(0.92, 0.99, 1.0) * (wingCore * 1.15 + nose * 1.35);
  float a = clamp((wingCore * 0.95 + wingGlow * 0.52 + insideCone * 0.22 + nose * 0.9), 0.0, 0.95) * uStrength;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}
`;

const DOPPLER_COLORS = [0xc8fcff, 0x3ce8ff, 0x7b6bff, 0xff469a, 0xff343e] as const;
const DOPPLER_OPACITIES = [0.64, 0.50, 0.36, 0.24, 0.15] as const;

/**
 * The hero: light in particle form, the Ch II bus contact anchor under it,
 * the Ch V Diegetic Chrono Halo, Gargantua near-miss tug / spaghettification capture / relativistic escape
 * (Lorentz photon-streak warp + light-cone bow shock + 5 Doppler chromatic afterimage ghosts),
 * the Wave Form ribbon, and the particle trail.
 */
export class HeroVisual {
  private readonly photon = new Photon();
  public reducedMotion = false;
  private group: THREE.Group;
  private light: THREE.PointLight;
  private shield: THREE.Mesh;
  private railGlow: THREE.Mesh;
  /** Ch V Diegetic Photon-Frame Chrono Halo (Option 2A): cyan arc draining on SHIFT, infinite gold ring at Surrender Wall. */
  private chronoHaloGroup: THREE.Group;
  private chronoTrackMat: THREE.MeshBasicMaterial;
  private chronoArcSegs: THREE.Mesh[] = [];
  private chronoArcMat: THREE.MeshBasicMaterial;
  private chronoInfRing: THREE.Mesh;
  private chronoInfMat: THREE.MeshBasicMaterial;

  /** Ch V Gargantua Relativistic Escape: light-cone bow shock chevron + 5 Doppler-shifted chromatic afterimages. */
  private bowShock: THREE.Mesh;
  private bowShockMat: THREE.ShaderMaterial;
  private dopplerGhosts: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];

  /** Chapter I (visual era 1): phosphor persistence, a short faint green echo of where the hero just was. */
  private afterglow: PhosphorAfterglow;

  /** Hero light intensity of the current skin (the chapter exit adds to it). */
  private lightBase = 0;
  private theme: EraTheme = ERA_THEMES[1];
  private trailTimer = 0;
  private pullSparkTimer = 0;
  private pullBlend = 0;
  private escapeBlend = 0;

  /** Singularity Capture state (when Gargantua sucks the hero in and spaghettifies them). */
  private captureActive = false;
  private captureImploded = false;
  private captureStart = new THREE.Vector3();

  /**
   * The hero's own drawables (photon body, shield, Chrono Halo, Wave Form ribbon). Under the 1987 chip raster
   * (era 2) they move to HERO_OVERLAY_LAYER, which PostPipeline draws at canvas size over the 640x360 world. The rail
   * contact anchor, the trail, sparks and Gargantua escape FX stay in the world raster; the hero light stays on
   * layer 0 so it keeps lighting the world.
   */
  private readonly crispParts: THREE.Object3D[] = [];
  private crisp = false;

  private readonly tmpColorA = new THREE.Color();
  private readonly tmpColorB = new THREE.Color();

  private ribbon: WaveRibbon;
  /** Per-frame ribbon input, filled in place. */
  private readonly ribbonFrame: WaveRibbonFrame = { x: 0, y: 0, z: 0, vy: 0, time: 0, primary: 0, secondary: 0, pulse: 0 };
  private particles: ParticleSystem;
  private pulses: PulseFx;
  private screen: ScreenImpulses;

  /** World position of the rendered hero body (after fly-in / capture offsets); read-only use. */
  public get worldPosition(): THREE.Vector3 {
    return this.group.position;
  }

  constructor(
    scene: THREE.Scene,
    ribbon: WaveRibbon,
    particles: ParticleSystem,
    pulses: PulseFx,
    screen: ScreenImpulses
  ) {
    this.ribbon = ribbon;
    this.particles = particles;
    this.pulses = pulses;
    this.screen = screen;

    // Particle Form Hero
    this.group = new THREE.Group();
    this.light = new THREE.PointLight(CYAN, 0, 16);
    this.light.position.set(0, 0.5, 1.8);
    this.shield = new THREE.Mesh(
      new THREE.SphereGeometry(0.84, 16, 12),
      new THREE.MeshBasicMaterial({
        color: CYAN,
        wireframe: true,
        transparent: true,
        opacity: 0.45
      })
    );
    this.shield.visible = false;
    this.group.add(this.photon, this.light, this.shield);
    scene.add(this.group);

    // Ch II Parallel Bus ground-rail contact anchor directly under hero (locks Z-depth visually!)
    this.railGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.06, 1.3),
      new THREE.MeshBasicMaterial({
        color: GOLD,
        transparent: true,
        opacity: 0.78
      })
    );
    this.railGlow.visible = false;
    scene.add(this.railGlow);

    // Ch V Diegetic Photon-Frame Halo (24 crisp radial arc segments + infinite Surrender gold aura)
    this.chronoHaloGroup = new THREE.Group();
    this.chronoTrackMat = new THREE.MeshBasicMaterial({
      color: CYAN,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.14,
      depthWrite: false
    });
    const track = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.13, 36), this.chronoTrackMat);
    this.chronoHaloGroup.add(track);

    this.chronoArcMat = new THREE.MeshBasicMaterial({
      color: CYAN,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const SEG_COUNT = 24;
    const segSpan = (Math.PI * 2) / SEG_COUNT;
    for (let i = 0; i < SEG_COUNT; i++) {
      const seg = new THREE.Mesh(
        new THREE.RingGeometry(1.04, 1.17, 2, 1, Math.PI * 0.5 - (i + 1) * segSpan + 0.03, segSpan - 0.06),
        this.chronoArcMat
      );
      this.chronoArcSegs.push(seg);
      this.chronoHaloGroup.add(seg);
    }

    this.chronoInfMat = new THREE.MeshBasicMaterial({
      color: 0xffe688,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    this.chronoInfRing = new THREE.Mesh(new THREE.RingGeometry(1.26, 1.42, 48), this.chronoInfMat);
    this.chronoHaloGroup.add(this.chronoInfRing);
    this.chronoHaloGroup.visible = false;
    scene.add(this.chronoHaloGroup);

    // Ch V Gargantua Relativistic Light-Cone Bow Shock Chevron
    this.bowShockMat = new THREE.ShaderMaterial({
      vertexShader: BOW_SHOCK_VERTEX,
      fragmentShader: BOW_SHOCK_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.bowShock = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 4.4), this.bowShockMat);
    this.bowShock.renderOrder = 9;
    this.bowShock.visible = false;
    scene.add(this.bowShock);

    // 5 Doppler-shifted Chromatic Afterimage Ghosts (blueshifted white-cyan -> violet -> redshifted crimson tail)
    const ghostGeom = new THREE.RingGeometry(0.24, 0.39, 32);
    for (let i = 0; i < DOPPLER_COLORS.length; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: DOPPLER_COLORS[i],
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(ghostGeom, mat);
      mesh.renderOrder = 7;
      mesh.visible = false;
      this.dopplerGhosts.push({ mesh, mat });
      scene.add(mesh);
    }

    this.afterglow = new PhosphorAfterglow(scene);

    for (const root of [this.photon, this.shield, this.chronoHaloGroup, ribbon.group]) {
      root.traverse(o => {
        if ((o as THREE.Mesh).isMesh || (o as THREE.Line).isLine) this.crispParts.push(o);
      });
    }
  }

  /** Era 2: put the hero's drawables on the crisp overlay layer (or back on layer 0). */
  private setCrisp(on: boolean): void {
    if (on === this.crisp) return;
    this.crisp = on;
    const layer = on ? HERO_OVERLAY_LAYER : 0;
    for (const o of this.crispParts) o.layers.set(layer);
  }

  /** Adopt the light and wave colors of this era. */
  public applyTheme(theme: EraTheme): void {
    this.theme = theme;
    const lights = theme.lights;
    this.light.intensity = lights.hero;
    this.lightBase = this.light.intensity;
    this.light.color.setHex(lights.heroColor);
  }

  /** Reset transient FX on restart or seek: Gargantua pull/escape/capture and the Chapter I phosphor afterglow. */
  public resetSingularityFx(): void {
    this.afterglow.reset();
    this.pullBlend = 0;
    this.escapeBlend = 0;
    this.captureActive = false;
    this.captureImploded = false;
    this.bowShock.visible = false;
    for (const g of this.dopplerGhosts) g.mesh.visible = false;
  }

  /** Chapter exit: extra hero-light intensity on top of the skin's (0 = back to normal). */
  public setLightBoost(extra: number): void {
    this.light.intensity = this.lightBase + extra;
  }

  /** Epilogue: no hero. */
  public hide(): void {
    this.group.visible = false;
    this.afterglow.reset();
    this.railGlow.visible = false;
    this.chronoHaloGroup.visible = false;
    this.bowShock.visible = false;
    for (const g of this.dopplerGhosts) g.mesh.visible = false;
    this.ribbon.hide();
  }

  /** Localized photon or continuous wave. */
  public update(
    f: FrameContext,
    features: ChapterFeatures,
    collapseWho: CollapseWho,
    exit: ExitPose,
    singularity?: SingularityHeroState
  ): void {
    const { hero, time, dt, spectrum } = f;
    this.setCrisp(ERA_RENDER[f.visualEra].target === 'chip');
    const exitGone = exit.released;
    const hx = hero.x + 0.5;
    const hy = hero.y + 0.5;
    const hz = hero.z;

    // Chapter I afterglow: no trail outside era 1, and none across a death / respawn.
    if (f.visualEra !== 1 || !hero.alive) this.afterglow.reset();

    // ---- Cinematic Spaghettification & Capture into Gargantua (when player fails to hold SHIFT) ----
    if (!hero.alive && collapseWho === 'singularity' && singularity) {
      this.chronoHaloGroup.visible = false;
      this.railGlow.visible = false;
      this.bowShock.visible = false;
      for (const g of this.dopplerGhosts) g.mesh.visible = false;
      this.ribbon.hide();

      if (!this.captureActive) {
        this.captureActive = true;
        this.captureImploded = false;
        // Start seamlessly from where the pull displaced the photon.
        const p2 = this.pullBlend * this.pullBlend;
        this.captureStart.set(hx + p2 * 0.35, hy + p2 * 0.85, hz - this.pullBlend * 0.25);
      }

      const u = Math.max(0, Math.min(1, hero.deathTimer / 0.72));
      if (u < 0.98) {
        this.group.visible = true;
        const ease = u * u * (0.35 + 0.65 * u);
        const arc = Math.sin(u * Math.PI) * 1.15;
        const cx = this.captureStart.x + (singularity.coreX - this.captureStart.x) * ease;
        const cy = this.captureStart.y + (singularity.coreY - this.captureStart.y) * ease + arc;
        const cz = this.captureStart.z + (singularity.coreZ - this.captureStart.z) * ease;
        this.group.position.set(cx, cy, cz);

        // Point straight toward the singularity core & spaghettify thin!
        const ang = Math.atan2(singularity.coreY - cy, singularity.coreX - cx);
        this.group.rotation.set(0, 0, ang);
        const shrink = 1 - smooth01((u - 0.74) / 0.26);
        const sx = (1.25 + u * 3.15) * shrink;
        const sy = Math.max(0.06, (0.82 - u * 0.72) * shrink);
        this.group.scale.set(sx, sy, Math.max(0.08, shrink));

        // Gravitational redshift: bright cyan -> molten amber -> deep crimson (#ff182c)
        const tint = this.tmpColorA.setHex(0x62f4ff).lerp(this.tmpColorB.setHex(0xff1628), u);
        this.photon.update(5, this.reducedMotion ? 0 : time, tint.getHex());

        this.pullSparkTimer += dt;
        if (this.pullSparkTimer >= 0.022) {
          this.pullSparkTimer = 0;
          this.particles.pullSpark(
            cx,
            cy,
            cz,
            singularity.coreX,
            singularity.coreY,
            singularity.coreZ,
            u > 0.45 ? 0xff2238 : 0xff9a34,
            0.15,
            0.34
          );
        }
      } else {
        this.group.visible = false;
        if (!this.captureImploded) {
          this.captureImploded = true;
          this.pulses.spawnWave(
            singularity.coreX,
            singularity.coreY,
            -1.0,
            0xff2842,
            'collapse_ring',
            0.44,
            5.8,
            0.2,
            0.96
          );
          this.particles.burst(singularity.coreX, singularity.coreY, -1.2, 34, 0xff2842, 9.5, 0.18, 0.55);
          this.particles.burst(singularity.coreX, singularity.coreY, -1.2, 16, 0xffb84d, 7.5, 0.15, 0.45);
          this.screen.addShake(0.65);
          this.screen.triggerFlash(0.45);
        }
      }
      return;
    }

    this.captureActive = false;
    this.captureImploded = false;

    const blinkHide = hero.invulnTimer > 0 && Math.floor(time * 24) % 2 === 1;
    // When the Echo Twin collapses, the hero stays frozen in view while the twin fractures.
    this.group.visible =
      (hero.alive || (collapseWho === 'twin' && hero.mirrorActive)) && !hero.waveForm && !blinkHide && !exitGone;
    // Parallel-bus contact anchor + bus tint: they show which bus the hero rides (gameplay -> chapter features).
    const busB = features.busB;
    this.railGlow.visible = hero.alive && busB && !hero.waveForm;

    if (!hero.alive) {
      this.chronoHaloGroup.visible = false;
      this.bowShock.visible = false;
      for (const g of this.dopplerGhosts) g.mesh.visible = false;
      this.ribbon.hide();
      return;
    }

    // ---- Smooth Gargantua Near-Miss Pull & Relativistic Escape envelopes ----
    const targetPull = singularity ? singularity.pull : 0;
    const targetEscape = singularity ? singularity.escape : 0;
    // Pull ramps steadily as you near the rim, and SNAPS back quickly the instant you press SHIFT!
    const pullRate = targetPull < this.pullBlend ? 20 : 10;
    this.pullBlend += (targetPull - this.pullBlend) * Math.min(1, dt * pullRate);
    this.escapeBlend += (targetEscape - this.escapeBlend) * Math.min(1, dt * 13);

    const pb = this.pullBlend;
    const eb = this.escapeBlend;
    const p2 = pb * pb;
    const visX = hx + p2 * 0.35;
    const visY = hy + p2 * 0.85;
    const visZ = hz - pb * 0.25;

    // Ch V Diegetic Chrono Halo (visible in both Particle & Wave Form!)
    const showHalo = features.chrono && !exitGone && !blinkHide;
    this.chronoHaloGroup.visible = showHalo;
    if (showHalo) {
      this.chronoHaloGroup.position.set(visX, visY, visZ);
      const active = hero.chronoActive;
      const inf = hero.chronoInfinite;
      const litCount = inf ? this.chronoArcSegs.length : Math.round(hero.chronoEnergy * this.chronoArcSegs.length);
      for (let i = 0; i < this.chronoArcSegs.length; i++) {
        this.chronoArcSegs[i].visible = i < litCount;
      }
      this.chronoArcMat.color.setHex(inf ? 0xfff0a8 : active ? 0x98ffff : pb > 0.35 ? 0xffaa44 : CYAN);
      this.chronoArcMat.opacity = inf ? 0.96 : active ? 0.92 : hero.chronoEnergy < 0.98 ? 0.55 : 0.28 + pb * 0.35;
      this.chronoTrackMat.opacity = active ? 0.25 : 0.12 + pb * 0.15;
      const haloScale =
        (inf ? 1.24 + Math.sin(time * 9.0) * 0.06 : active ? 1.12 + eb * 0.14 : 0.98) *
        (exit.flying ? exit.shrink() : 1);
      this.chronoHaloGroup.scale.setScalar(haloScale);
      this.chronoHaloGroup.rotation.z = inf ? time * 1.4 : active ? 0 : time * (0.25 + pb * 1.6);
      this.chronoInfRing.visible = inf;
      if (inf) {
        this.chronoInfMat.opacity = 0.72 + 0.24 * Math.sin(time * 11.0);
        this.chronoInfRing.rotation.z = -time * 2.2;
      }
    }

    // Hero transform: combines base physics squash/stretch with near-miss gravitational lean & Lorentz escape warp!
    this.group.position.set(visX, visY, visZ);
    let rotZ = hero.inCorridor3D ? 0 : hero.rotation;
    if (pb > 0.01 && singularity) {
      const pullAng = Math.atan2(singularity.coreY - visY, singularity.coreX - visX);
      rotZ = rotZ * (1 - pb * 0.7) + pullAng * (pb * 0.55);
    }
    if (eb > 0.01) {
      // Lorentz photon streak slices razor-flat along the escape trajectory!
      rotZ *= 1 - eb;
    }
    this.group.rotation.z = rotZ;
    this.group.rotation.x = hero.inCorridor3D ? -hero.rotation * 0.5 : 0;

    const sx = hero.scaleX * (1 + pb * 0.32 + eb * 0.98);
    const sy = hero.scaleY * (1 - pb * 0.22 - eb * 0.52);
    this.group.scale.set(sx, Math.max(0.32, sy), 1 - eb * 0.25);

    if (exit.flying) {
      // Drawn into the final portal: spinning faster and faster as it shrinks into a point of light
      this.group.scale.multiplyScalar(exit.shrink());
      this.group.rotation.z += exit.spin;
    }
    this.shield.visible = hero.shieldCharges > 0;
    if (this.shield.visible) this.shield.rotation.y = time * 2.2;

    const tint = features.quantumPhase
      ? hero.quantumPhase === 'retro' ? 0x44ff77 : CYAN
      : busB && hero.busLayer === 'b' ? 0xc07aff : ERA_RENDER[f.visualEra].photonTint;
    const color = this.tmpColorA.setHex(tint);
    if (pb > eb) color.lerp(this.tmpColorB.setHex(0xff943b), pb);
    else if (eb > 0) color.lerp(this.tmpColorB.setHex(0xeeffff), eb);
    this.photon.update(f.visualEra, this.reducedMotion ? 0 : f.musicTime, color.getHex());
    if (f.visualEra === 1) {
      // Hidden (history kept) while the body is hidden or blinking after a hit, so the echo never adds a flicker.
      const showEcho = this.group.visible && hero.invulnTimer <= 0;
      this.afterglow.update(f.musicTime, this.group.position, this.group.scale, color, showEcho, this.reducedMotion);
    }
    this.light.color.copy(color);
    this.light.intensity = this.lightBase + eb * 4;

    // Near-miss gravitational suction sparks ripped straight off the hero into Gargantua's Event Horizon!
    if (pb > 0.14 && singularity && !exitGone) {
      this.pullSparkTimer += dt;
      const interval = Math.max(0.022, 0.085 - pb * 0.062);
      if (this.pullSparkTimer >= interval) {
        this.pullSparkTimer = 0;
        this.particles.pullSpark(
          visX,
          visY,
          visZ,
          singularity.coreX,
          singularity.coreY,
          singularity.coreZ,
          Math.random() < 0.65 ? 0xffae42 : 0xff5a3c,
          0.12 + pb * 0.06,
          0.42
        );
      }
    }

    // Relativistic Light-Cone Bow Shock Chevron + 5 Doppler-Shifted Chromatic Afterimage Ghosts!
    const showEscapeFx = eb > 0.02 && !hero.waveForm && !exitGone && !blinkHide;
    this.bowShock.visible = showEscapeFx;
    if (showEscapeFx) {
      this.bowShock.position.set(visX + 0.18, visY, visZ + 0.14);
      this.bowShock.scale.set(0.75 + eb * 0.45, 0.7 + eb * 0.4, 1);
      this.bowShockMat.uniforms.uTime.value = time;
      this.bowShockMat.uniforms.uStrength.value = eb;
    }
    for (let i = 0; i < this.dopplerGhosts.length; i++) {
      const g = this.dopplerGhosts[i];
      g.mesh.visible = showEscapeFx;
      if (!showEscapeFx) continue;
      const lag = (i + 1) * (0.48 + 0.34 * eb);
      const taper = 1 - i * 0.08;
      g.mesh.position.set(visX - lag, visY + Math.sin(time * 18 - i * 1.1) * 0.04 * eb, visZ - (i + 1) * 0.04);
      g.mesh.rotation.set(0, 0, rotZ);
      g.mesh.scale.set(sx * taper, Math.max(0.28, sy * taper), 0.7);
      g.mat.opacity = DOPPLER_OPACITIES[i] * eb;
    }

    // Ch II Parallel Bus visual cue: hero & floor contact anchor shift cleanly Gold (Trace A) <-> Electric Violet (Trace B)!
    if (busB) {
      const onB = hero.busLayer === 'b';
      this.railGlow.position.set(hx, 0.06, hz);
      const railScale = Math.max(0.55, 1.0 - hero.y * 0.09);
      this.railGlow.scale.set(railScale, 1, railScale);
      const rMat = this.railGlow.material as THREE.MeshBasicMaterial;
      rMat.color.setHex(onB ? 0xe096ff : GOLD);
      rMat.opacity = onB ? 0.85 : 0.58;
    }

    const wave = this.theme.wave;
    const retro = hero.quantumPhase === 'retro';
    const wavePrimary = retro && wave.retroPrimary !== undefined ? wave.retroPrimary : wave.primary;
    const waveSecondary =
      retro && wave.retroSecondary !== undefined
        ? wave.retroSecondary
        : features.mirror && hero.mirrorActive && wave.duetSecondary !== undefined
          ? wave.duetSecondary // rose belongs to the twin's ribbon while the duet is active
          : wave.secondary;
    const audioPulse = Math.min(1, spectrum.bass * 0.65 + spectrum.mid * 0.35);
    if (hero.waveForm && !blinkHide && !exitGone) {
      const rf = this.ribbonFrame;
      rf.x = hx;
      rf.y = hy;
      rf.z = hz;
      rf.vy = hero.vy;
      rf.time = time;
      rf.primary = wavePrimary;
      rf.secondary = waveSecondary;
      rf.pulse = audioPulse;
      this.ribbon.update(rf);
    } else {
      this.ribbon.hide();
    }

    this.trailTimer += dt;
    if (f.visualEra !== 1 && !hero.waveForm && !exitGone && this.trailTimer >= 0.028) {
      this.trailTimer = 0;
      this.particles.trail(visX - 0.5, visY - 0.05, visZ, f.visualEra);
    }
  }
}
