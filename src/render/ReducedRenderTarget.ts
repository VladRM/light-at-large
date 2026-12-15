import * as THREE from 'three';

export interface ReducedRenderTargetOptions {
  /** Fraction of the canvas width and height the target is shaded at. */
  readonly scale: number;
  /** Colour attachments (MRT); default 1. */
  readonly count?: number;
  /** Written with the target's size in pixels whenever it is (re)sized; typically a uniform's own vector. */
  readonly size: THREE.Vector2;
  /** Called once each time the target is created: bind its textures to the reading material. */
  readonly onCreate: (target: THREE.WebGLRenderTarget) => void;
  /** Called when the target is freed: unbind its textures. */
  readonly onDispose: () => void;
}

/**
 * A render target at a fixed fraction of the canvas, for passes that shade smooth layers at reduced size (the Ch VII
 * soft sky in Afterimage, the eras 5 / 6 SkySoftPass). Created lazily on the first `render`, resized with the canvas
 * while it exists, freed by `dispose` (and rebuilt on the next `render`).
 *
 * Half float where it can be rendered to, so soft sums above 1 that a later pass darkens survive (an 8-bit texel would
 * clamp them first); 8-bit otherwise, where only those bright sums differ.
 */
export class ReducedRenderTarget {
  private target: THREE.WebGLRenderTarget | null = null;

  constructor(private readonly opts: ReducedRenderTargetOptions) {}

  /** Sizes the target for a canvas of this pixel size. */
  private fit(target: THREE.WebGLRenderTarget, width: number, height: number): void {
    const { scale, size } = this.opts;
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    size.set(w, h);
  }

  /** Creates the target on first use and sizes it for the canvas. */
  private ensure(renderer: THREE.WebGLRenderer, width: number, height: number): THREE.WebGLRenderTarget {
    let target = this.target;
    if (!target) {
      const ext = renderer.extensions;
      const half = ext.has('EXT_color_buffer_half_float') || ext.has('EXT_color_buffer_float');
      target = new THREE.WebGLRenderTarget(1, 1, {
        count: this.opts.count ?? 1,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false
      });
      this.target = target;
      this.opts.onCreate(target);
    }
    this.fit(target, width, height);
    return target;
  }

  /** Canvas resized (pixel size): follow it if the target exists. */
  resize(width: number, height: number): void {
    if (this.target) this.fit(this.target, width, height);
  }

  /**
   * Draws `scene` into the target (created / sized for a canvas of `width` x `height`), then restores the renderer's
   * target, cube face and mip level. No clear (autoClear is off): the pass must cover every texel.
   */
  render(renderer: THREE.WebGLRenderer, width: number, height: number, scene: THREE.Scene, camera: THREE.Camera): void {
    const target = this.ensure(renderer, width, height);
    const prev = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel();
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(prev, face, mip);
  }

  /** Frees the target (rebuilt on the next `render`). */
  dispose(): void {
    this.target?.dispose();
    this.target = null;
    this.opts.onDispose();
  }
}
