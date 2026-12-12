import * as THREE from 'three';
import { SKY_VERTEX } from '../shaders/skyBackdrop.glsl';

/** The square inside the circle marks a fixed surface shared by both realities. */
export function quantumPanel(width: number, height: number, color: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSize: { value: new THREE.Vector2(width, height) },
      uTint: { value: new THREE.Color(color).convertLinearToSRGB() }
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec2 uSize;
      uniform vec3 uTint;
      float trace(float d) {
        float aa = max(fwidth(d),0.01);
        return 1.0-smoothstep(0.018-aa*0.5,0.018+aa*0.5,abs(d));
      }
      void main() {
        vec2 p = abs((vUv-0.5)*uSize);
        vec2 edge = 0.5*uSize-p;
        float rim = min(edge.x,edge.y);
        float r = length(p);
        vec3 gold = vec3(1.0,0.72,0.38);
        vec3 col = vec3(0.012,0.039,0.096)+uTint*0.28*exp(-rim*9.0);
        col += uTint*(trace(rim-0.08)*0.46+0.12*trace(rim-0.15));
        float bend = clamp(p.y-0.34,0.0,0.16);
        col += uTint*0.42*trace(p.x-0.12-bend)*smoothstep(0.29,0.40,p.y);
        col += gold*trace(p.x-0.07)*smoothstep(0.31,0.43,p.y)*0.57;
        col += gold*trace(r-0.26)*0.83;
        col += uTint*(trace(max(p.x,p.y)-0.125)+0.28*exp(-r*4.0));
        col += (uTint+0.48)*exp(-r*21.0);
        gl_FragColor = vec4(col,1.0);
      }
    `
  });
}
