/**
 * Shared GLSL hash / value-noise chunks. Shaders interpolate them with `${...}`; each compiled fragment shader must
 * include HASH_GLSL (and VALUE_NOISE_GLSL, after it) exactly once.
 */

/**
 * Classic sin-hash: vec2 -> [0, 1). `43758.5453` and `43758.5453123` round to the same float32, so the copies that
 * used the longer constant are unchanged.
 */
export const HASH_GLSL = /* glsl */ `
float hash12(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
`;

/** Bilinear value noise with a smoothstep fade, in [0, 1). Requires HASH_GLSL to be included before it. */
export const VALUE_NOISE_GLSL = /* glsl */ `
float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;
