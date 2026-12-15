import * as THREE from 'three';
import { CORRIDOR_LANE_WIDTH, corridorLaneZ } from '../../core/constants';
import type { LevelItem } from '../../core/types';
import { FLARE_EMISSIVE, FLARE_WIRE, lockInFlare, itemLayout } from './common';
import { smooth01 } from '../mathUtil';
import { bakeMerged, placed, type GeomPiece } from '../mergeStatic';
import type { BuiltItemWith, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

/** Ch III bulkhead observer render-in: its fadeable solids and outlines, and the lock-in light pop state. */
interface BulkheadParts {
  mats: THREE.Material[];
  wires: THREE.LineBasicMaterial[];
  /** The lit solids and their base emissive, so the flare settles back exactly. */
  lit: THREE.MeshStandardMaterial[];
  litBase: { hex: number; k: number }[];
  /** `time` the hero locked the bulkhead in (undefined = not locked in). */
  popStart: number | undefined;
}

/** Low laser tripwires have nothing to animate; bulkheads fade in as the hero approaches. */
interface CorridorParts {
  bulkhead?: BulkheadParts;
}

function buildCorridor(item: LevelItem & { kind: 'corridor_obstacle' }, ctx: ItemBuildContext): BuiltItemWith<CorridorParts> {
  const { cx } = itemLayout(item, ctx.era);
  const { tex } = ctx;
  const grp = new THREE.Group();
  const lanes = item.lanes ?? [-1];
  const isLow = item.corridorKind === 'low_bar';
  if (isLow) {
    // 1998 Dual-Emitter Laser Tripwire Gate: angled dark-steel emitter posts firing twin razor-sharp laser beams!
    // Every opaque part is static, so all lanes bake into two meshes: the lit steel posts and one vertex-coloured
    // mesh for the unlit parts (cyan trims, amber lenses + beams, incandescent filaments). Only the translucent
    // veil of each lane stays its own mesh (transparent pieces keep their own depth sort).
    const barW = CORRIDOR_LANE_WIDTH * 0.84;
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x1e2240,
      emissive: 0x102844,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.28,
      flatShading: true
    });
    const litMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const housingG = new THREE.BoxGeometry(0.44, 0.88, 0.28);
    const footG = new THREE.BoxGeometry(0.62, 0.14, 0.36);
    const trimG = new THREE.BoxGeometry(0.48, 0.06, 0.32);
    const lensG = new THREE.BoxGeometry(0.16, 0.12, 0.08);
    const beamG = new THREE.CylinderGeometry(0.055, 0.055, barW, 8);
    const filamentG = new THREE.CylinderGeometry(0.025, 0.025, barW, 6);
    const posts: GeomPiece[] = [];
    const lit: GeomPiece[] = [];
    for (const lane of lanes) {
      const laneZ = corridorLaneZ(lane);
      for (const side of [-1, 1]) {
        const pz = laneZ + side * (barW * 0.5);
        // Emitter apertures facing inward across the lane
        for (const by of [0.38, 0.72]) lit.push(placed(lensG, 0, by, pz - side * 0.14, 0, 0, 0, 0xffa828));
        posts.push(placed(housingG, 0, 0.44, pz), placed(footG, 0, 0.07, pz));
        lit.push(placed(trimG, 0, 0.16, pz, 0, 0, 0, 0x00e5ff));
      }
      // Twin razor-sharp horizontal laser beams + incandescent core filaments
      for (const by of [0.38, 0.72]) {
        lit.push(
          placed(beamG, 0, by, laneZ, Math.PI / 2, 0, 0, 0xffa828),
          placed(filamentG, 0, by, laneZ, Math.PI / 2, 0, 0, 0xfff4c2)
        );
      }
    }
    grp.add(new THREE.Mesh(bakeMerged(posts), postMat), new THREE.Mesh(bakeMerged(lit), litMat));
    for (const g of [housingG, footG, trimG, lensG, beamG, filamentG]) g.dispose();
    // ...and the delicate veil of each lane
    const veilGeom = new THREE.PlaneGeometry(barW, 0.36);
    const veilMat = new THREE.MeshBasicMaterial({
      color: 0xff8822,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide
    });
    for (const lane of lanes) {
      const veil = new THREE.Mesh(veilGeom, veilMat);
      veil.rotation.y = Math.PI / 2;
      veil.position.set(0, 0.55, corridorLaneZ(lane));
      grp.add(veil);
    }
  } else {
    // 1998 Half-Life / Unreal Machined Armored Blast Bulkhead:
    // Beveled steel armor plating, horizontal blast louvers, twin vertical edge warning strips & hazard kickplate!
    // The solids fade in together (updateCorridor), so they are translucent while the hero approaches and
    // three.js depth-sorts each object: only pieces that sit at the same depth along every view (the louvers,
    // their lips, each pair of chevrons) are merged; the rest stay separate so the fade composites as before.
    // Materials are shared by all lanes of the item (they always carry identical values).
    const h = 3.2;
    const laneW = CORRIDOR_LANE_WIDTH * 0.76;
    const armorMat = new THREE.MeshStandardMaterial({
      map: tex.polyPanel,
      color: 0x525a8c,
      emissive: 0x1e224a,
      emissiveIntensity: 0.55,
      metalness: 0.62,
      roughness: 0.34
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1b203d,
      emissive: 0x121530,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.26,
      flatShading: true
    });
    const ribTrimMat = new THREE.MeshBasicMaterial({ color: 0x6f98cc });
    const crimsonMat = new THREE.MeshBasicMaterial({ color: 0xff3b70 });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xffb840 });
    const bodyWireMat = new THREE.LineBasicMaterial({ color: 0x6d92c8, transparent: true, opacity: 0.55 });
    const ribWireMat = new THREE.LineBasicMaterial({ color: 0x3a78c0, transparent: true, opacity: 0.9 });
    const bodyGeom = new THREE.BoxGeometry(0.76, h - 0.24, laneW - 0.24);
    const bodyEdges = new THREE.EdgesGeometry(bodyGeom);
    const ribGeom = new THREE.BoxGeometry(0.98, h, 0.24);
    const ribEdges = new THREE.EdgesGeometry(ribGeom);
    const edgeStripGeom = new THREE.BoxGeometry(0.08, h - 0.92, 0.08);
    const beaconGeom = new THREE.BoxGeometry(0.28, 0.14, 0.26);
    const headerGeom = new THREE.BoxGeometry(1.0, 0.3, laneW + 0.06);
    const headerTrimGeom = new THREE.BoxGeometry(0.08, 0.09, laneW * 0.62);
    const kickGeom = new THREE.BoxGeometry(0.96, 0.5, laneW + 0.04);
    const slatG = new THREE.BoxGeometry(0.14, 0.24, laneW * 0.68);
    const lipG = new THREE.BoxGeometry(0.06, 0.045, laneW * 0.64);
    const stripeG = new THREE.BoxGeometry(0.06, 0.28, 0.16);
    // Baked once (identical for every lane, placed by the mesh position).
    const slatsGeom = bakeMerged([1.0, 1.7, 2.41].map((ry) => placed(slatG, -0.38, ry, 0)));
    const lipsGeom = bakeMerged([1.0, 1.7, 2.41].map((ry) => placed(lipG, -0.44, ry + 0.1, 0)));
    const stripesNearGeom = bakeMerged([0.22, 0.66].map((cz) => placed(stripeG, -0.49, 0.25, cz, 0.52)));
    const stripesFarGeom = bakeMerged([-0.66, -0.22].map((cz) => placed(stripeG, -0.49, 0.25, cz, 0.52)));
    slatG.dispose();
    lipG.dispose();
    stripeG.dispose();

    for (const lane of lanes) {
      const laneZ = corridorLaneZ(lane);
      // Main textured titanium-steel bulkhead body + crisp silhouette edge outline
      const body = new THREE.Mesh(bodyGeom, armorMat);
      body.position.set(0, h * 0.5, laneZ);
      const bodyWire = new THREE.LineSegments(bodyEdges, bodyWireMat);
      bodyWire.position.set(0, h * 0.5, laneZ);
      grp.add(body, bodyWire);

      // Twin heavy armored side buttresses with vertical crimson "LANE BLOCKED" light strips
      for (const side of [-1, 1]) {
        const buttressZ = laneZ + side * (laneW * 0.45);
        const rib = new THREE.Mesh(ribGeom, frameMat);
        rib.position.set(0, h * 0.5, buttressZ);
        // Vertical crimson edge warning strip facing the approaching player (-X)
        const edgeStrip = new THREE.Mesh(edgeStripGeom, crimsonMat);
        edgeStrip.position.set(-0.48, h * 0.5 + 0.14, laneZ + side * (laneW * 0.38));
        // Top corner strobe beacon
        const beacon = new THREE.Mesh(beaconGeom, crimsonMat);
        beacon.position.set(-0.34, h - 0.15, buttressZ);
        grp.add(rib, edgeStrip, beacon);
        const ribWire = new THREE.LineSegments(ribEdges, ribWireMat);
        ribWire.position.copy(rib.position);
        grp.add(ribWire);
      }

      // Three machined horizontal blast-door armor louvers across the center face (-X), each with its trim lip
      const slats = new THREE.Mesh(slatsGeom, frameMat);
      slats.position.z = laneZ;
      const lips = new THREE.Mesh(lipsGeom, ribTrimMat);
      lips.position.z = laneZ;
      grp.add(slats, lips);

      // Armored top lintel with crimson status bar & industrial hazard kickplate at deck level
      const header = new THREE.Mesh(headerGeom, frameMat);
      header.position.set(0, h - 0.15, laneZ);
      const headerTrim = new THREE.Mesh(headerTrimGeom, crimsonMat);
      headerTrim.position.set(-0.49, h - 0.15, laneZ);
      const kickplate = new THREE.Mesh(kickGeom, frameMat);
      kickplate.position.set(0, 0.25, laneZ);

      // Four crisp diagonal amber hazard warning chevrons across the front kickplate (-X), merged per side so
      // each pair keeps its depth order against the kickplate.
      for (const g of [stripesFarGeom, stripesNearGeom]) {
        const stripes = new THREE.Mesh(g, amberMat);
        stripes.position.z = laneZ;
        grp.add(stripes);
      }

      grp.add(header, headerTrim, kickplate);
    }
  }
  let bulkhead: BulkheadParts | undefined;
  if (!isLow) {
    // Ch III observer render-in: collect per-item fadeable solids + outline materials once (no per-frame traversal).
    const bulkMats = new Set<THREE.Material>();
    const bulkWires: THREE.LineBasicMaterial[] = [];
    grp.traverse((o) => {
      if ((o as THREE.LineSegments).isLineSegments) {
        const lm = (o as THREE.LineSegments).material as THREE.LineBasicMaterial;
        lm.opacity = 0.9;
        if (!bulkWires.includes(lm)) bulkWires.push(lm);
      } else if ((o as THREE.Mesh).isMesh) {
        const m = (o as THREE.Mesh).material as THREE.Material;
        m.transparent = true;
        m.opacity = 0.1;
        bulkMats.add(m);
      }
    });
    // Lock-in LIGHT pop: remember each lit solid's base emissive so the flare can settle back exactly.
    const bulkLit: THREE.MeshStandardMaterial[] = [];
    for (const m of bulkMats) {
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) bulkLit.push(m as THREE.MeshStandardMaterial);
    }
    bulkhead = {
      mats: [...bulkMats],
      wires: bulkWires,
      lit: bulkLit,
      litBase: bulkLit.map((m) => ({ hex: m.emissive.getHex(), k: m.emissiveIntensity })),
      popStart: undefined
    };
  }
  grp.position.set(cx, 0, 0);
  return { mesh: grp, parts: { bulkhead } };
}

function updateCorridor(v: ItemVisual<CorridorParts>, f: ItemFrameContext): void {
  const it = v.item;
  const { time, hero } = f;
  // Ch III BULKHEAD OBSERVER RENDER-IN: wire silhouette always visible; solids fade 0.1 @24u -> 1.0 @9u ahead.
  const bulk = v.parts.bulkhead;
  if (!bulk) return;
  const dAhead = it.x + it.w * 0.5 - hero.x;
  const t = Math.max(0, Math.min(1, (24 - dAhead) / 15));
  const op = 0.1 + 0.9 * smooth01(t);
  for (let i = 0; i < bulk.mats.length; i++) bulk.mats[i].opacity = op;
  const wc = t > 0.12 && t < 0.88 ? 0xa8fcff : t >= 0.88 ? 0x00e5ff : 0x3a78c0;
  for (let i = 0; i < bulk.wires.length; i++) {
    const lm = bulk.wires[i];
    lm.color.setHex(wc);
    lm.opacity = t > 0.12 && t < 0.88 ? 1 : 0.9;
  }
  // Lock-in LIGHT pop (same language as observer platforms; scale never changes).
  let flare = 0;
  if (t >= 0.88) {
    if (bulk.popStart === undefined) bulk.popStart = time;
    flare = lockInFlare(time - bulk.popStart);
  } else if (bulk.popStart !== undefined) {
    bulk.popStart = undefined;
  }
  for (let i = 0; i < bulk.lit.length; i++) {
    const m = bulk.lit[i];
    const b = bulk.litBase[i];
    m.emissive.setHex(b.hex).lerp(FLARE_EMISSIVE, flare * 0.5);
    m.emissiveIntensity = b.k + 0.6 * flare;
  }
  if (flare > 0) for (let i = 0; i < bulk.wires.length; i++) bulk.wires[i].color.lerp(FLARE_WIRE, flare);
}

export const corridor: ItemVisualModule<'corridor_obstacle', CorridorParts> = { build: buildCorridor, update: updateCorridor };
