import * as THREE from 'three';
import type { ChapterFeatures } from '../core/types';
import type { ParticleSystem } from './ParticleSystem';
import type { WaveRibbon } from './WaveRibbon';
import { CYAN, ERA_THEMES, GOLD, type EraTheme } from './theme';
import type { CollapseWho, ExitPose, FrameContext } from './types';

/**
 * The hero: Particle Square (box + inner + edges + shield + point light), the Ch II bus contact anchor under it,
 * the Wave Form ribbon (owned by SceneManager, driven here) and the particle trail.
 */
export class HeroVisual {
  private group: THREE.Group;
  private box: THREE.Mesh;
  private inner: THREE.Mesh;
  private wire: THREE.LineSegments;
  private light: THREE.PointLight;
  private shield: THREE.Mesh;
  private railGlow: THREE.Mesh;
  /** Hero light intensity of the current skin (the chapter exit adds to it). */
  private lightBase = 0;
  private theme: EraTheme = ERA_THEMES[1];
  private trailTimer = 0;
  private ribbon: WaveRibbon;
  private particles: ParticleSystem;

  constructor(scene: THREE.Scene, ribbon: WaveRibbon, particles: ParticleSystem) {
    this.ribbon = ribbon;
    this.particles = particles;

    // Particle Form Hero
    this.group = new THREE.Group();
    const boxGeom = new THREE.BoxGeometry(0.98, 0.98, 0.98);
    this.box = new THREE.Mesh(
      boxGeom,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x44ff77,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.5
      })
    );
    this.inner = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.44, 1.02),
      new THREE.MeshBasicMaterial({ color: 0x04080c })
    );
    this.wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeom),
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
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
    this.group.add(this.box, this.inner, this.wire, this.light, this.shield);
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
  }

  /** Adopt a skin: hero light and particle-box colours. */
  public applyTheme(theme: EraTheme): void {
    this.theme = theme;
    const lights = theme.lights;
    this.light.intensity = lights.hero;
    this.lightBase = this.light.intensity;
    this.light.color.setHex(lights.heroColor);
    this.style();
  }

  /** Chapter exit: extra hero-light intensity on top of the skin's (0 = back to normal). */
  public setLightBoost(extra: number): void {
    this.light.intensity = this.lightBase + extra;
  }

  /** Epilogue: no hero. */
  public hide(time: number): void {
    this.group.visible = false;
    this.railGlow.visible = false;
    this.ribbon.update(false, 0, 0, 0, 0, time, CYAN, GOLD, 0);
  }

  /** Particle Square OR Uncollapsed Wave Ribbon. */
  public update(f: FrameContext, features: ChapterFeatures, collapseWho: CollapseWho, exit: ExitPose): void {
    const { hero, time, dt, spectrum } = f;
    const exitGone = exit.released;
    const hx = hero.x + 0.5;
    const hy = hero.y + 0.5;
    const hz = hero.z;

    const blinkHide = hero.invulnTimer > 0 && Math.floor(time * 24) % 2 === 1;
    // When the Echo Twin collapses, the hero stays frozen in view while the twin fractures.
    this.group.visible =
      (hero.alive || (collapseWho === 'twin' && hero.mirrorActive)) && !hero.waveForm && !blinkHide && !exitGone;
    // Parallel-bus contact anchor + bus tint: they show which bus the hero rides (gameplay -> chapter features).
    const busB = features.busB;
    this.railGlow.visible = hero.alive && busB && !hero.waveForm;

    if (!hero.alive) {
      this.ribbon.update(false, hx, hy, hz, 0, time, CYAN, GOLD, 0);
      return;
    }

    this.group.position.set(hx, hy, hz);
    this.group.rotation.z = hero.inCorridor3D ? 0 : hero.rotation;
    this.group.rotation.x = hero.inCorridor3D ? -hero.rotation * 0.5 : 0;
    this.group.scale.set(hero.scaleX, hero.scaleY, 1);
    if (exit.flying) {
      // Drawn into the final portal: spinning faster and faster as it shrinks into a point of light
      this.group.scale.multiplyScalar(exit.shrink());
      this.group.rotation.z += exit.spin;
    }
    this.shield.visible = hero.shieldCharges > 0;
    if (this.shield.visible) this.shield.rotation.y = time * 2.2;

    // Ch II Parallel Bus visual cue: hero & floor contact anchor shift cleanly Gold (Trace A) <-> Electric Violet (Trace B)!
    if (busB) {
      const onB = hero.busLayer === 'b';
      if (onB) {
        const hMat = this.box.material as THREE.MeshStandardMaterial;
        const hIn = this.inner.material as THREE.MeshBasicMaterial;
        hMat.color.setHex(0xe4adff);
        hMat.emissive.setHex(0x9b44ff);
        hMat.emissiveIntensity = 0.72;
        hIn.color.setHex(0x1e0e38);
      } else {
        // Bus A: the skin's own hero colours (in the Ch II skin these are the gold Trace A tint).
        this.style();
      }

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
    this.ribbon.update(
      hero.waveForm && !blinkHide && !exitGone,
      hx,
      hy,
      hz,
      hero.vy,
      time,
      wavePrimary,
      waveSecondary,
      audioPulse
    );

    this.trailTimer += dt;
    if (!hero.waveForm && !exitGone && this.trailTimer >= 0.028) {
      this.trailTimer = 0;
      this.particles.trail(hero.x, hero.y + 0.45, hz, f.visualEra);
    }
  }

  /** Hero particle-box colours of the current skin (also restored when the hero leaves bus B). */
  private style(): void {
    const h = this.theme.hero;
    const mat = this.box.material as THREE.MeshStandardMaterial;
    const inner = this.inner.material as THREE.MeshBasicMaterial;
    const wire = this.wire.material as THREE.LineBasicMaterial;
    mat.color.setHex(h.color);
    mat.emissive.setHex(h.emissive);
    mat.emissiveIntensity = h.emissiveIntensity;
    inner.color.setHex(h.inner);
    wire.color.setHex(h.wire);
  }
}
