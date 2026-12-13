import * as THREE from 'three';

/**
 * Chapter I (visual era 1, the 1974 green CRT): phosphor persistence behind the hero.
 *
 * A P1 phosphor keeps glowing for a moment after the beam has moved on, so a moving image drags a faint, decaying copy
 * of itself. Here: AFTERGLOW_COPIES full copies of the hero's era-1 image (hot pixel, both brackets, the caps and the
 * glow: the same shape and size as the body) drawn under it at fixed time lags, sampled from a time-stamped history of
 * the drawn hero pose. The copies are close enough (AFTERGLOW_STEP apart) that together they read as one continuous
 * decaying smear of the hero's outline, not as separate dots.
 *
 * - Refresh-rate independent: lags are in time, not frames, so the smear is the same at 60, 120 or 144 Hz.
 * - Smooth: the history is the interpolated render pose and the render music clock, so it glides with the hero.
 * - Calm: no time-varying terms (the body's own pixel shimmer is left out), and copies combine with MAX blending, so
 *   overlapping copies never add up into brighter bands.
 * - Invisible when still: every copy collapses onto the body and fades out over ECHO_FADE_*.
 * - Render-only: nothing feeds back into the simulation.
 *
 * Brightness is set where the player sees it, after shade1974CRT: that pass maps luminance to phosphor with
 * smoothstep(CRT_LUM_LO, CRT_LUM_HI, lum), which would crush a plain faint copy to black. Each copy therefore writes
 * the luminance that lands at `strength × the hero's own phosphor level` at that point of its image.
 */

/** Number of copies, and their spacing in time (seconds): the smear reaches back AFTERGLOW_COPIES × AFTERGLOW_STEP. */
export const AFTERGLOW_COPIES = 16;
export const AFTERGLOW_STEP = 0.0065;
/** Strength (fraction of the hero's on-screen phosphor level) of the newest copy and of the oldest one. */
export const AFTERGLOW_PEAK = 0.18;
export const AFTERGLOW_TAIL = 0.02;
/** Reduced motion: half the persistence (shorter smear) at 60% of the strength. */
export const AFTERGLOW_REDUCED_SPAN = 0.5;
export const AFTERGLOW_REDUCED_STRENGTH = 0.6;
/** World-unit distance from the hero over which a copy fades in: a still or slow hero shows no echo at all. */
const ECHO_FADE_START = 0.02;
const ECHO_FADE_END = 0.1;
/** Echo colour: the hero's tint pulled toward a deeper P1 green. */
const PHOSPHOR_GREEN = 0x1fff5a;
const ECHO_TINT_MIX = 0.5;
/** shade1974CRT (postComposite.glsl.ts): q = smoothstep(CRT_LUM_LO, CRT_LUM_HI, luminance). Keep in step with it. */
const CRT_LUM_LO = 0.075;
const CRT_LUM_HI = 0.58;

/** Strength of copy `i` (0 = newest): exponential decay from AFTERGLOW_PEAK to AFTERGLOW_TAIL. */
export function afterglowStrength(i: number): number {
  const u = AFTERGLOW_COPIES > 1 ? i / (AFTERGLOW_COPIES - 1) : 0;
  return AFTERGLOW_PEAK * Math.pow(AFTERGLOW_TAIL / AFTERGLOW_PEAK, u);
}

/** History length: covers the full smear (~0.1 s) even at 500+ Hz. */
const CAPACITY = 96;
/** Larger moves in one frame are teleports (seek, respawn, checkpoint): drop the history instead of streaking. */
const TELEPORT = 2;
/** A clock gap larger than this (seconds) or any step backwards is a seek / restart. */
const MAX_GAP = 0.25;
/** Fields per sample: x, y, z, scaleX, scaleY. */
export const SAMPLE_FIELDS = 5;

/** Fixed-size ring of time-stamped hero poses. No allocation after construction. */
export class PhosphorHistory {
  private readonly t = new Float64Array(CAPACITY);
  private readonly v = new Float64Array(CAPACITY * SAMPLE_FIELDS);
  private head = -1;
  private count = 0;

  public get size(): number {
    return this.count;
  }

  public reset(): void {
    this.head = -1;
    this.count = 0;
  }

  /** Record the drawn pose at clock `time`. Teleports and clock jumps restart the history. */
  public push(time: number, x: number, y: number, z: number, sx: number, sy: number): void {
    if (this.count > 0) {
      const h = this.head * SAMPLE_FIELDS;
      const last = this.t[this.head];
      const moved = Math.max(Math.abs(x - this.v[h]), Math.abs(y - this.v[h + 1]), Math.abs(z - this.v[h + 2]));
      const dt = time - last;
      if (dt < -1e-6 || dt > MAX_GAP || moved > TELEPORT || (dt <= 1e-6 && moved > 1e-4)) {
        this.reset();
      } else if (dt <= 1e-6) {
        // Same instant (e.g. paused): refresh the newest sample in place.
        this.write(this.head, time, x, y, z, sx, sy);
        return;
      }
    }
    this.head = (this.head + 1) % CAPACITY;
    if (this.count < CAPACITY) this.count++;
    this.write(this.head, time, x, y, z, sx, sy);
  }

  /**
   * The pose `age` seconds before the newest sample, linearly interpolated, into `out` (SAMPLE_FIELDS numbers).
   * Older than the history reaches → the oldest sample (so right after a reset the echoes sit on the hero).
   * Returns false when the history is empty.
   */
  public sample(age: number, out: Float64Array): boolean {
    if (this.count === 0) return false;
    const target = this.t[this.head] - age;
    let newer = this.head;
    for (let k = 1; k < this.count; k++) {
      const i = (this.head - k + CAPACITY) % CAPACITY;
      const ti = this.t[i];
      if (ti <= target) {
        const tn = this.t[newer];
        const f = tn > ti ? (target - ti) / (tn - ti) : 0;
        const a = i * SAMPLE_FIELDS;
        const b = newer * SAMPLE_FIELDS;
        for (let j = 0; j < SAMPLE_FIELDS; j++) out[j] = this.v[a + j] + (this.v[b + j] - this.v[a + j]) * f;
        return true;
      }
      newer = i;
    }
    const o = newer * SAMPLE_FIELDS;
    for (let j = 0; j < SAMPLE_FIELDS; j++) out[j] = this.v[o + j];
    return true;
  }

  private write(i: number, time: number, x: number, y: number, z: number, sx: number, sy: number): void {
    this.t[i] = time;
    const o = i * SAMPLE_FIELDS;
    this.v[o] = x;
    this.v[o + 1] = y;
    this.v[o + 2] = z;
    this.v[o + 3] = sx;
    this.v[o + 4] = sy;
  }
}

const ECHO_VERTEX = /* glsl */ `
varying vec2 p;
void main(){
  p=position.xy;
  vec4 origin=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
  origin.xy+=p*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
  gl_Position=projectionMatrix*origin;
}`;

// The era-1 branch of Photon.ts's body (+ its outer halo), without the pixel shimmer. Instead of drawing it, the copy
// writes the pre-CRT luminance that shade1974CRT turns into `strength × the hero's phosphor level` here.
const ECHO_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 p;
uniform float strength;
uniform vec3 tint;
uniform vec3 tintUnit;
float stroke(float d,float w){return 1.0-smoothstep(w,w+max(0.005,fwidth(d)),abs(d));}
float glow(float d,float k){return exp(-abs(d)*k);}
float lum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}
void main(){
  vec3 pearl=vec3(1.0,0.98,0.91);
  vec2 q=abs(p);
  float r=length(p);
  float d=max(q.x,q.y);
  float pixel=1.0-smoothstep(0.22,0.26,d);
  float bracket=max(abs(q.x-0.39)-0.035,q.y-0.31);
  float ink=stroke(bracket,0.018)+stroke(q.y-0.4,0.015)*step(q.x,0.14);
  vec3 col=pearl*pixel+tint*(ink+glow(d,5.5)*0.45);
  float mask=1.0-smoothstep(0.43,0.52,d);
  float halo=glow(r-0.42,5.8)*(1.0-smoothstep(0.69,1.0,r));
  col+=tint*0.42*halo*smoothstep(0.5,0.59,r);
  float a=min(1.0,max(mask,ink+0.63*halo));
  float level=smoothstep(${CRT_LUM_LO.toFixed(3)},${CRT_LUM_HI.toFixed(3)},lum(col)*a)*strength;
  if(level<0.002) discard;
  // Inverse smoothstep: the luminance whose phosphor level is \`level\`.
  float t=0.5-sin(asin(1.0-2.0*min(level,1.0))/3.0);
  float l=${CRT_LUM_LO.toFixed(3)}+t*${(CRT_LUM_HI - CRT_LUM_LO).toFixed(3)};
  gl_FragColor=vec4(tintUnit*l,1.0);
}`;

interface Echo {
  mesh: THREE.Mesh;
  uniforms: { strength: { value: number }; tint: { value: THREE.Color }; tintUnit: { value: THREE.Color } };
}

/** The copies + their history. Owned by HeroVisual. */
export class PhosphorAfterglow {
  private readonly history = new PhosphorHistory();
  private readonly echoes: Echo[] = [];
  private readonly pose = new Float64Array(SAMPLE_FIELDS);
  private readonly green = new THREE.Color(PHOSPHOR_GREEN);
  private readonly tint = new THREE.Color();
  private readonly tintUnit = new THREE.Color();

  constructor(scene: THREE.Scene) {
    const geom = new THREE.PlaneGeometry(2, 2);
    for (let i = 0; i < AFTERGLOW_COPIES; i++) {
      // Every copy shares the same tint objects (one update per frame).
      const uniforms = { strength: { value: 0 }, tint: { value: this.tint }, tintUnit: { value: this.tintUnit } };
      const mesh = new THREE.Mesh(
        geom,
        new THREE.ShaderMaterial({
          uniforms,
          vertexShader: ECHO_VERTEX,
          fragmentShader: ECHO_FRAGMENT,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          // MAX: overlapping copies (and the world under them) keep the brightest value instead of adding up.
          blending: THREE.CustomBlending,
          blendEquation: THREE.MaxEquation,
          blendEquationAlpha: THREE.MaxEquation
        })
      );
      // Under the hero body (Photon sprite = 5).
      mesh.renderOrder = 4;
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.echoes.push({ mesh, uniforms });
      scene.add(mesh);
    }
  }

  /** Forget the trail (seek, respawn, chapter load, death). */
  public reset(): void {
    this.history.reset();
    this.hide();
  }

  public hide(): void {
    for (const e of this.echoes) e.mesh.visible = false;
  }

  /**
   * Record the drawn hero (`pos`, `scale` = the body's final transform) at render clock `time` and place the copies.
   * `show` false hides them but keeps the history (they come back seamlessly).
   */
  public update(
    time: number,
    pos: THREE.Vector3,
    scale: THREE.Vector3,
    tint: THREE.Color,
    show: boolean,
    reducedMotion: boolean
  ): void {
    this.history.push(time, pos.x, pos.y, pos.z, scale.x, scale.y);
    if (!show) {
      this.hide();
      return;
    }
    this.tint.copy(tint).lerp(this.green, ECHO_TINT_MIX);
    // Unit-luminance tint: tintUnit × l has luminance l.
    const l = this.tint.r * 0.299 + this.tint.g * 0.587 + this.tint.b * 0.114;
    this.tintUnit.copy(this.tint).multiplyScalar(l > 1e-4 ? 1 / l : 0);
    const span = reducedMotion ? AFTERGLOW_REDUCED_SPAN : 1;
    const gain = reducedMotion ? AFTERGLOW_REDUCED_STRENGTH : 1;
    const pose = this.pose;
    for (let i = 0; i < this.echoes.length; i++) {
      const e = this.echoes[i];
      if (!this.history.sample((i + 1) * AFTERGLOW_STEP * span, pose)) {
        e.mesh.visible = false;
        continue;
      }
      const dist = Math.hypot(pose[0] - pos.x, pose[1] - pos.y);
      const fade = smooth((dist - ECHO_FADE_START) / (ECHO_FADE_END - ECHO_FADE_START));
      const strength = afterglowStrength(i) * gain * fade;
      e.mesh.visible = strength > 0.002;
      if (!e.mesh.visible) continue;
      e.mesh.position.set(pose[0], pose[1], pose[2]);
      e.mesh.scale.set(pose[3], pose[4], 1);
      e.uniforms.strength.value = strength;
    }
  }
}

function smooth(t: number): number {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}
