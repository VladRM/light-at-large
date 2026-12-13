/**
 * Shared GLSL for the Ch IV "The Retina" (2024) world: the sky (skyBackdrop.glsl), the etched glass floor, the
 * light-pipe waveguides and the vitreous motes (RetinaEnvironment) all agree on the fovea (the optical axis the
 * lens rings frame) and on the hexagonal photoreceptor mosaic.
 */

/** Fovea direction seen from the camera: (azimuth from -Z towards +X, elevation) in radians. */
export const RETINA_FOVEA_AZ = 0.3;
export const RETINA_FOVEA_EL = 0.2;

export const RETINA_GLSL = /* glsl */ `
const vec2 RETINA_FOVEA = vec2(${RETINA_FOVEA_AZ.toFixed(3)}, ${RETINA_FOVEA_EL.toFixed(3)});
const vec3 RET_CHAMPAGNE = vec3(1.0, 0.80, 0.52);
const vec3 RET_ROSE = vec3(0.95, 0.42, 0.50);
const vec3 RET_WARM = vec3(1.0, 0.92, 0.80);
const vec3 RET_VIOLET = vec3(0.52, 0.36, 0.95);

// Hexagonal tiling (pointy-top rows, cell inradius 0.5): xy = offset from the cell centre, zw = cell id.
vec4 retinaHex(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 0.8660254)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);
}

// 0 at the cell centre, 0.5 on its edges.
float retinaHexDist(vec2 h) {
  h = abs(h);
  return max(dot(h, vec2(0.5, 0.8660254)), h.x);
}
`;
