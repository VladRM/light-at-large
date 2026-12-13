import * as THREE from 'three';
import { SKY_SOFT_FRAGMENT, SKY_VERTEX } from './shaders/skyBackdrop.glsl';

/**
 * The smooth layers of the eras 5 (revealed Veil) and 6 (Mind at Large) skies are shaded at this fraction of the
 * canvas width and height (a quarter of the pixels); stars, strokes and the composite stay full size on the sky plane.
 */
export const SKY_SOFT_SCALE = 0.5;

/**
 * Reduced-size pass of the shared sky material (SKY_FRAGMENT): the fbm layers of the Ch V cosmos (filaments, aurora)
 * and of the Ch VI mind sky (haze, clouds, belt, fog). It draws a copy of the sky plane (same geometry and transform)
 * with the world camera, so each texel holds the soft colour of the screen point under it; the sky material samples
 * it at gl_FragCoord / canvas size. Uniforms are the sky material's own objects. When the pass doesn't run, the sky
 * material is told so (uSkySoft = 0) and shades those layers itself, at full size, as before.
 */
export class SkySoftPass {
  /** Holds only the soft plane; render it with the world camera (also for precompiling). */
  readonly scene = new THREE.Scene();
  private readonly mesh: THREE.Mesh;
  private target: THREE.WebGLRenderTarget | null = null;
  private readonly softSize = new THREE.Vector2(1, 1);

  constructor(private readonly sky: THREE.ShaderMaterial, private readonly plane: THREE.Mesh) {
    // Built before tSkySoft is added below, so the soft material never binds the texture it draws into.
    const material = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_SOFT_FRAGMENT,
      uniforms: { ...sky.uniforms, uSoftSize: { value: this.softSize } },
      depthTest: false,
      depthWrite: false
    });
    sky.uniforms.tSkySoft = { value: null };
    sky.uniforms.uSkySoft = { value: 0 };
    this.mesh = new THREE.Mesh(plane.geometry, material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  /** Sizes the target for a canvas of this pixel size. */
  private sizeTarget(target: THREE.WebGLRenderTarget, width: number, height: number): void {
    const w = Math.max(1, Math.round(width * SKY_SOFT_SCALE));
    const h = Math.max(1, Math.round(height * SKY_SOFT_SCALE));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    this.softSize.set(w, h);
  }

  /** Creates the target on first use. */
  private ensureTarget(renderer: THREE.WebGLRenderer, width: number, height: number): THREE.WebGLRenderTarget {
    let target = this.target;
    if (!target) {
      // Half float keeps sums above 1 that the sky later darkens (the reflection, the wheel's lens, Origin's fade);
      // an 8-bit texel would clamp them first. Where half float can't be rendered to, 8-bit: only those sums differ.
      const ext = renderer.extensions;
      const half = ext.has('EXT_color_buffer_half_float') || ext.has('EXT_color_buffer_float');
      target = new THREE.WebGLRenderTarget(1, 1, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false
      });
      this.target = target;
      this.sky.uniforms.tSkySoft.value = target.texture;
    }
    this.sizeTarget(target, width, height);
    return target;
  }

  /** Canvas resized (pixel size): follow it if the target exists. */
  resize(width: number, height: number): void {
    if (this.target) this.sizeTarget(this.target, width, height);
  }

  /**
   * Call once per frame after the sky plane is placed and the sky uniforms are set, before the world pass.
   * `active`: the sky plane shows era 5 with the Veil revealed, or era 6. Otherwise nothing is drawn and the sky
   * material shades every layer itself.
   */
  render(renderer: THREE.WebGLRenderer, camera: THREE.Camera, canvas: HTMLCanvasElement, active: boolean): void {
    this.sky.uniforms.uSkySoft.value = active ? 1 : 0;
    if (!active) return;
    const target = this.ensureTarget(renderer, canvas.width, canvas.height);
    const { mesh, plane } = this;
    mesh.position.copy(plane.position);
    mesh.quaternion.copy(plane.quaternion);
    mesh.scale.copy(plane.scale);
    const prev = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel();
    renderer.setRenderTarget(target);
    // The plane covers the view (as on screen), so no clear is needed (autoClear is off).
    renderer.render(this.scene, camera);
    renderer.setRenderTarget(prev, face, mip);
  }

  /** Frees the target (rebuilt on the next active `render`). */
  dispose(): void {
    this.target?.dispose();
    this.target = null;
    this.sky.uniforms.tSkySoft.value = null;
    this.sky.uniforms.uSkySoft.value = 0;
  }
}
