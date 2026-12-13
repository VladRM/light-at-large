// The waterline is the projection of the playable glass. In the first phrase the
// lower sky is only a reflection. As the recording plays back it becomes a second
// firmament, and at zero delay both eclipses open into the same diffraction pattern.
//
// The sky is shaded in two screen-space passes that together reproduce one full-resolution shader:
// - AFTERIMAGE_SOFT_FRAGMENT runs at reduced size (AFTERIMAGE_SOFT_SCALE) into two targets: everything smooth (the
//   fbm mist, curtains, streamer bodies, wide glows, the disc's shadow, the bloom filigree). It is evaluated at the
//   undistorted folded position; the crisp pass applies the water's ripple by where it samples it.
// - AFTERIMAGE_CRISP_FRAGMENT runs at full size on the world sky plane: every term narrower than a few pixels (strokes,
//   point and edge highlights, the stars, the glints, the disc edge) and the non-additive steps, so the composite
//   follows the original order exactly.
// Both work in canvas pixels (uSize, uHorizon) and share the code below, so features line up.
const AFTERIMAGE_COMMON = /* glsl */ `
precision highp float;
uniform vec2 uSize;
uniform vec2 uHorizon;
uniform float uRoll;
uniform float uBeat;
uniform float uMotion;
uniform float uPulse;
uniform vec2 uSoftSize;

const vec3 MINT = vec3(0.15,0.96,0.91);
const vec3 ROSE = vec3(1.0,0.32,0.61);
const vec3 AMBER = vec3(1.0,0.66,0.26);
const vec3 INK = vec3(0.011,0.016,0.058);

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

float line(float d, float w) {
  return 1.0-smoothstep(w, w+1.25/uSize.y, abs(d));
}

// Per-pixel frame state, filled by setup().
float t, twin, answer, unionK, bloom, blank, ripple, water, radius;
vec3 tint, fire;

// Position relative to the horizon, in canvas heights, rolled with the camera (y < 0: the lower sky).
vec2 horizonSpace(vec2 frag) {
  vec2 p = (frag-uHorizon)/uSize.y;
  float c = cos(uRoll), s = sin(uRoll);
  return mat2(c,s,-s,c)*p;
}

// Inverse of horizonSpace: canvas pixels of a horizon-space position.
vec2 canvasSpace(vec2 p) {
  float c = cos(uRoll), s = sin(uRoll);
  return uHorizon + mat2(c,-s,s,c)*p*uSize.y;
}

void setup(vec2 p0) {
  t = uBeat*uMotion;
  twin = 1.0-step(0.0,p0.y);
  answer = smoothstep(20.0,24.0,uBeat);
  unionK = smoothstep(56.5,61.0,uBeat);
  bloom = smoothstep(68.0,76.0,uBeat);
  blank = smoothstep(98.0,103.6,uBeat);
  ripple = twin*(1.0-answer*0.97);
  water = abs(p0.y);
  tint = mix(MINT,ROSE,twin*answer);
  fire = mix(AMBER,tint,0.22+0.62*answer);
  radius = mix(0.153,0.237,unionK) + 0.004*uPulse;
}

// The eclipse's frame: p relative to the disc centre (needs setup()).
vec2 discSpace(vec2 p) {
  float slide = min(0.19,0.19*uSize.x/uSize.y)*(1.0-unionK) * (1.0-2.0*twin*answer);
  return p-vec2(slide, mix(0.264,0.0,unionK));
}

// Backlit streamers: returns their height veilY above the centre line and their strength (g: the large mist).
float veil(vec2 p, vec2 q, float g, out float strength) {
  float sweep = p.x*5.0 + 0.044*t;
  float bend = 0.045*sin(sweep*1.55+g*1.7)+0.029*cos(sweep*0.55+0.07*t);
  strength = smoothstep(0.15,0.44,abs(q.x))*(0.52+0.48*sin(sweep+g));
  return p.y-0.18-bend;
}

vec3 silk(float veilY) {
  return mix(tint, vec3(0.54,0.40,1.0),smoothstep(-0.02,0.11,veilY));
}
`;

/**
 * Soft pass, at reduced size into two targets (GLSL3, two outputs):
 *   outOutside.rgb = soft terms seen outside the disc (before and after its edge mix), .a = g (the large mist);
 *   outInside.rgb  = the disc's shadow + the soft terms added after the edge mix, .a = n (the fine mist).
 * The crisp pass rebuilds mix(shadow, soft+crisp, edge) + after-terms from these exactly (see there).
 */
export const AFTERIMAGE_SOFT_FRAGMENT = /* glsl */ `
${AFTERIMAGE_COMMON}
layout(location = 0) out highp vec4 outOutside;
layout(location = 1) out highp vec4 outInside;

float mist(vec2 p) {
  float n = 0.0, weight = 0.53;
  for (int i=0; i<5; ++i) {
    n += weight * noise(p);
    p = mat2(1.72,1.21,-1.21,1.72)*p + 13.6;
    weight *= 0.49;
  }
  return n;
}

void main() {
  // Each texel stands for the canvas pixel at its centre.
  vec2 p0 = horizonSpace(gl_FragCoord.xy*uSize/uSoftSize);
  setup(p0);
  // The retrace has replaced the whole sky: the crisp pass doesn't read these.
  if (blank >= 1.0) {
    outOutside = vec4(0.0);
    outInside = vec4(0.0);
    return;
  }
  // Undistorted: the crisp pass looks this up where the ripple displaced its pixel.
  vec2 p = vec2(p0.x, water);
  vec2 q = discSpace(p);
  float r = length(q);
  float a = atan(q.y,q.x+0.00001);
  float d = r-radius;

  // Backlit curtains. The same eddies at three depths advect past the distant stars.
  vec2 sky = p+vec2(t*0.006,0.0);
  float g = mist(sky*vec2(3.0,5.0)+vec2(0.0,t*0.024));
  float n = mist(sky*vec2(5.0,10.0)+g*2.7);
  float edge = 0.23 + 0.085*sin(p.x*5.0+t*0.07)+0.23*(g-0.5);
  float ribbon = p.y-edge;
  float plume = exp(-abs(ribbon)*7.0);
  vec3 col = INK + vec3(0.17,0.08,0.39)*n*n*(0.55+plume*1.94);
  col += tint * plume * pow(n,3.0)*0.84;
  float striae = noise(vec2(sky.x*155.0+g*35.0,p.y*3.0));
  col += tint * exp(-abs(ribbon)*19.0) * (0.035+0.065*striae);

  // The bodies of the streamers (their bright edges are crisp).
  float strength;
  float veilY = veil(p, q, g, strength);
  float strands = noise(vec2(p.x*92.0+veilY*11.0+2.4*g,0.12*t));
  float curtain = exp(-abs(veilY)*9.0) * smoothstep(-0.012,0.02,veilY);
  col += strength*silk(veilY)*curtain*(0.11+0.19*strands);

  // The occluded sun's wide corona.
  float fringe = noise(vec2(a*47.0,r*7.0-t*0.6));
  float flare = 0.5+0.5*cos(a-1.6+t*0.09);
  col += fire*exp(-abs(d)*14.0)*(0.17+0.16*fringe+0.26*flare);
  // Faint spiral refraction at the dark limb. The two halves rotate in
  // opposite directions until they meet in the centre at zero delay.
  float turn = a+0.045*t+2.3*r/radius;
  float swirl = noise(vec2(cos(turn),sin(turn))*r*34.0+g);
  float limb = smoothstep(0.26,1.0,r/radius);
  vec3 shadow = INK*0.58 + limb*limb*mix(vec3(0.22,0.12,0.46),tint,0.45)
    * (0.06+0.21*swirl+0.18*pow(0.5+0.5*sin(turn*5.0+r*28.0),4.0));

  // Added after the disc's edge mix, on both sides of it.
  vec3 after = fire*exp(-abs(d)*31.0)*smoothstep(0.35,1.0,fringe)*0.22;
  // At the double slit, fine nested caustics grow out of the empty disc. Their
  // radial scale is logarithmic so the centre seems to recede without a cut.
  if (bloom > 0.0) {
    float lr = log(max(r,0.006));
    float lobe = cos(12.0*a + 1.8*sin(lr*3.0+t*0.14));
    float rings = lr*4.8-t*0.36+lobe*0.95;
    float petals = abs(sin(rings));
    float filigree = pow(1.0-petals,6.0)+0.24*pow(0.5+0.5*lobe,5.0);
    float mask = smoothstep(0.075,0.27,r) * (1.0-smoothstep(0.42,0.96,r));
    after += bloom*mask*filigree*mix(tint,AMBER,0.5+0.5*sin(rings*0.5))*0.43;
  }

  outOutside = vec4(col+after, g);
  outInside = vec4(shadow+after, n);
}
`;

/**
 * Crisp pass, full size, drawn by the world sky plane (gl_FragCoord in canvas pixels). With O/I the soft targets'
 * colours (O = soft-before + soft-after, I = shadow + soft-after) and e the disc edge, the original
 *   mix(shadow, softBefore + crispBefore, e) + softAfter + crispAfter
 * equals mix(I, O + crispBefore, e) + crispAfter; the ripple and shore multiplies, the shore tint and the retrace
 * follow at full resolution as before.
 */
export const AFTERIMAGE_CRISP_FRAGMENT = /* glsl */ `
${AFTERIMAGE_COMMON}
uniform sampler2D tSoftOutside;
uniform sampler2D tSoftInside;

float stars(vec2 p, float time, float scale) {
  vec2 id = floor(p*scale);
  float seed = hash(id);
  // Unlit cells (the smoothstep below is zero): skip the rest.
  if (seed <= 0.65) return 0.0;
  vec2 s = (fract(p*scale)-0.18-vec2(hash(id+6.5), hash(id+17.9))*0.64);
  float size = 0.014 + seed * 0.025;
  float spark = 1.0-smoothstep(0.0,size+scale/uSize.y,length(s));
  if (seed > 0.97) {
    spark += 0.42*exp(-16.0*length(s)) + 0.46*exp(-180.0*min(abs(s.x),abs(s.y))-9.0*length(s));
  }
  return spark * smoothstep(0.65,1.0,seed) * (0.72+0.28*sin(time*1.6+seed*217.0));
}

// A single P31 pixel survives the retrace.
vec3 retrace(vec2 p) {
  vec2 pixel = p-vec2(0.0,0.225*(1.0-smoothstep(103.8,105.65,uBeat)));
  float sq = max(abs(pixel.x),abs(pixel.y));
  vec3 phosphor = vec3(0.26,1.0,0.48);
  return INK*0.35+phosphor*(line(sq,0.012)+0.28*exp(-length(pixel)*21.0));
}

void main() {
  vec2 p0 = horizonSpace(gl_FragCoord.xy);
  setup(p0);
  float chop = noise(vec2(p0.x*17.0,water*340.0-t*0.5)) - 0.5;
  vec2 p = vec2(p0.x, water);
  p += ripple * vec2(chop * (0.016+water*0.16),0.012*chop);
  if (blank >= 1.0) {
    gl_FragColor = vec4(retrace(p),1.0);
    return;
  }

  // The soft sky where the ripple moved this pixel, on its own side of the horizon and far enough from it
  // (1.6 soft texels) that the bilinear footprint doesn't reach across: the two skies differ there.
  vec2 look = vec2(p.x, max(p.y, 1.6/uSoftSize.y));
  vec2 uv = canvasSpace(vec2(look.x, twin > 0.5 ? -look.y : look.y))/uSize;
  vec4 outside = texture2D(tSoftOutside, uv);
  vec4 inside = texture2D(tSoftInside, uv);
  float g = outside.a;
  float n = inside.a;

  vec2 q = discSpace(p);
  float r = length(q);
  float a = atan(q.y,q.x+0.00001);
  float d = r-radius;
  float flare = 0.5+0.5*cos(a-1.6+t*0.09);
  vec2 sky = p+vec2(t*0.006,0.0);

  // Crisp terms under the disc's edge mix, in the original order.
  vec3 before = (0.6+0.4*tint)*(stars(sky*0.35,t,36.0)*0.62+stars(sky,t,82.0)*0.37);
  float strength;
  float veilY = veil(p, q, g, strength);
  before += strength*silk(veilY)*0.12*exp(-abs(veilY)*140.0);
  before += strength*fire*0.14*exp(-abs(veilY-0.026*sin(7.0*p.x+0.05*t))*160.0);
  // A low plane of light scattered by the sea, with small parallax glints.
  float fog = exp(-water*16.0);
  float glint = noise(vec2(p.x*25.0+t*0.45,water*420.0-t*0.75));
  before += fog*(0.15+0.85*pow(glint,4.0))*mix(tint,fire,0.58);
  before += tint*stars(vec2(p.x+t*0.028,p.y),t,22.0)*0.45;
  before += fire*exp(-abs(d)*76.0)*(0.32+0.27*flare);

  vec3 col = mix(inside.rgb, outside.rgb+before, smoothstep(-0.002,0.003,d));
  col += (fire+vec3(0.24))*line(d,0.0012)*(0.46+0.49*flare);
  col += fire*line(d+0.008,0.0002)*0.14;
  // The brightest contact point crawls around the limb like a diamond ring.
  float bearing = 2.45 + 0.032*t;
  vec2 spot = q - radius*vec2(cos(bearing),sin(bearing));
  float star = exp(-length(spot)*145.0);
  float streak = exp(-abs(spot.y)*490.0-abs(spot.x)*11.0);
  col += (fire+0.36)*((1.45+0.6*uPulse)*star+0.23*streak);
  float ticks = pow(0.5+0.5*cos(a*128.0+t*0.4),14.0);
  col += tint*(line(d-0.022,0.0002)*0.22 + ticks*0.32*line(d-0.028,0.003));
  // The two orbital traces.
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
  if (bloom > 0.0) {
    // A second, finer family of standing waves passes through the shadow.
    float fold = 0.5+0.5*cos(16.0*a+t*0.11);
    float rosette = 0.128+0.055*fold+0.012*cos(32.0*a-t*0.26);
    float arc = abs(r-rosette);
    col += bloom*(0.46*line(arc,0.0007)+0.20*exp(-arc*90.0))*mix(AMBER,tint,fold);
    col += bloom*tint*line(r-0.105,0.0007)*0.3;
  }

  col *= (1.0-ripple*(0.44+0.36*chop));
  col *= mix(0.33,1.0,smoothstep(0.0,0.22,water));
  col += tint*exp(-water*35.0)*(0.09+0.08*n);
  col = mix(col,retrace(p),blank);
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
