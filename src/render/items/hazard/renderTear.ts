import * as THREE from 'three';
import { markShared } from '../../dispose';

export interface Ch3TrapAssets {
  mat: THREE.ShaderMaterial;
  wireMat: THREE.LineBasicMaterial;
  geoms: THREE.BufferGeometry[];
  edges: THREE.BufferGeometry[];
  decalGeom: THREE.BufferGeometry;
  decalMat: THREE.MeshBasicMaterial;
}

let ch3Trap: Ch3TrapAssets | null = null;

/** Animate the shared render-tear shader (no-op until a Ch III skin first built it). */
export function tickCh3Trap(time: number): void {
  if (ch3Trap) ch3Trap.mat.uniforms.uTime.value = time;
}

/** Shared Ch III render-tear trap assets (built once, animated via a single uTime uniform). */
export function getCh3TrapAssets(): Ch3TrapAssets {
  if (ch3Trap) return ch3Trap;
  // Jagged torn-polygon outlines in the up-oriented local frame (x in [-0.25, 0.25], y in [-0.5, 0.22])
  const variants: [number, number][][] = [
    [[-0.25, -0.5], [0.25, -0.5], [0.21, -0.27], [0.25, -0.12], [0.11, -0.02], [0.17, 0.07], [0.02, 0.22], [-0.07, 0.05], [-0.2, 0.09], [-0.15, -0.12], [-0.25, -0.24]],
    [[-0.24, -0.5], [0.23, -0.5], [0.25, -0.33], [0.14, -0.2], [0.2, -0.04], [0.06, 0.12], [-0.03, 0.2], [-0.1, 0.0], [-0.25, -0.06], [-0.18, -0.3]],
    [[-0.22, -0.5], [0.25, -0.5], [0.18, -0.36], [0.24, -0.18], [0.08, 0.04], [0.12, 0.16], [-0.02, 0.1], [-0.16, 0.18], [-0.12, -0.05], [-0.25, -0.2]]
  ];
  const geoms: THREE.BufferGeometry[] = [];
  const edges: THREE.BufferGeometry[] = [];
  variants.forEach((pts, vi) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    shape.lineTo(pts[0][0], pts[0][1]);
    const g = new THREE.ShapeGeometry(shape);
    const n = g.attributes.position.count;
    g.setAttribute('aPlane', new THREE.BufferAttribute(new Float32Array(n).fill(vi), 1));
    geoms.push(g);
    edges.push(new THREE.EdgesGeometry(g));
  });
  const mat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute float aPlane;
      uniform float uTime;
      varying vec2 vLocal;
      varying float vPlane;
      void main() {
        vec3 p = position;
        // Jittering tip vertex (quantized to 12 Hz like a vertex-snapping software rasterizer)
        float q = floor(uTime * 12.0) + aPlane * 7.0;
        float j = step(0.1, p.y) * (fract(sin(q * 7.13) * 917.3) - 0.5) * 0.07;
        p.x += j;
        p.y += abs(j) * 0.4;
        vLocal = position.xy;
        vPlane = aPlane;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      varying vec2 vLocal;
      varying float vPlane;
      void main() {
        float f = floor(uTime * 18.0);
        float h = fract(sin(f * 12.9898 + vPlane * 4.1) * 43758.5453);
        // Diagonal Z-fight bands that re-shuffle every frame-step, interleaved with scanline fighting
        float bands = step(0.5, fract((vLocal.x * 0.8 + vLocal.y) * 7.0 + h * 3.0));
        float scan = step(0.5, fract(floor(gl_FragCoord.y / 3.0) * 0.5 + h));
        float pick = mix(bands, scan, step(0.72, h));
        vec3 crimson = vec3(1.0, 0.23, 0.49);
        vec3 indigo = vec3(0.11, 0.09, 0.3);
        vec3 col = mix(indigo, crimson, pick);
        // Hot rim near the jagged top so the lethal edge reads first
        col += crimson * smoothstep(-0.05, 0.22, vLocal.y) * 0.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    uniforms: { uTime: { value: 0 } },
    side: THREE.DoubleSide
  });
  const decalGeom = new THREE.PlaneGeometry(0.7, 0.7);
  decalGeom.rotateX(-Math.PI / 2);
  // Cached for the session and reused by every chapter build: flagged shared so chapter disposal keeps them.
  ch3Trap = {
    mat: markShared(mat),
    wireMat: markShared(new THREE.LineBasicMaterial({ color: 0xff5a8c })),
    geoms: geoms.map(markShared),
    edges: edges.map(markShared),
    decalGeom: markShared(decalGeom),
    decalMat: markShared(
      new THREE.MeshBasicMaterial({ color: 0x2a1446, transparent: true, opacity: 0.85, depthWrite: false })
    )
  };
  return ch3Trap;
}
