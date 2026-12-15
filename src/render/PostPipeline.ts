import { TRACE_RATE } from '../core/persistence';
import * as THREE from 'three';
import type { EraId } from '../core/types';
import { CHIP_GRID, CRT_GRID, ERA_RENDER } from './eraRender';
import { GLOW_FRAGMENT, POST_FRAGMENT, POST_VERTEX } from './shaders/postComposite.glsl';

/**
 * What the post pipeline reads each frame. Every field is set (start from `createPostState`); SceneManager keeps one
 * object per world (live, epilogue) and mutates it in place.
 */
export interface PostState {
  time: number;
  era: EraId;
  bass: number;
  progress: number;
  chrono: number;
  chronoInfinite: number;
  veilRiftCrack: number;
  /** Era 1: the hero's light trace (the CRT's oscilloscope strip); undefined = keep the last strip. */
  trace: readonly number[] | undefined;
  /** Era 5 photon lens: the hero's NDC position; undefined = off. */
  photonLens: THREE.Vector3 | undefined;
  /** Ch V Gargantua screen-space gravitational lensing (uv.x, uv.y, strength). */
  gravityWellX: number;
  gravityWellY: number;
  gravityWellStrength: number;
  /** Ch V Event Horizon Interior Dive (envelope 0..1, progression 0..1). */
  horizonDive: number;
  horizonDivePhase: number;
  flash: number;
  riftSplitX: number;
  /** Ch VI expanding circular Quantum Wavefront (origin UV xy, radius, strength). */
  quantumWaveX: number;
  quantumWaveY: number;
  quantumWaveRadius: number;
  quantumWaveStrength: number;
  /** Ch VI rift metadata: left-half era shader (1..4), retro phase (0..1), seam glow (0..1), wave target retro (0..1). */
  quantumLeftEra: number;
  quantumRetro: number;
  quantumRiftGlow: number;
  quantumWaveToRetro: number;
  /** Ch VI Grand Finale post-FX: (supernova 0..1, implode 0..1, crtGlassReveal 0..1, pinpoint 0..1). */
  finaleSupernova: number;
  finaleImplode: number;
  finaleCrtReveal: number;
  finalePinpoint: number;
  /** Ch IV aperture crossing flare (0..1) and its screen position (uv). */
  lensFlare: number;
  lensFlareX: number;
  lensFlareY: number;
  /** Streak/bloom tint of the lens flare; undefined = the warm Ch IV aperture gold. */
  lensFlareTint: THREE.Color | undefined;
}

/** A post state at rest (no effect active), with `overrides` applied. */
export function createPostState(overrides: Partial<PostState> = {}): PostState {
  return {
    time: 0,
    era: 1,
    bass: 0,
    progress: 0,
    chrono: 0,
    chronoInfinite: 0,
    veilRiftCrack: 0,
    trace: undefined,
    photonLens: undefined,
    gravityWellX: 0.5,
    gravityWellY: 0.5,
    gravityWellStrength: 0,
    horizonDive: 0,
    horizonDivePhase: 0,
    flash: 0,
    riftSplitX: 0,
    quantumWaveX: 0.35,
    quantumWaveY: 0.35,
    quantumWaveRadius: 0,
    quantumWaveStrength: 0,
    quantumLeftEra: 1,
    quantumRetro: 0,
    quantumRiftGlow: 1,
    quantumWaveToRetro: 0,
    finaleSupernova: 0,
    finaleImplode: 0,
    finaleCrtReveal: 0,
    finalePinpoint: 0,
    lensFlare: 0,
    lensFlareX: 0.5,
    lensFlareY: 0.5,
    lensFlareTint: undefined,
    ...overrides
  };
}

const DEFAULT_FLARE_TINT = new THREE.Color(1.0, 0.86, 0.6);


/**
 * Camera layer of the hero's own visuals while the chip raster (era 2) is on: HeroVisual moves them here, the world
 * pass (camera on layer 0) leaves them out and a second pass draws them at canvas size over the raster, so the hero
 * stays crisp in the 640x360 world. In every other era they stay on layer 0 and there is no second pass.
 */
export const HERO_OVERLAY_LAYER = 1;

type TargetFilter = typeof THREE.LinearFilter | typeof THREE.NearestFilter;

/** Resizes / refilters a target in place; three only applies texture filters when it (re)allocates a target. */
function configureTarget(rt: THREE.WebGLRenderTarget, width: number, height: number, filter: TargetFilter): void {
  const tex = rt.texture;
  if (tex.magFilter !== filter) {
    tex.minFilter = filter;
    tex.magFilter = filter;
    rt.dispose();
  }
  rt.setSize(width, height);
}

export class PostPipeline {
  private renderer: THREE.WebGLRenderer;
  private rt: THREE.WebGLRenderTarget;
  /** The era's glow (sampleGlow), shaded once per frame at reduced size and read by the composite with one tap. */
  private glowRt: THREE.WebGLRenderTarget;
  /**
   * Era 2 only: the HERO_OVERLAY_LAYER pass at canvas size, cleared to transparent. NormalBlending onto (0,0,0,0)
   * leaves premultiplied colour, so the composite lays it over the chip raster as `col * (1 - a) + rgb`. Created on
   * first use and freed when leaving era 2.
   */
  private heroRt: THREE.WebGLRenderTarget | null = null;
  private readonly clearColor = new THREE.Color();
  private scene: THREE.Scene;
  private glowScene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private readonly phosphor = new Uint8Array(TRACE_RATE * 8);
  private readonly trace = new THREE.DataTexture(this.phosphor, this.phosphor.length, 1, THREE.RedFormat);
  private mat: THREE.ShaderMaterial;
  private glowMat: THREE.ShaderMaterial;
  /** 1 with a half-float glow target; 0.5 with the 8-bit fallback (glow reaches 1.44). */
  private readonly glowEncode: number;
  /** Canvas size in physical pixels (uResolution). */
  private width: number;
  private height: number;
  /** Visual era the targets are currently sized for. */
  private era: EraId = 0;
  private ownCompiled = false;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer;
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.rt = new THREE.WebGLRenderTarget(this.width, this.height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false
    });
    const ext = renderer.extensions;
    const floatGlow = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
    this.glowEncode = floatGlow ? 1 : 0.5;
    this.glowRt = new THREE.WebGLRenderTarget(Math.ceil(this.width / 2), Math.ceil(this.height / 2), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: floatGlow ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false
    });
    this.scene = new THREE.Scene();
    this.glowScene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.trace.minFilter = this.trace.magFilter = THREE.LinearFilter;
    this.trace.needsUpdate = true;
    const resolution = new THREE.Vector2(this.width, this.height);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: POST_VERTEX,
      fragmentShader: POST_FRAGMENT,
      uniforms: {
        tScene: { value: this.rt.texture },
        tGlow: { value: this.glowRt.texture },
        tHero: { value: null as THREE.Texture | null },
        uGlowGain: { value: 1 / this.glowEncode },
        uResolution: { value: resolution },
        uScope: { value: this.trace },
        uPhoton: { value: new THREE.Vector3() },
        uTime: { value: 0 },
        uEra: { value: 1 },
        uBass: { value: 0 },
        uProgress: { value: 0 },
        uChrono: { value: 0 },
        uChronoInfinite: { value: 0 },
        uVeilRiftCrack: { value: 0 },
        uGravityWell: { value: new THREE.Vector3(0.5, 0.5, 0) },
        uHorizonDive: { value: new THREE.Vector2(0, 0) },
        uFlash: { value: 0 },
        uRiftSplitX: { value: 0.15 },
        uQuantumWave: { value: new THREE.Vector4(0.35, 0.35, 0, 0) },
        uQuantumMeta: { value: new THREE.Vector4(1, 0, 1, 0) },
        uFinaleFx: { value: new THREE.Vector4(0, 0, 0, 0) },
        uLensFlare: { value: 0 },
        uLensFlarePos: { value: new THREE.Vector2(0.5, 0.5) },
        uLensFlareTint: { value: DEFAULT_FLARE_TINT.clone() }
      },
      depthTest: false,
      depthWrite: false
    });
    this.glowMat = new THREE.ShaderMaterial({
      vertexShader: POST_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      uniforms: {
        tScene: { value: this.rt.texture },
        // Shared with the composite: glow offsets stay in canvas pixels whatever size the targets are.
        uResolution: { value: resolution },
        uGlowParams: { value: new THREE.Vector3(0, 0, this.glowEncode) }
      },
      depthTest: false,
      depthWrite: false
    });

    const quad = new THREE.PlaneGeometry(2, 2);
    this.scene.add(new THREE.Mesh(quad, this.mat));
    this.glowScene.add(new THREE.Mesh(quad, this.glowMat));
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    (this.mat.uniforms.uResolution.value as THREE.Vector2).set(this.width, this.height);
    this.configureTargets(this.era);
  }

  /**
   * World and glow target sizes for a visual era. The CRT (1) and chip (2) looks only read the world on a coarse
   * grid, so they render it small: the chip grid exactly (nearest: each cell reads the texel shaded at its centre,
   * as the full-size read did), the CRT at 2x its grid (each cell = a 2x2 average). Every other era renders at
   * canvas size (ERA_RENDER `target`).
   */
  private configureTargets(era: EraId): void {
    this.era = era;
    const mode = ERA_RENDER[era].target;
    if (mode === 'crt') configureTarget(this.rt, CRT_GRID[0] * 2, CRT_GRID[1] * 2, THREE.LinearFilter);
    else if (mode === 'chip') configureTarget(this.rt, CHIP_GRID[0], CHIP_GRID[1], THREE.NearestFilter);
    else configureTarget(this.rt, this.width, this.height, THREE.LinearFilter);
    // The CRT only reads its glow at grid cell centres: a grid-sized target puts each one on a texel centre.
    if (mode === 'crt') this.glowRt.setSize(CRT_GRID[0], CRT_GRID[1]);
    else this.glowRt.setSize(Math.ceil(this.width / 2), Math.ceil(this.height / 2));
    const hero = this.mat.uniforms.tHero;
    if (mode === 'chip') {
      this.heroRt ??= new THREE.WebGLRenderTarget(this.width, this.height, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        // The hero's pieces depth-test each other (the ribbon's strands pass behind its crest head).
        depthBuffer: true,
        stencilBuffer: false
      });
      this.heroRt.setSize(this.width, this.height);
      hero.value = this.heroRt.texture;
    } else if (hero.value !== null) {
      // Free the GPU memory; the target is reallocated on the next era-2 frame.
      this.heroRt?.dispose();
      hero.value = null;
    }
  }

  /**
   * Starts building the shader programs of `scene` (every material, hidden objects included) so they don't compile on
   * the frame they first appear. Bound to an offscreen target, as the world is drawn: three keys programs on the output
   * colorspace, so compiling against the canvas would build variants that are never used.
   * compile() only issues compile/link (three checks link status lazily on first use, and the driver works in the
   * background), so it doesn't block. compileAsync would add nothing but a readiness poll, which throws from a timer
   * if a material is disposed before it is ready (e.g. a quick chapter restart).
   *
   * compile() already visits hidden objects' materials, but it counts only visible lights, and lit programs are keyed
   * on the light count. So hidden objects are shown for the call (a light in a hidden group, e.g. the hero's point
   * light while the hero is hidden, is then counted), and lit materials are compiled a second time without the
   * lights that live in toggled groups (not direct children of the scene), the set while the hero is hidden. The
   * visibility flips are synchronous and restored exactly before returning.
   *
   * Every light is also put on HERO_OVERLAY_LAYER (they still light layer 0 as before): the era-2 hero pass then
   * gathers the same lights as the world pass, so its materials reuse the programs compiled here (three keys every
   * program on the light counts) instead of compiling a light-less variant on the first frame.
   */
  public precompile(scene: THREE.Object3D, camera: THREE.Camera): void {
    const prev = this.renderer.getRenderTarget();
    const face = this.renderer.getActiveCubeFace();
    const mip = this.renderer.getActiveMipmapLevel();
    const hidden: THREE.Object3D[] = [];
    const groupLights: THREE.Object3D[] = [];
    scene.traverse(o => {
      if (!o.visible) hidden.push(o);
      if ((o as THREE.Light).isLight) {
        o.layers.enable(HERO_OVERLAY_LAYER);
        if (o.parent !== scene) groupLights.push(o);
      }
    });
    try {
      for (const o of hidden) o.visible = true;
      this.renderer.setRenderTarget(this.rt);
      this.renderer.compile(scene, camera);
      if (groupLights.length > 0) {
        for (const l of groupLights) l.visible = false;
        this.renderer.compile(scene, camera);
      }
    } finally {
      for (const l of groupLights) l.visible = true;
      for (const o of hidden) o.visible = false;
    }
    if (!this.ownCompiled) {
      this.ownCompiled = true;
      this.renderer.setRenderTarget(this.glowRt);
      this.renderer.compile(this.glowScene, this.camera);
      this.renderer.setRenderTarget(null);
      this.renderer.compile(this.scene, this.camera);
    }
    this.renderer.setRenderTarget(prev, face, mip);
  }

  public render(worldScene: THREE.Scene, worldCamera: THREE.Camera, state: PostState): void {
    const era = state.era;
    if (era !== this.era) this.configureTargets(era);
    const eraRender = ERA_RENDER[era];
    this.renderer.setRenderTarget(this.rt);
    this.renderer.clear();
    this.renderer.render(worldScene, worldCamera);
    if (eraRender.target === 'chip') this.renderHero(worldScene, worldCamera);

    const g = eraRender.glow;
    if (g) {
      (this.glowMat.uniforms.uGlowParams.value as THREE.Vector3).set(g.radius + state.bass * g.bassGain, g.threshold, this.glowEncode);
      this.renderer.setRenderTarget(this.glowRt);
      this.renderer.render(this.glowScene, this.camera);
    }

    const u = this.mat.uniforms;
    if (state.trace) {
      // The top strip of the CRT is an eight-beat oscilloscope.
      const offset = state.trace.length - this.phosphor.length;
      for (let i = 0; i < this.phosphor.length; i++) {
        this.phosphor[i] = Math.min(255, Math.max(0, (state.trace[offset + i] ?? 0) * 32));
      }
      this.trace.needsUpdate = true;
    }
    const lens = state.photonLens;
    if (lens) u.uPhoton.value.set(0.5 + lens.x * 0.5, 0.5 + lens.y * 0.5, 1);
    else u.uPhoton.value.z = 0;
    u.uTime.value = state.time;
    u.uEra.value = state.era;
    u.uBass.value = state.bass;
    u.uProgress.value = state.progress;
    u.uChrono.value = state.chrono;
    u.uChronoInfinite.value = state.chronoInfinite;
    u.uVeilRiftCrack.value = state.veilRiftCrack;
    (u.uGravityWell.value as THREE.Vector3).set(state.gravityWellX, state.gravityWellY, state.gravityWellStrength);
    (u.uHorizonDive.value as THREE.Vector2).set(state.horizonDive, state.horizonDivePhase);
    u.uFlash.value = state.flash;
    u.uRiftSplitX.value = state.riftSplitX;
    (u.uQuantumWave.value as THREE.Vector4).set(
      state.quantumWaveX,
      state.quantumWaveY,
      state.quantumWaveRadius,
      state.quantumWaveStrength
    );
    (u.uQuantumMeta.value as THREE.Vector4).set(
      state.quantumLeftEra,
      state.quantumRetro,
      state.quantumRiftGlow,
      state.quantumWaveToRetro
    );
    (u.uFinaleFx.value as THREE.Vector4).set(
      state.finaleSupernova,
      state.finaleImplode,
      state.finaleCrtReveal,
      state.finalePinpoint
    );
    u.uLensFlare.value = state.lensFlare;
    (u.uLensFlarePos.value as THREE.Vector2).set(state.lensFlareX, state.lensFlareY);
    (u.uLensFlareTint.value as THREE.Color).copy(state.lensFlareTint ?? DEFAULT_FLARE_TINT);

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Era 2: draws only HERO_OVERLAY_LAYER at canvas size into heroRt (transparent black). Matrices were updated by the
   * world pass this frame, so the scene's auto update is skipped; camera layers, clear colour and the scene flag are
   * restored afterwards.
   */
  private renderHero(worldScene: THREE.Scene, worldCamera: THREE.Camera): void {
    const rt = this.heroRt;
    if (!rt) return;
    const r = this.renderer;
    const layers = worldCamera.layers;
    const mask = layers.mask;
    const autoUpdate = worldScene.matrixWorldAutoUpdate;
    r.getClearColor(this.clearColor);
    const clearAlpha = r.getClearAlpha();
    try {
      layers.set(HERO_OVERLAY_LAYER);
      worldScene.matrixWorldAutoUpdate = false;
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(worldScene, worldCamera);
    } finally {
      r.setClearColor(this.clearColor, clearAlpha);
      worldScene.matrixWorldAutoUpdate = autoUpdate;
      layers.mask = mask;
    }
  }

  public dispose(): void {
    this.rt.dispose();
    this.heroRt?.dispose();
    this.glowRt.dispose();
    this.trace.dispose();
    this.mat.dispose();
    this.glowMat.dispose();
    (this.scene.children[0] as THREE.Mesh).geometry.dispose();
  }
}
