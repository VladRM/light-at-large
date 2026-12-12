import * as THREE from 'three';
import { BRIDGE_SAMPLE_BEATS, bridgeRevealProgress, observerHeightAt, TRACE_SAMPLES_PER_BEAT } from '../core/observerBridges';
import { getItemY } from '../core/PhysicsEngine';
import type { CompiledChapter } from '../core/types';
import type { FrameContext } from './types';

export const BRIDGE_COLORS = [0xffc475, 0x7ef8ff, 0xcaa7ff] as const;
const SEGMENTS = TRACE_SAMPLES_PER_BEAT * 3;
const RIBBON_DEPTH = 1.85;

function makeRibbon(color: number) {
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * 2 * 3), 3);
  const strength = new Float32Array((SEGMENTS + 1) * 2);
  const across = new Float32Array((SEGMENTS + 1) * 2);
  const indices: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    strength[i * 2] = strength[i * 2 + 1] = Math.sin(Math.PI * i / SEGMENTS) ** 0.35;
    across[i * 2 + 1] = 1;
    if (i < SEGMENTS) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('strength', new THREE.BufferAttribute(strength, 1));
  geometry.setAttribute('across', new THREE.BufferAttribute(across, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 } },
    vertexShader: `
      attribute float strength;
      attribute float across;
      varying vec2 vRibbon;
      void main() {
        vRibbon = vec2(across, strength);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vRibbon;
      void main() {
        float side = abs(vRibbon.x * 2.0 - 1.0);
        float glow = (1.0 - smoothstep(0.0, 1.0, side)) * 0.46;
        float core = 1.0 - smoothstep(0.08, 0.30, side);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.62),
                            (glow + core * 0.62) * vRibbon.y * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, positions, material };
}

/** Replays the frozen reflected wave in three pieces which straighten into the landing edges. */
export class ObserverBridges {
  public readonly group = new THREE.Group();
  private readonly ribbons = BRIDGE_COLORS.map(makeRibbon);
  private readonly markers = BRIDGE_COLORS.map((color) => {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.25, 4),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })
    );
    return marker;
  });
  private bridges: CompiledChapter['items'] = [];

  constructor() {
    this.group.add(...this.ribbons.map(({ mesh }) => mesh), ...this.markers);
    this.group.visible = false;
  }

  public buildChapter(chapter: CompiledChapter): void {
    this.bridges = chapter.items.filter((item) => item.observerBridge !== undefined);
  }

  public update(f: FrameContext, reducedMotion: boolean): void {
    const trace = f.hero.observerTrace;
    this.group.visible = trace !== null && this.bridges.length > 0;
    if (!trace || !this.group.visible) return;

    const beatsPerSecond = f.chapter.meta.bpm / 60;
    const beatWidth = f.chapter.meta.baseSpeed / beatsPerSecond;
    const elapsed = trace.observedAt === null ? -1 : (f.musicTime - trace.observedAt) * beatsPerSecond;
    const detectorX = (trace.observedAt ?? 0) * f.chapter.meta.baseSpeed;

    for (const item of this.bridges) {
      const index = item.observerBridge!;
      const sampleBeat = BRIDGE_SAMPLE_BEATS[index];
      const marker = this.markers[index];
      const { mesh, positions, material } = this.ribbons[index];
      const height = observerHeightAt(trace, sampleBeat);
      mesh.visible = false;
      marker.visible = false;

      if (elapsed < 0 && height !== undefined) {
        marker.position.set(sampleBeat * beatWidth + 0.5, -height - 0.5, RIBBON_DEPTH);
        marker.material.opacity = 0.96;
        marker.visible = true;
      }

      if (elapsed < 0 || height === undefined) continue;
      if (reducedMotion ? f.hero.x > item.x + item.w : elapsed > 2.8) continue;

      const progress = bridgeRevealProgress(index, elapsed);
      const top = getItemY(item, f.musicTime, trace) + item.h;
      const opacity = reducedMotion ? 0.66 : 1 - THREE.MathUtils.smoothstep(elapsed, 2.15, 2.8);
      mesh.visible = true;
      marker.visible = true;
      marker.material.opacity = opacity;
      material.uniforms.uOpacity.value = opacity;
      for (let i = 0; i <= SEGMENTS; i++) {
        const u = i / SEGMENTS;
        const recorded = observerHeightAt(trace, sampleBeat - 1.5 + i / TRACE_SAMPLES_PER_BEAT) ?? height;
        // The detector replays a condensed copy of the wave just ahead of the player.
        const sourceX = detectorX + (index - 0.5) * 4.7 + (u - 0.5) * 4.55;
        const x = THREE.MathUtils.lerp(sourceX, item.x + u * item.w, reducedMotion ? 1 : progress);
        const wave = -(recorded * 0.56 + 0.65);
        const y = reducedMotion
          ? top + 0.46 + (recorded - height) * 0.14
          : THREE.MathUtils.lerp(wave, top + 0.06, progress);
        const z = reducedMotion
          ? 0.73
          : THREE.MathUtils.lerp(RIBBON_DEPTH, 0.73, progress) + Math.sin(progress * Math.PI) * 1.5;
        positions.setXYZ(i * 2, x, y - 0.21, z);
        positions.setXYZ(i * 2 + 1, x, y + 0.21, z);
        if (i === SEGMENTS / 2) marker.position.set(x, y, z + 0.05);
      }
      positions.needsUpdate = true;
    }
  }
}
