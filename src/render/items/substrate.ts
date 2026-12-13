import * as THREE from 'three';
import { quantumPanel } from './quantumPanel';
import { buildAfterimageGlass } from './afterimageGlass';
import { BRIDGE_COLORS } from '../ObserverBridges';
import { bridgeRevealProgress } from '../../core/observerBridges';
import { CYAN, GOLD, WHITE } from '../theme';
import type { LevelItem } from '../../core/types';
import { FLARE_EMISSIVE, FLARE_WIRE, lockInFlare, itemLayout } from './common';
import { addRetinaSlabEdges, isRetinaSlab, retinaSlabMaterials, updateRetinaSlab } from './retinaSlab';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

function buildSubstrate(item: LevelItem & { kind: 'substrate' }, ctx: ItemBuildContext): BuiltItem {
  if (ctx.era === 0) return buildAfterimageGlass(item);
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
  // Ch IV Retina slabs: one shared smoked-plum glass shader per side of the glass (items whose material the
  // renderer drives per item — observer render-in, near fades, bus B — keep their own material).
  const retinaSlab =
    era === 4 &&
    !isRetro &&
    !isCosmic &&
    !item.observerMaterialize &&
    !item.hiddenUntilNear &&
    item.busLayer !== 'b';
  const retina = retinaSlab ? retinaSlabMaterials(twinLens) : null;
  if (retinaSlab) addRetinaSlabEdges(geom, item.h, item.visualStyle === 'optical_aperture' && item.y >= 0.5);

  let mat: THREE.Material & { opacity?: number; transparent?: boolean };
  if (retina) {
    mat = retina.body;
  } else if (twinLens) {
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
  } else if (era === 6 && !isRetro && !isCosmic && item.visualStyle === 'interference_fringe') {
    // Ch VI 1987 Wave Channel Baffle: deep starlit silicon housing (luminous lips & constructive wash added below!)
    mat = new THREE.MeshStandardMaterial({
      color: 0x0a1628,
      emissive: 0x102c48,
      emissiveIntensity: 0.52,
      roughness: 0.38,
      metalness: 0.55,
      transparent: true,
      opacity: 1
    });
  } else if (era === 6 && !isRetro && !isCosmic && item.h > 1) {
    mat = quantumPanel(item.w, item.h, GOLD);
  } else if (era === 6 && !isRetro && !isCosmic) {
    // Ch VI Non-Masked Deck (6.2c Observer Bridges & 6.4 Cathedral Starlight Runway): sculpted obsidian-glass deck!
    mat = new THREE.MeshStandardMaterial({
      map: item.observerMaterialize ? tex.polyPanel : null,
      color: item.observerMaterialize ? 0x101c3a : 0x10132a,
      emissive: item.observerMaterialize ? 0x183c6e : 0x261a4e,
      emissiveIntensity: 0.52,
      roughness: 0.22,
      metalness: 0.78,
      flatShading: Boolean(item.observerMaterialize),
      transparent: Boolean(item.observerMaterialize),
      opacity: item.observerMaterialize ? 0.08 : 1.0
    });
  } else {
    // High-contrast dark-core housings for isRetro / isCosmic so their blazing phosphor/starlight trim pops!
    const col = isRetro ? 0x072613 : isCosmic ? 0x07172e : pal.sub;
    mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: isRetro ? 0x126630 : isCosmic ? 0x0c4478 : pal.edge,
      emissiveIntensity: isRetro || isCosmic ? 0.62 : era >= 4 ? 0.25 : 0.1,
      roughness: isRetro ? 0.34 : era >= 4 ? 0.18 : 0.6,
      metalness: isRetro ? 0.35 : era >= 4 ? 0.82 : 0.15,
      transparent: isRetro || isCosmic || Boolean(item.observerMaterialize),
      opacity: item.observerMaterialize ? 0.08 : 1.0
    });
  }
  grp.add(new THREE.Mesh(geom, mat));

  // Ch VI Dual-Reality Quantum Constructs: high-contrast architectural silhouettes (1974 CRT Monolith vs ∞ Starlight Prism)
  if (isRetro) {
    // 1974 CRT Phosphor Lattice Monolith: dark emerald core + blazing phosphor scan-rungs + side rails + terminal caps
    const barMat = new THREE.MeshBasicMaterial({
      color: 0x8cffae,
      transparent: true,
      opacity: 0.88
    });
    const capMat = new THREE.MeshBasicMaterial({
      color: 0x44ff77,
      transparent: true,
      opacity: 0.94
    });
    const hiMat = new THREE.MeshBasicMaterial({
      color: 0xd8ffe4,
      transparent: true,
      opacity: 0.92
    });
    if (item.h >= 2.0) {
      // Twin crisp vertical oscilloscope rail strips framing the dark emerald body
      for (const sx of [-item.w * 0.44, item.w * 0.44]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, item.h - 0.3, depth + 0.08), capMat);
        rail.position.x = sx;
        grp.add(rail);
      }
      // Evenly spaced glowing phosphor scan-rungs
      const barCount = Math.max(4, Math.min(10, Math.floor(item.h * 1.35)));
      for (let i = 0; i < barCount; i++) {
        const f = (i + 0.5) / barCount - 0.5;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.84, 0.09, depth + 0.1), barMat);
        bar.position.y = f * (item.h * 0.86);
        grp.add(bar);
      }
      // Heavy CRT emitter caps + white-green terminal strips
      for (const sy of [-item.h * 0.5 + 0.12, item.h * 0.5 - 0.12]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.26, 0.22, depth + 0.16), capMat);
        cap.position.y = sy;
        const tip = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.3, 0.07, depth + 0.2), hiMat);
        tip.position.y = sy;
        grp.add(cap, tip);
      }
    } else {
      // Horizontal 1974 CRT phosphor sky-bridge: glowing deck + pixel truss ribs + terminal end-caps
      const topDeck = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.1, 0.13, depth + 0.12), hiMat);
      topDeck.position.y = item.h * 0.5 - 0.05;
      const botTrim = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.94, 0.075, depth + 0.08), capMat);
      botTrim.position.y = -item.h * 0.5 + 0.04;
      grp.add(topDeck, botTrim);
      const ribCount = Math.max(3, Math.floor(item.w / 1.1));
      for (let i = 0; i < ribCount; i++) {
        const rx = ((i + 0.5) / ribCount - 0.5) * (item.w - 0.5);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, item.h * 0.72, depth + 0.08), barMat);
        rib.position.x = rx;
        grp.add(rib);
      }
      for (const sx of [-item.w * 0.5 + 0.08, item.w * 0.5 - 0.08]) {
        const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, item.h + 0.12, depth + 0.14), capMat);
        endCap.position.x = sx;
        grp.add(endCap);
      }
    }
  } else if (isCosmic) {
    // ∞ Cosmic Starlight Prism Monolith: deep sapphire core + incandescent vertical beam + animated diamond collars
    const veinMat = new THREE.MeshBasicMaterial({
      color: 0xdcffff,
      transparent: true,
      opacity: 0.92
    });
    const collarMat = new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.88
    });
    const sheathMat = new THREE.MeshBasicMaterial({
      color: 0x22c8ff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    if (item.h >= 2.0) {
      const vein = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(0.22, item.w * 0.24), item.h * 0.94, depth + 0.12),
        veinMat
      );
      const sheath = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(0.56, item.w * 0.52), item.h * 0.9, depth + 0.08),
        sheathMat
      );
      grp.add(vein, sheath);
      const collarCount = Math.max(2, Math.min(4, Math.floor(item.h / 2.0)));
      for (let i = 0; i < collarCount; i++) {
        const f = collarCount === 1 ? 0 : (i / (collarCount - 1) - 0.5) * 0.64;
        const collar = new THREE.Mesh(new THREE.TorusGeometry(item.w * 0.66, 0.065, 6, 4), collarMat);
        collar.rotation.x = Math.PI * 0.42;
        collar.rotation.z = Math.PI / 4 + i * 0.4;
        collar.position.y = f * item.h;
        collar.userData.isCosmicCollar = true;
        collar.userData.collarIdx = i;
        grp.add(collar);
      }
      // Faceted starlight apex caps
      for (const sy of [-item.h * 0.5 + 0.12, item.h * 0.5 - 0.12]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.24, 0.2, depth + 0.16), collarMat);
        cap.position.y = sy;
        const rim = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.3, 0.065, depth + 0.2), veinMat);
        rim.position.y = sy;
        grp.add(cap, rim);
      }
    } else {
      // Horizontal ∞ Cosmic starlight sky-bridge: incandescent crest + crystal diamond nodes + cyan under-keel
      const crest = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.1, 0.13, depth + 0.12), veinMat);
      crest.position.y = item.h * 0.5 - 0.05;
      const under = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.9, 0.08, depth + 0.08), collarMat);
      under.position.y = -item.h * 0.5 + 0.04;
      grp.add(crest, under);
      const nodeCount = Math.max(3, Math.floor(item.w / 1.5));
      for (let i = 0; i < nodeCount; i++) {
        const nx = ((i + 0.5) / nodeCount - 0.5) * (item.w - 0.7);
        const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), collarMat);
        node.scale.set(1.15, 0.65, 1.0);
        node.position.set(nx, 0, depth * 0.5 + 0.04);
        grp.add(node);
      }
      for (const sx of [-item.w * 0.5 + 0.08, item.w * 0.5 - 0.08]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, item.h + 0.12, depth + 0.14), collarMat);
        cap.position.x = sx;
        grp.add(cap);
      }
    }
  } else if (era === 6 && item.visualStyle !== 'interference_fringe' && item.h > 1) {
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(item.w + 0.08, 0.12, depth + 0.1),
      new THREE.MeshBasicMaterial({ color: 0xffe6a1 })
    );
    lip.position.y = (item.h * 0.5 - 0.06) * (item.y > 0 ? -1 : 1);
    grp.add(lip);
  } else if (era === 6 && item.visualStyle !== 'interference_fringe') {
    // Ch VI Sculpted Observer Bridges (6.2c) & Cathedral Starlight Runway (6.4)
    const isObs = Boolean(item.observerMaterialize);
    const bridgeColor = item.observerBridge !== undefined ? BRIDGE_COLORS[item.observerBridge] : undefined;
    const railCol = bridgeColor ?? (isObs ? 0x7ef8ff : 0xffe49e);
    const keelCol = isObs ? 0x3898ff : 0xff66cc;
    const initOp = isObs ? 0.14 : 0.94;
    const railMat = new THREE.MeshBasicMaterial({ color: railCol, transparent: isObs, opacity: initOp });
    const keelMat = new THREE.MeshBasicMaterial({ color: keelCol, transparent: isObs, opacity: isObs ? 0.12 : 0.85 });
    const ribMat = new THREE.MeshBasicMaterial({
      color: isObs ? 0x48c8ff : 0x80f2ff,
      transparent: true,
      opacity: isObs ? 0.12 : 0.68
    });

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.1, 0.12, depth + 0.12), railMat);
    topRail.position.y = item.h * 0.5 - 0.04;
    const botKeel = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.92, 0.075, depth + 0.08), keelMat);
    botKeel.position.y = -item.h * 0.5 + 0.04;
    grp.add(topRail, botKeel);

    const spanRibs = Math.max(3, Math.min(10, Math.floor(item.w / 1.45)));
    for (let i = 0; i < spanRibs; i++) {
      const rx = ((i + 0.5) / spanRibs - 0.5) * (item.w - 0.6);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, item.h * 0.72, depth + 0.08), ribMat);
      rib.position.x = rx;
      grp.add(rib);
    }
    for (const sx of [-item.w * 0.5 + 0.08, item.w * 0.5 - 0.08]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, item.h + 0.1, depth + 0.14), railMat);
      cap.position.x = sx;
      grp.add(cap);
    }
    if (isObs) {
      grp.userData.obsTrimMats = [railMat, keelMat, ribMat];
    }
    if (item.observerBridge !== undefined) {
      const badge = new THREE.RingGeometry(0.078, 0.147, 4);
      const count = item.observerBridge + 1;
      for (let i = 0; i < count; i++) {
        const diamond = new THREE.Mesh(badge, railMat);
        diamond.position.set((i - (count - 1) * 0.5) * 0.38, 0, depth * 0.5 + 0.045);
        grp.add(diamond);
      }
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
  } else if ((era === 2 || era === 6) && item.visualStyle === 'interference_fringe') {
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
        : (era === 2 || era === 6) && item.visualStyle === 'interference_fringe'
          ? 0x38b8d8
          : era === 2 && item.visualStyle === 'destructive_node'
            ? CYAN
            : twinLens
              ? 0xff8fb8
              : pal.edge;
  grp.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geom),
      retina?.wire ??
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
  if (v.glass) {
    const u = v.glass.uniforms;
    u.uTime.value = f.reducedMotion ? 0 : f.musicTime;
    u.uPulse.value = f.reducedMotion ? 0 : Math.exp(-5 * f.beatPhase);
    u.uLight.value.set(hero.x + 0.5, it.mirror === 'bottom' ? hero.mirrorY + 0.5 : hero.y + 0.5);
    return;
  }
  if (isRetinaSlab(v.solidMat)) {
    updateRetinaSlab(v.solidMat, f);
    return;
  }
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
    const observedAt = hero.observerTrace?.observedAt;
    const bridgeIndex = it.observerBridge;
    const hasTrace = bridgeIndex !== undefined && observedAt != null;
    const t = hasTrace
      ? f.reducedMotion ? 1 : bridgeRevealProgress(bridgeIndex, (f.musicTime - observedAt) / f.secPerBeat)
      : Math.max(0, Math.min(1, 1 - (distAhead - 5.0) / 8.5));
    v.solidMat.opacity = 0.06 + t * 0.94;
    for (const child of v.mesh.children) {
      if ((child as THREE.LineSegments).isLineSegments) {
        const lm = (child as THREE.LineSegments).material as THREE.LineBasicMaterial;
        if (t > 0.15 && t < 0.88) lm.color.setHex(0xa8fcff);
        else if (t >= 0.88) lm.color.setHex(bridgeIndex === undefined ? 0x00e5ff : BRIDGE_COLORS[bridgeIndex]);
        else lm.color.setHex(0x2884a8);
      }
    }
    // Lock-in LIGHT pop (no scale change): the first frame t crosses 0.88 the emissive + outline flare toward
    // white-cyan, then settle back (fast attack, ease-out decay ~0.3s). Re-arms when t drops below 0.88.
    const ud = v.mesh.userData as {
      obsPopStart?: number;
      obsBaseEmissive?: number;
      obsBaseK?: number;
      obsTrimMats?: THREE.MeshBasicMaterial[];
    };
    if (ud.obsTrimMats) {
      for (const tm of ud.obsTrimMats) tm.opacity = 0.12 + t * 0.84;
    }
    const sm = v.solidMat as THREE.MeshStandardMaterial;
    if (sm.isMeshStandardMaterial && ud.obsBaseEmissive === undefined) {
      ud.obsBaseEmissive = sm.emissive.getHex();
      ud.obsBaseK = sm.emissiveIntensity;
    }
    let flare = 0;
    if (t >= 0.88 && !f.reducedMotion) {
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

  // Ch VI ∞ Cosmic Starlight Prism Monolith: gently precessing diamond collars!
  if (it.realityMask === 'cosmic' && it.h >= 2.0) {
    for (const child of v.mesh.children) {
      if (child.userData.isCosmicCollar) {
        const idx = (child.userData.collarIdx as number) ?? 0;
        child.rotation.z = time * (idx % 2 === 0 ? 1.15 : -1.05) + idx * 0.8;
      }
    }
  }
}

export const substrate: ItemVisualModule<'substrate'> = { build: buildSubstrate, update: updateSubstrate };
