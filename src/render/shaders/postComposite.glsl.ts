export const POST_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const POST_FRAGMENT = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform sampler2D tScene;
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
uniform float uViewportTilt;
uniform float uLensFlare;
uniform vec2 uLensFlarePos;
uniform vec3 uLensFlareTint;

float hash12(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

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

vec3 shade1974CRT(vec2 uv, float bleed) {
  vec2 cuv = crtCurve(uv, 0.24);
  if (cuv.x < 0.0 || cuv.x > 1.0 || cuv.y < 0.0 || cuv.y > 1.0) {
    return vec3(0.008, 0.015, 0.01);
  }
  vec2 pix = vec2(240.0, 135.0);
  vec2 puv = (floor(cuv * pix) + 0.5) / pix;
  vec3 raw = texture2D(tScene, puv).rgb;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));

  float q = smoothstep(0.17, 0.29, lum);
  vec3 col = mix(vec3(0.015, 0.045, 0.022), vec3(0.25, 1.0, 0.45), q);
  vec3 halo = sampleGlow(puv, 3.0, 0.25);
  col += vec3(0.12, 0.65, 0.28) * dot(halo, vec3(0.33)) * 0.5;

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
  vec2 pix = vec2(640.0, 360.0);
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
  col += sampleGlow(uv, 3.2 + uBass * 1.6, 0.52) * 0.42;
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
  col += sampleGlow(uv, 4.5 + uBass * 3.5, 0.42) * (1.15 + uBass * 0.55);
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
  col += sampleGlow(uv, 5.2 + uBass * 4.0, 0.42) * (1.22 + uBass * 0.55);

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

  // Ch V Climax (after Surrender Wall): a crackling vertical 1974 CRT fracture splits deep space open!
  if (uVeilRiftCrack > 0.005) {
    float jag = (hash12(vec2(floor(uv.y * 58.0), floor(uTime * 18.0))) - 0.5) * 0.016;
    float cx = 0.5 + jag;
    float halfW = uVeilRiftCrack * 0.088;
    float dEdge = abs(uv.x - cx);
    if (dEdge < halfW) {
      vec3 crt = shade1974CRT(uv, 0.06) * 1.25 + vec3(0.03, 0.14, 0.05);
      col = mix(col, crt, smoothstep(halfW, halfW * 0.45, dEdge) * min(1.0, uVeilRiftCrack * 1.4));
    }
    float rim = abs(dEdge - halfW);
    col += vec3(0.24, 1.0, 0.48) * exp(-rim * 44.0) * uVeilRiftCrack * 0.9;
    col += vec3(0.95, 1.0, 0.95) * exp(-rim * 190.0) * uVeilRiftCrack * 1.15;
  }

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

void main() {
  vec2 uv = vUv;

  if (abs(uViewportTilt) > 0.0005) {
    vec2 c = uv - 0.5;
    float s = sin(uViewportTilt);
    float co = cos(uViewportTilt);
    c = mat2(co, -s, s, co) * c * 1.03;
    uv = c + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.02, 0.02, 0.03, 1.0);
      return;
    }
  }

  if (uFlash > 0.02) {
    float band = floor(uv.y * 28.0);
    float n = hash12(vec2(band, floor(uTime * 30.0)));
    // Ch II: subtle row tear; Ch V (2038 serene velvet cosmos): zero glitch-tearing, pure luminous bloom flash!
    float tearK = (uEra > 4.5 && uEra < 5.5) ? 0.0 : (uEra > 1.5 && uEra < 2.5) ? 0.2 : 1.0;
    if (n > 0.64) uv.x += (n - 0.8) * 0.12 * uFlash * tearK;
  }

  vec3 col = vec3(0.0);
  if (uEra < 1.5) col = shade1974CRT(uv, smoothstep(0.82, 0.99, uProgress));
  else if (uEra < 2.5) col = shade1987Chip(uv);
  else if (uEra < 3.5) col = shade19983dfx(uv);
  else if (uEra < 4.5) col = shade2024Retina(uv);
  else if (uEra < 5.5) col = shade2038Cosmos(uv);
  else {
    // Chapter VI: Live Quantum Rift splitting 1974 1-Bit CRT and ∞ Cosmic Light!
    float jag = (hash12(vec2(floor(uv.y * 55.0), floor(uTime * 24.0))) - 0.5) * 0.016;
    float split = uRiftSplitX + jag;
    col = uv.x < split ? shade1974CRT(uv, 0.06) : shade2038Cosmos(uv);
    float rd = abs(uv.x - split);
    col += vec3(0.3, 0.95, 1.0) * exp(-rd * 32.0) * 0.6;
    col += vec3(1.0) * exp(-rd * 190.0) * 1.35;
  }

  if (uLensFlare > 0.002) col += apertureFlare(uv);
  col += vec3(0.85, 0.95, 1.0) * uFlash * 0.42 * ((uEra > 1.5 && uEra < 2.5) ? 0.6 : 1.0);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
