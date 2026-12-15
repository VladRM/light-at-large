import * as THREE from 'three';
import type { LevelItem } from '../../../core/types';
import { mergeSplinterKnot, type ShardPivot, type SplinterUniforms } from './splinterMerge';

/** A built caustic splinter's animated handles (updateHazard). */
export interface CausticKnotParts {
  /** On-beat jolt uniforms shared by every merged material of the knot. */
  uniforms: SplinterUniforms;
  /** The hot materials (fracture lines, rims, glows, hull) flashed on the beat, and their rest colours. */
  hot: (THREE.MeshBasicMaterial | THREE.LineBasicMaterial)[];
  hotBase: THREE.Color[];
}

export function causticKnotKey(item: LevelItem, x: number): string {
  return `${Math.round(x * 100)}|${item.y}|${item.mirror ?? 'top'}|${item.dir ?? 'up'}`;
}

/**
 * Ch IV mirrored Wave Form hazard ('caustic_knot'): a CAUSTIC SPLINTER. A shattered fragment of the eye's
 * own lens: near-black glass shards with hot fracture lines, splayed unevenly with sharp points outward.
 * Floor splinters burst up out of the glass like a spray of broken glass; floating ones (dir 'down') are a
 * lopsided splinter burst. Adjacent splinters of a fringe are joined by a cracked, thorny link (the gap
 * between their hitboxes is narrower than the wave). Hero side: crimson fractures; twin side: magenta.
 * Deliberately none of the pickup vocabulary (no ring, no round glow, no bright centre, no gold, no spin).
 * Built in the up-oriented local frame of `place()`: the physics box is x in [-0.25, 0.25],
 * y in [-0.46, 0.22] (floating ones centre on y = -0.12).
 * The pieces are built as pivot Groups (one per shard) and then merged into one mesh per material
 * (splinterMerge.ts: ~6-7 draw calls per knot instead of 30-50); the per-shard on-beat jolt runs in the vertex
 * shader, driven by the returned parts' uniforms (set in updateHazard).
 */
export function buildCausticKnot(
  grp: THREE.Group,
  item: LevelItem,
  twinSpace: boolean,
  causticKnotKeys: ReadonlySet<string>
): CausticKnotParts {
  let seedN = 0;
  const rnd = (): number => {
    const v = Math.sin(item.id * 12.9898 + ++seedN * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  // Visual scale only (~13% larger than the physics box; floor shards stay rooted on the glass).
  const S = 1.13;
  // Rim = the shard's hot outline; crack = the hotter (never white, never gold) fracture line inside.
  const hotCol = new THREE.Color(twinSpace ? 0xff2fb8 : 0xff2a40);
  const crackCol = new THREE.Color(twinSpace ? 0xff6ad6 : 0xff5a62);
  const glassMat = new THREE.MeshStandardMaterial({
    color: twinSpace ? 0x2a1032 : 0x2a0e18,
    emissive: twinSpace ? 0x921480 : 0x7e1024,
    emissiveIntensity: twinSpace ? 0.92 : 0.86,
    metalness: 0.88,
    roughness: 0.16,
    flatShading: true
  });
  const hotMat = new THREE.MeshBasicMaterial({ color: crackCol.clone() });
  const edgeMat = new THREE.LineBasicMaterial({ color: crackCol.clone() });
  const rimMat = new THREE.MeshBasicMaterial({ color: hotCol.clone(), side: THREE.DoubleSide });
  // Faint shape-following glow (outer, around each silhouette) and inner crack glow: additive, low opacity.
  const glowMat = new THREE.MeshBasicMaterial({
    color: hotCol.clone(),
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const crackGlowMat = new THREE.MeshBasicMaterial({
    color: crackCol.clone(),
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const hot: CausticKnotParts['hot'] = [hotMat, edgeMat, rimMat, glowMat, crackGlowMat];
  const hotBase = [crackCol.clone(), crackCol.clone(), hotCol.clone(), hotCol.clone(), crackCol.clone()];
  /** Every shard's pivot group with its rest turn and jolt seed, for the merge. */
  const shards = new Map<THREE.Object3D, ShardPivot>();

  /** Mitred outward offset of a CCW polygon (sharp tips are clamped so they stay sharp, not spiky). */
  const inflate = (pts: THREE.Vector2[], d: number): THREE.Vector2[] => {
    const n = pts.length;
    return pts.map((p, i) => {
      const a = pts[(i + n - 1) % n];
      const b = pts[(i + 1) % n];
      const e1 = new THREE.Vector2().subVectors(p, a).normalize();
      const e2 = new THREE.Vector2().subVectors(b, p).normalize();
      const n1 = new THREE.Vector2(e1.y, -e1.x);
      const n2 = new THREE.Vector2(e2.y, -e2.x);
      const m = new THREE.Vector2().addVectors(n1, n2);
      if (m.lengthSq() < 1e-8) m.copy(n1);
      m.normalize();
      const k = Math.min(d / Math.max(m.dot(n1), 0.2), d * 2.4);
      return new THREE.Vector2(p.x + m.x * k, p.y + m.y * k);
    });
  };

  /** One shard pointing along +y from its root: a kinked, irregular sliver with a hot fracture line inside. */
  const shard = (len0: number, width: number, rootX: number, rootY: number, angle: number): void => {
    const len = len0 * S;
    const w = width * S;
    const kink = (rnd() - 0.5) * w * 0.5;
    const outline = [
      new THREE.Vector2(-w * 0.5, 0),
      new THREE.Vector2(w * 0.5, 0),
      new THREE.Vector2(w * (0.22 + rnd() * 0.12) + kink, len * (0.48 + rnd() * 0.14)),
      new THREE.Vector2(kink * 0.4, len),
      new THREE.Vector2(-w * (0.3 + rnd() * 0.12), len * (0.3 + rnd() * 0.2))
    ];
    const shape = new THREE.Shape(outline);
    const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
    geom.translate(0, 0, -0.035);
    const pivot = new THREE.Group();
    const body = new THREE.Mesh(geom, glassMat);
    body.rotation.y = (rnd() - 0.5) * 0.9;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom), edgeMat);
    edges.rotation.y = body.rotation.y;
    // Dark glass -> hot rim -> faint glow: a thick crimson/magenta outline just behind the glass, so the
    // silhouette reads against the dark purple sky (the shard's own glass stays dark inside it).
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(inflate(outline, 0.024))), rimMat);
    rim.position.z = -0.045;
    rim.rotation.y = body.rotation.y;
    const glow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(inflate(outline, 0.07))), glowMat);
    glow.position.z = -0.055;
    glow.rotation.y = body.rotation.y;
    // Hot fracture line running up the shard (a jagged sliver just in front of the glass) + its faint glow
    const cw = w * 0.24;
    const crackPts = [
      new THREE.Vector2(-cw, len * 0.06),
      new THREE.Vector2(cw, len * 0.06),
      new THREE.Vector2(cw * 0.6 + kink * 0.5, len * 0.5),
      new THREE.Vector2(kink * 0.35, len * 0.88),
      new THREE.Vector2(-cw * 0.4 + kink * 0.3, len * 0.45)
    ];
    const crackMesh = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(crackPts)), hotMat);
    crackMesh.position.z = 0.045;
    crackMesh.rotation.y = body.rotation.y;
    const crackGlow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(inflate(crackPts, 0.022))), crackGlowMat);
    crackGlow.position.z = 0.04;
    crackGlow.rotation.y = body.rotation.y;
    pivot.add(glow, rim, body, edges, crackGlow, crackMesh);
    // Floor-rooted shards sit their tilted base on the glass instead of cutting through it.
    const y0 = rootY <= -0.5 ? -0.5 + 0.5 * w * Math.abs(Math.sin(angle)) : rootY;
    pivot.position.set(rootX, y0, 0);
    pivot.rotation.z = angle;
    shards.set(pivot, { baseRot: angle, seed: seedN * 7 });
    grp.add(pivot);
  };

  const cy = -0.12;
  if (item.dir !== 'down') {
    // Floor spray: a tall leaning blade, two flanking blades splayed outward, short shards at the root.
    const lean = (rnd() - 0.5) * 0.24;
    shard(0.72, 0.24, (rnd() - 0.5) * 0.06, -0.5, lean);
    shard(0.5 + rnd() * 0.08, 0.2, -0.08, -0.5, 0.42 + rnd() * 0.2);
    shard(0.44 + rnd() * 0.1, 0.19, 0.09, -0.5, -0.45 - rnd() * 0.2);
    shard(0.26, 0.15, -0.16, -0.5, 1.0 + rnd() * 0.2);
    shard(0.22, 0.14, 0.17, -0.5, -1.05 - rnd() * 0.2);
  } else {
    // Floating: a broken chunk of lens (a dark, lopsided crystal with hot fracture edges) with five
    // splinters of very uneven length jutting from its faces. Lopsided on purpose: never a star or a gem.
    const chunkGeom = new THREE.DodecahedronGeometry(0.17 * S, 0);
    chunkGeom.scale(1.0 + rnd() * 0.35, 0.75 + rnd() * 0.3, 0.8);
    const chunk = new THREE.Mesh(chunkGeom, glassMat);
    chunk.position.y = cy;
    chunk.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    const chunkEdges = new THREE.LineSegments(new THREE.EdgesGeometry(chunkGeom), edgeMat);
    chunkEdges.position.copy(chunk.position);
    chunkEdges.rotation.copy(chunk.rotation);
    // Hot rim around the chunk (inverted hull: back faces of a slightly larger copy)
    const hullMat = new THREE.MeshBasicMaterial({ color: hotCol.clone(), side: THREE.BackSide });
    hot.push(hullMat);
    hotBase.push(hotCol.clone());
    const hull = new THREE.Mesh(chunkGeom, hullMat);
    hull.position.copy(chunk.position);
    hull.rotation.copy(chunk.rotation);
    hull.scale.setScalar(1.2);
    grp.add(hull, chunk, chunkEdges);
    // Bunched, uneven fan (two long blades nearly crossing, short splinters elsewhere, one wide gap),
    // so the silhouette never settles into a regular star.
    const fan: [number, number, number][] = [
      [0, 0.38, 0.2],
      [0.5, 0.24, 0.15],
      [2.05, 0.33, 0.22],
      [3.25, 0.17, 0.13],
      [3.95, 0.27, 0.18]
    ];
    const off = rnd() * Math.PI * 2;
    for (const [da, len, w] of fan) {
      const a = off + da + (rnd() - 0.5) * 0.3;
      const r0 = 0.08 * S;
      shard(len + rnd() * 0.04, w, Math.cos(a) * r0, cy + Math.sin(a) * r0, a - Math.PI / 2);
    }
  }

  // Fringe: a cracked, thorny link to the next splinter (+1 in world x); place() may mirror x by PI rotation.
  if (causticKnotKeys.has(causticKnotKey(item, item.x + 1))) {
    const flipX = twinSpace ? item.dir !== 'down' : item.dir === 'down';
    const dx = flipX ? -1 : 1;
    const ly = item.dir === 'down' ? cy : -0.3;
    const pts: THREE.Vector2[] = [];
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const zig = i === 0 || i === steps ? 0 : (i % 2 === 0 ? 1 : -1) * (0.012 + rnd() * 0.018);
      pts.push(new THREE.Vector2(dx * (0.22 + t * 0.56), ly + zig));
    }
    for (let i = 0; i < steps; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const segLen = p0.distanceTo(p1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.012, 0.026, 0.02), hotMat);
      seg.position.set((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5, 0.05);
      seg.rotation.z = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      grp.add(seg);
    }
    // The dark glass splinter-bar the crack runs through
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.075, 0.08), glassMat);
    bar.position.set(dx * 0.5, ly, 0);
    bar.rotation.z = (rnd() - 0.5) * 0.08;
    const barRim = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.115), rimMat);
    barRim.position.set(bar.position.x, ly, -0.05);
    barRim.rotation.z = bar.rotation.z;
    grp.add(barRim, bar);
    // Two thorns off the link, one each way
    const m1 = pts[2];
    const m2 = pts[4];
    shard(0.16, 0.09, m1.x, m1.y, 0.4 * dx);
    shard(0.14, 0.09, m2.x, m2.y, Math.PI - 0.35 * dx);
  }

  return { uniforms: mergeSplinterKnot(grp, shards), hot, hotBase };
}

/** Keys of every caustic_knot hazard of a chapter (a splinter links to its +1 neighbour when one exists). */
export function collectCausticKnotKeys(items: readonly LevelItem[]): Set<string> {
  const keys = new Set<string>();
  for (const item of items) {
    if (item.kind === 'hazard' && item.visualStyle === 'caustic_knot') keys.add(causticKnotKey(item, item.x));
  }
  return keys;
}
