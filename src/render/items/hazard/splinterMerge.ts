import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Per-knot jolt uniforms, shared by every patched material of one caustic knot (updateHazard writes them).
 * `uSplinterPhase` = (tick * 91.7 + itemId * 13.1) mod 2PI, reduced on the CPU in double precision so the GPU
 * gets the same per-shard j = sin((tick + seed) * 91.7 + itemId * 13.1) as the old per-object JS code.
 */
export interface SplinterUniforms {
  uSplinterCrackle: THREE.IUniform<number>;
  uSplinterPhase: THREE.IUniform<number>;
}

const TAU = Math.PI * 2;

/** Angle reduced to [0, 2PI) in double precision (keeps the GPU sin() argument small). */
export function wrapAngle(a: number): number {
  return a - Math.floor(a / TAU) * TAU;
}

/**
 * Vertex jolt: each shard rotates about its own pivot by d = crackle * j * 0.09 and stretches along its own
 * length axis (the pivot's local y) by 1 + crackle * (0.07 + 0.05|j|), exactly as the old pivot transform
 * T(pivot) * Rz(baseRot + d) * S applied to the rest-pose children did:
 *   p' = pivot + Rz(baseRot + d) * S * Rz(-baseRot) * (p - pivot).
 * splinterA = (pivot.x, pivot.y, baseRot, seed * 91.7 mod 2PI); splinterOn = 0 for non-shard pieces.
 * Only positions move: the glass is flatShading (normals come from screen-space derivatives) and the rest
 * are unlit basic / line materials, so normals never need re-rotating.
 */
const VERT_DECL = /* glsl */ `
attribute vec4 splinterA;
attribute float splinterOn;
uniform float uSplinterCrackle;
uniform float uSplinterPhase;
`;
const VERT_JOLT = /* glsl */ `
if (splinterOn > 0.5 && uSplinterCrackle > 0.0) {
  float sj = sin(uSplinterPhase + splinterA.w);
  float sa = splinterA.z + uSplinterCrackle * sj * 0.09;
  float sy = 1.0 + uSplinterCrackle * (0.07 + 0.05 * abs(sj));
  vec2 sq = transformed.xy - splinterA.xy;
  float sc0 = cos(splinterA.z);
  float ss0 = sin(splinterA.z);
  vec2 sl = vec2(sc0 * sq.x + ss0 * sq.y, (-ss0 * sq.x + sc0 * sq.y) * sy);
  float sc1 = cos(sa);
  float ss1 = sin(sa);
  transformed.xy = splinterA.xy + vec2(sc1 * sl.x - ss1 * sl.y, ss1 * sl.x + sc1 * sl.y);
}
`;

/** A shard's pivot group: its rest turn about Z and its jolt seed. */
export interface ShardPivot {
  baseRot: number;
  seed: number;
}

function patchMaterial(mat: THREE.Material, u: SplinterUniforms): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSplinterCrackle = u.uSplinterCrackle;
    shader.uniforms.uSplinterPhase = u.uSplinterPhase;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_DECL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_JOLT}`);
  };
  // Never share a program with an unpatched material of the same type.
  mat.customProgramCacheKey = () => 'splinter-jolt-v1';
}

interface Piece {
  geom: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  /** null for pieces that never move (chunk, hull, link bar / crack). */
  shard: { px: number; py: number; baseRot: number; seedPhase: number } | null;
}

interface Batch {
  material: THREE.Material;
  lines: boolean;
  pieces: Piece[];
}

/** One piece baked into group space at rest, stripped to position (+ normal for meshes) plus the jolt attributes. */
function bakePiece(p: Piece, lines: boolean): THREE.BufferGeometry {
  const src = p.geom.index !== null ? p.geom.toNonIndexed() : p.geom.clone();
  src.applyMatrix4(p.matrix);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', src.getAttribute('position'));
  if (!lines) {
    const n = src.getAttribute('normal');
    if (n) out.setAttribute('normal', n);
    else out.computeVertexNormals();
  }
  const count = src.getAttribute('position').count;
  const a = new Float32Array(count * 4);
  const on = new Float32Array(count);
  if (p.shard) {
    const { px, py, baseRot, seedPhase } = p.shard;
    for (let i = 0; i < count; i++) {
      a[i * 4] = px;
      a[i * 4 + 1] = py;
      a[i * 4 + 2] = baseRot;
      a[i * 4 + 3] = seedPhase;
      on[i] = 1;
    }
  }
  out.setAttribute('splinterA', new THREE.BufferAttribute(a, 4));
  out.setAttribute('splinterOn', new THREE.BufferAttribute(on, 1));
  src.dispose();
  return out;
}

/**
 * Collapses a built caustic knot (pivot Groups of glow / rim / body / edges / crackGlow / crackMesh per shard,
 * plus chunk / hull / link pieces) into one Mesh / LineSegments per material, baked at the rest pose (so it is
 * pixel-identical at rest and frustum culling sees the real shape). Shard pivots (the children listed in
 * `shards`, with their baseRot / seed) become per-vertex attributes and the materials get the vertex jolt above.
 * Returns the uniforms driving the jolt. The per-piece geometries are disposed.
 */
export function mergeSplinterKnot(grp: THREE.Group, shards: ReadonlyMap<THREE.Object3D, ShardPivot>): SplinterUniforms {
  const uniforms: SplinterUniforms = { uSplinterCrackle: { value: 0 }, uSplinterPhase: { value: 0 } };
  const batches: Batch[] = [];
  const sources = new Set<THREE.BufferGeometry>();

  const add = (o: THREE.Object3D, matrix: THREE.Matrix4, shard: Piece['shard']): void => {
    const m = o as THREE.Mesh | THREE.LineSegments;
    if (!(m as THREE.Mesh).isMesh && !(m as THREE.LineSegments).isLineSegments) return;
    const material = m.material as THREE.Material;
    const lines = (m as THREE.LineSegments).isLineSegments === true;
    let b = batches.find((x) => x.material === material && x.lines === lines);
    if (!b) {
      b = { material, lines, pieces: [] };
      batches.push(b);
    }
    b.pieces.push({ geom: m.geometry, matrix, shard });
    sources.add(m.geometry);
  };

  for (const child of grp.children) {
    child.updateMatrix();
    const sd = shards.get(child);
    if (sd) {
      const shard = {
        px: child.position.x,
        py: child.position.y,
        baseRot: sd.baseRot,
        seedPhase: wrapAngle(sd.seed * 91.7)
      };
      for (const part of child.children) {
        part.updateMatrix();
        add(part, new THREE.Matrix4().multiplyMatrices(child.matrix, part.matrix), shard);
      }
    } else {
      add(child, child.matrix.clone(), null);
    }
  }

  const merged: THREE.Object3D[] = [];
  // A material is patched once even if it ended up in two batches (mesh and line pieces).
  const patched = new Set<THREE.Material>();
  for (const b of batches) {
    const parts = b.pieces.map((p) => bakePiece(p, b.lines));
    const geom = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!geom) throw new Error('mergeSplinterKnot: incompatible geometries');
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    // Head-room for the on-beat jolt (<= ~0.1 rad about each pivot, <= 12% stretch) so culling never clips it.
    if (geom.boundingSphere) geom.boundingSphere.radius += 0.15;
    if (!patched.has(b.material)) {
      patched.add(b.material);
      patchMaterial(b.material, uniforms);
    }
    merged.push(b.lines ? new THREE.LineSegments(geom, b.material) : new THREE.Mesh(geom, b.material));
  }

  for (const g of sources) g.dispose();
  grp.clear();
  grp.add(...merged);
  return uniforms;
}
