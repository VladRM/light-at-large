import * as THREE from 'three';
import type { SpectrumData } from '../audio/SynthEngine';
import { disposeObject3D } from './dispose';
import { bakeMerged, placed } from './mergeStatic';
import { RETINA_GLSL } from './shaders/retina.glsl';

/**
 * Ch IV "The Retina" (2024 skin) world layers, drawn over the obsidian glass slab of EnvironmentFactory:
 * - the glass itself: a hexagonal photoreceptor mosaic etched into the top face (fading with distance, a beat ripple
 *   and a warm pool of light around the hero, sparse glints, the fovea's glossy reflection, Fresnel dusk at grazing
 *   angles) and hairline edges on the slab's front face so it reads as a thick sheet of glass;
 * - three depth rows of photonic light pipes (waveguides) standing behind the glass, with photons climbing them on
 *   the beat, a lens bead on top and a dim reflection under the glass;
 * - vitreous motes: drifting specks of light, and a few large octagonal bokeh discs close to the lens.
 *
 * Three meshes (three draw calls), each one merged static geometry whose placement, wrapping and animation run in
 * the vertex shader (world-fixed, so depth rows give true parallax). Per frame only a few uniforms change. All
 * additive and depth-tested, without depth writes: gameplay objects stay on top, nothing is drawn near the iris.
 */

/** Wrap span of the motes along x (world units). */
const MOTE_SPAN = 72;

const COMMON = /* glsl */ `
${RETINA_GLSL}
float retHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
`;

const GLASS_VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const GLASS_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vWorld;
uniform float uTime;
uniform float uBeat;
uniform float uBass;
uniform float uHeroX;
uniform float uMirror;
${COMMON}
void main() {
  vec3 v = vWorld - cameraPosition;
  float dist = length(v);
  vec3 col = vec3(0.0);
  if (vWorld.y > -0.05) {
    // Top face: the photoreceptor mosaic etched into the glass.
    vec2 p = vWorld.xz;
    vec4 hx = retinaHex(p * 1.1);
    float hd = retinaHexDist(hx.xy);
    float fw = fwidth(hd);
    float edge = 1.0 - smoothstep(0.0, fw * 1.4 + 0.015, 0.5 - hd);
    // Where cells shrink to a few pixels (grazing angles), the etching dissolves instead of aliasing.
    float detail = 1.0 - smoothstep(0.08, 0.3, fw);
    float seed = retHash(hx.zw);
    float r = length(vec2(p.x - uHeroX, p.y));
    float ph = fract(uBeat);
    float ripple = exp(-abs(r - ph * 10.0) * 1.6) * (1.0 - ph) * (1.0 - ph);
    float pool = exp(-r * 0.32);
    float far = exp(-max(dist - 14.0, 0.0) * 0.045);
    // While the Echo Twin is under the glass, keep the window in front of it clearer.
    float window = 1.0 - 0.6 * uMirror * smoothstep(0.5, 5.0, vWorld.z);
    vec3 lineCol = mix(RET_ROSE, RET_CHAMPAGNE, 0.5 + 0.5 * sin(p.x * 0.11 + seed * 2.0));
    col += lineCol * edge * detail * (0.06 + 0.16 * pool + 0.22 * ripple + 0.06 * uBass) * far * window;
    // Optical lanes: hairlines along the run (z = +-2.5, +-5, -7.5) that keep the glass legible at grazing angles.
    float lz = vWorld.z / 2.5;
    float lane = abs(fract(lz + 0.5) - 0.5) * 2.5;
    float lfw = fwidth(vWorld.z);
    float laneLine = exp(-lane * lane / (lfw * lfw * 1.2 + 0.0004)) * step(0.5, abs(lz)) * step(lz, 2.5);
    col += mix(RET_CHAMPAGNE, RET_ROSE, step(0.0, -vWorld.z)) * laneLine * (0.09 + 0.08 * pool) * far * window;
    float glint = step(0.9, seed) * pow(0.5 + 0.5 * sin(uTime * 1.6 + seed * 61.0), 8.0);
    col += RET_CHAMPAGNE * glint * smoothstep(0.42, 0.15, hd) * 0.2 * detail * far * window;

    // Glossy reflection of the fovea (stretched towards the viewer, like a highlight on polished glass).
    vec3 refl = normalize(vec3(v.x, -v.y, v.z));
    vec2 rq = vec2(atan(refl.x, -refl.z) - RETINA_FOVEA.x, refl.y - RETINA_FOVEA.y);
    col += vec3(0.95, 0.55, 0.32) * exp(-abs(rq.x) * 9.0 - abs(rq.y) * 3.5) * 0.16;
    // Fresnel: at grazing angles the glass mirrors the magenta dusk.
    float graze = 1.0 - clamp(-v.y / dist * 4.0, 0.0, 1.0);
    col += vec3(0.16, 0.045, 0.08) * graze * graze;
  } else {
    // Front face of the slab: champagne hairline on the top edge, rose on the bottom, faint refracted caustics.
    float d = clamp(-vWorld.y / 1.2, 0.0, 1.0);
    float caustic = 0.5 + 0.5 * sin(vWorld.x * 1.7 + sin(vWorld.x * 0.43 + uTime * 0.6) * 2.4 - uTime * 0.8);
    col += RET_CHAMPAGNE * exp(-d * 26.0) * 0.26;
    col += RET_ROSE * exp(-(1.0 - d) * 20.0) * 0.2;
    col += vec3(0.20, 0.07, 0.12) * pow(caustic, 6.0) * 0.12;
    col *= exp(-max(dist - 12.0, 0.0) * 0.035) * (1.0 - 0.5 * uMirror);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

const PIPE_VERTEX = /* glsl */ `
attribute vec4 aPipe; // base x, wrap span, height, seed
attribute vec4 aLook; // gain, tint (0 champagne .. 1 rose, >1 violet), half width, mirrored (0 / 1)
uniform float uScroll;
uniform float uTime;
uniform vec3 uBands;
varying vec2 vQ;
varying float vH;
varying float vSeed;
varying float vGain;
varying float vMirror;
varying vec3 vTint;
${COMMON}
void main() {
  float span = aPipe.y;
  float x = uScroll + mod(aPipe.x - uScroll, span) - span * 0.5;
  float seed = aPipe.w;
  float band = seed < 0.34 ? uBands.x : seed < 0.67 ? uBands.y : uBands.z;
  float h = aPipe.z * (0.82 + 0.55 * band) + 0.1 * sin(uTime * 1.3 + seed * 30.0);
  float ly = mix(-0.15, h + 0.6, position.y);
  float lx = position.x * aLook.z;
  vQ = vec2(lx, ly);
  vH = h;
  vSeed = seed;
  vGain = aLook.x;
  vMirror = aLook.w;
  vTint = aLook.y > 1.0 ? mix(RET_ROSE, RET_VIOLET, aLook.y - 1.0) : mix(RET_CHAMPAGNE, RET_ROSE, aLook.y);
  vec4 w = modelMatrix * vec4(x + lx, aLook.w > 0.5 ? -ly : ly, position.z, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const PIPE_FRAGMENT = /* glsl */ `
precision highp float;
uniform float uBeat;
uniform float uBass;
varying vec2 vQ;
varying float vH;
varying float vSeed;
varying float vGain;
varying float vMirror;
varying vec3 vTint;
void main() {
  float x = vQ.x;
  float y = vQ.y;
  float core = exp(-x * x / 0.0012);
  float halo = exp(-abs(x) * 6.0) * 0.2;
  float body = smoothstep(vH + 0.03, vH - 0.08, y) * smoothstep(-0.12, 0.0, y) * (0.3 + 0.7 * exp(-y * 0.8));
  // A photon climbs every pipe on the beat (staggered), flaring the bead as it arrives.
  float ph = fract(uBeat * 0.5 + vSeed);
  float photon = exp(-pow((y - ph * vH) * 3.2, 2.0));
  vec2 b = vec2(x, y - vH);
  float bead = exp(-dot(b, b) / 0.01) * 0.9 + exp(-dot(b, b) / 0.14) * 0.22;
  float pool = exp(-abs(y) * 12.0) * exp(-abs(x) * 3.0) * 0.35;
  float i = (core * 0.75 + halo) * body * (0.5 + 1.1 * photon) + bead * (0.75 + 0.5 * uBass + 0.6 * photon * step(0.8, ph)) + pool;
  // Under the glass: a dim reflection, fading with depth.
  i *= mix(1.0, 0.5 * exp(-y * 0.4), vMirror);
  gl_FragColor = vec4(vTint * i * vGain, 1.0);
}
`;

const MOTE_VERTEX = /* glsl */ `
attribute vec4 aMote; // x in [0, span), y, z, seed
uniform float uScroll;
uniform float uTime;
varying vec2 vC;
varying float vA;
varying float vBokeh;
varying vec3 vTint;
${COMMON}
const float SPAN = ${MOTE_SPAN.toFixed(1)};
void main() {
  float seed = aMote.w;
  float x = uScroll + mod(aMote.x + uTime * (0.15 + seed * 0.3) - uScroll, SPAN) - SPAN * 0.5;
  float y = aMote.y + sin(uTime * (0.25 + seed * 0.2) + seed * 31.0) * 0.45;
  vec4 mv = viewMatrix * modelMatrix * vec4(x, y, aMote.z, 1.0);
  float near = smoothstep(3.0, 9.0, aMote.z);
  float size = mix(0.03 + 0.045 * fract(seed * 13.7), 0.4 + 0.35 * fract(seed * 7.3), near);
  mv.xy += position.xy * size;
  vC = position.xy;
  vBokeh = near;
  float tw = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * (0.7 + seed) + seed * 50.0), 2.0);
  vA = mix(0.75 * tw, 0.05, near);
  float k = fract(seed * 3.1);
  vTint = k < 0.45 ? RET_CHAMPAGNE : k < 0.8 ? RET_ROSE : RET_WARM;
  gl_Position = projectionMatrix * mv;
}
`;

const MOTE_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vC;
varying float vA;
varying float vBokeh;
varying vec3 vTint;
void main() {
  // Octagonal bokeh: the 8-blade diaphragm of the iris aperture, out of focus.
  vec2 p = abs(vC);
  float oct = max(max(p.x, p.y), (p.x + p.y) * 0.7071);
  float disc = smoothstep(1.0, 0.7, oct) * (0.55 + 0.45 * smoothstep(0.4, 0.9, oct));
  float speck = exp(-dot(vC, vC) * 6.0);
  float i = mix(speck, disc, vBokeh) * vA;
  gl_FragColor = vec4(vTint * i, 1.0);
}
`;

interface PipeRow {
  z: number;
  span: number;
  count: number;
  minH: number;
  maxH: number;
  gain: number;
  halfWidth: number;
  /** Tint range: champagne (0) .. rose (1) .. violet (2). */
  tint: [number, number];
}

/** Rows of light pipes, near to far (world z). Spans exceed the visible width at that depth, so wrapping is unseen. */
const PIPE_ROWS: readonly PipeRow[] = [
  { z: -11, span: 64, count: 13, minH: 1.1, maxH: 3.2, gain: 0.95, halfWidth: 0.7, tint: [0, 1] },
  { z: -19, span: 84, count: 17, minH: 1.6, maxH: 4.6, gain: 0.6, halfWidth: 0.8, tint: [0.4, 1.4] },
  { z: -31, span: 108, count: 21, minH: 2.4, maxH: 6.8, gain: 0.38, halfWidth: 1.0, tint: [0.9, 2] }
];
const MOTE_COUNT = 150;
/** Pipes sort as one object behind the glass slab (drawn first, the glass then dims their reflections). */
const PIPE_SORT_Z = -15;
/** The etched glass sorts just in front of the slab, so it is drawn over it. */
const GLASS_SORT_Z = 0.5;

/** Deterministic 0..1 sequence (identical scenery every run). */
function rand(i: number): number {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

const RETINA_STILL_TIME = 7.3;
const RETINA_STILL_BEAT = 0.35;
const RETINA_STILL_BAND = 0.4;

export class RetinaEnvironment {
  public readonly group = new THREE.Group();
  /** Reduced motion: freeze every ambient animation (see `update`). */
  public reducedMotion = false;
  private readonly stillSpectrum = { bass: 0, mid: 0, treble: 0 } as SpectrumData;
  private readonly uniforms = {
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uBass: { value: 0 },
    uHeroX: { value: 0 },
    uScroll: { value: 0 },
    uMirror: { value: 0 },
    uBands: { value: new THREE.Vector3() }
  };
  private readonly glass: THREE.Mesh;

  constructor() {
    const material = (vertexShader: string, fragmentShader: string): THREE.ShaderMaterial =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

    // 1. Etched glass: top face (z -8..8, as the slab) + front face (y -1.2..0 at z = 8).
    const top = new THREE.PlaneGeometry(130, 16);
    const front = new THREE.PlaneGeometry(130, 1.2);
    const glassGeom = bakeMerged([
      placed(top, 0, 0.009, -GLASS_SORT_Z, -Math.PI / 2),
      placed(front, 0, -0.6, 8.012 - GLASS_SORT_Z)
    ]);
    top.dispose();
    front.dispose();
    this.glass = new THREE.Mesh(glassGeom, material(GLASS_VERTEX, GLASS_FRAGMENT));
    this.glass.position.z = GLASS_SORT_Z;

    // 2. Light pipes: one quad per pipe and one per reflection, placed and animated in the vertex shader.
    const pipeCount = PIPE_ROWS.reduce((n, r) => n + r.count, 0) * 2;
    const pos = new Float32Array(pipeCount * 4 * 3);
    const pipe = new Float32Array(pipeCount * 4 * 4);
    const look = new Float32Array(pipeCount * 4 * 4);
    const index: number[] = [];
    let q = 0;
    let n = 0;
    for (const row of PIPE_ROWS) {
      for (let i = 0; i < row.count; i++) {
        n++;
        const x = ((i + 0.15 + 0.7 * rand(n)) / row.count) * row.span;
        const h = row.minH + (row.maxH - row.minH) * rand(n + 101);
        const seed = rand(n + 211);
        const tint = row.tint[0] + (row.tint[1] - row.tint[0]) * rand(n + 307);
        for (let m = 0; m < 2; m++) {
          const corners = [[-1, 0], [1, 0], [1, 1], [-1, 1]];
          for (let c = 0; c < 4; c++) {
            const v = q * 4 + c;
            pos.set([corners[c][0], corners[c][1], row.z - PIPE_SORT_Z], v * 3);
            pipe.set([x, row.span, h, seed], v * 4);
            look.set([row.gain, tint, row.halfWidth, m], v * 4);
          }
          const b = q * 4;
          index.push(b, b + 1, b + 2, b, b + 2, b + 3);
          q++;
        }
      }
    }
    const pipeGeom = new THREE.BufferGeometry();
    pipeGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pipeGeom.setAttribute('aPipe', new THREE.BufferAttribute(pipe, 4));
    pipeGeom.setAttribute('aLook', new THREE.BufferAttribute(look, 4));
    pipeGeom.setIndex(index);
    const pipes = new THREE.Mesh(pipeGeom, material(PIPE_VERTEX, PIPE_FRAGMENT));
    pipes.position.z = PIPE_SORT_Z;
    // Placement happens in the shader: the geometry's own bounds mean nothing to the frustum.
    pipes.frustumCulled = false;

    // 3. Vitreous motes: specks far and mid, a few bokeh discs near the lens.
    const mPos = new Float32Array(MOTE_COUNT * 4 * 3);
    const mote = new Float32Array(MOTE_COUNT * 4 * 4);
    const mIndex: number[] = [];
    for (let i = 0; i < MOTE_COUNT; i++) {
      const k = rand(i + 503);
      const near = k >= 0.92;
      const z = k < 0.62 ? -26 + 20 * rand(i + 601) : !near ? -6 + 8 * rand(i + 601) : 4 + 7 * rand(i + 601);
      // Bokeh discs stay in the upper frame, clear of the glass and the twin's side.
      const y = near ? 3 + 6 * rand(i + 701) : -4.5 + 14 * rand(i + 701);
      const x = MOTE_SPAN * rand(i + 809);
      const seed = rand(i + 907);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let c = 0; c < 4; c++) {
        const v = i * 4 + c;
        mPos.set([corners[c][0], corners[c][1], 0], v * 3);
        mote.set([x, y, z, seed], v * 4);
      }
      const b = i * 4;
      mIndex.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const moteGeom = new THREE.BufferGeometry();
    moteGeom.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    moteGeom.setAttribute('aMote', new THREE.BufferAttribute(mote, 4));
    moteGeom.setIndex(mIndex);
    const motes = new THREE.Mesh(moteGeom, material(MOTE_VERTEX, MOTE_FRAGMENT));
    motes.frustumCulled = false;

    this.group.add(pipes, motes, this.glass);
    this.group.visible = false;
  }

  /** Per frame while the 2024 skin shows. `mirror` is the Echo Twin framing blend (0..1). */
  public update(heroX: number, time: number, beat: number, spectrum: SpectrumData, mirror: number): void {
    if (this.reducedMotion) {
      // Still composition: fixed phase for glints / caustic / pipe wobble / motes, a frozen beat (static ripple ring and
      // photons part-way up each pipe), pipes at a mid height; only a subtle bass glow follows the music.
      time = RETINA_STILL_TIME;
      beat = RETINA_STILL_BEAT;
      const g = this.stillSpectrum;
      g.bass = RETINA_STILL_BAND + spectrum.bass * 0.08;
      g.mid = RETINA_STILL_BAND;
      g.treble = RETINA_STILL_BAND;
      spectrum = g;
    }
    const u = this.uniforms;
    u.uTime.value = time;
    u.uBeat.value = beat;
    u.uBass.value = spectrum.bass;
    u.uHeroX.value = heroX;
    // The camera looks a little ahead of the hero: centre the wrap windows there.
    u.uScroll.value = heroX + 8;
    u.uMirror.value = mirror;
    u.uBands.value.set(spectrum.bass, spectrum.mid, spectrum.treble);
    this.glass.position.x = heroX + 8;
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
