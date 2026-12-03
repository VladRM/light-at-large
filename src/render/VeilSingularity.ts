import * as THREE from 'three';
import type { LevelItem } from '../core/types';

/**
 * Chapter V "The Veil" — GARGANTUA (Monumental Opening Event Horizon Singularity).
 *
 * A screen-filling, 3D-layered Relativistic Black Hole straddling the starlight runway — with ZERO
 * artificial barrier walls. Gargantua's gravity itself is the force:
 *  - Rear Layer (z = -2.2, 30u x 22u): Pitch-black Schwarzschild Event Horizon (rs = 3.15u),
 *    incandescent Photon Sphere, Doppler-beamed Keplerian accretion disc, monumental bent
 *    Einstein arches, and inward-spiraling gravitational suction filaments.
 *  - Foreground Equatorial Accretion Belt (z = +1.45): Near half of the tilted accretion plasma
 *    sweeping IN FRONT of the hero as they approach and escape across the Event Horizon.
 *
 * Drives stateless, seek-safe envelopes for the renderer:
 *  - `pull` (0..1): Rising gravitational tug while approaching WITHOUT holding SHIFT (near-miss lift/strain).
 *  - `escape` (0..1): Relativistic escape intensity while holding SHIFT across/past the Event Horizon.
 *  - `lens` (0..1): Screen-space Einstein gravitational lensing on approach.
 *  - `dive` / `divePhase`: Concentric circular Einstein Ring peeling off Gargantua on escape.
 *  - `veilReveal` & `astrolabeReveal`: Deep Space -> Neural Veil sky + staggered Astrolabe unfolding.
 */

const VERTEX = /* glsl */ `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BACK_SINGULARITY_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vLocal;
uniform float uVeilTime;
uniform float uTime;
uniform float uHalfX;
uniform float uHalfY;
uniform float uCharge;
uniform float uFrozen;
uniform float uFlareK;
uniform float uFlareP;
uniform float uCaptureK;
uniform float uCaptureP;
uniform float uFade;

const vec3 AMBER = vec3(1.0, 0.44, 0.12);
const vec3 GOLD = vec3(1.0, 0.80, 0.36);
const vec3 CRIMSON = vec3(0.95, 0.16, 0.24);
const vec3 CYAN = vec3(0.22, 0.88, 1.0);
const vec3 SAPPHIRE = vec3(0.12, 0.52, 0.98);
const vec3 WHITE = vec3(0.97, 0.99, 1.0);

float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = rot * p * 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = vLocal;
  vec2 en = abs(p) / vec2(uHalfX, uHalfY);
  float env = (1.0 - smoothstep(0.72, 1.0, en.x)) * (1.0 - smoothstep(0.72, 1.0, en.y));
  if (env <= 0.001) discard;

  float r = length(p);
  float ang = atan(p.y, p.x);
  float rs = 3.15; // Colossal Event Horizon shadow radius (6.3u diameter!)

  // Gargantua ~11 deg equatorial tilt
  float c = cos(0.19);
  float s = sin(0.19);
  vec2 tp = mat2(c, -s, s, c) * p;

  // 1. Wide Keplerian equatorial accretion disc stretching ±13u across the horizon
  float discY = tp.y * 5.6;
  float discR = length(vec2(tp.x, discY));
  float nSwirl = fbm(vec2(ang * 4.0 + uVeilTime * 1.45, discR * 0.95 - uVeilTime * 0.8));
  float bands = 0.45 + 0.55 * sin(discR * 3.8 - uVeilTime * 3.6 + nSwirl * 4.4);
  float fineRings = 0.6 + 0.4 * sin(discR * 9.5 + nSwirl * 3.0 - uVeilTime * 2.2);
  float plasma = mix(0.28, 1.0, bands * fineRings);

  float discEnv = exp(-pow((discR - 5.4) / 3.9, 2.0)) * smoothstep(rs * 0.92, rs * 1.12, discR);
  float discPlane = exp(-abs(tp.y) * 2.65) * smoothstep(rs * 0.94, rs * 1.18, abs(tp.x)) * exp(-max(abs(tp.x) - rs, 0.0) * 0.16);

  // 2. Monumental upper & lower gravitationally lensed Einstein arches
  float archR = abs(r - rs * 1.38);
  float archSpread = smoothstep(0.08, 0.72, abs(tp.y) / max(r, 0.001));
  float archNoise = fbm(vec2(ang * 5.0 - uVeilTime * 1.2, r * 1.2));
  float archStriations = 0.5 + 0.5 * sin(r * 6.5 - uVeilTime * 3.0 + archNoise * 3.6);
  float lensedArch = exp(-(archR * archR) / 0.46) * archSpread * (0.42 + 0.58 * archStriations);
  float outerArch = exp(-pow((r - rs * 1.72) / 0.52, 2.0)) * archSpread * (0.35 + 0.65 * archNoise) * 0.48;

  // 3. Inward-spiraling gravitational suction streamlines (visually pulling space toward the horizon!)
  float spiralPhase = ang * 7.0 + r * 0.95 + uVeilTime * 4.2;
  float streamRib = pow(max(0.0, 0.5 + 0.5 * sin(spiralPhase + archNoise * 2.2)), 5.0);
  float streamMask = smoothstep(rs * 1.02, rs * 1.35, r) * (1.0 - smoothstep(rs * 1.8, rs * 3.2, r));
  float inflow = streamRib * streamMask * (0.26 + 0.42 * uCharge) * (1.0 - uFrozen * 0.55);

  // 4. Razor-thin incandescent Photon Sphere hugging the Schwarzschild shadow
  float photonInner = exp(-pow((r - rs * 1.022) / 0.044, 2.0));
  float photonRimGlow = exp(-pow((r - rs * 1.06) / 0.16, 2.0)) * 0.52;
  float photonHalo = exp(-max(r - rs, 0.0) * 0.58) * (0.20 + 0.16 * uCharge);

  // 5. Relativistic Doppler beaming (amber-gold in linear time -> sapphire-cyan on SHIFT; angry crimson on capture!)
  float doppler = smoothstep(-9.0, 9.0, -tp.x);
  vec3 warmHot = mix(mix(CRIMSON, AMBER, 0.55), GOLD, doppler * 0.92);
  vec3 frozenCol = mix(SAPPHIRE, CYAN, doppler * 0.85);
  vec3 discCol = mix(warmHot, frozenCol, uFrozen * 0.9);
  vec3 archCol = mix(mix(AMBER, GOLD, 0.55 + doppler * 0.35), mix(SAPPHIRE, CYAN, 0.65), uFrozen * 0.9);
  // Capture redshift surge when Gargantua swallows the hero
  discCol = mix(discCol, mix(CRIMSON, AMBER, 0.4), uCaptureK * 0.78);
  archCol = mix(archCol, CRIMSON, uCaptureK * 0.72);

  vec3 glow = vec3(0.0);
  glow += discCol * (discEnv * plasma * 0.72 + discPlane * (0.48 + 0.52 * bands) * 0.66) * (0.85 + 0.25 * uCharge);
  glow += archCol * (lensedArch * 0.92 + outerArch * 0.62) * (0.85 + 0.25 * uCharge);
  glow += mix(AMBER, CYAN, uFrozen * 0.85) * inflow * 0.82;
  glow += mix(mix(GOLD, WHITE, 0.42), mix(CYAN, WHITE, 0.65), uFrozen) * photonInner * (1.05 + 0.28 * uCharge + 0.42 * uFlareK);
  glow += mix(AMBER, CYAN, uFrozen * 0.9) * photonRimGlow * (0.85 + 0.25 * uCharge);
  glow += mix(vec3(0.46, 0.20, 0.16), CYAN, 0.25 + 0.75 * uFrozen) * photonHalo * 0.65;

  // Delicate gravitational curvature rings pulling gently inward toward the Event Horizon
  float curWave = fract(-uVeilTime * 0.45);
  float cur1 = exp(-pow((r - rs * (1.15 + curWave * 1.45)) / 0.055, 2.0)) * (1.0 - curWave) * (0.14 + 0.22 * uCharge);
  float cur2 = exp(-pow((r - rs * (1.15 + fract(curWave + 0.5) * 1.45)) / 0.045, 2.0)) * (1.0 - fract(curWave + 0.5)) * (0.12 + 0.18 * uCharge);
  glow += mix(GOLD, CYAN, 0.35 + 0.65 * uFrozen) * (cur1 + cur2);

  // Expanding cyan-white Einstein-ring shockwave on relativistic escape!
  if (uFlareK > 0.002) {
    float waveR = rs * 0.9 + uFlareP * (uHalfX - rs * 0.6);
    float shock = exp(-pow((r - waveR) / 0.52, 2.0));
    glow += mix(CYAN, WHITE, 0.5) * shock * uFlareK * 1.4;
  }

  // Angry crimson-gold implosion wave when Gargantua swallows the hero!
  if (uCaptureK > 0.002) {
    float cR = mix(rs * 2.4, rs * 0.85, uCaptureP);
    float cRing = exp(-pow((r - cR) / 0.36, 2.0));
    glow += mix(CRIMSON, GOLD, 0.45) * (cRing * 1.45 + photonInner * 1.6) * uCaptureK;
  }

  // Soft filmic compression so Keplerian bands stay rich & detailed instead of clipping flat white
  glow = glow / (1.0 + glow * 0.62);

  // Pitch-black Event Horizon shadow core (swallows the starfield behind it!)
  float shadow = 1.0 - smoothstep(rs - 0.09, rs + 0.09, r);
  // Brief crimson-white singularity pinpoint flash inside the shadow at implosion peak
  float implodeCore = exp(-r * 2.6) * uCaptureK * smoothstep(0.45, 0.85, uCaptureP) * (1.0 - smoothstep(0.85, 1.0, uCaptureP));
  vec3 voidCore = vec3(0.002, 0.004, 0.011) + mix(CRIMSON, WHITE, 0.55) * implodeCore * 2.2;
  vec3 col = mix(glow, voidCore, shadow);
  float alpha = max(shadow * 0.99, clamp(max(max(glow.r, glow.g), glow.b) * 1.18, 0.0, 0.96)) * env * uFade;

  gl_FragColor = vec4(col, alpha);
}
`;

const FRONT_BELT_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vLocal;
uniform float uVeilTime;
uniform float uHalfX;
uniform float uHalfY;
uniform float uCharge;
uniform float uFrozen;
uniform float uCaptureK;
uniform float uFade;

const vec3 AMBER = vec3(1.0, 0.46, 0.14);
const vec3 GOLD = vec3(1.0, 0.84, 0.42);
const vec3 CRIMSON = vec3(0.95, 0.16, 0.24);
const vec3 CYAN = vec3(0.24, 0.90, 1.0);
const vec3 WHITE = vec3(0.98, 0.99, 1.0);

float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 p = vLocal;
  float c = cos(0.19);
  float s = sin(0.19);
  vec2 tp = mat2(c, -s, s, c) * p;

  float envX = 1.0 - smoothstep(uHalfX * 0.52, uHalfX * 0.96, abs(tp.x));
  float envY = 1.0 - smoothstep(uHalfY * 0.55, uHalfY * 0.96, abs(p.y));
  if (envX * envY <= 0.001) discard;

  float streamY = tp.y + 0.18;
  float ribbonCore = exp(-pow(streamY / 0.24, 2.0));
  float ribbonGlow = exp(-pow(streamY / 0.82, 2.0));
  float streak = noise(vec2(tp.x * 0.72 - uVeilTime * 3.8, streamY * 3.2));
  float filament = 0.48 + 0.52 * sin(tp.x * 1.4 - uVeilTime * 5.2 + streak * 4.0);

  float shadowSpan = 0.55 + 0.55 * exp(-pow(tp.x / 4.2, 2.0));
  float doppler = smoothstep(-8.0, 8.0, -tp.x);

  vec3 warmCol = mix(AMBER, mix(GOLD, WHITE, 0.32), doppler);
  vec3 coolCol = mix(vec3(0.14, 0.62, 1.0), mix(CYAN, WHITE, 0.4), doppler);
  vec3 col = mix(warmCol, coolCol, uFrozen * 0.9);
  col = mix(col, CRIMSON, uCaptureK * 0.72);

  float intensity = (ribbonCore * (0.55 + 0.45 * filament) * 0.78 + ribbonGlow * filament * 0.34) * shadowSpan * (0.85 + 0.25 * uCharge);
  vec3 outCol = col * intensity;
  outCol = outCol / (1.0 + outCol * 0.55);

  float alpha = clamp(intensity * 0.92, 0.0, 0.88) * envX * envY * uFade;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(outCol, alpha);
}
`;

const FLARE_LEN = 1.85;
const CAPTURE_LEN = 1.15;
const BACK_HALF_X = 15.0;
const BACK_HALF_Y = 11.0;
const FRONT_HALF_X = 13.0;
const FRONT_HALF_Y = 2.8;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export class VeilSingularity {
  public readonly root = new THREE.Group();
  public readonly centre = new THREE.Vector3();
  public readonly flareTint = new THREE.Color(0x78f4ff);

  /** Dramatic camera framing & dolly-zoom strength (0..1). */
  public focus = 0;
  /** Screen-space Einstein gravitational lensing intensity on approach (0..1). */
  public lens = 0;
  /** Gravitational tug (0..1) felt by the hero approaching WITHOUT holding SHIFT. */
  public pull = 0;
  /** Relativistic escape intensity (0..1) applied to the hero while escaping on SHIFT. */
  public escape = 0;
  /** Event Horizon Interior Dive envelope (0..1) driving the concentric Einstein Ring. */
  public dive = 0;
  /** Normalized progress (0..1) through the Einstein Ring expansion. */
  public divePhase = 0;
  /** Stateless, seek-safe sky Veil reveal (0 = Cold Deep Space, 1 = Neural Veil sky behind Einstein Ring). */
  public veilReveal = 0;
  /** Slower staggered entrance (0..1 across beats 8..17.5) for the 3-Ring Astrolabe & cosmic starlight filaments. */
  public astrolabeReveal = 0;
  /** Anamorphic crossing flare (0..1). */
  public flare = 0;

  private readonly backMat: THREE.ShaderMaterial;
  private readonly frontMat: THREE.ShaderMaterial;
  private flareStart = -1;
  private captureStart = -1;
  private frozenBlend = 0;

  constructor(item: LevelItem, cx: number, z: number) {
    this.root.position.set(cx, item.y, z);
    this.centre.set(cx, item.y, z);

    // 1. Rear Gargantua Black Hole + Warped Einstein Arches + Inward Suction Streams (z = -2.2)
    this.backMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: BACK_SINGULARITY_FRAGMENT,
      uniforms: {
        uVeilTime: { value: 0 },
        uTime: { value: 0 },
        uHalfX: { value: BACK_HALF_X },
        uHalfY: { value: BACK_HALF_Y },
        uCharge: { value: 0 },
        uFrozen: { value: 0 },
        uFlareK: { value: 0 },
        uFlareP: { value: 0 },
        uCaptureK: { value: 0 },
        uCaptureP: { value: 0 },
        uFade: { value: 1 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(BACK_HALF_X * 2, BACK_HALF_Y * 2), this.backMat);
    backMesh.position.z = -2.2;
    backMesh.renderOrder = 1;
    this.root.add(backMesh);

    // 2. Foreground Equatorial Accretion Belt sweeping IN FRONT of the hero (z = +1.45)
    this.frontMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRONT_BELT_FRAGMENT,
      uniforms: {
        uVeilTime: { value: 0 },
        uHalfX: { value: FRONT_HALF_X },
        uHalfY: { value: FRONT_HALF_Y },
        uCharge: { value: 0 },
        uFrozen: { value: 0 },
        uCaptureK: { value: 0 },
        uFade: { value: 1 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(FRONT_HALF_X * 2, FRONT_HALF_Y * 2), this.frontMat);
    frontMesh.position.z = 1.45;
    frontMesh.renderOrder = 8;
    this.root.add(frontMesh);
  }

  public triggerPass(time: number): void {
    this.flareStart = time;
  }

  public triggerCapture(time: number): void {
    this.captureStart = time;
  }

  public reset(): void {
    this.flareStart = -1;
    this.captureStart = -1;
    this.flare = 0;
    this.frozenBlend = 0;
  }

  public update(
    dt: number,
    time: number,
    veilTime: number,
    beatU: number,
    heroX: number,
    fade: number,
    chronoActive: boolean,
    heroAlive: boolean
  ): void {
    // Beats until hero centre reaches the Event Horizon centre (>0 approaching, 0 inside, <0 emerged)
    const dBeats = (this.centre.x - (heroX + 0.5)) / beatU;

    const charge = dBeats >= 0 ? smoothstep(7.2, 0.2, dBeats) : 1 - smoothstep(0, 2.2, -dBeats);
    this.focus = dBeats >= 0 ? smoothstep(5.4, 0.15, dBeats) : 1 - smoothstep(0, 2.1, -dBeats);
    this.lens = dBeats >= 0 ? smoothstep(5.2, 0.35, dBeats) : 1 - smoothstep(0, 0.45, -dBeats);

    // Near-miss gravitational pull when approaching WITHOUT holding SHIFT (zero once frozen!)
    const pullZone = dBeats >= -0.35 ? smoothstep(3.8, 0.35, dBeats) : 0;
    this.pull = heroAlive && !chronoActive ? pullZone : 0;

    // Relativistic escape envelope applied to the hero while holding SHIFT across/escaping the horizon!
    const escapeZone = smoothstep(2.4, 0.45, dBeats) * (1 - smoothstep(-0.6, -2.0, dBeats));
    this.escape = heroAlive && chronoActive ? escapeZone : 0;

    // Event Horizon Interior Dive (only when escaping alive on SHIFT; never during capture death!)
    const diveIn = smoothstep(0.6, -0.08, dBeats);
    const diveOut = 1 - smoothstep(-0.85, -2.05, dBeats);
    this.dive = heroAlive ? diveIn * diveOut : 0;
    this.divePhase = smoothstep(0.6, -2.05, dBeats);

    // Deep Space (0) -> Inside The Veil sky (1): synced cleanly to the expanding Einstein Ring!
    this.veilReveal = smoothstep(-0.25, -2.4, dBeats);
    // Cathedral Astrolabe & cosmic monolith filaments unfold layer-by-layer across beats ~8.0 -> 17.5
    this.astrolabeReveal = smoothstep(-1.0, -10.5, dBeats);

    // Fade Gargantua out cleanly behind the camera after emerging into The Veil
    const postFade = dBeats < -1.8 ? 1 - smoothstep(-1.8, -3.6, dBeats) : 1;
    const totalFade = fade * postFade;
    this.root.visible = totalFade > 0.002;

    let flareP = 0;
    this.flare = 0;
    if (this.flareStart >= 0) {
      const age = time - this.flareStart;
      if (age >= FLARE_LEN || age < 0) {
        this.flareStart = -1;
      } else {
        this.flare = (1 - Math.exp(-age / 0.09)) * Math.exp(-age / 0.62);
        flareP = 1 - Math.pow(1 - age / FLARE_LEN, 2.0);
      }
    }

    let captureK = 0;
    let captureP = 0;
    if (this.captureStart >= 0) {
      const age = time - this.captureStart;
      if (age >= CAPTURE_LEN || age < 0) {
        this.captureStart = -1;
      } else {
        captureP = Math.min(1, age / 0.85);
        captureK = Math.sin(Math.min(1, age / CAPTURE_LEN) * Math.PI);
      }
    }

    this.frozenBlend += ((chronoActive && heroAlive ? 1 : 0) - this.frozenBlend) * Math.min(1, dt * 14);

    const b = this.backMat.uniforms;
    b.uVeilTime.value = veilTime;
    b.uTime.value = time;
    b.uCharge.value = charge;
    b.uFrozen.value = this.frozenBlend;
    b.uFlareK.value = this.flare;
    b.uFlareP.value = flareP;
    b.uCaptureK.value = captureK;
    b.uCaptureP.value = captureP;
    b.uFade.value = totalFade;

    const fr = this.frontMat.uniforms;
    fr.uVeilTime.value = veilTime;
    fr.uCharge.value = charge;
    fr.uFrozen.value = this.frozenBlend;
    fr.uCaptureK.value = captureK;
    fr.uFade.value = totalFade;
  }
}
