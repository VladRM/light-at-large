import * as THREE from 'three';
import type { EraId } from '../core/types';

// Every incarnation has the same half-unit luminous boundary. Outer wisps
// are transparent. The prism has real depth when the camera turns down Z.
const body = /* glsl */ `
  varying vec2 p;
  uniform float t, era, alpha;
  uniform vec3 tint;
  float stroke(float d,float w) {
    return 1.0-smoothstep(w,w+max(0.005,fwidth(d)),abs(d));
  }
  float glow(float d,float k){return exp(-abs(d)*k);}
  mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

  void main(){
    float r=length(p);
    float a=atan(p.y,p.x+0.00001);
    vec3 pearl=vec3(1.0,0.98,0.91);
    vec3 col=vec3(0.0);
    float mask=1.0-smoothstep(0.505,0.565,r);
    float aura=glow(r-0.42,5.8);
    float ink=0.0;
    if(era<0.5){
      // A bead of seawater. Two opposing tidal crescents mark the voices.
      vec2 q=rotate(t*0.68)*p;
      float shell=abs(r-0.42)-0.045;
      float moon=abs(length(q-vec2(0.09,0.0))-0.3);
      ink=stroke(shell,0.012)+0.75*stroke(moon,0.024);
      col=tint*(0.52*ink+0.18*glow(shell,13.0))+pearl*glow(r,8.0)*1.3;
      col+=pearl*stroke(length(q+vec2(0.38,0.0)),0.049);
    }else if(era<1.5){
      // Three phosphor deposits, a hot central pixel and two scanning brackets.
      vec2 q=abs(p);
      float d=max(q.x,q.y);
      float pixel=1.0-smoothstep(0.22,0.26,d);
      float bracket=max(abs(q.x-0.39)-0.035,q.y-0.31);
      ink=stroke(bracket,0.018)+stroke(q.y-0.4,0.015)*step(q.x,0.14);
      col=pearl*pixel*(0.95+0.05*cos(t*25.0))+tint*(ink+glow(d,5.5)*0.45);
      mask=1.0-smoothstep(0.43,0.52,d);
    }else if(era<2.5){
      // Two field lines wrap an incandescent packet. Opposite moving contacts.
      for(int j=0;j<2;j++){
        float s=j==0?1.0:-1.0;
        vec2 q=rotate(s*0.74+0.22*sin(3.0*t))*p;
        float track=length(q*vec2(1.0,2.1))-0.50;
        ink+=stroke(track,0.018);
        float b=t*3.4*s;
        col+=pearl*glow(length(q-vec2(cos(b)*0.5,sin(b)*0.236)),23.0)*2.0;
      }
      col+=tint*(0.23+ink+0.75*glow(r-0.206,15.0))+pearl*(1.0-smoothstep(0.12,0.21,r));
    }else if(era<3.5){
      mask=0.0;
      col=tint*0.42*aura;
    }else if(era<4.5){
      // Lipid membrane with a contracting nucleus and six receptor buds.
      float b=a+0.55*t;
      float rim=r-0.405-0.027*sin(6.0*b)-0.019*sin(3.0*a-3.0*t);
      float nucleus=length(p-vec2(cos(t*2.7),sin(t*3.3))*0.048);
      float cell=glow(rim,15.0)+0.28*glow(rim+0.105,18.0);
      float buds=glow(length(vec2(0.18*cos(b*3.0),r-0.493)),22.0);
      ink=stroke(rim,0.016)+buds;
      col=tint*(0.63*cell+0.035+buds)+pearl*(0.32*ink+1.46*glow(nucleus,10.0));
      col*=1.0-0.8*glow(nucleus-0.217,15.0);
    }else if(era<5.5){
      // Accretion disc with a dark pupil and a moving lens flare.
      vec2 q=rotate(-0.39+0.16*sin(t*2.0))*p;
      float horizon=r-0.32;
      float belt=abs(q.y)-0.16*exp(-abs(q.x)*5.0);
      float dust=glow(belt,27.0)*smoothstep(0.0,0.065,horizon)*(1.0-smoothstep(0.4,0.83,r));
      ink=stroke(horizon,0.023)+dust;
      col=(tint+0.37)*ink+tint*glow(horizon,13.0)*(0.86+0.57*cos(a*3.0-t*5.0));
      col+=vec3(1.0,0.57,0.18)*dust*1.6;
    }else if(era>6.5){
      vec2 q=rotate(0.12*sin(t*2.0))*p;
      float cut=abs(q.x)*1.32+abs(q.y)-0.47;
      float arc=r-0.44;
      ink=stroke(cut,0.022)+stroke(arc,0.012)*step(0.24,abs(q.x));
      col=pearl*glow(cut+0.18,13.0)+tint*(ink+glow(cut,9.0)+1.4*glow(r,8.0));
      col+=pearl*stroke(q.x,0.012)*step(r,0.38);
    }else{
      // The former boundaries separate into phase-colored petals around white light.
      float corona=r-0.398-0.065*cos(a*6.0-2.2*t);
      float ray=pow(max(0.0,cos(a*6.0-2.2*t)),8.0)*glow(r-0.39,7.8);
      ink=stroke(corona,0.02)+0.85*ray;
      col=tint*(ink+0.53*glow(corona,11.0)+0.19)+pearl*(1.0-smoothstep(0.14,0.265,r));
      col+=vec3(1.0,0.82,0.36)*0.65*stroke(r-0.535,0.009)*step(0.05,sin(a*6.0+2.0*t));
    }
    float halo=aura*(1.0-smoothstep(0.69,1.0,r));
    col+=tint*0.42*halo*smoothstep(0.5,0.59,r);
    gl_FragColor=vec4(col,alpha*min(1.0,max(mask,ink+0.63*halo)));
  }
`;

export class Photon extends THREE.Group {
  private uniforms = {
    era: { value: 1 }, t: { value: 0 }, alpha: { value: 1 }, tint: { value: new THREE.Color() }
  };
  private prism = new THREE.Group();

  constructor() {
    super();
    const sprite = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `
        varying vec2 p;
        void main(){
          p=position.xy;
          vec4 origin=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
          origin.xy+=p*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
          gl_Position=projectionMatrix*origin;
        }`,
      fragmentShader: body, transparent: true, depthWrite: false, depthTest: false
    }));
    sprite.renderOrder = 5;
    const gem = new THREE.IcosahedronGeometry(0.555);
    const facets = new THREE.Mesh(gem, new THREE.MeshStandardMaterial({
      color: 0x41caff, emissive: 0x073782, roughness: 0.19, metalness: 0.55,
      flatShading: true, transparent: true, opacity: 0.49, depthWrite: false
    }));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(gem), new THREE.LineBasicMaterial({ color: 0x9deaff }));
    const seed = new THREE.Mesh(new THREE.OctahedronGeometry(0.29), new THREE.MeshBasicMaterial({ color: 0xf3ffff }));
    this.prism.add(seed, facets, edges);
    this.add(sprite, this.prism);
  }

  update(era: EraId, time: number, tint: number, opacity = 1) {
    this.uniforms.t.value = time;
    this.uniforms.era.value = era;
    this.uniforms.tint.value.setHex(tint);
    this.uniforms.alpha.value = opacity;
    this.prism.visible = era === 3;
    if (this.prism.visible) this.prism.scale.setScalar(opacity);
    this.prism.rotation.set(0.4 + time * 0.92, time * 1.7, 0.36);
  }
}

export const PHOTON_TINT = [0x57ffef, 0x55ff85, 0xffae24, 0x51caff, 0xffc15c, 0x72eaff, 0x58edff, 0xffd27a] as const;
