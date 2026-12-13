import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** One static piece of a merge: a geometry placed by `matrix` in the merged object's local space. */
export interface GeomPiece {
  geometry: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  /** Optional flat vertex colour (hex, sRGB like a material colour), written into a `color` attribute. */
  color?: number;
}

const _obj = new THREE.Object3D();

/**
 * A piece placed exactly as a Mesh with this position / Euler rotation would be (the matrix comes from
 * Object3D.updateMatrix, so it equals the old per-mesh transform).
 */
export function placed(
  geometry: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  color?: number
): GeomPiece {
  _obj.position.set(x, y, z);
  _obj.rotation.set(rx, ry, rz);
  _obj.scale.set(1, 1, 1);
  _obj.updateMatrix();
  return { geometry, matrix: _obj.matrix.clone(), color };
}

const _col = new THREE.Color();

/**
 * Bakes static pieces into one geometry (one draw call): every piece is transformed into the shared local space,
 * only the attributes all pieces have are kept (plus `color` when the pieces carry vertex colours), and all
 * pieces are converted to non-indexed when they are not all indexed. Bounding box / sphere are computed from the
 * merged vertices, so frustum culling and transparent sorting see the real extent. Source geometries are left
 * untouched (callers dispose them when they were temporary).
 */
export function bakeMerged(pieces: readonly GeomPiece[]): THREE.BufferGeometry {
  if (pieces.length === 0) throw new Error('bakeMerged: no pieces');
  const indexed = pieces.every((p) => p.geometry.index !== null);
  let names = Object.keys(pieces[0].geometry.attributes);
  for (const p of pieces) names = names.filter((n) => p.geometry.getAttribute(n) !== undefined);
  names = names.filter((n) => n !== 'color');
  const withColor = pieces.some((p) => p.color !== undefined);

  const parts = pieces.map((p) => {
    const src = indexed || p.geometry.index === null ? p.geometry.clone() : p.geometry.toNonIndexed();
    src.applyMatrix4(p.matrix);
    const out = new THREE.BufferGeometry();
    for (const n of names) out.setAttribute(n, src.getAttribute(n));
    if (indexed && src.index) out.setIndex(src.index);
    if (withColor) {
      const count = src.getAttribute('position').count;
      const arr = new Float32Array(count * 3);
      // Same conversion as a material colour set from hex (sRGB -> linear working space).
      _col.setHex(p.color ?? 0xffffff);
      for (let i = 0; i < count; i++) {
        arr[i * 3] = _col.r;
        arr[i * 3 + 1] = _col.g;
        arr[i * 3 + 2] = _col.b;
      }
      out.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    return out;
  });
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error('bakeMerged: incompatible geometries');
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}
