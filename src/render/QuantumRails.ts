import * as THREE from 'three';
import { CEILING_Y, WORLD_TOP_Y } from '../core/constants';

// The track is drawn in world units so every illuminated joint remains
// attached to the ground during the mirror pullback and the gravity changes.
function makeRail(ceiling: boolean) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(200, 15), new THREE.ShaderMaterial({
    uniforms: {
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
      void main() {
        vec4 p = modelMatrix*vec4(position,1.0);
        vRail = vec2(p.x,-position.y);
        gl_Position = projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vRail;
      uniform float uCeiling, uTime, uPhase, uGravity, uMirror, uFade;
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

export class QuantumRails {
  readonly group = new THREE.Group();
  private floor = makeRail(false);
  private ceiling = makeRail(true);

  constructor() {
    this.group.add(this.floor, this.ceiling);
    this.group.visible = false;
  }

  update(x: number, y: number, time: number, retro: number, mirror: number, gravity: number, wave: number, fade: number) {
    for (const mesh of [this.floor, this.ceiling]) {
      const upper = mesh === this.ceiling;
      const u = mesh.material.uniforms;
      mesh.position.x = x;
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
