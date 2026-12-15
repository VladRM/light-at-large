import * as THREE from 'three';
import type { SubstrateBuild, SubstrateMat, SubstrateSkin } from './types';

/** Ch III (1998 3D Engine): flat-shaded textured polygon panels and the receding viewport frames. */

function vectorBody({ item, ctx, isRetro, isCosmic }: SubstrateBuild): SubstrateMat | null {
  if (isRetro || isCosmic) return null;
  return new THREE.MeshStandardMaterial({
    map: ctx.tex.polyPanel,
    emissive: 0x162458,
    emissiveIntensity: 0.5,
    flatShading: true,
    transparent: Boolean(item.observerMaterialize),
    opacity: item.observerMaterialize ? 0.08 : 1.0
  });
}

/** Phase 3.4 Receding 1998 Viewport Frame: crisp cyan aperture lip + translucent glass viewport sheen. */
function viewportFrame({ item, grp, depth }: SubstrateBuild): void {
  const isLower = item.y < 0.5;
  const lipY = isLower ? item.h * 0.5 - 0.09 : -item.h * 0.5 + 0.09;
  const lip = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.12, 0.18, depth + 0.14),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff })
  );
  lip.position.y = lipY;
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.06, 0.36, depth + 0.06),
    new THREE.MeshBasicMaterial({ color: 0x4b42a8, transparent: true, opacity: 0.42 })
  );
  bezel.position.y = isLower ? lipY - 0.24 : lipY + 0.24;
  grp.add(lip, bezel);

  if (isLower && item.openingHeight && item.openingHeight > 1.0) {
    const openH = item.openingHeight;
    const openCenterY = item.h * 0.5 + openH * 0.5;
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(item.w * 0.94, openH),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    glass.position.set(0, openCenterY, -0.04);
    // Subtle receding scanline frame ticks inside viewport window
    for (const oy of [-openH * 0.34, openH * 0.34]) {
      const tick = new THREE.Mesh(
        new THREE.PlaneGeometry(item.w * 0.78, 0.05),
        new THREE.MeshBasicMaterial({
          color: 0x80f4ff,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      tick.position.set(0, openCenterY + oy, 0.02);
      grp.add(tick);
    }
    grp.add(glass);
  }
}

export const VECTOR_SUBSTRATE: SubstrateSkin = {
  body: vectorBody,
  details(b) {
    if (b.item.visualStyle === 'viewport_frame') viewportFrame(b);
  }
};
