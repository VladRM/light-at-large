import * as THREE from 'three';
import { smooth01 } from './mathUtil';
import type { FrameContext } from './types';

/**
 * THE VEIL (Huxley's Reducing Valve / Kastrup's Dissociative Boundary)
 * Chapter V's cathedral-scale rotating 3-Ring Astronomical Astrolabe:
 *  - Ring 1 (Outer — Linear Time): Hexagonal brass-rose clockwork ring with 12 hour-ticks & vernier arc
 *  - Ring 2 (Middle — Local Space): Octagonal violet celestial horizon ring with 4 orbiting moons
 *  - Ring 3 (Inner — Self / Valve): Radiant 24-segment cyan-white optical iris & golden octahedron core
 *
 * Ring rotations are driven by `veilTime`, so holding SHIFT literally freezes the colossal Veil mid-spin
 * and releasing SHIFT whips it back onto the beat! As each membrane is pierced (3 -> 2 -> 1 -> 0),
 * that ring expands explosively outward past the camera while dissolving into stardust.
 */
export class VeilIris {
  public group: THREE.Group;
  private outerGroup: THREE.Group;
  private midGroup: THREE.Group;
  private innerGroup: THREE.Group;
  private coreLight: THREE.Mesh;

  private outerMats: THREE.MeshBasicMaterial[] = [];
  private midMats: THREE.MeshBasicMaterial[] = [];
  private innerMats: THREE.MeshBasicMaterial[] = [];
  private coreMat: THREE.MeshBasicMaterial;

  private outerFade = 1;
  private midFade = 1;
  private innerFade = 1;

  constructor() {
    this.group = new THREE.Group();

    // ---- Ring 1 (Outer — Time): Hexagonal brass-rose clockwork astrolabe ----
    this.outerGroup = new THREE.Group();
    const outerMainMat = new THREE.MeshBasicMaterial({
      color: 0xff5ca8,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    const outerAccentMat = new THREE.MeshBasicMaterial({
      color: 0xffc864,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    this.outerMats.push(outerMainMat, outerAccentMat);

    this.outerGroup.add(new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.22, 6, 6), outerMainMat));
    this.outerGroup.add(new THREE.Mesh(new THREE.TorusGeometry(7.9, 0.08, 6, 36), outerAccentMat));
    // 12 radial clockwork hour-ticks around the outer ring
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.14, i % 3 === 0 ? 0.95 : 0.55, 0.14), outerAccentMat);
      tick.position.set(Math.cos(a) * 8.15, Math.sin(a) * 8.15, 0);
      tick.rotation.z = a + Math.PI * 0.5;
      this.outerGroup.add(tick);
    }

    // ---- Ring 2 (Middle — Space): Octagonal violet horizon ring with 4 orbiting moons ----
    this.midGroup = new THREE.Group();
    const midMainMat = new THREE.MeshBasicMaterial({
      color: 0x8a7cff,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    const midMoonMat = new THREE.MeshBasicMaterial({
      color: 0xd8c8ff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    this.midMats.push(midMainMat, midMoonMat);

    this.midGroup.add(new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.18, 6, 8), midMainMat));
    this.midGroup.add(new THREE.Mesh(new THREE.TorusGeometry(5.55, 0.06, 6, 32), midMoonMat));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const moon = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), midMoonMat);
      moon.position.set(Math.cos(a) * 6.1, Math.sin(a) * 6.1, 0.15);
      this.midGroup.add(moon);
    }

    // ---- Ring 3 (Inner — Self / Valve): 24-segment luminous optical iris ----
    this.innerGroup = new THREE.Group();
    const innerMainMat = new THREE.MeshBasicMaterial({
      color: 0x5ef2ff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    const innerHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfff0c8,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    this.innerMats.push(innerMainMat, innerHaloMat);

    this.innerGroup.add(new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.16, 8, 24), innerMainMat));
    this.innerGroup.add(new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.06, 8, 36), innerHaloMat));

    // ---- Central Core of Mind at Large ----
    this.coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d6,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    this.coreLight = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), this.coreMat);

    this.group.add(this.outerGroup, this.midGroup, this.innerGroup, this.coreLight);
    this.group.visible = false;
  }

  public reset(membranesLeft = 3): void {
    this.outerFade = membranesLeft >= 3 ? 1 : 0;
    this.midFade = membranesLeft >= 2 ? 1 : 0;
    this.innerFade = membranesLeft >= 1 ? 1 : 0;
  }

  /** The epilogue: no astrolabe (fades are kept). */
  public hide(): void {
    this.group.visible = false;
  }

  /**
   * @param visible the chapter shows the Veil astrolabe at all
   * @param reveal staged entrance (0..1)
   * @param opacity overall fade (the Gargantua items' astrolabe opacity)
   */
  public update(f: FrameContext, visible: boolean, reveal: number, opacity: number): void {
    const { dt, time, hero, progress } = f;
    const veilTime = hero.veilTime;
    const heroX = hero.x;
    const bass = f.spectrum.bass;
    const membranesLeft = f.veilMembranesLeft;
    const chronoActive = hero.chronoActive;
    const rev = Math.max(0, Math.min(1, reveal));
    this.group.visible = visible && rev > 0.005;
    if (!this.group.visible) return;

    // Staggered 3D gyroscopic entrance across beats ~8..17.5 (zero sudden pop-in!):
    //   1) Core ignites far in deep space -> 2) Inner Iris unfolds -> 3) Middle Octagon -> 4) Outer Clockwork Ring
    const coreRev = smooth01(rev / 0.28);
    const innerRev = smooth01((rev - 0.18) / 0.34);
    const midRev = smooth01((rev - 0.42) / 0.34);
    const outerRev = smooth01((rev - 0.66) / 0.34);

    // Monumental loom: glides forward smoothly out of deep distance as the Astrolabe assembles!
    const approachEase = smooth01(rev);
    const loomZ = -34.0 + approachEase * 19.5 + progress * 4.8;
    const loomX = heroX + 13.5 - progress * 2.2 + (1 - approachEase) * 4.5;
    this.group.position.set(loomX, 4.9 + (1 - approachEase) * 1.4 + Math.sin(veilTime * 0.9) * 0.38, loomZ);
    this.group.scale.setScalar(1.0);

    const targetOuter = membranesLeft >= 3 ? 1 : 0;
    const targetMid = membranesLeft >= 2 ? 1 : 0;
    const targetInner = membranesLeft >= 1 ? 1 : 0;

    this.outerFade += (targetOuter - this.outerFade) * Math.min(1, dt * 4.8);
    this.midFade += (targetMid - this.midFade) * Math.min(1, dt * 4.8);
    this.innerFade += (targetInner - this.innerFade) * Math.min(1, dt * 4.8);

    // Outer Ring (unfolds last from deep tilt; freezes on SHIFT, explodes outward past camera when shattered!)
    const outerShatter = 1 - this.outerFade;
    const outerVis = this.outerFade * outerRev * opacity;
    this.outerGroup.visible = outerVis > 0.01;
    this.outerGroup.rotation.set(-(1 - outerRev) * 0.95, (1 - outerRev) * 0.35, veilTime * 0.36);
    this.outerGroup.position.z = outerShatter * 16.0 - (1 - outerRev) * 8.0;
    this.outerGroup.scale.setScalar((0.35 + 0.65 * outerRev) * (1.0 + outerShatter * 1.85 + bass * 0.07));
    this.outerMats[0].opacity = outerVis * 0.78;
    this.outerMats[1].opacity = outerVis * (chronoActive ? 0.95 : 0.62);
    this.outerMats[1].color.setHex(chronoActive ? 0x88ffff : 0xffc864);

    // Middle Ring (unfolds third with counter-gyroscopic tilt)
    const midShatter = 1 - this.midFade;
    const midVis = this.midFade * midRev * opacity;
    this.midGroup.visible = midVis > 0.01;
    this.midGroup.rotation.set((1 - midRev) * 0.45, (1 - midRev) * 0.9, -veilTime * 0.54);
    this.midGroup.position.z = midShatter * 16.0 - (1 - midRev) * 6.0;
    this.midGroup.scale.setScalar((0.28 + 0.72 * midRev) * (1.0 + midShatter * 1.75 + bass * 0.09));
    this.midMats[0].opacity = midVis * 0.82;
    this.midMats[1].opacity = midVis * 0.88;

    // Inner Ring (unfolds second right around the nascent Octahedron Core)
    const innerShatter = 1 - this.innerFade;
    const innerVis = this.innerFade * innerRev * opacity;
    this.innerGroup.visible = innerVis > 0.01;
    this.innerGroup.rotation.set((1 - innerRev) * 0.9, -(1 - innerRev) * 0.35, veilTime * 0.82);
    this.innerGroup.position.z = innerShatter * 15.0 - (1 - innerRev) * 4.0;
    this.innerGroup.scale.setScalar((0.2 + 0.8 * innerRev) * (1.0 + innerShatter * 1.9 + bass * 0.11));
    this.innerMats[0].opacity = innerVis * 0.92;
    this.innerMats[1].opacity = innerVis * 0.58;

    // Core ignites first like a distant newborn star, pulsing brighter as each membrane falls!
    this.coreLight.visible = coreRev > 0.01;
    this.coreLight.rotation.y = time * 0.75;
    this.coreLight.rotation.x = veilTime * 0.45;
    this.coreLight.scale.setScalar((0.15 + 0.85 * coreRev) * (1.0 + bass * 0.32 + (3 - membranesLeft) * 0.32));
    this.coreMat.opacity = 0.85 * coreRev * opacity;
    this.coreMat.color.setHex(membranesLeft === 0 ? 0x66ff99 : chronoActive ? 0xa8ffff : 0xfff5d6);
  }
}
