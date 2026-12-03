import * as THREE from 'three';
import { FLOOR_Y, WORLD_TOP_Y } from '../../core/constants';
import type { LevelItem } from '../../core/types';
import { getClockBeamSegment, getOrbitalPos, getShutterState } from '../../core/veil';
import { VeilSingularity } from '../VeilSingularity';
import { itemLayout } from './common';
import type { BuiltItem, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

function buildVeil(item: LevelItem & { kind: 'veil_beam' | 'veil_pillar' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const col = item.kind === 'veil_beam' ? 0xff4488 : 0xffaa44;
  const grp = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(item.w, item.h, 0.95),
    new THREE.MeshBasicMaterial({ color: col })
  );
  const inner = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.15, item.w - 0.18), Math.max(0.15, item.h - 0.18), 1.05),
    new THREE.MeshBasicMaterial({ color: 0xffd0e6, transparent: true, opacity: 0.45 })
  );
  const aura = new THREE.Mesh(
    new THREE.BoxGeometry(item.w + 0.28, item.h + 0.28, 1.28),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, depthWrite: false })
  );
  grp.add(core, inner, aura);
  grp.position.set(cx, cy, zPos);
  return { mesh: grp };
}

export const veil: ItemVisualModule<'veil_beam' | 'veil_pillar'> = { build: buildVeil };

// ---- Clock-Aperture Shutter (veil_shutter) ---------------------------------------------------------

interface ShutterParts {
  botBlade: THREE.Mesh;
  topBlade: THREE.Mesh;
  botLip: THREE.Mesh;
  topLip: THREE.Mesh;
  lipMat: THREE.MeshBasicMaterial;
  bladeMat: THREE.MeshStandardMaterial;
  stargateRing?: THREE.Mesh;
  stargateMat?: THREE.MeshBasicMaterial;
}

function buildVeilShutter(item: LevelItem & { kind: 'veil_shutter' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  grp.position.set(cx, 0, zPos);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x161232,
    emissive: 0x3b2268,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.65
  });
  const lipMat = new THREE.MeshBasicMaterial({ color: 0xffc864 });

  const botBlade = new THREE.Mesh(new THREE.BoxGeometry(item.w, 1, 1.25), bladeMat);
  const topBlade = new THREE.Mesh(new THREE.BoxGeometry(item.w, 1, 1.25), bladeMat);
  const botLip = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.18, 0.16, 1.38), lipMat);
  const topLip = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.18, 0.16, 1.38), lipMat);
  grp.add(botBlade, topBlade, botLip, topLip);

  // Subtle vertical clock-track rails showing the full vertical span
  const railMat = new THREE.MeshBasicMaterial({
    color: 0x5ef2ff,
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });
  for (const sx of [-item.w * 0.52, item.w * 0.52]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, WORLD_TOP_Y, 0.08), railMat);
    rail.position.set(sx, WORLD_TOP_Y * 0.5, 0.65);
    grp.add(rail);
  }

  let stargateRing: THREE.Mesh | undefined;
  let stargateMat: THREE.MeshBasicMaterial | undefined;
  if (item.phaseId === '5.4') {
    stargateMat = new THREE.MeshBasicMaterial({
      color: 0x7ef8ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    stargateRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.065, 10, 32), stargateMat);
    stargateRing.rotation.y = Math.PI * 0.5;
    grp.add(stargateRing);
  }

  const parts: ShutterParts = { botBlade, topBlade, botLip, topLip, lipMat, bladeMat, stargateRing, stargateMat };
  grp.userData.shutter = parts;
  return { mesh: grp };
}

function updateVeilShutter(v: ItemVisual, f: ItemFrameContext): void {
  const parts = v.mesh.userData.shutter as ShutterParts | undefined;
  if (!parts) return;
  const s = getShutterState(v.item, f.hero.veilTime, f.bpm);
  const botH = Math.max(0.02, Math.min(WORLD_TOP_Y, s.gapBottom - FLOOR_Y));
  const topH = Math.max(0.02, Math.min(WORLD_TOP_Y, WORLD_TOP_Y - s.gapTop));

  parts.botBlade.visible = botH > 0.05;
  parts.botBlade.scale.y = botH;
  parts.botBlade.position.y = FLOOR_Y + botH * 0.5;
  parts.botLip.visible = parts.botBlade.visible;
  parts.botLip.position.y = FLOOR_Y + botH;

  parts.topBlade.visible = topH > 0.05;
  parts.topBlade.scale.y = topH;
  parts.topBlade.position.y = WORLD_TOP_Y - topH * 0.5;
  parts.topLip.visible = parts.topBlade.visible;
  parts.topLip.position.y = WORLD_TOP_Y - topH;

  const frozen = f.hero.chronoActive;
  parts.lipMat.color.setHex(frozen ? 0x88ffff : v.item.shutterMode === 'gliding' ? 0x62f4ff : 0xffc864);
  parts.bladeMat.emissive.setHex(frozen ? 0x1e6c88 : 0x3b2268);
  parts.bladeMat.emissiveIntensity = frozen ? 0.82 : 0.45 + f.bass * 0.25;

  if (parts.stargateRing && parts.stargateMat) {
    const r = Math.max(0.35, s.opening * 0.5);
    parts.stargateRing.position.y = s.centerY;
    parts.stargateRing.scale.set(r * 0.85, r, r);
    parts.stargateRing.rotation.x = f.hero.veilTime * 1.1;
    parts.stargateMat.color.setHex(frozen ? 0xffffff : 0x7ef8ff);
  }
}

export const veilShutterVisual: ItemVisualModule<'veil_shutter'> = {
  build: buildVeilShutter,
  update: updateVeilShutter
};

// ---- Rotating Dissociative Clock-Hand (clock_beam) -------------------------------------------------

interface ClockBeamParts {
  arm: THREE.Group;
  hubRingMat: THREE.MeshBasicMaterial;
  beamCoreMat: THREE.MeshBasicMaterial;
  beamAuraMat: THREE.MeshBasicMaterial;
}

function buildClockBeam(item: LevelItem & { kind: 'clock_beam' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  grp.position.set(cx, item.y, zPos);

  const halfLen = item.h * 0.5;

  // Faint dotted sweep circle so the player immediately reads the clock-hand's reach
  const sweepMat = new THREE.MeshBasicMaterial({
    color: 0xff5ca8,
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });
  const sweepCircle = new THREE.Mesh(new THREE.RingGeometry(halfLen - 0.04, halfLen + 0.04, 40), sweepMat);
  grp.add(sweepCircle);

  // Central astrolabe hub
  const hubRingMat = new THREE.MeshBasicMaterial({ color: 0xffd268 });
  const hub = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 8, 20), hubRingMat);
  const hubCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  grp.add(hub, hubCore);

  // Rotating laser arm (horizontal along X at angle = 0)
  const arm = new THREE.Group();
  const beamCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe4f4 });
  const beamAuraMat = new THREE.MeshBasicMaterial({
    color: 0xff3b8d,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  });
  const core = new THREE.Mesh(new THREE.BoxGeometry(item.h, 0.16, 0.24), beamCoreMat);
  const aura = new THREE.Mesh(new THREE.BoxGeometry(item.h + 0.18, 0.48, 0.52), beamAuraMat);
  arm.add(core, aura);
  for (const sx of [-halfLen, halfLen]) {
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), hubRingMat);
    tip.position.x = sx;
    arm.add(tip);
  }
  grp.add(arm);

  const parts: ClockBeamParts = { arm, hubRingMat, beamCoreMat, beamAuraMat };
  grp.userData.clockBeam = parts;
  return { mesh: grp };
}

function updateClockBeam(v: ItemVisual, f: ItemFrameContext): void {
  const parts = v.mesh.userData.clockBeam as ClockBeamParts | undefined;
  if (!parts) return;
  const seg = getClockBeamSegment(v.item, f.hero.veilTime, f.bpm);
  parts.arm.rotation.z = seg.angle;

  const frozen = f.hero.chronoActive;
  parts.hubRingMat.color.setHex(frozen ? 0x7ef8ff : 0xffd268);
  parts.beamCoreMat.color.setHex(frozen ? 0xd8ffff : 0xffe4f4);
  parts.beamAuraMat.color.setHex(frozen ? 0x38d8ff : 0xff3b8d);
  parts.beamAuraMat.opacity = frozen ? 0.62 : 0.48 + f.bass * 0.2;
}

export const clockBeamVisual: ItemVisualModule<'clock_beam'> = {
  build: buildClockBeam,
  update: updateClockBeam
};

// ---- Gargantua Event Horizon Singularity (event_horizon) -------------------------------------------

function buildEventHorizon(item: LevelItem & { kind: 'event_horizon' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const sing = new VeilSingularity(item, cx, zPos);
  return { mesh: sing.root, singularity: sing };
}

function updateEventHorizon(v: ItemVisual, f: ItemFrameContext): void {
  const s = v.singularity;
  if (!s) return;
  s.update(f.dt, f.time, f.hero.veilTime, f.baseSpeed * f.secPerBeat, f.hero.x, f.fade, f.hero.chronoActive, f.hero.alive);
  const out = f.out;
  out.hasSingularity = true;
  out.singularityReveal = s.veilReveal;
  out.singularityAstrolabe = s.astrolabeReveal;
  out.singularityPos.copy(s.centre);
  if (s.focus > out.singularityFocus) out.singularityFocus = s.focus;
  if (s.lens > out.singularityLens) out.singularityLens = s.lens;
  if (s.pull > out.singularityPull) out.singularityPull = s.pull;
  if (s.escape > out.singularityEscape) out.singularityEscape = s.escape;
  if (s.dive > out.singularityDive) {
    out.singularityDive = s.dive;
    out.singularityDivePhase = s.divePhase;
  }
  if (s.flare > out.irisFlare) {
    out.irisFlare = s.flare;
    out.irisFlarePos.copy(s.centre);
    out.irisFlareTint = s.flareTint;
  }
}

export const eventHorizonVisual: ItemVisualModule<'event_horizon'> = {
  build: buildEventHorizon,
  update: updateEventHorizon
};

// ---- Orbiting Starlight Bridge (orbital_bridge) ----------------------------------------------------

interface OrbitalParts {
  platform: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  topMat: THREE.MeshBasicMaterial;
  wireMat: THREE.LineBasicMaterial;
}

function buildOrbitalBridge(item: LevelItem & { kind: 'orbital_bridge' }, ctx: ItemBuildContext): BuiltItem {
  const { zPos } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  grp.position.set(item.x, item.y, zPos);

  const ampY = Math.abs(item.veilAmpY ?? 1.7);
  // Faint vertical celestial track guide anchored at the orbit center
  const trackMat = new THREE.MeshBasicMaterial({
    color: 0x7ef8ff,
    transparent: true,
    opacity: 0.18,
    depthWrite: false
  });
  const track = new THREE.Mesh(new THREE.BoxGeometry(0.06, ampY * 2 + item.h, 0.06), trackMat);
  track.position.set(item.w * 0.5, item.h * 0.5, -0.45);
  grp.add(track);
  for (const dy of [-ampY, ampY]) {
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), trackMat);
    node.position.set(item.w * 0.5, dy + item.h * 0.5, -0.45);
    grp.add(node);
  }

  // Moving platform sub-group
  const platform = new THREE.Group();
  const bodyGeom = new THREE.BoxGeometry(item.w, item.h, 1.3);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1a284e,
    emissive: 0x2a6696,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.6
  });
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  const topMat = new THREE.MeshBasicMaterial({ color: 0x7ef8ff });
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.08, 0.14, 1.38), topMat);
  topCap.position.y = item.h * 0.5;
  const wireMat = new THREE.LineBasicMaterial({ color: 0xb8f8ff, transparent: true, opacity: 0.65 });
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeom), wireMat);
  platform.add(body, topCap, wire);
  grp.add(platform);

  const parts: OrbitalParts = { platform, bodyMat, topMat, wireMat };
  grp.userData.orbital = parts;
  return { mesh: grp };
}

function updateOrbitalBridge(v: ItemVisual, f: ItemFrameContext): void {
  const parts = v.mesh.userData.orbital as OrbitalParts | undefined;
  if (!parts) return;
  const p = getOrbitalPos(v.item, f.hero.veilTime, f.bpm);
  parts.platform.position.set(p.x - v.item.x + v.item.w * 0.5, p.y - v.item.y + v.item.h * 0.5, 0);

  const frozen = f.hero.chronoActive;
  // In Phase 5.3+ X-Ray Reality, freezing an orbiting star briefly shimmers into 1974 green phosphor wireframe!
  const xrayGreen = frozen && v.item.phaseId === '5.3';
  parts.topMat.color.setHex(xrayGreen ? 0x66ff99 : frozen ? 0xffffff : 0x7ef8ff);
  parts.bodyMat.emissive.setHex(xrayGreen ? 0x186636 : frozen ? 0x38b6d8 : 0x2a6696);
  parts.bodyMat.emissiveIntensity = frozen ? 0.95 : 0.5 + f.bass * 0.2;
  parts.wireMat.color.setHex(xrayGreen ? 0x44ff77 : 0xb8f8ff);
}

export const orbitalBridgeVisual: ItemVisualModule<'orbital_bridge'> = {
  build: buildOrbitalBridge,
  update: updateOrbitalBridge
};

// ---- The Unbroken Surrender Wall (surrender_wall) --------------------------------------------------

interface SurrenderParts {
  curtainMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
  seamMat: THREE.MeshBasicMaterial;
  seamMesh: THREE.Mesh;
  melt: number;
}

function buildSurrenderWall(item: LevelItem & { kind: 'surrender_wall' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  grp.position.set(cx, cy, zPos);

  const curtainMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0.88,
    depthWrite: false
  });
  const curtain = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h + 2.0, 2.2), curtainMat);

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    depthWrite: false
  });
  const core = new THREE.Mesh(new THREE.BoxGeometry(item.w * 0.35, item.h + 2.0, 2.4), coreMat);

  // Subtle 1974 phosphor green vertical seam waiting inside the wall when you surrender!
  const seamMat = new THREE.MeshBasicMaterial({
    color: 0x44ff77,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const seamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, item.h + 2.0, 2.6), seamMat);

  grp.add(curtain, core, seamMesh);
  const parts: SurrenderParts = { curtainMat, coreMat, seamMat, seamMesh, melt: 0 };
  grp.userData.surrender = parts;
  return { mesh: grp };
}

function updateSurrenderWall(v: ItemVisual, f: ItemFrameContext): void {
  const parts = v.mesh.userData.surrender as SurrenderParts | undefined;
  if (!parts) return;
  const target = f.hero.chronoActive || f.hero.surrenderPassed ? 1 : 0;
  parts.melt += (target - parts.melt) * Math.min(1, f.dt * 9.0);
  const m = parts.melt;

  // Solid blinding white-gold curtain -> melts into a serene translucent stardust doorway on SHIFT!
  parts.curtainMat.opacity = 0.88 * (1 - m) + 0.14 * m;
  parts.curtainMat.color.setHex(m > 0.4 ? 0x9ef8ff : 0xfff0c8);
  parts.coreMat.opacity = 0.95 * (1 - m) + 0.08 * m;
  parts.seamMat.opacity = m * (0.55 + 0.35 * Math.sin(f.time * 8.0));
  parts.seamMesh.scale.x = 1.0 + m * (f.hero.surrenderPassed ? 2.4 : 0.6);
}

export const surrenderWallVisual: ItemVisualModule<'surrender_wall'> = {
  build: buildSurrenderWall,
  update: updateSurrenderWall
};
