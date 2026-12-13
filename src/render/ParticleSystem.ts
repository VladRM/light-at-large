import * as THREE from 'three';
import type { EraId } from '../core/types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  /** Gravity multiplier (1 = normal fall, 0 = free flight). */
  grav: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 520;

export class ParticleSystem {
  public mesh: THREE.InstancedMesh;
  private pool: Particle[] = [];
  private cursor = 0;
  private dummy = new THREE.Object3D();

  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      MAX_PARTICLES
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0.1,
        grav: 1,
        color: new THREE.Color(0xffffff)
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, new THREE.Color(0xffffff));
    }
  }

  public clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.count = 0;
  }

  public burst(
    x: number,
    y: number,
    z: number,
    count: number,
    hex: number,
    speed = 7.5,
    size = 0.18,
    maxLife = 0.55
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.4;
      p.y = y + (Math.random() - 0.5) * 0.4;
      p.z = z + (Math.random() - 0.5) * 0.4;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd + 1.4;
      p.vz = (Math.random() - 0.5) * spd * 0.45;
      p.life = maxLife * (0.65 + Math.random() * 0.5);
      p.maxLife = p.life;
      p.size = size * (0.6 + Math.random() * 0.8);
      p.grav = 1;
      p.color.setHex(hex);
    }
  }

  /**
   * Gravitational suction sparks ripped off the hero/track and pulled directly into Gargantua's Event Horizon!
   */
  public pullSpark(
    fromX: number,
    fromY: number,
    fromZ: number,
    toX: number,
    toY: number,
    toZ: number,
    hex: number,
    size = 0.14,
    maxLife = 0.42
  ): void {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dz = toZ - fromZ;
    const inv = 1 / Math.max(0.15, maxLife);
    p.active = true;
    p.x = fromX + (Math.random() - 0.5) * 0.45;
    p.y = fromY + (Math.random() - 0.5) * 0.45;
    p.z = fromZ + (Math.random() - 0.5) * 0.25;
    p.vx = dx * inv * (0.95 + Math.random() * 0.35);
    p.vy = dy * inv * (0.95 + Math.random() * 0.35) + (Math.random() - 0.5) * 1.4;
    p.vz = dz * inv * (0.9 + Math.random() * 0.25);
    p.life = maxLife * (0.75 + Math.random() * 0.35);
    p.maxLife = p.life;
    p.size = size * (0.75 + Math.random() * 0.65);
    p.grav = 0;
    p.color.setHex(hex);
  }

  /**
   * Sparks streaming through a portal along the travel axis: born on a disc of `radius` (in the Y/Z plane around
   * x,y,z) and flung forward along +X (dirX = -1 flips it), with only a whisper of gravity.
   */
  public spray(
    x: number,
    y: number,
    z: number,
    count: number,
    hex: number,
    speed: number,
    radius: number,
    size = 0.16,
    maxLife = 0.5,
    dirX = 1
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const a = Math.random() * Math.PI * 2;
      const r = radius * Math.sqrt(Math.random());
      const cy = Math.sin(a);
      const cz = Math.cos(a);
      const spd = speed * (0.55 + Math.random() * 0.75);
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.3;
      p.y = y + cy * r;
      p.z = z + cz * r * 0.6;
      p.vx = dirX * spd;
      // Slight flare outward from the portal axis
      p.vy = cy * spd * 0.22;
      p.vz = cz * spd * 0.16;
      p.life = maxLife * (0.6 + Math.random() * 0.55);
      p.maxLife = p.life;
      p.size = size * (0.6 + Math.random() * 0.8);
      p.grav = 0.12;
      p.color.setHex(hex);
    }
  }

  /** Sparks drawn INTO a point: born on a ring of `radius` (screen plane) and converging on x,y,z as they fade. */
  public implode(
    x: number,
    y: number,
    z: number,
    count: number,
    hex: number,
    radius: number,
    size = 0.14,
    maxLife = 0.4
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const a = Math.random() * Math.PI * 2;
      const r = radius * (0.7 + Math.random() * 0.45);
      const ox = Math.cos(a) * r;
      const oy = Math.sin(a) * r;
      const oz = (Math.random() - 0.5) * 0.6;
      const life = maxLife * (0.8 + Math.random() * 0.35);
      p.active = true;
      p.x = x + ox;
      p.y = y + oy;
      p.z = z + oz;
      p.vx = -ox / life;
      p.vy = -oy / life;
      p.vz = -oz / life;
      p.life = life;
      p.maxLife = life;
      p.size = size * (0.7 + Math.random() * 0.6);
      p.grav = 0;
      p.color.setHex(hex);
    }
  }

  public trail(x: number, y: number, z: number, era: EraId): void {
    if (era === 1) return; // Zero decorative particles in stark 1974 1-bit CRT!
    const pal: Record<EraId, number> = {
      0: 0x8fffea,
      1: 0x44ff77,
      2: 0xffd24c,
      3: 0x00e5ff,
      4: 0xffb84d,
      5: 0x5ef2ff,
      6: 0xffffff,
      7: 0xffdb94
    };
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.x = x;
    p.y = y + (Math.random() - 0.5) * 0.3;
    p.z = z + (Math.random() - 0.5) * 0.2;
    p.vx = -2.2 - Math.random() * 2.2;
    p.vy = (Math.random() - 0.5) * 1.2;
    p.vz = (Math.random() - 0.5) * 0.8;
    p.life = era >= 4 ? 0.34 : 0.22;
    p.maxLife = p.life;
    p.size = 0.14;
    p.grav = 1;
    p.color.setHex(pal[era]);
  }

  public update(dt: number): void {
    // Opaque material: draw order is irrelevant, so live particles are packed
    // into the first `n` instance slots and only that range is uploaded.
    let n = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy -= 13.0 * p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = p.life / p.maxLife;
      const s = p.size * t;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.life * 5, p.life * 4, p.life * 6);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(n, this.dummy.matrix);
      this.mesh.setColorAt(n, p.color);
      n++;
    }
    this.mesh.count = n;
    if (n === 0) return;
    const m = this.mesh.instanceMatrix;
    m.clearUpdateRanges();
    m.addUpdateRange(0, n * 16);
    m.needsUpdate = true;
    const c = this.mesh.instanceColor;
    if (c) {
      c.clearUpdateRanges();
      c.addUpdateRange(0, n * 3);
      c.needsUpdate = true;
    }
  }
}
