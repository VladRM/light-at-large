import type * as THREE from 'three';
import type { ChapterFeatures, EraId, LevelItem } from '../../../core/types';
import { GATE_COLORS } from '../../theme';
import type { PortalInfo } from '../types';

export function twinModeColor(delayBeats: number): number {
  // echo -> rose, lead -> white-gold, sync -> gold
  return delayBeats > 0 ? 0xff7eb6 : delayBeats < 0 ? 0xfff0c8 : 0xffc84a;
}

/** The speed-boost gate's per-skin hue: ACCELERANDO gold (Palimpsest), UNBOUND mint (Mind at Large); orange elsewhere. */
export const OVERCLOCK_COLORS: Partial<Record<EraId, number>> = { 7: 0xffda91, 6: 0x7dffd6 };

export function gateColor(item: LevelItem, era: EraId): number {
  if (era === 1) return 0xffffff;
  if (era === 7 && item.gateKind === 'chapter_aperture') return 0xb08747;
  if (item.gateKind === 'overclock') return OVERCLOCK_COLORS[era] ?? GATE_COLORS.overclock;
  if (item.gateKind === 'twin_shift' || item.gateKind === 'mirror_sync') {
    return twinModeColor(item.twinDelay ?? (item.gateKind === 'mirror_sync' ? 1 : 0));
  }
  return GATE_COLORS[item.gateKind ?? 'chapter_aperture'];
}

/**
 * World-space portal frame of a built gate: mirrors the geometry choices of the gate builders in this folder
 * (measurement.ts apparatus, corridorArch.ts, doorway.ts rings, mirrorExit.ts).
 */
export function portalInfo(item: LevelItem, era: EraId, features: ChapterFeatures, mesh: THREE.Object3D): PortalInfo {
  const k = item.gateKind;
  const aperture = k === 'chapter_aperture';
  let y: number;
  let r: number;
  let rotY = era === 0 || era === 2 || era === 6 || era === 7 ? -Math.PI * 0.36 : -Math.PI * 0.42;
  let sx = 0.78;
  let color = gateColor(item, era);
  let twinColor: number | undefined;
  if (k === 'observer_gate') {
    const bottom = item.requireAperture ? item.y : 0.45;
    const top = item.requireAperture ? item.y + item.h : 5.95;
    y = (bottom + top) * 0.5;
    r = (top - bottom) * 0.46;
    sx = 0.6;
  } else if (k === 'z_unfold' && item.requireAperture) {
    // Ch III 2-lane corridor exit arch: spans Z, so its plane is Y/Z
    y = item.y + item.h * 0.5;
    r = item.h * 0.5;
    rotY = Math.PI / 2;
    sx = 1.25;
  } else {
    y = mesh.position.y;
    const ringTall = item.requireAperture
      ? Math.min(item.h * 0.96, aperture ? 4.2 : 2.85)
      : aperture
        ? 4.8
        : 3.2;
    r = ringTall * 0.42;
    // Mirror exit portal (mirrorExit.ts): the twin's rose half exists whenever the twin is still active at the exit.
    if (features.mirrorAtExit && aperture) {
      rotY = -Math.PI * 0.37;
      color = 0xffc84a;
      twinColor = 0xff9cc8;
    }
  }
  return { x: item.x + item.w * 0.5, y, z: mesh.position.z, r, rotY, sx, color, twinColor };
}
