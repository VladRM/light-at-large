import * as THREE from 'three';

/**
 * Uncollapsed Light Wave Ribbon — renders the hero as a living electromagnetic wave:
 * 1. Dual interlocking counter-phased sine ribbons (primary gold/white + harmonic cyan)
 * 2. Soft translucent |psi|^2 probability envelope wrapping the waveform
 * 3. Concentric forward-facing crescent wavefront arcs (no rigid geometric core)
 * Wavelength and amplitude respond smoothly to vertical velocity & live synth energy.
 */
const MAX_POINTS = 56;

interface WaveSample {
  x: number;
  y: number;
  z: number;
  freq: number;
  amp: number;
}

function createRibbonMesh(color: number, opacity: number): {
  mesh: THREE.Mesh;
  positions: Float32Array;
} {
  const positions = new Float32Array(MAX_POINTS * 2 * 3);
  const indices: number[] = [];
  for (let i = 0; i < MAX_POINTS - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setIndex(indices);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;
  return { mesh, positions };
}

export class WaveRibbon {
  public group: THREE.Group;

  // Three layered optical wave strips
  private envelopeMesh: THREE.Mesh;
  private envelopePos: Float32Array;
  private primaryMesh: THREE.Mesh;
  private primaryPos: Float32Array;
  private harmonicMesh: THREE.Mesh;
  private harmonicPos: Float32Array;

  // Wavefront Crest Head: focal glow + 3 concentric forward-facing crescent arcs
  private headGroup: THREE.Group;
  private focalCore: THREE.Mesh;
  private focalHalo: THREE.Mesh;
  private arcs: THREE.Mesh[] = [];

  private history: WaveSample[] = [];
  private smoothedAngle = 0;

  constructor() {
    this.group = new THREE.Group();

    const env = createRibbonMesh(0x5ef2ff, 0.16);
    this.envelopeMesh = env.mesh;
    this.envelopePos = env.positions;

    const pri = createRibbonMesh(0xffd24c, 0.96);
    this.primaryMesh = pri.mesh;
    this.primaryPos = pri.positions;

    const har = createRibbonMesh(0x5ef2ff, 0.72);
    this.harmonicMesh = har.mesh;
    this.harmonicPos = har.positions;

    this.group.add(this.envelopeMesh, this.harmonicMesh, this.primaryMesh);

    // Wavefront Crest Head (forward-propagating ripple arcs instead of a rigid diamond/cube)
    this.headGroup = new THREE.Group();
    this.focalCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    this.focalHalo = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 20),
      new THREE.MeshBasicMaterial({
        color: 0xffd24c,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.headGroup.add(this.focalHalo, this.focalCore);

    const arcSpecs = [
      { r: 0.34, thick: 0.08, span: Math.PI * 0.78, opacity: 0.95 },
      { r: 0.58, thick: 0.065, span: Math.PI * 0.70, opacity: 0.68 },
      { r: 0.82, thick: 0.05, span: Math.PI * 0.62, opacity: 0.40 }
    ];
    for (const spec of arcSpecs) {
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(spec.r, spec.r + spec.thick, 20, 1, -spec.span * 0.5, spec.span),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: spec.opacity,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      this.arcs.push(arc);
      this.headGroup.add(arc);
    }

    this.group.add(this.headGroup);
    this.group.visible = false;
  }

  public reset(): void {
    this.history = [];
    this.smoothedAngle = 0;
    this.group.visible = false;
  }

  public update(
    visible: boolean,
    x: number,
    y: number,
    z: number,
    vy: number,
    time: number,
    primaryHex: number,
    secondaryHex: number,
    audioPulse = 0
  ): void {
    this.group.visible = visible;
    if (!visible) {
      this.history = [];
      return;
    }

    (this.primaryMesh.material as THREE.MeshBasicMaterial).color.setHex(primaryHex);
    (this.harmonicMesh.material as THREE.MeshBasicMaterial).color.setHex(secondaryHex);
    (this.envelopeMesh.material as THREE.MeshBasicMaterial).color.setHex(secondaryHex);
    (this.focalHalo.material as THREE.MeshBasicMaterial).color.setHex(primaryHex);

    // Input-modulated frequency & audio-coupled amplitude
    const climbNorm = Math.max(-1, Math.min(1, vy / 10.0));
    const currentFreq = 2.05 + climbNorm * 0.55; // Tighter wave when cresting upward, broader when troughing
    const currentAmp = (0.48 + Math.abs(climbNorm) * 0.08) * (1.0 + audioPulse * 0.24);

    // Seed a smooth trailing wave on first visible frame (instant uncollapse bloom + clean preview!)
    if (this.history.length === 0) {
      for (let i = 0; i < MAX_POINTS; i++) {
        this.history.push({
          x: x - i * 0.16,
          y,
          z,
          freq: currentFreq,
          amp: currentAmp
        });
      }
    } else if (Math.hypot(x - this.history[0].x, y - this.history[0].y) > 0.14) {
      this.history.unshift({ x, y, z, freq: currentFreq, amp: currentAmp });
      if (this.history.length > MAX_POINTS) this.history.pop();
    } else {
      this.history[0].x = x;
      this.history[0].y = y;
      this.history[0].z = z;
      this.history[0].freq = currentFreq;
      this.history[0].amp = currentAmp;
    }

    // Orient wavefront crescent head smoothly along flight tangent
    const targetAngle = Math.atan2(vy, 12.0);
    this.smoothedAngle += (targetAngle - this.smoothedAngle) * 0.28;
    this.headGroup.position.set(x, y, z + 0.08);
    this.headGroup.rotation.z = this.smoothedAngle;

    for (let a = 0; a < this.arcs.length; a++) {
      const arc = this.arcs[a];
      const pulsePhase = (time * 3.4 + a * 0.33) % 1.0;
      const scale = 0.88 + pulsePhase * 0.34;
      arc.scale.setScalar(scale);
      arc.position.x = -0.05 + pulsePhase * 0.14;
      const mat = arc.material as THREE.MeshBasicMaterial;
      mat.color.setHex(a === 0 ? 0xffffff : a === 1 ? primaryHex : secondaryHex);
      mat.opacity = (1.0 - pulsePhase * 0.72) * (a === 0 ? 0.95 : a === 1 ? 0.78 : 0.55);
    }

    // Build oscillating dual-strand sine ribbons + probability envelope along the path normal
    let arcDist = 0;
    for (let i = 0; i < MAX_POINTS; i++) {
      const sample = this.history[Math.min(i, this.history.length - 1)];
      const prev = this.history[Math.max(0, i - 1)];
      const next = this.history[Math.min(i + 1, this.history.length - 1)];

      if (i > 0) {
        arcDist += Math.hypot(prev.x - sample.x, prev.y - sample.y);
      }

      // Path tangent (pointing forward toward head) and perpendicular normal
      let tx = prev.x - next.x;
      let ty = prev.y - next.y;
      const len = Math.hypot(tx, ty);
      if (len > 0.0001) {
        tx /= len;
        ty /= len;
      } else {
        tx = 1;
        ty = 0;
      }
      const nx = -ty;
      const ny = tx;

      const t = 1 - i / (MAX_POINTS - 1);
      // Smoothly emerge from the wavefront focal core (i = 0..4) and taper cleanly toward tail
      const headRamp = Math.sin(Math.min(1, i / 4.5) * (Math.PI * 0.5));
      const tailTaper = Math.pow(t, 0.72);
      const waveAmp = sample.amp * headRamp * tailTaper;

      // Traveling sinusoidal phase: visibly ripples backward along the beam
      const phase = arcDist * sample.freq - time * 14.5;
      const sVal = Math.sin(phase);

      // 1. Soft |psi|^2 Probability Envelope
      const envHalf = (0.58 + audioPulse * 0.12) * Math.pow(t, 0.65) * (0.45 + 0.55 * headRamp);
      const idx = i * 6;
      this.envelopePos[idx] = sample.x + nx * envHalf;
      this.envelopePos[idx + 1] = sample.y + ny * envHalf;
      this.envelopePos[idx + 2] = sample.z - 0.02;
      this.envelopePos[idx + 3] = sample.x - nx * envHalf;
      this.envelopePos[idx + 4] = sample.y - ny * envHalf;
      this.envelopePos[idx + 5] = sample.z - 0.02;

      // 2. Primary Carrier Sine Strand (thick, luminous crest)
      const priCenter = sVal * waveAmp;
      const priHalf = (0.115 * t + 0.032);
      this.primaryPos[idx] = sample.x + nx * (priCenter + priHalf);
      this.primaryPos[idx + 1] = sample.y + ny * (priCenter + priHalf);
      this.primaryPos[idx + 2] = sample.z + 0.03;
      this.primaryPos[idx + 3] = sample.x + nx * (priCenter - priHalf);
      this.primaryPos[idx + 4] = sample.y + ny * (priCenter - priHalf);
      this.primaryPos[idx + 5] = sample.z + 0.03;

      // 3. Counter-phased Harmonic Companion Strand (pi-shifted E/B field complement)
      const harCenter = -sVal * waveAmp * 0.88;
      const harHalf = (0.085 * t + 0.024);
      this.harmonicPos[idx] = sample.x + nx * (harCenter + harHalf);
      this.harmonicPos[idx + 1] = sample.y + ny * (harCenter + harHalf);
      this.harmonicPos[idx + 2] = sample.z + 0.01;
      this.harmonicPos[idx + 3] = sample.x + nx * (harCenter - harHalf);
      this.harmonicPos[idx + 4] = sample.y + ny * (harCenter - harHalf);
      this.harmonicPos[idx + 5] = sample.z + 0.01;
    }

    (this.envelopeMesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.primaryMesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.harmonicMesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}
