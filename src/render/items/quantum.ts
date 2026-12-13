import * as THREE from 'three';
import { bladeBox, tunnelSection } from '../../core/quantumFlight';
import type { LevelItem } from '../../core/types';
import type { ItemVisualModule, ItemFrameContext, ItemVisual } from './types';

const vertex = /* glsl */ `
  varying vec2 v;
  void main() {
    v = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`;

function fieldMaterial(item: LevelItem, fragment: string) {
  return new THREE.ShaderMaterial({
    uniforms: {
      tint: { value: new THREE.Color(item.realityMask === 'retro' ? 0x52ff93 : 0x52deff) },
      time: { value: 0 }, live: { value: 1 }, size: { value: new THREE.Vector2(item.w, item.h) }
    },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      varying vec2 v;
      uniform vec3 tint;
      uniform float time, live;
      uniform vec2 size;
      float line(float d,float w) {
        float aa = max(fwidth(d),0.0001);
        return 1.0-smoothstep(w,w+aa,abs(d));
      }
      float flare(float d,float k) { return exp(-k*abs(d)); }
      ${fragment}
    `,
    side: THREE.DoubleSide, transparent: true, depthWrite: false
  });
}

function updateField(v: ItemVisual, f: ItemFrameContext) {
  const u = v.field!.uniforms;
  u.time.value = f.reducedMotion ? 0 : f.musicTime;
  u.live.value = v.item.realityMask === f.hero.quantumPhase ? 1 : 0;
}

export const phaseBlade: ItemVisualModule<'phase_blade'> = {
  build(item) {
    const field = fieldMaterial(item, /* glsl */ `
      void main(){
        // A split crystal blade hung from a toothed, rotating escapement.
        vec2 p = (v-vec2(0.5,0.0))*size;
        float y = p.y-1.0;
        float k = clamp(y/(size.y-1.22),0.0,1.0);
        float bow = 0.42*sin(k*3.14159);
        float x = p.x-bow+0.18;
        float reach = (1.0-smoothstep(0.59,1.0,k))*(0.47+0.19*sin(k*3.14159));
        float d = max(abs(x)-reach,max(-y,y-size.y+1.22));
        float edge = line(d,0.022);
        float facet = step(0.0,x)*0.22+0.11*cos(5.5*y+2.8*x);
        float seam = abs(x+0.1*sin(6.0*y))-0.11;
        float notch = line(fract(2.5*y+abs(x))-0.5,0.043);
        float body = 1.0-smoothstep(-0.02,0.01,d);
        vec3 col = tint*(0.23*flare(d,6.0)+body*(0.21+facet+0.24*notch));
        col += body*line(seam,0.012)*vec3(1.0,0.8,0.4);
        col += (tint+0.5)*edge+body*tint*flare(x,15.0)*(1.0+sin(4.0*y-6.0*time));
        vec2 q = p-vec2(0.0,1.22);
        float r = length(q);
        float a = atan(q.y,q.x+0.0001)+time*0.7;
        float bezel = line(r-0.77,0.025)+line(r-0.60,0.014)+line(r-0.33,0.024);
        float teeth = step(0.2,cos(24.0*a))*line(r-0.88,0.055);
        float hub = 1.0-smoothstep(0.66,0.69,r);
        col = mix(col,vec3(0.012,0.037,0.07)+tint*0.2*flare(r-0.46,12.0),hub);
        col += tint*(bezel+teeth+0.55*flare(r-0.77,7.0));
        col += vec3(1.0,0.83,0.42)*(line(abs(q.x)+abs(q.y)-0.25,0.02)+flare(r,7.0));
        float alpha = max(max(body,hub),smoothstep(0.01,0.18,max(col.g,col.b)));
        gl_FragColor = vec4(col,alpha*mix(0.19,1.0,live));
      }
    `);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), field);
    if (item.dir === 'down') mesh.rotation.z = Math.PI;
    return { mesh, field };
  },
  update(v, f) {
    updateField(v, f);
    const box = bladeBox(v.item, f.hero.x);
    const length = box.maxY - box.minY + 1.22;
    v.field!.uniforms.size.value.set(3, length);
    v.mesh.scale.y = length;
    v.mesh.position.set(v.item.x + v.item.w / 2, v.item.dir === 'up' ? length / 2 - 1 : box.maxY + 1 - length / 2, 0);
  }
};

export const phaseTunnel: ItemVisualModule<'phase_tunnel'> = {
  build(item, ctx) {
    const field = fieldMaterial(item, /* glsl */ `
      void main() {
        float x = v.x*size.x;
        float y = v.y;
        float bright = 0.55+0.45*cos(2.5*x-5.0*time);
        float core = line(y-0.075,0.018);
        float threads = line(y-0.27-0.12*sin(1.72*x+time*2.7),0.009)
                      + line(y-0.31+0.14*sin(1.72*x+time*2.7),0.009);
        float flecks = line(fract(2.0*x)-0.5,0.045)*line(y-0.56,0.06);
        float fringe = 0.15+0.18*cos(y*39.0+1.3*x-3.0*time);
        vec3 glow = tint*(0.21+0.46*bright+fringe)*exp(-3.2*y);
        glow += (tint+0.48)*core+tint*(0.55*threads+0.64*flecks+0.66*flare(y-0.075,14.0));
        float opacity = (1.0-smoothstep(0.42,1.0,y))*mix(0.25,1.0,live);
        gl_FragColor=vec4(glow,opacity);
      }
    `);
    const mesh = new THREE.Group();
    if (item.realityMask === 'retro') {
      // Split diamonds show both the incoming phase and the next channel.
      for (const beat of [33.15, 38.5]) {
        const { low, high } = tunnelSection(beat, true);
        for (const side of [-1, 1]) {
          const half = new THREE.Shape();
          half.moveTo(0, 0.61);
          half.lineTo(side * 0.61, 0);
          half.lineTo(0, -0.61);
          half.lineTo(0, -0.35);
          half.lineTo(side * 0.35, 0);
          half.lineTo(0, 0.35);
          half.closePath();
          const green = (beat < 36) === (side < 0);
          const marker = new THREE.Mesh(new THREE.ShapeGeometry(half), new THREE.MeshBasicMaterial({
            color: green ? 0x7aff96 : 0x65eaff, side: THREE.DoubleSide
          }));
          marker.position.set(beat * ctx.beatWidth, (low + high) / 2, 0.28);
          mesh.add(marker);
        }
      }
    }
    for (const upper of [false, true]) {
      const strip = new THREE.PlaneGeometry(1, 1, 240, 1);
      const points = strip.attributes.position;
      const uv = strip.attributes.uv;
      for (let i = 0; i < points.count; i++) {
        const x = item.x + uv.getX(i) * item.w;
        const section = tunnelSection(x / ctx.beatWidth, item.realityMask === 'retro');
        const edge = upper ? section.high : section.low;
        const side = upper ? 1 : -1;
        points.setXYZ(i, x, edge + side * (uv.getY(i) - 0.075) * 1.72, 0);
      }
      mesh.add(new THREE.Mesh(strip, field));
    }
    return { mesh, field };
  },
  update(v, f) {
    updateField(v, f);
    v.mesh.position.z = v.item.realityMask === f.hero.quantumPhase ? 0 : -0.5;
  }
};

export const gravityEye: ItemVisualModule<'gravity_eye'> = {
  build(item) {
    const field = fieldMaterial(item, /* glsl */ `
      void main(){
        vec2 p = (v-0.5)*vec2(5.0,30.0);
        float lip = abs(p.y)-size.y*0.5;
        float w = 0.18+0.12*sin(max(0.0,lip)*1.25);
        float d = max(abs(p.x)-w,-lip);
        float bolt = line(p.x-0.09*sin(lip*3.4+time*4.0),0.04);
        vec3 ruby = vec3(1.0,0.12,0.31);
        vec3 col = ruby*(0.53*flare(d,4.0)+line(d,0.024)+step(d,0.0)*(0.35+bolt));
        float s = length(vec2(p.x*1.72,p.y))-size.y*0.5;
        float halo = line(s,0.017)+0.4*flare(s,7.0);
        col += vec3(1.0,0.69,0.25)*halo;
        col += vec3(1.0,0.86,0.56)*flare(length(vec2(p.x,lip)),4.5);
        float spark = abs(sin(2.8*p.y-time*2.0));
        col += ruby*line(abs(p.x)-0.42-0.24*spark,0.015)*smoothstep(0.0,1.0,lip);
        gl_FragColor = vec4(col,smoothstep(0.01,0.36,col.r));
      }
    `);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5, 30), field);
    mesh.position.set(item.x + item.w / 2, item.y, -0.25);
    return { mesh, field };
  },
  update: updateField
};

export const gravityWell: ItemVisualModule<'gravity_well'> = {
  build(item) {
    const field = fieldMaterial(item, /* glsl */ `
      void main() {
        vec2 p = (v-0.5)*20.0;
        float r = length(p);
        float edge = r-size.x*0.5;
        float a = atan(p.y,p.x+0.001);
        float t = time*mix(-1.0,1.0,live);
        float disc = p.y+0.28*p.x;
        float lens = 1.92*exp(-abs(p.x)*0.69);
        float orbit = abs(disc)-lens;
        float swirl = sin(6.0*a+log(r+0.1)*12.0-3.0*t);
        float sparks = pow(0.5+0.5*sin(128.0*a+29.0*r-7.0*t),9.0);
        vec3 phase = mix(vec3(0.19,0.79,1.0),vec3(0.29,1.0,0.58),live);
        vec3 fire = mix(vec3(1.0,0.29,0.06),vec3(1.0,0.84,0.46),0.5+0.5*swirl);
        vec3 col = fire*(flare(orbit,4.0)+0.4*flare(disc,2.1))*(0.56+0.44*swirl+sparks);
        col += phase*(0.35+0.26*swirl+sparks)*flare(edge,0.95);
        col += phase*line(fract(edge*0.78+0.12*swirl+0.62*t)-0.5,0.01)*0.33;
        col *= 1.0-smoothstep(2.0,8.5,r);
        col += (fire+0.3)*(1.1*line(edge,0.047)+0.72*flare(edge,8.0));
        col *= smoothstep(-0.09,0.0,edge);
        float alpha = max(1.0-smoothstep(0.0,0.86,edge),smoothstep(0.008,0.28,max(col.r,col.g)));
        gl_FragColor=vec4(col,alpha);
      }
    `);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), field);
    mesh.position.set(item.x + item.w / 2, item.y, -0.28);
    return { mesh, field };
  },
  update(v, f) {
    updateField(v, f);
    v.field!.uniforms.live.value = f.hero.quantumPhase === 'retro' ? 1 : 0;
  }
};
