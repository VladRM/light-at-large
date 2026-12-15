import * as THREE from 'three';
import type { ChapterFeatures, EraId } from '../core/types';
import { BUS_B_Z, CORRIDOR_LANE_WIDTH, corridorLaneZ } from '../core/constants';
import { WHITE_PAGE } from '../core/palimpsest';
import type { Ch6Choreography } from '../core/quantum';
import { getEraTextures } from './EraTextures';
import { smooth01 } from './mathUtil';
import { RetinaEnvironment } from './RetinaEnvironment';
import { RETINA_FOVEA_EL } from './shaders/retina.glsl';
import { ERA_THEMES, MIRROR_GLASS_OPACITY } from './theme';
import type { FrameContext } from './types';

/** Lens ring opacities (inner -> outer): the 2024 skin, and their echo in Ch VI (scaled by its weight there). */
const RETINA_RING_OPACITY = [0.3, 0.22, 0.16];
const CH6_RING_OPACITY = [0.22, 0.17, 0.14];

/** The chapter features the environment needs (gameplay structures it must show in any skin). */
export type EnvFeatures = Pick<ChapterFeatures, 'busB' | 'corridor3D' | 'mirror' | 'quantumPhase'>;

/**
 * What EnvironmentFactory.update needs beyond the FrameContext, derived by SceneManager each frame (one object filled
 * in place, never retained).
 */
export interface EnvFrame {
  features: EnvFeatures;
  /** Animation clock (the Veil's own clock in Veil chapters). */
  time: number;
  /** The Z-fold corridor framing is on (or still blending out). */
  inCorridor3D: boolean;
  showCeiling: boolean;
  /** Echo Twin framing blend (0 outside mirror chapters). */
  mirrorBlend: number;
  /** Ch VI astrolabe / cosmos reveal (0..1). */
  veilReveal: number;
  /** Music beat. */
  beat: number;
  /** Ch VIII choreography at `beat` when the skin is era 6, else null. */
  ch6: Readonly<Ch6Choreography> | null;
}

/**
 * Era-authentic, calm figure-ground-disciplined environments:
 * - Ch I (1974): Stark phosphor glass line
 * - Ch II (1987): Clean Macro-Microchip PCB Die (subtle IC chips & etched silicon wafer)
 * - Ch III (1998): Clean Minimalist 3D Void (sparse matte polyhedra, clean 2-lane corridor)
 * - Ch IV (2024): Etched obsidian glass floor, photonic light pipes, vitreous motes and lens rings round the fovea
 * - Ch V & VI (2038 / ∞): Floating cosmic starlight filaments
 */
export class EnvironmentFactory {
  public group: THREE.Group;

  // Ch II: Calm distant Microchip IC blocks (zero noisy city!)
  private pcbGroup: THREE.Group;
  private pcbChips: THREE.Object3D[] = [];

  // Ch III: Sparse low-poly landmarks, translucent geodesic core (skin) & clean 3D corridor arches (gameplay)
  private voidGroup: THREE.Group;
  /** Z-fold corridor guides: shown for any chapter with a z_fold corridor, whatever the skin. */
  private corridorGroup: THREE.Group;
  private corridorRings: THREE.Mesh[] = [];
  private corridorRails: THREE.Mesh[] = [];
  private corridorActiveLane: THREE.Mesh;
  private polyLandmarks: THREE.Mesh[] = [];
  private geodesic: THREE.Mesh;

  // Ch IV: lens rings framing the fovea (Ch VI reuses them) + the etched glass, light pipes and motes (2024 skin)
  private retinaGroup: THREE.Group;
  private retinaIrisRings: THREE.Mesh[] = [];
  private retinaWorld: RetinaEnvironment;
  private _reducedMotion = false;

  /** Reduced motion: Ch IV / Ch VI lens rings and the Retina world hold still (music only gently lifts glow). */
  public get reducedMotion(): boolean {
    return this._reducedMotion;
  }
  public set reducedMotion(on: boolean) {
    this._reducedMotion = on;
    this.retinaWorld.reducedMotion = on;
  }

  // Ch V / VI: Sculpted Cosmic Crystal Obelisks with orbital starlight rings
  private cosmosGroup: THREE.Group;
  private filaments: {
    root: THREE.Group;
    bodyMat: THREE.MeshStandardMaterial;
    wireMat: THREE.LineBasicMaterial;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    coreMat: THREE.MeshBasicMaterial;
  }[] = [];

  // Ground, Ceiling Rail & Trace B Rail
  private floorMesh: THREE.Mesh;
  /** Last `transparent` state of the floor material, to recompile its program when it flips. */
  private floorTransparent = false;
  private floorEdge: THREE.Mesh;
  private ceilingEdge: THREE.Mesh;
  private floorOverlay: THREE.Mesh;
  private traceBGroup: THREE.Group;
  private traceBDeck: THREE.Mesh;
  private traceBFrontEdge: THREE.Mesh;
  private traceBBackEdge: THREE.Mesh;

  // Textures
  private gridTex: THREE.CanvasTexture;
  private pcbFloorTex: THREE.CanvasTexture;
  private corridorDeckTex: THREE.CanvasTexture;

  constructor() {
    this.group = new THREE.Group();
    const tex = getEraTextures();
    this.gridTex = this.createGridTexture();
    this.pcbFloorTex = tex.pcbFloor;
    this.corridorDeckTex = tex.corridorDeck;

    // 1. Floor & Edges
    this.floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(600, 1.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x090c14, roughness: 0.3, metalness: 0.7 })
    );
    this.floorMesh.position.set(0, -0.62, 0);
    this.group.add(this.floorMesh);

    this.floorEdge = new THREE.Mesh(
      new THREE.BoxGeometry(600, 0.08, 1.4),
      new THREE.MeshBasicMaterial({ color: 0x44ff77 })
    );
    this.floorEdge.position.set(0, -0.02, 0.2);
    this.group.add(this.floorEdge);

    this.ceilingEdge = new THREE.Mesh(
      new THREE.BoxGeometry(600, 0.1, 1.4),
      new THREE.MeshBasicMaterial({ color: 0x44ddff, transparent: true, opacity: 0 })
    );
    this.ceilingEdge.position.set(0, 8.65, 0.2);
    this.group.add(this.ceilingEdge);

    this.floorOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 14),
      new THREE.MeshBasicMaterial({ map: this.gridTex, transparent: true, opacity: 0.3 })
    );
    this.floorOverlay.rotation.x = -Math.PI / 2;
    this.floorOverlay.position.set(0, 0.006, 0);
    this.group.add(this.floorOverlay);

    // Ch II Parallel Silicon Trace B Rail (z = BUS_B_Z) — elevated clearly ABOVE floorOverlay!
    this.traceBGroup = new THREE.Group();
    this.traceBDeck = new THREE.Mesh(
      new THREE.BoxGeometry(600, 0.05, 1.85),
      new THREE.MeshBasicMaterial({ color: 0x26144c })
    );
    this.traceBDeck.position.set(0, 0.018, BUS_B_Z);

    const traceBEdgeMat = new THREE.MeshBasicMaterial({ color: 0xc878ff });
    this.traceBFrontEdge = new THREE.Mesh(
      new THREE.BoxGeometry(600, 0.09, 0.36),
      traceBEdgeMat
    );
    this.traceBFrontEdge.position.set(0, 0.052, -3.65);

    this.traceBBackEdge = new THREE.Mesh(
      new THREE.BoxGeometry(600, 0.07, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x9b5ae0 })
    );
    this.traceBBackEdge.position.set(0, 0.044, -5.22);

    this.traceBGroup.add(this.traceBDeck, this.traceBFrontEdge, this.traceBBackEdge);
    this.traceBGroup.visible = false;
    this.group.add(this.traceBGroup);

    // 2. Ch II: Clean Distant Microchip IC Packages (calm silhouette blocks in background)
    this.pcbGroup = new THREE.Group();
    // Dark emerald-indigo packages (not pure black) so they sit softly against the wafer backdrop
    const chipMat = new THREE.MeshBasicMaterial({ color: 0x425a66 });
    const pinMat = new THREE.MeshBasicMaterial({ color: 0x877a59 });
    for (let i = 0; i < 12; i++) {
      const grp = new THREE.Group();
      const w = 3.2 + (i % 3) * 1.4;
      const h = 2.4 + (i % 4) * 1.2;
      grp.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.2), chipMat));
      // Subtle gold IC top bar
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.14, 1.25), pinMat);
      bar.position.y = h * 0.35;
      grp.add(bar);
      grp.position.set(i * 11 - 24, h * 0.5 - 0.2, -15 - (i % 2) * 5);
      this.pcbChips.push(grp);
      this.pcbGroup.add(grp);
    }
    this.group.add(this.pcbGroup);

    // 3. Ch III: Clean 1998 Minimalist 3D Void & Corridor
    this.voidGroup = new THREE.Group();
    this.corridorGroup = new THREE.Group();
    const ringGeom = new THREE.TorusGeometry(5.4, 0.12, 5, 8);
    for (let i = 0; i < 18; i++) {
      const ring = new THREE.Mesh(
        ringGeom,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x00cce6 : 0x5248b8,
          transparent: true,
          opacity: 0.44
        })
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(i * 5.2, 2.9, 0);
      this.corridorRings.push(ring);
      this.corridorGroup.add(ring);
    }

    // 2-lane corridor rails: outer guard rails (±CORRIDOR_LANE_WIDTH), bright center divider (z = 0),
    // and subtle lane centerlines (±CORRIDOR_LANE_WIDTH / 2) so Left & Right lanes read instantly!
    const railSpecs: { z: number; w: number; color: number; opacity: number }[] = [
      { z: -CORRIDOR_LANE_WIDTH, w: 0.18, color: 0x2688a8, opacity: 0.65 },
      { z: CORRIDOR_LANE_WIDTH, w: 0.18, color: 0x2688a8, opacity: 0.65 },
      { z: 0, w: 0.14, color: 0x88e8ff, opacity: 0.78 },
      { z: corridorLaneZ(-1), w: 0.08, color: 0x2ca8cc, opacity: 0.36 },
      { z: corridorLaneZ(1), w: 0.08, color: 0x2ca8cc, opacity: 0.36 }
    ];
    for (const spec of railSpecs) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(220, 0.06, spec.w),
        new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: spec.opacity
        })
      );
      rail.position.set(0, 0.03, spec.z);
      rail.visible = false;
      this.corridorRails.push(rail);
      this.corridorGroup.add(rail);
    }

    // Active-lane luminous floor guide inside the 2-lane 3D Z-Corridor
    this.corridorActiveLane = new THREE.Mesh(
      new THREE.BoxGeometry(180, 0.04, CORRIDOR_LANE_WIDTH * 0.84),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.3
      })
    );
    this.corridorActiveLane.position.set(0, 0.025, 0);
    this.corridorActiveLane.visible = false;
    this.corridorGroup.add(this.corridorActiveLane);

    const polyGeom = new THREE.OctahedronGeometry(1.5, 0);
    const polyMat = new THREE.MeshStandardMaterial({
      color: 0x1c1c46,
      emissive: 0x102a52,
      emissiveIntensity: 0.35,
      flatShading: true
    });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(polyGeom, polyMat);
      m.position.set(i * 16, 4.8 + (i % 3) * 1.4, -16 - (i % 2) * 5);
      this.polyLandmarks.push(m);
      this.voidGroup.add(m);
    }

    this.geodesic = new THREE.Mesh(
      new THREE.IcosahedronGeometry(4.6, 1),
      new THREE.MeshBasicMaterial({
        color: 0x33aacc,
        wireframe: true,
        transparent: true,
        opacity: 0.24
      })
    );
    this.geodesic.position.set(28, 10, -28);
    this.voidGroup.add(this.geodesic);
    this.group.add(this.voidGroup, this.corridorGroup);

    // 4. Ch IV: Retinal lens rings (round the fovea of the sky) & the Retina's own glass / light-pipe world
    this.retinaGroup = new THREE.Group();
    const irisSpecs = [
      { r: 5.8, tube: 0.06, col: 0xffb84d, op: 0.22, z: -22.5 },
      { r: 8.8, tube: 0.05, col: 0xd85c94, op: 0.17, z: -24.0 },
      { r: 12.2, tube: 0.045, col: 0x7a66c4, op: 0.14, z: -25.5 }
    ];
    for (const s of irisSpecs) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(s.r, s.tube, 8, 64),
        new THREE.MeshBasicMaterial({
          color: s.col,
          transparent: true,
          opacity: s.op
        })
      );
      ring.position.set(12, 3.6, s.z);
      this.retinaIrisRings.push(ring);
      this.retinaGroup.add(ring);
    }
    this.group.add(this.retinaGroup);
    this.retinaWorld = new RetinaEnvironment();
    this.group.add(this.retinaWorld.group);

    // 5. Ch V & VI: Sculpted Cosmic Crystal Obelisks (double-tapered faceted spires + wireframe + inclined halo!)
    this.cosmosGroup = new THREE.Group();
    const obeliskGeom = new THREE.OctahedronGeometry(1.0, 0);
    const obeliskEdges = new THREE.EdgesGeometry(obeliskGeom);
    const obeliskRingGeom = new THREE.TorusGeometry(0.76, 0.028, 6, 24);
    const obeliskCoreGeom = new THREE.BoxGeometry(0.06, 3.6, 0.06);
    for (let i = 0; i < 14; i++) {
      const accent = i % 3 === 0 ? 0x45d8ff : i % 3 === 1 ? 0x9c66ff : 0x58f2b8;
      const root = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x090f24,
        emissive: accent,
        emissiveIntensity: 0.42,
        metalness: 0.85,
        roughness: 0.18,
        flatShading: true,
        transparent: true,
        opacity: 0.56
      });
      const spire = new THREE.Mesh(obeliskGeom, bodyMat);
      spire.scale.set(0.36, 2.35, 0.36);

      const wireMat = new THREE.LineBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.52
      });
      const wire = new THREE.LineSegments(obeliskEdges, wireMat);
      wire.scale.copy(spire.scale);

      const ringMat = new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.44
      });
      const ring = new THREE.Mesh(obeliskRingGeom, ringMat);
      ring.rotation.x = Math.PI * 0.38;
      ring.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.45;

      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xd8f8ff,
        transparent: true,
        opacity: 0.42
      });
      const core = new THREE.Mesh(obeliskCoreGeom, coreMat);

      root.add(spire, wire, ring, core);
      root.position.set((i - 4) * 9, 4.8 + (i % 3) * 2.1, -15 - (i % 3) * 4.5);
      this.filaments.push({ root, bodyMat, wireMat, ring, ringMat, coreMat });
      this.cosmosGroup.add(root);
    }
    this.group.add(this.cosmosGroup);
  }

  private createGridTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(300, 7);
    return tex;
  }

  /** The epilogue: no environment. */
  public hide(): void {
    this.group.visible = false;
  }

  public update(f: FrameContext, env: Readonly<EnvFrame>): void {
    const { features, time, inCorridor3D, showCeiling, mirrorBlend, veilReveal, beat, ch6 } = env;
    const { hero, spectrum } = f;
    const era: EraId = f.visualEra;
    const heroX = hero.x;
    const busLayer = hero.busLayer;
    const corridorZ = hero.corridorZOffset;
    const quantumGravity = hero.quantumGravity;
    this.group.visible = true;
    const theme = ERA_THEMES[era];

    this.floorMesh.position.x = heroX + 20;
    this.floorEdge.position.x = heroX + 20;
    this.ceilingEdge.position.x = heroX + 20;
    this.floorOverlay.position.x = Math.floor(heroX / 2) * 2;
    this.traceBGroup.position.x = heroX + 20;

    const cMat = this.ceilingEdge.material as THREE.MeshBasicMaterial;
    cMat.opacity += ((showCeiling ? 0.86 : 0.0) - cMat.opacity) * 0.15;
    cMat.color.setHex(quantumGravity ? 0x5ef2ff : theme.ceiling);

    const fMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    const eMat = this.floorEdge.material as THREE.MeshBasicMaterial;
    const oMat = this.floorOverlay.material as THREE.MeshBasicMaterial;

    // Gameplay structures follow the chapter (bus B rail, Z-fold corridor guides); backdrops follow the skin.
    // Afterimage and QuantumRails supply their own tracks.
    const slab = era !== 0 && era !== 6 && !features.quantumPhase;
    this.floorEdge.visible = !inCorridor3D && slab;
    this.floorMesh.visible = this.floorOverlay.visible = slab;
    this.ceilingEdge.visible = slab;
    this.traceBGroup.visible = features.busB;
    this.corridorGroup.visible = features.corridor3D;
    this.pcbGroup.visible = era === 2;
    this.voidGroup.visible = era === 3 || (ch6 !== null && ch6.geodesicWeight > 0.01);
    this.retinaGroup.visible = era === 4 || (ch6 !== null && ch6.retinaRingsWeight > 0.01);
    this.retinaWorld.group.visible = era === 4 && slab;
    this.cosmosGroup.visible = era === 5 && veilReveal > 0.005;

    const onB = busLayer === 'b';
    if (features.busB) {
      // Highlight the active bus rail (Gold Trace A vs Electric Amethyst Trace B)!
      (this.traceBDeck.material as THREE.MeshBasicMaterial).color.setHex(onB ? 0x3b1f73 : 0x1c1038);
      (this.traceBFrontEdge.material as THREE.MeshBasicMaterial).color.setHex(onB ? 0xe096ff : 0x6c48a4);
      (this.traceBBackEdge.material as THREE.MeshBasicMaterial).color.setHex(onB ? 0xb468ff : 0x4a3078);
    }

    const floor = theme.floor;
    fMat.color.setHex(floor.color);
    eMat.color.setHex(
      quantumGravity ? 0x44ff77 : onB && floor.edgeOnB !== undefined ? floor.edgeOnB : floor.edge
    );
    const overlayTex = floor.overlay === 'pcb' ? this.pcbFloorTex : floor.overlay === 'deck' ? this.corridorDeckTex : this.gridTex;
    if (oMat.map !== overlayTex) {
      // Swapping the map can change the program key (texture colour space / mapping), so recompile only on change.
      oMat.map = overlayTex;
      oMat.needsUpdate = true;
    }
    oMat.color.setHex(floor.overlayColor);
    let overlayOpacity = floor.overlayOpacity + spectrum.bass * (floor.overlayBassGain ?? 0);
    // Echo Twin chapters: the floor is translucent glass in every skin, or the twin living under it is hidden.
    // While the twin is active (mirrorBlend), the slab and its overlay thin out so the mind under the glass reads.
    const glass = floor.glassOpacity !== undefined || features.mirror;
    if (glass) {
      fMat.transparent = true;
      // In Chapter VI (quantum + mirror), keep the floor rich obsidian until the 2024 mirror duet opens it into glass!
      const baseOp = features.quantumPhase ? 0.92 : (floor.glassOpacity ?? MIRROR_GLASS_OPACITY);
      const drop = features.quantumPhase ? 0.64 : 0.3;
      fMat.opacity = baseOp - drop * mirrorBlend;
    } else {
      fMat.transparent = false;
      fMat.opacity = 1;
    }
    if (features.mirror) {
      const cap = features.quantumPhase ? 0.24 : 0.14;
      overlayOpacity = Math.max(0, Math.min(overlayOpacity, cap) - 0.12 * mirrorBlend);
    }
    const page = era === 7 ? THREE.MathUtils.smoothstep(beat, WHITE_PAGE.from + 1, WHITE_PAGE.to) : 0;
    fMat.opacity *= 1 - page;
    oMat.opacity = overlayOpacity * (1 - page);
    if (page === 1) this.floorMesh.visible = this.floorOverlay.visible = this.floorEdge.visible = false;
    // A translucent glass slab must not write depth, or it hides the Echo Twin living under it (Ch IV).
    fMat.depthWrite = !fMat.transparent;
    // three.js bakes `#define OPAQUE` (alpha forced to 1) into the program while transparent is false and does not
    // recompile when the flag flips. Entering Ch IV after any other era (title screen, chapter select, walk) would
    // otherwise leave the "glass" a solid black slab that hides everything in twin space.
    if (this.floorTransparent !== fMat.transparent) {
      this.floorTransparent = fMat.transparent;
      fMat.needsUpdate = true;
    }

    if (era === 2) {
      for (let i = 0; i < this.pcbChips.length; i++) {
        const base = ((i * 11 - heroX * 0.24) % 132 + 132) % 132 - 28;
        this.pcbChips[i].position.x = heroX + base - 22;
      }
    }

    if (features.corridor3D) {
      for (let i = 0; i < this.corridorRings.length; i++) {
        const r = this.corridorRings[i];
        r.visible = inCorridor3D;
        if (inCorridor3D) {
          const offset = ((i * 5.2 - heroX) % 93.6 + 93.6) % 93.6 - 10;
          r.position.x = heroX + offset;
          r.rotation.x = time * 0.8 + i * 0.2;
        }
      }
      for (const rail of this.corridorRails) {
        rail.visible = inCorridor3D;
        rail.position.x = heroX + 60;
      }
      this.corridorActiveLane.visible = inCorridor3D;
      if (inCorridor3D) {
        this.corridorActiveLane.position.x = heroX + 55;
        this.corridorActiveLane.position.z = corridorZ;
      }
    }

    if (era === 3 || (ch6 && ch6.geodesicWeight > 0.01)) {
      const showPolys = era === 3;
      for (let i = 0; i < this.polyLandmarks.length; i++) {
        const m = this.polyLandmarks[i];
        m.visible = showPolys;
        if (!showPolys) continue;
        const offset = ((i * 16 - heroX * 0.28) % 128 + 128) % 128 - 24;
        m.position.x = heroX + offset;
        m.rotation.y = time * 0.45 + i;
      }
      const gw = era === 3 ? 1 : ch6!.geodesicWeight;
      this.geodesic.position.set(heroX + 28, 9.5 + Math.sin(time * 0.7) * 0.5, -28);
      this.geodesic.rotation.y = time * 0.25;
      this.geodesic.rotation.x = time * 0.14;
      this.geodesic.scale.setScalar(era === 3 ? 1 : 0.7 + 0.55 * gw);
      (this.geodesic.material as THREE.MeshBasicMaterial).opacity = era === 3 ? 0.24 : 0.085 * gw;
    }

    if (era === 4 || (ch6 && ch6.retinaRingsWeight > 0.01)) {
      const rw = era === 4 ? 1 : 0.38 * ch6!.retinaRingsWeight;
      this.retinaGroup.position.x = heroX + 6;
      // Ch IV: lift the rings onto the fovea of the sky (its elevation seen from the camera of either framing).
      const camY = 3.15 + (1.35 - 3.15) * mirrorBlend;
      this.retinaGroup.position.y = era === 4 ? camY + Math.tan(RETINA_FOVEA_EL) * 42 - 3.6 : 0;
      const baseRingOp = era === 4 ? RETINA_RING_OPACITY : CH6_RING_OPACITY;
      for (let i = 0; i < this.retinaIrisRings.length; i++) {
        const ring = this.retinaIrisRings[i];
        ring.rotation.z = (this._reducedMotion ? 6 : time) * (i % 2 === 0 ? 0.08 : -0.06) + i * 0.6;
        const pulse = 1.0 + spectrum.bass * (0.045 + i * 0.015) * (this._reducedMotion ? 0.25 : 1);
        ring.scale.setScalar(pulse * (era === 4 ? 1 : 0.85 + 0.25 * rw));
        (ring.material as THREE.MeshBasicMaterial).opacity = baseRingOp[i] * rw;
      }
    }
    if (this.retinaWorld.group.visible) this.retinaWorld.update(heroX, time, beat, spectrum, mirrorBlend);

    if (era >= 5 && this.cosmosGroup.visible) {
      const rev = Math.max(0, Math.min(1, veilReveal));
      for (let i = 0; i < this.filaments.length; i++) {
        const f = this.filaments[i];
        // Stagger each crystal obelisk's emergence gently across beats ~8..17.5 (zero sudden pop-in!)
        const delay = ((i * 5) % 14) / 22; // 0.00 .. 0.59
        const e = smooth01((rev - delay) / 0.38);
        f.root.visible = e > 0.01;
        if (!f.root.visible) continue;
        const offset = ((i * 9 - heroX * 0.32) % 126 + 126) % 126 - 20;
        f.root.position.x = heroX + offset;
        f.root.position.y = 4.8 + (i % 3) * 2.1 + Math.sin(time * 1.1 + i) * 0.55 - (1 - e) * 4.2;
        f.root.rotation.y = time * 0.26 + i;
        f.ring.rotation.z = time * (i % 2 === 0 ? 0.65 : -0.58) + i;
        f.root.scale.set(0.35 + 0.65 * e, 0.15 + 0.85 * e, 0.35 + 0.65 * e);
        f.bodyMat.opacity = 0.54 * e;
        f.bodyMat.emissiveIntensity = 0.44 * e;
        f.wireMat.opacity = 0.5 * e;
        f.ringMat.opacity = 0.42 * e;
        f.coreMat.opacity = 0.4 * e;
      }
    }
  }
}
