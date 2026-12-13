import * as THREE from 'three';
import { lightIsSolid, lightSurface, traceHeight, TRACE_RATE } from '../../core/persistence';
import type { LevelItem } from '../../core/types';
import type { FrameContext } from '../types';
import type { ItemVisualModule } from './types';

const segments = 144;

function filament() {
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

function shape(mesh: ReturnType<typeof filament>, start: number, length: number, height: (u: number) => number) {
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

interface ShapeKey { carry: number; path: readonly number[]; pathLength: number; x: number; w: number }
const lastShape = new WeakMap<THREE.Object3D, ShapeKey>();

// Inputs of bridgeHeight, set before each shape() call so no closure is allocated per frame.
let heightItem: LevelItem;
let heightPath: readonly number[] = [];
let heightCarry = 1;
function bridgeHeight(u: number) {
  const span = heightItem.recording!;
  return THREE.MathUtils.lerp(0.5 + traceHeight(heightPath, span.start + (span.end - span.start) * u),
    lightSurface(heightItem, heightPath, u), heightCarry);
}

export const lightBridge: ItemVisualModule<'light_bridge'> = {
  build(_item, ctx) {
    const mesh = filament();
    mesh.material.uniforms.tint.value.setHex(ctx.era === 1 ? 0x7aff97 : ctx.era === 6 || ctx.era === 7 ? 0xffcf78 : 0x69fff2);
    mesh.position.z = -0.02;
    return { mesh, field: mesh.material };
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
    const carry = f.reducedMotion || span.end + 6 < item.x / (f.baseSpeed * f.secPerBeat) ? 1 : THREE.MathUtils.smoothstep(beat, span.end, span.end + (span.end - span.start >= 8 ? 1.65 : 0.47));
    u.t.value = f.reducedMotion ? 0 : f.musicTime;
    u.solid.value = lightIsSolid(item, f.hero) ? 1 : 0;
    u.ignite.value = f.reducedMotion ? 0 : Math.max(0, 1 - Math.abs(beat - span.end - (span.end - span.start >= 8 ? 1.65 : 0.47)) * 3);
    // The strip only changes while it is still flying in (carry < 1) or while the recorded path grows/changes.
    const last = lastShape.get(mesh);
    if (last && last.carry === carry && last.path === path && last.pathLength === path.length &&
      last.x === item.x && last.w === item.w) return;
    lastShape.set(mesh, { carry, path, pathLength: path.length, x: item.x, w: item.w });
    const stride = f.baseSpeed * f.secPerBeat;
    const x0 = span.start * stride + 0.5;
    const length = (span.end - span.start) * stride;
    const mix = THREE.MathUtils.lerp;
    heightItem = item;
    heightPath = path;
    heightCarry = carry;
    shape(mesh as ReturnType<typeof filament>, mix(x0, item.x, carry), mix(length, item.w, carry), bridgeHeight);
  }
};

export class PhosphorTrail {
  readonly mesh = filament();

  constructor() {
    this.mesh.visible = false;
    this.mesh.material.uniforms.trail.value = true;
    this.mesh.material.uniforms.tint.value.setHex(0x54f999);
    this.mesh.position.z = -0.1;
  }

  update(f: Pick<FrameContext, 'hero' | 'chapter' | 'musicTime'>) {
    const { hero, chapter } = f;
    this.mesh.visible = (chapter.meta.id === 1 || (chapter.meta.id === 7 && hero.releasedPages < 3)) && hero.alive && !hero.finished;
    if (!this.mesh.visible) return;
    const beat = f.musicTime * chapter.meta.bpm / 60;
    this.mesh.material.uniforms.tint.value.setHex(chapter.meta.id === 7 ? 0xffcd6c : 0x54f999);
    // Keep the CRT trail close to the moving photon so each jump leaves a fine,
    // readable phosphor line instead of a broad platform-like band.
    const path = hero.lightTrace;
    const duration = Math.min(beat, chapter.meta.id === 7 ? 8 : 1.1);
    const length = duration * chapter.meta.baseSpeed * 60 / chapter.meta.bpm * hero.speedMultiplier;
    const lastSampleBeat = (path.length - 1) / TRACE_RATE;
    const lastHeight = path.at(-1) ?? hero.y;
    shape(this.mesh, hero.x + 0.5 - length, length, u => {
      const sampleBeat = beat - duration * (1 - u);
      if (chapter.meta.id === 1 && sampleBeat >= lastSampleBeat) {
        // Join the latest recorded height to the live photon between samples.
        const span = beat - lastSampleBeat;
        const t = span > 1e-8 ? (sampleBeat - lastSampleBeat) / span : 1;
        return 0.5 + THREE.MathUtils.lerp(lastHeight, hero.y, t);
      }
      return 0.5 + traceHeight(path, sampleBeat);
    });
  }
}
