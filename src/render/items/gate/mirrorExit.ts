import * as THREE from 'three';
import { glassPrism } from '../afterimageGlass';
import { portalCurrent } from './afterimagePortal';
import type { LevelItem } from '../../../core/types';
import { MIRROR_EXIT_ROT_Y } from '../eraParams';
import type { PedestalGlass } from '../types';
import { DOORWAY_PORTAL_R, DOORWAY_SX } from './portal';
import type { MirrorPortalParts } from './types';

/** The hero's amber half and the twin's rose half: lens colour and ring colour. */
const HERO_LENS = 0xffb84d;
const HERO_RING = 0xffc84a;
const TWIN_LENS = 0xff7eb6;
const TWIN_RING = 0xff9cc8;

export interface MirrorExitPortal {
  doorways: THREE.Object3D[];
  pedestalGlass: PedestalGlass[];
  parts: MirrorPortalParts;
  /** The upper (hero) aperture's frame in the gate's local space; `twinColor` = the rose half under the glass. */
  ring: { r: number; rotY: number; sx: number; color: number; twinColor: number };
}

/**
 * Ch IV chapter exit (Retinal Horizon Aperture) as a MIRROR PORTAL: the same era-4 lens doorway as the
 * mirror_sync gate that wakes the twin (obsidian bezel, glowing ring, translucent field, emitter pedestal),
 * built twice: the hero's amber half above the glass and its exact reflection in the twin's rose below it,
 * joined through the glass by a white-gold seam and the sync glyph (you above, the twin directly below).
 * Visual only: the exit hitbox is still the upper aperture (item.y .. item.y + item.h).
 * Local frame: origin = upper ring centre (world y = ringCenterY); the glass is at local y = -ringCenterY.
 */
export function buildMirrorExitPortal(
  grp: THREE.Group,
  item: LevelItem,
  ringCenterY: number,
  ringTall: number,
  afterimage = false
): MirrorExitPortal {
  const glassY = -ringCenterY;
  const fields: THREE.MeshBasicMaterial[] = [];
  const ripples: THREE.Mesh[] = [];
  const rippleMats: THREE.MeshBasicMaterial[] = [];
  const doorways: THREE.Object3D[] = [];
  const pedestalGlass: PedestalGlass[] = [];

  const makeHalf = (twin: boolean): void => {
    const col = twin ? TWIN_LENS : HERO_LENS;
    const ringCol = twin ? TWIN_RING : HERO_RING;
    const half = new THREE.Group();
    const doorway = new THREE.Group();
    // A touch more open than the mirror_sync doorway (-0.42 PI) so both apertures still read as rings at the
    // crossing, where the camera (ahead of the hero) sees them nearly edge-on.
    doorway.rotation.y = MIRROR_EXIT_ROT_Y;
    doorways.push(doorway);
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * 0.46, 0.15, 12, 40),
      new THREE.MeshStandardMaterial({
        color: 0x100c1e,
        emissive: twin ? 0x3a1030 : 0x3a2010,
        emissiveIntensity: 0.5,
        metalness: 0.88,
        roughness: 0.16
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * 0.4, 0.07, 10, 40),
      new THREE.MeshBasicMaterial({ color: ringCol })
    );
    // Thin outer hairline: the lens's outer meniscus
    const hair = new THREE.Mesh(
      new THREE.TorusGeometry(ringTall * 0.53, 0.022, 6, 48),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false })
    );
    const fieldMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    fields.push(fieldMat);
    const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.4, 36), fieldMat);
    // Beat ripple travelling outward across the field (both halves in sync: one wave, two sides)
    const rippleMat = new THREE.MeshBasicMaterial({
      color: ringCol,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    rippleMats.push(rippleMat);
    const ripple = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.4, 0.035, 6, 40), rippleMat);
    ripples.push(ripple);
    for (const o of [bezel, ring, hair, field, ripple]) o.scale.set(DOORWAY_SX, 1.0, 1.0);
    doorway.add(bezel, hair, ring, field, ripple);
    if (afterimage) {
      const current = portalCurrent(ringTall * 0.4, ringCol);
      current.scale.x = 0.78;
      doorway.add(current);
    }
    half.add(doorway);

    // Emitter pedestal from the glass up to the aperture (the Universal Portal Jump Law look)
    const pedH = item.y;
    if (afterimage && pedH > 0.1) {
      const pedestal = glassPrism(1.06, pedH, 0.72, twin);
      pedestal.position.y = glassY + pedH * 0.5;
      pedestalGlass.push({ mat: pedestal.material, twin });
      half.add(pedestal);
    } else if (pedH > 0.1) {
      const pedGeom = new THREE.BoxGeometry(1.06, pedH, 0.72);
      const ped = new THREE.Mesh(
        pedGeom,
        new THREE.MeshStandardMaterial({
          color: 0x0d1b24,
          emissive: twin ? 0x2a1028 : 0x1a1426,
          emissiveIntensity: 0.45,
          roughness: 0.45,
          metalness: 0.4
        })
      );
      ped.position.y = glassY + pedH * 0.5;
      const pedWire = new THREE.LineSegments(new THREE.EdgesGeometry(pedGeom), new THREE.LineBasicMaterial({ color: col }));
      pedWire.position.y = ped.position.y;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.82), new THREE.MeshBasicMaterial({ color: col }));
      collar.position.y = glassY + pedH - 0.05;
      half.add(ped, pedWire, collar);
    }
    if (twin) {
      // Exact reflection in the glass
      half.scale.y = -1;
      half.position.y = 2 * glassY;
    }
    grp.add(half);
  };
  makeHalf(false);
  makeHalf(true);

  // The seam where the two halves meet: a white-gold line across the glass and a thread of light down the
  // front of both pedestals (amber above, rose below), so the portal reads as ONE aperture through the glass.
  const seamMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.05), seamMat);
  seam.position.set(0, glassY, 0.42);
  grp.add(seam);
  if (item.y > 0.1) {
    for (const twin of [false, true]) {
      const thread = new THREE.Mesh(
        new THREE.PlaneGeometry(0.05, item.y - 0.12),
        new THREE.MeshBasicMaterial({ color: twin ? TWIN_LENS : HERO_LENS, transparent: true, opacity: 0.8, depthWrite: false })
      );
      thread.position.set(0, glassY + (twin ? -1 : 1) * (item.y - 0.12) * 0.5, 0.38);
      grp.add(thread);
    }
  }

  // Sync glyph at the glass (as on the mirror_sync gate): gold dot = you, rose dot = the twin directly below.
  const glyph = new THREE.Group();
  const dotGeom = new THREE.CircleGeometry(0.15, 18);
  const youDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  youDot.position.y = 0.3;
  const twinDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: TWIN_LENS }));
  twinDot.position.y = -0.3;
  glyph.add(youDot, twinDot);
  glyph.position.set(0, glassY, 0.44);
  grp.add(glyph);

  return {
    doorways,
    pedestalGlass,
    parts: { fields, ripples, rippleMats, seamMat },
    ring: { r: ringTall * DOORWAY_PORTAL_R, rotY: MIRROR_EXIT_ROT_Y, sx: DOORWAY_SX, color: HERO_RING, twinColor: TWIN_RING }
  };
}
