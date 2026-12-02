import * as THREE from 'three';

/**
 * Uncollapsed Light Wave Ribbon — renders the hero as a living electromagnetic wave:
 * 1. Continuous differential-phase integration so frequency modulation NEVER tears the sine curve
 * 2. Prominent, sleek interlocking gold/cyan sine strands (3–4 full crisp wave cycles)
 * 3. Whisper-soft |psi|^2 probability envelope so the wave stands out without dominating the scene
 * 4. Concentric forward-facing crescent wavefront arcs
 */
const MAX_POINTS = 74;

interface WaveSample {
  x: number;
  y: number;
  z: number;
  phase: number;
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

export interface WaveRibbonOptions {
  /** Mirror the carrier phase (Ch IV Echo Twin ribbon under the glass). */
  mirrored?: boolean;
  /** Global opacity multiplier for every strand / arc (twin ribbon is slightly quieter). */
  opacityScale?: number;
}

export class WaveRibbon {
  public group: THREE.Group;
  private phaseSign: number;
  private opacityScale: number;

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
  private headPhase = 0;
  private smoothedAngle = 0;

  /** Chapter-exit fly-in: overall size of the wave (1 = normal, 0 = collapsed to a point). */
  public absorbScale = 1;
  /** Chapter-exit fly-in: fraction of the way every trailing sample is pulled toward the head this frame. */
  public absorbPull = 0;

  constructor(opts: WaveRibbonOptions = {}) {
    this.group = new THREE.Group();
    this.phaseSign = opts.mirrored ? -1 : 1;
    this.opacityScale = opts.opacityScale ?? 1;
    const k = this.opacityScale;

    // Whisper-soft probability envelope (keeps the scene calm & uncluttered)
    const env = createRibbonMesh(0x5ef2ff, 0.09 * k);
    this.envelopeMesh = env.mesh;
    this.envelopePos = env.positions;

    // Sleek, crisp primary & counter-phased harmonic sine strands
    const pri = createRibbonMesh(0xffd24c, 0.96 * k);
    this.primaryMesh = pri.mesh;
    this.primaryPos = pri.positions;

    const har = createRibbonMesh(0x5ef2ff, 0.76 * k);
    this.harmonicMesh = har.mesh;
    this.harmonicPos = har.positions;

    this.group.add(this.envelopeMesh, this.harmonicMesh, this.primaryMesh);

    // Wavefront Crest Head (forward-propagating ripple arcs)
    this.headGroup = new THREE.Group();
    this.focalCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    this.focalHalo = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({
        color: 0xffd24c,
        transparent: true,
        opacity: 0.28 * k,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.headGroup.add(this.focalHalo, this.focalCore);

    const arcSpecs = [
      { r: 0.32, thick: 0.075, span: Math.PI * 0.78, opacity: 0.94 },
      { r: 0.56, thick: 0.06, span: Math.PI * 0.70, opacity: 0.65 },
      { r: 0.80, thick: 0.045, span: Math.PI * 0.62, opacity: 0.38 }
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
    this.headPhase = 0;
    this.smoothedAngle = 0;
    this.absorbScale = 1;
    this.absorbPull = 0;
    this.headGroup.scale.setScalar(1);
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
      this.headPhase = 0;
      return;
    }

    (this.primaryMesh.material as THREE.MeshBasicMaterial).color.setHex(primaryHex);
    (this.harmonicMesh.material as THREE.MeshBasicMaterial).color.setHex(secondaryHex);
    (this.envelopeMesh.material as THREE.MeshBasicMaterial).color.setHex(secondaryHex);
    (this.focalHalo.material as THREE.MeshBasicMaterial).color.setHex(primaryHex);

    // Input-modulated spatial frequency & prominent yet sleek wave amplitude
    const climbNorm = Math.max(-1, Math.min(1, vy / 10.0));
    const currentFreq = 2.25 + climbNorm * 0.45; // Tighter crests climbing, smoother broader troughs descending
    const currentAmp = (0.68 + Math.abs(climbNorm) * 0.08) * (1.0 + audioPulse * 0.2);

    // Seed a smooth trailing wave on first visible frame
    if (this.history.length === 0) {
      this.headPhase = 0;
      const spacing = 0.16;
      for (let i = 0; i < MAX_POINTS; i++) {
        this.history.push({
          x: x - i * spacing,
          y,
          z,
          phase: -i * spacing * currentFreq,
          amp: currentAmp
        });
      }
    } else {
      // Measure from history[1] (the last committed anchor), NEVER history[0],
      // so 120Hz/144Hz ProMotion displays commit wave samples smoothly!
      const anchor = this.history[1] ?? this.history[0];
      const distFromAnchor = Math.hypot(x - anchor.x, y - anchor.y);
      const livePhase = anchor.phase + distFromAnchor * currentFreq;

      // Always keep history[0] locked to live hero wavefront
      this.history[0].x = x;
      this.history[0].y = y;
      this.history[0].z = z;
      this.history[0].phase = livePhase;
      this.history[0].amp = currentAmp;

      if (distFromAnchor >= 0.15) {
        this.headPhase = livePhase;
        this.history.splice(1, 0, { x, y, z, phase: livePhase, amp: currentAmp });
        if (this.history.length > MAX_POINTS) this.history.pop();
      }
    }

    // Chapter exit: the whole wave is drawn into its own head (the portal) and shrinks to a point.
    if (this.absorbPull > 0) {
      const k = Math.min(1, this.absorbPull);
      for (let i = 1; i < this.history.length; i++) {
        const s = this.history[i];
        s.x += (x - s.x) * k;
        s.y += (y - s.y) * k;
        s.z += (z - s.z) * k;
      }
    }
    const absorb = this.absorbScale;
    this.headGroup.scale.setScalar(absorb);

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
      mat.opacity =
        (1.0 - pulsePhase * 0.72) * (a === 0 ? 0.94 : a === 1 ? 0.76 : 0.52) * this.opacityScale;
    }

    // Build unbroken, prominent dual-strand sine ribbons + subtle probability envelope
    for (let i = 0; i < MAX_POINTS; i++) {
      const sample = this.history[Math.min(i, this.history.length - 1)];
      // Smooth tangent over a ±3 sample window so sharp crest/trough turns NEVER kink the sine ribbon!
      const prev = this.history[Math.max(0, i - 3)];
      const next = this.history[Math.min(i + 3, this.history.length - 1)];

      let tx = Math.max(0.25, prev.x - next.x);
      let ty = (prev.y - next.y) * 0.72;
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
      // Emerge cleanly from focal point (i = 0..4), sustain prominent wave cycles along most of the tail, taper smoothly at end
      const headRamp = Math.sin(Math.min(1, i / 3.8) * (Math.PI * 0.5));
      const tailFade = Math.min(1, t / 0.28);
      const tailTaper = Math.pow(t, 0.36) * tailFade;
      const waveAmp = sample.amp * headRamp * tailTaper * absorb;

      // Calm, hypnotic wave oscillation along the frozen world-integrated phase (zero tearing at 60 FPS!)
      const sVal = this.phaseSign * Math.sin(sample.phase - time * 5.8);

      // 1. Subtle |psi|^2 Probability Envelope (stays visually light)
      const envHalf = (waveAmp + 0.16 * absorb) * (0.4 + 0.6 * headRamp) * tailFade;
      const idx = i * 6;
      this.envelopePos[idx] = sample.x + nx * envHalf;
      this.envelopePos[idx + 1] = sample.y + ny * envHalf;
      this.envelopePos[idx + 2] = sample.z - 0.02;
      this.envelopePos[idx + 3] = sample.x - nx * envHalf;
      this.envelopePos[idx + 4] = sample.y - ny * envHalf;
      this.envelopePos[idx + 5] = sample.z - 0.02;

      // 2. Primary Carrier Sine Strand (sleek, high-contrast gold crest)
      const priCenter = sVal * waveAmp;
      const priHalf = (0.088 * t + 0.028) * tailFade * (0.35 + 0.65 * absorb);
      this.primaryPos[idx] = sample.x + nx * (priCenter + priHalf);
      this.primaryPos[idx + 1] = sample.y + ny * (priCenter + priHalf);
      this.primaryPos[idx + 2] = sample.z + 0.03;
      this.primaryPos[idx + 3] = sample.x + nx * (priCenter - priHalf);
      this.primaryPos[idx + 4] = sample.y + ny * (priCenter - priHalf);
      this.primaryPos[idx + 5] = sample.z + 0.03;

      // 3. Counter-phased Harmonic Companion Strand (pi-shifted cyan E/B wave)
      const harCenter = -sVal * waveAmp * 0.92;
      const harHalf = (0.068 * t + 0.022) * tailFade * (0.35 + 0.65 * absorb);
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
