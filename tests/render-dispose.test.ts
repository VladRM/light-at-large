import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { disposeObject3D, markShared } from '../src/render/dispose';
import { buildChapterVisuals } from './item-visuals-harness';

function disposeCounter(target: THREE.EventDispatcher<{ dispose: object }>): { count: number } {
  const c = { count: 0 };
  target.addEventListener('dispose', () => c.count++);
  return c;
}

describe('disposeObject3D', () => {
  it('disposes instanced meshes (their instance buffers), geometry and material', () => {
    const geom = new THREE.BoxGeometry();
    const mat = new THREE.MeshBasicMaterial();
    const inst = new THREE.InstancedMesh(geom, mat, 4);
    const root = new THREE.Group();
    root.add(new THREE.Group().add(inst));
    const instDisposed = disposeCounter(inst);
    const geomDisposed = disposeCounter(geom);
    const matDisposed = disposeCounter(mat);
    disposeObject3D(root);
    expect(instDisposed.count).toBe(1);
    expect(geomDisposed.count).toBe(1);
    expect(matDisposed.count).toBe(1);
  });

  it('keeps shared resources and instanced meshes listed in keep', () => {
    const geom = markShared(new THREE.BoxGeometry());
    const mat = new THREE.MeshBasicMaterial();
    const inst = new THREE.InstancedMesh(geom, mat, 4);
    const instDisposed = disposeCounter(inst);
    const geomDisposed = disposeCounter(geom);
    disposeObject3D(inst, new Set([inst]));
    expect(instDisposed.count).toBe(0);
    expect(geomDisposed.count).toBe(0);
  });

  it("frees the era-0 doorway's tick ring instances", () => {
    // Ch I in the Afterimage skin: every doorway gate carries a 16-tick InstancedMesh.
    const { group } = buildChapterVisuals(1, 0);
    const counters: { count: number }[] = [];
    group.traverse((o) => {
      if ((o as THREE.InstancedMesh).isInstancedMesh) counters.push(disposeCounter(o as THREE.InstancedMesh));
    });
    expect(counters.length).toBeGreaterThan(0);
    disposeObject3D(group);
    expect(counters.every((c) => c.count === 1)).toBe(true);
  });
});
