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
uniform float uEra;
uniform float uBass;
uniform float uChrono;
uniform float uQuantumRetro;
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
  vec3 top = vec3(0.03, 0.08, 0.12);
  vec3 bot = vec3(0.06, 0.14, 0.16);
  vec3 col = mix(bot, top, smoothstep(0.0, 0.95, uv.y));

  // Subtle etched PCB bus lines scrolling gently in far background
  vec2 gridUv = vec2(uv.x * 16.0 + uTime * 0.25, uv.y * 9.0);
  vec2 cell = floor(gridUv);
  vec2 f = fract(gridUv);

  float hTrace = smoothstep(0.055, 0.0, abs(f.y - 0.5)) * step(0.55, hash(cell));
  float vTrace = smoothstep(0.055, 0.0, abs(f.x - 0.5)) * step(0.72, hash(cell + 17.3));
  float padNode = smoothstep(0.14, 0.08, length(f - 0.5)) * step(0.82, hash(cell + 9.1));

  // Gentle gold clock pulse traveling along background traces
  float pulse = 0.5 + 0.5 * sin(gridUv.x * 1.4 - uTime * 3.5);
  vec3 traceCol = mix(vec3(0.10, 0.30, 0.28), vec3(0.45, 0.38, 0.16), pulse * 0.5);
  col += traceCol * (hTrace * 0.32 + vTrace * 0.25);
  col += vec3(0.55, 0.46, 0.20) * padNode * (0.28 + uBass * 0.25);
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
  // 2024 The Retina: serene obsidian dusk with softly breathing golden/rose optical arcs
  vec3 col = mix(vec3(0.07, 0.03, 0.11), vec3(0.02, 0.02, 0.07), uv.y);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float ang = sin(uTime * (0.45 + fi * 0.18) + fi * 2.1) * 0.55;
    vec2 origin = vec2(0.22 + fi * 0.28, 0.05);
    vec2 p = uv - origin;
    float d = abs(p.x * cos(ang) - p.y * sin(ang));
    float beam = exp(-d * 16.0) * smoothstep(0.0, 0.55, uv.y);
    vec3 bCol = i == 1 ? vec3(1.0, 0.74, 0.30) : vec3(0.88, 0.24, 0.58);
    col += bCol * beam * (0.18 + uBass * 0.28);
  }
  return col;
}

vec3 renderEra5Cosmos(vec2 uv) {
  // 2038 Velvet Deep Space + Flowing Volumetric Aurora + Distant Starfield
  vec3 col = mix(vec3(0.02, 0.03, 0.09), vec3(0.01, 0.014, 0.04), uv.y);

  // Crisp pinprick cosmic starfield
  vec2 sg = floor(uv * vec2(560.0, 315.0));
  float st = hash(sg);
  if (st > 0.9965) {
    float tw = 0.55 + 0.45 * sin(uTime * 3.0 + st * 90.0);
    col += vec3(0.88, 0.94, 1.0) * tw * 0.72;
  }

  // Flowing Aurora curtains
  vec2 p = vec2(uv.x * 3.0 - uTime * 0.12, uv.y * 2.0);
  float n = fbm(p + vec2(0.0, fbm(p * 1.4 + uTime * 0.08)));
  float curtain = smoothstep(0.38, 0.84, n) * smoothstep(0.14, 0.72, uv.y) * smoothstep(1.0, 0.55, uv.y);
  vec3 aCol = mix(vec3(0.12, 0.84, 0.92), vec3(0.62, 0.28, 0.95), smoothstep(0.2, 0.8, uv.x));
  aCol = mix(aCol, vec3(1.0, 0.68, 0.35), uBass * 0.45);
  col += aCol * curtain * (0.48 + uBass * 0.55);

  // Soft cosmic aperture glow behind The Veil
  vec2 core = vec2(0.68, 0.54);
  float dist = length((uv - core) * vec2(1.77, 1.0));
  col += vec3(0.45, 0.85, 1.0) * exp(-dist * 4.5) * (0.35 + uBass * 0.3);

  // Chrono-Dilate serene cyan-violet stillness tint
  col = mix(col, vec3(0.14, 0.36, 0.56) * (0.45 + dot(col, vec3(0.33))), uChrono * 0.52);
  return col;
}

void main() {
  if (uEpilogue > 0.5) {
    // Full-circle serene starry cosmos for the Epilogue!
    vec3 col = renderEra5Cosmos(vUv) * 0.85;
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
    col = mix(renderEra5Cosmos(vUv), renderEra1(vUv), uQuantumRetro * 0.65);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;
