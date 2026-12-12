import * as THREE from 'three';
import type { LevelItem } from '../../core/types';
import type { BuiltItem } from './types';
import { itemLayout } from './common';

// Use the same glass for the stairs and the vertical wave guides. Local +Y is
// always the playable lip, regardless of which side of the water it lives on.
export function buildAfterimageGlass(item: LevelItem): BuiltItem {
  const { cx, cy, depth } = itemLayout(item, 0);
  const twin = item.mirror === 'bottom';
  const mesh = glassPrism(item.w, item.h, depth, twin);
  if ((item.y > 0) !== twin) mesh.rotation.z = Math.PI;
  mesh.position.set(cx, twin ? -cy : cy, 0);
  return { mesh, glass: mesh.material };
}

export function glassPrism(width: number, height: number, depth: number, rose: boolean) {
  const bevel = Math.min(0.065, width * 0.2, height * 0.2);
  const w = width / 2 - bevel;
  const h = height / 2 - bevel;
  const cut = Math.min(w, h) * 0.32;
  const section = new THREE.Shape();
  section.moveTo(-w, h - 0.045);
  section.lineTo(-w + 0.045, h);
  section.lineTo(w - 0.045, h);
  section.lineTo(w, h - 0.045);
  section.lineTo(w, -h + cut);
  section.lineTo(w - cut, -h);
  section.lineTo(-w + cut, -h);
  section.lineTo(-w, -h + cut);
  section.closePath();
  const geometry = new THREE.ExtrudeGeometry(section, {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2
  });
  geometry.center();

  const glass = new THREE.ShaderMaterial({
    uniforms: {
      uHalf: { value: new THREE.Vector2(width / 2, height / 2) },
      uRose: { value: rose ? 1 : 0 },
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uLight: { value: new THREE.Vector2(-100, 0) }
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      varying vec3 vNormal;
      varying vec2 vWorld;
      void main() {
        vLocal = position;
        vNormal = normal;
        vWorld = (modelMatrix * vec4(position,1.0)).xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vLocal;
      varying vec3 vNormal;
      varying vec2 vWorld;
      uniform vec2 uHalf;
      uniform vec2 uLight;
      uniform float uTime;
      uniform float uPulse;
      uniform float uRose;
      float stroke(float d, float halfWidth) {
        float aa = max(fwidth(d),0.002);
        return 1.0-smoothstep(halfWidth-aa*0.5,halfWidth+aa*0.5,abs(d));
      }
      void main() {
        vec2 p = vLocal.xy;
        vec2 edge = uHalf-abs(p);
        float lip = uHalf.y-p.y;
        float contact = exp(-1.35*length(uLight-vWorld));
        vec3 ice = mix(vec3(0.23,0.98,0.95),vec3(1.0,0.43,0.69),uRose);
        vec3 deep = mix(vec3(0.017,0.075,0.22),vec3(0.20,0.032,0.16),uRose);
        vec3 gold = vec3(1.0,0.72,0.40);
        float sheen = pow(0.5+0.5*cos(p.x*1.7+p.y*0.68-uTime*1.4),7.0);
        float rim = min(edge.x,edge.y);
        float bevel = 1.0-abs(vNormal.z);
        vec3 col = deep*(0.39+0.36*sheen) + ice*(0.032+0.16*exp(-rim*6.0));
        col += ice*(0.07+0.52*sheen)*bevel;

        // Two counter-propagating strands suspended behind the enamel dial.
        // On the narrow guides, run them along the column instead of across it.
        vec2 q = uHalf.x>uHalf.y ? p : p.yx;
        vec2 halfSize = uHalf.x>uHalf.y ? uHalf : uHalf.yx;
        float wings = smoothstep(0.88,1.85,halfSize.x);
        float x = q.x;
        float y = q.y/halfSize.y;
        float facet = abs(fract(0.46*x+0.34*y)-0.5);
        col += deep * (0.32*step(facet,0.23)+0.25*step(0.7,fract(0.77*x-0.31*y)));
        for(int i=0;i<2;++i) {
          float signK = i==0 ? 1.0 : -1.0;
          float phase = signK*x*1.55+uTime*2.2;
          float wave = 0.38*sin(phase)+0.16*sin(phase*1.7+x*0.41);
          float dist = (y-wave)*halfSize.y;
          vec3 tone = i==0 ? ice : vec3(0.60,0.44,1.0);
          col += tone*(0.39*stroke(dist,0.012)+0.19*exp(-11.0*abs(dist)));
          col += tone*0.21*stroke(dist+0.09*cos(phase),0.006);
        }

        // Orbital brasswork, a central eclipse and a pair of flanking stars.
        vec2 dial = q/halfSize.y;
        float r = length(dial);
        float theta = atan(dial.y,dial.x+0.0001);
        float spokes = pow(0.5+0.5*cos(theta*24.0+uTime),5.0);
        float diamond = abs(dial.x)*0.46+abs(dial.y);
        float trim = stroke(diamond-0.81,0.012);
        trim += stroke(length(dial*vec2(0.39,1.0))-0.46,0.012);
        col += gold*trim*0.60*wings;
        col = mix(col,deep*0.34+ice*0.12*exp(-5.0*abs(r-0.42)),1.0-smoothstep(0.48,0.55,r));
        col += gold*(0.91*stroke(r-0.46,0.025)+0.56*spokes*stroke(r-0.59,0.055));
        col += ice*stroke(r-0.34,0.012)*0.68;
        float star = abs(dial.x)+abs(dial.y);
        col += (gold+0.2)*(1.0-smoothstep(0.10,0.22,star)+0.40*exp(-star*3.4));
        float wing = abs(abs(x)-halfSize.x+0.37)+0.5*abs(q.y);
        col += gold*stroke(wing-0.16,0.022)*wings;
        col += ice*0.70*exp(-wing*12.0)*wings;

        // Gold pinstripes stay dimmer than the ice-white playable edge.
        col += gold*stroke(rim-0.12,0.012)*(0.48+0.25*sheen);
        col += ice*stroke(edge.x-0.04,0.028)*0.5;
        col += ice*exp(-lip*6.5)*(0.35+0.23*uPulse+0.75*contact);
        col += (ice+0.27)*stroke(lip-0.04,0.037)*0.9;
        col += ice*contact*(0.36+0.64*exp(-lip*2.8));
        gl_FragColor = vec4(col,1.0);
      }
    `
  });
  return new THREE.Mesh(geometry, glass);
}
