import * as THREE from 'three';
import type { LevelItem } from '../core/types';
import { getItemY } from '../core/PhysicsEngine';
import { getIrisOpening } from '../core/iris';

/**
 * Chapter IV "The Retina" — the monumental photonic aperture (iris_gate): where the light enters the eye.
 *
 * A precision optical instrument, never an eyeball: a smoked-obsidian membrane with an 8-blade dark-bronze
 * diaphragm in a champagne-gold housing, framed by a coplanar lens system (glass disc with soft caustics, engraved
 * counter-rotating scale rings) and a short stack of lens-element rings along the optical axis that the hero flies
 * through. Everything is built once; per frame only uniforms and two scalars (focus / flare) change.
 *
 * Gameplay contract: the opening is a regular octagon with FLAT top/bottom sides whose inradius is exactly
 * getIrisOpening / 2, centred on getItemY — the same numbers PhysicsEngine collides against. No decorative layer
 * ever draws inside the housing.
 */

const VERTEX = /* glsl */ `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const COMMON = /* glsl */ `
const float PI = 3.14159265;
const float TAU = 6.2831853;
const vec3 CHAMPAGNE = vec3(1.0, 0.84, 0.58);
const vec3 ROSE_GOLD = vec3(0.95, 0.62, 0.55);
const vec3 WARM_WHITE = vec3(1.0, 0.93, 0.8);
const vec3 GOLD = vec3(1.0, 0.76, 0.23);
float hairline(float x, float w) {
  float ww = max(w, fwidth(x) * 0.9);
  return exp(-x * x / (ww * ww));
}
`;

// Membrane + diaphragm. uCharge (0..1) = anticipation as the hero approaches, uFlare (0..1) = crossing bloom.
const MEMBRANE_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vLocal;
uniform float uTime;
uniform float uCenterY;
uniform float uPupilR;
uniform float uRingR;
uniform float uOpen;
uniform float uHalfW;
uniform float uTopY;
uniform float uFade;
uniform float uCharge;
uniform float uFlare;
uniform float uGold;
${COMMON}
const float BLADES = 8.0;
float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}
void main() {
  vec2 d = vLocal - vec2(0.0, uCenterY);
  float r = length(d);
  float ang = atan(d.y, d.x);
  float aaR = max(fwidth(r), 0.003);

  // Wall: dark smoked glass with a slow faint sheen and a hairline champagne frame (solid, but quiet)
  float sheen = 0.5 + 0.5 * sin(vLocal.x * 1.1 + vLocal.y * 0.3 - uTime * 0.12);
  vec3 col = vec3(0.028, 0.024, 0.04) + vec3(0.045, 0.036, 0.05) * sheen * sheen * (1.0 + 0.6 * uCharge);
  float a = 0.7;
  float ex = uHalfW - abs(vLocal.x);
  float ey = uTopY - vLocal.y;
  float frame = max(1.0 - smoothstep(0.0, 0.035 + fwidth(ex), ex), 1.0 - smoothstep(0.0, 0.035 + fwidth(ey), ey));
  col += CHAMPAGNE * frame * 0.6;
  a = max(a, frame * 0.85);

  // Opening polygon distance (flat top/bottom; corners slightly rounded like curved blade edges)
  float pd = -1e3;
  float halfSide = uPupilR * tan(PI / BLADES);
  float seam = 0.0;
  float shadow = 0.0;
  for (int k = 0; k < 8; k++) {
    float th = PI * 0.5 + float(k) * TAU / BLADES;
    vec2 n = vec2(cos(th), sin(th));
    float s = dot(d, n);
    pd = smax(pd, s, 0.12 * uPupilR);
    // Blade seam: this blade's straight edge continues past the opening's corner towards the housing
    float along = dot(d, vec2(-n.y, n.x));
    float past = smoothstep(halfSide, halfSide + 0.08, along);
    float off = s - uPupilR;
    seam += exp(-off * off / 0.00025) * past;
    shadow += (off > 0.0 ? exp(-off / 0.1) : 0.0) * past;
  }
  float aaP = max(fwidth(pd), 0.003);
  float outside = smoothstep(uPupilR - aaP, uPupilR + aaP, pd);
  float inHousing = 1.0 - smoothstep(uRingR - aaR, uRingR + aaR, r);

  // Diaphragm blades: dark bronze-obsidian metal, soft anisotropic lens sheen, faint seams. As the light
  // approaches, warm light spills onto the blade lips and the sheen sweeps slowly round the diaphragm.
  float bladeMask = outside * inHousing;
  float rs = clamp((r - uPupilR) / max(uRingR - uPupilR, 0.001), 0.0, 1.0);
  vec3 blade = mix(vec3(0.16, 0.12, 0.1), vec3(0.065, 0.052, 0.068), rs);
  blade += CHAMPAGNE * (0.07 + 0.1 * uCharge) * pow(0.5 + 0.5 * cos(2.0 * ang - 0.8 - uCharge * 0.7), 6.0);
  blade *= 1.0 - 0.35 * min(shadow, 1.0);
  blade += CHAMPAGNE * min(seam, 1.0) * (0.28 + 0.3 * uCharge * uOpen);
  blade += CHAMPAGNE * exp(-max(pd - uPupilR, 0.0) / 0.3) * (0.16 * uCharge + 0.5 * uFlare);
  col = mix(col, blade, bladeMask);
  a = mix(a, 0.92, bladeMask);

  // Housing ring: thin champagne-gold barrel with a fine rose-gold tick scale
  float ringW = 0.14;
  float housing = smoothstep(uRingR - aaR, uRingR + aaR, r) * (1.0 - smoothstep(uRingR + ringW - aaR, uRingR + ringW + aaR, r));
  col = mix(col, vec3(0.1, 0.08, 0.065), housing);
  a = mix(a, 0.95, housing);
  float q = fract(ang * 48.0 / TAU);
  float tick = (1.0 - smoothstep(0.05, 0.11, min(q, 1.0 - q))) * smoothstep(uRingR + 0.035, uRingR + 0.055, r) * (1.0 - smoothstep(uRingR + 0.1, uRingR + 0.115, r));
  col += ROSE_GOLD * tick * (0.32 + 0.3 * uCharge);
  float lineIn = exp(-pow((r - uRingR) / 0.02, 2.0));
  float lineOut = exp(-pow((r - uRingR - ringW) / 0.016, 2.0));
  col += CHAMPAGNE * (lineIn * (0.95 + 0.3 * uOpen + 0.5 * uCharge) + lineOut * (0.5 + 0.4 * uCharge));
  a = max(a, max(lineIn, lineOut * 0.8));

  // Opening: clear glass (pass here) with a warm inner rim; the bright edge sits EXACTLY on the opening.
  // Light gathers in the pupil as the hero approaches: a soft warm focus that never outshines the edge.
  float inside = 1.0 - outside;
  float rim = exp(-max(uPupilR - pd, 0.0) / 0.12);
  float gather = exp(-r * r / max(uPupilR * uPupilR * 0.45, 0.01)) * uCharge * (0.45 + 0.55 * uOpen);
  // Frozen (SHIFT, Ch V): the pupil fills with golden light, fading in/out through uGold (0 = unchanged).
  vec3 pupilTint = mix(CHAMPAGNE, GOLD, uGold);
  float goldFill = uGold * (0.3 + 0.35 * exp(-r * r / max(uPupilR * uPupilR * 0.6, 0.01)));
  col = mix(col, pupilTint * (0.35 + 0.4 * gather + goldFill) + WARM_WHITE * uFlare * 0.6, inside);
  a = mix(a, 0.03 + 0.14 * rim * (0.6 + 0.4 * uOpen) + 0.22 * gather + 0.35 * uFlare + 0.3 * goldFill, inside);
  float edge = exp(-pow((pd - uPupilR) / 0.028, 2.0));
  col += mix(CHAMPAGNE, GOLD, uGold) * edge * (0.85 + 0.5 * uOpen + 0.4 * uCharge + 0.35 * uGold) + WARM_WHITE * edge * uFlare;
  col += GOLD * uGold * rim * 0.22;
  a = max(a, edge);

  // Crossing bloom: the whole glass warms for a moment
  col += WARM_WHITE * uFlare * 0.22 * exp(-r / (uRingR * 1.4)) * (1.0 - inside);

  gl_FragColor = vec4(col, a * uFade);
}
`;

// Coplanar lens system around the housing (additive light only, nothing inside the housing).
const LENS_FIELD_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vLocal;
uniform float uTime;
uniform float uCenterY;
uniform float uRingR;
uniform float uHalf;
uniform float uOpen;
uniform float uCharge;
uniform float uFlareK;
uniform float uFlareP;
uniform float uSpin;
uniform float uFade;
${COMMON}
void main() {
  vec2 d = vLocal - vec2(0.0, uCenterY);
  float r = length(d);
  float rH = uRingR + 0.14;
  if (r < rH) discard;
  float t = r - rH;
  float ang = atan(d.y, d.x);

  float breathe = 0.75 + 0.45 * uOpen * uCharge;
  float lift = 1.0 + 0.85 * uCharge;
  vec3 col = vec3(0.0);

  // Soft corona hugging the housing
  col += CHAMPAGNE * exp(-t / 0.4) * (0.06 + 0.2 * uCharge * breathe);

  // Lens-glass disc with slow soft caustics (rH .. rH + 1.5)
  float disc = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(1.3, 1.5, t));
  float c1 = sin(ang * 7.0 + r * 3.1 - uTime * 0.14 + 1.4 * sin(ang * 3.0 + uTime * 0.08));
  float c2 = sin(ang * 11.0 - r * 2.3 + uTime * 0.1);
  float caustic = pow(max(c1 * c2, 0.0), 2.0);
  col += mix(ROSE_GOLD, CHAMPAGNE, 0.5 + 0.5 * c2) * disc * (0.03 + 0.14 * caustic) * lift;

  // Engraved barrel rings: a bright double hairline, a dashed ring (+), a focus scale (−), three long arcs (+)
  float ring1 = hairline(t - 1.5, 0.022) * 0.45 + hairline(t - 1.62, 0.012) * 0.22;
  float a2 = ang + uSpin;
  float q2 = fract(a2 * 36.0 / TAU);
  float dash2 = (smoothstep(0.0, 0.04, q2) - smoothstep(0.58, 0.62, q2)) * hairline(t - 2.6, 0.035);
  float a3 = ang - uSpin * 0.7;
  float q3 = fract(a3 * 96.0 / TAU);
  float major = step(mod(floor(a3 * 96.0 / TAU), 8.0), 0.5);
  float tk = 1.0 - smoothstep(0.06, 0.16, min(q3, 1.0 - q3));
  float ticks = tk * step(4.0, t) * step(t, 4.12 + 0.22 * major) + hairline(t - 4.0, 0.014) * 0.6;
  float a4 = ang + uSpin * 0.45;
  float arcs = smoothstep(0.15, 0.3, sin(a4 * 3.0)) * hairline(t - 5.9, 0.03);
  float ring5 = hairline(t - 7.6, 0.02) * 0.3;
  col += CHAMPAGNE * (ring1 + dash2 * 0.34 + arcs * 0.32 + ring5) * lift * breathe;
  col += ROSE_GOLD * ticks * 0.3 * lift * breathe;

  // Gathering light: fine radial rays carrying pulses INWARD into the pupil
  float rays = pow(max(cos(ang * 18.0 + 2.0 * sin(ang * 5.0 + uTime * 0.12)), 0.0), 10.0);
  float flow = pow(fract(r * 0.32 + uTime * 0.55), 5.0);
  float gatherEnv = smoothstep(0.0, 0.6, t) * exp(-t / 3.5);
  col += WARM_WHITE * rays * (0.3 + 0.7 * flow) * gatherEnv * uCharge * uCharge * 0.3;

  // Crossing: an expanding warm wavefront + an outward radial burst
  if (uFlareK > 0.001) {
    float wave = hairline(t - uFlareP * 12.0, 0.2 + 0.9 * uFlareP);
    float burstRays = pow(max(cos(ang * 12.0 + 0.4), 0.0), 6.0);
    col += WARM_WHITE * uFlareK * (wave * 0.8 + exp(-t / (0.6 + 4.0 * uFlareP)) * 0.5
      + burstRays * exp(-t / (1.0 + 7.0 * uFlareP)) * 0.6);
  }

  // Dissolve into the glass floor (y = 0) and at the quad's edge
  float floorFade = smoothstep(-0.02, 0.9, vLocal.y);
  float edge = 1.0 - smoothstep(uHalf - 1.2, uHalf - 0.05, r);
  gl_FragColor = vec4(col * floorFade * edge * uFade, 1.0);
}
`;

// One lens element of the stack along the optical axis (hairline + dashed barrel band + fine inner ticks).
const LENS_RING_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vLocal;
uniform float uCenterY;
uniform float uR;
uniform float uSeg;
uniform float uSpin;
uniform float uGlow;
uniform float uFade;
${COMMON}
void main() {
  vec2 d = vLocal - vec2(0.0, uCenterY);
  float r = length(d);
  if (abs(r - uR) > 0.6) discard;
  float ang = atan(d.y, d.x);
  float hair = hairline(r - uR, 0.028);
  float q = fract((ang + uSpin) * uSeg / TAU);
  float seg = smoothstep(0.0, 0.03, q) - smoothstep(0.5, 0.53, q);
  float band = seg * hairline(r - uR - 0.22, 0.05);
  float q2 = fract((ang - uSpin) * uSeg * 4.0 / TAU);
  float tick = (1.0 - smoothstep(0.05, 0.14, min(q2, 1.0 - q2))) * step(uR - 0.32, r) * step(r, uR - 0.12);
  vec3 col = CHAMPAGNE * (hair * 0.7 + band * 0.45) + ROSE_GOLD * tick * 0.4;
  float floorFade = smoothstep(-0.02, 0.9, vLocal.y);
  gl_FragColor = vec4(col * uGlow * floorFade * uFade, 1.0);
}
`;

/** Lens-element stack: offset along the optical axis (+ = towards the incoming hero), radius, dash count, spin. */
const LENS_STACK = [
  { axial: 3.2, r: 5.6, seg: 24, spin: 1.0, glow: 0.45 },
  { axial: 1.6, r: 4.1, seg: 16, spin: -0.8, glow: 0.55 },
  { axial: -1.8, r: 4.8, seg: 32, spin: 0.6, glow: 0.4 }
];

const LENS_FIELD_HALF = 10.5;
/** Crossing flare duration (s): soft attack, long gentle decay. */
const FLARE_LEN = 2.0;
/** Seconds for the frozen-gold tint to fade fully in/out. */
const GOLD_FADE = 0.2;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export class RetinaAperture {
  public readonly root = new THREE.Group();
  /** Camera focus weight: eases in over the last ~2 beats, holds through the crossing, releases after. */
  public focus = 0;
  /** Crossing flare envelope (0..1). */
  public flare = 0;
  /** World-space pupil centre (updated every frame). */
  public readonly centre = new THREE.Vector3();

  private readonly item: LevelItem;
  private readonly membrane: THREE.ShaderMaterial;
  private readonly field: THREE.ShaderMaterial;
  private readonly rings: THREE.ShaderMaterial[] = [];
  private spin = 0;
  private gold = 0;
  private flareStart = -1;

  constructor(item: LevelItem, x: number, z: number) {
    this.item = item;
    const ringR = (item.h * 0.5) / Math.cos(Math.PI / 8) + 0.3;
    const halfW = ringR + 0.14 + 0.4;
    const topY = Math.max(8.65, item.y + ringR + 0.6);

    // The optic is oriented across the travel axis (like the era-4 portals); local +z faces the incoming hero.
    const optic = new THREE.Group();
    optic.rotation.y = -Math.PI * 0.4;
    this.root.add(optic);
    this.root.position.set(x, 0, z);

    // Floor-to-ceiling membrane (geometry in world-y so the shader's local y is world height).
    const memGeom = new THREE.PlaneGeometry(halfW * 2, topY);
    memGeom.translate(0, topY * 0.5, 0);
    this.membrane = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: MEMBRANE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uCenterY: { value: item.y },
        uPupilR: { value: item.h * 0.5 },
        uRingR: { value: ringR },
        uOpen: { value: 1 },
        uHalfW: { value: halfW },
        uTopY: { value: topY },
        uFade: { value: 1 },
        uCharge: { value: 0 },
        uFlare: { value: 0 },
        uGold: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const membrane = new THREE.Mesh(memGeom, this.membrane);
    membrane.renderOrder = 1;
    optic.add(membrane);

    // Coplanar lens field (drawn after the membrane, additive light on top of it).
    const fieldGeom = new THREE.PlaneGeometry(LENS_FIELD_HALF * 2, LENS_FIELD_HALF * 2);
    fieldGeom.translate(0, item.y, 0);
    this.field = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: LENS_FIELD_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uCenterY: { value: item.y },
        uRingR: { value: ringR },
        uHalf: { value: LENS_FIELD_HALF },
        uOpen: { value: 1 },
        uCharge: { value: 0 },
        uFlareK: { value: 0 },
        uFlareP: { value: 0 },
        uSpin: { value: 0 },
        uFade: { value: 1 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const field = new THREE.Mesh(fieldGeom, this.field);
    field.position.z = 0.02;
    field.renderOrder = 2;
    optic.add(field);

    // Lens-element stack along the optical axis: the hero flies through their centres.
    for (const s of LENS_STACK) {
      const half = s.r + 0.6;
      const geom = new THREE.PlaneGeometry(half * 2, half * 2);
      geom.translate(0, item.y, 0);
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: LENS_RING_FRAGMENT,
        uniforms: {
          uCenterY: { value: item.y },
          uR: { value: s.r },
          uSeg: { value: s.seg },
          uSpin: { value: 0 },
          uGlow: { value: s.glow },
          uFade: { value: 1 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(geom, mat);
      ring.position.z = s.axial;
      ring.renderOrder = 2;
      optic.add(ring);
      this.rings.push(mat);
    }
    this.centre.set(x, item.y, z);
  }

  /** The hero's box has fully crossed the pupil (SimEvent 'iris_pass'). */
  public triggerPass(time: number): void {
    this.flareStart = time;
  }

  public reset(): void {
    this.flareStart = -1;
    this.flare = 0;
    this.gold = 0;
    this.membrane.uniforms.uGold.value = 0;
  }

  /** Opening inradius = getIrisOpening / 2 EXACTLY (same function as physics collision). */
  public update(
    dt: number,
    time: number,
    musicTime: number,
    bpm: number,
    beatU: number,
    heroX: number,
    fade: number,
    frozen = false
  ): void {
    const it = this.item;
    const open = getIrisOpening(it, musicTime, bpm);
    const minOpen = Math.min(it.h, it.irisMinOpening ?? 0.5);
    const openK = it.h - minOpen > 1e-4 ? (open - minOpen) / (it.h - minOpen) : 1;
    const cy = getItemY(it, musicTime);
    this.centre.y = cy;

    // Beats until the hero's centre reaches the membrane (negative once through).
    const dBeats = (it.x + it.w * 0.5 - (heroX + 0.5)) / beatU;
    const charge = dBeats >= 0 ? smoothstep(9, 0.25, dBeats) : 1 - smoothstep(0, 2.2, -dBeats);
    this.focus = dBeats >= 0 ? smoothstep(2.4, 0.25, dBeats) : 1 - smoothstep(0, 1.7, -dBeats);

    let flareP = 0;
    this.flare = 0;
    if (this.flareStart >= 0) {
      const age = time - this.flareStart;
      if (age >= FLARE_LEN || age < 0) {
        this.flareStart = -1;
      } else {
        this.flare = (1 - Math.exp(-age / 0.12)) * Math.exp(-age / 0.6);
        flareP = 1 - Math.pow(1 - age / FLARE_LEN, 2.2);
      }
    }

    // Gold amount eases toward 1 while frozen, 0 otherwise (~0.2 s linear ramp, smoothstepped).
    this.gold = Math.min(1, Math.max(0, this.gold + (frozen ? dt : -dt) / GOLD_FADE));

    this.spin += dt * (0.035 + 0.1 * charge + 0.7 * this.flare);

    const m = this.membrane.uniforms;
    m.uPupilR.value = open * 0.5;
    m.uCenterY.value = cy;
    m.uOpen.value = openK;
    m.uTime.value = time;
    m.uFade.value = fade;
    m.uCharge.value = charge;
    m.uFlare.value = this.flare;
    m.uGold.value = smoothstep(0, 1, this.gold);

    const f = this.field.uniforms;
    f.uTime.value = time;
    f.uCenterY.value = cy;
    f.uOpen.value = openK;
    f.uCharge.value = charge;
    f.uFlareK.value = this.flare;
    f.uFlareP.value = flareP;
    f.uSpin.value = this.spin;
    f.uFade.value = fade;

    for (let i = 0; i < this.rings.length; i++) {
      const u = this.rings[i].uniforms;
      const s = LENS_STACK[i];
      u.uCenterY.value = cy;
      u.uSpin.value = this.spin * s.spin;
      u.uGlow.value = s.glow * (0.45 + 0.65 * charge + 1.2 * this.flare) * (0.85 + 0.3 * openK * charge);
      u.uFade.value = fade;
    }
  }
}
