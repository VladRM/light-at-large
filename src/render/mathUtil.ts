/** Small scalar helpers shared by the renderer's per-frame code (no allocation). */

// The implementations live in core so the sim can use them without importing from render.
export { smooth01, smoothstep } from '../core/math';
