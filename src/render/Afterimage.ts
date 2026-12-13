import * as THREE from 'three';
import { afterimageRoll, SYNC_BEAT } from '../chapters/ch0_afterimage';
import { GRAVITY, JUMP_VY } from '../core/PhysicsEngine';
import type { FrameContext } from './types';
import { AFTERIMAGE_CRISP_FRAGMENT, AFTERIMAGE_SOFT_FRAGMENT, WATER_FRAGMENT, WATER_VERTEX } from './shaders/afterimage.glsl';
import { SKY_VERTEX } from './shaders/skyBackdrop.glsl';

/**
 * The sky's smooth half (mist, curtains, wide glows, the disc's shadow) is shaded at this fraction of the canvas width
 * and height (a quarter of the pixels); its thin strokes, points and the composite run at full size on the sky plane.
 */
export const AFTERIMAGE_SOFT_SCALE = 0.5;

const FULLSCREEN_VERTEX = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** The two skies and the flight paths written into the water in Chapter 0. */
export class Afterimage {
  /** Shared by both sky passes (the same uniform objects): screen space in canvas pixels. */
  private readonly skyUniforms = {
    uSize: { value: new THREE.Vector2(1, 1) },
    uHorizon: { value: new THREE.Vector2() },
    uRoll: { value: 0 },
    uBeat: { value: 0 },
    uMotion: { value: 1 },
    uPulse: { value: 0 },
    uSoftSize: { value: new THREE.Vector2(1, 1) }
  };

  /** Soft pass: shaded by `renderSky` into the two reduced-size targets of `softTarget`. */
  readonly soft = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: AFTERIMAGE_SOFT_FRAGMENT,
    uniforms: { ...this.skyUniforms },
    depthWrite: false,
    depthTest: false
  });

  /**
   * Crisp pass and composite: goes on the world sky plane (screen space, so only visible sky pixels are shaded) and
   * samples the soft targets bilinearly. No colorspace or tonemapping includes: the value lands raw in the linear post
   * target, as the single-pass sky's did.
   */
  readonly backdrop = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: AFTERIMAGE_CRISP_FRAGMENT,
    uniforms: {
      ...this.skyUniforms,
      tSoftOutside: { value: null as THREE.Texture | null },
      tSoftInside: { value: null as THREE.Texture | null }
    },
    depthWrite: false
  });

  /** Fullscreen quad carrying `soft`; rendered alone into `softTarget`. */
  readonly skyScene = new THREE.Scene();
  readonly skyCamera = new THREE.Camera();
  private skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.soft);
  private softTarget: THREE.WebGLRenderTarget | null = null;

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

  /** Sizes the soft target for a canvas of this pixel size. */
  private sizeSoftTarget(target: THREE.WebGLRenderTarget, width: number, height: number): void {
    const w = Math.max(1, Math.round(width * AFTERIMAGE_SOFT_SCALE));
    const h = Math.max(1, Math.round(height * AFTERIMAGE_SOFT_SCALE));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    this.skyUniforms.uSoftSize.value.set(w, h);
  }

  /** Creates the soft target on first use (two attachments: outside colour + g, inside colour + n). */
  private ensureSoftTarget(renderer: THREE.WebGLRenderer, width: number, height: number): THREE.WebGLRenderTarget {
    let target = this.softTarget;
    if (!target) {
      // Half float keeps soft sums above 1 that the crisp pass later darkens over the water (an 8-bit texel would
      // clamp them first). Where half float can't be rendered to, 8-bit: only those bright sums differ.
      const ext = renderer.extensions;
      const half = ext.has('EXT_color_buffer_half_float') || ext.has('EXT_color_buffer_float');
      target = new THREE.WebGLRenderTarget(1, 1, {
        count: 2,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false
      });
      this.softTarget = target;
      this.backdrop.uniforms.tSoftOutside.value = target.textures[0];
      this.backdrop.uniforms.tSoftInside.value = target.textures[1];
    }
    this.sizeSoftTarget(target, width, height);
    return target;
  }

  /** Canvas resized (pixel size): follow it if the soft target exists. */
  resize(width: number, height: number): void {
    if (this.softTarget) this.sizeSoftTarget(this.softTarget, width, height);
  }

  /** Shades the soft sky for this frame (call after `update`, before the world pass draws `backdrop`). */
  renderSky(renderer: THREE.WebGLRenderer, canvas: HTMLCanvasElement): void {
    const target = this.ensureSoftTarget(renderer, canvas.width, canvas.height);
    const prev = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel();
    renderer.setRenderTarget(target);
    // The opaque quad covers every texel, so no clear is needed (autoClear is off).
    renderer.render(this.skyScene, this.skyCamera);
    renderer.setRenderTarget(prev, face, mip);
  }

  /** Frees the soft target (rebuilt on the next `renderSky`). */
  dispose(): void {
    this.softTarget?.dispose();
    this.softTarget = null;
    this.backdrop.uniforms.tSoftOutside.value = null;
    this.backdrop.uniforms.tSoftInside.value = null;
  }

  update(f: FrameContext, camera: THREE.Camera, canvas: HTMLCanvasElement, reduced: boolean): void {
    const { chapter, hero, musicTime } = f;
    const u = this.skyUniforms;
    const beat = musicTime * chapter.meta.bpm / 60;
    camera.updateMatrixWorld();
    const seam = this.seam.set(hero.x + 5.5, 0, 0).project(camera);
    // Both sky passes work in canvas pixels (the soft one maps its texels onto them).
    const { width, height } = canvas;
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
