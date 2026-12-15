import { CAMPAIGN } from '../chapters';
import { Photon } from './Photon';
import { ERA_RENDER } from './eraRender';
import * as THREE from 'three';
import { smooth01 } from './mathUtil';
import { CathedralBloom } from './CathedralBloom';
import type { FrameContext } from './types';
import { bakeMerged, placed, type GeomPiece } from './mergeStatic';

const CORE_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const CORE_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform float uBass;
uniform float uReveal;
uniform float uAlign;
uniform float uImplode;

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  // Shrink the entire mandala into a blazing razor-sharp pinpoint during Stage 2 implosion!
  float shrink = mix(1.0, 0.04, uImplode * uImplode);
  p /= max(0.035, shrink);

  float r = length(p);
  float ang = atan(p.y, p.x);

  // Swirling photonic rays converging on the Origin Pinhole
  float rays1 = pow(0.5 + 0.5 * sin(ang * 12.0 - uTime * 1.8 - uAlign * 4.5 + r * 5.0), 4.0);
  float rays2 = pow(0.5 + 0.5 * sin(ang * 24.0 + uTime * 1.2 + uAlign * 3.0 - r * 8.0), 6.0);
  float radialFade = exp(-r * 2.4) * (1.0 - smoothstep(0.12, 1.0, r));

  // Prismatic 5-era harmonic corona (1974 green -> 1987 gold -> 1998 cyan -> 2024 rose -> 2038 white)
  vec3 c1974 = vec3(0.24, 1.0, 0.48);
  vec3 c1987 = vec3(1.0, 0.80, 0.30);
  vec3 c1998 = vec3(0.18, 0.90, 1.0);
  vec3 c2024 = vec3(1.0, 0.42, 0.68);

  float hueBand = fract(ang / 6.28318 + uTime * 0.08 - r * 0.35);
  vec3 prism = mix(c1974, c1987, smoothstep(0.0, 0.25, hueBand));
  prism = mix(prism, c1998, smoothstep(0.25, 0.55, hueBand));
  prism = mix(prism, c2024, smoothstep(0.55, 0.82, hueBand));
  prism = mix(prism, c1974, smoothstep(0.82, 1.0, hueBand));
  prism = mix(prism, vec3(0.95, 0.98, 1.0), uAlign * 0.65);

  // Concentric diffraction halos
  float dA = (r - (0.28 + 0.03 * sin(uTime * 2.4))) / 0.045;
  float dB = (r - 0.54) / 0.035;
  float ringA = exp(-dA * dA);
  float ringB = exp(-dB * dB);
  float pinholeGlow = exp(-r * (6.2 - uAlign * 2.4));
  float pinpoint = exp(-r * 22.0) * (1.3 + uAlign * 1.4 + uImplode * 2.5);

  vec3 col = vec3(0.0);
  col += prism * (rays1 * 0.55 + rays2 * 0.35) * radialFade * (0.9 + uBass * 0.45 + uAlign * 0.9);
  col += mix(c1998, c1987, 0.45) * ringA * (0.65 + uAlign * 0.8);
  col += mix(c2024, c1974, 0.5) * ringB * (0.38 + uAlign * 0.5);
  col += mix(vec3(0.55, 0.98, 1.0), vec3(1.0, 0.96, 0.85), uAlign) * pinholeGlow * (0.95 + uAlign * 0.8);
  col += vec3(1.0) * pinpoint;

  // Crisp square 1974 pinhole silhouette pulsing at the heart before alignment
  float sqDist = max(abs(p.x), abs(p.y));
  float sqRim = exp(-abs(sqDist - 0.095) * 48.0) * (1.0 - uImplode * 0.85);
  col += c1974 * sqRim * (0.85 + uAlign * 0.6);
  // Keep the aperture legible until the supernova.
  vec3 exposed = col / (1.0 + 1.15 * max(col.r, max(col.g, col.b)));
  col = mix(exposed, col, smoothstep(0.94, 1.0, uAlign));

  float alpha = clamp((radialFade * 1.2 + ringA * 0.7 + ringB * 0.45 + pinholeGlow + pinpoint) * uReveal, 0.0, 1.0);
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(col * uReveal, alpha);
}
`;

interface StreakSpec {
  /** Instanced band holding this streak, and its slot there. */
  band: StreakBand;
  slot: number;
  baseAngle: number;
  baseRadius: number;
  baseZ: number;
  speed: number;
  length: number;
}

/**
 * Streaks are additive with no depth write, so their order among themselves never matters; they are drawn as
 * instances. They are split at the photon forms' plane (z = 1.65) into a back and a front band whose sort centre
 * follows the band's mean z, so they still draw before / after the forms' translucent prisms as the individual
 * streaks did.
 */
interface StreakBand {
  mesh: THREE.InstancedMesh;
  meanZ: number;
}

/** Per-ring spin / tilt parameters (static: no per-frame allocation). */
const RING_SPECS = [
  { dir: 1, spd: 0.34, tx: 0.14, ty: -0.22 },
  { dir: -1, spd: 0.25, tx: -0.24, ty: 0.32 },
  { dir: 1, spd: 0.19, tx: 0.30, ty: -0.28 },
  { dir: -1, spd: 0.14, tx: -0.20, ty: 0.24 },
  { dir: 1, spd: 0.10, tx: 0.16, ty: -0.18 }
] as const;

/** Bound of every streak around the cathedral centre (radius 23.7 * 1.65 blast + half a 5.6x-stretched streak + z). */
const STREAK_BOUND_RADIUS = 60;

const ERA_STREAK_COLORS = [0x44ff77, 0xffd24c, 0x38f2ff, 0xff6ea8, 0xc8a4ff];

/**
 * Chapter VI Grand Finale Monument: a colossal 42-unit Nested-Era Cathedral looming at the Origin Aperture.
 * Five concentric 3D rings (1974 Phosphor Square, 1987 Gold PCB, 1998 Wireframe Octagon/Tesseract,
 * 2024 Golden-Rose Retinal Iris, 2038 Celestial Astrolabe) orbit a custom-GLSL photonic singularity core
 * surrounded by 96 era-colored light streaks. During the live 8.6s finale, the rings snap into flat harmonic
 * alignment, detonate outward, and then violently implode into a single blazing pinpoint!
 */
/** Per-frame input of OriginCathedral.update beyond the FrameContext (one object filled in place, never retained). */
export interface CathedralFrame {
  /** Ch VIII's ending (beat 115 on) or the live finale. */
  visible: boolean;
  /** Motion clock (0 under reduced motion). */
  time: number;
  beat: number;
  /** 0..1 harmonic alignment & shockwave boost (Stage 1). */
  finaleAlign: number;
  /** 0..1 violent Reverse Big Bang collapse into pinpoint (Stage 2). */
  finaleImplode: number;
  /** 0..1 momentary outward shockwave push right at alignment lock. */
  finaleBlast: number;
  /** Finale progress (0..1; 0 outside the finale). */
  finale: number;
  reduced: boolean;
}

export class OriginCathedral {
  public readonly group = new THREE.Group();
  private forms = CAMPAIGN.map(() => new Photon());
  private bloom = new CathedralBloom();
  private coreMat: THREE.ShaderMaterial;
  private rings: THREE.Group[] = [];
  private ringMats: THREE.MeshBasicMaterial[] = [];
  private ringBaseOp: number[] = [];
  private streaks: StreakSpec[] = [];
  private streakBands: StreakBand[] = [];
  private streakMat: THREE.MeshBasicMaterial;
  private basePos = new THREE.Vector3(0, 3.5, -2.8);

  constructor() {
    this.group.visible = false;
    this.group.add(this.bloom.group, ...this.forms);

    // 1. Custom-GLSL Origin Singularity Mandala Core (28u x 28u)
    this.coreMat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERTEX,
      fragmentShader: CORE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uBass: { value: 0 },
        uReveal: { value: 0 },
        uAlign: { value: 0 },
        uImplode: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const corePlane = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), this.coreMat);
    corePlane.renderOrder = 2;
    this.group.add(corePlane);

    const makeMat = (color: number, opacity: number): THREE.MeshBasicMaterial => {
      const m = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      this.ringMats.push(m);
      this.ringBaseOp.push(opacity);
      return m;
    };

    // 2. Ring 1 (R = 4.6): 1974 P31 Phosphor Square Pinhole
    const r1 = new THREE.Group();
    const r1Mat = makeMat(0x44ff77, 0.92);
    const r1Sq = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.14, 8, 4), r1Mat);
    r1Sq.rotation.z = Math.PI / 4;
    const r1Inner = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.06, 6, 4), makeMat(0xb8ffca, 0.72));
    r1Inner.rotation.z = Math.PI / 4;
    r1.add(r1Sq, r1Inner);
    this.rings.push(r1);

    // 3. Ring 2 (R = 7.8): 1987 Golden PCB Bus Ring + 8 IC Node Pips
    const r2 = new THREE.Group();
    const r2Mat = makeMat(0xffd24c, 0.78);
    const r2Sub = new THREE.Mesh(new THREE.TorusGeometry(7.15, 0.055, 8, 48), makeMat(0xffeaa0, 0.48));
    // Additive, no depth write: the pips bake into the bus ring of the same material (draw order is irrelevant).
    const pipGeom = new THREE.BoxGeometry(0.55, 0.28, 0.28);
    const r2Ring = new THREE.TorusGeometry(7.8, 0.16, 10, 48);
    const r2Pieces: GeomPiece[] = [placed(r2Ring, 0, 0, 0)];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      r2Pieces.push(placed(pipGeom, Math.cos(a) * 7.8, Math.sin(a) * 7.8, 0, 0, 0, a));
    }
    const r2Torus = new THREE.Mesh(bakeMerged(r2Pieces), r2Mat);
    r2Ring.dispose();
    pipGeom.dispose();
    r2.add(r2Torus, r2Sub);
    this.rings.push(r2);

    // 4. Ring 3 (R = 11.0): 1998 Electric-Cyan Octagonal Vector Frame + Wireframe Tesseract
    const r3 = new THREE.Group();
    const r3Mat = makeMat(0x28e8ff, 0.72);
    const r3Oct = new THREE.Mesh(new THREE.TorusGeometry(11.0, 0.18, 6, 8), r3Mat);
    const r3Wire = new THREE.Mesh(
      new THREE.OctahedronGeometry(11.2, 0),
      new THREE.MeshBasicMaterial({
        color: 0x38d8ff,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.ringMats.push(r3Wire.material as THREE.MeshBasicMaterial);
    this.ringBaseOp.push(0.22);
    r3.add(r3Oct, r3Wire);
    this.rings.push(r3);

    // 5. Ring 4 (R = 14.4): 2024 Golden-Rose Retinal Optical Iris + 12 Blade Ticks
    const r4 = new THREE.Group();
    const r4Mat = makeMat(0xff6aa8, 0.62);
    const r4Gold = makeMat(0xffb84d, 0.56);
    const r4GoldRing = new THREE.TorusGeometry(13.5, 0.08, 8, 64);
    const tickGeom = new THREE.BoxGeometry(0.95, 0.1, 0.12);
    const r4GoldPieces: GeomPiece[] = [placed(r4GoldRing, 0, 0, 0)];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      r4GoldPieces.push(placed(tickGeom, Math.cos(a) * 13.95, Math.sin(a) * 13.95, 0, 0, 0, a + 0.32));
    }
    r4.add(
      new THREE.Mesh(new THREE.TorusGeometry(14.4, 0.16, 10, 64), r4Mat),
      // Gold inner ring + its 12 blade ticks in one mesh (additive, same material)
      new THREE.Mesh(bakeMerged(r4GoldPieces), r4Gold)
    );
    r4GoldRing.dispose();
    tickGeom.dispose();
    this.rings.push(r4);

    // 6. Ring 5 (R = 18.2): 2038 Deep Cyan-Violet Celestial Astrolabe + 24 Star Ticks
    const r5 = new THREE.Group();
    const r5Mat = makeMat(0x88d8ff, 0.52);
    const r5Outer = makeMat(0xa878ff, 0.38);
    const r5Ring = new THREE.TorusGeometry(18.2, 0.2, 10, 72);
    const r5OuterRing = new THREE.TorusGeometry(20.6, 0.085, 8, 72);
    const starGeom = new THREE.OctahedronGeometry(0.24, 0);
    // The 24 star ticks alternate between the two ring materials: each half bakes into its ring.
    const r5Pieces: GeomPiece[] = [placed(r5Ring, 0, 0, 0)];
    const r5OuterPieces: GeomPiece[] = [placed(r5OuterRing, 0, 0, 0)];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      (i % 2 === 0 ? r5Pieces : r5OuterPieces).push(placed(starGeom, Math.cos(a) * 19.4, Math.sin(a) * 19.4, 0));
    }
    r5.add(new THREE.Mesh(bakeMerged(r5Pieces), r5Mat), new THREE.Mesh(bakeMerged(r5OuterPieces), r5Outer));
    r5Ring.dispose();
    r5OuterRing.dispose();
    starGeom.dispose();
    this.rings.push(r5);

    for (const r of this.rings) this.group.add(r);

    // 7. 96 Radial Era-Colored Light Streaks spiraling around the cathedral (one shared opacity: instanced, the
    // era colour per instance; white material colour x instance colour == the old per-streak material colour).
    const streakGeom = new THREE.PlaneGeometry(1.0, 0.12);
    this.streakMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const specs: Omit<StreakSpec, 'band' | 'slot'>[] = [];
    for (let i = 0; i < 96; i++) {
      const baseAngle = i * 2.3999632; // golden angle
      const frac = (i + 0.5) / 96;
      const baseRadius = 4.2 + frac * 19.5;
      const baseZ = (Math.sin(i * 1.7) * 0.5) * 9.0;
      const speed = 0.18 + (i % 7) * 0.045;
      const length = 1.2 + (i % 5) * 0.55;
      specs.push({ baseAngle, baseRadius, baseZ, speed, length });
    }
    const FORM_Z = 1.65;
    const col = new THREE.Color();
    for (const front of [false, true]) {
      const members = specs.map((sp, i) => ({ sp, i })).filter(({ sp }) => (sp.baseZ > FORM_Z) === front);
      const mesh = new THREE.InstancedMesh(streakGeom, this.streakMat, members.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const band: StreakBand = {
        mesh,
        meanZ: members.reduce((acc, m) => acc + m.sp.baseZ, 0) / members.length
      };
      // Explicit bound (instances move every frame): culling stays conservative, the sort centre is set per frame.
      mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, band.meanZ), STREAK_BOUND_RADIUS);
      members.forEach(({ sp, i }, slot) => {
        mesh.setColorAt(slot, col.setHex(ERA_STREAK_COLORS[i % ERA_STREAK_COLORS.length]));
        this.streaks[i] = { ...sp, band, slot };
      });
      this.streakBands.push(band);
      this.group.add(mesh);
    }
  }

  public setAnchor(x: number, y = 3.5, z = -2.8): void {
    this.basePos.set(x, y, z);
    this.group.position.copy(this.basePos);
  }

  /** Out of Ch VIII's ending (and the epilogue): hidden. */
  public hide(): void {
    this.group.visible = false;
  }

  /** Per-frame update during Ch VI approach (beat 115 onward) and the live Finale Sequence! */
  public update(f: FrameContext, c: Readonly<CathedralFrame>): void {
    const { visible, time, beat, finaleAlign, finaleImplode, finaleBlast, finale, reduced } = c;
    const { hero, journey } = f;
    const bass = f.spectrum.bass;
    if (!visible) {
      this.group.visible = false;
      return;
    }

    // Smooth majestic rise out of deep space across beats 115..121 so there's zero pop-in!
    const reveal = finaleAlign > 0 || finaleImplode > 0 ? 1 : smooth01((beat - 115) / 6);
    if (reveal <= 0.005) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    // The distant window travels out of the sky into the physical exit plane.
    const distance = Math.max(0, this.basePos.x - hero.x - 6);
    this.group.position.set(
      this.basePos.x - 0.75 * distance,
      this.basePos.y + 0.095 * distance,
      this.basePos.z - 0.73 * distance
    );
    this.bloom.update(hero, time, beat, finale, reduced, journey);
    // All eight incarnations retrace their orbits just before the glass bursts.
    const arrival = smooth01((beat - 130) / 4);
    const home = smooth01((finale - 0.065) / 0.109);
    for (let i = 0; i < this.forms.length; i++) {
      const form = this.forms[i];
      form.visible = arrival > 0 && home < 1;
      if (!form.visible) continue;
      const era = CAMPAIGN[i];
      const angle = i * Math.PI * 2 / this.forms.length + (reduced ? 0 : time * 0.9 + home * 2.4);
      const radius = (reduced ? 5 : 8 - 3 * arrival) * (1 - home);
      form.position.set(radius * Math.cos(angle), radius * Math.sin(angle), 1.65);
      form.scale.setScalar(arrival * (1 - home) * 1.36);
      form.update(era, reduced ? 0 : time, ERA_RENDER[era].photonTint, 0.55 + 0.45 * finaleAlign);
    }
    const intact = 1 - smooth01((finale - 0.18) / 0.086);

    this.coreMat.uniforms.uTime.value = time;
    this.coreMat.uniforms.uBass.value = bass;
    this.coreMat.uniforms.uReveal.value = reveal * intact * (0.32 + 0.41 * finaleAlign);
    this.coreMat.uniforms.uAlign.value = finaleAlign;
    this.coreMat.uniforms.uImplode.value = finaleImplode;

    // 5 Era Rings: counter-rotate majestically on tilted planes, SNAP flat on alignment, then IMPLODE!
    const tiltDamp = 1 - smooth01(finaleAlign);
    const collapseScale = Math.max(0.002, (1 + finaleBlast * 0.42) * (1 - smooth01(finaleImplode) * 0.996));
    // Apply the flourish as an angle so its speed is independent of session length.
    const spinOffset = finaleAlign * 0.85 + finaleImplode * 2.2;

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const sp = RING_SPECS[i];
      const stagger = smooth01((reveal - i * 0.07) / 0.65);
      // Inner rings implode slightly faster so the collapse cascades inward like a vortex!
      const ringImplode = smooth01((finaleImplode - i * 0.06) / 0.76);
      const rScale =
        stagger *
        (1 + bass * (0.025 + i * 0.006) + finaleBlast * (0.28 + i * 0.09)) *
        Math.max(0.002, 1 - ringImplode * 0.998);
      r.scale.setScalar(Math.max(0.001, rScale));
      r.rotation.z = (time * sp.spd + spinOffset) * sp.dir + i * 0.6;
      r.rotation.x = Math.sin(time * 0.35 + i * 1.1) * sp.tx * tiltDamp;
      r.rotation.y = Math.cos(time * 0.28 + i * 0.9) * sp.ty * tiltDamp;
    }

    // Ring opacity ramps smoothly with reveal and flares incandescently on alignment
    const opBoost = intact * (0.25 + 0.16 * finaleAlign + finaleBlast * 0.2);
    for (let i = 0; i < this.ringMats.length; i++) {
      this.ringMats[i].opacity = Math.min(1, this.ringBaseOp[i] * reveal * opBoost * (1 - finaleImplode * 0.35));
    }

    // 96 Era-Colored Light Streaks: gently orbiting -> blasting outward -> spiraling violently into the pinpoint!
    // Instance matrix = T(cos ang * rad, sin ang * rad, z) * Rz(ang + implode * 0.65) * S(stretch, sy, 1), the
    // transform each streak mesh used to carry.
    const radK = reveal * (1 + finaleBlast * 0.65) * Math.max(0.01, 1 - Math.pow(finaleImplode, 1.35) * 0.99);
    const zK = 1 - finaleImplode * 0.95;
    const stretchK = (1 + finaleAlign * 1.4 + finaleImplode * 3.2) * Math.max(0.08, collapseScale);
    const sy = 1 + finaleAlign * 0.5;
    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i];
      const swirl = finaleImplode * (4.5 + (i % 5) * 1.2);
      const ang = s.baseAngle + time * s.speed + finaleAlign * 0.9 + swirl;
      const rad = s.baseRadius * radK;
      const rot = ang + finaleImplode * 0.65;
      const sx = s.length * stretchK;
      const c = Math.cos(rot);
      const sn = Math.sin(rot);
      const e = s.band.mesh.instanceMatrix.array as Float32Array;
      const o = s.slot * 16;
      e[o] = c * sx;
      e[o + 1] = sn * sx;
      e[o + 2] = 0;
      e[o + 3] = 0;
      e[o + 4] = -sn * sy;
      e[o + 5] = c * sy;
      e[o + 6] = 0;
      e[o + 7] = 0;
      e[o + 8] = 0;
      e[o + 9] = 0;
      e[o + 10] = 1;
      e[o + 11] = 0;
      e[o + 12] = Math.cos(ang) * rad;
      e[o + 13] = Math.sin(ang) * rad;
      e[o + 14] = s.baseZ * zK;
      e[o + 15] = 1;
    }
    for (const band of this.streakBands) {
      band.mesh.instanceMatrix.needsUpdate = true;
      band.mesh.boundingSphere!.center.z = band.meanZ * zK;
    }
    this.streakMat.opacity = reveal * intact * (0.13 + finaleAlign * 0.18) * (1 - Math.pow(finaleImplode, 3.0));
  }
}
