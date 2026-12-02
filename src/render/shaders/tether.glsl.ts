/** Ch IV Hero <-> Echo Twin resonance tether (camera-facing bezier strip). */
export const TETHER_VERTEX = /* glsl */ `
attribute float aT;
attribute float aSide;
varying float vT;
varying float vSide;
void main() {
  vT = aT;
  vSide = aSide;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Hero <-> Echo Twin resonance filament: crisp core + soft glow, sync shimmer, lead guiding pulses.
export const TETHER_FRAGMENT = /* glsl */ `
precision highp float;
varying float vT;
varying float vSide;
uniform vec3 uColor;
uniform float uTime;
uniform float uOpacity;
uniform float uShimmer;
uniform float uFlow;
uniform float uElastic;
void main() {
  float d = abs(vSide);
  float core = exp(-d * d * 55.0);
  float glow = exp(-d * d * 5.0) * 0.32;
  float shimmer = uShimmer * (0.5 + 0.5 * sin(vT * 42.0 - uTime * 15.0));
  // Lead: bright pulses travel from the twin (t = 1) up to the hero (t = 0) — it is guiding you.
  float flow = uFlow * pow(0.5 + 0.5 * sin(vT * 13.0 + uTime * 9.0), 6.0);
  // Echo: soft elastic beading along the stretched filament.
  float bead = uElastic * pow(0.5 + 0.5 * sin(vT * 22.0 - uTime * 4.0), 4.0) * 0.45;
  float ends = smoothstep(0.0, 0.1, vT) * smoothstep(1.0, 0.9, vT);
  float a = (core * (0.7 + 0.55 * shimmer + 0.9 * flow + bead) + glow * (0.55 + 0.9 * shimmer + 0.6 * flow)) * uOpacity * ends;
  gl_FragColor = vec4(uColor * (1.0 + 0.5 * shimmer + 0.7 * flow), a);
}
`;
