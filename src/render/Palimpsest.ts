import * as THREE from 'three';
import { PHRASES, RELEASE_WINDOW, SEALS, SHUTTERS, struck, WHITE_PAGE } from '../core/palimpsest';
import { traceHeight } from '../core/persistence';
import { filament, shape } from './items/lightBridge';
import type { FrameContext } from './types';
import { Photon } from './Photon';

const gold = 0xffd588;
const silver = 0xcacbff;
const smooth = THREE.MathUtils.smoothstep;
const vertex = `
varying vec2 v;
void main(){
  v=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;

function panel(width: number, height: number, fragment: string, tint = gold) {
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { tint: { value: new THREE.Color(tint) }, amount: { value: 1 }, time: { value: 0 } },
    vertexShader: vertex, fragmentShader: `
      varying vec2 v;
      uniform vec3 tint;
      uniform float amount,time;
      float line(float d,float w){return 1.0-smoothstep(w,w+max(fwidth(d),0.001),abs(d));}
      float glow(float d,float k){return exp(-abs(d)*k);}
      void main(){
        vec2 p=v-0.5;
        ${fragment}
      }`
  }));
}

// A ruled, translucent glass leaf. Perspective comes from the actual plane's tilt.
const leaf = `
  float edge=max(abs(p.x)*0.63,abs(p.y)*0.63)-0.305;
  float fold=abs(p.x*0.56+p.y*0.21+0.07);
  float etch=pow(0.5+0.5*cos(v.y*152.0),7.0)*step(abs(p.x),0.385)*step(abs(p.y),0.39);
  float shine=glow(fold,23.0)+0.13*sin(8.0*p.y+time);
  float rim=line(edge,0.0015)+0.6*line(edge+0.013,0.0007);
  float ink=0.16+0.13*etch+0.17*shine+rim*0.52;
  gl_FragColor=vec4(mix(vec3(0.155,0.13,0.38),tint,0.19+0.55*rim+0.2*shine),amount*ink);
`;

const door = `
  float x=abs(p.x), y=abs(p.y);
  float kite=abs(x*0.58+y*2.7-0.21);
  float rib=abs(x-0.15-0.055*sin(y*31.4));
  float goldLeaf=glow(kite,72.0)+0.41*glow(kite-0.055,83.0);
  float ribs=line(rib,0.006)+0.54*line(x-0.232,0.003);
  float etched=0.075+0.14*glow(rib,18.0)+0.06*cos(p.y*40.0-time*2.0);
  float glass=1.0-smoothstep(0.13,0.22,x);
  float power=0.86*glass+ribs+goldLeaf+0.18*glow(kite,11.0);
  vec3 ink=mix(vec3(0.045,0.019,0.14),tint,clamp(etched+0.73*ribs+goldLeaf,0.0,1.0));
  gl_FragColor=vec4(ink,amount*min(1.0,power)*smoothstep(0.0,0.065,v.y));
`;
const band = `
  float x=abs(p.x), y=v.y;
  float rim=glow(x-0.492,390.0);
  float bars=pow(0.5+0.5*cos(p.x*144.5),12.0)*exp(-9.0*y);
  float a=0.1+rim*0.72+bars*0.5+exp(-12.0*y)*0.75;
  gl_FragColor=vec4(tint,amount*a*(1.0-smoothstep(0.08,1.0,y)));
`;

function glyph(high: boolean) {
  return panel(1.74, 1.74, `
    float x=abs(p.x);
    float d=${high ? 'p.y+0.79*x-0.17' : 'p.y'};
    float mark=(line(d,0.032)+0.47*glow(d,12.0))*step(x,0.24);
    float orbit=line(length(p)-0.39,0.012);
    gl_FragColor=vec4(tint+0.39*mark,amount*(mark+0.94*orbit+0.33*glow(length(p)-0.39,13.0)));
  `);
}

// Ribbons are resampled from exactly the same heights as the collision path.
function strand(color: number) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 192, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { color: { value: new THREE.Color(color) }, alpha: { value: 1 } },
    vertexShader: vertex, fragmentShader: `
      varying vec2 v;
      uniform vec3 color;
      uniform float alpha;
      void main(){
        float d=abs(v.y-0.5);
        float beam=exp(-d*10.0);
        gl_FragColor=vec4(color+0.35*beam,alpha*(beam+0.65*exp(-d*38.0)));
      }`
  }));
  mesh.frustumCulled = false;
  return mesh;
}
function draw(mesh: ReturnType<typeof strand>, path: readonly number[], from: number, to: number,
  width: number, gain: number, alpha: number) {
  mesh.material.uniforms.alpha.value = alpha;
  // Finished phrases are immutable. Rebuild them only when a retry replaces the tape.
  if (mesh.userData.tape === path && mesh.userData.end === to) return;
  mesh.userData.tape = path;
  mesh.userData.end = to;
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i <= 192; i++) {
    const u = i / 192;
    const y = gain * traceHeight(path, from + (to - from) * u);
    pos.setXYZ(i, u * width, y + 0.36, 0);
    pos.setXYZ(i + 193, u * width, y - 0.36, 0);
  }
  pos.needsUpdate = true;
}

// Inputs of trailHeight, set before each shape() call so no closure is allocated per frame.
let trailPath: readonly number[] = [];
let trailBeat = 0;
let trailDuration = 0;
function trailHeight(u: number) {
  return 0.5 + traceHeight(trailPath, trailBeat - trailDuration * (1 - u));
}

/**
 * The recording line: the last (up to) 8 beats of the hero's light trace, drawn up to the live photon (it becomes
 * the light bridges). Chapter I's hero trail is the phosphor afterglow drawn by HeroVisual (PhosphorAfterglow) instead.
 */
export class PhosphorTrail {
  readonly mesh = filament();

  constructor() {
    this.mesh.visible = false;
    this.mesh.material.uniforms.trail.value = true;
    this.mesh.material.uniforms.tint.value.setHex(0xffcd6c);
    this.mesh.position.z = -0.1;
  }

  update(f: Pick<FrameContext, 'hero' | 'chapter' | 'musicTime'>) {
    const { hero, chapter } = f;
    this.mesh.visible = hero.releasedPages < 3 && hero.alive && !hero.finished;
    if (!this.mesh.visible) return;
    const beat = f.musicTime * chapter.meta.bpm / 60;
    const duration = Math.min(beat, 8);
    const length = duration * chapter.meta.baseSpeed * 60 / chapter.meta.bpm * hero.speedMultiplier;
    trailPath = hero.lightTrace;
    trailBeat = beat;
    trailDuration = duration;
    shape(this.mesh, hero.x + 0.5 - length, length, trailHeight);
  }
}

export class Palimpsest {
  readonly group = new THREE.Group();
  private trail = new PhosphorTrail();
  private echo = new Photon();
  private line = strand(gold);
  private staff = panel(1, 3.95, `
    float rulings=glow(sin(v.y*12.56637),13.0);
    float beat=glow(sin(v.x*25.13274),9.0);
    gl_FragColor=vec4(tint,amount*(0.06+0.26*rulings+0.1*beat));
  `, silver);
  private pages = Array.from({ length: 18 }, (_, i) => {
    const page = panel(5 + i % 4, 8 + i % 5, leaf, i % 3 ? silver : gold);
    const script = strand(i % 3 ? silver : gold);
    script.position.set(-1.9, -0.8, 0.06);
    page.add(script);
    return { page, script };
  });
  private notes = SHUTTERS.map(note => ({
    ...note, mark: glyph(note.high), target: glyph(note.high), lock: panel(2.5, 9.5, door, silver)
  }));
  private seals = SEALS.map(at => ({ at, lock: panel(3, 10, door), band: panel(1, 6, band) }));
  private voices = PHRASES.map((p, i) => ({ ...p, track: strand(i === 1 ? silver : gold), echo: new Photon() }));
  paper = 0;

  constructor(private stride: number) {
    this.group.add(this.trail.mesh, this.line, this.staff, this.echo);
    for (const { page } of this.pages) this.group.add(page);
    for (const n of this.notes) {
      this.group.add(n.mark, n.target, n.lock);
      n.mark.position.set((n.at - (n.high ? 0.7 : 0)) * stride + 0.5, 0.94, 0.1);
      n.lock.position.set(n.wall * stride + 0.5, 4.65, -0.06);
    }
    for (const s of this.seals) {
      this.group.add(s.lock, s.band);
      s.lock.position.set(s.at * stride + 0.5, 4.95, -0.07);
      s.band.scale.x = stride * RELEASE_WINDOW;
      s.band.position.set((s.at - RELEASE_WINDOW / 2) * stride + 0.5, 3, -0.17);
    }
    for (const v of this.voices) this.group.add(v.track, v.echo);
  }

  update(f: FrameContext, reduced: boolean) {
    this.trail.update(f);
    const { hero } = f;
    const beat = f.musicTime * f.chapter.meta.bpm / 60;
    const t = reduced ? 0 : f.musicTime;
    const path = hero.lightTrace;
    const x = hero.x + 0.5;
    const stride = this.stride;
    const paper = 0.095 * hero.releasedPages;
    this.paper = Math.max(smooth(beat, WHITE_PAGE.from, WHITE_PAGE.to),
      Math.min(paper, THREE.MathUtils.lerp(this.paper, paper, Math.min(1, f.dt * 3))));
    for (let i = 0; i < this.pages.length; i++) {
      const { page, script } = this.pages[i];
      const scroll = (i * 19.35 - hero.x * (0.18 + (i % 3) * 0.09)) % 87;
      const dx = (scroll + 130.5) % 87 - 43.5;
      page.position.set(x + dx, 3.5 + 9.2 * Math.sin(i * 42.8) + 0.75 * Math.cos(t * 0.38 + i), -9 - i % 5 * 4);
      page.rotation.set(0.23 * Math.cos(i), 0.48 * Math.sin(t * 0.24 + i * 7), -0.36 + 0.5 * Math.sin(i * 15.1));
      const u = page.material.uniforms;
      u.time.value = t;
      u.amount.value = (1 - smooth(Math.abs(dx), 30, 43)) * (1 - this.paper) * (0.27 + 0.28 * smooth(beat, 4, 36));
      const start = PHRASES[i % 3].start;
      script.visible = beat >= start + 8;
      if (script.visible) draw(script, path, start, start + 8, 3.8, 0.42, 0.65 * u.amount.value);
    }

    // One score above the road. It fills from left to right, then scrolls
    // past the same targets with the recorded light playing the upper part.
    let phrase: (typeof PHRASES)[number] | undefined;
    for (let i = 0; i < PHRASES.length; i++) {
      const p = PHRASES[i];
      if (beat >= p.start - 2 && beat < p.replay + 8.5) {
        phrase = p;
        break;
      }
    }
    this.staff.visible = this.line.visible = this.echo.visible = !!phrase;
    let origin = 0;
    if (phrase) {
      const { start, replay } = phrase;
      const fold = smooth(beat, start + 8, replay);
      origin = THREE.MathUtils.lerp(start, replay, fold);
      const played = Math.min(8, Math.max(0, beat - start));
      const width = 8 * stride;
      this.staff.scale.x = width;
      this.staff.position.set(origin * stride + 0.5 + width / 2, 6.85, -0.28);
      this.line.position.set(origin * stride + 0.5, 5.3, -0.1);
      draw(this.line, path, start, start + played, played * stride, 0.95, 1);
      const moment = beat < replay ? played * (1 - fold) : Math.min(8, beat - replay);
      this.echo.position.set((origin + moment) * stride + 0.5, 5.3 + traceHeight(path, start + moment) * 0.95, 0);
      this.echo.update(7, t, silver);
      this.echo.scale.setScalar(0.74);
    }
    for (const n of this.notes) {
      const marked = beat >= n.at;
      const hit = marked && struck(path, n);
      const color = !marked ? gold : hit ? 0x7affdc : 0xff375f;
      n.mark.material.uniforms.tint.value.setHex(color);
      n.mark.visible = beat < n.at + 0.4;
      n.target.visible = !!phrase && n.at >= phrase.start && n.at < phrase.start + 8;
      if (phrase && n.target.visible) {
        n.target.position.set((origin + n.at - phrase.start) * stride + 0.5, n.high ? 8.15 : 5.3, 0.05);
        n.target.material.uniforms.tint.value.setHex(color);
      }
      const open = hit ? smooth(beat, n.replayAt, n.replayAt + 0.66) : 0;
      n.lock.position.y = 4.65 + 6.8 * open;
      n.lock.material.uniforms.tint.value.setHex(hit ? silver : 0xff3866);
      n.lock.material.uniforms.amount.value = 1 - open * 0.9;
      n.lock.material.uniforms.time.value = t;
    }
    for (let i = 0; i < this.seals.length; i++) {
      const s = this.seals[i];
      s.band.visible = s.lock.visible = i >= hero.releasedPages;
      s.lock.material.uniforms.time.value = t;
      s.band.material.uniforms.amount.value = beat < s.at - RELEASE_WINDOW ? 0.52 : 1;
    }
    // Three complete takes return together. Removing a page erases that voice on the stave.
    for (let i = 0; i < this.voices.length; i++) {
      const v = this.voices[i];
      v.track.visible = v.echo.visible = beat >= 95.75 && i >= hero.releasedPages;
      if (!v.track.visible) continue;
      const local = (beat - 95.75) % 8;
      const base = 4.55 + 1.95 * i;
      v.track.position.set(x - local * stride, base, -0.38);
      draw(v.track, path, v.start, v.start + 8, 8 * stride, 0.48, 0.78);
      v.echo.position.set(x, base + 0.48 * traceHeight(path, v.start + local), 0);
      v.echo.update(7, t, i === 1 ? silver : gold);
      v.echo.scale.setScalar(0.62);
    }
  }
}
