/** Small pure scalar helpers shared by core (sim) and render. Render re-exports these from render/mathUtil.ts. */

/** Smoothstep of t over [0, 1]: 0 below 0, 1 above 1, a cubic ease between. */
export function smooth01(t: number): number {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/** GLSL-style smoothstep: smooth01 of x mapped from [e0, e1]. */
export function smoothstep(e0: number, e1: number, x: number): number {
  return smooth01((x - e0) / (e1 - e0));
}
