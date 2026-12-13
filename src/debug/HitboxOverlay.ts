/**
 * DEV-only world-space hitbox overlay. Every box comes from the same pure helpers PhysicsEngine collides with
 * (src/core/hitboxes.ts), evaluated at the engine's current musicTime, so what is drawn is what collides.
 *
 * All lines live in two pooled LineSegments (opaque + faint) whose vertex buffers are rewritten each frame;
 * nothing is allocated per frame besides the small Aabb objects the helpers return.
 */
import { lightSurface, lightIsSolid } from '../core/persistence';
import * as THREE from 'three';
import type { CompiledChapter, HeroState, LevelItem } from '../core/types';
import { getItemY } from '../core/PhysicsEngine';
import { BUS_B_Z, corridorLaneZ, FLOOR_Y, WORLD_TOP_Y } from '../core/constants';
import {
  type Aabb,
  BROADPHASE_AHEAD,
  BROADPHASE_BEHIND,
  capacitorTriggerBox,
  corridorObstacleTop,
  gateApertureBox,
  heroBodyBox,
  heroHurtbox,
  irisPupilBox,
  isItemActive,
  orbitalBridgeBox,
  outsideBroadphase,
  qualiaPickupBox,
  RELAY_REACH,
  solidBox,
  hazardHitbox,
  veilHitbox,
  veilShutterApertureBox
} from '../core/hitboxes';
import { CLOCK_BEAM_HALF_THICKNESS, getClockBeamSegment } from '../core/veil';
import { bladeBox, tunnelSection } from '../core/quantumFlight';
import { assertNever } from '../core/util';

const C = {
  heroBody: new THREE.Color(0xffffff),
  heroHurt: new THREE.Color(0xff2a4a),
  twinBody: new THREE.Color(0xffc8e8),
  twinHurt: new THREE.Color(0xff4fd2),
  solid: new THREE.Color(0x35e0ff),
  lethal: new THREE.Color(0xff8a1e),
  veil: new THREE.Color(0xc77dff),
  capacitor: new THREE.Color(0xffe94a),
  gate: new THREE.Color(0x3dff8e),
  iris: new THREE.Color(0x2affd5),
  qualia: new THREE.Color(0xffd24a),
  relay: new THREE.Color(0x7fb2ff),
  cue: new THREE.Color(0xff8fd8),
  inactive: new THREE.Color(0x8a8a8a),
  broadphase: new THREE.Color(0x9fe8ff)
} as const;

/** A pooled, dynamically rewritten set of line segments. */
class LineBatch {
  public readonly lines: THREE.LineSegments;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly maxVerts: number;
  private n = 0;
  public dropped = 0;

  constructor(maxSegments: number, opacity: number) {
    this.maxVerts = maxSegments * 2;
    this.pos = new Float32Array(this.maxVerts * 3);
    this.col = new Float32Array(this.maxVerts * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    this.lines = new THREE.LineSegments(geo, mat);
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 10_000;
  }

  public begin(): void {
    this.n = 0;
    this.dropped = 0;
  }

  public seg(x0: number, y0: number, x1: number, y1: number, z: number, c: THREE.Color): void {
    if (this.n + 2 > this.maxVerts) {
      this.dropped++;
      return;
    }
    let i = this.n * 3;
    this.pos[i] = x0;
    this.pos[i + 1] = y0;
    this.pos[i + 2] = z;
    this.col[i] = c.r;
    this.col[i + 1] = c.g;
    this.col[i + 2] = c.b;
    i += 3;
    this.pos[i] = x1;
    this.pos[i + 1] = y1;
    this.pos[i + 2] = z;
    this.col[i] = c.r;
    this.col[i + 1] = c.g;
    this.col[i + 2] = c.b;
    this.n += 2;
  }

  public box(b: Aabb, z: number, c: THREE.Color): void {
    this.seg(b.minX, b.minY, b.maxX, b.minY, z, c);
    this.seg(b.maxX, b.minY, b.maxX, b.maxY, z, c);
    this.seg(b.maxX, b.maxY, b.minX, b.maxY, z, c);
    this.seg(b.minX, b.maxY, b.minX, b.minY, z, c);
  }

  public circle(cx: number, cy: number, r: number, z: number, c: THREE.Color, segments = 24): void {
    for (let k = 0; k < segments; k++) {
      const a0 = (k / segments) * Math.PI * 2;
      const a1 = ((k + 1) / segments) * Math.PI * 2;
      this.seg(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z, c);
    }
  }

  public cross(cx: number, cy: number, r: number, z: number, c: THREE.Color): void {
    this.seg(cx - r, cy, cx + r, cy, z, c);
    this.seg(cx, cy - r, cx, cy + r, z, c);
  }

  public end(): void {
    const geo = this.lines.geometry;
    geo.setDrawRange(0, this.n);
    const p = geo.getAttribute('position') as THREE.BufferAttribute;
    const c = geo.getAttribute('color') as THREE.BufferAttribute;
    p.clearUpdateRanges();
    c.clearUpdateRanges();
    p.addUpdateRange(0, this.n * 3);
    c.addUpdateRange(0, this.n * 3);
    p.needsUpdate = true;
    c.needsUpdate = true;
  }

  public dispose(): void {
    this.lines.geometry.dispose();
    (this.lines.material as THREE.Material).dispose();
  }
}

/** Twin space (y = height above the glass floor) → world space (y = -s): flips a box about y = 0. */
function twinToWorld(b: Aabb): Aabb {
  return { minX: b.minX, maxX: b.maxX, minY: -b.maxY, maxY: -b.minY };
}

/** The z the renderer places an item at (SceneManager.buildChapter: bus B items and the trace_a gate sit on bus B). */
function itemZ(item: LevelItem): number {
  if (item.corridorLane !== undefined) return corridorLaneZ(item.corridorLane);
  return item.busLayer === 'b' || item.gateKind === 'trace_a' ? BUS_B_Z : 0;
}

export class HitboxOverlay {
  public readonly group = new THREE.Group();
  private readonly main = new LineBatch(4096, 1.0);
  private readonly faint = new LineBatch(2048, 0.35);
  /** Items drawn last frame (for the panel). */
  public drawnItems = 0;

  constructor() {
    this.group.name = 'lal-debug-hitboxes';
    this.group.add(this.main.lines, this.faint.lines);
    this.group.visible = false;
  }

  public get visible(): boolean {
    return this.group.visible;
  }

  public set visible(v: boolean) {
    this.group.visible = v;
  }

  public update(hero: HeroState, chapter: CompiledChapter, musicTime: number): void {
    if (!this.group.visible) return;
    const M = this.main;
    const F = this.faint;
    M.begin();
    F.begin();

    const hz = hero.z;
    const mirrorSpace = chapter.features.twinSpace || chapter.features.mirror;
    const yLo = mirrorSpace ? -WORLD_TOP_Y : FLOOR_Y - 0.5;
    const yHi = WORLD_TOP_Y + 0.5;

    // Broadphase window: items wholly left of BEHIND or starting right of AHEAD are skipped by physics.
    F.seg(hero.x - BROADPHASE_BEHIND, yLo, hero.x - BROADPHASE_BEHIND, yHi, hz, C.broadphase);
    F.seg(hero.x + BROADPHASE_AHEAD, yLo, hero.x + BROADPHASE_AHEAD, yHi, hz, C.broadphase);

    // Hero (body + forgiving hurtbox) and its centre (the qualia pickup point).
    M.box(heroBodyBox(hero.x, hero.y), hz, C.heroBody);
    M.box(heroHurtbox(hero.x, hero.y), hz, C.heroHurt);
    M.cross(hero.x + 0.5, hero.y + 0.5, 0.12, hz, C.heroBody);

    // Echo Twin: boxes computed in twin space exactly as physics does, then flipped under the glass.
    if (hero.mirrorActive) {
      M.box(twinToWorld(heroBodyBox(hero.x, hero.twinY)), hz, C.twinBody);
      M.box(twinToWorld(heroHurtbox(hero.x, hero.twinY)), hz, C.twinHurt);
      M.cross(hero.x + 0.5, -(hero.twinY + 0.5), 0.12, hz, C.twinBody);
    }

    let drawn = 0;
    for (const item of chapter.items) {
      if (outsideBroadphase(item, hero.x)) continue;
      drawn++;
      const iy = getItemY(item, musicTime, hero.observerTrace);
      const twin = item.mirror === 'bottom';
      // Twin-space items only collide while the mirror is up.
      // An iris gate's `triggered` only marks its pass gate as spent; the membrane itself stays lethal.
      const consumed = item.triggered === true && item.kind !== 'iris_gate';
      const active = isItemActive(item, hero) && !consumed && (!twin || hero.mirrorActive);
      const B = active ? M : F;
      const z = itemZ(item);
      const col = (c: THREE.Color): THREE.Color => (active ? c : C.inactive);
      const place = (b: Aabb): Aabb => (twin ? twinToWorld(b) : b);

      switch (item.kind) {
        case 'phase_blade':
          B.box(bladeBox(item, hero.x), z, col(C.lethal));
          break;
        case 'gravity_well':
          B.circle(item.x + item.w / 2, iy, item.w / 2 + 0.3, z, col(C.lethal));
          break;
        case 'gravity_eye':
          B.seg(item.x, yLo, item.x, iy - item.h / 2, z, col(C.lethal));
          B.seg(item.x, iy + item.h / 2, item.x, yHi, z, col(C.lethal));
          break;
        case 'phase_tunnel': {
          const scale = chapter.meta.bpm / (60 * chapter.meta.baseSpeed);
          const x = hero.x + 0.5;
          const channel = tunnelSection(x * scale, item.realityMask === 'retro');
          B.seg(x, channel.low, x, channel.high, z, col(C.solid));
          break;
        }
        case 'light_bridge':
          if (lightIsSolid(item, hero)) {
            for (let i = 0; i < 48; i++) {
              const u = i / 48, v = (i + 1) / 48;
              B.seg(item.x + u * item.w, lightSurface(item, hero.lightTrace, u),
                item.x + v * item.w, lightSurface(item, hero.lightTrace, v), z, col(C.solid));
            }
          }
          break;
        case 'substrate':
          B.box(place(solidBox(item, iy)), z, col(C.solid));
          break;
        case 'hazard':
          B.box(place(hazardHitbox(item, iy, hero.x, musicTime)), z, col(C.lethal));
          break;
        case 'veil_beam':
        case 'veil_pillar':
          B.box(veilHitbox(item, iy), z, col(C.veil));
          break;
        case 'qualia':
          B.box(place(qualiaPickupBox(item, iy)), z, col(C.qualia));
          break;
        case 'capacitor':
          B.box(capacitorTriggerBox(item, iy), z, col(C.capacitor));
          break;
        case 'relay':
          B.circle(item.x + item.w * 0.5, iy + item.h * 0.5, RELAY_REACH, z, col(C.relay));
          break;
        case 'gate': {
          // Trigger column (x span of the body box); `requireAperture` gates also show the window to pass through.
          const column: Aabb = { minX: item.x, maxX: item.x + item.w, minY: FLOOR_Y, maxY: WORLD_TOP_Y };
          if (item.requireAperture) {
            F.box(column, z, col(C.gate));
            B.box(gateApertureBox(item), z, col(C.gate));
          } else {
            B.box(column, z, col(C.gate));
          }
          break;
        }
        case 'iris_gate':
          F.box({ minX: item.x, maxX: item.x + item.w, minY: FLOOR_Y, maxY: WORLD_TOP_Y }, z, col(C.iris));
          B.box(irisPupilBox(item, iy, chapter.features.veil ? hero.veilTime : musicTime, chapter.meta.bpm), z, col(C.iris));
          break;
        case 'veil_shutter':
          F.box({ minX: item.x, maxX: item.x + item.w, minY: FLOOR_Y, maxY: WORLD_TOP_Y }, z, col(C.veil));
          B.box(veilShutterApertureBox(item, hero.veilTime, chapter.meta.bpm), z, col(C.iris));
          break;
        case 'clock_beam': {
          const seg = getClockBeamSegment(item, hero.veilTime, chapter.meta.bpm);
          const nx = -Math.sin(seg.angle) * CLOCK_BEAM_HALF_THICKNESS;
          const ny = Math.cos(seg.angle) * CLOCK_BEAM_HALF_THICKNESS;
          const c = col(C.veil);
          B.seg(seg.x0 + nx, seg.y0 + ny, seg.x1 + nx, seg.y1 + ny, z, c);
          B.seg(seg.x1 + nx, seg.y1 + ny, seg.x1 - nx, seg.y1 - ny, z, c);
          B.seg(seg.x1 - nx, seg.y1 - ny, seg.x0 - nx, seg.y0 - ny, z, c);
          B.seg(seg.x0 - nx, seg.y0 - ny, seg.x0 + nx, seg.y0 + ny, z, c);
          B.cross(seg.cx, seg.cy, 0.14, z, c);
          break;
        }
        case 'orbital_bridge':
          B.box(orbitalBridgeBox(item, hero.veilTime, chapter.meta.bpm), z, col(C.solid));
          break;
        case 'surrender_wall':
        case 'event_horizon': {
          const wallBox: Aabb = { minX: item.x + 0.15, maxX: item.x + item.w - 0.15, minY: FLOOR_Y, maxY: WORLD_TOP_Y };
          (hero.chronoActive ? F : M).box(wallBox, z, hero.chronoActive ? C.gate : C.lethal);
          break;
        }
        case 'corridor_obstacle': {
          // Physics tests the hurtbox bottom against the obstacle top, per lane.
          const top = corridorObstacleTop(item, iy);
          const box: Aabb = { minX: item.x, maxX: item.x + item.w, minY: FLOOR_Y, maxY: top };
          for (const lane of item.lanes ?? [-1]) {
            const hit = active && hero.inCorridor3D && lane === hero.corridorLane;
            (hit ? M : F).box(box, z + corridorLaneZ(lane), hit ? C.lethal : C.inactive);
          }
          break;
        }
        case 'twin_cue':
          B.seg(item.x, -WORLD_TOP_Y, item.x, FLOOR_Y, hz, col(C.cue));
          break;
        default:
          assertNever(item.kind, 'HitboxOverlay.update');
      }
    }
    this.drawnItems = drawn;
    M.end();
    F.end();
  }

  public dispose(): void {
    this.main.dispose();
    this.faint.dispose();
  }
}
