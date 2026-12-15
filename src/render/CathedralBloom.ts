import * as THREE from 'three';
import type { HeroState } from '../core/types';

// The red channel is the complete run. Green holds the higher resolution twin recording.
const WIDTH = 640;
const common = /* glsl */ `
  uniform sampler2D memory;
  uniform float t, open, fracture, burst, eye, collapse, brightness, motion;
  const float TAU = 6.28318530718;
  vec2 path(float u) { return texture2D(memory,vec2(clamp(u,0.0,1.0),0.5)).rg; }
`;

const glass = /* glsl */ `
  varying vec2 uv0;
  float stroke(float d,float w) {
    return 1.0-smoothstep(w,w+max(0.0007,fwidth(d)),abs(d));
  }
  float halo(float d,float rate) { return exp(-rate*abs(d)); }
  void main() {
    vec2 p = (uv0-0.5)*2.0;
    float r = length(p);
    if (r>1.0) discard;
    float a = atan(p.y,p.x+0.00001);
    float turn = a/TAU+0.5;
    float phase = a+0.055*t+0.12*sin(4.0*r-t*0.55);
    float fan = 0.5+0.5*cos(12.0*phase);
    float bow = pow(fan,0.53);
    float breath = 0.012*sin(t*2.1);
    float outer = 0.39+open*0.14+bow*(0.2+0.11*open)+breath;
    float inner = 0.17+0.31*sqrt(1.0-fan)+breath;
    float flank = r-outer;
    float iris = r-inner;
    float pane = smoothstep(0.1,0.19,r)*(1.0-smoothstep(-0.02,0.0,flank));
    vec3 gold = vec3(1.0,0.62,0.21);
    vec3 rose = vec3(1.0,0.13,0.37);
    vec3 blue = vec3(0.06,0.75,1.0);
    vec3 dye = mix(blue,rose,0.5+0.5*sin(6.0*phase+r*8.0));
    float rib = sin(6.0*phase);
    float foil = cos(114.0*phase+2.0*sin(36.0*phase)+15.0*r);
    float facets = sin(64.0*r+16.0*bow+2.0*sin(24.0*phase));
    vec3 col = dye*pane*(0.11+0.06*facets+0.04*foil+0.12*bow);
    // Repeated ribs, panes of stained glass and light streaming out of their seams.
    col += gold*(stroke(flank,0.0016)+0.43*stroke(flank+0.022,0.0006)+0.22*halo(flank,68.0));
    col += mix(rose,gold,fan)*(stroke(iris,0.002)+0.55*stroke(iris+0.014,0.001)+0.35*halo(iris,62.0));
    col += pane*gold*(0.78*stroke(rib,0.007)+0.36*stroke(abs(rib)-0.07,0.006));
    float branch = abs(rib)-0.8*abs(sin(14.0*r-0.75));
    col += pane*(gold*0.46+0.2*dye)*stroke(branch,0.007);
    col += dye*pow(0.5+0.5*cos(60.0*phase),15.0)*halo(r-0.54,4.0)*0.45;
    // The full trajectory winds once around the rose. The duet repeats on each petal.
    vec2 recorded = path(turn);
    float wave = path(acos(clamp(cos(6.0*phase),-1.0,1.0))/3.141593).g;
    float trace = r-(0.48+0.19*recorded.r);
    float echo = r-0.24-0.17*wave;
    col += (blue+0.32)*(0.86*stroke(trace,0.0018)+0.44*halo(trace,94.0));
    col += (rose+0.28)*(0.72*stroke(echo,0.0015)+0.28*halo(echo,98.0));
    vec2 earlier = texture2D(memory,vec2(turn,0.5)).ba;
    float rim = r-0.735-0.08*earlier.x;
    col += gold*earlier.y*(0.62*stroke(rim,0.0015)+0.23*halo(rim,120.0));
    float fleck = pow(0.5+0.5*cos(96.0*phase+23.0*r),13.0);
    col += gold*fleck*halo(r-0.71,19.0)*open;
    float crack = sin(8.0*a+0.17*sin(65.0*r+3.0*a)+0.06*sin(178.0*r));
    col += (gold+0.6)*(stroke(crack,0.012)+0.49*halo(crack,5.0))*fracture*pane;
    col += gold*halo(r-0.16,28.0)*0.55;
    gl_FragColor = vec4(col,brightness*(1.0-smoothstep(0.0,0.68,burst)));
  }
`;

const dust = /* glsl */ `
  varying vec3 hue;
  varying float power;
  void main() {
    float u=position.x, seed=position.y, stripe=position.z;
    vec2 sampleHeight=path(u);
    float a=u*TAU+0.035*t;
    vec2 dir=vec2(cos(a),sin(a));
    float radius=3.0+seed*17.0;
    // Each family of threads is displaced by the player's jumps or reflected wave.
    float height=mix(sampleHeight.r,sampleHeight.g,step(0.5,stripe));
    float arch=sin(6.0*a+seed*0.5+height*0.48);
    float band=2.2+seed*3.7+abs(arch)*(6.0+5.0*open)+height*1.35;
    float diffuse=step(0.73,stripe);
    float r=mix(band,radius,diffuse);
    vec3 pos=vec3(dir*r,3.8*(stripe-0.5)+sin(3.0*a)*seed);
    pos.xy += dir*burst*(3.0+13.0*stripe)*motion;
    pos.z += burst*(seed-0.5)*10.0*motion;
    // Scatter into a giant almond-shaped eye with a separate iris and a dark pupil.
    vec2 lid=vec2(16.0*dir.x,7.5*dir.y*abs(dir.y))*(0.94+0.12*seed);
    float strand = sin(133.0*a + 4.0*height + 0.2*sin(277.0*a));
    vec2 pupil=dir*(2.45+4.62*seed+0.20*strand+0.27*height);
    pos.xy=mix(pos.xy,mix(lid,pupil,step(0.34,stripe)),eye);
    pos.z *= 1.0-eye*0.95;
    float spin=collapse*(2.0+seed*4.0)*motion;
    pos.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*pos.xy;
    pos*=1.0-collapse;
    vec4 projected=projectionMatrix*modelViewMatrix*vec4(pos,1.0);
    gl_Position=projected;
    gl_PointSize=clamp((1.5+2.6*seed+1.6*burst)*23.0/projected.w,1.0,8.0);
    vec3 amber=vec3(1.0,0.66,0.24);
    hue=mix(mix(vec3(0.14,0.85,1.0),vec3(1.0,0.22,0.49),height),amber,step(0.56,stripe));
    hue=mix(hue,mix(amber,vec3(0.14,0.98,0.88),step(0.34,stripe)),eye*0.77);
    hue = mix(hue, mix(vec3(0.06,0.42,0.8),vec3(0.58,1.0,0.84),0.5+0.5*strand),
            eye*step(0.34,stripe));
    power=mix(1.0,0.54+0.36*strand,eye)*brightness*(0.21+0.15*sin(59.0*seed+t*2.7)+0.69*burst)*(1.0-smoothstep(0.7,1.0,collapse));
  }
`;

/** Fallback for a missing observer trace (shared, so the rebuild allocates nothing). */
const NO_HEIGHTS: readonly number[] = [];

export class CathedralBloom {
  readonly group = new THREE.Group();
  private pixels = new Uint8Array(WIDTH * 4);
  private texture = new THREE.DataTexture(this.pixels, WIDTH, 1);
  private lastPath?: number[];
  private lastCount = 0;
  private uniforms = {
    memory: { value: this.texture }, t: { value: 0 }, open: { value: 0 },
    fracture: { value: 0 }, burst: { value: 0 }, eye: { value: 0 },
    collapse: { value: 0 }, brightness: { value: 0 }, motion: { value: 1 }
  };

  constructor() {
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    const shared = { uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const window = new THREE.Mesh(new THREE.PlaneGeometry(43, 43), new THREE.ShaderMaterial({
      ...shared,
      vertexShader: `varying vec2 uv0;
        void main(){ uv0=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: common + glass
    }));
    window.position.z = -0.75;
    const geom = new THREE.BufferGeometry();
    const count = 18000;
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      seeds[i*3] = (i + 0.3 * Math.sin(i * 5.37)) / count;
      seeds[i*3+1] = (i * 0.618033989 + 0.12 * Math.sin(i * 3.17) + 1) % 1;
      seeds[i*3+2] = (i * 0.414213562) % 1;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const particles = new THREE.Points(geom, new THREE.ShaderMaterial({
      ...shared,
      vertexShader: common + dust,
      fragmentShader: `varying vec3 hue; varying float power;
        void main(){
          float r=length(gl_PointCoord-0.5);
          gl_FragColor=vec4(hue,power*(1.0-smoothstep(0.05,0.49,r)));
        }`
    }));
    particles.frustumCulled = false;
    this.group.add(window, particles);
  }

  update(hero: Readonly<HeroState>, time: number, beat: number, finale: number, reduced: boolean, journey?: readonly number[]) {
    const run = hero.flightPath;
    if (run !== this.lastPath || run.length !== this.lastCount) {
      const duet = hero.observerTrace?.heights ?? NO_HEIGHTS;
      for (let i = 0; i < WIDTH; i++) {
        const u = i / WIDTH;
        const y = run[Math.floor(u * run.length)] ?? 0;
        const twin = duet[Math.floor(u * duet.length)] ?? 0;
        this.pixels[4*i] = Math.min(255, Math.max(0, y * 30));
        this.pixels[4*i+1] = Math.min(255, twin * 30);
        // The outer gold filigree follows the completed chapters of this walk.
        const earlier = journey?.[Math.floor(u * journey.length)];
        this.pixels[4*i+2] = Math.min(255, Math.max(0, (earlier ?? 0) * 30));
        this.pixels[4*i+3] = earlier === undefined ? 0 : 255;
      }
      this.texture.needsUpdate = true;
      this.lastPath = run;
      this.lastCount = run.length;
    }
    const ramp = THREE.MathUtils.smoothstep;
    const u = this.uniforms;
    u.t.value = reduced ? 0 : time;
    u.motion.value = reduced ? 0 : 1;
    const first = hero.chapterRelays >= 1 ? ramp(beat, 123, 123.85) : 0;
    const second = hero.chapterRelays >= 2 ? ramp(beat, 124.5, 125.35) : 0;
    u.open.value = Math.max(0.15 + 0.36 * (first + second), ramp(finale, 0, 0.15));
    u.fracture.value = ramp(finale, 0.09, 0.18);
    u.burst.value = ramp(finale, 0.175, 0.248);
    u.eye.value = ramp(finale, 0.226, 0.31);
    u.collapse.value = ramp(finale, 0.347, 0.50);
    u.brightness.value = ramp(beat, 115, 121) * (0.23 + 0.15 * (first + second) + 0.28 * ramp(finale,0,0.14));
  }
}
