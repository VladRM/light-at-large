// The same pinhole is an oscilloscope, a circuit, an iris, a wireframe clock
// and finally a figure eight. All envelopes follow music time, including seeks.
//
// Shaded in two screen-space passes that together reproduce one full-resolution shader:
// - renderMindSoft (MIND_SKY_COMMON) holds the smooth Milky Way (haze, clouds, belt, fog). SkySoftPass runs it at
//   reduced size into a target; the sky plane samples that where uSkySoft is set (else it calls it inline).
// - renderMind (MIND_SKY) runs at full size on the sky plane: stars, phosphor traces, the wheel, the knot, the rays
//   and every non-additive step. The soft layers are the first terms of the original sum, so the composite is the same.

// Shared by both passes (after fbm/noise and the sky uniforms).
export const MIND_SKY_COMMON = /* glsl */ `
uniform vec3 uWell; // projected centre and lens strength
uniform vec4 uMind; // physical viewport, music beat, rift position

// 1 on the retro (green) side of the rift.
float mindRetro(vec2 uv) {
  return 1.0-smoothstep(-0.09,0.09,uv.x-uMind.w);
}

// Sky position of the screen point uv (0..1), before the fold at the horizon.
vec2 mindPlane(vec2 uv, float aspect) {
  vec2 p = (uv-0.5)*vec2(aspect,1.0);
  if (uWell.z > 0.0) {
    vec2 d = (uv-uWell.xy)*vec2(aspect,1.0);
    p += (0.32*vec2(-d.y,d.x)-0.66*d)*uWell.z*exp(-dot(d,d)*19.0);
  }
  return p;
}

// The Milky Way bends into a pair of opposed horizons in the duet.
// Its smooth layers: the start of renderMind's sum.
vec3 renderMindSoft(vec2 uv) {
  float aspect = uMind.x/uMind.y;
  float t = uTime;
  float retro = mindRetro(uv);
  vec2 p = mindPlane(uv, aspect);
  p.y = abs(p.y);
  vec3 emerald = vec3(0.18,1.0,0.56);
  vec3 ice = vec3(0.22,0.82,1.0);
  vec3 ink = vec3(0.007,0.012,0.045);
  vec3 tint = mix(ice,emerald,retro);

  vec2 drift = p+vec2(t*0.009,0.0);
  float haze = fbm(drift*vec2(2.4,4.0)+vec2(0.0,t*0.022));
  float clouds = fbm(drift*vec2(5.0,9.0)+haze*2.7);
  float belt = p.y-0.22-0.14*sin(p.x*3.1+0.09*t)-0.34*(haze-0.5);
  float veil = exp(-abs(belt)*7.0);
  vec3 fog = mix(vec3(0.38,0.21,0.92),vec3(0.02,0.53,0.48),retro);
  vec3 col = ink + fog*(0.14+veil*1.42)*clouds*clouds;
  col += tint*veil*pow(clouds,3.0)*0.88;
  return col;
}
`;

// Full-size pass (needs MIND_SKY_COMMON, tSkySoft, uSkySoft and renderEra2PCB).
export const MIND_SKY = /* glsl */ `
float mindStars(vec2 p, float t, float scale) {
  vec2 id = floor(p*scale);
  float h = hash12(id);
  // Unlit cells (the smoothstep below is zero): skip the rest.
  if (h <= 0.55) return 0.0;
  vec2 d = fract(p*scale)-0.15-0.7*vec2(hash12(id+9.1),hash12(id-1.6));
  float r = length(d);
  float light = 1.0-smoothstep(0.0,scale/uMind.y+0.026,r);
  if (h>0.97) {
    light += 0.38*exp(-r*10.0)+0.62*exp(-min(abs(d.x),abs(d.y))*135.0-r*8.0);
  }
  return light*smoothstep(0.55,1.0,h)*(0.72+0.28*sin(t*1.6+213.0*h));
}

float mindLine(float d, float px) {
  return 1.0-smoothstep(px*0.5,px*0.5+1.0,abs(d)*uMind.y);
}

vec3 renderMind() {
  vec2 uv = gl_FragCoord.xy / uMind.xy;
  float aspect = uMind.x/uMind.y;
  float b = uMind.z;
  float t = uTime;
  float retro = mindRetro(uv);
  float glass = smoothstep(40.2,42.4,b)*(1.0-smoothstep(54.8,57.2,b));
  float gravity = smoothstep(67.0,70.0,b)*(1.0-smoothstep(115.0,118.0,b));
  float sprint = smoothstep(116.0,120.0,b);
  float origin = smoothstep(127.0,132.5,b);
  vec2 p = mindPlane(uv, aspect);
  // Reveal the reflection from the horizon without stretching stars through it.
  float lower = 1.0-step(0.0,p.y);
  p.y = abs(p.y);
  vec3 emerald = vec3(0.18,1.0,0.56);
  vec3 ice = vec3(0.22,0.82,1.0);
  vec3 gold = vec3(1.0,0.68,0.25);
  vec3 rose = vec3(1.0,0.34,0.61);
  vec3 ink = vec3(0.007,0.012,0.045);
  vec3 tint = mix(ice,emerald,retro);
  vec3 era = uSymEra < 2.5 ? gold : uSymEra < 3.5 ? ice : rose;
  vec3 accent = mix(mix(ice,emerald,uQuantumRetro),era,uSymBlend);

  // The smooth Milky Way, from the reduced-size pass when it ran this frame.
  vec2 drift = p+vec2(t*0.009,0.0);
  vec3 col = uSkySoft > 0.5 ? texture2D(tSkySoft, uv).rgb : renderMindSoft(uv);
  col += (tint+0.42)*(0.54*mindStars(drift*0.44,t,66.0)+0.32*mindStars(drift,t,86.0));
  // Phosphor traces on the green side, becoming printed tracks in the chip memory.
  // (Both terms scale with retro, exactly zero past the rift's soft edge.)
  if (retro > 0.0) {
    vec2 grid = abs(fract(drift*14.0)-0.5);
    float fine = 1.0-smoothstep(0.0,0.023,min(grid.x,grid.y));
    col += emerald*fine*retro*0.065;
    float trace = p.y-0.22-0.052*sin(11.0*p.x+t*0.66)-0.026*sin(p.x*23.0-t);
    col += emerald*retro*(mindLine(trace,0.65)*0.25+0.09*exp(-abs(trace)*57.0));
  }
  if (uSymEra<2.5 && uSymBlend>0.0) {
    col += renderEra2PCB(vUv)*uSymBlend*1.28;
  }

  // A single, articulated luminous instrument. The square and the circle
  // exchange contours when SHIFT changes reality.
  // Gone from beat 70 on, and from the reflection outside the glass phrase: dial is then exactly zero and the
  // composite below leaves col unchanged, so the whole instrument is skipped.
  float dial = (1.0-smoothstep(67.0,70.0,b))*mix(1.0,glass,lower);
  if (dial > 0.0) {
    vec2 q = p-vec2(min(0.19*aspect,0.39),mix(0.20,0.035,gravity)+glass*0.046);
    float r = length(q);
    float a = atan(q.y,q.x+0.00001);
    float square = max(abs(q.x),abs(q.y));
    float radius = 0.151+0.012*glass+0.008*uBass;
    float d = mix(r,square*1.07,0.72*uQuantumRetro*(1.0-glass))-radius;
    float angle = a+0.14*t;
    float spokes = pow(0.5+0.5*cos(64.0*angle),7.0);
    float moss = valueNoise(vec2(cos(a),sin(a))*32.0+vec2(r*6.0,t*0.2));
    float lens = 1.0-smoothstep(0.0,0.005,d);
    // Keep the first mid-air relay and the playable iris visually dominant.
    dial *= 1.0-0.65*smoothstep(14.2,15.8,b)*(1.0-smoothstep(18.0,19.5,b));
    dial *= 1.0-0.48*smoothstep(49.0,50.2,b)*(1.0-smoothstep(52.2,53.0,b));
    vec3 wheel = (ink*0.58+accent*0.08*moss)*lens;
    float whirl = cos(16.0*a-2.0*t+log(max(0.01,r))*11.0);
    wheel += accent*exp(-abs(d)*24.0)*(0.19+0.22*moss+0.11*whirl);
    wheel += (accent+0.18)*(mindLine(d,1.15)*0.72+exp(-abs(d)*145.0)*0.36);
    wheel += gold*(mindLine(d-0.022,0.65)*0.5+spokes*mindLine(d-0.014,5.0)*0.47);
    wheel += accent*mindLine(d+0.009,0.6)*0.48;
    // Radial iris fibres, narrowing to the pixel at the centre.
    float iris = smoothstep(0.036,0.05,r)*(1.0-smoothstep(0.12,0.15,r));
    wheel += mix(accent,rose,glass)*iris*(0.06+0.31*glass)*(0.3+moss+whirl*0.22);
    wheel += (gold+0.25)*(0.7*mindLine(r-0.039,0.9)+0.52*exp(-r*35.0));
    wheel += accent*0.9*mindLine(square-0.011,1.2);
    for(int i=0;i<3;i++) {
      float k = float(i);
      float tilt = (k-1.0)*0.82+0.11*cos(t*0.38+k);
      vec2 v = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q;
      float phase = t*(0.44-0.35*k)+k*2.07;
      float orbit = length(v*vec2(1.0,2.4))-0.266;
      vec2 star = v-vec2(cos(phase),sin(phase)/2.4)*0.266;
      vec3 wire = mix(accent,gold,0.34*k);
      wheel += wire*mindLine(orbit,0.52)*(0.36-0.26*lens*step(0.0,v.y));
      wheel += (wire+0.26)*(mindLine(length(star),3.0)+0.65*exp(-length(star)*94.0));
    }
    col = col*(1.0-0.84*lens*dial)+wheel*dial;
  }

  p.y *= 1.0-2.0*lower;
  // Gravity opens the pinhole into an infinity knot. The lit strand
  // follows the pull toward either rail, and winds down before Overclock.
  float voidK = smoothstep(88.0,92.0,b)*(1.0-smoothstep(110.0,115.0,b));
  if (voidK>0.0) {
    vec2 polar = p-vec2(0.12,0.0);
    float rad = length(polar);
    float az = atan(polar.y,polar.x+0.0001);
    float curl = az+rad*1.9+t*0.15;
    float dust = valueNoise(vec2(110.0*curl,rad*8.0-2.0*t));
    col = mix(col,col*vec3(0.72,0.58,0.94)+vec3(0.53,0.33,0.85)*pow(dust,6.0)*rad,voidK);
  }
  if (gravity>0.0) {
    vec2 v = (p-vec2(min(0.10*aspect,0.20),0.035))*max(1.0,1.10/aspect);
    for(int i=0;i<3;i++) {
      float k = float(i)-1.0;
      vec2 z = v*vec2(1.0,1.28)+vec2(0.0,k*0.022*sin(v.x*12.0+t));
      float side = sign(z.x);
      float rr = length(z);
      float theta = atan(z.y,z.x+0.00001);
      float band = abs(rr*rr-(0.151+0.012*k)*cos(2.0*theta));
      float spark = pow(0.5+0.5*cos(11.0*theta-side*t*1.8),6.0);
      vec3 thread = mix(emerald,ice,smoothstep(-0.06,0.06,z.y));
      float lift = mix(1.0-uQuantumRetro,uQuantumRetro,step(z.y,0.0));
      col += gravity*(1.0-0.90*voidK)*thread*(0.10+0.15*lift+0.16*spark)*
        (exp(-band*61.0)+mindLine(band,0.65));
    }
  }

  // Rays converge toward the real, world-space cathedral, then yield to its rings.
  // Both terms scale with sprint, exactly zero up to beat 116.
  if (sprint > 0.0) {
    vec2 v = p-vec2(min(0.32*aspect,0.58),0.04);
    float radial = length(v);
    float streak = valueNoise(vec2(atan(v.y,v.x+0.0001)*160.0,radial*5.0-t*2.0));
    col += mix(accent,gold,streak)*sprint*pow(streak,5.0)*0.47*exp(-radial*1.6);
    col += gold*exp(-radial*5.0)*sprint*0.31;
  }
  return col*(1.0-0.67*origin)*(1.0-0.78*smoothstep(0.0,0.17,-p.y)*(1.0-max(gravity,glass)));
}
`;
