import * as THREE from 'three';
import { SKY_VERTEX } from '../../shaders/skyBackdrop.glsl';

/** The currents rotate with the gate's beat dial, which also handles reduced motion. */
export function portalCurrent(radius: number, color: number) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(color) } },
    vertexShader: SKY_VERTEX,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uTint;
      void main() {
        vec2 p = (vUv-0.5)*2.9;
        float r = length(p);
        float angle = atan(p.y,p.x+0.0001);
        float spiral = angle*3.0-r*9.0;
        float inner = 1.0-smoothstep(0.97,1.0,r);
        float corona = exp(-abs(r-1.0)*7.0);
        float rays = 0.5+0.5*cos(32.0*angle+sin(spiral)*1.6);
        float stream = pow(0.5+0.5*sin(spiral),4.0);
        float d = r+0.044*sin(spiral)+0.02*sin(5.0*angle);
        float ripple = pow(0.5+0.5*cos(35.0*d),6.0);
        float sparks = pow(0.5+0.5*cos(4.0*angle),48.0);
        vec3 col = uTint*corona*(0.32+0.19*rays+0.30*stream);
        col += uTint*inner*(0.06+0.37*r*r)*(0.4+stream+0.68*ripple);
        col += vec3(1.0,0.93,0.75)*(0.78*sparks*corona+exp(-abs(r-0.84)*95.0)*0.48);
        col += vec3(0.56,0.32,1.0)*stream*inner*0.28;
        gl_FragColor = vec4(col,1.0-smoothstep(1.28,1.45,r));
      }
    `,
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    forceSinglePass: true
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.9, radius * 2.9), material);
}
