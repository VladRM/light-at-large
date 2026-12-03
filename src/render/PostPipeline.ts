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
  gravityWellX?: number;
  gravityWellY?: number;
  gravityWellStrength?: number;
  /** Ch V Event Horizon Interior Dive (envelope 0..1, progression 0..1). */
  horizonDive?: number;
  horizonDivePhase?: number;
  flash: number;
  riftSplitX: number;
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

    this.mat = new THREE.ShaderMaterial({
      vertexShader: POST_VERTEX,
      fragmentShader: POST_FRAGMENT,
      uniforms: {
        tScene: { value: this.rt.texture },
        uResolution: { value: new THREE.Vector2(Math.max(1, width), Math.max(1, height)) },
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

  public render(worldScene: THREE.Scene, worldCamera: THREE.Camera, state: PostState): void {
    this.renderer.setRenderTarget(this.rt);
    this.renderer.clear();
    this.renderer.render(worldScene, worldCamera);

    const u = this.mat.uniforms;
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
    u.uViewportTilt.value = state.viewportTilt;
    u.uLensFlare.value = state.lensFlare;
    (u.uLensFlarePos.value as THREE.Vector2).set(state.lensFlareX, state.lensFlareY);
    (u.uLensFlareTint.value as THREE.Color).copy(state.lensFlareTint ?? DEFAULT_FLARE_TINT);

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }
}
