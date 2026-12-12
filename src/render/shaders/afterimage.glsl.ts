// The waterline is the projection of the playable glass. In the first phrase the
// lower sky is only a reflection. As the recording plays back it becomes a second
// firmament, and at zero delay both eclipses open into the same diffraction pattern.
export const AFTERIMAGE_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec2 uSize;
uniform vec2 uHorizon;
uniform float uRoll;
uniform float uBeat;
uniform float uMotion;
uniform float uPulse;

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.0),f.x), f.y);
}

float mist(vec2 p) {
  float n = 0.0, weight = 0.53;
  for (int i=0; i<5; ++i) {
    n += weight * noise(p);
    p = mat2(1.72,1.21,-1.21,1.72)*p + 13.6;
    weight *= 0.49;
  }
  return n;
}

float stars(vec2 p, float t, float scale) {
  vec2 id = floor(p*scale);
  float seed = hash(id);
  vec2 s = (fract(p*scale)-0.18-vec2(hash(id+6.5), hash(id+17.9))*0.64);
  float size = 0.014 + seed * 0.025;
  float spark = 1.0-smoothstep(0.0,size+scale/uSize.y,length(s));
  if (seed > 0.97) {
    spark += 0.42*exp(-16.0*length(s)) + 0.46*exp(-180.0*min(abs(s.x),abs(s.y))-9.0*length(s));
  }
  return spark * smoothstep(0.65,1.0,seed) * (0.72+0.28*sin(t*1.6+seed*217.0));
}

float line(float d, float w) {
  return 1.0-smoothstep(w, w+1.25/uSize.y, abs(d));
}

void main() {
  vec2 p = (gl_FragCoord.xy-uHorizon)/uSize.y;
  float c = cos(uRoll), s = sin(uRoll);
  p = mat2(c,s,-s,c)*p;
  float t = uBeat*uMotion;
  float twin = 1.0-step(0.0,p.y);
  float answer = smoothstep(20.0,24.0,uBeat);
  float unionK = smoothstep(56.5,61.0,uBeat);
  float bloom = smoothstep(68.0,76.0,uBeat);
  float blank = smoothstep(98.0,103.6,uBeat);
  float ripple = twin*(1.0-answer*0.97);
  float water = abs(p.y);
  float chop = noise(vec2(p.x*17.0,water*340.0-t*0.5)) - 0.5;
  p.y = water;
  p += ripple * vec2(chop * (0.016+water*0.16),0.012*chop);
  vec3 mint = vec3(0.15,0.96,0.91);
  vec3 rose = vec3(1.0,0.32,0.61);
  vec3 amber = vec3(1.0,0.66,0.26);
  vec3 ink = vec3(0.011,0.016,0.058);
  vec3 tint = mix(mint,rose,twin*answer);
  vec3 fire = mix(amber,tint,0.22+0.62*answer);
  float slide = min(0.19,0.19*uSize.x/uSize.y)*(1.0-unionK) * (1.0-2.0*twin*answer);
  vec2 q = p-vec2(slide, mix(0.264,0.0,unionK));
  float r = length(q);
  float a = atan(q.y,q.x+0.00001);
  float radius = mix(0.153,0.237,unionK) + 0.004*uPulse;
  float d = r-radius;

  // Backlit curtains. The same eddies at three depths advect past the distant stars.
  vec2 sky = p+vec2(t*0.006,0.0);
  float g = mist(sky*vec2(3.0,5.0)+vec2(0.0,t*0.024));
  float n = mist(sky*vec2(5.0,10.0)+g*2.7);
  float edge = 0.23 + 0.085*sin(p.x*5.0+t*0.07)+0.23*(g-0.5);
  float ribbon = p.y-edge;
  float plume = exp(-abs(ribbon)*7.0);
  vec3 col = ink + vec3(0.17,0.08,0.39)*n*n*(0.55+plume*1.94);
  col += tint * plume * pow(n,3.0)*0.84;
  float striae = noise(vec2(sky.x*155.0+g*35.0,p.y*3.0));
  col += tint * exp(-abs(ribbon)*19.0) * (0.035+0.065*striae);
  col += (0.6+0.4*tint)*(stars(sky*0.35,t,36.0)*0.62+stars(sky,t,82.0)*0.37);

  // Backlit streamers drift at different depths above the two horizons.
  float sweep = p.x*5.0 + 0.044*t;
  float bend = 0.045*sin(sweep*1.55+g*1.7)+0.029*cos(sweep*0.55+0.07*t);
  float veilY = p.y-0.18-bend;
  float strength = smoothstep(0.15,0.44,abs(q.x))*(0.52+0.48*sin(sweep+g));
  float strands = noise(vec2(p.x*92.0+veilY*11.0+2.4*g,0.12*t));
  vec3 silk = mix(tint, vec3(0.54,0.40,1.0),smoothstep(-0.02,0.11,veilY));
  float curtain = exp(-abs(veilY)*9.0) * smoothstep(-0.012,0.02,veilY);
  col += strength*silk*(curtain*(0.11+0.19*strands) + 0.12*exp(-abs(veilY)*140.0));
  col += strength*fire*0.14*exp(-abs(veilY-0.026*sin(7.0*p.x+0.05*t))*160.0);
  // A low plane of light scattered by the sea, with small parallax glints.
  float fog = exp(-water*16.0);
  float glint = noise(vec2(p.x*25.0+t*0.45,water*420.0-t*0.75));
  col += fog*(0.15+0.85*pow(glint,4.0))*mix(tint,fire,0.58);
  col += tint*stars(vec2(p.x+t*0.028,p.y),t,22.0)*0.45;

  // The occluded sun and its two orbital traces.
  float fringe = noise(vec2(a*47.0,r*7.0-t*0.6));
  float flare = 0.5+0.5*cos(a-1.6+t*0.09);
  col += fire*exp(-abs(d)*14.0)*(0.17+0.16*fringe+0.26*flare);
  col += fire*exp(-abs(d)*76.0)*(0.32+0.27*flare);
  // Faint spiral refraction at the dark limb. The two halves rotate in
  // opposite directions until they meet in the centre at zero delay.
  float turn = a+0.045*t+2.3*r/radius;
  float swirl = noise(vec2(cos(turn),sin(turn))*r*34.0+g);
  float limb = smoothstep(0.26,1.0,r/radius);
  vec3 shadow = ink*0.58 + limb*limb*mix(vec3(0.22,0.12,0.46),tint,0.45)
    * (0.06+0.21*swirl+0.18*pow(0.5+0.5*sin(turn*5.0+r*28.0),4.0));
  col = mix(shadow, col, smoothstep(-0.002,0.003,d));
  col += (fire+vec3(0.24))*line(d,0.0012)*(0.46+0.49*flare);
  col += fire*line(d+0.008,0.0002)*0.14;
  // The brightest contact point crawls around the limb like a diamond ring.
  float bearing = 2.45 + 0.032*t;
  vec2 spot = q - radius*vec2(cos(bearing),sin(bearing));
  float star = exp(-length(spot)*145.0);
  float streak = exp(-abs(spot.y)*490.0-abs(spot.x)*11.0);
  col += (fire+0.36)*((1.45+0.6*uPulse)*star+0.23*streak);
  col += fire*exp(-abs(d)*31.0)*smoothstep(0.35,1.0,fringe)*0.22;
  float ticks = pow(0.5+0.5*cos(a*128.0+t*0.4),14.0);
  col += tint*(line(d-0.022,0.0002)*0.22 + ticks*0.32*line(d-0.028,0.003));
  for (int i=0; i<2; ++i) {
    float k = float(i);
    float tilt = (0.5-k)*0.93+sin(t*0.04)*0.12;
    vec2 v = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q;
    float axis = radius*(1.92+k*0.38);
    float dist = length(v*vec2(1.0,3.9))-axis;
    float front = smoothstep(-0.005,0.005,d) + (1.0-step(0.0,v.y))*0.5;
    col += mix(tint,fire,k)*line(dist,0.0009)*0.31*front;
    float ph = t*(0.12-0.21*k) + 2.45*k;
    float moon = length(v-axis*vec2(cos(ph),0.2564*sin(ph)));
    col += (fire+0.25)*(line(moon,0.0045)+0.44*exp(-moon*94.0));
  }

  // At the double slit, fine nested caustics grow out of the empty disc. Their
  // radial scale is logarithmic so the centre seems to recede without a cut.
  if (bloom > 0.0) {
    float lr = log(max(r,0.006));
    float lobe = cos(12.0*a + 1.8*sin(lr*3.0+t*0.14));
    float rings = lr*4.8-t*0.36+lobe*0.95;
    float petals = abs(sin(rings));
    float filigree = pow(1.0-petals,6.0)+0.24*pow(0.5+0.5*lobe,5.0);
    float mask = smoothstep(0.075,0.27,r) * (1.0-smoothstep(0.42,0.96,r));
    col += bloom*mask*filigree*mix(tint,amber,0.5+0.5*sin(rings*0.5))*0.43;
    // A second, finer family of standing waves passes through the shadow.
    float fold = 0.5+0.5*cos(16.0*a+t*0.11);
    float rosette = 0.128+0.055*fold+0.012*cos(32.0*a-t*0.26);
    float arc = abs(r-rosette);
    col += bloom*(0.46*line(arc,0.0007)+0.20*exp(-arc*90.0))*mix(amber,tint,fold);
    col += bloom*tint*line(r-0.105,0.0007)*0.3;
  }

  col *= (1.0-ripple*(0.44+0.36*chop));
  col *= mix(0.33,1.0,smoothstep(0.0,0.22,water));
  col += tint*exp(-water*35.0)*(0.09+0.08*n);
  // A single P31 pixel survives the retrace.
  vec2 pixel = p-vec2(0.0,0.225*(1.0-smoothstep(103.8,105.65,uBeat)));
  float sq = max(abs(pixel.x),abs(pixel.y));
  vec3 phosphor = vec3(0.26,1.0,0.48);
  col = mix(col,ink*0.35+phosphor*(line(sq,0.012)+0.28*exp(-length(pixel)*21.0)),blank);
  gl_FragColor = vec4(col,1.0);
}
`;

// A narrow strip in world space. The silver core sits at y=0 all the way
// through the camera roll. Reflections, runnels and beat marks move with it.
export const WATER_VERTEX = /* glsl */ `
varying vec2 vWorld;
void main(){
  vWorld = (modelMatrix*vec4(position,1.0)).xy;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);
}
`;

export const WATER_FRAGMENT = /* glsl */ `
varying vec2 vWorld;
uniform float uTime;
uniform float uPulse;
uniform vec3 uLights;
uniform float uBeatWidth;

void main(){
  vec2 p = vWorld;
  float x = p.x;
  float y = abs(p.y);
  float aa = max(fwidth(p.y),0.002);
  float aim = abs(x-uLights.x);
  float crest = p.y > 0.0 ? uLights.y : uLights.z;
  vec3 ice = vec3(0.24,0.96,1.0);
  vec3 rose = vec3(1.0,0.32,0.60);
  vec3 tint = mix(rose,ice,smoothstep(-0.06,0.06,p.y));
  float onBeat = abs(fract((x-0.5)/uBeatWidth+0.5)-0.5)*uBeatWidth;
  float reflection = exp(-aim*1.25-crest*0.56);
  float rake = p.y*155.0+sin(p.y*75.0+uTime*1.45)*2.1;
  float flecks = max(0.0,cos(rake+0.87*x)*cos(rake*0.7-x*0.48-uTime*2.0));
  float mist = exp(-y*3.8);
  float film = 0.052 + 0.022*sin(x*2.4+uTime*2.0)+0.011*cos(x*4.0-uTime);
  float blue = exp(-abs(y-film)*33.0);
  float silver = (1.0-smoothstep(0.003,0.03+aa,y))*0.89;
  vec3 color = tint*(mist*(0.11+0.16*flecks+reflection*0.60)+blue*0.32);
  color += vec3(0.78,0.98,1.0)*silver;
  color += vec3(0.97,0.81,0.55)*exp(-onBeat*8.0-y*13.0)*(0.53+0.41*uPulse);
  color += tint*exp(-abs(onBeat+1.4*y-0.24)*31.0)*0.46;
  gl_FragColor = vec4(color,1.0);
}
`;
