import * as THREE from 'three';
import type { EraId, LevelItem } from '../../../core/types';
import { markShared } from '../../dispose';
import { FAULT_TINT } from '../eraParams';

/** Unit quad shared by every fault (all chapters): flagged shared so chapter disposal keeps it. */
let faultQuad: THREE.PlaneGeometry | null = null;

// Build the fault from its floor outwards. A single rotation mirrors the
// artwork for all ceiling and twin placements without changing the hazard.
export function makeFault(item: LevelItem, era: EraId) {
  const color = item.realityMask === 'retro' ? 0x55ff85 : item.realityMask === 'cosmic' ? 0x4feaff : FAULT_TINT[era];
  const field = new THREE.ShaderMaterial({
    uniforms: {
      era: { value: era }, t: { value: 0 }, seed: { value: item.x },
      tint: { value: new THREE.Color(color) }, live: { value: 1 }
    },
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      varying vec2 v;
      uniform float t, era, seed, live;
      uniform vec3 tint;
      float shine(float d,float w){return exp(-w*abs(d));}
      float edge(float d, float w){return 1.0-smoothstep(w,w+max(0.01,fwidth(d)),abs(d));}
      void main(){
        vec2 p=vec2(v.x-0.5,v.y);
        float x=p.x, y=p.y;
        float a=t+seed*3.1;
        float hot=0.0, shell=0.0, fill=0.0;
        if(era>6.5){
          // Slivers of torn ruby glass.
          float spine=x-0.12*y;
          float d=abs(spine)+0.44*abs(y-0.24)-0.265;
          shell=edge(d,0.012);
          fill=step(d,0.0)*(0.4+0.27*step(spine,0.0));
          hot=step(d,0.0)*(edge(spine,0.013)+0.48*shine(y-0.45-0.32*sin(a*2.0),24.0));
        }else if(era<0.5){
          // A whirlpool rises out of the reflecting surface.
          vec2 q=vec2(x,y-0.35);
          float r=length(q);
          float d=r-0.295+0.026*sin(3.0*atan(q.y,q.x+0.001)-a);
          shell=edge(d,0.024)+0.4*shine(d,9.0);
          hot=shine(r-0.10,23.0)+0.55*edge(y-0.06,0.025);
          fill=step(d,0.0)*0.43;
        }else if(era<1.5){
          // Broken scanlines discharge between two opposed combs.
          float j=floor(t*9.0);
          float row=floor(y*9.0);
          float bolt=x-0.108*sin(row*5.2+seed+j)*sin(y*4.3);
          float comb=abs(x)-0.25+0.06*cos(row*7.0);
          shell=edge(bolt,0.062)*step(y,0.81)+edge(y-0.07,0.034);
          hot=edge(comb,0.048)*step(y,0.6)+edge(y-0.73,0.043)*step(abs(x),0.19);
          fill=shine(bolt,7.0)*(1.0-smoothstep(0.52,0.89,y));
        }else if(era<4.5){
          // Contractile sacs linked by a fine pulsating optic nerve.
          float bend=0.09*sin(3.0*a)*y;
          vec2 q=vec2(x+bend,(y-0.38)*0.79);
          float r=length(q);
          float sac=r-0.267-0.024*cos(4.0*atan(q.y,q.x+0.001)+a*2.0);
          float nerve=y-0.085-0.04*sin(6.283*(seed+x)+a*1.3);
          shell=edge(sac,0.019)+edge(nerve,0.032)+0.4*shine(sac,12.0);
          fill=(0.44+0.28*sin(23.0*r-a))*step(sac,0.0)+0.27*shine(nerve,8.0);
          hot=shine(r-0.075,20.0)+0.5*edge(sac+0.027,0.018)*step(0.05,q.y);
        }else{
          // Two orbits pinch into a vertical tear where the phases disagree.
          vec2 q=vec2(x,(y-0.38)*0.88);
          float r=length(q);
          float orbit=abs(x)-0.255*cos(q.y*4.6)*(0.8+0.2*sin(4.0*a));
          shell=edge(orbit,0.018)*step(y,0.75)+edge(y-0.065,0.02);
          float tear=x-0.057*sin(y*13.0+4.0*a);
          hot=edge(tear,0.018)*step(y,0.70)+0.85*shine(r-0.12,24.0);
          fill=0.42*shine(orbit,8.0)+0.5*shine(r,4.0);
        }
        vec3 col=tint*(fill+shell+hot*0.6)+vec3(1.0,0.82,0.52)*hot;
        gl_FragColor=vec4(col,live*min(1.0,fill*1.8+shell+hot));
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide
  });
  // The quad is shared; the material stays per item (its seed / live uniforms are per item).
  faultQuad ??= markShared(new THREE.PlaneGeometry(1, 1));
  const mesh = new THREE.Mesh(faultQuad, field);
  // The glass and the lip of an inverted rail cannot occlude a lethal contact.
  mesh.renderOrder = 2;
  field.depthTest = false;
  return { mesh, field };
}
