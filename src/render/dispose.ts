import * as THREE from 'three';

/** A GPU resource that can be flagged as shared (geometries, materials and textures all carry `userData`). */
type Resource = THREE.BufferGeometry | THREE.Material | THREE.Texture;

/**
 * Flags a resource as shared across chapters (cached geometry / material / texture), so
 * `disposeObject3D` never frees it. Returns the resource for inline use.
 */
export function markShared<T extends Resource>(res: T): T {
  res.userData.shared = true;
  return res;
}

function isKept(res: Resource, keep: ReadonlySet<object> | undefined): boolean {
  return res.userData.shared === true || (keep !== undefined && keep.has(res));
}

function disposeTexture(tex: THREE.Texture, keep: ReadonlySet<object> | undefined, seen: Set<object>): void {
  if (seen.has(tex)) return;
  seen.add(tex);
  if (!isKept(tex, keep)) tex.dispose();
}

function disposeMaterial(mat: THREE.Material, keep: ReadonlySet<object> | undefined, seen: Set<object>): void {
  if (seen.has(mat)) return;
  seen.add(mat);
  if (isKept(mat, keep)) return;
  // Textures in material slots (map, emissiveMap, ...) and in ShaderMaterial uniforms.
  for (const value of Object.values(mat)) {
    if (value && (value as THREE.Texture).isTexture) disposeTexture(value as THREE.Texture, keep, seen);
  }
  const uniforms = (mat as THREE.ShaderMaterial).uniforms as Record<string, THREE.IUniform> | undefined;
  if (uniforms) {
    for (const u of Object.values(uniforms)) {
      const v = u?.value as THREE.Texture | undefined;
      if (v && v.isTexture) disposeTexture(v, keep, seen);
    }
  }
  mat.dispose();
}

/**
 * Frees the GPU resources (geometries, every material of array materials, and their textures, plus the
 * instance-matrix / instance-colour buffers of instanced meshes) of `root` and its descendants. Resources flagged
 * with `markShared` or listed in `keep` (an instanced mesh itself may be listed too) are left alone. The objects
 * themselves are not detached from their parent.
 */
export function disposeObject3D(root: THREE.Object3D, keep?: ReadonlySet<object>): void {
  const seen = new Set<object>();
  root.traverse((o) => {
    // InstancedMesh.dispose() makes the renderer drop its instance attribute buffers (not freed with the geometry).
    if ((o as THREE.InstancedMesh).isInstancedMesh && !(keep !== undefined && keep.has(o))) {
      (o as THREE.InstancedMesh).dispose();
    }
    const mesh = o as THREE.Mesh;
    const geom = mesh.geometry as THREE.BufferGeometry | undefined;
    if (geom && geom.isBufferGeometry && !seen.has(geom)) {
      seen.add(geom);
      if (!isKept(geom, keep)) geom.dispose();
    }
    const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!m) return;
    for (const mm of Array.isArray(m) ? m : [m]) disposeMaterial(mm, keep, seen);
  });
}
