import * as THREE from 'three';
import { BRIDGE_COLORS } from '../../ObserverBridges';
import { GOLD } from '../../theme';
import { quantumPanel } from '../quantumPanel';
import { FRINGE_WIRE, interferenceFringe } from './chip';
import type { SubstrateBuild, SubstrateMat, SubstrateSkin, SubstrateTrim } from './types';

/**
 * Ch VI (∞ Mind at Large): fixed quantum panels for walls, sculpted obsidian-glass decks with starlight rails for the
 * observer bridges and the cathedral runway, and the 1987 wave-channel baffles.
 */

function mindBody({ item, ctx, isRetro, isCosmic }: SubstrateBuild): SubstrateMat | null {
  if (isRetro || isCosmic) return null;
  if (item.visualStyle === 'interference_fringe') {
    // Ch VI 1987 Wave Channel Baffle: deep starlit silicon housing (luminous lips & constructive wash added below!)
    return new THREE.MeshStandardMaterial({
      color: 0x0a1628,
      emissive: 0x102c48,
      emissiveIntensity: 0.52,
      roughness: 0.38,
      metalness: 0.55,
      transparent: true,
      opacity: 1
    });
  }
  if (item.h > 1) return quantumPanel(item.w, item.h, GOLD);
  // Ch VI Non-Masked Deck (6.2c Observer Bridges & 6.4 Cathedral Starlight Runway): sculpted obsidian-glass deck!
  return new THREE.MeshStandardMaterial({
    map: item.observerMaterialize ? ctx.tex.polyPanel : null,
    color: item.observerMaterialize ? 0x101c3a : 0x10132a,
    emissive: item.observerMaterialize ? 0x183c6e : 0x261a4e,
    emissiveIntensity: 0.52,
    roughness: 0.22,
    metalness: 0.78,
    flatShading: Boolean(item.observerMaterialize),
    transparent: Boolean(item.observerMaterialize),
    opacity: item.observerMaterialize ? 0.08 : 1.0
  });
}

/** Quantum-panel walls: a pale gold lip on the face toward the playfield. */
function wallLip({ item, grp, depth }: SubstrateBuild): void {
  const lip = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.08, 0.12, depth + 0.1),
    new THREE.MeshBasicMaterial({ color: 0xffe6a1 })
  );
  lip.position.y = (item.h * 0.5 - 0.06) * (item.y > 0 ? -1 : 1);
  grp.add(lip);
}

/** Sculpted Observer Bridges (6.2c) & Cathedral Starlight Runway (6.4): rail, keel, ribs, end caps, bridge badge. */
function deckRails({ item, grp, depth }: SubstrateBuild, out: SubstrateTrim): void {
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
  if (isObs) out.obsTrim = [railMat, keelMat, ribMat];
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

export const MIND_SUBSTRATE: SubstrateSkin = {
  body: mindBody,
  trim(b, out) {
    if (b.item.visualStyle === 'interference_fringe') return;
    if (b.item.h > 1) wallLip(b);
    else deckRails(b, out);
  },
  details(b) {
    if (b.item.visualStyle === 'interference_fringe') interferenceFringe(b);
  },
  wireColor: ({ item }) => (item.visualStyle === 'interference_fringe' ? FRINGE_WIRE : undefined)
};
