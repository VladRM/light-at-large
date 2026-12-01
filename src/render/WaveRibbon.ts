import * as THREE from 'three';

/**
 * Uncollapsed Light Wave Ribbon — replaces literal spaceships with a luminous,
 * continuous sinusoidal light-wave mesh trailing behind the hero photon crest!
 */
const MAX_POINTS = 34;

export class WaveRibbon {
  public group: THREE.Group;
  private ribbonMesh: THREE.Mesh;
  private crestCore: THREE.Mesh;
  private crestHalo: THREE.Mesh;
  private positions: Float32Array;
  private history: { x: number; y: number; z: number }[] = [];

  constructor() {
    this.group = new THREE.Group();

    this.positions = new Float32Array(MAX_POINTS * 2 * 3);
    const indices: number[] = [];
    for (let i = 0; i < MAX_POINTS - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geom.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      color: 0x5ef2ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    });
    this.ribbonMesh = new THREE.Mesh(geom, mat);
    this.ribbonMesh.frustumCulled = false;
    this.group.add(this.ribbonMesh);

    this.crestCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.crestHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: 0.75 })
    );
    this.group.add(this.crestCore, this.crestHalo);
    this.group.visible = false;
  }

  public reset(): void {
    this.history = [];
    this.group.visible = false;
  }

  public update(
    visible: boolean,
    x: number,
    y: number,
    z: number,
    time: number,
    colorHex: number
  ): void {
    this.group.visible = visible;
    if (!visible) {
      this.history = [];
      return;
    }

    (this.ribbonMesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (this.crestHalo.material as THREE.MeshBasicMaterial).color.setHex(colorHex);

    this.crestCore.position.set(x, y, z);
    this.crestCore.rotation.z = time * 5.0;
    this.crestHalo.position.set(x, y, z);
    this.crestHalo.rotation.z = -time * 3.0;

    // Push sample if moved or empty
    if (
      this.history.length === 0 ||
      Math.hypot(x - this.history[0].x, y - this.history[0].y) > 0.14
    ) {
      this.history.unshift({ x, y, z });
      if (this.history.length > MAX_POINTS) this.history.pop();
    } else {
      this.history[0].x = x;
      this.history[0].y = y;
      this.history[0].z = z;
    }

    for (let i = 0; i < MAX_POINTS; i++) {
      const sample = this.history[Math.min(i, this.history.length - 1)] ?? { x, y, z };
      const t = 1 - i / (MAX_POINTS - 1);
      // Gentle sinusoidal wave shimmer along the tail!
      const halfWidth = 0.36 * t;
      const shimmer = Math.sin(time * 16.0 - i * 0.55) * 0.08 * (1 - t);
      const idx = i * 6;
      this.positions[idx] = sample.x;
      this.positions[idx + 1] = sample.y + halfWidth + shimmer;
      this.positions[idx + 2] = sample.z;
      this.positions[idx + 3] = sample.x;
      this.positions[idx + 4] = sample.y - halfWidth + shimmer;
      this.positions[idx + 5] = sample.z;
    }

    (this.ribbonMesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}
