import * as THREE from 'three';
import { afterimageRoll, SYNC_BEAT } from '../chapters/ch0_afterimage';
import { GRAVITY, JUMP_VY } from '../core/PhysicsEngine';
import type { FrameContext } from './types';
import { AFTERIMAGE_FRAGMENT, WATER_FRAGMENT, WATER_VERTEX } from './shaders/afterimage.glsl';
import { SKY_VERTEX } from './shaders/skyBackdrop.glsl';

/** The sky is shaded at this fraction of the canvas width and height (~56% of the pixels): it is ~85% of the scene's GPU cost. */
export const AFTERIMAGE_SKY_SCALE = 0.75;

const FULLSCREEN_VERTEX = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Passes the low-res sky through untouched: no colorspace or tonemapping includes, so the value lands raw in the
// linear post target exactly as the sky shader's own output used to.
const BACKDROP_FRAGMENT = /* glsl */ `
uniform sampler2D tSky;
uniform vec2 uResolution;
void main() {
  gl_FragColor = texture2D(tSky, gl_FragCoord.xy / uResolution);
}
`;

/** The two skies and the flight paths written into the water in Chapter 0. */
export class Afterimage {
  /** Shaded into its own reduced-size target by `renderSky` (screen space: uSize / uHorizon are in that target's pixels). */
  readonly sky = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: AFTERIMAGE_FRAGMENT,
    uniforms: {
      uSize: { value: new THREE.Vector2() },
      uHorizon: { value: new THREE.Vector2() },
      uRoll: { value: 0 },
      uBeat: { value: 0 },
      uMotion: { value: 1 },
      uPulse: { value: 0 }
    },
    depthWrite: false,
    depthTest: false
  });

  /** Goes on the world sky plane: samples the upscaled sky target by screen position (bilinear). */
  readonly backdrop = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: BACKDROP_FRAGMENT,
    uniforms: {
      tSky: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(1, 1) }
    },
    depthWrite: false
  });

  /** Fullscreen quad carrying `sky`; rendered alone into `skyTarget`. */
  readonly skyScene = new THREE.Scene();
  readonly skyCamera = new THREE.Camera();
  private skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sky);
  private skyTarget: THREE.WebGLRenderTarget | null = null;

  readonly group = new THREE.Group();
  private water = new THREE.Mesh(new THREE.PlaneGeometry(144, 2.4), new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uLights: { value: new THREE.Vector3() },
      uBeatWidth: { value: 5 }
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));

  private seam = new THREE.Vector3();
  private matrix = new THREE.Matrix4();
  // One draw for all of the rose paths. Kept in world space like the twin itself.
  readonly traces = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.055),
    new THREE.MeshBasicMaterial({ color: 0xffb4d7, transparent: true, opacity: 0.7, depthWrite: false }),
    256
  );

  constructor() {
    this.traces.frustumCulled = false;
    this.group.add(this.traces, this.water);
    this.group.visible = false;
    this.skyQuad.frustumCulled = false;
    this.skyScene.add(this.skyQuad);
  }

  /** Creates or resizes the sky target for a canvas of this pixel size; returns it. */
  private ensureSkyTarget(width: number, height: number): THREE.WebGLRenderTarget {
    const w = Math.max(1, Math.round(width * AFTERIMAGE_SKY_SCALE));
    const h = Math.max(1, Math.round(height * AFTERIMAGE_SKY_SCALE));
    let target = this.skyTarget;
    if (!target) {
      // Same type as the post target (8-bit): it can't keep more precision downstream, and each texel clamps its
      // highlights before the bilinear upscale, as every pixel used to.
      target = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false
      });
      this.skyTarget = target;
      this.backdrop.uniforms.tSky.value = target.texture;
    } else if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
    }
    this.backdrop.uniforms.uResolution.value.set(Math.max(1, width), Math.max(1, height));
    return target;
  }

  /** Canvas resized (pixel size): follow it if the sky target exists. */
  resize(width: number, height: number): void {
    if (this.skyTarget) this.ensureSkyTarget(width, height);
  }

  /** Shades the sky into its target for this frame (call after `update`, before the world pass samples `backdrop`). */
  renderSky(renderer: THREE.WebGLRenderer, canvas: HTMLCanvasElement): void {
    const target = this.ensureSkyTarget(canvas.width, canvas.height);
    const prev = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel();
    renderer.setRenderTarget(target);
    // The opaque quad covers every texel, so no clear is needed (autoClear is off).
    renderer.render(this.skyScene, this.skyCamera);
    renderer.setRenderTarget(prev, face, mip);
  }

  /** Frees the sky target (rebuilt on the next `renderSky`). */
  dispose(): void {
    this.skyTarget?.dispose();
    this.skyTarget = null;
    this.backdrop.uniforms.tSky.value = null;
  }

  update(f: FrameContext, camera: THREE.Camera, canvas: HTMLCanvasElement, reduced: boolean): void {
    const { chapter, hero, musicTime } = f;
    const u = this.sky.uniforms;
    const beat = musicTime * chapter.meta.bpm / 60;
    camera.updateMatrixWorld();
    const seam = this.seam.set(hero.x + 5.5, 0, 0).project(camera);
    // The sky is shaded in its target's pixel space: same framing, lines keep their relative thickness.
    const { width, height } = this.ensureSkyTarget(canvas.width, canvas.height);
    u.uSize.value.set(width, height);
    u.uHorizon.value.set(width * (0.5 + seam.x * 0.5), height * (0.5 + seam.y * 0.5));
    u.uRoll.value = reduced ? 0 : afterimageRoll(beat);
    u.uBeat.value = beat;
    u.uMotion.value = reduced ? 0 : 1;
    u.uPulse.value = reduced ? 0 : Math.exp(-5 * (beat % 1));

    this.water.visible = f.visualEra === 0;
    this.water.position.set(hero.x, 0, -0.08);
    const water = this.water.material.uniforms;
    water.uTime.value = reduced ? 0 : musicTime;
    water.uPulse.value = u.uPulse.value;
    water.uLights.value.set(hero.x + 0.5, hero.y, hero.mirrorActive ? hero.twinY : hero.y);
    water.uBeatWidth.value = chapter.meta.baseSpeed * 60 / chapter.meta.bpm;

    const dots = this.traces;
    dots.count = 0;
    if (hero.mirrorActive && hero.twinDelayBeats > 0) {
      // Only project as far as the gold gate. It erases the rest of the recording.
      const speed = chapter.meta.baseSpeed;
      const end = SYNC_BEAT * speed * 60 / chapter.meta.bpm;
      if (!hero.twinGrounded) this.trace(hero.x, hero.twinY, hero.twinVy, speed, end);
      for (const due of hero.twinPendingJumps) {
        const x = hero.x + speed * (due - musicTime);
        if (x > hero.x + 32 || x >= end) break;
        this.trace(x, 0, JUMP_VY, speed, end);
      }
    }
    dots.visible = dots.count > 0;
    if (dots.visible) {
      // Upload only the matrices written this frame, not all 256.
      dots.instanceMatrix.clearUpdateRanges();
      dots.instanceMatrix.addUpdateRange(0, dots.count * 16);
      dots.instanceMatrix.needsUpdate = true;
    }
  }

  private trace(x: number, y: number, vy: number, speed: number, end: number): void {
    // Match the fixed-step integrator: velocity changes before position on every tick.
    const dt = 1 / 120;
    const dots = this.traces;
    for (let tick = 2; dots.count < dots.instanceMatrix.count; tick += 4) {
      const t = tick * dt;
      const height = y + vy * t - 0.5 * GRAVITY * t * (t + dt);
      const px = x + speed * t;
      if (height < 0 || px >= end) break;
      dots.setMatrixAt(dots.count++, this.matrix.makeTranslation(px + 0.5, -height - 0.5, -0.1));
    }
  }
}
