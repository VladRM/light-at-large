import * as THREE from 'three';
import { afterimageFacet } from './Afterimage';
import { twinMirrorY } from '../core/constants';
import { twinModeColor } from './items/gate/portal';
import { TETHER_FRAGMENT, TETHER_VERTEX } from './shaders/tether.glsl';
import { WaveRibbon } from './WaveRibbon';
import type { CollapseWho, ExitPose, FrameContext } from './types';

const TETHER_SEGS = 32;

/**
 * Ch IV Echo Twin under the obsidian glass: box (particle) or mirrored rose-gold ribbon (wave), the hero's own faint
 * reflection before the duet, and the resonance tether whose shape expresses the mode — echo: elastic lag,
 * lead: leans ahead + guiding pulses, sync: taut gold shimmer.
 */
export class TwinRenderer {
  /** The twin's Wave Form ribbon (the chapter exit draws it in alongside the hero's). */
  public readonly ribbon: WaveRibbon;
  private readonly facet = afterimageFacet(true);
  private group: THREE.Group;
  private box: THREE.Mesh;
  private core: THREE.Mesh;
  private wire: THREE.LineSegments;
  private halo: THREE.Mesh;
  private tether: THREE.Mesh;
  private tetherMat: THREE.ShaderMaterial;
  private tetherPos: Float32Array;
  /** Elastic horizontal bend of the tether's control point (spring state). */
  private tetherBend = 0;
  private tetherBendVel = 0;
  private tetherShimmer = 0;
  private tetherFlow = 0;
  private tetherElastic = 0;
  private tetherColor = new THREE.Color(0xffc84a);
  private tetherTargetColor = new THREE.Color(0xffc84a);

  constructor(scene: THREE.Scene) {
    // Mirror Twin (Biological Cortex reflection across the obsidian glass in Ch IV)
    this.group = new THREE.Group();
    const mirrorGeom = new THREE.BoxGeometry(0.96, 0.96, 0.96);
    this.box = new THREE.Mesh(
      mirrorGeom,
      new THREE.MeshBasicMaterial({ color: 0xff70aa, transparent: true, opacity: 0.72 })
    );
    this.core = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.46, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.85 })
    );
    this.wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(mirrorGeom),
      new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85 })
    );
    // Soft rose-gold aura: brightest in Lead mode (the twin is guiding you)
    this.halo = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffb0c8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.halo.position.z = -0.55;
    this.group.add(this.halo, this.box, this.core, this.wire);
    this.group.visible = false;
    this.group.add(this.facet);
    scene.add(this.group);

    // Echo Twin's Wave Form: a mirrored rose-gold ribbon under the glass keeps the duet visible in flight
    this.ribbon = new WaveRibbon({ mirrored: true, opacityScale: 0.85 });
    scene.add(this.ribbon.group);

    // Hero <-> Twin resonance filament: a camera-facing bezier strip (elastic in Echo, leaning in Lead, taut in Sync)
    this.tetherPos = new Float32Array((TETHER_SEGS + 1) * 2 * 3);
    const tAttr = new Float32Array((TETHER_SEGS + 1) * 2);
    const sideAttr = new Float32Array((TETHER_SEGS + 1) * 2);
    const tIdx: number[] = [];
    for (let i = 0; i <= TETHER_SEGS; i++) {
      tAttr[i * 2] = tAttr[i * 2 + 1] = i / TETHER_SEGS;
      sideAttr[i * 2] = -1;
      sideAttr[i * 2 + 1] = 1;
      if (i < TETHER_SEGS) {
        const a = i * 2;
        tIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const tetherGeom = new THREE.BufferGeometry();
    tetherGeom.setAttribute('position', new THREE.BufferAttribute(this.tetherPos, 3));
    tetherGeom.setAttribute('aT', new THREE.BufferAttribute(tAttr, 1));
    tetherGeom.setAttribute('aSide', new THREE.BufferAttribute(sideAttr, 1));
    tetherGeom.setIndex(tIdx);
    this.tetherMat = new THREE.ShaderMaterial({
      vertexShader: TETHER_VERTEX,
      fragmentShader: TETHER_FRAGMENT,
      uniforms: {
        uColor: { value: new THREE.Color(0xffc84a) },
        uTime: { value: 0 },
        uOpacity: { value: 0.8 },
        uShimmer: { value: 0 },
        uFlow: { value: 0 },
        uElastic: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.tether = new THREE.Mesh(tetherGeom, this.tetherMat);
    this.tether.frustumCulled = false;
    this.tether.visible = false;
    scene.add(this.tether);
  }

  /** Drop the trail and the tether's spring state (seek / respawn). */
  public reset(): void {
    this.ribbon.reset();
    this.tetherBend = 0;
    this.tetherBendVel = 0;
  }

  /** Epilogue: no twin. */
  public hide(time: number): void {
    this.group.visible = false;
    this.tether.visible = false;
    this.ribbon.update(false, 0, 0, 0, 0, time, 0xff8fb8, 0xffd27a, 0);
  }

  /** The twin lives under the glass at the hero's x. World box = [mirrorY, mirrorY + 1]. */
  public update(
    f: FrameContext,
    mirrorChapter: boolean,
    secPerBeat: number,
    collapseWho: CollapseWho,
    exit: ExitPose,
    quantumChapter = false
  ): void {
    const { dt, time, musicTime, hero, spectrum } = f;
    const hx = hero.x + 0.5;
    const hz = hero.z;
    const active = hero.mirrorActive;
    const twinDead = !hero.alive && collapseWho === 'twin';
    // Wave Form: the twin mirrors the hero exactly -> visually it is in sync.
    const modeDelay = hero.waveForm ? 0 : hero.twinDelayBeats;
    const lead = modeDelay < 0;
    const echo = modeDelay > 0;
    const sync = modeDelay === 0;
    const spb = secPerBeat;
    const beatPhase = musicTime / spb - Math.floor(musicTime / spb);
    const beatPulse = Math.exp(-beatPhase * 6);

    // Particle-form twin (before the mirror_sync gate, era 4 keeps a faint true reflection of the hero;
    // in Ch VI quantum chapters, keep the floor clean until the 2024 mirror duet opens!)
    const exitGone = exit.released;
    const showBox = exitGone
      ? false
      : active
        ? !twinDead && !hero.waveForm
        : mirrorChapter && !quantumChapter && hero.alive && !hero.waveForm;
    this.group.visible = showBox;
    // Ch VI Quantum Twin shines in the OPPOSITE reality across the glass:
    // hero Cosmic (Cyan) -> twin 1974 Phosphor (Green); hero 1974 (Green) -> twin ∞ Cosmic (Cyan)!
    const qTwinCosmic = quantumChapter && hero.quantumPhase === 'retro';
    const qTwinRetro = quantumChapter && hero.quantumPhase === 'cosmic';
    // Before the duet: the hero's own reflection across the glass (same box placement as a twin at height hero.y).
    const ty = active ? hero.mirrorY + 0.5 : twinMirrorY(hero.y) + 0.5;
    this.facet.visible = f.visualEra === 0 && active;
    if (showBox) {
      this.group.position.set(hx, ty, hz);
      if (active) {
        this.group.rotation.z = -hero.twinRotation;
        this.group.scale.set(1, 1, 1);
        if (exit.flying) {
          // The twin is drawn into the rose half of the exit portal, mirroring the hero
          this.group.scale.setScalar(exit.shrink());
          this.group.rotation.z -= exit.spin;
        }
      } else {
        this.group.rotation.z = -hero.rotation;
        this.group.scale.set(hero.scaleX, hero.scaleY, 1);
      }
      const boxMat = this.box.material as THREE.MeshBasicMaterial;
      const coreMat = this.core.material as THREE.MeshBasicMaterial;
      const wireMat = this.wire.material as THREE.LineBasicMaterial;
      const haloMat = this.halo.material as THREE.MeshBasicMaterial;
      boxMat.opacity = active ? (lead ? 1.0 : 0.9) : 0.2;
      boxMat.color.setHex(
        qTwinRetro ? 0x44ff77 : qTwinCosmic ? 0x5ef2ff : this.facet.visible || (active && lead) ? 0xff9cc8 : 0xff70aa
      );
      coreMat.opacity = active ? 0.95 : 0.2;
      coreMat.color.setHex(
        qTwinRetro ? 0xd8ffe4 : qTwinCosmic ? 0xffffff : active && lead ? 0xffffff : 0xfff0c8
      );
      wireMat.opacity = active ? 0.92 : 0.25;
      wireMat.color.setHex(qTwinRetro ? 0x99ffbb : qTwinCosmic ? 0xb8f8ff : 0xffd27a);
      haloMat.color.setHex(qTwinRetro ? 0x44ff77 : qTwinCosmic ? 0x5ef2ff : 0xffb0c8);
      haloMat.opacity = active && !this.facet.visible
        ? lead
          ? 0.26 + 0.2 * beatPulse
          : sync
            ? 0.14 + 0.1 * beatPulse
            : 0.08
        : 0;
      this.halo.scale.setScalar(lead ? 1.0 + 0.12 * beatPulse : 0.88);
    }

    // Wave-form twin: mirrored rose-gold ribbon under the glass (or opposite quantum hue in Ch VI)
    const audioPulse = Math.min(1, spectrum.bass * 0.65 + spectrum.mid * 0.35);
    this.ribbon.update(
      active && hero.waveForm && hero.alive && !exitGone,
      hx,
      ty,
      hz,
      -hero.twinVy,
      time,
      qTwinRetro ? 0x44ff77 : qTwinCosmic ? 0x5ef2ff : 0xff8fb8,
      qTwinRetro ? 0xd8ffe4 : qTwinCosmic ? 0xffffff : 0xffd27a,
      audioPulse
    );

    // Resonance tether
    const showTether = active && hero.alive && !exitGone;
    this.tether.visible = showTether;
    if (!showTether) return;

    const ax = hx;
    const ay = hero.y + 0.5;
    const bx = hx;
    const by = ty;
    const sdt = Math.min(dt, 0.05);
    let bendTarget = 0;
    if (echo) bendTarget = -(0.7 + 0.45 * Math.min(modeDelay, 3)) - 0.22 * Math.abs(hero.y - hero.twinY);
    else if (lead) bendTarget = 0.9 + 0.4 * Math.min(-modeDelay, 3);
    // Elastic spring (under-damped) so the echo filament wobbles as you and the twin separate
    this.tetherBendVel += ((bendTarget - this.tetherBend) * 55 - this.tetherBendVel * 6.5) * sdt;
    this.tetherBend += this.tetherBendVel * sdt;

    const k = 1 - Math.exp(-sdt * 6);
    this.tetherShimmer += ((sync ? 1 : 0) - this.tetherShimmer) * k;
    this.tetherFlow += ((lead ? 1 : 0) - this.tetherFlow) * k;
    this.tetherElastic += ((echo ? 1 : 0) - this.tetherElastic) * k;
    this.tetherTargetColor.setHex(
      qTwinRetro ? 0x44ff77 : qTwinCosmic ? 0x5ef2ff : twinModeColor(modeDelay)
    );
    this.tetherColor.lerp(this.tetherTargetColor, k);

    const u = this.tetherMat.uniforms;
    (u.uColor.value as THREE.Color).copy(this.tetherColor);
    u.uTime.value = time;
    u.uShimmer.value = this.tetherShimmer;
    u.uFlow.value = this.tetherFlow;
    u.uElastic.value = this.tetherElastic;
    u.uOpacity.value = 0.7 + 0.25 * this.tetherShimmer + 0.15 * this.tetherFlow + spectrum.bass * 0.2;

    const cxp = (ax + bx) * 0.5 + this.tetherBend;
    const cyp = (ay + by) * 0.5;
    const hw = 0.2 * (1 + 0.18 * beatPulse * this.tetherShimmer);
    const pos = this.tetherPos;
    for (let i = 0; i <= TETHER_SEGS; i++) {
      const t = i / TETHER_SEGS;
      const mt = 1 - t;
      const px = mt * mt * ax + 2 * mt * t * cxp + t * t * bx;
      const py = mt * mt * ay + 2 * mt * t * cyp + t * t * by;
      let dx = 2 * mt * (cxp - ax) + 2 * t * (bx - cxp);
      let dy = 2 * mt * (cyp - ay) + 2 * t * (by - cyp);
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const o = i * 6;
      pos[o] = px - dy * hw;
      pos[o + 1] = py + dx * hw;
      pos[o + 2] = hz;
      pos[o + 3] = px + dy * hw;
      pos[o + 4] = py - dx * hw;
      pos[o + 5] = hz;
    }
    (this.tether.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}
