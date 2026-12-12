import * as THREE from 'three';
import { afterimageRoll, SYNC_BEAT } from '../chapters/ch0_afterimage';
import { GRAVITY, JUMP_VY } from '../core/PhysicsEngine';
import type { FrameContext } from './types';
import { AFTERIMAGE_FRAGMENT, WATER_FRAGMENT, WATER_VERTEX } from './shaders/afterimage.glsl';
import { SKY_VERTEX } from './shaders/skyBackdrop.glsl';

/** The two skies and the flight paths written into the water in Chapter 0. */
export class Afterimage {
  readonly sky = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: AFTERIMAGE_FRAGMENT,
    uniforms: {
      uSize: { value: new THREE.Vector2() },
      uHorizon: { value: new THREE.Vector2() },
      uRoll: { value: 0 },
      uBeat: { value: 0 },
      uMotion: { value: 1 },
      uPulse: { value: 0 }
    },
    depthWrite: false
  });

  readonly group = new THREE.Group();
  private water = new THREE.Mesh(new THREE.PlaneGeometry(144, 2.4), new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uLights: { value: new THREE.Vector3() },
      uBeatWidth: { value: 5 }
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));

  private seam = new THREE.Vector3();
  private matrix = new THREE.Matrix4();
  // One draw for all of the rose paths. Kept in world space like the twin itself.
  readonly traces = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.055),
    new THREE.MeshBasicMaterial({ color: 0xffb4d7, transparent: true, opacity: 0.7, depthWrite: false }),
    256
  );

  constructor() {
    this.traces.frustumCulled = false;
    this.group.add(this.traces, this.water);
    this.group.visible = false;
  }

  update(f: FrameContext, camera: THREE.Camera, canvas: HTMLCanvasElement, reduced: boolean): void {
    const { chapter, hero, musicTime } = f;
    const u = this.sky.uniforms;
    const beat = musicTime * chapter.meta.bpm / 60;
    camera.updateMatrixWorld();
    const seam = this.seam.set(hero.x + 5.5, 0, 0).project(camera);
    const { width, height } = canvas;
    u.uSize.value.set(width, height);
    u.uHorizon.value.set(width * (0.5 + seam.x * 0.5), height * (0.5 + seam.y * 0.5));
    u.uRoll.value = reduced ? 0 : afterimageRoll(beat);
    u.uBeat.value = beat;
    u.uMotion.value = reduced ? 0 : 1;
    u.uPulse.value = reduced ? 0 : Math.exp(-5 * (beat % 1));

    this.water.visible = f.visualEra === 0;
    this.water.position.set(hero.x, 0, -0.08);
    const water = this.water.material.uniforms;
    water.uTime.value = reduced ? 0 : musicTime;
    water.uPulse.value = u.uPulse.value;
    water.uLights.value.set(hero.x + 0.5, hero.y, hero.mirrorActive ? hero.twinY : hero.y);
    water.uBeatWidth.value = chapter.meta.baseSpeed * 60 / chapter.meta.bpm;

    const dots = this.traces;
    dots.count = 0;
    if (hero.mirrorActive && hero.twinDelayBeats > 0) {
      // Only project as far as the gold gate. It erases the rest of the recording.
      const speed = chapter.meta.baseSpeed;
      const end = SYNC_BEAT * speed * 60 / chapter.meta.bpm;
      if (!hero.twinGrounded) this.trace(hero.x, hero.twinY, hero.twinVy, speed, end);
      for (const due of hero.twinPendingJumps) {
        const x = hero.x + speed * (due - musicTime);
        if (x > hero.x + 32 || x >= end) break;
        this.trace(x, 0, JUMP_VY, speed, end);
      }
    }
    dots.visible = dots.count > 0;
    if (dots.visible) dots.instanceMatrix.needsUpdate = true;
  }

  private trace(x: number, y: number, vy: number, speed: number, end: number): void {
    // Match the fixed-step integrator: velocity changes before position on every tick.
    const dt = 1 / 120;
    const dots = this.traces;
    for (let tick = 2; dots.count < dots.instanceMatrix.count; tick += 4) {
      const t = tick * dt;
      const height = y + vy * t - 0.5 * GRAVITY * t * (t + dt);
      const px = x + speed * t;
      if (height < 0 || px >= end) break;
      dots.setMatrixAt(dots.count++, this.matrix.makeTranslation(px + 0.5, -height - 0.5, -0.1));
    }
  }
}

/** Inset on the two cubes. The bright centre stays square as the rest catches the light. */
export function afterimageFacet(rose: boolean) {
  const size = rose ? 0.95 : 0.97;
  const facet = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    uniforms: { uTint: { value: rose ? new THREE.Vector3(1, 0.27, 0.57) : new THREE.Vector3(0.12, 0.99, 0.90) } },
    vertexShader: SKY_VERTEX,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uTint;
      void main() {
        vec2 p = vUv*2.0-1.0;
        vec2 q = abs(p);
        float r = max(q.x,q.y);
        float cut = q.x+q.y;
        float face = q.x>q.y ? p.x : p.y;
        float light = 0.49+0.2*face+0.12*step(1.34,cut);
        vec3 col = uTint*(light+0.31*exp(-abs(r-0.42)*6.0));
        col += uTint*(0.26+0.21*face)*smoothstep(0.76,0.87,r);
        col += (uTint+0.3)*exp(-abs(cut-0.76)*22.0)*0.63;
        col += vec3(0.8,0.9,1.0)*(smoothstep(0.92,1.0,r)+1.0-smoothstep(0.34,0.43,r));
        gl_FragColor = vec4(col,1.0);
      }
    `
  }));
  facet.position.z = 0.515;
  return facet;
}
