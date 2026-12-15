import type { EraId } from '../../core/types';
import { assertEraChain, CHIP_GRID, CRT_GRID, ERA } from '../eraRender';
import { HASH_GLSL } from './noise.glsl';

/**
 * The composite's main() picks the era look with an if/else chain on uEra, one era per step in id order, each step
 * at a `uEra < N.5` threshold (Palimpsest, the last id, is tested first as `uEra > N - 0.5`). The thresholds below are
 * generated from the ERA ids; adding an era without its own branch fails here at startup (and at compile time).
 */
assertEraChain(
  [ERA.afterimage, ERA.crt, ERA.chip, ERA.voodoo, ERA.retina, ERA.cosmos, ERA.mind, ERA.palimpsest],
  'postComposite'
);

/** GLSL float literal, e.g. 1 -> "1.0", 4.5 -> "4.5". */
const glf = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
/** `uEra < id + 0.5`: this era or any lower id. */
const below = (id: EraId): string => `uEra < ${glf(id + 0.5)}`;
/** `uEra > id - 0.5`: this era or any higher id. */
const above = (id: EraId): string => `uEra > ${glf(id - 0.5)}`;
/** Exactly this era (both thresholds). */
const only = (id: EraId): string => `${above(id)} && ${below(id)}`;

export const POST_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Bright-pass star glow around uv: 16 taps of tScene at 1x and 2.4x radius canvas pixels (uResolution).
 * Shared by the glow pass and the composite (whose Ch V rift crack still needs the CRT's own parameters live).
 */
const GLOW_FUNCTION = /* glsl */ `
vec3 sampleGlow(vec2 uv, float radius, float threshold) {
  vec2 texel = radius / uResolution;
  vec3 acc = vec3(0.0);
  vec2 dirs[8];
  dirs[0] = vec2( 1.0,  0.0);
  dirs[1] = vec2(-1.0,  0.0);
  dirs[2] = vec2( 0.0,  1.0);
  dirs[3] = vec2( 0.0, -1.0);
  dirs[4] = vec2( 0.7,  0.7);
  dirs[5] = vec2(-0.7,  0.7);
  dirs[6] = vec2( 0.7, -0.7);
  dirs[7] = vec2(-0.7, -0.7);

  for (int i = 0; i < 8; i++) {
    vec3 s1 = texture2D(tScene, uv + dirs[i] * texel).rgb;
    vec3 s2 = texture2D(tScene, uv + dirs[i] * texel * 2.4).rgb;
    float l1 = dot(s1, vec3(0.299, 0.587, 0.114));
    float l2 = dot(s2, vec3(0.299, 0.587, 0.114));
    acc += s1 * smoothstep(threshold, threshold + 0.35, l1) * 0.65;
    acc += s2 * smoothstep(threshold, threshold + 0.35, l2) * 0.35;
  }
  return acc * 0.18;
}
`;

/**
 * Glow pass: sampleGlow evaluated at each texel centre of the glow target, with the era's radius / threshold.
 * uGlowParams = (radius in canvas px, luma threshold, output scale: 0.5 when the target is 8-bit so values up to
 * 1.44 fit).
 */
export const GLOW_FRAGMENT = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform sampler2D tScene;
uniform vec2 uResolution;
uniform vec3 uGlowParams;

${GLOW_FUNCTION}

void main() {
  gl_FragColor = vec4(sampleGlow(vUv, uGlowParams.x, uGlowParams.y) * uGlowParams.z, 1.0);
}
`;

export const POST_FRAGMENT = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform sampler2D tScene;
uniform sampler2D tGlow;
// Era 2: the hero drawn at canvas size (PostPipeline heroRt), premultiplied over transparent black.
uniform sampler2D tHero;
uniform float uGlowGain;
uniform vec3 uPhoton;
uniform sampler2D uScope;
uniform vec2 uResolution;
uniform float uTime;
uniform float uEra;
uniform float uBass;
uniform float uProgress;
uniform float uChrono;
uniform float uChronoInfinite;
uniform float uVeilRiftCrack;
uniform vec3 uGravityWell;
uniform vec2 uHorizonDive;
uniform float uFlash;
uniform float uRiftSplitX;
uniform vec4 uQuantumWave;
uniform vec4 uQuantumMeta;
uniform vec4 uFinaleFx;
uniform float uLensFlare;
uniform vec2 uLensFlarePos;
uniform vec3 uLensFlareTint;

${HASH_GLSL.trim()}

float bayer4x4(vec2 pos) {
  int x = int(mod(pos.x, 4.0));
  int y = int(mod(pos.y, 4.0));
  int idx = y * 4 + x;
  if (idx == 0) return 0.0 / 16.0;
  if (idx == 1) return 8.0 / 16.0;
  if (idx == 2) return 2.0 / 16.0;
  if (idx == 3) return 10.0 / 16.0;
  if (idx == 4) return 12.0 / 16.0;
  if (idx == 5) return 4.0 / 16.0;
  if (idx == 6) return 14.0 / 16.0;
  if (idx == 7) return 6.0 / 16.0;
  if (idx == 8) return 3.0 / 16.0;
  if (idx == 9) return 11.0 / 16.0;
  if (idx == 10) return 1.0 / 16.0;
  if (idx == 11) return 9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return 7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

vec2 crtCurve(vec2 uv, float strength) {
  vec2 cc = uv - 0.5;
  float dist = dot(cc, cc) * strength;
  return uv + cc * dist * (1.0 + dist);
}

${GLOW_FUNCTION}

// The per-era glow, computed once per frame by GLOW_FRAGMENT into a small target (half the canvas; the CRT's
// 360x202 phosphor grid in era 1) and read here with one bilinear tap.
vec3 glowTap(vec2 uv) {
  return texture2D(tGlow, uv).rgb * uGlowGain;
}

vec3 shade1974CRT(vec2 uv, float bleed) {
  vec2 cuv = crtCurve(uv, 0.24);
  if (cuv.x < 0.0 || cuv.x > 1.0 || cuv.y < 0.0 || cuv.y > 1.0) {
    return vec3(0.008, 0.015, 0.01);
  }
  vec2 pix = vec2(${glf(CRT_GRID[0])}, ${glf(CRT_GRID[1])}); // CRT_GRID: era 1 renders the world at 2x this, the glow at 1x
  vec2 puv = (floor(cuv * pix) + 0.5) / pix;
  vec3 raw = texture2D(tScene, puv).rgb;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));

  float q = smoothstep(0.075, 0.58, lum);
  vec3 col = mix(vec3(0.008, 0.029, 0.018), vec3(0.19, 0.95, 0.44), q);
  col += vec3(0.68,0.24,0.49)*smoothstep(0.61,0.95,lum);
  // Era 1: the glow target is the 360x202 grid itself, so puv lands on a texel centre (exact). The Ch V rift crack
  // shows this shader inside era 5, whose glow target holds era 5's glow: it keeps the live taps there.
  vec3 halo = ${above(ERA.cosmos)} ? sampleGlow(puv, 3.0, 0.25) : glowTap(puv);
  col += vec3(0.12, 0.65, 0.28) * dot(halo, vec3(0.33)) * 0.5;

  if (${below(ERA.crt)} && ${above(ERA.crt)}) {
    // Etched graticule and a dim secondary trace. The bright white beam
    // remains reserved for the playable surface and the live electron.
    vec2 grid=(cuv-0.5)*vec2(16.0,9.0);
    vec2 d=abs(fract(grid+0.5)-0.5);
    float axes=1.0-smoothstep(0.005,0.023,min(d.x,d.y));
    float cross=1.0-smoothstep(0.065,0.095,max(d.x,d.y));
    float ticks=step(0.87,cos(31.4159*grid.x))*step(abs(cuv.y-0.752),0.008);
    float guide=0.024*axes+0.09*cross*axes+0.10*ticks;
    float x=(cuv.x-0.12)/0.76;
    float signal=texture2D(uScope,vec2(clamp(x,0.0,1.0),0.5)).r;
    float y=cuv.y-0.752-signal*0.154;
    float pen=length(vec2((x-1.0)*1.3,y));
    float aa=max(0.0016,fwidth(y));
    float line=(1.0-smoothstep(0.0007,0.0007+aa,abs(y)))*smoothstep(0.0,0.58,x)*step(x,1.0);
    float path=0.34*line+0.15*exp(-abs(y)*100.0)*smoothstep(0.0,0.72,x)*step(x,1.0);
    vec3 screen=vec3(0.13,0.96,0.47)*(guide+path+0.88*exp(-pen*100.0));
    col+=screen*(1.0-q)*(1.0-bleed);
  }

  float scan = 0.84 + 0.16 * sin(cuv.y * 135.0 * 6.28318);
  col *= scan;

  if (bleed > 0.01) {
    float shift = bleed * 0.014 * sin(uTime * 35.0 + cuv.y * 20.0);
    vec3 rgb = vec3(
      texture2D(tScene, puv + vec2(shift, 0.0)).r,
      texture2D(tScene, puv).g,
      texture2D(tScene, puv - vec2(shift, 0.0)).b
    );
    col = mix(col, rgb * 1.15, bleed * 0.72);
  }

  vec2 vig = cuv * (1.0 - cuv);
  return col * pow(clamp(vig.x * vig.y * 16.0, 0.0, 1.0), 0.25);
}

vec3 shade1987Chip(vec2 uv) {
  // Hint of 8/16-bit chip-era raster: fine pixel grid (~2px), soft 24-level posterize, faint scanlines.
  // PostPipeline CHIP_GRID: era 2 renders the world at exactly this size (NearestFilter), one texel per cell.
  vec2 pix = vec2(${glf(CHIP_GRID[0])}, ${glf(CHIP_GRID[1])});
  vec2 puv = (floor(uv * pix) + 0.5) / pix;
  vec3 col = texture2D(tScene, puv).rgb;
  col = floor(col * 24.0 + 0.5) / 24.0;
  float scan = 0.97 + 0.03 * sin(uv.y * 360.0 * 6.28318);
  return col * scan;
}

vec3 shade19983dfx(vec2 uv) {
  // 1998 3dfx Voodoo / Half-Life / Unreal era: crisp native-res hardware-accelerated 3D!
  // Smooth bilinear clarity + subtle selective glow + ultra-fine 16-bit micro-dither patina.
  vec3 col = texture2D(tScene, uv).rgb;
  col += glowTap(uv) * 0.42;
  float d = (bayer4x4(gl_FragCoord.xy) - 0.5) / 56.0;
  col = floor(clamp(col + d, 0.0, 1.0) * 56.0 + 0.5) / 56.0;
  vec2 dir = uv - 0.5;
  return col * (1.0 - dot(dir, dir) * 0.24);
}

vec3 shade2024Retina(vec2 uv) {
  float ca = 0.0012 + uBass * 0.004;
  vec2 dir = uv - 0.5;
  vec3 col = vec3(
    texture2D(tScene, uv + dir * ca).r,
    texture2D(tScene, uv).g,
    texture2D(tScene, uv - dir * ca).b
  );
  col += glowTap(uv) * (1.15 + uBass * 0.55);
  // 2024 cinematic glass: a faint warm anamorphic streak spreading the brightest lights sideways (glow taps only).
  vec3 streak = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float o = 0.012 + float(i * i) * 0.016;
    streak += (glowTap(uv + vec2(o, 0.0)) + glowTap(uv - vec2(o, 0.0))) * (0.5 - float(i) * 0.11);
  }
  col += streak * vec3(1.0, 0.74, 0.56) * (0.07 + uBass * 0.05);
  return col * (1.0 - dot(dir, dir) * 0.42);
}

vec3 shade2038Cosmos(vec2 uv) {
  vec2 dir = uv - 0.5;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  float cdist = length(dir * vec2(aspect, 1.0));

  // Ch V Opening Gargantua: real screen-space Einstein gravitational lensing bending stars around the rim
  if (uGravityWell.z > 0.002) {
    vec2 gv = (uv - uGravityWell.xy) * vec2(aspect, 1.0);
    float gr = length(gv);
    float ringBand = exp(-pow((gr - 0.28) / 0.16, 2.0));
    float bend = ringBand * 0.036 * uGravityWell.z;
    uv -= (gv / max(gr, 0.001)) * vec2(1.0 / aspect, 1.0) * bend;
    uv = clamp(uv, 0.002, 0.998);
  }

  float ca = 0.0014 + uBass * 0.0045 + uChrono * 0.0032 + uHorizonDive.x * 0.004;
  vec3 col = vec3(
    texture2D(tScene, uv + dir * ca).r,
    texture2D(tScene, uv).g,
    texture2D(tScene, uv - dir * ca).b
  );
  col += glowTap(uv) * (1.22 + uBass * 0.55);

  if (uChrono > 0.01) {
    // Aspect-corrected circular relativistic light-cone ring (cyan in Photon Frame, gold-white at Surrender ∞)
    float ring = exp(-abs(cdist - 0.56) * 28.0);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 stillTint = mix(vec3(0.42, 0.86, 1.0), vec3(1.0, 0.9, 0.58), uChronoInfinite);
    vec3 cool = stillTint * luma * 1.08;
    col = mix(col, cool, uChrono * smoothstep(0.36, 0.78, cdist) * 0.45);
    col += stillTint * ring * uChrono * (0.38 + uChronoInfinite * 0.34);
  }

  // Event Horizon Interior Dive: the Einstein Ring peels straight off Gargantua's own Photon Sphere
  // (anchored at uGravityWell.xy -> smoothly centering to 0.5,0.5) and sweeps outward to reveal The Veil!
  if (uHorizonDive.x > 0.002) {
    float dk = uHorizonDive.x;
    float dp = uHorizonDive.y;
    float dpSmooth = dp * dp * (3.0 - 2.0 * dp);
    vec2 ringCenter = mix(clamp(uGravityWell.xy, vec2(0.18, 0.22), vec2(0.82, 0.78)), vec2(0.5, 0.5), smoothstep(0.15, 0.75, dp));
    vec2 rdir = uv - ringCenter;
    float rdist = length(rdir * vec2(aspect, 1.0));
    float ringR = mix(0.27, 1.08, dpSmooth);
    float ang = atan(rdir.y, rdir.x);
    float outerShadow = smoothstep(ringR - 0.06, ringR + 0.22, rdist);
    col = mix(col, col * 0.14 + vec3(0.004, 0.01, 0.025), outerShadow * dk * 0.85);
    float eRing = exp(-pow((rdist - ringR) / 0.020, 2.0));
    float eHalo = exp(-pow((rdist - ringR) / 0.09, 2.0));
    float streak = 0.65 + 0.35 * sin(ang * 24.0 + uTime * 3.0);
    vec3 ringCol = mix(vec3(0.24, 0.90, 1.0), vec3(1.0, 0.92, 0.72), dp * 0.45);
    col += ringCol * (eRing * 1.12 + eHalo * 0.38 * streak) * dk;
    col += vec3(0.95, 0.99, 1.0) * exp(-pow((rdist - ringR) / 0.0065, 2.0)) * dk * 0.82;
  }

  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col *= (1.0 - dot(dir, dir) * 0.36);

  // The aperture closes on a silent, unlit interval. Keep the final jump visible.
  col *= 1.0 - 0.48 * uVeilRiftCrack * smoothstep(0.13, 0.68, length(uv - 0.5));
  return col;
}

// Ch IV aperture crossing: warm anamorphic streak + bloom at the pupil, and faint octagonal ghosts (the 8-blade
// aperture's own shape, as a real lens flare would show it) mirrored through the screen centre.
float octagon(vec2 p) {
  p = abs(p);
  float d = max(p.x, p.y);
  return max(d, (p.x + p.y) * 0.70710678);
}
vec3 apertureFlare(vec2 uv) {
  float aspect = uResolution.x / uResolution.y;
  vec2 dv = (uv - uLensFlarePos) * vec2(aspect, 1.0);
  float dist = length(dv);
  float streak = exp(-abs(dv.y) * 70.0) * exp(-abs(dv.x) * 1.6);
  float bloom = exp(-dist * 6.5);
  float core = exp(-dist * 26.0);
  vec3 col = uLensFlareTint * (streak * 0.55 + bloom * 0.35) + vec3(1.0, 0.95, 0.85) * core * 0.7;
  vec2 axis = vec2(0.5) - uLensFlarePos;
  for (int i = 0; i < 3; i++) {
    float k = i == 0 ? 0.7 : (i == 1 ? 1.35 : 1.9);
    float rad = i == 0 ? 0.05 : (i == 1 ? 0.09 : 0.035);
    vec2 g = (uv - (uLensFlarePos + axis * k)) * vec2(aspect, 1.0);
    float o = octagon(g);
    float ghost = smoothstep(rad, rad * 0.75, o) * (0.35 + 0.65 * smoothstep(rad * 0.4, rad, o));
    col += vec3(0.95, 0.62, 0.55) * ghost * 0.09;
  }
  return col * uLensFlare;
}

// Keep the two realities in exact registration. Only the phosphor and
// raster treatment differ across the seam, so a blade never changes position.
vec3 quantumRift(vec2 uv, float aspect) {
  vec3 raw = texture2D(tScene,uv).rgb;
  float y = uv.y;
  float curve = 0.008*sin(12.0*y+uTime*1.65)+0.003*sin(24.0*y-uTime*2.35);
  float x = (uv.x-uRiftSplitX)*aspect-curve;
  float left = 1.0-smoothstep(-0.005,0.005,x);
  float d = abs(x);
  float px = 1.0/uResolution.y;
  float light = max(max(raw.r,raw.g),raw.b);
  float ink = 1.0-smoothstep(0.12,0.61,light);
  float crt = 1.0-smoothstep(${glf(ERA.crt)},${glf(ERA.chip)},uQuantumMeta.x);
  float scan = 0.5+0.5*cos(gl_FragCoord.y*2.094);
  float phosphor = left*(0.46+0.54*crt);
  float chip = 1.0-smoothstep(0.0,1.0,abs(uQuantumMeta.x-${glf(ERA.chip)}));
  float wire = 1.0-smoothstep(0.0,1.0,abs(uQuantumMeta.x-${glf(ERA.voodoo)}));
  float retina = smoothstep(${glf(ERA.voodoo)},${glf(ERA.retina)},uQuantumMeta.x);
  vec3 col = raw*(1.0-phosphor*scan*0.19);
  col = mix(col,vec3(0.23,1.0,0.61)*dot(raw,vec3(0.28,0.64,0.23))*1.36,phosphor*ink*0.48);
  vec3 raster = floor(col*28.0+0.5)/28.0;
  col = mix(col,raster,left*chip*0.55);
  col += left*wire*(bayer4x4(gl_FragCoord.xy)-0.5)/56.0;
  col += glowTap(uv)*(mix(0.56,0.32,phosphor)+0.34*retina*left);
  float glow = uQuantumMeta.z*(0.13+0.87*ink);
  float strand = x-0.007*sin(y*32.0+uTime*2.8);
  float strandB = x+0.009*sin(y*32.0+uTime*2.8);
  vec3 edge = mix(vec3(0.22,0.78,1.0),vec3(0.22,1.0,0.58),left);
  float bead = pow(0.5+0.5*cos(y*32.0+uTime*2.8),22.0);
  col += glow*edge*(0.26*exp(-d*38.0)+0.46*exp(-d*180.0));
  col += glow*edge*(0.54*exp(-abs(strand)*480.0)+0.40*exp(-abs(strandB)*450.0));
  col += glow*vec3(0.84,0.98,1.0)*(0.72*(1.0-smoothstep(0.0004,px+0.0009,d))+bead*exp(-d*150.0));
  return col*(1.0-dot(uv-0.5,uv-0.5)*0.45);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);

  if (uPhoton.z > 0.0) {
    vec2 d=uv-uPhoton.xy;
    float r=length(d*vec2(aspect,1.0));
    uv-=d*0.16*smoothstep(0.034,0.07,r)*(1.0-smoothstep(0.07,0.165,r));
  }

  // Ch VI Grand Finale Stage 2: Reverse Big Bang radial vacuum implosion pulling the entire cosmos inward!
  float fSupernova = uFinaleFx.x;
  float fImplode = uFinaleFx.y;
  float fCrtReveal = uFinaleFx.z;
  float fPinpoint = uFinaleFx.w;
  float implodeDim = 1.0;
  if (fImplode > 0.002) {
    vec2 cc = uv - 0.5;
    float r = length(cc * vec2(aspect, 1.0));
    float pull = 1.0 + fImplode * fImplode * 4.2 * (0.35 + r * 1.4);
    vec2 warped = cc * pull + 0.5;
    if (warped.x < 0.0 || warped.x > 1.0 || warped.y < 0.0 || warped.y > 1.0) {
      implodeDim = 0.0;
    } else {
      implodeDim = smoothstep(0.0, 0.08, min(min(warped.x, 1.0 - warped.x), min(warped.y, 1.0 - warped.y)));
      uv = warped;
    }
  }

  if (uFlash > 0.02) {
    float band = floor(uv.y * 28.0);
    float n = hash12(vec2(band, floor(uTime * 30.0)));
    // Ch II: subtle row tear; Ch V & VI (cosmos / mind at large): zero glitch-tearing, pure luminous bloom flash!
    float tearK = (${below(ERA.afterimage)} || ${above(ERA.cosmos)}) ? 0.0 : (${only(ERA.chip)}) ? 0.2 : 1.0;
    if (n > 0.64) uv.x += (n - 0.8) * 0.12 * uFlash * tearK;
  }

  vec3 col = vec3(0.0);
  if (${above(ERA.palimpsest)}) {
    float fade = smoothstep(0.835, 0.918, uProgress);
    col = texture2D(tScene, uv).rgb + 0.63 * (1.0-fade) * glowTap(uv);
    col *= 1.0 - 0.6 * dot(uv - 0.5, uv - 0.5);
  } else if (${below(ERA.afterimage)}) {
    col = texture2D(tScene, uv).rgb + 0.85 * glowTap(uv);
    col *= 1.0 - 0.48 * dot(uv - 0.5, uv - 0.5);
  } else if (${below(ERA.crt)}) {
    col = shade1974CRT(uv, smoothstep(0.82, 0.99, uProgress));
    // Soften the green phosphor while preserving the white beam and dim grid.
    col *= 1.0 - 0.05 * smoothstep(0.15, 0.45, col.g - max(col.r, col.b));
  } else if (${below(ERA.chip)}) {
    col = shade1987Chip(uv);
    // The hero stays crisp over the chip raster, at the same uv so the row tear moves it with the world.
    vec4 hero = texture2D(tHero, uv);
    col = col * (1.0 - hero.a) + hero.rgb;
  } else if (${below(ERA.voodoo)}) col = shade19983dfx(uv);
  else if (${below(ERA.retina)}) col = shade2024Retina(uv);
  else if (${below(ERA.cosmos)}) col = shade2038Cosmos(uv);
  else {
    // Chapter VIII (MIND AT LARGE): Living Quantum Rift + Expanding Circular Phase Wavefront!
    vec2 sampleUv = uv;

    // Circular Quantum Wavefront radial ripple when tapping SHIFT
    float waveW = uQuantumWave.w;
    float waveRing = 0.0;
    float waveCore = 0.0;
    if (waveW > 0.002) {
      vec2 wv = (uv - uQuantumWave.xy) * vec2(aspect, 1.0);
      float wd = length(wv);
      float band = exp(-pow((wd - uQuantumWave.z) / 0.055, 2.0));
      waveRing = band * waveW;
      waveCore = exp(-pow((wd - uQuantumWave.z) / 0.014, 2.0)) * waveW;
      vec2 wdir = wv / max(wd, 0.001);
      sampleUv = clamp(uv - wdir * vec2(1.0 / aspect, 1.0) * band * 0.006 * waveW, 0.002, 0.998);
    }

    col = quantumRift(sampleUv,aspect);

    // Expanding Quantum Wavefront shockwave ring radiating from the hero
    if (waveW > 0.002) {
      vec3 waveTint = mix(vec3(0.32, 0.96, 1.0), vec3(0.28, 1.0, 0.52), uQuantumMeta.w);
      col += waveTint * waveRing * 0.37;
      col += vec3(1.0, 1.0, 0.98) * waveCore * 0.66;
    }
  }

  if (uLensFlare > 0.002) col += apertureFlare(uv);
  col += vec3(0.85, 0.95, 1.0) * uFlash * 0.42 * ((${only(ERA.chip)}) ? 0.6 : 1.0);
  col *= implodeDim;

  // Ch VI Grand Finale Stage 1: Full-screen Prismatic Supernova Shockwave Ring!
  if (fSupernova > 0.002 && fSupernova < 0.998) {
    vec2 sv = (vUv - 0.5) * vec2(aspect, 1.0);
    float sd = length(sv);
    float sr = mix(0.04, 1.48, fSupernova);
    float fade = sin(fSupernova * 3.14159) * (1.0 - fSupernova * 0.35);
    float ringBand = exp(-pow((sd - sr) / 0.065, 2.0)) * fade;
    float ringCore = exp(-pow((sd - sr) / 0.016, 2.0)) * fade;
    float ang = atan(sv.y, sv.x);
    vec3 prismCol = mix(
      vec3(0.24, 1.0, 0.52),
      mix(vec3(1.0, 0.82, 0.32), vec3(0.26, 0.92, 1.0), 0.5 + 0.5 * sin(ang * 3.0 + fSupernova * 8.0)),
      0.5 + 0.5 * cos(ang * 2.0 - fSupernova * 6.0)
    );
    // Radial RGB dispersion along the shockwave crest
    vec2 sdir = sv / max(sd, 0.001) * vec2(1.0 / aspect, 1.0);
    vec2 rUv = clamp(vUv - sdir * ringBand * 0.032, 0.002, 0.998);
    vec2 bUv = clamp(vUv + sdir * ringBand * 0.032, 0.002, 0.998);
    col.r = mix(col.r, texture2D(tScene, rUv).r, ringBand * 0.65);
    col.b = mix(col.b, texture2D(tScene, bUv).b, ringBand * 0.65);
    col += prismCol * ringBand * 1.15 + vec3(1.0, 0.99, 0.96) * ringCore * 1.45;
  }

  // The fleeting 1974 CRT bezel dissolves into the epilogue's field of light.
  if (fCrtReveal > 0.003) {
    vec2 cuv = crtCurve(vUv, 0.32 * fCrtReveal);
    float scan = 0.82 + 0.18 * sin(cuv.y * 150.0 * 6.28318);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 crtTint = mix(vec3(0.01, 0.04, 0.018), vec3(0.26, 1.0, 0.48), smoothstep(0.06, 0.55, luma)) * scan;
    col = mix(col, crtTint, fCrtReveal * 0.72);
    // Curved vintage CRT inner bezel border + phosphor corner sheen
    vec2 edge = abs(cuv - 0.5) * 2.0;
    float boxDist = max(edge.x, edge.y);
    float bezel = smoothstep(0.84, 0.97, boxDist);
    float glassRim = exp(-abs(boxDist - 0.86) * 48.0);
    col = mix(col, vec3(0.012, 0.024, 0.016), bezel * fCrtReveal * 0.92);
    col += vec3(0.25, 1.0, 0.52) * glassRim * fCrtReveal * 0.75;
  }

  // Blazing central white-emerald Pinpoint at the peak of the Reverse Big Bang!
  if (fPinpoint > 0.002) {
    vec2 pv = (vUv - 0.5) * vec2(aspect, 1.0);
    float pd = length(pv);
    float star = exp(-pd * (18.0 - fPinpoint * 11.0)) * fPinpoint * 1.9;
    float hFlare = exp(-abs(pv.y) * 95.0) * exp(-abs(pv.x) * 3.5) * fPinpoint * 1.35;
    float vFlare = exp(-abs(pv.x) * 95.0) * exp(-abs(pv.y) * 5.0) * fPinpoint * 0.85;
    col += vec3(0.86, 1.0, 0.92) * (star + hFlare + vFlare);
    col = mix(col, vec3(0.95, 1.0, 0.96), smoothstep(0.84, 1.0, fPinpoint) * 0.75);
  }

  if (${below(ERA.afterimage)}) {
    float returnStroke = smoothstep(0.88, 0.994, uProgress);
    vec2 glass = abs(uv - 0.5) * 2.0;
    float rim = max(glass.x + 0.115 * glass.y * glass.y, glass.y + 0.115 * glass.x * glass.x);
    col *= 1.0 - returnStroke * (0.13 + 0.12 * sin(uv.y * uResolution.y * 1.57) + 0.66 * smoothstep(0.88, 1.06, rim));
    col += vec3(0.15, 0.9, 0.37) * returnStroke * (0.18 * exp(-abs(rim-0.965)*90.0) + 0.22 * exp(-abs(uv.y-0.5)*220.0));
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
