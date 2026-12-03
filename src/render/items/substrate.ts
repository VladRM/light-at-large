import * as THREE from 'three';
import { CYAN, GOLD, WHITE } from '../theme';
import type { LevelItem } from '../../core/types';
import { FLARE_EMISSIVE, FLARE_WIRE, lockInFlare, itemLayout } from './common';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

function buildSubstrate(item: LevelItem & { kind: 'substrate' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos, depth } = itemLayout(item, ctx.era);
  const { era, palette: pal, tex } = ctx;
  const grp = new THREE.Group();
  const geom = new THREE.BoxGeometry(item.w, item.h, depth);
  const isRetro = item.realityMask === 'retro';
  const isCosmic = item.realityMask === 'cosmic';
  // Ch IV twin-space lens (mirror 'bottom'): lives under the glass for real, in the twin's rose palette.
  // Gameplay (which side of the glass it belongs to), so it follows the chapter and wins over every skin —
  // except reality-masked Ch VI walls, which keep their Cosmic (Cyan) / 1974 (Green) identity on both sides.
  const twinLens = ctx.features.twinSpace && item.mirror === 'bottom' && !isRetro && !isCosmic;

  let mat: THREE.Material & { opacity?: number; transparent?: boolean };
  if (twinLens) {
    mat = new THREE.MeshStandardMaterial({
      color: 0x1a0a1e,
      emissive: 0x4a0c40,
      emissiveIntensity: 0.62,
      roughness: 0.18,
      metalness: 0.8
    });
  } else if (era === 1) {
    mat = new THREE.MeshBasicMaterial({ color: WHITE });
  } else if (era === 2 && !isRetro && !isCosmic) {
    if (item.visualStyle === 'transistor_lock') {
      // Bespoke Closed Transistor Gate (copper barrier with locked vertical ribs)
      mat = new THREE.MeshStandardMaterial({
        color: 0x3b2416,
        emissive: 0x6b3a16,
        emissiveIntensity: 0.42,
        roughness: 0.42,
        metalness: 0.48,
        transparent: true,
        opacity: 1
      });
    } else if (item.visualStyle === 'interference_fringe') {
      // Bespoke Double-Slit Interference Fringe baffle (calm dark matte silicon + luminous aperture lip)
      mat = new THREE.MeshStandardMaterial({
        color: 0x0b1c26,
        emissive: 0x0d2d3c,
        emissiveIntensity: 0.48,
        roughness: 0.65,
        metalness: 0.25,
        transparent: true,
        opacity: 1
      });
    } else if (item.visualStyle === 'destructive_node') {
      // Bespoke Central Destructive Interference Node (dark phase-cancellation core)
      mat = new THREE.MeshStandardMaterial({
        color: 0x09111d,
        emissive: 0x1b1c46,
        emissiveIntensity: 0.55,
        roughness: 0.5,
        metalness: 0.3,
        transparent: true,
        opacity: 1
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        map: item.busLayer === 'b' ? tex.pcbTraceB : tex.pcbTraceA,
        emissive:
          item.busLayer === 'b'
            ? 0x351a66
            : item.visualStyle === 'z_riser'
              ? 0x1e3838
              : 0x0d3034,
        emissiveIntensity: item.visualStyle === 'z_riser' ? 0.58 : 0.45,
        roughness: 0.5,
        metalness: 0.2,
        transparent: true,
        opacity: 1
      });
    }
  } else if (era === 3 && !isRetro && !isCosmic) {
    mat = new THREE.MeshStandardMaterial({
      map: tex.polyPanel,
      emissive: 0x162458,
      emissiveIntensity: 0.5,
      flatShading: true,
      transparent: Boolean(item.observerMaterialize),
      opacity: item.observerMaterialize ? 0.08 : 1.0
    });
  } else {
    const col = isRetro ? 0x44ff77 : isCosmic ? 0x00e5ff : pal.sub;
    mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: isRetro ? 0x22cc55 : isCosmic ? 0x00aaff : pal.edge,
      emissiveIntensity: isRetro || isCosmic ? 0.8 : era >= 4 ? 0.25 : 0.1,
      roughness: era >= 4 ? 0.18 : 0.6,
      metalness: era >= 4 ? 0.8 : 0.15,
      transparent: isRetro || isCosmic || Boolean(item.observerMaterialize),
      opacity: item.observerMaterialize ? 0.08 : 1.0
    });
  }
  grp.add(new THREE.Mesh(geom, mat));

  // Ch VI Dual-Reality silhouette cues so 1974 Retro vs ∞ Cosmic are unmistakable even across the 50/50 CRT split!
  if (isRetro) {
    // 1974 CRT horizontal phosphor scan-bars
    const barCount = Math.max(2, Math.min(8, Math.floor(item.h * 1.15)));
    const barMat = new THREE.MeshBasicMaterial({
      color: 0xa8ffbe,
      transparent: true,
      opacity: 0.72
    });
    for (let i = 0; i < barCount; i++) {
      const f = (i + 0.5) / barCount - 0.5;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.82, 0.085, depth + 0.07), barMat);
      bar.position.y = f * (item.h * 0.84);
      grp.add(bar);
    }
  } else if (isCosmic) {
    // ∞ Cosmic vertical starlight core vein + diamond crest
    const veinMat = new THREE.MeshBasicMaterial({
      color: 0xc8ffff,
      transparent: true,
      opacity: 0.82
    });
    const vein = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(0.2, item.w * 0.24), Math.max(0.24, item.h * 0.84), depth + 0.07),
      veinMat
    );
    grp.add(vein);
    if (item.w >= 2.2) {
      // Horizontal starlight top crest on Cosmic bridges
      const crest = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.94, 0.1, depth + 0.08), veinMat);
      crest.position.y = item.h * 0.5 - 0.05;
      grp.add(crest);
    }
  }

  // Bespoke architectural details for Chapter II signature substrates
  if (era === 2 && item.visualStyle === 'transistor_lock') {
    const ribMat = new THREE.MeshBasicMaterial({
      color: 0xffb84d,
      transparent: true,
      opacity: 0.72
    });
    for (const ox of [-item.w * 0.28, 0, item.w * 0.28]) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, item.h - 0.3, depth + 0.08),
        ribMat
      );
      rib.position.x = ox;
      grp.add(rib);
    }
    const lockCapGeom = new THREE.BoxGeometry(item.w + 0.12, 0.22, depth + 0.12);
    const topCap = new THREE.Mesh(lockCapGeom, ribMat);
    topCap.position.y = item.h * 0.5 - 0.11;
    const botCap = new THREE.Mesh(lockCapGeom, ribMat);
    botCap.position.y = -item.h * 0.5 + 0.11;
    grp.add(topCap, botCap);
  } else if (era === 2 && item.visualStyle === 'interference_fringe') {
    // Luminous constructive fringe lip facing the open wave channel
    const isLower = item.y < 0.5;
    const lipY = isLower ? item.h * 0.5 - 0.08 : -item.h * 0.5 + 0.08;
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(item.w + 0.08, 0.16, depth + 0.08),
      new THREE.MeshBasicMaterial({ color: CYAN })
    );
    lip.position.y = lipY;
    const softBand = new THREE.Mesh(
      new THREE.BoxGeometry(item.w + 0.04, 0.42, depth + 0.04),
      new THREE.MeshBasicMaterial({
        color: GOLD,
        transparent: true,
        opacity: 0.22
      })
    );
    softBand.position.y = isLower ? lipY - 0.24 : lipY + 0.24;
    grp.add(lip, softBand);

    // Whisper-soft constructive interference light band inside the 4.0u opening
    if (isLower && item.openingHeight && item.openingHeight > 1.0) {
      const openH = item.openingHeight;
      const openCenterY = item.h * 0.5 + openH * 0.5;
      const openWash = new THREE.Mesh(
        new THREE.PlaneGeometry(item.w * 0.96, openH),
        new THREE.MeshBasicMaterial({
          color: CYAN,
          transparent: true,
          opacity: 0.095,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      openWash.position.set(0, openCenterY, -0.05);
      grp.add(openWash);

      // Delicate horizontal bright constructive intensity ticks peaking at channel center
      const tickOffsets = [-openH * 0.26, 0, openH * 0.26];
      for (let ti = 0; ti < tickOffsets.length; ti++) {
        const isCenter = ti === 1;
        const tick = new THREE.Mesh(
          new THREE.PlaneGeometry(item.w * (isCenter ? 0.88 : 0.62), isCenter ? 0.07 : 0.045),
          new THREE.MeshBasicMaterial({
            color: isCenter ? GOLD : CYAN,
            transparent: true,
            opacity: isCenter ? 0.34 : 0.22,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        tick.position.set(0, openCenterY + tickOffsets[ti], 0.02);
        grp.add(tick);
      }
    }
  } else if (era === 2 && item.visualStyle === 'destructive_node') {
    // Calm phase-cancellation nodal band across the center of the destructive node
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(item.w + 0.08, 0.1, depth + 0.08),
      new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.85 })
    );
    grp.add(band);
  } else if (era === 3 && item.visualStyle === 'viewport_frame') {
    // Ch III Phase 3.4 Receding 1998 Viewport Frame: crisp cyan aperture lip + translucent glass viewport sheen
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
  } else if (era === 4 && item.visualStyle === 'optical_aperture') {
    // Ch IV Phase 4.4 Photonic Lens Aperture: dark-obsidian waveguide with luminous gold-ivory refractive lips & warm glass sheen!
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

  const wireCol = isRetro
    ? 0x66ff99
    : isCosmic
      ? 0x88f8ff
      : item.observerMaterialize
        ? 0x44f0ff
        : era === 2 && item.visualStyle === 'interference_fringe'
          ? 0x3298b8
          : era === 2 && item.visualStyle === 'destructive_node'
            ? CYAN
            : twinLens
              ? 0xff8fb8
              : pal.edge;
  grp.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geom),
      new THREE.LineBasicMaterial({
        color: wireCol,
        transparent: era === 2 && item.busLayer === 'a' && item.visualStyle === 'transistor_lock',
        opacity: 1
      })
    )
  );
  if (item.mirror === 'bottom') {
    // TWIN SPACE: world span [-(y+h), -y]; flipped so the lens lip still faces the twin's opening.
    grp.rotation.z = Math.PI;
    grp.position.set(cx, -cy, zPos);
  } else {
    grp.position.set(cx, cy, zPos);
  }
  return { mesh: grp, solidMat: mat };
}

function updateSubstrate(v: ItemVisual, f: ItemFrameContext): void {
  const it = v.item;
  const { time, hero } = f;
  const busB = f.features.busB;
  // Ch II Parallel Bus depth dimming: Trace A becomes translucent while hero rides Trace B!
  if (busB && it.busLayer === 'a' && v.solidMat && typeof v.solidMat.opacity === 'number') {
    const onB = hero.busLayer === 'b';
    v.solidMat.opacity = onB ? (it.visualStyle === 'transistor_lock' ? 0.26 : 0.34) : 1.0;
    if (v.lockMats) for (const m of v.lockMats) m.opacity = onB ? 0.34 : 0.85;
  }

  // Ch III OBSERVER PLATFORMS: wireframe outline flares bright white-cyan as it locks into solid 3D geometry!
  if (it.observerMaterialize && v.solidMat && typeof v.solidMat.opacity === 'number') {
    const distAhead = it.x - hero.x;
    const t = Math.max(0, Math.min(1, 1 - (distAhead - 5.0) / 8.5));
    v.solidMat.opacity = 0.06 + t * 0.94;
    for (const child of v.mesh.children) {
      if ((child as THREE.LineSegments).isLineSegments) {
        const lm = (child as THREE.LineSegments).material as THREE.LineBasicMaterial;
        if (t > 0.15 && t < 0.88) lm.color.setHex(0xa8fcff);
        else if (t >= 0.88) lm.color.setHex(0x00e5ff);
        else lm.color.setHex(0x2884a8);
      }
    }
    // Lock-in LIGHT pop (no scale change): the first frame t crosses 0.88 the emissive + outline flare toward
    // white-cyan, then settle back (fast attack, ease-out decay ~0.3s). Re-arms when t drops below 0.88.
    const ud = v.mesh.userData as { obsPopStart?: number; obsBaseEmissive?: number; obsBaseK?: number };
    const sm = v.solidMat as THREE.MeshStandardMaterial;
    if (sm.isMeshStandardMaterial && ud.obsBaseEmissive === undefined) {
      ud.obsBaseEmissive = sm.emissive.getHex();
      ud.obsBaseK = sm.emissiveIntensity;
    }
    let flare = 0;
    if (t >= 0.88) {
      if (ud.obsPopStart === undefined) ud.obsPopStart = time;
      flare = lockInFlare(time - ud.obsPopStart);
    } else if (ud.obsPopStart !== undefined) {
      ud.obsPopStart = undefined;
    }
    if (sm.isMeshStandardMaterial && ud.obsBaseEmissive !== undefined) {
      sm.emissive.setHex(ud.obsBaseEmissive).lerp(FLARE_EMISSIVE, flare * 0.55);
      sm.emissiveIntensity = (ud.obsBaseK ?? 0.5) + 0.55 * flare;
    }
    if (flare > 0) {
      for (const child of v.mesh.children) {
        if ((child as THREE.LineSegments).isLineSegments) {
          ((child as THREE.LineSegments).material as THREE.LineBasicMaterial).color.lerp(FLARE_WIRE, flare);
        }
      }
    }
  }
}

export const substrate: ItemVisualModule<'substrate'> = { build: buildSubstrate, update: updateSubstrate };
