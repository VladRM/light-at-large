import { TRACE_RATE } from '../core/persistence';
import * as THREE from 'three';
import { POST_FRAGMENT, POST_VERTEX } from './shaders/postComposite.glsl';

export interface PostState {
  time: number;
  era: number;
  bass: number;
  progress: number;
  chrono: number;
  chronoInfinite?: number;
  veilRiftCrack?: number;
  /** Ch V Gargantua screen-space gravitational lensing (uv.x, uv.y, strength). */
  trace?: readonly number[];
  photonLens?: THREE.Vector3;
  gravityWellX?: number;
  gravityWellY?: number;
  gravityWellStrength?: number;
  /** Ch V Event Horizon Interior Dive (envelope 0..1, progression 0..1). */
  horizonDive?: number;
  horizonDivePhase?: number;
  flash: number;
  riftSplitX: number;
  /** Ch VI expanding circular Quantum Wavefront (origin UV xy, radius, strength). */
  quantumWaveX?: number;
  quantumWaveY?: number;
  quantumWaveRadius?: number;
  quantumWaveStrength?: number;
  /** Ch VI rift metadata: left-half era shader (1..4), retro phase (0..1), seam glow (0..1), wave target retro (0..1). */
  quantumLeftEra?: number;
  quantumRetro?: number;
  quantumRiftGlow?: number;
  quantumWaveToRetro?: number;
  /** Ch VI Grand Finale post-FX: (supernova 0..1, implode 0..1, crtGlassReveal 0..1, pinpoint 0..1). */
  finaleSupernova?: number;
  finaleImplode?: number;
  finaleCrtReveal?: number;
  finalePinpoint?: number;
  viewportTilt: number;
  /** Ch IV aperture crossing flare (0..1) and its screen position (uv). */
  lensFlare: number;
  lensFlareX: number;
  lensFlareY: number;
  /** Streak/bloom tint of the lens flare (defaults to the warm Ch IV aperture gold). */
  lensFlareTint?: THREE.Color;
}

const DEFAULT_FLARE_TINT = new THREE.Color(1.0, 0.86, 0.6);

export class PostPipeline {
  private renderer: THREE.WebGLRenderer;
  private rt: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private readonly phosphor = new Uint8Array(TRACE_RATE * 8);
  private readonly trace = new THREE.DataTexture(this.phosphor, this.phosphor.length, 1, THREE.RedFormat);
  private mat: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer;
    this.rt = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false
    });
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.trace.minFilter = this.trace.magFilter = THREE.LinearFilter;
    this.trace.needsUpdate = true;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: POST_VERTEX,
      fragmentShader: POST_FRAGMENT,
      uniforms: {
        tScene: { value: this.rt.texture },
        uResolution: { value: new THREE.Vector2(Math.max(1, width), Math.max(1, height)) },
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
        uViewportTilt: { value: 0 },
        uLensFlare: { value: 0 },
        uLensFlarePos: { value: new THREE.Vector2(0.5, 0.5) },
        uLensFlareTint: { value: DEFAULT_FLARE_TINT.clone() }
      },
      depthTest: false,
      depthWrite: false
    });

    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.rt.setSize(w, h);
    (this.mat.uniforms.uResolution.value as THREE.Vector2).set(w, h);
  }

  /**
   * Starts building the shader programs of `scene` (every material, hidden objects included) so they don't compile on
   * the frame they first appear. Bound to an offscreen target, as the world is drawn: three keys programs on the output
   * colorspace, so compiling against the canvas would build variants that are never used.
   * compile() only issues compile/link (three checks link status lazily on first use, and the driver works in the
   * background), so it doesn't block. compileAsync would add nothing but a readiness poll, which throws from a timer
   * if a material is disposed before it is ready (e.g. a quick chapter restart).
   */
  public precompile(scene: THREE.Object3D, camera: THREE.Camera): void {
    const prev = this.renderer.getRenderTarget();
    const face = this.renderer.getActiveCubeFace();
    const mip = this.renderer.getActiveMipmapLevel();
    this.renderer.setRenderTarget(this.rt);
    this.renderer.compile(scene, camera);
    this.renderer.setRenderTarget(prev, face, mip);
  }

  public render(worldScene: THREE.Scene, worldCamera: THREE.Camera, state: PostState): void {
    this.renderer.setRenderTarget(this.rt);
    this.renderer.clear();
    this.renderer.render(worldScene, worldCamera);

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
    u.uChronoInfinite.value = state.chronoInfinite ?? 0;
    u.uVeilRiftCrack.value = state.veilRiftCrack ?? 0;
    (u.uGravityWell.value as THREE.Vector3).set(
      state.gravityWellX ?? 0.5,
      state.gravityWellY ?? 0.5,
      state.gravityWellStrength ?? 0
    );
    (u.uHorizonDive.value as THREE.Vector2).set(state.horizonDive ?? 0, state.horizonDivePhase ?? 0);
    u.uFlash.value = state.flash;
    u.uRiftSplitX.value = state.riftSplitX;
    (u.uQuantumWave.value as THREE.Vector4).set(
      state.quantumWaveX ?? 0.35,
      state.quantumWaveY ?? 0.35,
      state.quantumWaveRadius ?? 0,
      state.quantumWaveStrength ?? 0
    );
    (u.uQuantumMeta.value as THREE.Vector4).set(
      state.quantumLeftEra ?? 1,
      state.quantumRetro ?? 0,
      state.quantumRiftGlow ?? 1,
      state.quantumWaveToRetro ?? 0
    );
    (u.uFinaleFx.value as THREE.Vector4).set(
      state.finaleSupernova ?? 0,
      state.finaleImplode ?? 0,
      state.finaleCrtReveal ?? 0,
      state.finalePinpoint ?? 0
    );
    u.uViewportTilt.value = state.viewportTilt;
    u.uLensFlare.value = state.lensFlare;
    (u.uLensFlarePos.value as THREE.Vector2).set(state.lensFlareX, state.lensFlareY);
    (u.uLensFlareTint.value as THREE.Color).copy(state.lensFlareTint ?? DEFAULT_FLARE_TINT);

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }
}
