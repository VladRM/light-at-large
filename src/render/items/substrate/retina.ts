import * as THREE from 'three';
import type { SubstrateBuild, SubstrateSkin } from './types';

/**
 * Ch IV (2024 Retina): the shared smoked-plum slab glass is picked by the substrate builder itself (retinaSlab.ts,
 * before the twin lens); this skin only adds the Phase 4.4 lens apertures.
 */

/** Photonic Lens Aperture: dark-obsidian waveguide with luminous gold-ivory refractive lips & warm glass sheen. */
function opticalAperture({ item, grp, depth, twinLens }: SubstrateBuild): void {
  const isLower = item.y < 0.5;
  const lipY = isLower ? item.h * 0.5 - 0.1 : -item.h * 0.5 + 0.1;
  // Twin-space lenses (under the glass) wear the twin's rose-gold lip and magenta trim.
  const lip = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.16, 0.2, depth + 0.16),
    new THREE.MeshBasicMaterial({ color: twinLens ? 0xffa6cf : 0xffd278 })
  );
  lip.position.y = lipY;
  const irisTrim = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.08, 0.34, depth + 0.08),
    new THREE.MeshBasicMaterial({
      color: twinLens ? 0xff3cc8 : 0xff5a9c,
      transparent: true,
      opacity: twinLens ? 0.6 : 0.44
    })
  );
  irisTrim.position.y = isLower ? lipY - 0.24 : lipY + 0.24;
  grp.add(lip, irisTrim);

  if (isLower && item.openingHeight && item.openingHeight > 1.0) {
    const openH = item.openingHeight;
    const openCenterY = item.h * 0.5 + openH * 0.5;
    const lensSheet = new THREE.Mesh(
      new THREE.PlaneGeometry(item.w * 0.92, openH),
      new THREE.MeshBasicMaterial({
        color: 0xffb84d,
        transparent: true,
        opacity: 0.09,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    lensSheet.position.set(0, openCenterY, -0.04);
    // Delicate horizontal optical focus lines framing the open photonic window
    for (const oy of [-openH * 0.36, openH * 0.36]) {
      const tick = new THREE.Mesh(
        new THREE.PlaneGeometry(item.w * 0.72, 0.045),
        new THREE.MeshBasicMaterial({
          color: 0xffe4a0,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      tick.position.set(0, openCenterY + oy, 0.02);
      grp.add(tick);
    }
    grp.add(lensSheet);
  }
}

export const RETINA_SUBSTRATE: SubstrateSkin = {
  details(b) {
    if (b.item.visualStyle === 'optical_aperture') opticalAperture(b);
  }
};
