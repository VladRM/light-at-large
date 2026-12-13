import { MIND_SKY, MIND_SKY_COMMON } from './mind.glsl';
import { RETINA_GLSL } from './retina.glsl';

// vSkyDir (camera -> sky point, world space) gives the Ch IV sky a true horizon and azimuth whatever the framing;
// fragment shaders that don't declare it simply ignore it.
export const SKY_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vSkyDir;
void main() {
  vUv = uv;
  vSkyDir = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Everything both sky passes need: uniforms, noise and the soft layers of the Ch V cosmos and the Ch VI mind sky.
const SKY_COMMON = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uVeilTime;
uniform float uEra;
uniform float uBass;
uniform float uChrono;
uniform float uVeilReveal;
uniform float uVeilXray;
uniform float uQuantumRetro;
uniform float uSymEra;
uniform float uSymBlend;
uniform float uPaper;
uniform float uEpilogue;
uniform float uEpilogueOpening;
uniform vec2 uEpilogueFocus;
uniform vec2 uEpilogueResolution;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.04;
    a *= 0.5;
  }
  return v;
}

// The revealed Veil's smooth layers (neural filaments, aurora, aperture glow), added after the starfield.
vec3 renderCosmosSoft(vec2 uv) {
  float vt = uVeilTime;
  float rev = clamp(uVeilReveal, 0.0, 1.0);

  // Subtle cortical / neural-constellation filaments connecting distant stars (revealed inside The Veil!)
  vec2 nUv = vec2(uv.x * 9.5 - vt * 0.04, uv.y * 5.4);
  float nf = fbm(nUv);
  float ridge = 1.0 - abs(nf * 2.0 - 1.0);
  float synapse = pow(clamp(ridge, 0.0, 1.0), 10.0);
  vec3 col = vec3(0.24, 0.58, 0.82) * synapse * (0.14 + uBass * 0.1) * (1.0 - uVeilXray * 0.5) * rev;

  // Flowing Aurora curtains (freezes mid-ripple when holding SHIFT!)
  vec2 p = vec2(uv.x * 3.0 - vt * 0.12, uv.y * 2.0);
  float n = fbm(p + vec2(0.0, fbm(p * 1.4 + vt * 0.08)));
  float curtain = smoothstep(0.38, 0.84, n) * smoothstep(0.14, 0.72, uv.y) * smoothstep(1.0, 0.55, uv.y);
  vec3 aCol = mix(vec3(0.12, 0.84, 0.92), vec3(0.62, 0.28, 0.95), smoothstep(0.2, 0.8, uv.x));
  aCol = mix(aCol, vec3(1.0, 0.68, 0.35), uBass * 0.45);
  col += aCol * curtain * (0.46 + uBass * 0.5) * (1.0 - uVeilXray * 0.38) * rev;

  // Soft cosmic aperture glow behind The Veil
  vec2 core = vec2(0.68, 0.54);
  float dist = length((uv - core) * vec2(1.77, 1.0));
  col += vec3(0.45, 0.85, 1.0) * exp(-dist * 4.5) * (0.32 + uBass * 0.28) * rev;
  return col;
}

${MIND_SKY_COMMON}
`;

/**
 * Reduced-size pass of the Ch V (revealed) and Ch VI skies, drawn by SkySoftPass on a copy of the sky plane with the
 * world camera, so texel (i, j) is the screen point the full-size sky reads it at. Never declares tSkySoft.
 */
export const SKY_SOFT_FRAGMENT = /* glsl */ `
${SKY_COMMON}
uniform vec2 uSoftSize;

void main() {
  vec3 col;
  if (uEra > 5.5) col = renderMindSoft(gl_FragCoord.xy / uSoftSize);
  else col = renderCosmosSoft(vUv);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const SKY_FRAGMENT = /* glsl */ `
${SKY_COMMON}
${RETINA_GLSL}
varying vec3 vSkyDir;
// The soft layers of eras 5 and 6 at reduced size, in screen space (valid this frame when uSkySoft is 1).
uniform sampler2D tSkySoft;
uniform float uSkySoft;

vec3 renderEra1(vec2 uv) {
  vec3 col = vec3(0.01, 0.03, 0.015);
  float wave = 0.5 + 0.025 * sin(uv.x * 26.0 + uTime * 7.5) * (0.4 + uBass * 2.0);
  float line = smoothstep(0.007, 0.0, abs(uv.y - wave));
  col += vec3(0.12, 0.42, 0.20) * line * 0.4;
  return col;
}

vec3 renderEra2PCB(vec2 uv) {
  // 1987 Clean Macro-Microchip Die: serene deep emerald-indigo silicon wafer + faint gold traces
  // (Only uv.y ~0.37-0.63 / uv.x ~0.39-0.61 of this plane is on screen, so the etch grid is dense.)
  vec3 top = vec3(0.028, 0.05, 0.085);
  vec3 bot = vec3(0.04, 0.085, 0.1);
  vec3 col = mix(bot, top, smoothstep(0.3, 0.7, uv.y));

  // Fine etched PCB bus lines scrolling gently in far background
  vec2 gridUv = vec2(uv.x * 64.0 + uTime * 0.25, uv.y * 36.0);
  vec2 cell = floor(gridUv);
  vec2 f = fract(gridUv);

  float hTrace = smoothstep(0.06, 0.0, abs(f.y - 0.5)) * step(0.55, hash(cell));
  float vTrace = smoothstep(0.06, 0.0, abs(f.x - 0.5)) * step(0.72, hash(cell + 17.3));
  float padNode = smoothstep(0.16, 0.1, length(f - 0.5)) * step(0.86, hash(cell + 9.1));

  // Subtle gold clock pulse traveling along background traces
  float pulse = 0.5 + 0.5 * sin(gridUv.x * 0.35 - uTime * 3.5);
  vec3 traceCol = mix(vec3(0.07, 0.19, 0.18), vec3(0.3, 0.25, 0.11), pulse * 0.5);
  col += traceCol * (hTrace * 0.22 + vTrace * 0.16);
  col += vec3(0.42, 0.35, 0.16) * padNode * (0.14 + uBass * 0.16);
  return col;
}

vec3 renderEra3Void(vec2 uv) {
  // 1998 Clean Foggy Slate-Indigo 3D Cyber-Void (calm, zero blinding glare)
  vec3 top = vec3(0.03, 0.04, 0.13);
  vec3 mid = vec3(0.08, 0.09, 0.23);
  vec3 fog = vec3(0.07, 0.17, 0.28);
  vec3 col = mix(fog, mid, smoothstep(0.18, 0.55, uv.y));
  col = mix(col, top, smoothstep(0.50, 0.95, uv.y));

  if (uv.y < 0.44) {
    float depth = 1.0 / max(0.03, 0.45 - uv.y);
    float gx = abs(fract((uv.x - 0.5) * depth * 1.4 + uTime * 0.12) - 0.5);
    float gz = abs(fract(depth * 0.45 - uTime * 2.2) - 0.5);
    float grid = smoothstep(0.06, 0.0, min(gx, gz));
    col += vec3(0.0, 0.62, 0.80) * grid * smoothstep(0.44, 0.08, uv.y) * 0.2;
  }
  float horizon = exp(-abs(uv.y - 0.44) * 24.0);
  col += vec3(0.12, 0.52, 0.72) * horizon * (0.25 + uBass * 0.2);
  return col;
}

// 2024 The Retina: a deep obsidian-plum optical vault, mapped on the true view direction (vSkyDir) so the horizon
// sits on the glass whatever the framing. Layers, far to near: vault gradient and magenta dusk, the fovea (the
// optical axis the lens rings frame) with an anamorphic streak and slow light shafts, branching nerve-fibre
// filaments carrying light outward, and the cone mosaic crowding the fovea. Below the horizon the obsidian glass
// mirrors it all, rippled and tinted rose (the twin's side).
vec3 renderEra4Retina() {
  vec3 dir = normalize(vSkyDir);
  float az = atan(dir.x, -dir.z);
  float el = dir.y;
  float below = 1.0 - step(0.0, el);
  float t = uTime;
  // The mirrored half: a slow, fine ripple in the glass.
  float e = abs(el) + below * 0.0025 * sin(az * 70.0 + t * 1.3) * smoothstep(0.0, 0.05, -el);
  e = max(e, 0.0);

  // 1. Vault: obsidian plum zenith -> magenta dusk -> warm horizon (real contrast, not haze)
  vec3 col = mix(vec3(0.034, 0.008, 0.042), vec3(0.005, 0.003, 0.016), smoothstep(0.03, 0.36, e));
  col += vec3(0.10, 0.026, 0.085) * exp(-e * 12.0);
  col += vec3(0.17, 0.07, 0.06) * exp(-e * 40.0);

  // Vitreous haze: slow rose-violet veils drifting across the vault (depth between the stars of the mosaic)
  float haze = noise(vec2(az * 2.6 - t * 0.012, e * 6.0 + 1.3)) * noise(vec2(az * 5.3 + t * 0.008, e * 11.0 - 4.0));
  col += mix(vec3(0.07, 0.025, 0.11), vec3(0.11, 0.035, 0.06), smoothstep(0.25, 0.0, e)) * haze * smoothstep(0.0, 0.08, e);

  // 2. Fovea: warm-white core, champagne halo, rose bloom and a horizontal anamorphic streak
  vec2 fq = vec2(az - RETINA_FOVEA.x, e - RETINA_FOVEA.y);
  float fr = length(fq * vec2(0.85, 1.0));
  float beat = 1.0 + uBass * 0.7;
  col += RET_WARM * exp(-fr * 24.0) * 0.26 * beat;
  col += vec3(0.95, 0.50, 0.26) * exp(-fr * 7.0) * 0.14;
  col += vec3(0.50, 0.10, 0.30) * exp(-fr * 2.4) * 0.1;
  col += vec3(1.0, 0.70, 0.42) * exp(-abs(fq.y) * 150.0) * exp(-abs(fq.x) * 4.0) * (0.07 + uBass * 0.06);

  // 3. Light shafts fanning slowly out of the fovea
  float ang = atan(fq.y, fq.x);
  float rays = noise(vec2(ang * 6.0, t * 0.11)) * noise(vec2(ang * 15.0 + 3.7, 4.0 - t * 0.07));
  col += vec3(0.90, 0.46, 0.28) * rays * rays * exp(-fr * 3.0) * smoothstep(0.02, 0.09, fr) * 0.55;

  // 4. Nerve-fibre filaments: curving, branching strands from the fovea with light pulsing outward along them
  vec2 wp = vec2(fr * 2.6 - t * 0.04, ang * 1.3 + 7.0);
  float warp = noise(wp) * 0.7 + noise(wp * 2.3 + 5.1) * 0.3;
  float a1 = ang * 1.909 + warp * 1.9;            // ~12 trunks around the fovea
  float a2 = ang * 4.456 + warp * 3.3 + 0.37;    // ~28 branches, further out
  float d1 = abs(fract(a1) - 0.5) * 0.524 * fr;
  float d2 = abs(fract(a2) - 0.5) * 0.224 * fr;
  float strands = exp(-d1 * d1 / 0.0000085) + exp(-d2 * d2 / 0.0000045) * smoothstep(0.1, 0.3, fr) * 0.7;
  float flow = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(fr * 34.0 - t * 2.6 + warp * 6.0), 3.0);
  float fibreFade = smoothstep(0.035, 0.1, fr) * exp(-fr * 1.7) * smoothstep(0.004, 0.03, e);
  col += mix(RET_ROSE, RET_CHAMPAGNE, exp(-fr * 4.0)) * strands * flow * fibreFade * (0.2 + uBass * 0.16);

  // 5. Photoreceptor mosaic: cones crowd the fovea and shimmer (bass lifts them)
  vec4 hx = retinaHex(vec2(az, e) * 78.0);
  float seed = hash(hx.zw);
  float cone = smoothstep(0.3, 0.1, retinaHexDist(hx.xy));
  vec3 coneCol = seed < 0.4 ? RET_ROSE : seed < 0.8 ? RET_CHAMPAGNE : RET_VIOLET;
  float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * (0.5 + seed * 1.6) + seed * 41.0), 4.0);
  float dens = exp(-fr * 3.4);
  col += coneCol * cone * tw * (0.012 + 0.11 * dens) * (0.75 + uBass * 0.9) * smoothstep(0.01, 0.05, e);

  // Below the horizon: the obsidian glass reflects the vault, darker and rose-tinted.
  col = mix(col, col * vec3(0.62, 0.40, 0.58), below * smoothstep(0.0, 0.02, -el));
  return col;
}

vec3 renderEra5Cosmos(vec2 uv) {
  // 2038 Deep Space (uVeilReveal = 0 before Gargantua) -> Living Neural Veil Cosmos (uVeilReveal = 1 after crossing!)
  float vt = uVeilTime;
  float rev = clamp(uVeilReveal, 0.0, 1.0);
  vec3 deepSpace = mix(vec3(0.007, 0.011, 0.028), vec3(0.002, 0.004, 0.012), uv.y);
  vec3 veilSpace = mix(vec3(0.02, 0.03, 0.09), vec3(0.01, 0.014, 0.04), uv.y);
  vec3 col = mix(deepSpace, veilSpace, rev);

  // Crisp pinprick cosmic starfield (brighter & starker in cold Deep Space; twinkle freezes in Photon Frame!)
  vec2 sg = floor(uv * vec2(560.0, 315.0));
  float st = hash(sg);
  if (st > 0.9962) {
    float tw = 0.55 + 0.45 * sin(vt * 3.0 + st * 90.0);
    col += vec3(0.88, 0.94, 1.0) * tw * mix(0.95, 0.72, rev);
  }

  // The neural filaments, aurora and aperture glow of the revealed Veil (smooth: from the reduced-size pass when it ran).
  if (rev > 0.005) {
    col += uSkySoft > 0.5 ? texture2D(tSkySoft, gl_FragCoord.xy / uMind.xy).rgb : renderCosmosSoft(uv);
  }

  // Chrono-Dilate serene cyan-violet stillness tint
  col = mix(col, vec3(0.12, 0.32, 0.52) * (0.45 + dot(col, vec3(0.33))), uChrono * 0.48);

  // Phase 5.3+ X-RAY REALITY REVEAL: holding SHIFT turns the stars translucent, revealing ghostly
  // 1974 oscilloscope green, 1987 PCB gold traces & 1998 wireframe grid layered underneath the cosmos!
  if (uVeilXray > 0.005) {
    vec3 era1Ghost = renderEra1(uv) * 1.45;
    vec3 era2Ghost = renderEra2PCB(uv) * 0.85;
    float wave74 = 0.5 + 0.04 * sin(uv.x * 30.0 + uTime * 5.0);
    float oscLine = smoothstep(0.006, 0.0, abs(uv.y - wave74));
    vec2 wGrid = abs(fract(uv * vec2(26.0, 15.0)) - 0.5);
    float wire98 = smoothstep(0.03, 0.0, min(wGrid.x, wGrid.y)) * 0.14;
    vec3 xrayLayer = era1Ghost + era2Ghost * 0.6 + vec3(0.18, 0.95, 0.46) * oscLine * 0.34 + vec3(0.1, 0.72, 0.95) * wire98;
    col = mix(col, col * 0.58 + xrayLayer, uVeilXray * 0.78);
  }
  return col;
}

${MIND_SKY}

// Woven interference fringes. The phase extends through the edges of the frame.
float epilogueFringes(vec2 p, float t) {
  float phaseA = 35.0 * p.y + 2.4 * sin(p.x * 4.2 + p.y * 1.8 - t) - 0.8 * t;
  float phaseB = 31.0 * p.y + 2.7 * sin(p.x * 3.3 - p.y * 1.2 + t * 0.63 + 1.2) + 0.5 * t;
  float crest = 0.5 + 0.25 * sin(phaseA) + 0.25 * sin(phaseB);
  return crest * crest * crest;
}

vec3 renderEpilogueField() {
  vec2 uv = gl_FragCoord.xy / uEpilogueResolution;
  float aspect = uEpilogueResolution.x / uEpilogueResolution.y;
  vec2 d = (uv - uEpilogueFocus) * vec2(aspect, 1.0);
  float t = uTime * 0.41;
  float open = uEpilogueOpening;

  vec3 col = vec3(0.009, 0.016, 0.030);
  vec2 p = vec2(d.x, d.y - 0.23 * d.x);
  float bend = 0.10 * sin(p.x * 2.9 + 1.2) - 0.093;
  bend += 0.06 * sin(p.x * 2.1) * sin(t * 0.68);
  float band = p.y - bend;
  float breadth = mix(0.19, 0.42, open);
  float mist = exp(-pow(abs(band) / breadth, 1.7));
  float falloff = exp(-abs(d.x) * mix(0.92, 0.32, open));
  float currents = epilogueFringes(vec2(p.x, band), t);
  float undertow = epilogueFringes(vec2(p.x + 0.7, p.y * 0.72 + 0.21), -t * 0.55);
  float grain = noise(p * vec2(2.4, 6.0) + vec2(t * 0.11, 0.0));
  vec3 teal = vec3(0.16, 0.50, 0.46);
  vec3 blue = vec3(0.24, 0.36, 0.62);
  vec3 tint = mix(blue, teal, smoothstep(0.23, 0.77, grain));

  // The field is already present while reading. Acknowledging the story makes the fainter fringes visible.
  col += tint * mist * falloff * (0.18 + currents * mix(0.66, 0.96, open));
  col += vec3(0.28, 0.32, 0.56) * undertow * falloff
    * exp(-abs(p.y + 0.25) * 2.6) * mix(0.15, 0.36, open);
  col += vec3(0.43, 0.65, 0.49) * pow(currents, 3.0) * mist * falloff * (0.14 + 0.16 * grain);

  vec2 stars = uv * vec2(aspect, 1.0) * 78.0;
  vec2 cell = floor(stars);
  float seed = hash(cell);
  vec2 offset = vec2(hash(cell + 17.0), hash(cell - 8.0)) * 0.66 + 0.17;
  float star = 1.0 - smoothstep(0.03, 0.115, length(fract(stars) - offset));
  col += vec3(0.60, 0.82, 0.90) * star * smoothstep(0.92, 1.0, seed) * (0.16 + 0.19 * mist);

  float r = length(d);
  col += vec3(0.17, 0.42, 0.23) * exp(-r * 16.0) * 0.44;
  col += vec3(0.45, 1.0, 0.64) * exp(-r * 78.0) * 0.60;
  return col;
}

void main() {
  if (uEpilogue > 0.5) {
    gl_FragColor = vec4(renderEpilogueField(), 1.0);
    return;
  }

  vec3 col = vec3(0.0);
  if (uEra < 1.5) col = renderEra1(vUv);
  else if (uEra < 2.5) col = renderEra2PCB(vUv);
  else if (uEra < 3.5) col = renderEra3Void(vUv);
  else if (uEra < 4.5) col = renderEra4Retina();
  else if (uEra < 5.5) col = renderEra5Cosmos(vUv);
  else if (uEra < 6.5) col = renderMind();
  else {
    vec2 p = (gl_FragCoord.xy - 0.5 * uMind.xy) / uMind.y;
    float t = uTime * 0.12;
    vec2 q = p - vec2(0.17,0.12);
    float r = length(q);
    float a = atan(q.y,q.x+0.00001);
    vec3 pearl = vec3(0.73,0.77,1.0), gold = vec3(1.0,0.68,0.31);
    float silk = noise(p * vec2(5.0,2.0) + vec2(t,0.0));
    col = mix(vec3(0.017,0.019,0.087),vec3(0.15,0.128,0.36),silk*silk);
    col += vec3(0.2,0.155,0.33) * exp(-3.9*r);
    // Silver leaf discs, concentric engraved rulings and a moving occultation.
    float crescent = smoothstep(0.142,0.146,length(q+vec2(0.06*cos(t),0.032)));
    float disc = 1.0-smoothstep(0.142,0.144,r);
    col += disc * (0.065+0.38*crescent)*mix(pearl,gold,0.23+0.28*sin(a+t));
    col += gold*(0.5*exp(-abs(r-0.144)*470.0)+0.085*exp(-abs(r-0.144)*31.0));
    float ticks = pow(0.5+0.5*cos(120.0*a+t),12.0);
    col += pearl*(0.18*exp(-abs(r-0.171)*520.0)+0.22*ticks*exp(-abs(r-0.165)*95.0));
    for(int i=0;i<5;i++){
      float k=float(i);
      float y=p.y+0.13+0.055*k+0.09*sin(3.4*p.x+k*0.57+t+silk*1.7);
      float ridge=abs(y);
      col+=mix(vec3(0.17,0.20,0.45),gold,0.12*k)*(0.35*exp(-ridge*290.0)+0.095*exp(-ridge*18.0));
    }
    vec2 cells = p*vec2(37.0,26.0)+vec2(t,0.1*t);
    float seed=hash(floor(cells));
    vec2 star=fract(cells)-vec2(0.18+0.64*seed,0.2+0.58*fract(seed*29.0));
    col+=mix(gold,pearl,seed)*step(0.75,seed)*exp(-length(star)*24.0)*(0.65+0.3*sin(24.0*t+seed*88.0));
    vec3 ivory=mix(vec3(0.8,0.81,0.98),vec3(1.0,0.935,0.8),silk);
    col=mix(col,ivory+0.07-0.065*length(p),uPaper);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;
