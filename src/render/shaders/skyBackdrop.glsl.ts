export const SKY_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_FRAGMENT = /* glsl */ `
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
uniform float uEpilogue;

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

vec3 renderEra4Retina(vec2 uv) {
  // 2024 The Retina: serene obsidian-plum optical chamber with calm retinal iris caustic halo & subtle refractive arcs
  vec3 top = vec3(0.022, 0.018, 0.062);
  vec3 mid = vec3(0.055, 0.026, 0.095);
  vec3 hor = vec3(0.075, 0.042, 0.088);
  vec3 col = mix(hor, mid, smoothstep(0.14, 0.52, uv.y));
  col = mix(col, top, smoothstep(0.50, 0.96, uv.y));

  // Calm concentric retinal iris caustic halo centered softly above horizon
  vec2 center = vec2(0.56, 0.44);
  vec2 d = (uv - center) * vec2(1.77, 1.0);
  float r = length(d);
  float ang = atan(d.y, d.x);

  float irisRing1 = exp(-abs(r - 0.34) * 32.0);
  float irisRing2 = exp(-abs(r - 0.56) * 24.0);
  float fiber = 0.65 + 0.35 * sin(ang * 18.0 + uTime * 0.45);
  col += vec3(0.75, 0.52, 0.22) * irisRing1 * fiber * (0.14 + uBass * 0.14);
  col += vec3(0.68, 0.22, 0.46) * irisRing2 * (0.10 + uBass * 0.12);

  // Subtle warm gold horizon reflection band where obsidian glass meets retinal dusk
  float horizon = exp(-abs(uv.y - 0.34) * 18.0);
  col += vec3(0.45, 0.28, 0.14) * horizon * (0.18 + uBass * 0.12);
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

  // Subtle cortical / neural-constellation filaments connecting distant stars (revealed inside The Veil!)
  if (rev > 0.005) {
    vec2 nUv = vec2(uv.x * 9.5 - vt * 0.04, uv.y * 5.4);
    float nf = fbm(nUv);
    float ridge = 1.0 - abs(nf * 2.0 - 1.0);
    float synapse = pow(clamp(ridge, 0.0, 1.0), 10.0);
    col += vec3(0.24, 0.58, 0.82) * synapse * (0.14 + uBass * 0.1) * (1.0 - uVeilXray * 0.5) * rev;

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

vec3 renderEpilogueCosmicEye(vec2 uv) {
  // Monumental Breathing Cosmic Eye Nebula framing the single 1974 phosphor pixel inside its starry pupil!
  // (Visible sky plane spans uv.x ~ 0.345..0.655, uv.y ~ 0.35..0.65; pixel sits dead-center at (0.5, 0.5375).)
  vec3 col = mix(vec3(0.005, 0.008, 0.022), vec3(0.012, 0.016, 0.042), smoothstep(0.34, 0.66, uv.y));

  // Crisp multi-scale deep starfield
  vec2 sg1 = floor(uv * vec2(720.0, 405.0));
  float st1 = hash(sg1);
  if (st1 > 0.9945) {
    float tw = 0.55 + 0.45 * sin(uTime * 2.2 + st1 * 110.0);
    col += vec3(0.86, 0.94, 1.0) * tw * 0.92;
  }
  vec2 sg2 = floor(uv * vec2(320.0, 180.0));
  float st2 = hash(sg2 + 19.7);
  if (st2 > 0.9965) {
    float tw = 0.6 + 0.4 * sin(uTime * 1.5 + st2 * 60.0);
    col += vec3(0.55, 0.92, 1.0) * tw * 0.65;
  }

  // Aspect-normalized coordinates centered on the Cosmic Eye's pupil (upper-center, cleanly above Epilogue card)
  vec2 center = vec2(0.5, 0.582);
  vec2 d = (uv - center) * vec2(1.777, 1.0);
  // Subtle almond eye-opening contour (wide, majestic, ethereal)
  float r = length(d);
  float eyeR = length(vec2(d.x * 0.88, d.y * 1.08));
  float ang = atan(d.y, d.x);

  // Swirling cosmic nebula iris fibers (radial fbm filaments + slow celestial breathing)
  float breath = 1.0 + 0.03 * sin(uTime * 0.65);
  float er = eyeR / breath;
  float fiberNoise = fbm(vec2(ang * 3.8 + uTime * 0.045, er * 42.0 - uTime * 0.08));
  float streak = fbm(vec2(ang * 9.5 - uTime * 0.03, er * 24.0));
  float fineFibers = 0.55 + 0.45 * sin(ang * 32.0 + fiberNoise * 7.5 + uTime * 0.12);

  // Iris band: dark starry pupil (er < 0.036), golden-cyan iris (0.04..0.112), soft nebula halo (0.10..0.22)
  float pupilMask = smoothstep(0.028, 0.050, er);
  float irisBand = pupilMask * smoothstep(0.132, 0.072, er);
  float outerNebula = smoothstep(0.05, 0.115, er) * smoothstep(0.24, 0.10, er);

  vec3 irisGold = vec3(0.95, 0.68, 0.28);
  vec3 irisCyan = vec3(0.16, 0.78, 0.98);
  vec3 irisRose = vec3(0.76, 0.26, 0.56);
  vec3 irisGreen = vec3(0.22, 0.92, 0.46);

  // Inner golden-emerald caustic rim around the dark pupil (echoing 1974 phosphor & 2024 retina!)
  float pupilRim = exp(-pow((er - 0.042) / 0.0072, 2.0));
  float outerRim = exp(-pow((er - 0.108) / 0.013, 2.0));

  vec3 irisCol = mix(irisCyan, irisGold, smoothstep(0.32, 0.72, fiberNoise));
  irisCol = mix(irisCol, irisRose, smoothstep(0.095, 0.155, er) * 0.55);
  col += irisCol * irisBand * (0.28 + 0.52 * fineFibers * streak);
  col += mix(irisGold, irisGreen, 0.35 + 0.25 * sin(ang * 2.0 + uTime * 0.4)) * pupilRim * (0.68 + 0.22 * fineFibers);
  col += mix(irisCyan, irisRose, 0.5) * outerRim * 0.28;

  // Vast horizontal galaxy dust wings sweeping outward from the Cosmic Eye
  float wingY = exp(-abs(d.y) * 26.0);
  float wingNoise = fbm(vec2(d.x * 16.0 - uTime * 0.03, d.y * 28.0 + 3.1));
  float wingGlow = wingY * smoothstep(0.05, 0.14, abs(d.x)) * smoothstep(0.34, 0.14, abs(d.x));
  col += mix(irisCyan, irisGold, wingNoise) * wingGlow * (0.24 + 0.32 * wingNoise);
  col += mix(vec3(0.12, 0.24, 0.55), irisRose * 0.6, streak) * outerNebula * fiberNoise * 0.22;

  // Whisper-soft emerald aura right inside the pupil behind the 1974 phosphor pixel
  col += irisGreen * exp(-r * 34.0) * 0.24;
  return col;
}

void main() {
  if (uEpilogue > 0.5) {
    // Full-Circle Monumental Epilogue: Breathing Cosmic Eye Nebula gazing out of infinity!
    vec3 col = renderEpilogueCosmicEye(vUv);
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  vec3 col = vec3(0.0);
  if (uEra < 1.5) col = renderEra1(vUv);
  else if (uEra < 2.5) col = renderEra2PCB(vUv);
  else if (uEra < 3.5) col = renderEra3Void(vUv);
  else if (uEra < 4.5) col = renderEra4Retina(vUv);
  else if (uEra < 5.5) col = renderEra5Cosmos(vUv);
  else {
    vec3 cosmos = renderEra5Cosmos(vUv);
    if (uSymBlend > 0.005) {
      vec3 echoSky = cosmos;
      if (uSymEra < 1.5) echoSky = renderEra1(vUv);
      else if (uSymEra < 2.5) echoSky = renderEra2PCB(vUv);
      else if (uSymEra < 3.5) echoSky = renderEra3Void(vUv);
      else if (uSymEra < 4.5) echoSky = renderEra4Retina(vUv);
      cosmos = mix(cosmos, cosmos * 0.45 + echoSky * 0.95, uSymBlend * 0.68);
    }
    vec3 retro = renderEra1(vUv) + cosmos * 0.22;
    col = mix(cosmos, retro, uQuantumRetro * 0.78);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;
