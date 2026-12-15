import * as THREE from 'three';
import { FALL_CUES, VOID_LIMIT, trackInset, VOID_START, VOID_END } from '../core/quantumFlight';
import { CEILING_Y, WORLD_TOP_Y } from '../core/constants';

// The track is drawn in world units so every illuminated joint remains
// attached to the ground during the mirror pullback and the gravity changes.
function makeRail(ceiling: boolean) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 15, 320, 1), new THREE.ShaderMaterial({
    uniforms: {
      uBeatWidth: { value: 0 },
      uCeiling: { value: ceiling ? 1 : 0 },
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uGravity: { value: 0 },
      uMirror: { value: 0 },
      uFade: { value: 1 },
      uLight: { value: new THREE.Vector2() }
    },
    vertexShader: /* glsl */ `
      varying vec2 vRail;
      uniform float uBeatWidth,uCeiling;
      void main() {
        vec4 p = modelMatrix*vec4(position,1.0);
        if(uBeatWidth>0.0){
          float t = smoothstep(78.0,86.0,(p.x-0.5)/uBeatWidth);
          float swell = sin(t*3.141593);
          p.y += (1.0-2.0*uCeiling)*2.45*swell*swell;
        }
        vRail = vec2(p.x,-position.y);
        gl_Position = projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vRail;
      uniform float uBeatWidth, uCeiling, uTime, uPhase, uGravity, uMirror, uFade;
      uniform vec2 uLight;
      float line(float d,float w) {
        float aa = max(fwidth(d),0.008);
        return 1.0-smoothstep(w-aa*0.5,w+aa*0.5,abs(d));
      }
      void main() {
        float y = vRail.y;
        float x = vRail.x;
        vec3 green = vec3(0.20,1.0,0.54);
        vec3 blue = vec3(0.16,0.85,1.0);
        vec3 gold = vec3(1.0,0.69,0.3);
        vec3 tint = mix(blue,green,mix(uPhase,1.0-uCeiling,uGravity));
        float pull = mix(uPhase,1.0-uPhase,uCeiling);
        float contact = exp(-1.32*abs(x-uLight.x)-0.58*uLight.y);
        float brightness = mix(1.0,0.46+0.54*pull,uGravity);
        float yAbs = abs(y);
        float panel = (1.0-uMirror)*(1.0-smoothstep(0.52,0.64,y))*smoothstep(-0.02,0.02,y);
        float joint = abs(mod(x+1.5,3.0)-1.5);
        float sweep = pow(0.5+0.5*cos(x*0.84+uTime*2.7),7.0);
        vec3 col = tint*(0.14+0.24*contact)*exp(-yAbs*3.4);
        col += tint*exp(-yAbs*11.0)*(0.66+0.42*contact);
        col += vec3(0.82,1.0,0.98)*line(y,0.032)*(0.55+0.3*contact);
        float circuit = y-0.31+clamp(0.49-joint,0.0,0.14);
        col += panel*tint*(0.24+0.58*sweep)*(line(circuit,0.015)+0.4*line(circuit-0.10,0.009));
        col += panel*gold*(0.6*line(joint+abs(y-0.30)-0.16,0.016)+0.7*exp(-14.0*length(vec2(joint,y-0.30))));
        col += panel*tint*(0.68*line(y-0.12,0.014)+0.4*line(y-0.53,0.014));
        float ticks = abs(fract(4.0*x)-0.5);
        col += panel*gold*0.36*line(ticks,0.05)*line(y-0.47,0.023);
        // Foreshortened light grid recedes into the star field below the rail.
        float depth = max(y-0.57,0.0);
        float v = depth/(1.0+0.24*depth);
        float lattice = line(fract((x-uLight.x)/(2.7+0.75*depth)+0.5)-0.5,0.002)
          +line(fract(v*3.0+0.5)-0.5,0.006);
        col += tint*0.22*lattice*exp(-depth*0.78)*smoothstep(0.52,0.62,y)*(1.0-uMirror);
        col = col*brightness + panel*vec3(0.019,0.045,0.091);
        float alpha = max(panel, smoothstep(0.0,0.09,max(col.b,col.g)));
        if (uBeatWidth>0.0) {
          float beat = (x-0.5)/uBeatWidth;
          float gap = min(beat-${VOID_START.toFixed(2)},${VOID_END.toFixed(2)}-beat);
          float shard = fract(sin(floor(x*5.0)*62.413)*1754.5);
          alpha *= 1.0-smoothstep(-0.15,0.07+0.38*shard,gap);
          col += gold*exp(-abs(gap)*4.0-abs(y)*2.0)*shard;
          if (gap>0.0 && y>0.6) {
            float fringe = smoothstep(0.6,${VOID_LIMIT.toFixed(2)},y);
            float embers = 0.5+0.5*sin(6.7*x+1.6*sin(3.0*y+uTime));
            vec3 fog = vec3(0.89,0.12,0.31)*(0.23+0.38*embers+0.3*shard);
            col = mix(col,fog,fringe);
            alpha = max(alpha,fringe*exp(-abs(y-${VOID_LIMIT.toFixed(2)})*1.7));
          }
        }
        gl_FragColor = vec4(col,alpha*uFade);
      }
    `,
    transparent: true,
    depthWrite: false
  }));
  mesh.position.set(0, ceiling ? WORLD_TOP_Y : 0, -0.12);
  if (ceiling) mesh.rotation.z = Math.PI;
  return mesh;
}

/** Per-frame input of QuantumRails.update (one object filled in place by the caller, never retained). */
export interface QuantumRailsFrame {
  /** Hero position. */
  x: number;
  y: number;
  /** Motion clock (0 under reduced motion). */
  time: number;
  /** Retro phase blend (0..1). */
  retro: number;
  /** Echo Twin framing blend (0..1). */
  mirror: number;
  /** Quantum gravity envelope (0..1). */
  gravity: number;
  /** Wave-form ceiling envelope (0..1). */
  wave: number;
  /** Overall fade (the finale fades the rails out). */
  fade: number;
  /** World units per beat (0 outside Ch VIII). */
  beatWidth: number;
}

export class QuantumRails {
  readonly group = new THREE.Group();
  private floor = makeRail(false);
  private ceiling = makeRail(true);

  constructor() {
    this.group.add(this.floor, this.ceiling);
    this.group.visible = false;
  }

  update(r: Readonly<QuantumRailsFrame>) {
    const { x, y, time, retro, mirror, gravity, wave, fade, beatWidth } = r;
    for (let k = 0; k < 2; k++) {
      const upper = k === 1;
      const mesh = upper ? this.ceiling : this.floor;
      const u = mesh.material.uniforms;
      mesh.position.x = x;
      u.uBeatWidth.value = beatWidth;
      u.uPhase.value = retro;
      u.uTime.value = time;
      u.uLight.value.set(x+0.5, upper ? CEILING_Y - y : y);
      u.uMirror.value = mirror;
      u.uGravity.value = gravity;
      u.uFade.value = fade * (upper ? Math.max(gravity, wave * (1 - mirror) * 0.42) : 1);
      mesh.visible = u.uFade.value > 0.001;
    }
  }
}

// Two sides of the same ribbon. The leading lip follows the contact surface,
// while its back edge makes a half turn in depth and crosses the other strand.
export function buildTwist(beatWidth: number) {
  const group = new THREE.Group();
  for (const [beat, y] of FALL_CUES) {
    const up = y < WORLD_TOP_Y / 2;
    const glyph = new THREE.Shape();
    glyph.moveTo(-0.49, -0.07);
    glyph.lineTo(0, 0.28);
    glyph.lineTo(0.49, -0.07);
    glyph.lineTo(0.49, -0.22);
    glyph.lineTo(0, 0.09);
    glyph.lineTo(-0.49, -0.22);
    glyph.closePath();
    const geometry = new THREE.ShapeGeometry(glyph);
    const material = new THREE.MeshBasicMaterial({ color: up ? 0x7affff : 0x83ffad });
    for (const dy of [0, 0.36]) {
      const chevron = new THREE.Mesh(geometry, material);
      chevron.position.set(beat * beatWidth + 0.5, y + (up ? dy : -dy), -0.12);
      if (!up) chevron.rotation.z = Math.PI;
      group.add(chevron);
    }
  }
  for (const sign of [-1, 1]) {
    const geometry = new THREE.PlaneGeometry(1, 1, 350, 24);
    const uv = geometry.attributes.uv;
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const beat = 69 + uv.getX(i) * (VOID_START - 69);
      const t = THREE.MathUtils.smoothstep(beat, 77, 87);
      const angle = Math.PI * t;
      const v = uv.getY(i);
      const lip = WORLD_TOP_Y / 2 - trackInset(beat);
      const edge = (6.6 + Math.sin(beat * 1.8) * 0.33) * Math.cos(angle);
      const y = WORLD_TOP_Y / 2 + sign * THREE.MathUtils.lerp(lip, edge, v);
      const z = -0.15 - v * (5.5 + sign * Math.sin(angle) * 4.3);
      pos.setXYZ(i, beat * beatWidth + 0.5, y, z);
    }
    const mat = new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(sign < 0 ? 0x43ffa0 : 0x5cbdff) } },
      vertexShader: `
        varying vec2 v;
        void main(){
          v=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }`,
      fragmentShader: `
        varying vec2 v;
        uniform vec3 tint;
        void main() {
          float y=v.y+0.013*sin(92.0*v.x+v.y*7.0);
          float strands=pow(0.5+0.5*cos(107.0*y),11.0);
          float wire=pow(0.5+0.5*cos(v.x*441.0+v.y*3.1),18.0);
          float lace=pow(0.5+0.5*cos(y*31.4+sin(v.x*110.0)*2.1),6.0);
          vec3 light=tint*(0.14+0.54*strands+0.35*wire+0.42*lace);
          light+=vec3(1.0,0.67,0.24)*(exp(-abs(v.y-0.965)*90.0)+wire*lace);
          float a=smoothstep(0.0,0.09,v.x)*(1.0-smoothstep(0.94,1.0,v.x));
          gl_FragColor=vec4(light,a*(0.57-0.18*v.y));
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    group.add(new THREE.Mesh(geometry, mat));
  }
  return group;
}
