import * as THREE from 'three';
import { markShared } from '../dispose';
import { HASH_GLSL } from '../shaders/noise.glsl';
import { RETINA_GLSL } from '../shaders/retina.glsl';
import type { ItemFrameContext } from './types';

/**
 * Ch IV "The Retina" platforms: smoked obsidian-plum glass with a fine champagne-gold hairline under the
 * landing lip, a faint photoreceptor hex etch that fades with depth below the lip, and a soft rose rim at the
 * base. Twin-space slabs (under the glass) wear the twin's rose-gold / violet variant.
 *
 * One shared ShaderMaterial per side of the glass (built once, markShared): everything per item lives in the
 * geometry's `aEdge` attribute (distance in world units to the playable lip and to the base), so slabs of any
 * size share one program and the etch tiles in world units.
 */

interface SlabPalette {
  bodyLo: number;
  bodyHi: number;
  line: number;
  etch: number;
  rim: number;
}

const HERO_SIDE: SlabPalette = {
  bodyLo: 0x1c0c22,
  bodyHi: 0x6e3068,
  line: 0xffcc85,
  etch: 0xffd9a8,
  rim: 0xf26b80
};

const TWIN_SIDE: SlabPalette = {
  bodyLo: 0x22081e,
  bodyHi: 0x7a1c5c,
  line: 0xffa0bd,
  etch: 0xff9cc4,
  rim: 0x8a5cf2
};

const VERT = /* glsl */ `
  attribute vec3 aEdge;
  varying vec3 vLocal;
  varying vec3 vN;
  varying vec3 vEdge;
  varying vec2 vWorld;
  void main() {
    vLocal = position;
    vN = normal;
    vEdge = aEdge;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xy;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAG = /* glsl */ `
  ${RETINA_GLSL}
  uniform vec3 uBodyLo;
  uniform vec3 uBodyHi;
  uniform vec3 uLine;
  uniform vec3 uEtch;
  uniform vec3 uRim;
  uniform float uTime;
  uniform float uPulse;
  uniform vec2 uLight;
  varying vec3 vLocal;
  varying vec3 vN;
  varying vec3 vEdge;
  varying vec2 vWorld;

  ${HASH_GLSL}

  // Anti-aliased thin line at distance d = 0 (half width w, world units).
  float hairline(float d, float w) {
    float aa = max(fwidth(d), 1e-4);
    return 1.0 - smoothstep(w, w + aa * 1.2, abs(d));
  }

  void main() {
    float dTop = vEdge.x;
    float dBot = vEdge.y;
    float cap = step(0.5, vEdge.z);
    vec3 n = abs(vN);
    vec2 p = n.y > 0.5 ? vLocal.xz : (n.x > 0.5 ? vLocal.zy : vLocal.xy);

    // Smoked glass: deep obsidian at the base, a soft plum lift toward the playable lip.
    float lift = exp(-dTop * 0.85);
    vec3 col = mix(uBodyLo, uBodyHi, lift);
    // A slow diagonal sheen across the smoked glass (fixed in the world, so it glides as the camera moves).
    float sheen = pow(0.5 + 0.5 * cos(vWorld.x * 0.42 + vWorld.y * 0.9), 10.0);
    col += uEtch * sheen * (0.012 + 0.03 * lift);
    col *= n.x > 0.5 ? 0.72 : 1.0;

    // Photoreceptor mosaic etched into the glass (fades out before it can shimmer at a distance).
    vec4 hx = retinaHex(p * 2.6);
    float cellEdge = 0.5 - retinaHexDist(hx.xy);
    float aa = max(fwidth(cellEdge), 1e-4);
    float etchLine = 1.0 - smoothstep(0.02, 0.02 + aa * 1.2, cellEdge);
    float mipFade = 1.0 - smoothstep(0.08, 0.22, aa);
    float h = hash12(hx.zw);
    float breathe = 0.55 + 0.45 * sin(uTime * 0.8 + h * 37.0);
    float glint = step(0.88, h) * exp(-dot(hx.xy, hx.xy) * 38.0) * breathe;
    float etchK = mix(0.012 + 0.05 * lift, 0.06, cap);
    col += uEtch * (etchLine * etchK + glint * (0.02 + 0.06 * lift)) * mipFade;

    // Landing surface: a polished, slightly brighter tint so the top reads against sky and floor.
    col = mix(col, mix(uBodyHi, uLine, 0.16) * 1.15 + uEtch * etchLine * 0.12 * mipFade, cap);

    // Hero / twin nearby: the lip warms a touch.
    float contact = exp(-1.3 * length(uLight - vWorld));
    float side = 1.0 - cap;
    // Champagne hairline just under the lip, a fainter second line below it, a soft under-glow.
    float lip = hairline(dTop - 0.035, 0.022) * 0.9 + hairline(dTop - 0.16, 0.008) * 0.28;
    float glow = exp(-dTop * 8.0) * 0.16;
    col += uLine * side * (lip * (1.0 + 0.12 * uPulse + 0.6 * contact) + glow * (1.0 + 1.5 * contact));
    col += uLine * cap * contact * 0.18;

    // Gentle rose rim along the base.
    col += uRim * side * (exp(-dBot * 6.0) * 0.12 + hairline(dBot - 0.03, 0.012) * 0.3);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

interface RetinaSlabShared {
  hero: THREE.ShaderMaterial;
  twin: THREE.ShaderMaterial;
  heroWire: THREE.LineBasicMaterial;
  twinWire: THREE.LineBasicMaterial;
}

let shared: RetinaSlabShared | null = null;

/** Per shared slab material: which side of the glass it lights, and the frame it was last updated in. */
interface SlabState {
  twin: boolean;
  frameStamp: number;
}

const slabStates = new Map<THREE.Material, SlabState>();

function slabMaterial(pal: SlabPalette, twin: boolean): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uBodyLo: { value: new THREE.Color(pal.bodyLo) },
      uBodyHi: { value: new THREE.Color(pal.bodyHi) },
      uLine: { value: new THREE.Color(pal.line) },
      uEtch: { value: new THREE.Color(pal.etch) },
      uRim: { value: new THREE.Color(pal.rim) },
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uLight: { value: new THREE.Vector2(-1000, 0) }
    },
    vertexShader: VERT,
    fragmentShader: FRAG
  });
  slabStates.set(mat, { twin, frameStamp: -1 });
  return markShared(mat);
}

function getShared(): RetinaSlabShared {
  if (!shared) {
    shared = {
      hero: slabMaterial(HERO_SIDE, false),
      twin: slabMaterial(TWIN_SIDE, true),
      // Softer outlines than the bare amber wire: the shader already draws the lip.
      heroWire: markShared(new THREE.LineBasicMaterial({ color: 0xe9b77a, transparent: true, opacity: 0.55 })),
      twinWire: markShared(new THREE.LineBasicMaterial({ color: 0xff8fb8, transparent: true, opacity: 0.62 }))
    };
  }
  return shared;
}

/** Shared slab + outline materials of one side of the glass. */
export function retinaSlabMaterials(twin: boolean): { body: THREE.ShaderMaterial; wire: THREE.LineBasicMaterial } {
  const s = getShared();
  return twin ? { body: s.twin, wire: s.twinWire } : { body: s.hero, wire: s.heroWire };
}

/**
 * Adds the `aEdge` attribute (distance to the playable lip, distance to the base, 1 on the lip face) to a
 * centred box. `lipDown`: the lip is the local -Y face (hanging lens halves).
 */
export function addRetinaSlabEdges(geom: THREE.BufferGeometry, h: number, lipDown: boolean): void {
  const pos = geom.getAttribute('position');
  const nrm = geom.getAttribute('normal');
  const edge = new Float32Array(pos.count * 3);
  const half = h * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ny = nrm.getY(i);
    const dTop = lipDown ? y + half : half - y;
    edge[i * 3] = Math.max(0, dTop);
    edge[i * 3 + 1] = Math.max(0, h - dTop);
    edge[i * 3 + 2] = (lipDown ? -ny : ny) > 0.5 ? 1 : 0;
  }
  geom.setAttribute('aEdge', new THREE.BufferAttribute(edge, 3));
}

/** Once per frame (any slab may call it; repeats within a frame are skipped): time, beat and hero light. */
export function updateRetinaSlab(mat: THREE.ShaderMaterial, f: ItemFrameContext): void {
  const state = slabStates.get(mat);
  if (!state || state.frameStamp === f.time) return;
  const twin = state.twin;
  state.frameStamp = f.time;
  const u = mat.uniforms;
  u.uTime.value = f.reducedMotion ? 0 : f.musicTime;
  u.uPulse.value = f.reducedMotion ? 0 : Math.exp(-5 * f.beatPhase);
  const hero = f.hero;
  (u.uLight.value as THREE.Vector2).set(hero.x + 0.5, (twin ? hero.mirrorY : hero.y) + 0.5);
}

export function isRetinaSlab(mat: THREE.Material | undefined): mat is THREE.ShaderMaterial {
  return mat !== undefined && slabStates.has(mat);
}
