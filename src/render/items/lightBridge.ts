import * as THREE from 'three';
import { lightIsSolid, lightSurface, traceHeight, TRACE_RATE } from '../../core/persistence';
import type { LevelItem } from '../../core/types';
import { smoothstep } from '../mathUtil';
import { LIGHT_BRIDGE_TINT } from './eraParams';
import type { ItemVisualModule } from './types';

const segments = 144;

/** A light filament strip (also The Palimpsest's recording trail, `trail` = true). Geometry in world units. */
export function filament() {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, segments, 1), new THREE.ShaderMaterial({
    uniforms: {
      tint: { value: new THREE.Color() }, t: { value: 0 }, lengthX: { value: 1 },
      trail: { value: false }, solid: { value: 1 }, ignite: { value: 0 }
    },
    vertexShader: `
      varying vec2 v;
      void main() {
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      varying vec2 v;
      uniform vec3 tint;
      uniform bool trail;
      uniform float t, lengthX, solid, ignite;
      void main() {
        float x=v.x*lengthX;
        float y=v.y-0.70;
        float width=max(trail?0.009:0.026,fwidth(y)*0.63);
        float beam=1.0-smoothstep(width,width*1.7,abs(y));
        float hot=exp(-abs(y)*(trail?25.0:12.0));
        float dash=smoothstep(-0.15,0.12,cos(6.7*x));
        float echo=exp(-abs(y+0.18+0.042*sin(3.0*x-5.0*t))*42.0);
        float rails=echo*(0.6+0.3*dash)+exp(-abs(y+0.32)*30.0)*dash*0.36;
        float ripple=0.5+0.5*cos(3.0*x-6.0*t);
        float energy=hot*(0.66+ripple*0.34)+beam*0.6;
        if(trail) energy*=smoothstep(0.0,1.0,v.x);
        else energy=(energy+rails+0.24*exp(-abs(y+0.24)*5.0))*mix(0.5*dash,1.0,solid);
        vec3 col=mix(tint,vec3(1.0),0.52*beam+0.28*ignite);
        gl_FragColor=vec4(col*(0.68+0.4*energy+ignite),min(1.0,energy));
      }`,
    side: THREE.DoubleSide, transparent: true, depthWrite: false
  }));
  mesh.frustumCulled = false;
  return mesh;
}

/** Reshapes the strip over [start, start + length] along `height(u)`, u in 0..1 (no allocation). */
export function shape(mesh: ReturnType<typeof filament>, start: number, length: number, height: (u: number) => number) {
  const pos = mesh.geometry.attributes.position;
  mesh.material.uniforms.lengthX.value = length;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = start + length * u;
    const y = height(u);
    pos.setXYZ(i, x, y + 0.6, 0);
    pos.setXYZ(i + segments + 1, x, y - 1.4, 0);
  }
  pos.needsUpdate = true;
}

/** The inputs the strip was last shaped with (`path` null = never shaped); updated in place, never reallocated. */
interface ShapeKey { carry: number; path: readonly number[] | null; pathLength: number; x: number; w: number }

interface LightBridgeParts {
  filament: ReturnType<typeof filament>;
  lastShape: ShapeKey;
}

// Inputs of bridgeHeight, set before each shape() call so no closure is allocated per frame.
let heightItem: LevelItem;
let heightPath: readonly number[] = [];
let heightCarry = 1;
function bridgeHeight(u: number) {
  const span = heightItem.recording!;
  return THREE.MathUtils.lerp(0.5 + traceHeight(heightPath, span.start + (span.end - span.start) * u),
    lightSurface(heightItem, heightPath, u), heightCarry);
}

export const lightBridge: ItemVisualModule<'light_bridge', LightBridgeParts> = {
  build(_item, ctx) {
    const mesh = filament();
    mesh.material.uniforms.tint.value.setHex(LIGHT_BRIDGE_TINT[ctx.era]);
    mesh.position.z = -0.02;
    const lastShape: ShapeKey = { carry: 0, path: null, pathLength: 0, x: 0, w: 0 };
    return { mesh, field: mesh.material, parts: { filament: mesh, lastShape } };
  },
  update(v, f) {
    const { item, field, mesh } = v;
    const span = item.recording!;
    const path = f.hero.lightTrace;
    const beat = f.musicTime / f.secPerBeat;
    mesh.visible = path.length > span.end * TRACE_RATE - 1e-6 &&
      item.x + item.w > f.hero.x - 30 && item.x < f.hero.x + 60;
    if (!mesh.visible) return;
    const u = field!.uniforms;
    const carry = f.reducedMotion || span.end + 6 < item.x / (f.baseSpeed * f.secPerBeat) ? 1 : smoothstep(span.end, span.end + (span.end - span.start >= 8 ? 1.65 : 0.47), beat);
    u.t.value = f.reducedMotion ? 0 : f.musicTime;
    u.solid.value = lightIsSolid(item, f.hero) ? 1 : 0;
    u.ignite.value = f.reducedMotion ? 0 : Math.max(0, 1 - Math.abs(beat - span.end - (span.end - span.start >= 8 ? 1.65 : 0.47)) * 3);
    // The strip only changes while it is still flying in (carry < 1) or while the recorded path grows/changes.
    const last = v.parts.lastShape;
    if (last.path !== null && last.carry === carry && last.path === path && last.pathLength === path.length &&
      last.x === item.x && last.w === item.w) return;
    last.carry = carry;
    last.path = path;
    last.pathLength = path.length;
    last.x = item.x;
    last.w = item.w;
    const stride = f.baseSpeed * f.secPerBeat;
    const x0 = span.start * stride + 0.5;
    const length = (span.end - span.start) * stride;
    const mix = THREE.MathUtils.lerp;
    heightItem = item;
    heightPath = path;
    heightCarry = carry;
    shape(v.parts.filament, mix(x0, item.x, carry), mix(length, item.w, carry), bridgeHeight);
  }
};
