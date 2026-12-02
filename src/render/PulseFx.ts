import * as THREE from 'three';
import { markShared } from './dispose';

/** Gameplay wave pulses (gate ripples, collapse rings, detector beam flashes). */
export type WavePulseKind = 'ripple' | 'collapse_ring' | 'beam_flash';
/** Portal-pass / chapter-exit pulses (additive, in a doorway's plane or camera-facing). */
export type PortalPulseKind = 'portal_ring' | 'portal_disc';

interface Pulse {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  kind: WavePulseKind | PortalPulseKind;
  /** Horizontal squash (portal rings follow the 0.78-wide doorway ellipse). */
  sx: number;
}

/**
 * Transient expanding / contracting ring, disc and beam pulses. Geometry is shared (markShared: never freed per
 * pulse or with a chapter); only the tiny per-pulse material is disposed when a pulse ends.
 */
export class PulseFx {
  public readonly group = new THREE.Group();
  /** Shared unit ring (also handed to item builds as ItemBuildContext.pulseRingGeom). */
  public readonly ringGeom = markShared(new THREE.RingGeometry(0.84, 1.0, 40));
  private beamGeom = markShared(new THREE.PlaneGeometry(1.1, 6.4));
  // Portal-pass FX: a crisp thin shockwave ring and a soft flash disc
  private portalRingGeom = markShared(new THREE.RingGeometry(0.9, 1.0, 64));
  /** Shared unit disc (also used by the chapter-exit glows). */
  public readonly discGeom = markShared(new THREE.CircleGeometry(1.0, 48));
  private pulses: Pulse[] = [];

  public clear(): void {
    for (const fx of this.pulses) {
      this.group.remove(fx.mesh);
      fx.mat.dispose();
    }
    this.pulses = [];
  }

  public spawnWave(
    x: number,
    y: number,
    z: number,
    color: number,
    kind: WavePulseKind,
    duration: number,
    startScale: number,
    endScale: number,
    startOpacity: number,
    flat = false
  ): void {
    const geom = kind === 'beam_flash' ? this.beamGeom : this.ringGeom;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: startOpacity,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z + (flat ? 0 : 0.12));
    if (flat) mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(startScale);
    this.group.add(mesh);
    this.pulses.push({
      mesh,
      mat,
      age: 0,
      duration,
      startScale,
      endScale,
      startOpacity,
      kind,
      sx: 1
    });
  }

  /**
   * Portal-pass FX pulse (additive): a shockwave ring or a flash disc lying in the plane rotated `rotY` about Y
   * (the doorway's own plane; 0 = facing the camera). Scales are radii; `delay` staggers rings in a burst.
   */
  public spawnPortal(
    kind: PortalPulseKind,
    x: number,
    y: number,
    z: number,
    color: number,
    rotY: number,
    sx: number,
    duration: number,
    startScale: number,
    endScale: number,
    startOpacity: number,
    delay = 0
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(kind === 'portal_ring' ? this.portalRingGeom : this.discGeom, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.scale.set(startScale * sx, startScale, startScale);
    mesh.visible = delay <= 0;
    this.group.add(mesh);
    this.pulses.push({
      mesh,
      mat,
      age: -delay,
      duration,
      startScale,
      endScale,
      startOpacity,
      kind,
      sx
    });
  }

  public update(dt: number): void {
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const fx = this.pulses[i];
      fx.age += dt;
      if (fx.age < 0) continue; // staggered (delayed) pulse not started yet
      fx.mesh.visible = true;
      const p = Math.min(1, fx.age / fx.duration);
      if (p >= 1) {
        this.group.remove(fx.mesh);
        fx.mat.dispose();
        this.pulses.splice(i, 1);
        continue;
      }
      const ease = fx.kind === 'collapse_ring' ? p * p : 1 - Math.pow(1 - p, 2.2);
      if (fx.kind === 'beam_flash') {
        fx.mesh.scale.set(1.0 + (1 - p) * 0.75, 1.0, 1.0);
        fx.mat.opacity = fx.startOpacity * (1 - p);
      } else if (fx.kind === 'portal_ring' || fx.kind === 'portal_disc') {
        const e = 1 - (1 - p) * (1 - p) * (1 - p);
        const s = fx.startScale + (fx.endScale - fx.startScale) * e;
        fx.mesh.scale.set(s * fx.sx, s, s);
        fx.mat.opacity = fx.startOpacity * (fx.kind === 'portal_disc' ? (1 - p) * (1 - p) : Math.pow(1 - p, 1.4));
      } else {
        const s = fx.startScale + (fx.endScale - fx.startScale) * ease;
        fx.mesh.scale.setScalar(s);
        fx.mat.opacity = fx.startOpacity * (1 - p);
      }
    }
  }
}
