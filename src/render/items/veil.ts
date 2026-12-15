import * as THREE from 'three';
import { FLOOR_Y, WORLD_TOP_Y } from '../../core/constants';
import type { LevelItem } from '../../core/types';
import {
  clockHandLengths,
  getClockBeamSegment,
  getHorizonRollAngle,
  getOrbitalPos,
  getShutterState,
  type ClockBeamSegment,
  type OrbitalPos,
  type ShutterState
} from '../../core/veil';
import { markShared } from '../dispose';
import { smooth01 } from '../mathUtil';
import { bakeMerged, placed } from '../mergeStatic';
import { VeilSingularity } from '../VeilSingularity';
import { itemLayout } from './common';
import type { BuiltItem, BuiltItemWith, ItemBuildContext, ItemFrameContext, ItemVisual, ItemVisualModule } from './types';

// Scratch results of the core veil helpers for the per-frame updates below (read at once, never kept across calls).
const shutterNow: ShutterState = { centerY: 0, opening: 0, gapBottom: 0, gapTop: 0 };
const clockNow: ClockBeamSegment = { cx: 0, cy: 0, angle: 0, minuteLen: 0, hourLen: 0, x0: 0, y0: 0, x1: 0, y1: 0 };
const orbitNow: OrbitalPos = { x: 0, y: 0, angle: 0 };

function buildVeil(item: LevelItem & { kind: 'veil_beam' | 'veil_pillar' }, ctx: ItemBuildContext): BuiltItem {
  const { cx, cy, zPos } = itemLayout(item, ctx.era);
  const field = new THREE.ShaderMaterial({
    uniforms: { span: { value: new THREE.Vector2(item.w, item.h) }, t: { value: 0 } },
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      uniform vec2 span;
      uniform float t;
      varying vec2 v;
      void main(){
        vec2 p=(v-0.5)*span;
        float x=p.x;
        float y=p.y;
        float seam=abs(y)-0.125*sin(x*2.7-t*2.0)-0.088*cos(x*4.55+t*4.2);
        float spin=atan(y,mod(x,2.4)-1.2+0.001);
        float r=length(vec2(mod(x,2.4)-1.2,y));
        float folds=pow(0.5+0.5*cos(31.0*r+3.0*spin+4.0*t),6.0);
        float thread=exp(-19.0*abs(seam));
        float edge=exp(-42.0*abs(abs(y)-span.y*0.5+0.12));
        vec3 col=vec3(0.55,0.024,0.24)*(0.65+0.62*folds);
        col+=vec3(1.0,0.31,0.55)*(thread+edge);
        col+=vec3(1.0,0.85,0.48)*exp(-10.0*r);
        gl_FragColor=vec4(col,0.96);
      }`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(item.w, item.h), field);
  mesh.position.set(cx, cy, zPos);
  return { mesh, field };
}

export const veil: ItemVisualModule<'veil_beam' | 'veil_pillar'> = {
  build: buildVeil,
  update(v, f) {
    v.field!.uniforms.t.value = f.reducedMotion ? 0 : f.hero.veilTime;
  }
};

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

function buildVeilShutter(item: LevelItem & { kind: 'veil_shutter' }, ctx: ItemBuildContext): BuiltItemWith<ShutterParts> {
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
  return { mesh: grp, parts };
}

function updateVeilShutter(v: ItemVisual<ShutterParts>, f: ItemFrameContext): void {
  const parts = v.parts;
  const s = getShutterState(v.item, f.hero.veilTime, f.bpm, shutterNow);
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

export const veilShutterVisual: ItemVisualModule<'veil_shutter', ShutterParts> = {
  build: buildVeilShutter,
  update: updateVeilShutter
};

// ---- Rotating Dissociative Clock-Hands (clock_beam) ------------------------------------------------
// A pocket watch at "6 o'clock": a faint dial with 12 hour ticks (longer at 12 / 3 / 6 / 9, doubled at 12), crown and
// bow, a long slender minute hand with a lance tip and a short broad leaf-shaped hour hand pointing the other way.
// Only the two hands are lethal, along their whole length (getClockBeamSegment: hour tip -> hub -> minute tip).

const CLOCK_GOLD = 0xffd268;
const CLOCK_ICE = 0x7ef8ff;

interface ClockBeamParts {
  hands: THREE.Group;
  /** Face, ring, ticks, crown and bow: counter-rolled so the watch stays upright on screen through the Horizon Roll. */
  dial: THREE.Group;
  goldMat: THREE.MeshBasicMaterial;
  minuteMat: THREE.MeshBasicMaterial;
  auraMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  tickMat: THREE.MeshBasicMaterial;
  faceMat: THREE.MeshBasicMaterial;
}

/** Size-independent watch parts, shared by every clock (never freed per chapter). */
interface ClockSharedGeoms {
  stem: THREE.BufferGeometry;
  crown: THREE.BufferGeometry;
  bow: THREE.BufferGeometry;
  hubCap: THREE.BufferGeometry;
  pin: THREE.BufferGeometry;
}
let clockShared: ClockSharedGeoms | null = null;
function clockSharedGeoms(): ClockSharedGeoms {
  if (!clockShared) {
    const hubCap = new THREE.CylinderGeometry(0.26, 0.26, 0.3, 20);
    hubCap.rotateX(Math.PI * 0.5);
    clockShared = {
      stem: markShared(new THREE.BoxGeometry(0.16, 0.26, 0.16)),
      crown: markShared(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 12)),
      bow: markShared(new THREE.TorusGeometry(0.3, 0.055, 8, 24)),
      hubCap: markShared(hubCap),
      pin: markShared(new THREE.SphereGeometry(0.09, 8, 6))
    };
  }
  return clockShared;
}

/**
 * Flat hand outline from the hub along `dir` (+1 = +x minute side, -1 = -x hour side): `stations` are
 * [distance from hub, half-width] pairs, the last one being the tip.
 */
function clockHandShape(stations: readonly (readonly [number, number])[], dir: 1 | -1): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.12 * dir, stations[0][1]);
  for (const [x, hw] of stations) shape.lineTo(x * dir, hw);
  for (let i = stations.length - 2; i >= 0; i--) shape.lineTo(stations[i][0] * dir, -stations[i][1]);
  shape.lineTo(-0.12 * dir, -stations[0][1]);
  return shape;
}

/** Minute hand: slender shaft and a lance tip reaching exactly `len` (pad > 0 inflates it for the glow). */
function minuteHandStations(len: number, pad: number): [number, number][] {
  return [
    [0, 0.075 + pad],
    [len - 0.62, 0.05 + pad],
    [len - 0.4, 0.16 + pad],
    [len - 0.3, 0.13 + pad],
    [len + pad * 1.2, 0]
  ];
}

/** Hour hand: broad shaft swelling into a leaf that tapers to a point at `len`. */
function hourHandStations(len: number, pad: number): [number, number][] {
  return [
    [0, 0.12 + pad],
    [len * 0.38, 0.12 + pad],
    [len * 0.6, 0.2 + pad],
    [len * 0.78, 0.19 + pad],
    [len * 0.92, 0.1 + pad],
    [len + pad * 1.2, 0]
  ];
}

/** One flat mesh of `n` radial dial ticks, each [angle from 12 o'clock, inner radius, outer radius, half-width]. */
function clockTicksGeometry(ticks: readonly (readonly [number, number, number, number])[]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [a, r0, r1, hw] of ticks) {
    const ux = Math.sin(a);
    const uy = Math.cos(a);
    const tx = uy * hw;
    const ty = -ux * hw;
    const p = [
      [ux * r0 - tx, uy * r0 - ty],
      [ux * r1 - tx, uy * r1 - ty],
      [ux * r1 + tx, uy * r1 + ty],
      [ux * r0 + tx, uy * r0 + ty]
    ];
    for (const i of [0, 2, 1, 0, 3, 2]) pos.push(p[i][0], p[i][1], 0); // counter-clockwise seen from +z
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function buildClockBeam(item: LevelItem & { kind: 'clock_beam' }, ctx: ItemBuildContext): BuiltItemWith<ClockBeamParts> {
  const { cx, zPos } = itemLayout(item, ctx.era);
  const grp = new THREE.Group();
  grp.position.set(cx, item.y, zPos);
  const { minuteLen, hourLen } = clockHandLengths(item);
  const shared = clockSharedGeoms();
  const goldMat = new THREE.MeshBasicMaterial({ color: CLOCK_GOLD });

  // Watch face behind the hands: dial ring at the minute hand's reach, faint face, 12 hour ticks, crown + bow on top.
  const dial = new THREE.Group();
  dial.position.z = -0.32;
  const faceMat = new THREE.MeshBasicMaterial({ color: 0x2a1240, transparent: true, opacity: 0.2, depthWrite: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff5ca8, transparent: true, opacity: 0.3, depthWrite: false });
  const tickMat = new THREE.MeshBasicMaterial({
    color: CLOCK_GOLD,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(minuteLen, 48), faceMat);
  const ring = new THREE.Mesh(new THREE.RingGeometry(minuteLen - 0.05, minuteLen + 0.05, 72), ringMat);
  const tickOut = minuteLen - 0.16;
  const ticks: [number, number, number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    if (i === 0) {
      // Doubled 12 o'clock marker: the watch's "up".
      ticks.push([a - 0.045, tickOut - 0.5, tickOut, 0.05], [a + 0.045, tickOut - 0.5, tickOut, 0.05]);
    } else if (i % 3 === 0) {
      ticks.push([a, tickOut - 0.44, tickOut, 0.065]);
    } else {
      ticks.push([a, tickOut - 0.22, tickOut, 0.035]);
    }
  }
  const tickMesh = new THREE.Mesh(clockTicksGeometry(ticks), tickMat);
  // Stem + crown + bow: opaque, one material, static on the dial -> one baked mesh.
  const winder = new THREE.Mesh(
    bakeMerged([
      placed(shared.stem, 0, minuteLen + 0.13, 0),
      placed(shared.crown, 0, minuteLen + 0.36, 0),
      placed(shared.bow, 0, minuteLen + 0.73, 0)
    ]),
    goldMat
  );
  dial.add(face, ring, tickMesh, winder);
  grp.add(dial);

  // The two lethal hands (minute along +x, hour along -x at angle = 0) with one shared glow.
  const hands = new THREE.Group();
  const minuteMat = new THREE.MeshBasicMaterial({ color: 0xffe4f4 });
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xff3b8d, transparent: true, opacity: 0.48, depthWrite: false });
  const coreOpts = { depth: 0.2, bevelEnabled: false };
  const minuteGeom = new THREE.ExtrudeGeometry(clockHandShape(minuteHandStations(minuteLen, 0), 1), coreOpts);
  minuteGeom.translate(0, 0, -0.1);
  const hourGeom = new THREE.ExtrudeGeometry(clockHandShape(hourHandStations(hourLen, 0), -1), coreOpts);
  hourGeom.translate(0, 0, -0.1);
  const auraGeom = new THREE.ExtrudeGeometry(
    [clockHandShape(minuteHandStations(minuteLen, 0.11), 1), clockHandShape(hourHandStations(hourLen, 0.09), -1)],
    { depth: 0.46, bevelEnabled: false }
  );
  auraGeom.translate(0, 0, -0.23);
  hands.add(
    new THREE.Mesh(minuteGeom, minuteMat),
    new THREE.Mesh(hourGeom, goldMat),
    new THREE.Mesh(auraGeom, auraMat)
  );
  grp.add(hands);

  // Small hub cap (no counterweight tail) with a white pin.
  const hubCap = new THREE.Mesh(shared.hubCap, goldMat);
  hubCap.position.z = 0.12;
  const pin = new THREE.Mesh(shared.pin, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  pin.position.z = 0.3;
  grp.add(hubCap, pin);

  const parts: ClockBeamParts = { hands, dial, goldMat, minuteMat, auraMat, ringMat, tickMat, faceMat };
  return { mesh: grp, parts };
}

function updateClockBeam(v: ItemVisual<ClockBeamParts>, f: ItemFrameContext): void {
  const parts = v.parts;
  const seg = getClockBeamSegment(v.item, f.hero.veilTime, f.bpm, clockNow);
  parts.hands.rotation.z = seg.angle;
  // The camera's up vector rolls by the Horizon Roll angle (CameraRig): roll the dial with it so 12 o'clock and the
  // crown stay at the top of the screen in the inverted frame too. The hands stay in world space (they are physics).
  parts.dial.rotation.z = f.features.chrono
    ? getHorizonRollAngle(f.hero.veilTime, f.musicTime / f.secPerBeat, f.bpm)
    : 0;

  const mask = v.item.realityMask;
  if (mask === 'retro' || mask === 'cosmic') {
    const isRetro = mask === 'retro';
    const solid = mask === f.hero.quantumPhase;
    const baseCol = isRetro ? 0x44ff77 : 0x5ef2ff;
    const hiCol = isRetro ? 0xd0ffde : 0xe0ffff;
    parts.goldMat.color.setHex(baseCol);
    parts.minuteMat.color.setHex(hiCol);
    parts.auraMat.color.setHex(baseCol);
    parts.auraMat.opacity = solid ? 0.56 + f.bass * 0.2 : 0.08;
    parts.ringMat.color.setHex(baseCol);
    parts.ringMat.opacity = solid ? 0.42 : 0.09;
    parts.tickMat.color.setHex(hiCol);
    parts.faceMat.color.setHex(isRetro ? 0x062210 : 0x092438);
    return;
  }

  const frozen = f.hero.chronoActive;
  parts.goldMat.color.setHex(frozen ? CLOCK_ICE : CLOCK_GOLD);
  parts.minuteMat.color.setHex(frozen ? 0xd8ffff : 0xffe4f4);
  parts.auraMat.color.setHex(frozen ? 0x38d8ff : 0xff3b8d);
  parts.auraMat.opacity = frozen ? 0.58 : 0.44 + f.bass * 0.2;
  parts.ringMat.color.setHex(frozen ? CLOCK_ICE : 0xff5ca8);
  parts.ringMat.opacity = frozen ? 0.45 : 0.3;
  parts.tickMat.color.setHex(frozen ? 0xbff8ff : CLOCK_GOLD);
  parts.faceMat.color.setHex(frozen ? 0x0b3346 : 0x2a1240);
}

export const clockBeamVisual: ItemVisualModule<'clock_beam', ClockBeamParts> = {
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
  haloMat: THREE.MeshBasicMaterial;
  latticeMat: THREE.LineBasicMaterial;
  underMat: THREE.MeshBasicMaterial;
  glint: THREE.Mesh;
  glintMat: THREE.MeshBasicMaterial;
  /** 0 = orbiting (cyan), 1 = frozen (sapphire crystal); eased so the switch never snaps. */
  freeze: number;
}

// Orbiting (live) vs frozen (crystallised sapphire) palette for the starlight bridges.
const ORB_TOP_LIVE = new THREE.Color(0x7ef8ff);
const ORB_TOP_FROZEN = new THREE.Color(0x9fcbff);
const ORB_BODY_LIVE = new THREE.Color(0x1a284e);
const ORB_BODY_FROZEN = new THREE.Color(0x0a1440);
const ORB_EMISSIVE_LIVE = new THREE.Color(0x2a6696);
const ORB_EMISSIVE_FROZEN = new THREE.Color(0x2252e6);
const ORB_WIRE_LIVE = new THREE.Color(0xb8f8ff);
const ORB_WIRE_FROZEN = new THREE.Color(0xc4e0ff);
const ORB_FREEZE_FADE_SEC = 0.15;

function buildOrbitalBridge(item: LevelItem & { kind: 'orbital_bridge' }, ctx: ItemBuildContext): BuiltItemWith<OrbitalParts> {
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
  // Frozen-only layers: a soft additive sapphire halo around the body and an ice glint that slides along the top.
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x3d7dff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const halo = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.5, item.h + 0.5, 1.8), haloMat);
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xf2f8ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const glint = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 1.42), glintMat);
  glint.position.y = item.h * 0.5;
  // Crystal lattice: a zigzag of facet lines across the front face (only visible once frozen).
  const latticePts: number[] = [];
  const hw = item.w * 0.5;
  const hh = item.h * 0.5 - 0.04;
  const zf = 0.66;
  const steps = Math.max(4, Math.round(item.w / 0.55));
  for (let i = 0; i < steps; i++) {
    const xa = -hw + (item.w * i) / steps;
    const xb = -hw + (item.w * (i + 1)) / steps;
    const ya = i % 2 === 0 ? -hh : hh;
    latticePts.push(xa, ya, zf, xb, -ya, zf);
  }
  const latticeGeom = new THREE.BufferGeometry();
  latticeGeom.setAttribute('position', new THREE.Float32BufferAttribute(latticePts, 3));
  const latticeMat = new THREE.LineBasicMaterial({
    color: 0x9cc6ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const lattice = new THREE.LineSegments(latticeGeom, latticeMat);
  // Underglow: a bright sapphire strip along the bottom edge, like light pooling under suspended glass.
  const underMat = new THREE.MeshBasicMaterial({
    color: 0x4a86ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const under = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.06, 0.09, 1.36), underMat);
  under.position.y = -item.h * 0.5;
  platform.add(halo, body, topCap, wire, lattice, under, glint);
  grp.add(platform);

  const parts: OrbitalParts = {
    platform,
    bodyMat,
    topMat,
    wireMat,
    haloMat,
    latticeMat,
    underMat,
    glint,
    glintMat,
    freeze: 0
  };
  return { mesh: grp, parts };
}

function updateOrbitalBridge(v: ItemVisual<OrbitalParts>, f: ItemFrameContext): void {
  const parts = v.parts;
  const p = getOrbitalPos(v.item, f.hero.veilTime, f.bpm, orbitNow);
  parts.platform.position.set(p.x - v.item.x + v.item.w * 0.5, p.y - v.item.y + v.item.h * 0.5, 0);

  // Frozen orbiting stars crystallise into glowing sapphire: ice-white standing edge, deep blue core with a slow
  // shimmer, additive halo and a glint sliding along the top — reads "solid, safe to stand on" at a glance.
  const step = f.dt / ORB_FREEZE_FADE_SEC;
  parts.freeze = f.hero.chronoActive ? Math.min(1, parts.freeze + step) : Math.max(0, parts.freeze - step);
  const k = smooth01(parts.freeze);
  const shimmer = 0.5 + 0.5 * Math.sin(f.time * 5.2 + v.item.x * 0.7);

  parts.topMat.color.lerpColors(ORB_TOP_LIVE, ORB_TOP_FROZEN, k);
  parts.bodyMat.color.lerpColors(ORB_BODY_LIVE, ORB_BODY_FROZEN, k);
  parts.bodyMat.emissive.lerpColors(ORB_EMISSIVE_LIVE, ORB_EMISSIVE_FROZEN, k);
  parts.bodyMat.emissiveIntensity = (0.5 + f.bass * 0.2) * (1 - k) + (0.7 + 0.25 * shimmer) * k;
  parts.wireMat.color.lerpColors(ORB_WIRE_LIVE, ORB_WIRE_FROZEN, k);
  parts.wireMat.opacity = 0.65 + 0.35 * k;
  parts.haloMat.opacity = k * (0.12 + 0.08 * shimmer);
  parts.latticeMat.opacity = k * (0.55 + 0.3 * shimmer);
  parts.underMat.opacity = k * (0.65 + 0.25 * shimmer);

  const w = v.item.w;
  const sweep = (f.time * 0.55 + v.item.x * 0.13) % 1;
  parts.glint.position.x = -w * 0.5 + sweep * w;
  parts.glintMat.opacity = k * 0.85 * Math.sin(Math.PI * sweep);
}

export const orbitalBridgeVisual: ItemVisualModule<'orbital_bridge', OrbitalParts> = {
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

function buildSurrenderWall(item: LevelItem & { kind: 'surrender_wall' }, ctx: ItemBuildContext): BuiltItemWith<SurrenderParts> {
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
  return { mesh: grp, parts };
}

function updateSurrenderWall(v: ItemVisual<SurrenderParts>, f: ItemFrameContext): void {
  const parts = v.parts;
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

export const surrenderWallVisual: ItemVisualModule<'surrender_wall', SurrenderParts> = {
  build: buildSurrenderWall,
  update: updateSurrenderWall
};
