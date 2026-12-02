/** Ch II Double-Slit Chamber backdrop: calm two-source interference behind the play line. */
export const INTERFERENCE_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const INTERFERENCE_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uBass;
uniform float uAspect;

void main() {
  // Calm physical two-source wave interference radiating from the two slits on the left edge (x = 0)
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  vec2 slit1 = vec2(0.0, 0.34);
  vec2 slit2 = vec2(0.0, 0.66);

  float d1 = length(p - slit1);
  float d2 = length(p - slit2);

  // Two coherent radial waves interfering constructively and destructively across the chamber
  float k = 15.5;
  float w = uTime * 3.8;
  float wave1 = cos(d1 * k - w);
  float wave2 = cos(d2 * k - w);
  float sum = 0.5 * (wave1 + wave2); // [-1, 1]
  float intensity = sum * sum;       // |psi|^2 constructive fringes

  // Crisp subtle wavefront crests + smooth constructive bands
  float crest = smoothstep(0.55, 0.98, intensity);
  float envX = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
  float envY = smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
  float atten = 1.0 / (1.0 + vUv.x * 0.65);

  vec3 col = mix(vec3(0.24, 0.82, 0.94), vec3(1.0, 0.82, 0.32), crest * 0.45);
  float alpha = (intensity * 0.11 + crest * 0.06) * envX * envY * atten * (0.9 + uBass * 0.28);
  gl_FragColor = vec4(col, alpha);
}
`;
