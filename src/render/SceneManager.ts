import * as THREE from 'three';
import type {
  CompiledChapter,
  EraId,
  GhostSample,
  HeroState,
  LevelItem,
  SimEvent
} from '../core/types';
import { CORRIDOR_LANE_WIDTH, getItemY } from '../core/PhysicsEngine';
import type { SpectrumData } from '../audio/SynthEngine';
import { SKY_FRAGMENT, SKY_VERTEX } from './shaders/skyBackdrop.glsl';
import { PostPipeline } from './PostPipeline';
import { EnvironmentFactory } from './EnvironmentFactory';
import { getEraTextures } from './EraTextures';
import { ParticleSystem } from './ParticleSystem';
import { WaveRibbon } from './WaveRibbon';
import { VeilIris } from './VeilIris';
import { RetinaAperture } from './RetinaAperture';

type FadeMat = THREE.Material & { opacity: number };

/** Ch IV twin_cue glyph on the twin's plane. */
interface CueFx {
  glyph: THREE.Mesh;
  glyphMat: THREE.MeshBasicMaterial;
  lineMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  wasTriggered: boolean;
  flashStart: number | null;
}

interface ItemVisual {
  item: LevelItem;
  mesh: THREE.Object3D;
  solidMat?: THREE.Material & { opacity?: number; transparent?: boolean };
  mirrorMesh?: THREE.Object3D;
  /** Single shared material of the under-glass reflection (Ch IV), faded while the Echo Twin is active. */
  mirrorMat?: THREE.MeshBasicMaterial;
  mirrorBaseOpacity: number;
  baseY: number;
  /** -1 for twin-space items (mirror 'bottom'): authored y grows DOWN in world space. */
  ySign: 1 | -1;
  /** hiddenUntilNear: every material of the item with its authored opacity. */
  fadeMats?: FadeMat[];
  fadeBase?: number[];
  iris?: RetinaAperture;
  cue?: CueFx;
  /** Gates: where/how the hero passes through it (portal-pass FX + chapter-exit fly-in target). */
  portal?: PortalInfo;
  /** Gates: the ring/doorway sub-groups (origin = ring centre) that flare, pop and collapse on a pass. */
  doorways?: THREE.Object3D[];
  /** Seconds since the hero passed through this portal (-1 = idle). */
  passAge: number;
}

/** Portal frame of a gate, in world space. */
interface PortalInfo {
  x: number;
  y: number;
  z: number;
  /** Aperture radius (vertical semi-axis). */
  r: number;
  /** Rotation about Y of the portal plane (the doorway's own orientation). */
  rotY: number;
  /** Horizontal squash of the ring in its own plane (doorways are drawn 0.78 wide). */
  sx: number;
  color: number;
  /** Ch IV mirror exit portal: the rose half under the glass (centred at y = -this.y). */
  twinColor?: number;
}

interface WavePulseFx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  kind: 'ripple' | 'collapse_ring' | 'beam_flash' | 'portal_ring' | 'portal_disc';
  /** Horizontal squash (portal rings follow the 0.78-wide doorway ellipse). */
  sx: number;
}

/** Gate colours (also the colour of each portal's pass flare). */
const GATE_COLORS: Record<string, number> = {
  double_slit: 0x5ef2ff,
  observer_gate: 0xffd24c,
  trace_b: 0xc078ff,
  trace_a: 0x44ff99,
  invert_y: 0x33ddff,
  restore_y: 0xffd24c,
  z_fold: 0x00f0ff,
  z_unfold: 0xff8833,
  mirror_sync: 0xffb84d,
  mirror_end: 0x5ef2ff,
  twin_shift: 0xffc84a,
  overclock: 0xff8833,
  normal_clock: 0x88ffaa,
  rift_auto: 0xffffff,
  chapter_aperture: 0xffffff
};

function smooth01(t: number): number {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/** Chapter-exit fly-in / release phases. */
const EXIT_NONE = 0;
const EXIT_FLYING = 1;
const EXIT_RELEASED = 2;

const INTERFERENCE_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const INTERFERENCE_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uBass;
uniform float uAspect;

void main() {
  // Calm physical two-source wave interference radiating from the two slits on the left edge (x = 0)
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  vec2 slit1 = vec2(0.0, 0.34);
  vec2 slit2 = vec2(0.0, 0.66);

  float d1 = length(p - slit1);
  float d2 = length(p - slit2);

  // Two coherent radial waves interfering constructively and destructively across the chamber
  float k = 15.5;
  float w = uTime * 3.8;
  float wave1 = cos(d1 * k - w);
  float wave2 = cos(d2 * k - w);
  float sum = 0.5 * (wave1 + wave2); // [-1, 1]
  float intensity = sum * sum;       // |psi|^2 constructive fringes

  // Crisp subtle wavefront crests + smooth constructive bands
  float crest = smoothstep(0.55, 0.98, intensity);
  float envX = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
  float envY = smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
  float atten = 1.0 / (1.0 + vUv.x * 0.65);

  vec3 col = mix(vec3(0.24, 0.82, 0.94), vec3(1.0, 0.82, 0.32), crest * 0.45);
  float alpha = (intensity * 0.11 + crest * 0.06) * envX * envY * atten * (0.9 + uBass * 0.28);
  gl_FragColor = vec4(col, alpha);
}
`;

const TETHER_SEGS = 32;

const TETHER_VERTEX = /* glsl */ `
attribute float aT;
attribute float aSide;
varying float vT;
varying float vSide;
void main() {
  vT = aT;
  vSide = aSide;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Hero <-> Echo Twin resonance filament: crisp core + soft glow, sync shimmer, lead guiding pulses.
const TETHER_FRAGMENT = /* glsl */ `
precision highp float;
varying float vT;
varying float vSide;
uniform vec3 uColor;
uniform float uTime;
uniform float uOpacity;
uniform float uShimmer;
uniform float uFlow;
uniform float uElastic;
void main() {
  float d = abs(vSide);
  float core = exp(-d * d * 55.0);
  float glow = exp(-d * d * 5.0) * 0.32;
  float shimmer = uShimmer * (0.5 + 0.5 * sin(vT * 42.0 - uTime * 15.0));
  // Lead: bright pulses travel from the twin (t = 1) up to the hero (t = 0) — it is guiding you.
  float flow = uFlow * pow(0.5 + 0.5 * sin(vT * 13.0 + uTime * 9.0), 6.0);
  // Echo: soft elastic beading along the stretched filament.
  float bead = uElastic * pow(0.5 + 0.5 * sin(vT * 22.0 - uTime * 4.0), 4.0) * 0.45;
  float ends = smoothstep(0.0, 0.1, vT) * smoothstep(1.0, 0.9, vT);
  float a = (core * (0.7 + 0.55 * shimmer + 0.9 * flow + bead) + glow * (0.55 + 0.9 * shimmer + 0.6 * flow)) * uOpacity * ends;
  gl_FragColor = vec4(uColor * (1.0 + 0.5 * shimmer + 0.7 * flow), a);
}
`;

function twinModeColor(delayBeats: number): number {
  // echo -> rose, lead -> white-gold, sync -> gold
  return delayBeats > 0 ? 0xff7eb6 : delayBeats < 0 ? 0xfff0c8 : 0xffc84a;
}

export class SceneManager {
  public renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private post: PostPipeline;
  private env: EnvironmentFactory;
  private particles: ParticleSystem;
  private waveRibbon: WaveRibbon;
  private veil: VeilIris;

  private skyMesh: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;

  // Hero: Particle Square + Shield + Light
  private heroGroup: THREE.Group;
  private heroBox: THREE.Mesh;
  private heroInner: THREE.Mesh;
  private heroWire: THREE.LineSegments;
  private heroLight: THREE.PointLight;
  private shieldMesh: THREE.Mesh;
  private heroRailGlow: THREE.Mesh;

  // Mirror Twin (Ch IV Retina)
  private mirrorGroup: THREE.Group;
  private mirrorBox: THREE.Mesh;
  private mirrorCore: THREE.Mesh;
  private mirrorWire: THREE.LineSegments;
  private mirrorHalo: THREE.Mesh;
  private mirrorTether: THREE.Mesh;
  private tetherMat: THREE.ShaderMaterial;
  private tetherPos: Float32Array;
  private twinRibbon: WaveRibbon;
  /** Elastic horizontal bend of the tether's control point (spring state). */
  private tetherBend = 0;
  private tetherBendVel = 0;
  private tetherShimmer = 0;
  private tetherFlow = 0;
  private tetherElastic = 0;
  private tetherColor = new THREE.Color(0xffc84a);
  private tetherTargetColor = new THREE.Color(0xffc84a);
  /** Who collapsed last (the survivor stays visible while the other fractures). */
  private collapseWho: 'hero' | 'twin' | null = null;

  // Epilogue Full-Circle 1974 Phosphor Pixel floating in infinite cosmos!
  private epiloguePixel: THREE.Group;

  // Best-run Ghost
  private ghostMesh: THREE.Mesh;

  private chapterGroup: THREE.Group;
  private waveFxGroup: THREE.Group;
  private wavePulses: WavePulseFx[] = [];
  private chamberInterferenceMat: THREE.ShaderMaterial | null = null;
  private visuals: ItemVisual[] = [];
  private visualById = new Map<number, ItemVisual>();
  private pulseRingGeom = new THREE.RingGeometry(0.84, 1.0, 40);
  private pulseBeamGeom = new THREE.PlaneGeometry(1.1, 6.4);
  // Portal-pass FX: a crisp thin shockwave ring and a soft flash disc (shared, never disposed per pulse)
  private portalRingGeom = new THREE.RingGeometry(0.9, 1.0, 64);
  private portalDiscGeom = new THREE.CircleGeometry(1.0, 48);

  /** prefers-reduced-motion: the portal FX keep their shakes / flashes gentle. */
  public reducedMotion = false;

  // Chapter exit: the hero is drawn into the final portal, then the portal releases a big burst.
  private exitState = EXIT_NONE;
  private exitU = 0;
  private exitAge = 0;
  private exitSpin = 0;
  private exitImplodeTimer = 0;
  private exitChargeRings = 0;
  private exitVisual: ItemVisual | null = null;
  private exitPortal: PortalInfo = { x: 0, y: 0, z: 0, r: 1.6, rotY: -Math.PI * 0.42, sx: 0.78, color: 0xffffff };
  private exitMirror = false;
  private exitAccent = 0xffffff;
  private exitFocus = 0;
  private exitFlare = 0;
  private exitFovPunch = 0;
  private exitFlarePos = new THREE.Vector3();
  private exitFlareTint = new THREE.Color();
  private heroLightBase = 0;
  private exitGlow: THREE.Group;
  private exitGlowHalo: THREE.MeshBasicMaterial;
  private exitGlowCore: THREE.MeshBasicMaterial;
  private exitTwinGlow: THREE.Group;
  private exitTwinGlowHalo: THREE.MeshBasicMaterial;
  private exitTwinGlowCore: THREE.MeshBasicMaterial;
  /** Small camera FOV kick on every portal pass (decays). */
  private portalFovPunch = 0;
  private lastTime = 0;
  // Ch III lock-in light pop targets (soft white-cyan, never blinding)
  private flareEmissive = new THREE.Color(0x9fe6ff);
  private flareWire = new THREE.Color(0xeafcff);
  private flareWhite = new THREE.Color(0xffffff);
  private ch3Trap: ReturnType<SceneManager['getCh3TrapAssets']> | null = null;
  /** Ch IV caustic splinter hazards ('caustic_knot'): neighbour keys, so fringes get a cracked link. */
  private causticKnotKeys = new Set<string>();
  private checkpointFlags: THREE.Mesh[] = [];

  private ambient: THREE.AmbientLight;
  private sunLight: THREE.DirectionalLight;

  private camPos = new THREE.Vector3(4, 3.8, 16);
  private camLook = new THREE.Vector3(4, 3.0, 0);
  private camTargetPos = new THREE.Vector3();
  private camTargetLook = new THREE.Vector3();
  private camDir = new THREE.Vector3();
  // Ch IV aperture: strongest camera focus / crossing flare this frame (see RetinaAperture)
  private irisFocus = 0;
  private irisFocusPos = new THREE.Vector3();
  private irisFlare = 0;
  private irisFlarePos = new THREE.Vector3();
  private irisFlareNdc = new THREE.Vector3();
  private corridorBlend = 0;
  private mirrorBlend = 0;
  private shake = 0;
  private flash = 0;
  private trailTimer = 0;

  public riftSplitX = 0.16;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.autoClear = false;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      240
    );
    this.post = new PostPipeline(this.renderer, window.innerWidth * dpr, window.innerHeight * dpr);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uEra: { value: 1 },
        uBass: { value: 0 },
        uChrono: { value: 0 },
        uQuantumRetro: { value: 0 },
        uEpilogue: { value: 0 }
      },
      depthWrite: false
    });
    this.skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(180, 105), this.skyMat);
    this.scene.add(this.skyMesh);

    this.ambient = new THREE.AmbientLight(0xffffff, 0.72);
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.3);
    this.sunLight.position.set(12, 24, 18);
    this.scene.add(this.ambient, this.sunLight);

    this.env = new EnvironmentFactory();
    this.particles = new ParticleSystem();
    this.waveRibbon = new WaveRibbon();
    this.veil = new VeilIris();
    this.chapterGroup = new THREE.Group();
    this.waveFxGroup = new THREE.Group();
    this.scene.add(
      this.env.group,
      this.particles.mesh,
      this.waveRibbon.group,
      this.veil.group,
      this.chapterGroup,
      this.waveFxGroup
    );

    // Particle Form Hero
    this.heroGroup = new THREE.Group();
    const boxGeom = new THREE.BoxGeometry(0.98, 0.98, 0.98);
    this.heroBox = new THREE.Mesh(
      boxGeom,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x44ff77,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.5
      })
    );
    this.heroInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.44, 1.02),
      new THREE.MeshBasicMaterial({ color: 0x04080c })
    );
    this.heroWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeom),
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
    this.heroLight = new THREE.PointLight(0x5ef2ff, 0, 16);
    this.heroLight.position.set(0, 0.5, 1.8);
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.84, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0x5ef2ff,
        wireframe: true,
        transparent: true,
        opacity: 0.45
      })
    );
    this.shieldMesh.visible = false;
    this.heroGroup.add(this.heroBox, this.heroInner, this.heroWire, this.heroLight, this.shieldMesh);
    this.scene.add(this.heroGroup);

    // Ch II Parallel Bus ground-rail contact anchor directly under hero (locks Z-depth visually!)
    this.heroRailGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.06, 1.3),
      new THREE.MeshBasicMaterial({
        color: 0xffd24c,
        transparent: true,
        opacity: 0.78
      })
    );
    this.heroRailGlow.visible = false;
    this.scene.add(this.heroRailGlow);

    // Mirror Twin (Biological Cortex reflection across the obsidian glass in Ch IV)
    this.mirrorGroup = new THREE.Group();
    const mirrorGeom = new THREE.BoxGeometry(0.96, 0.96, 0.96);
    this.mirrorBox = new THREE.Mesh(
      mirrorGeom,
      new THREE.MeshBasicMaterial({ color: 0xff70aa, transparent: true, opacity: 0.72 })
    );
    this.mirrorCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.46, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.85 })
    );
    this.mirrorWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(mirrorGeom),
      new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85 })
    );
    // Soft rose-gold aura: brightest in Lead mode (the twin is guiding you)
    this.mirrorHalo = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffb0c8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.mirrorHalo.position.z = -0.55;
    this.mirrorGroup.add(this.mirrorHalo, this.mirrorBox, this.mirrorCore, this.mirrorWire);
    this.mirrorGroup.visible = false;
    this.scene.add(this.mirrorGroup);

    // Echo Twin's Wave Form: a mirrored rose-gold ribbon under the glass keeps the duet visible in flight
    this.twinRibbon = new WaveRibbon({ mirrored: true, opacityScale: 0.85 });
    this.scene.add(this.twinRibbon.group);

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
    this.mirrorTether = new THREE.Mesh(tetherGeom, this.tetherMat);
    this.mirrorTether.frustumCulled = false;
    this.mirrorTether.visible = false;
    this.scene.add(this.mirrorTether);

    // Full-Circle Epilogue 1974 Phosphor Pixel in Infinite Cosmos!
    this.epiloguePixel = new THREE.Group();
    const epOuter = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      new THREE.MeshBasicMaterial({ color: 0x44ff77 })
    );
    const epInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.52, 1.18),
      new THREE.MeshBasicMaterial({ color: 0x030905 })
    );
    const epHalo = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.32, 36),
      new THREE.MeshBasicMaterial({
        color: 0x44ff77,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5
      })
    );
    this.epiloguePixel.add(epOuter, epInner, epHalo);
    this.epiloguePixel.visible = false;
    this.scene.add(this.epiloguePixel);

    this.ghostMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.92, 0.92),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0.26
      })
    );
    this.ghostMesh.visible = false;
    this.scene.add(this.ghostMesh);

    // Chapter-exit glow: the light the hero becomes as the final portal draws it in (hero + Ch IV twin).
    const makeGlow = (): { grp: THREE.Group; halo: THREE.MeshBasicMaterial; core: THREE.MeshBasicMaterial } => {
      const halo = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const core = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const grp = new THREE.Group();
      const haloMesh = new THREE.Mesh(this.portalDiscGeom, halo);
      const coreMesh = new THREE.Mesh(this.portalDiscGeom, core);
      coreMesh.scale.setScalar(0.34);
      coreMesh.position.z = 0.02;
      grp.add(haloMesh, coreMesh);
      grp.visible = false;
      this.scene.add(grp);
      return { grp, halo, core };
    };
    const g1 = makeGlow();
    this.exitGlow = g1.grp;
    this.exitGlowHalo = g1.halo;
    this.exitGlowCore = g1.core;
    const g2 = makeGlow();
    this.exitTwinGlow = g2.grp;
    this.exitTwinGlowHalo = g2.halo;
    this.exitTwinGlowCore = g2.core;
  }

  public resize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.post.resize(w * dpr, h * dpr);
  }

  public triggerFlash(amount = 0.85): void {
    this.flash = Math.max(this.flash, amount);
  }

  public addShake(amount: number): void {
    this.shake = Math.min(0.8, this.shake + amount);
  }

  public resetTrails(): void {
    for (const v of this.visuals) v.iris?.reset();
    this.waveRibbon.reset();
    this.twinRibbon.reset();
    this.collapseWho = null;
    this.tetherBend = 0;
    this.tetherBendVel = 0;
    this.particles.clear();
    this.clearWavePulses();
    this.clearPortalExit();
    this.corridorBlend = 0;
    this.mirrorBlend = 0;
  }

  public snapCamera(
    heroX: number,
    heroY: number,
    heroZ: number,
    visualEra: EraId,
    progress: number,
    inCorridor3D = false,
    mirrorActive = false
  ): void {
    this.corridorBlend = inCorridor3D ? 1 : 0;
    this.mirrorBlend = mirrorActive ? 1 : 0;
    if (inCorridor3D) {
      this.camPos.set(heroX - 6.8, heroY + 3.2, heroZ * 0.55);
      this.camLook.set(heroX + 11.0, 2.2, heroZ * 0.25);
    } else if (visualEra === 2) {
      const mode7 = Math.max(0, (progress - 0.78) / 0.22);
      const layerB = Math.max(0, Math.min(1, -heroZ / 4.4));
      this.camPos.set(
        heroX + 5.5 - mode7 * 3.6 - layerB * 0.6,
        3.8 + mode7 * 1.4 + layerB * 1.85,
        17.5 + layerB * 2.2 - mode7 * 2.0
      );
      this.camLook.set(heroX + 6.0 + mode7 * 2.4, 3.2 - layerB * 0.55, heroZ * 0.52);
    } else if (visualEra === 3) {
      this.camPos.set(heroX + 2.4, 4.6 + heroY * 0.2, 16.5);
      this.camLook.set(heroX + 6.8, 3.0 + heroY * 0.18, 0);
    } else if (visualEra === 4) {
      const mb = this.mirrorBlend;
      this.camPos.set(
        heroX + 4.8,
        (3.15 + heroY * 0.16) * (1 - mb) + (1.35 + heroY * 0.1) * mb,
        16.8 + mb * 1.6
      );
      this.camLook.set(heroX + 6.2, 2.35 * (1 - mb) + 0.45 * mb, 0);
    } else {
      this.camPos.set(heroX + 4.8, 3.8 + heroY * 0.15, 16.5);
      this.camLook.set(heroX + 6.0, 3.2, heroZ * 0.45);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private clearWavePulses(): void {
    for (const fx of this.wavePulses) {
      this.waveFxGroup.remove(fx.mesh);
      fx.mat.dispose();
    }
    this.wavePulses = [];
  }

  private spawnWavePulse(
    x: number,
    y: number,
    z: number,
    color: number,
    kind: WavePulseFx['kind'],
    duration: number,
    startScale: number,
    endScale: number,
    startOpacity: number,
    flat = false
  ): void {
    // Shared geometry (never disposed per pulse); only the tiny material is per-pulse.
    const geom = kind === 'beam_flash' ? this.pulseBeamGeom : this.pulseRingGeom;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: startOpacity,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z + (flat ? 0 : 0.12));
    if (flat) mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(startScale);
    this.waveFxGroup.add(mesh);
    this.wavePulses.push({
      mesh,
      mat,
      age: 0,
      duration,
      startScale,
      endScale,
      startOpacity,
      kind,
      sx: 1
    });
  }

  /**
   * Portal-pass FX pulse (additive): a shockwave ring or a flash disc lying in the plane rotated `rotY` about Y
   * (the doorway's own plane; 0 = facing the camera). Scales are radii; `delay` staggers rings in a burst.
   */
  private spawnPortalPulse(
    kind: 'portal_ring' | 'portal_disc',
    x: number,
    y: number,
    z: number,
    color: number,
    rotY: number,
    sx: number,
    duration: number,
    startScale: number,
    endScale: number,
    startOpacity: number,
    delay = 0
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(kind === 'portal_ring' ? this.portalRingGeom : this.portalDiscGeom, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.scale.set(startScale * sx, startScale, startScale);
    mesh.visible = delay <= 0;
    this.waveFxGroup.add(mesh);
    this.wavePulses.push({
      mesh,
      mat,
      age: -delay,
      duration,
      startScale,
      endScale,
      startOpacity,
      kind,
      sx
    });
  }

  private gateColor(item: LevelItem, era: EraId): number {
    if (era === 1) return 0xffffff;
    if (item.gateKind === 'twin_shift' || item.gateKind === 'mirror_sync') {
      return twinModeColor(item.twinDelay ?? (item.gateKind === 'mirror_sync' ? 1 : 0));
    }
    return GATE_COLORS[item.gateKind ?? 'chapter_aperture'] ?? 0xffffff;
  }

  /** World-space portal frame of a gate (mirrors the geometry choices in createItemVisual). */
  private portalInfo(item: LevelItem, era: EraId, mesh: THREE.Object3D): PortalInfo {
    const k = item.gateKind;
    const aperture = k === 'chapter_aperture';
    let y: number;
    let r: number;
    let rotY = era === 2 ? -Math.PI * 0.36 : -Math.PI * 0.42;
    let sx = 0.78;
    let color = this.gateColor(item, era);
    let twinColor: number | undefined;
    if (k === 'double_slit' || k === 'observer_gate') {
      const bottom = item.requireAperture ? item.y : k === 'double_slit' ? 0 : 0.45;
      const top = item.requireAperture ? item.y + item.h : k === 'double_slit' ? 6.2 : 5.95;
      y = (bottom + top) * 0.5;
      r = (top - bottom) * 0.46;
      sx = 0.6;
    } else if (k === 'z_unfold' && item.requireAperture) {
      // Ch III 3-lane corridor exit arch: spans Z, so its plane is Y/Z
      y = item.y + item.h * 0.5;
      r = item.h * 0.5;
      rotY = Math.PI / 2;
      sx = 1.25;
    } else {
      y = mesh.position.y;
      const ringTall = item.requireAperture
        ? Math.min(item.h * 0.96, aperture ? 4.2 : 2.85)
        : aperture
          ? 4.8
          : 3.2;
      r = ringTall * 0.42;
      if (era === 4 && aperture) {
        rotY = -Math.PI * 0.37;
        color = 0xffc84a;
        twinColor = 0xff9cc8;
      }
    }
    return { x: item.x + item.w * 0.5, y, z: mesh.position.z, r, rotY, sx, color, twinColor };
  }

  /** The shared "I went through something" FX at one portal centre (cy) for a body passing at bodyY. */
  private emitPortalPass(P: PortalInfo, cy: number, color: number, bodyY: number, bodyZ: number, sparks: number): void {
    // Shockwave in the portal's own plane + a brief surge across its field
    this.spawnPortalPulse('portal_ring', P.x, cy, P.z, color, P.rotY, P.sx, 0.5, P.r * 1.0, P.r * 2.7, 0.95);
    this.spawnPortalPulse('portal_ring', P.x, cy, P.z, 0xffffff, P.rotY, P.sx, 0.36, P.r * 0.9, P.r * 1.75, 0.65, 0.05);
    this.spawnPortalPulse('portal_disc', P.x, cy, P.z, color, P.rotY, P.sx, 0.3, P.r * 0.92, P.r * 1.06, 0.5);
    // Camera-facing ripple around the body, so the pass reads even where the doorway is seen edge-on
    this.spawnPortalPulse('portal_ring', P.x, bodyY, bodyZ + 0.15, color, 0, 1, 0.42, 0.45, 2.3, 0.55);
    // Sparks pulled through along the travel direction
    this.particles.spray(P.x + 0.15, bodyY, bodyZ, sparks, color, 12, 0.5, 0.15, 0.45);
    this.particles.spray(P.x + 0.15, bodyY, bodyZ, Math.round(sparks * 0.4), 0xffffff, 16, 0.3, 0.1, 0.3);
  }

  private portalPassFx(v: ItemVisual, era: EraId, hero: HeroState | undefined): void {
    const P = v.portal;
    if (!P) return;
    v.passAge = 0;
    const rm = this.reducedMotion;
    const bodyY = hero ? hero.y + 0.5 : P.y;
    const bodyZ = hero ? hero.z : P.z;
    this.emitPortalPass(P, P.y, P.color, bodyY, bodyZ, 24);
    // Ch IV duet: the twin goes through the rose reflection of the same portal under the glass.
    if (era === 4 && hero?.mirrorActive) {
      this.emitPortalPass(P, -P.y, 0xff9cc8, hero.mirrorY + 0.5, bodyZ, 16);
    }
    this.addShake(rm ? 0.03 : 0.08);
    this.triggerFlash(rm ? 0.05 : 0.14);
    if (!rm) this.portalFovPunch = Math.max(this.portalFovPunch, 3.2);
  }

  // ---- chapter exit: drawn into the final portal ------------------------------------------------

  /** Start drawing the hero (and the Ch IV twin) into the final portal. Returns the portal centre. */
  public beginPortalExit(item: LevelItem | null, hero: HeroState, visualEra: EraId): { x: number; y: number; z: number } {
    this.clearPortalExit();
    const v = item ? (this.visualById.get(item.id) ?? null) : null;
    const P = this.exitPortal;
    if (v?.portal) {
      Object.assign(P, v.portal);
    } else {
      P.x = hero.x + 1.1;
      P.y = hero.y + 0.5;
      P.z = hero.z;
      P.r = 1.6;
      P.rotY = -Math.PI * 0.42;
      P.sx = 0.78;
      P.color = 0xffffff;
      P.twinColor = undefined;
    }
    this.exitVisual = v;
    this.exitState = EXIT_FLYING;
    this.exitMirror = visualEra === 4 && hero.mirrorActive;
    this.exitAccent = P.color === 0xffffff ? this.getPalette(visualEra).accent : P.color;

    // Contact: the portal catches the light
    const rm = this.reducedMotion;
    this.spawnPortalPulse('portal_ring', P.x, P.y, P.z, this.exitAccent, P.rotY, P.sx, 0.45, P.r, P.r * 2.0, 0.8);
    this.spawnPortalPulse('portal_disc', P.x, P.y, P.z, this.exitAccent, P.rotY, P.sx, 0.35, P.r * 0.95, P.r * 1.05, 0.45);
    if (this.exitMirror) {
      const tc = P.twinColor ?? 0xff9cc8;
      this.spawnPortalPulse('portal_ring', P.x, -P.y, P.z, tc, P.rotY, P.sx, 0.45, P.r, P.r * 2.0, 0.7);
      this.spawnPortalPulse('portal_disc', P.x, -P.y, P.z, tc, P.rotY, P.sx, 0.35, P.r * 0.95, P.r * 1.05, 0.4);
    }
    this.triggerFlash(rm ? 0.06 : 0.18);
    this.addShake(rm ? 0.03 : 0.1);
    return { x: P.x, y: P.y, z: P.z };
  }

  /** Fly-in progress (0..1), driven by main.ts while it moves the hero into the portal. */
  public setPortalExitProgress(u: number): void {
    if (this.exitState === EXIT_FLYING) this.exitU = Math.max(0, Math.min(1, u));
  }

  /** The hero is in: the portal releases the big burst and collapses. */
  public releasePortalExit(): void {
    if (this.exitState !== EXIT_FLYING) return;
    this.exitState = EXIT_RELEASED;
    this.exitAge = 0;
    this.exitU = 1;
    const P = this.exitPortal;
    const rm = this.reducedMotion;
    this.emitExitBurst(P.y, this.exitAccent, 1);
    if (this.exitMirror) this.emitExitBurst(-P.y, P.twinColor ?? 0xff9cc8, 0.7);
    this.triggerFlash(rm ? 0.3 : 0.8);
    this.addShake(rm ? 0.06 : 0.45);
    this.exitFlare = rm ? 0.45 : 1.0;
    this.exitFlarePos.set(P.x, this.exitMirror ? 0 : P.y, P.z);
    this.exitFlareTint.setHex(this.exitAccent).lerp(this.flareWhite, 0.35);
    if (!rm) this.exitFovPunch = 7;
  }

  private emitExitBurst(cy: number, color: number, k: number): void {
    const P = this.exitPortal;
    const r = P.r;
    // Shockwaves in the portal's plane (staggered), then camera-facing ones that sweep the whole frame
    this.spawnPortalPulse('portal_ring', P.x, cy, P.z, color, P.rotY, P.sx, 1.0, r, r * 9, 0.95);
    this.spawnPortalPulse('portal_ring', P.x, cy, P.z, 0xffffff, P.rotY, P.sx, 0.75, r * 0.8, r * 6, 0.8, 0.06);
    this.spawnPortalPulse('portal_ring', P.x, cy, P.z, color, P.rotY, P.sx, 1.3, r, r * 13, 0.6, 0.16);
    this.spawnPortalPulse('portal_disc', P.x, cy, P.z, color, P.rotY, P.sx, 0.5, r * 0.9, r * 1.5, 0.85);
    this.spawnPortalPulse('portal_ring', P.x, cy, P.z + 0.3, color, 0, 1, 1.1, 0.6, 15 * k, 0.85);
    this.spawnPortalPulse('portal_ring', P.x, cy, P.z + 0.3, 0xffffff, 0, 1, 0.6, 0.4, 8 * k, 0.7, 0.04);
    // Bloom: a soft accent disc and a white-hot core
    this.spawnPortalPulse('portal_disc', P.x, cy, P.z + 0.35, color, 0, 1, 0.55, 0.5, 4.5 * k, 0.75);
    this.spawnPortalPulse('portal_disc', P.x, cy, P.z + 0.4, 0xffffff, 0, 1, 0.3, 0.3, 1.8 * k, 0.75);
    this.particles.burst(P.x, cy, P.z, Math.round(64 * k), color, 15, 0.26, 1.0);
    this.particles.burst(P.x, cy, P.z, Math.round(30 * k), 0xffffff, 10, 0.18, 0.8);
    // The release streams on through the portal, along the direction of travel
    this.particles.spray(P.x + 0.2, cy, P.z, Math.round(40 * k), color, 20, r * 0.8, 0.2, 0.8);
  }

  private clearPortalExit(): void {
    if (this.exitVisual?.doorways) for (const d of this.exitVisual.doorways) d.scale.setScalar(1);
    this.exitVisual = null;
    this.exitState = EXIT_NONE;
    this.exitU = 0;
    this.exitAge = 0;
    this.exitSpin = 0;
    this.exitImplodeTimer = 0;
    this.exitChargeRings = 0;
    this.exitFocus = 0;
    this.exitFlare = 0;
    this.exitFovPunch = 0;
    this.exitMirror = false;
    this.exitGlow.visible = false;
    this.exitTwinGlow.visible = false;
    this.heroLight.intensity = this.heroLightBase;
    this.waveRibbon.absorbScale = 1;
    this.waveRibbon.absorbPull = 0;
    this.twinRibbon.absorbScale = 1;
    this.twinRibbon.absorbPull = 0;
  }

  /** Hero (and twin) size while being drawn in (1 = normal). */
  private exitShrink(): number {
    if (this.exitState === EXIT_FLYING) return 1 - 0.94 * smooth01((this.exitU - 0.12) / 0.88);
    return this.exitState === EXIT_RELEASED ? 0 : 1;
  }

  /** Scale of the exit portal's rings: charging while the hero is drawn in, then flare and collapse. */
  private exitDoorScale(time: number): number {
    if (this.exitState === EXIT_FLYING) {
      const u = this.exitU;
      return 1 + 0.12 * u + 0.035 * Math.sin(time * 38) * u;
    }
    const b = this.exitAge;
    if (b < 0.09) return 1.12 + 0.5 * (b / 0.09);
    return Math.max(0.001, 1.62 * (1 - smooth01((b - 0.09) / 0.5)));
  }

  private updatePortalExit(dt: number, time: number, hero: HeroState): void {
    if (this.exitState === EXIT_NONE) return;
    const P = this.exitPortal;
    const twinCol = P.twinColor ?? 0xff9cc8;
    const hx = hero.x + 0.5;
    const hy = hero.y + 0.5;
    if (this.exitState === EXIT_FLYING) {
      const u = this.exitU;
      this.exitFocus = Math.min(1, this.exitFocus + dt / 0.6);
      this.exitSpin += dt * (3 + 22 * u * u);
      const shrink = this.exitShrink();
      const pull = Math.min(1, dt * (2 + 16 * u));
      this.waveRibbon.absorbScale = shrink;
      this.waveRibbon.absorbPull = pull;
      this.twinRibbon.absorbScale = shrink;
      this.twinRibbon.absorbPull = pull;

      // Light drawn into the portal from all around
      this.exitImplodeTimer += dt;
      while (this.exitImplodeTimer >= 0.035) {
        this.exitImplodeTimer -= 0.035;
        this.particles.implode(P.x, P.y, P.z + 0.2, 2, this.exitAccent, P.r * 2.2, 0.14, 0.38);
        if (this.exitMirror) this.particles.implode(P.x, -P.y, P.z + 0.2, 1, twinCol, P.r * 2.2, 0.13, 0.38);
      }
      // Three rings contracting into the aperture over the fly-in
      const want = Math.min(3, Math.floor(u * 3) + 1);
      while (this.exitChargeRings < want) {
        this.exitChargeRings++;
        this.spawnPortalPulse('portal_ring', P.x, P.y, P.z, this.exitAccent, P.rotY, P.sx, 0.45, P.r * 2.6, P.r * 0.85, 0.75);
        if (this.exitMirror) {
          this.spawnPortalPulse('portal_ring', P.x, -P.y, P.z, twinCol, P.rotY, P.sx, 0.45, P.r * 2.6, P.r * 0.85, 0.6);
        }
      }

      // The hero becomes a point of light
      const g = smooth01(u / 0.85);
      const flick = 0.07 * Math.sin(time * 31) * g;
      this.exitGlow.visible = true;
      this.exitGlow.position.set(hx, hy, hero.z + 0.6);
      this.exitGlow.scale.setScalar(0.45 + 0.85 * g + flick);
      this.exitGlowHalo.color.setHex(this.exitAccent);
      this.exitGlowHalo.opacity = 0.16 + 0.5 * g;
      this.exitGlowCore.opacity = 0.3 + 0.7 * g;
      this.heroLight.intensity = this.heroLightBase + 7 * g;
      this.exitTwinGlow.visible = this.exitMirror;
      if (this.exitMirror) {
        this.exitTwinGlow.position.set(hx, hero.mirrorY + 0.5, hero.z + 0.6);
        this.exitTwinGlow.scale.setScalar(0.45 + 0.8 * g + flick);
        this.exitTwinGlowHalo.color.setHex(twinCol);
        this.exitTwinGlowHalo.opacity = 0.14 + 0.45 * g;
        this.exitTwinGlowCore.opacity = 0.25 + 0.65 * g;
      }
    } else {
      this.exitAge += dt;
      const b = this.exitAge;
      // The point of light blooms out with the release, then is gone
      const f = Math.max(0, 1 - b / 0.35);
      this.exitGlow.visible = f > 0;
      this.exitGlow.scale.setScalar(1.6 + 7 * b);
      this.exitGlowHalo.opacity = 0.66 * f;
      this.exitGlowCore.opacity = f;
      this.exitTwinGlow.visible = this.exitMirror && f > 0;
      this.exitTwinGlow.scale.setScalar(1.5 + 6 * b);
      this.exitTwinGlowHalo.opacity = 0.6 * f;
      this.exitTwinGlowCore.opacity = 0.9 * f;
      this.heroLight.intensity = this.heroLightBase + 7 * Math.max(0, 1 - b / 0.5);
      this.waveRibbon.absorbScale = 0;
      this.twinRibbon.absorbScale = 0;
    }
    this.exitFlare = Math.max(0, this.exitFlare - dt * 1.1);
    this.exitFovPunch *= Math.exp(-dt * 3.2);
  }

  public clearCheckpoints(): void {
    for (const f of this.checkpointFlags) this.scene.remove(f);
    this.checkpointFlags = [];
  }

  public addCheckpointMarker(x: number, y: number, z: number): void {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: 0x44ff88 })
    );
    m.position.set(x + 0.5, y + 0.6, z);
    this.scene.add(m);
    this.checkpointFlags.push(m);
  }

  public popCheckpointMarker(): void {
    const last = this.checkpointFlags.pop();
    if (last) this.scene.remove(last);
  }

  public buildChapter(chapter: CompiledChapter, visualEra: EraId): void {
    while (this.chapterGroup.children.length > 0) {
      this.chapterGroup.remove(this.chapterGroup.children[0]);
    }
    this.visuals = [];
    this.visualById.clear();
    this.waveRibbon.reset();
    this.twinRibbon.reset();
    this.clearPortalExit();
    this.collapseWho = null;
    this.particles.clear();
    this.clearWavePulses();
    this.corridorBlend = 0;
    this.mirrorBlend = 0;
    this.chamberInterferenceMat = null;

    const pal = this.getPalette(visualEra);
    const tex = getEraTextures();

    // Ch II Double-Slit Chamber: calm low-luminance two-source interference backdrop behind the play line
    if (visualEra === 2) {
      const slitGate = chapter.items.find((i) => i.kind === 'gate' && i.gateKind === 'double_slit');
      const detGate = chapter.items.find((i) => i.kind === 'gate' && i.gateKind === 'observer_gate');
      if (slitGate && detGate && detGate.x > slitGate.x + 8) {
        const spanW = detGate.x - slitGate.x;
        const spanH = 8.4;
        this.chamberInterferenceMat = new THREE.ShaderMaterial({
          vertexShader: INTERFERENCE_VERTEX,
          fragmentShader: INTERFERENCE_FRAGMENT,
          uniforms: {
            uTime: { value: 0 },
            uBass: { value: 0 },
            uAspect: { value: spanW / spanH }
          },
          transparent: true,
          depthWrite: false
        });
        const backdrop = new THREE.Mesh(
          new THREE.PlaneGeometry(spanW, spanH),
          this.chamberInterferenceMat
        );
        backdrop.position.set(slitGate.x + spanW * 0.5, spanH * 0.5, -2.6);
        this.chapterGroup.add(backdrop);
      }
    }

    this.causticKnotKeys.clear();
    for (const item of chapter.items) {
      if (item.kind === 'hazard' && item.visualStyle === 'caustic_knot') this.causticKnotKeys.add(this.causticKnotKey(item, item.x));
    }
    for (const item of chapter.items) {
      const zPos = item.busLayer === 'b' || item.gateKind === 'trace_a' ? -4.4 : 0;
      const built = this.createItemVisual(item, visualEra, pal, tex, zPos);
      if (!built) continue;
      this.chapterGroup.add(built.mesh);
      const twinSpace =
        item.mirror === 'bottom' &&
        (item.kind === 'hazard' || item.kind === 'qualia' || item.kind === 'substrate');

      // Ch IV Retina: faint reflections of the hero's world under the obsidian glass.
      // Twin-space items are NOT reflected (they live under the glass for real).
      let mirrorMesh: THREE.Object3D | undefined;
      let mirrorMat: THREE.MeshBasicMaterial | undefined;
      let mirrorBaseOpacity = 0;
      if (
        visualEra === 4 &&
        !twinSpace &&
        (item.kind === 'substrate' || item.kind === 'hazard')
      ) {
        // Neutral warm amber (never the twin's rose/magenta danger colour) so reflections never read as twin hazards.
        mirrorBaseOpacity = item.kind === 'substrate' ? 0.16 : 0.1;
        mirrorMat = new THREE.MeshBasicMaterial({
          color: item.kind === 'substrate' ? 0xffb84d : 0xc8874a,
          transparent: true,
          opacity: mirrorBaseOpacity,
          depthWrite: false
        });
        mirrorMesh = built.mesh.clone();
        mirrorMesh.position.y = -built.mesh.position.y;
        mirrorMesh.scale.y = -built.mesh.scale.y;
        const mm = mirrorMat;
        mirrorMesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) (child as THREE.Mesh).material = mm;
          else if ((child as THREE.LineSegments).isLineSegments) child.visible = false;
        });
        this.chapterGroup.add(mirrorMesh);
      }

      const v: ItemVisual = {
        item,
        mesh: built.mesh,
        solidMat: built.solidMat,
        mirrorMesh,
        mirrorMat,
        mirrorBaseOpacity,
        baseY: built.mesh.position.y,
        ySign: twinSpace ? -1 : 1,
        iris: built.mesh.userData.irisFx as RetinaAperture | undefined,
        cue: built.mesh.userData.cueFx as CueFx | undefined,
        passAge: -1
      };
      if (item.kind === 'gate') {
        v.portal = this.portalInfo(item, visualEra, built.mesh);
        const doors: THREE.Object3D[] = [];
        built.mesh.traverse((o) => {
          if (o.userData.isDoorway) doors.push(o);
        });
        v.doorways = doors;
      }

      // hiddenUntilNear: collect every material once (iris gates fade through their own uniforms)
      if (item.hiddenUntilNear && !v.iris) {
        const mats = new Set<FadeMat>();
        built.mesh.traverse((o) => {
          const m = (o as THREE.Mesh).material as FadeMat | FadeMat[] | undefined;
          if (!m) return;
          for (const mm of Array.isArray(m) ? m : [m]) {
            if (typeof mm.opacity === 'number') mats.add(mm);
          }
        });
        v.fadeMats = [...mats];
        v.fadeBase = v.fadeMats.map((m) => m.opacity);
        for (const m of v.fadeMats) m.transparent = true;
      }

      this.visuals.push(v);
      this.visualById.set(item.id, v);
    }

    this.ambient.intensity = visualEra === 1 ? 1.0 : visualEra >= 4 ? 0.58 : 0.8;
    this.sunLight.intensity = visualEra === 1 ? 0.2 : visualEra >= 4 ? 1.5 : 1.1;
    this.heroLight.intensity = visualEra >= 4 ? 4.0 : 0.0;
    this.heroLightBase = this.heroLight.intensity;
    // Warm gold key light in the 2024 Retina (a cyan highlight on the obsidian glass read as a stray object)
    this.heroLight.color.setHex(visualEra === 4 ? 0xffc870 : 0x5ef2ff);
    this.styleHero(visualEra);
  }

  private getPalette(era: EraId) {
    switch (era) {
      case 1:
        return { sub: 0xffffff, edge: 0xffffff, haz: 0xffffff, accent: 0xffffff };
      case 2:
        return { sub: 0x16424c, edge: 0xffd24c, haz: 0xff4b5c, accent: 0x38f2d4 };
      case 3:
        return { sub: 0x221c4a, edge: 0x00e5ff, haz: 0xff3b7d, accent: 0x00e5ff };
      case 4:
        return { sub: 0x111022, edge: 0xffb84d, haz: 0xff3377, accent: 0xffb84d };
      case 5:
        return { sub: 0x0e162a, edge: 0x5ef2ff, haz: 0xff4488, accent: 0x5ef2ff };
      case 6:
        return { sub: 0x121626, edge: 0xffffff, haz: 0xff4488, accent: 0x5ef2ff };
    }
  }

  private styleHero(era: EraId): void {
    const mat = this.heroBox.material as THREE.MeshStandardMaterial;
    const inner = this.heroInner.material as THREE.MeshBasicMaterial;
    const wire = this.heroWire.material as THREE.LineBasicMaterial;
    if (era === 1) {
      mat.color.setHex(0xffffff);
      mat.emissive.setHex(0xffffff);
      mat.emissiveIntensity = 1.0;
      inner.color.setHex(0x000000);
      wire.color.setHex(0xffffff);
    } else if (era === 2) {
      mat.color.setHex(0xffd24c);
      mat.emissive.setHex(0xffa800);
      mat.emissiveIntensity = 0.5;
      inner.color.setHex(0x0c242a);
      wire.color.setHex(0xffffff);
    } else if (era === 3) {
      mat.color.setHex(0x00e5ff);
      mat.emissive.setHex(0x0099dd);
      mat.emissiveIntensity = 0.65;
      inner.color.setHex(0x140d34);
      wire.color.setHex(0xffffff);
    } else if (era === 4) {
      mat.color.setHex(0x180e24);
      mat.emissive.setHex(0xffb84d);
      mat.emissiveIntensity = 1.25;
      inner.color.setHex(0xffffff);
      wire.color.setHex(0xffd24c);
    } else if (era === 5) {
      mat.color.setHex(0x0a182c);
      mat.emissive.setHex(0x5ef2ff);
      mat.emissiveIntensity = 1.45;
      inner.color.setHex(0xffffff);
      wire.color.setHex(0x90f8ff);
    } else {
      mat.color.setHex(0xffffff);
      mat.emissive.setHex(0x70f8ff);
      mat.emissiveIntensity = 1.4;
      inner.color.setHex(0x080c16);
      wire.color.setHex(0xffffff);
    }
  }

  private createItemVisual(
    item: LevelItem,
    era: EraId,
    pal: ReturnType<SceneManager['getPalette']>,
    tex: ReturnType<typeof getEraTextures>,
    zPos: number
  ): { mesh: THREE.Object3D; solidMat?: THREE.Material & { opacity?: number; transparent?: boolean } } | null {
    const cx = item.x + item.w * 0.5;
    const cy = item.y + item.h * 0.5;
    const depth =
      item.visualStyle === 'z_riser'
        ? 1.4
        : era === 1
          ? 0.5
          : era === 2
            ? 0.9
            : 1.25;

    if (item.kind === 'substrate') {
      const grp = new THREE.Group();
      const geom = new THREE.BoxGeometry(item.w, item.h, depth);
      const isRetro = item.realityMask === 'retro';
      const isCosmic = item.realityMask === 'cosmic';
      // Ch IV twin-space lens (mirror 'bottom'): lives under the glass for real, in the twin's rose palette.
      const twinLens = era === 4 && item.mirror === 'bottom';

      let mat: THREE.Material & { opacity?: number; transparent?: boolean };
      if (era === 1) {
        mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      } else if (era === 2 && !isRetro && !isCosmic) {
        if (item.visualStyle === 'transistor_lock') {
          // Bespoke Closed Transistor Gate (copper barrier with locked vertical ribs)
          mat = new THREE.MeshStandardMaterial({
            color: 0x3b2416,
            emissive: 0x6b3a16,
            emissiveIntensity: 0.42,
            roughness: 0.42,
            metalness: 0.48,
            transparent: true,
            opacity: 1
          });
        } else if (item.visualStyle === 'interference_fringe') {
          // Bespoke Double-Slit Interference Fringe baffle (calm dark matte silicon + luminous aperture lip)
          mat = new THREE.MeshStandardMaterial({
            color: 0x0b1c26,
            emissive: 0x0d2d3c,
            emissiveIntensity: 0.48,
            roughness: 0.65,
            metalness: 0.25,
            transparent: true,
            opacity: 1
          });
        } else if (item.visualStyle === 'destructive_node') {
          // Bespoke Central Destructive Interference Node (dark phase-cancellation core)
          mat = new THREE.MeshStandardMaterial({
            color: 0x09111d,
            emissive: 0x1b1c46,
            emissiveIntensity: 0.55,
            roughness: 0.5,
            metalness: 0.3,
            transparent: true,
            opacity: 1
          });
        } else {
          mat = new THREE.MeshStandardMaterial({
            map: item.busLayer === 'b' ? tex.pcbTraceB : tex.pcbTraceA,
            emissive:
              item.busLayer === 'b'
                ? 0x351a66
                : item.visualStyle === 'z_riser'
                  ? 0x1e3838
                  : 0x0d3034,
            emissiveIntensity: item.visualStyle === 'z_riser' ? 0.58 : 0.45,
            roughness: 0.5,
            metalness: 0.2,
            transparent: true,
            opacity: 1
          });
        }
      } else if (era === 3 && !isRetro && !isCosmic) {
        mat = new THREE.MeshStandardMaterial({
          map: tex.polyPanel,
          emissive: 0x162458,
          emissiveIntensity: 0.5,
          flatShading: true,
          transparent: Boolean(item.observerMaterialize),
          opacity: item.observerMaterialize ? 0.08 : 1.0
        });
      } else if (twinLens) {
        mat = new THREE.MeshStandardMaterial({
          color: 0x1a0a1e,
          emissive: 0x4a0c40,
          emissiveIntensity: 0.62,
          roughness: 0.18,
          metalness: 0.8
        });
      } else {
        const col = isRetro ? 0x44ff77 : isCosmic ? 0x00e5ff : pal.sub;
        mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: isRetro ? 0x22cc55 : isCosmic ? 0x00aaff : pal.edge,
          emissiveIntensity: isRetro || isCosmic ? 0.8 : era >= 4 ? 0.25 : 0.1,
          roughness: era >= 4 ? 0.18 : 0.6,
          metalness: era >= 4 ? 0.8 : 0.15,
          transparent: isRetro || isCosmic || Boolean(item.observerMaterialize),
          opacity: item.observerMaterialize ? 0.08 : 1.0
        });
      }
      grp.add(new THREE.Mesh(geom, mat));

      // Bespoke architectural details for Chapter II signature substrates
      if (era === 2 && item.visualStyle === 'transistor_lock') {
        const ribMat = new THREE.MeshBasicMaterial({
          color: 0xffb84d,
          transparent: true,
          opacity: 0.72
        });
        for (const ox of [-item.w * 0.28, 0, item.w * 0.28]) {
          const rib = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, item.h - 0.3, depth + 0.08),
            ribMat
          );
          rib.position.x = ox;
          grp.add(rib);
        }
        const lockCapGeom = new THREE.BoxGeometry(item.w + 0.12, 0.22, depth + 0.12);
        const topCap = new THREE.Mesh(lockCapGeom, ribMat);
        topCap.position.y = item.h * 0.5 - 0.11;
        const botCap = new THREE.Mesh(lockCapGeom, ribMat);
        botCap.position.y = -item.h * 0.5 + 0.11;
        grp.add(topCap, botCap);
      } else if (era === 2 && item.visualStyle === 'interference_fringe') {
        // Luminous constructive fringe lip facing the open wave channel
        const isLower = item.y < 0.5;
        const lipY = isLower ? item.h * 0.5 - 0.08 : -item.h * 0.5 + 0.08;
        const lip = new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.08, 0.16, depth + 0.08),
          new THREE.MeshBasicMaterial({ color: 0x5ef2ff })
        );
        lip.position.y = lipY;
        const softBand = new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.04, 0.42, depth + 0.04),
          new THREE.MeshBasicMaterial({
            color: 0xffd24c,
            transparent: true,
            opacity: 0.22
          })
        );
        softBand.position.y = isLower ? lipY - 0.24 : lipY + 0.24;
        grp.add(lip, softBand);

        // Whisper-soft constructive interference light band inside the 4.0u opening
        if (isLower && item.openingHeight && item.openingHeight > 1.0) {
          const openH = item.openingHeight;
          const openCenterY = item.h * 0.5 + openH * 0.5;
          const openWash = new THREE.Mesh(
            new THREE.PlaneGeometry(item.w * 0.96, openH),
            new THREE.MeshBasicMaterial({
              color: 0x5ef2ff,
              transparent: true,
              opacity: 0.095,
              side: THREE.DoubleSide,
              depthWrite: false
            })
          );
          openWash.position.set(0, openCenterY, -0.05);
          grp.add(openWash);

          // Delicate horizontal bright constructive intensity ticks peaking at channel center
          const tickOffsets = [-openH * 0.26, 0, openH * 0.26];
          for (let ti = 0; ti < tickOffsets.length; ti++) {
            const isCenter = ti === 1;
            const tick = new THREE.Mesh(
              new THREE.PlaneGeometry(item.w * (isCenter ? 0.88 : 0.62), isCenter ? 0.07 : 0.045),
              new THREE.MeshBasicMaterial({
                color: isCenter ? 0xffd24c : 0x5ef2ff,
                transparent: true,
                opacity: isCenter ? 0.34 : 0.22,
                side: THREE.DoubleSide,
                depthWrite: false
              })
            );
            tick.position.set(0, openCenterY + tickOffsets[ti], 0.02);
            grp.add(tick);
          }
        }
      } else if (era === 2 && item.visualStyle === 'destructive_node') {
        // Calm phase-cancellation nodal band across the center of the destructive node
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.08, 0.1, depth + 0.08),
          new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: 0.85 })
        );
        grp.add(band);
      } else if (era === 3 && item.visualStyle === 'viewport_frame') {
        // Ch III Phase 3.4 Receding 1998 Viewport Frame: crisp cyan aperture lip + translucent glass viewport sheen
        const isLower = item.y < 0.5;
        const lipY = isLower ? item.h * 0.5 - 0.09 : -item.h * 0.5 + 0.09;
        const lip = new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.12, 0.18, depth + 0.14),
          new THREE.MeshBasicMaterial({ color: 0x00e5ff })
        );
        lip.position.y = lipY;
        const bezel = new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.06, 0.36, depth + 0.06),
          new THREE.MeshBasicMaterial({ color: 0x4b42a8, transparent: true, opacity: 0.42 })
        );
        bezel.position.y = isLower ? lipY - 0.24 : lipY + 0.24;
        grp.add(lip, bezel);

        if (isLower && item.openingHeight && item.openingHeight > 1.0) {
          const openH = item.openingHeight;
          const openCenterY = item.h * 0.5 + openH * 0.5;
          const glass = new THREE.Mesh(
            new THREE.PlaneGeometry(item.w * 0.94, openH),
            new THREE.MeshBasicMaterial({
              color: 0x00e5ff,
              transparent: true,
              opacity: 0.08,
              side: THREE.DoubleSide,
              depthWrite: false
            })
          );
          glass.position.set(0, openCenterY, -0.04);
          // Subtle receding scanline frame ticks inside viewport window
          for (const oy of [-openH * 0.34, openH * 0.34]) {
            const tick = new THREE.Mesh(
              new THREE.PlaneGeometry(item.w * 0.78, 0.05),
              new THREE.MeshBasicMaterial({
                color: 0x80f4ff,
                transparent: true,
                opacity: 0.28,
                side: THREE.DoubleSide,
                depthWrite: false
              })
            );
            tick.position.set(0, openCenterY + oy, 0.02);
            grp.add(tick);
          }
          grp.add(glass);
        }
      } else if (era === 4 && item.visualStyle === 'optical_aperture') {
        // Ch IV Phase 4.4 Photonic Lens Aperture: dark-obsidian waveguide with luminous gold-ivory refractive lips & warm glass sheen!
        const isLower = item.y < 0.5;
        const lipY = isLower ? item.h * 0.5 - 0.1 : -item.h * 0.5 + 0.1;
        // Twin-space lenses (under the glass) wear the twin's rose-gold lip and magenta trim.
        const lip = new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.16, 0.2, depth + 0.16),
          new THREE.MeshBasicMaterial({ color: twinLens ? 0xffa6cf : 0xffd278 })
        );
        lip.position.y = lipY;
        const irisTrim = new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.08, 0.34, depth + 0.08),
          new THREE.MeshBasicMaterial({
            color: twinLens ? 0xff3cc8 : 0xff5a9c,
            transparent: true,
            opacity: twinLens ? 0.6 : 0.44
          })
        );
        irisTrim.position.y = isLower ? lipY - 0.24 : lipY + 0.24;
        grp.add(lip, irisTrim);

        if (isLower && item.openingHeight && item.openingHeight > 1.0) {
          const openH = item.openingHeight;
          const openCenterY = item.h * 0.5 + openH * 0.5;
          const lensSheet = new THREE.Mesh(
            new THREE.PlaneGeometry(item.w * 0.92, openH),
            new THREE.MeshBasicMaterial({
              color: 0xffb84d,
              transparent: true,
              opacity: 0.09,
              side: THREE.DoubleSide,
              depthWrite: false
            })
          );
          lensSheet.position.set(0, openCenterY, -0.04);
          // Delicate horizontal optical focus lines framing the open photonic window
          for (const oy of [-openH * 0.36, openH * 0.36]) {
            const tick = new THREE.Mesh(
              new THREE.PlaneGeometry(item.w * 0.72, 0.045),
              new THREE.MeshBasicMaterial({
                color: 0xffe4a0,
                transparent: true,
                opacity: 0.35,
                side: THREE.DoubleSide,
                depthWrite: false
              })
            );
            tick.position.set(0, openCenterY + oy, 0.02);
            grp.add(tick);
          }
          grp.add(lensSheet);
        }
      }

      const wireCol = isRetro
        ? 0x66ff99
        : isCosmic
          ? 0x88f8ff
          : item.observerMaterialize
            ? 0x44f0ff
            : era === 2 && item.visualStyle === 'interference_fringe'
              ? 0x3298b8
              : era === 2 && item.visualStyle === 'destructive_node'
                ? 0x5ef2ff
                : twinLens
                  ? 0xff8fb8
                  : pal.edge;
      grp.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geom),
          new THREE.LineBasicMaterial({
            color: wireCol,
            transparent: era === 2 && item.busLayer === 'a' && item.visualStyle === 'transistor_lock',
            opacity: 1
          })
        )
      );
      if (item.mirror === 'bottom') {
        // TWIN SPACE: world span [-(y+h), -y]; flipped so the lens lip still faces the twin's opening.
        grp.rotation.z = Math.PI;
        grp.position.set(cx, -cy, zPos);
      } else {
        grp.position.set(cx, cy, zPos);
      }
      return { mesh: grp, solidMat: mat };
    }

    if (item.kind === 'hazard') {
      const isRetro = item.realityMask === 'retro';
      const isCosmic = item.realityMask === 'cosmic';
      const col = isRetro ? 0x44ff77 : isCosmic ? 0xff4488 : pal.haz;
      // TWIN SPACE (mirror 'bottom'): y = height above the twin floor; world span [-(y+h), -y], flipped.
      // A default 'up' spike points away from the twin floor, i.e. DOWN in world space.
      const twinSpace = item.mirror === 'bottom';
      const place = (o: THREE.Object3D): void => {
        if (twinSpace) {
          o.rotation.z = item.dir === 'down' ? 0 : Math.PI;
          o.position.set(cx, -cy, zPos);
        } else {
          if (item.dir === 'down') o.rotation.z = Math.PI;
          o.position.set(cx, cy, zPos);
        }
      };

      // Ch I (1974 CRT): Authentic stark monochrome oscilloscope voltage spike
      if (era === 1) {
        const geom = new THREE.ConeGeometry(item.w * 0.48, item.h, 3);
        const m = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        m.rotation.y = Math.PI / 4;
        place(m);
        return { mesh: m };
      }

      const grp = new THREE.Group();

      if (era === 2 && !isRetro && !isCosmic) {
        // Ch II (1987 Microchip Die): Twin-Prong IC Short-Circuit Spark Gap (|⚡| silhouette, zero triangle cone!)
        const baseMat = new THREE.MeshStandardMaterial({
          color: 0x16222c,
          emissive: 0x26121c,
          emissiveIntensity: 0.5,
          roughness: 0.4,
          metalness: 0.45
        });
        const pinMat = new THREE.MeshBasicMaterial({ color: item.busLayer === 'b' ? 0xd88cff : 0xffd24c });
        const prongMat = new THREE.MeshStandardMaterial({
          color: 0x7b96a8,
          emissive: 0x2c4252,
          emissiveIntensity: 0.45,
          metalness: 0.78,
          roughness: 0.25
        });
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xff334e });
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe078 });

        // Ceramic IC socket base + solder pads + crimson overheat LED
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.72), baseMat);
        base.position.y = -0.39;
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.76), glowMat);
        led.position.y = -0.38;
        grp.add(base, led);
        for (const sx of [-0.37, 0.37]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.78), pinMat);
          pin.position.set(sx, -0.44, 0);
          grp.add(pin);
        }

        // Twin tall metallic vertical electrode prongs (distinct |  | rectangular spark-gap silhouette!)
        for (const px of [-0.3, 0.3]) {
          const prong = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.24), prongMat);
          prong.position.set(px, 0.04, 0);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.28), glowMat);
          cap.position.set(px, 0.4, 0);
          grp.add(prong, cap);
        }

        // Twin horizontal crackling short-circuit plasma bolts arcing across the electrode gap!
        const arcGrp = new THREE.Group();
        arcGrp.userData.isArc = true;

        const upperBoltA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.14), glowMat);
        upperBoltA.position.set(-0.13, 0.36, 0);
        upperBoltA.rotation.z = 0.28;
        const upperBoltB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.14), glowMat);
        upperBoltB.position.set(0.13, 0.32, 0);
        upperBoltB.rotation.z = -0.32;
        const upperCore = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.18), coreMat);
        upperCore.position.set(0, 0.35, 0);
        upperCore.rotation.z = -0.08;

        const lowerBolt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.14), glowMat);
        lowerBolt.position.set(0, 0.08, 0);
        lowerBolt.rotation.z = 0.14;
        const lowerCore = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.18), coreMat);
        lowerCore.position.set(0, 0.08, 0);
        lowerCore.rotation.z = 0.14;

        arcGrp.add(upperBoltA, upperBoltB, upperCore, lowerBolt, lowerCore);
        grp.add(arcGrp);
      } else if (era === 3 && !isRetro && !isCosmic) {
        // Ch III (1998 3D Engine): Z-FIGHTING RENDER TEAR — a low cluster of jagged coplanar polygon fragments whose
        // faces flicker in crimson / slate-indigo stripes (two surfaces fighting for one depth), a jittering tip
        // vertex and a crisp crimson outline that disagrees with the fill. Footprint == physics spike hitbox:
        // local x in [-0.25, 0.25], from the floor (-0.5) up to +0.22 (= item.y + h*0.72); rotation PI flips it for dir 'down'.
        const trap = this.getCh3TrapAssets();
        const seed = Math.sin(item.id * 12.9898) * 43758.5453;
        const r = seed - Math.floor(seed);
        for (let i = 0; i < 3; i++) {
          const frag = new THREE.Mesh(trap.geoms[i], trap.mat);
          frag.rotation.y = (i * Math.PI) / 3 + r * 0.5;
          const outline = new THREE.LineSegments(trap.edges[i], trap.wireMat);
          outline.rotation.y = frag.rotation.y;
          grp.add(frag, outline);
        }
        // Flat corrupt-decal under the tear (paper-thin so it never reads as a step)
        const decal = new THREE.Mesh(trap.decalGeom, trap.decalMat);
        decal.position.y = -0.49;
        grp.add(decal);
      } else if (era === 4 && !isRetro && !isCosmic && item.visualStyle === 'caustic_knot') {
        this.buildCausticKnot(grp, item, twinSpace);
      } else if (era === 4 && !isRetro && !isCosmic) {
        // Ch IV (2024 Retina): Photonic Phase-Fault Optical Prism (dark obsidian housing + twin refractive fins + laser core!)
        // Hero's danger = gold collar + crimson core. Twin's danger (under the glass) = rose-gold collar + magenta core.
        const obsidianMat = new THREE.MeshStandardMaterial({
          color: twinSpace ? 0x1a0a1e : 0x100c1e,
          emissive: twinSpace ? 0x4a0c40 : 0x2a0f1a,
          emissiveIntensity: twinSpace ? 0.7 : 0.52,
          metalness: 0.85,
          roughness: 0.18
        });
        const goldMat = new THREE.MeshBasicMaterial({ color: twinSpace ? 0xffa6cf : 0xffb84d });
        const faultCol = twinSpace ? 0xff3cc8 : 0xff3348;
        const faultMat = new THREE.MeshBasicMaterial({ color: faultCol });
        const hotCoreMat = new THREE.MeshBasicMaterial({ color: twinSpace ? 0xffe2fa : 0xffe8d8 });

        // Beveled obsidian emitter base + luminous optical collar
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.74), obsidianMat);
        base.position.y = -0.41;
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.78), goldMat);
        collar.position.y = -0.3;

        // Twin angled smoked-obsidian refractive housing fins framing the vertical phase-fault beam
        for (const sx of [-0.24, 0.24]) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.56), obsidianMat);
          fin.position.set(sx, 0.04, 0);
          fin.rotation.z = sx < 0 ? -0.22 : 0.22;
          const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.6), faultMat);
          finEdge.position.set(sx * 0.72, 0.06, 0);
          finEdge.rotation.z = sx < 0 ? -0.22 : 0.22;
          grp.add(fin, finEdge);
        }

        // Central glowing crimson-rose phase-fault energy beam + incandescent focus crystal tip
        const coreBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.18), faultMat);
        coreBeam.position.y = 0.08;
        const hotLine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.22), hotCoreMat);
        hotLine.position.y = 0.08;
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), faultMat);
        tip.position.y = 0.44;
        grp.add(base, collar, coreBeam, hotLine, tip);
      } else {
        // Ch V & VI (2038 / ∞ Cosmos): Dissociative Energy Lance
        const lance = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.44, 0),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 1.0,
            transparent: isRetro || isCosmic,
            opacity: 0.92,
            flatShading: true
          })
        );
        lance.scale.set(0.62, 1.12, 0.62);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.045, 6, 16),
          new THREE.MeshBasicMaterial({
            color: isRetro ? 0x66ff99 : 0xffffff,
            transparent: isRetro || isCosmic,
            opacity: 0.85
          })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.18;
        grp.add(lance, ring);
      }

      place(grp);
      return { mesh: grp };
    }

    if (item.kind === 'capacitor') {
      const col =
        item.capacitorKind === 'polarity'
          ? 0x44ddff
          : item.capacitorKind === 'high'
            ? 0xff55cc
            : 0xffd24c;
      if (era === 1) {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(item.w * 0.48, item.w * 0.56, 0.24, 12),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        m.position.set(cx, item.y + 0.12, zPos);
        return { mesh: m };
      }

      const grp = new THREE.Group();
      const glowMat = new THREE.MeshBasicMaterial({ color: col });
      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
      });

      if (era === 2) {
        // Ch II (1987 Microchip Die): Etched Copper Charge Capacitor Pad with parallel plates & pulsing chevron
        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0x102028,
          emissive: 0x1a3038,
          emissiveIntensity: 0.4,
          roughness: 0.45,
          metalness: 0.45
        });
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.78), bodyMat);
        base.position.y = 0.07;
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.56), glowMat);
        core.position.y = 0.17;
        const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.68), bodyMat);
        topPlate.position.y = 0.25;
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.72), glowMat);
        topRail.position.y = 0.29;
        // Copper/amethyst solder side pins
        const pinMat = new THREE.MeshBasicMaterial({ color: item.busLayer === 'b' ? 0xd88cff : 0xffd24c });
        for (const sx of [-0.6, 0.6]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.82), pinMat);
          pin.position.set(sx, 0.06, 0);
          grp.add(pin);
        }
        // Subtle floating upward charge chevron
        const chev = new THREE.Group();
        chev.userData.isPulse = true;
        chev.userData.baseY = 0.5;
        const cL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.08), glowMat);
        cL.position.set(-0.12, 0, 0);
        cL.rotation.z = 0.52;
        const cR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.08), glowMat);
        cR.position.set(0.12, 0, 0);
        cR.rotation.z = -0.52;
        chev.add(cL, cR);
        chev.position.y = 0.5;
        grp.add(base, core, topPlate, topRail, chev);
      } else if (era === 3) {
        // Ch III (1998 3D Engine): Beveled Octagonal Vector Booster Pad with hovering holographic thrust ring
        const padGeom = new THREE.CylinderGeometry(0.56, 0.68, 0.18, 8);
        const pad = new THREE.Mesh(
          padGeom,
          new THREE.MeshStandardMaterial({
            color: 0x1c1842,
            emissive: 0x163864,
            emissiveIntensity: 0.55,
            flatShading: true
          })
        );
        pad.position.y = 0.09;
        const wire = new THREE.LineSegments(
          new THREE.EdgesGeometry(padGeom),
          new THREE.LineBasicMaterial({ color: col })
        );
        wire.position.y = 0.09;
        const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8), glowMat);
        emitter.position.y = 0.2;
        const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 8), pulseMat);
        hoverRing.rotation.x = Math.PI / 2;
        hoverRing.position.y = 0.44;
        hoverRing.userData.isPulse = true;
        hoverRing.userData.baseY = 0.44;
        grp.add(pad, wire, emitter, hoverRing);
      } else if (era === 4) {
        // Ch IV (2024 Retina): Obsidian & Golden Photonic Synapse Dome
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.7, 0.14, 24),
          new THREE.MeshStandardMaterial({
            color: 0x120d22,
            emissive: 0x422410,
            emissiveIntensity: 0.4,
            metalness: 0.85,
            roughness: 0.18
          })
        );
        disc.position.y = 0.07;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 1.0,
            roughness: 0.15,
            metalness: 0.35
          })
        );
        dome.position.y = 0.12;
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 8, 24), glowMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.36;
        halo.userData.isPulse = true;
        halo.userData.baseY = 0.36;
        grp.add(disc, dome, halo);
      } else if (era === 5) {
        // Ch V (2038 Veil): Cosmic Gravity Slingshot Cradle with twin curved thrust arcs
        const cradle = new THREE.Mesh(
          new THREE.TorusGeometry(0.56, 0.07, 8, 20, Math.PI),
          new THREE.MeshStandardMaterial({
            color: 0x14203a,
            emissive: col,
            emissiveIntensity: 0.55,
            metalness: 0.8,
            roughness: 0.2
          })
        );
        cradle.rotation.z = Math.PI;
        cradle.position.y = 0.48;
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(0.4, 0.055, 8, 18, Math.PI * 0.85),
          glowMat
        );
        arc.rotation.z = Math.PI + Math.PI * 0.075;
        arc.position.y = 0.44;
        arc.userData.isPulse = true;
        arc.userData.baseY = 0.44;
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pulseMat);
        core.position.y = 0.24;
        grp.add(cradle, arc, core);
      } else {
        // Ch VI (∞ Mind at Large): Crystalline Harmonic Resonance Pad
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.12, 0.82),
          new THREE.MeshStandardMaterial({
            color: 0x14182a,
            emissive: col,
            emissiveIntensity: 0.55,
            metalness: 0.75,
            roughness: 0.2
          })
        );
        plate.position.y = 0.06;
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 24), glowMat);
        ring1.rotation.x = Math.PI / 2;
        ring1.position.y = 0.24;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 4), pulseMat);
        ring2.rotation.x = Math.PI / 2;
        ring2.position.y = 0.42;
        ring2.userData.isPulse = true;
        ring2.userData.baseY = 0.42;
        grp.add(plate, ring1, ring2);
      }

      grp.position.set(cx, item.y, zPos);
      return { mesh: grp };
    }

    if (item.kind === 'relay') {
      // Visual Clarity Rule: Always HOLLOW pulsing Electric-Cyan / Magenta / Emerald target — unmistakable from solid Gold Qualia!
      const grp = new THREE.Group();
      const col =
        era === 1
          ? 0xffffff
          : item.relayKind === 'dash'
            ? 0xff44cc
            : item.relayKind === 'polarity'
              ? 0x44ffaa
              : 0x38f2ff;
      const ringMat = new THREE.MeshBasicMaterial({ color: col });
      const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });

      if (era === 1) {
        grp.add(
          new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 8, 24), ringMat),
          new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20), innerMat)
        );
      } else if (era === 2) {
        // Ch II (1987 Microchip): Octagonal Etched IC Logic Relay with 4 radial copper-cyan pins
        const outer = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.07, 6, 8), ringMat);
        const inner = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 6, 8), innerMat);
        grp.add(outer, inner);
        for (let a = 0; a < 4; a++) {
          const ang = (a * Math.PI) / 2;
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.1), ringMat);
          pin.position.set(Math.cos(ang) * 0.62, Math.sin(ang) * 0.62, 0);
          pin.rotation.z = ang;
          grp.add(pin);
        }
      } else if (era === 3) {
        // Ch III (1998 3D Engine): Dual Counter-Rotating 3D Axis Vector Gimbal
        const outer = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.065, 6, 8), ringMat);
        const gimbal = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 8), innerMat);
        gimbal.userData.isGimbal = true;
        grp.add(outer, gimbal);
        for (let a = 0; a < 4; a++) {
          const ang = (a * Math.PI) / 2 + Math.PI / 4;
          const tick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), innerMat);
          tick.position.set(Math.cos(ang) * 0.56, Math.sin(ang) * 0.56, 0);
          tick.rotation.z = ang;
          grp.add(tick);
        }
      } else if (era === 4) {
        // Ch IV (2024 Retina): Smooth Luminous Photonic Synapse Iris with 6 delicate filament spokes
        const outer = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.06, 10, 28), ringMat);
        const inner = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.038, 8, 24), innerMat);
        grp.add(outer, inner);
        for (let a = 0; a < 6; a++) {
          const ang = (a * Math.PI) / 3;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.04), innerMat);
          spoke.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0);
          spoke.rotation.z = ang;
          grp.add(spoke);
        }
      } else if (era === 5) {
        // Ch V (2038 Veil): Starlight Orbital Slingshot Halo with inclined counter-orbit ring
        const outer = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 10, 28), ringMat);
        const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.038, 8, 24), innerMat);
        orbit.rotation.x = 0.85;
        orbit.userData.isGimbal = true;
        grp.add(outer, orbit);
      } else {
        // Ch VI (∞ Mind at Large): Superposition Square (1974) + Circle (∞) Hollow Harmonic Ring
        const circle = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 10, 28), ringMat);
        const sq = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 6, 4), innerMat);
        sq.rotation.z = Math.PI / 4;
        sq.userData.isGimbal = true;
        grp.add(circle, sq);
      }

      grp.position.set(cx, cy, zPos);
      return { mesh: grp };
    }

    if (item.kind === 'qualia') {
      // Visual Clarity Rule: Always SOLID SPINNING 3D GOLD / WHITE Gem/Medallion rotating on Y-axis!
      const grp = new THREE.Group();
      const goldMat = new THREE.MeshStandardMaterial({
        color: era === 1 ? 0xffffff : 0xffd700,
        emissive: era === 1 ? 0xffffff : 0xffaa00,
        emissiveIntensity: era === 1 ? 1.0 : 0.8,
        metalness: 0.86,
        roughness: 0.18
      });
      const gleamMat = new THREE.MeshBasicMaterial({ color: 0xfff6c2 });
      const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

      if (era === 1) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 4), goldMat);
        disc.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 6, 4), whiteMat);
        grp.add(disc, rim);
      } else if (era === 2) {
        // Ch II (1987 Microchip): Solid Hexagonal Gold Data-Packet Wafer Medallion with raised diamond core
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 6), goldMat);
        hex.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.055, 6, 6), gleamMat);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), whiteMat);
        core.scale.set(1, 1, 0.48);
        grp.add(hex, rim, core);
      } else if (era === 3) {
        // Ch III (1998 3D Engine): Solid Faceted Golden 3D Vector Prism with crisp pale-gold specular edges!
        const prismGeom = new THREE.OctahedronGeometry(0.46, 0);
        const prism = new THREE.Mesh(
          prismGeom,
          new THREE.MeshStandardMaterial({
            color: 0xffd700,
            emissive: 0xffa800,
            emissiveIntensity: 0.85,
            metalness: 0.88,
            roughness: 0.16,
            flatShading: true
          })
        );
        prism.scale.set(0.86, 1.15, 0.86);
        const wire = new THREE.LineSegments(
          new THREE.EdgesGeometry(prismGeom),
          new THREE.LineBasicMaterial({ color: 0xfff6c2 })
        );
        wire.scale.copy(prism.scale);
        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 6, 8), gleamMat);
        belt.rotation.x = Math.PI / 2;
        grp.add(prism, wire, belt);
      } else if (era === 4) {
        // Ch IV (2024 Retina): Radiant Faceted Golden Synapse Core encircled by a tilted golden halo
        // (the twin's qualia keep the gold gem silhouette but wear a rose-gold halo)
        const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), goldMat);
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.5, 0.045, 8, 24),
          item.mirror === 'bottom' ? new THREE.MeshBasicMaterial({ color: 0xffc2b0 }) : gleamMat
        );
        halo.rotation.x = 0.6;
        const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), whiteMat);
        grp.add(gem, halo, spark);
      } else if (era === 5) {
        // Ch V (2038 Veil): Solid 4-Point Celestial Golden Starlight Crystal
        const vShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
        vShard.scale.set(0.52, 1.38, 0.52);
        const hShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
        hShard.scale.set(1.38, 0.52, 0.52);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), whiteMat);
        grp.add(vShard, hShard, core);
      } else {
        // Ch VI (∞ Mind at Large): Solid Golden-White Dodecahedron Gem with pure incandescent core
        const gem = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), goldMat);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 24), gleamMat);
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), whiteMat);
        grp.add(gem, rim, core);
      }

      // Twin-space qualia: authored centre height above the twin floor -> world y = -cy
      grp.position.set(cx, item.mirror === 'bottom' ? -cy : cy, zPos);
      return { mesh: grp };
    }

    if (item.kind === 'gate') {
      const isTwinGate = item.gateKind === 'twin_shift' || item.gateKind === 'mirror_sync';
      const twinGateDelay = item.twinDelay ?? (item.gateKind === 'mirror_sync' ? 1 : 0);
      const col = this.gateColor(item, era);
      const grp = new THREE.Group();
      const tall = item.gateKind === 'chapter_aperture' ? 4.8 : 3.2;

      if (item.gateKind === 'double_slit') {
        // Iconic Double-Slit optical apparatus: elevated twin luminous vertical slits above a solid pedestal when requireAperture is set!
        const baseH = item.requireAperture ? item.y : 0;
        const slitTall = item.requireAperture ? item.h : 6.2;
        const slitCenterY = baseH + slitTall * 0.5;
        const baffleMat = new THREE.MeshStandardMaterial({
          color: 0x0c222c,
          emissive: 0x123846,
          emissiveIntensity: 0.55,
          roughness: 0.4,
          metalness: 0.4
        });
        const slitGlowMat = new THREE.MeshBasicMaterial({ color: col });
        const slitWashMat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide
        });
        const railMat = new THREE.MeshBasicMaterial({ color: 0xffd24c });

        if (baseH > 0.1) {
          const pedGeom = new THREE.BoxGeometry(1.22, baseH, 0.84);
          const ped = new THREE.Mesh(
            pedGeom,
            new THREE.MeshStandardMaterial({
              color: 0x0a1720,
              emissive: 0x261a14,
              emissiveIntensity: 0.45,
              roughness: 0.5,
              metalness: 0.4
            })
          );
          ped.position.y = baseH * 0.5;
          const pedWire = new THREE.LineSegments(
            new THREE.EdgesGeometry(pedGeom),
            new THREE.LineBasicMaterial({ color: 0xffd24c })
          );
          pedWire.position.y = baseH * 0.5;
          grp.add(ped, pedWire);
        }

        // Outer baffle columns + central divider creating two distinct vertical slits
        for (const ox of [-0.52, 0.0, 0.52]) {
          const w = ox === 0 ? 0.18 : 0.22;
          const colMesh = new THREE.Mesh(new THREE.BoxGeometry(w, slitTall, 0.68), baffleMat);
          colMesh.position.set(ox, slitCenterY, 0);
          grp.add(colMesh);
        }
        // Two glowing cyan-gold vertical slits between the baffles
        for (const sx of [-0.26, 0.26]) {
          const slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, slitTall - 0.36, 0.18), slitGlowMat);
          slit.position.set(sx, slitCenterY, 0);
          grp.add(slit);
        }
        // Top & bottom optical aperture frame rails
        for (const ry of [baseH + 0.1, baseH + slitTall - 0.1]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.2, 0.86), railMat);
          rail.position.y = ry;
          grp.add(rail);
        }
        const wash = new THREE.Mesh(new THREE.PlaneGeometry(1.2, slitTall), slitWashMat);
        wash.position.y = slitCenterY;
        grp.add(wash);
        grp.position.set(cx, 0, zPos);
        return { mesh: grp };
      } else if (item.gateKind === 'observer_gate') {
        // Bespoke Golden Photon Detector: solid lower & upper housings framing the active golden measurement window!
        const winBottom = item.requireAperture ? item.y : 0.45;
        const winTop = item.requireAperture ? item.y + item.h : 5.95;
        const winH = Math.max(1.2, winTop - winBottom);
        const winCenterY = winBottom + winH * 0.5;
        const housingMat = new THREE.MeshStandardMaterial({
          color: 0x261d0e,
          emissive: 0x6a4610,
          emissiveIntensity: 0.48,
          metalness: 0.65,
          roughness: 0.28
        });
        const goldMat = new THREE.MeshBasicMaterial({ color: col });

        // Lower solid detector pedestal (0 .. winBottom)
        const lowH = Math.max(0.42, winBottom);
        const lowGeom = new THREE.BoxGeometry(1.22, lowH, 0.9);
        const lowPed = new THREE.Mesh(lowGeom, housingMat);
        lowPed.position.y = lowH * 0.5;
        const lowWire = new THREE.LineSegments(
          new THREE.EdgesGeometry(lowGeom),
          new THREE.LineBasicMaterial({ color: col })
        );
        lowWire.position.y = lowH * 0.5;
        const lowLens = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.22, 16), goldMat);
        lowLens.position.y = winBottom + 0.04;
        grp.add(lowPed, lowWire, lowLens);

        // Upper solid detector housing (winTop .. ceiling)
        const topCeil = item.requireAperture ? 8.6 : 6.4;
        const upH = Math.max(0.42, topCeil - winTop);
        const upGeom = new THREE.BoxGeometry(1.22, upH, 0.9);
        const upHousing = new THREE.Mesh(upGeom, housingMat);
        upHousing.position.y = winTop + upH * 0.5;
        const upWire = new THREE.LineSegments(
          new THREE.EdgesGeometry(upGeom),
          new THREE.LineBasicMaterial({ color: col })
        );
        upWire.position.y = winTop + upH * 0.5;
        const upLens = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.36, 0.22, 16), goldMat);
        upLens.position.y = winTop - 0.04;
        grp.add(upHousing, upWire, upLens);

        // Crisp vertical measurement beam + translucent scan sheet across the open window
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.09, winH, 0.12), goldMat);
        beam.position.y = winCenterY;
        const scanPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.85, winH),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.18,
            side: THREE.DoubleSide
          })
        );
        scanPlane.position.y = winCenterY;
        const reticle = new THREE.Mesh(
          new THREE.TorusGeometry(0.62, 0.06, 8, 24),
          goldMat
        );
        reticle.rotation.y = -Math.PI * 0.42;
        reticle.position.y = winCenterY;
        grp.add(beam, scanPlane, reticle);
        grp.position.set(cx, 0, zPos);
        return { mesh: grp };
      } else if (item.gateKind === 'z_unfold' && item.requireAperture) {
        // Ch III Wide 3-Lane 3D Corridor Exit Arch: spans all 3 lanes across Z above a low jumpable pedestal!
        const spanZ = CORRIDOR_LANE_WIDTH * 3.1;
        const pedH = item.y;
        const archH = item.h;
        const pedGeom = new THREE.BoxGeometry(0.95, pedH, spanZ);
        const ped = new THREE.Mesh(
          pedGeom,
          new THREE.MeshStandardMaterial({
            color: 0x1a1438,
            emissive: 0x552414,
            emissiveIntensity: 0.45,
            flatShading: true
          })
        );
        ped.position.y = pedH * 0.5;
        const pedWire = new THREE.LineSegments(
          new THREE.EdgesGeometry(pedGeom),
          new THREE.LineBasicMaterial({ color: col })
        );
        pedWire.position.y = pedH * 0.5;
        const collar = new THREE.Mesh(
          new THREE.BoxGeometry(1.12, 0.14, spanZ + 0.12),
          new THREE.MeshBasicMaterial({ color: col })
        );
        collar.position.y = pedH - 0.04;

        // Left, right, and top glowing viewport arch beams spanning all 3 lanes
        const archMat = new THREE.MeshBasicMaterial({ color: col });
        for (const sz of [-spanZ * 0.5, spanZ * 0.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, archH, 0.32), archMat);
          post.position.set(0, pedH + archH * 0.5, sz);
          grp.add(post);
        }
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, spanZ + 0.32), archMat);
        topBeam.position.set(0, pedH + archH, 0);
        const sheet = new THREE.Mesh(
          new THREE.PlaneGeometry(spanZ, archH),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide
          })
        );
        sheet.rotation.y = Math.PI / 2;
        sheet.position.set(0, pedH + archH * 0.5, 0);
        grp.add(ped, pedWire, collar, topBeam, sheet);
        grp.position.set(cx, 0, 0);
        return { mesh: grp };
      } else {
        const ringCenterY = item.requireAperture ? item.y + item.h * 0.5 : Math.max(2.2, cy);
        const ringTall = item.requireAperture
          ? Math.min(item.h * 0.96, item.gateKind === 'chapter_aperture' ? 4.2 : 2.85)
          : tall;

        const glowMat = new THREE.MeshBasicMaterial({ color: col });
        const fieldMat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide
        });

        if (era === 4 && item.gateKind === 'chapter_aperture') {
          // Ch IV exit: the Retinal Horizon as a MIRROR PORTAL spanning both sides of the glass.
          this.buildMirrorExitPortal(grp, item, ringCenterY, ringTall);
          grp.position.set(cx, ringCenterY, zPos);
          return { mesh: grp };
        }

        // True 3D portal doorway oriented along the +X travel axis (facing the approaching player, NOT flat toward camera!)
        const doorway = new THREE.Group();
        doorway.rotation.y = era === 2 ? -Math.PI * 0.36 : -Math.PI * 0.42;
        doorway.userData.isDoorway = true;

        if (era === 1) {
          // Ch I (1974 CRT): Stark monochrome phosphor oscilloscope doorway ring
          const ring = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.44, 0.12, 10, 28), glowMat);
          ring.scale.set(0.76, 1.0, 1.0);
          const glow = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.42, 24), fieldMat);
          glow.scale.set(0.76, 1.0, 1.0);
          doorway.add(ring, glow);
        } else if (era === 2) {
          // Ch II (1987 Microchip Die): 3D Architectural IC Gate Arch — twin ceramic-copper side pillars facing the player!
          const frameW = 1.9;
          const colMat = new THREE.MeshStandardMaterial({
            color: 0x10222a,
            emissive: 0x1a2838,
            emissiveIntensity: 0.45,
            roughness: 0.4,
            metalness: 0.45
          });
          for (const sx of [-frameW * 0.45, frameW * 0.45]) {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, ringTall, 0.42), colMat);
            pillar.position.x = sx;
            const trace = new THREE.Mesh(new THREE.BoxGeometry(0.1, ringTall - 0.16, 0.48), glowMat);
            trace.position.x = sx * 0.78;
            doorway.add(pillar, trace);
          }
          for (const ry of [-ringTall * 0.48, ringTall * 0.48]) {
            const cap = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.18, 0.2, 0.5), colMat);
            cap.position.y = ry;
            const capEdge = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.22, 0.08, 0.54), glowMat);
            capEdge.position.y = ry;
            doorway.add(cap, capEdge);
          }
          const field = new THREE.Mesh(new THREE.PlaneGeometry(frameW * 0.74, ringTall * 0.9), fieldMat);
          doorway.add(field);
        } else if (era === 3) {
          // Ch III (1998 3D Engine): Crisp 3D Octagonal Beveled Vector Portal opening toward the approaching player!
          const outerOct = new THREE.Mesh(
            new THREE.TorusGeometry(ringTall * 0.47, 0.15, 6, 8),
            new THREE.MeshStandardMaterial({
              color: 0x1b1844,
              emissive: 0x123258,
              emissiveIntensity: 0.55,
              flatShading: true
            })
          );
          outerOct.scale.set(0.78, 1.0, 1.0);
          const innerOct = new THREE.Mesh(
            new THREE.TorusGeometry(ringTall * 0.41, 0.075, 6, 8),
            glowMat
          );
          innerOct.scale.set(0.76, 1.0, 1.0);
          for (const sx of [-ringTall * 0.4, ringTall * 0.4]) {
            const pylon = new THREE.Mesh(
              new THREE.BoxGeometry(0.16, ringTall * 0.52, 0.42),
              new THREE.MeshStandardMaterial({
                color: 0x181438,
                emissive: col,
                emissiveIntensity: 0.28,
                flatShading: true
              })
            );
            pylon.position.x = sx;
            doorway.add(pylon);
          }
          const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.41, 8), fieldMat);
          field.scale.set(0.76, 1.0, 1.0);
          doorway.add(outerOct, innerOct, field);
        } else if (era === 4) {
          // Ch IV (2024 Retina): Sleek 3D Obsidian & Gold Optical Lens Iris Arch
          const bezel = new THREE.Mesh(
            new THREE.TorusGeometry(ringTall * 0.46, 0.15, 12, 32),
            new THREE.MeshStandardMaterial({
              color: 0x100c1e,
              emissive: 0x3a2010,
              emissiveIntensity: 0.45,
              metalness: 0.88,
              roughness: 0.16
            })
          );
          bezel.scale.set(0.78, 1.0, 1.0);
          const innerRing = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.4, 0.07, 10, 32), glowMat);
          innerRing.scale.set(0.78, 1.0, 1.0);
          const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.4, 28), fieldMat);
          field.scale.set(0.78, 1.0, 1.0);
          doorway.add(bezel, innerRing, field);
        } else if (era === 5) {
          // Ch V (2038 Veil): Concentric 3D Cosmic Membrane Aperture
          const outer = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.48, 0.085, 10, 32), glowMat);
          outer.scale.set(0.78, 1.0, 1.0);
          const inner = new THREE.Mesh(
            new THREE.TorusGeometry(ringTall * 0.37, 0.05, 8, 6),
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
          );
          inner.scale.set(0.78, 1.0, 1.0);
          inner.userData.isSpinRing = true;
          const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.44, 28), fieldMat);
          field.scale.set(0.78, 1.0, 1.0);
          doorway.add(outer, inner, field);
        } else {
          // Ch VI (∞ Mind at Large): 3D Superposition Dual-Frame Gate (1974 Square + ∞ Cosmic Circle)
          const sq = new THREE.Mesh(
            new THREE.TorusGeometry(ringTall * 0.48, 0.085, 6, 4),
            new THREE.MeshBasicMaterial({ color: 0x44ff77 })
          );
          sq.rotation.z = Math.PI / 4;
          sq.scale.set(0.78, 1.0, 1.0);
          const circ = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.4, 0.075, 10, 32), glowMat);
          circ.scale.set(0.78, 1.0, 1.0);
          const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.4, 28), fieldMat);
          field.scale.set(0.78, 1.0, 1.0);
          doorway.add(sq, circ, field);
        }
        grp.add(doorway);

        // Echo Twin mode glyph above the doorway (camera-facing): gold dot = you, rose dot = the twin under the glass.
        // Echo: twin trails behind. Lead: twin is ahead. Sync: twin directly below you.
        if (isTwinGate && era !== 1) {
          const glyph = new THREE.Group();
          const dotGeom = new THREE.CircleGeometry(0.15, 18);
          const youDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: 0xffd27a }));
          const twinDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: col === 0xfff0c8 ? 0xffffff : col }));
          const glass = new THREE.Mesh(
            new THREE.PlaneGeometry(1.05, 0.035),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7 })
          );
          youDot.position.set(0, 0.24, 0);
          const twinOffX = twinGateDelay > 0 ? -0.38 : twinGateDelay < 0 ? 0.38 : 0;
          twinDot.position.set(twinOffX, -0.24, 0);
          glyph.add(glass, youDot, twinDot);
          if (twinGateDelay < 0) {
            // Leading chevron next to the twin dot
            const chev = new THREE.Mesh(new THREE.CircleGeometry(0.11, 3), twinDot.material);
            chev.position.set(twinOffX + 0.27, -0.24, 0);
            glyph.add(chev);
          }
          glyph.position.set(0, ringTall * 0.5 + 0.55, 0.3);
          glyph.userData.isTwinGlyph = true;
          grp.add(glyph);
        }

        // Solid emitter pedestal: floor-mounted (dir='up') OR ceiling-mounted (dir='down' for inverted gravity!)
        if (item.requireAperture) {
          const isCeil = item.dir === 'down';
          const pedH = isCeil ? Math.max(0.25, 8.6 - (item.y + item.h)) : item.y;
          if (pedH > 0.1) {
            const pedGeom = new THREE.BoxGeometry(1.06, pedH, 0.72);
            const pedMat =
              era === 1
                ? new THREE.MeshBasicMaterial({ color: 0x06160a })
                : new THREE.MeshStandardMaterial({
                    color: 0x0d1b24,
                    emissive: 0x1a1426,
                    emissiveIntensity: 0.45,
                    roughness: 0.45,
                    metalness: 0.4
                  });
            const ped = new THREE.Mesh(pedGeom, pedMat);
            ped.position.y = isCeil
              ? (item.y + item.h + pedH * 0.5) - ringCenterY
              : -ringCenterY + pedH * 0.5;
            const pedWire = new THREE.LineSegments(
              new THREE.EdgesGeometry(pedGeom),
              new THREE.LineBasicMaterial({ color: col })
            );
            pedWire.position.y = ped.position.y;
            const collar = new THREE.Mesh(
              new THREE.BoxGeometry(1.22, 0.14, 0.82),
              new THREE.MeshBasicMaterial({ color: col })
            );
            collar.position.y = isCeil
              ? (item.y + item.h + 0.05) - ringCenterY
              : -ringCenterY + pedH - 0.05;
            grp.add(ped, pedWire, collar);
          }
        }

        // Ch II Silicon Via / Return Via: physical Z-axis copper/violet trace conduit linking Trace A (z=0) & Trace B (z=-4.4)!
        if (item.gateKind === 'trace_b' || item.gateKind === 'trace_a') {
          const isToB = item.gateKind === 'trace_b';
          const yOff = -ringCenterY + 0.08;
          const zDir = isToB ? -1 : 1;
          const bridgeMat = new THREE.MeshBasicMaterial({ color: col });
          const deckMat = new THREE.MeshBasicMaterial({
            color: isToB ? 0x3b1f73 : 0x164a3a,
            transparent: true,
            opacity: 0.92
          });
          const conduit = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 4.5), deckMat);
          conduit.position.set(0, yOff, zDir * 2.2);
          const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 4.5), bridgeMat);
          leftRail.position.set(-0.62, yOff + 0.02, zDir * 2.2);
          const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 4.5), bridgeMat);
          rightRail.position.set(0.62, yOff + 0.02, zDir * 2.2);
          const padStart = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.34), bridgeMat);
          padStart.position.set(0, yOff + 0.02, 0);
          const padEnd = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.34), bridgeMat);
          padEnd.position.set(0, yOff + 0.02, zDir * 4.4);
          grp.add(conduit, leftRail, rightRail, padStart, padEnd);
        }
        grp.position.set(cx, ringCenterY, zPos);
        return { mesh: grp };
      }
    }

    if (item.kind === 'corridor_obstacle') {
      const grp = new THREE.Group();
      const lanes = item.lanes ?? [0];
      const isLow = item.corridorKind === 'low_bar';
      for (const lane of lanes) {
        const laneZ = lane * CORRIDOR_LANE_WIDTH;
        if (isLow) {
          // 1998 Dual-Emitter Laser Tripwire Gate: angled dark-steel emitter posts firing twin razor-sharp laser beams!
          const barW = CORRIDOR_LANE_WIDTH * 0.86;
          const postMat = new THREE.MeshStandardMaterial({
            color: 0x1e2240,
            emissive: 0x102844,
            emissiveIntensity: 0.45,
            metalness: 0.72,
            roughness: 0.28,
            flatShading: true
          });
          const lensMat = new THREE.MeshBasicMaterial({ color: 0xffa828 });
          const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff4c2 });

          for (const side of [-1, 1]) {
            const pz = laneZ + side * (barW * 0.5);
            const housing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.88, 0.28), postMat);
            housing.position.set(0, 0.44, pz);
            const foot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.36), postMat);
            foot.position.set(0, 0.07, pz);
            const cyanTrim = new THREE.Mesh(
              new THREE.BoxGeometry(0.48, 0.06, 0.32),
              new THREE.MeshBasicMaterial({ color: 0x00e5ff })
            );
            cyanTrim.position.set(0, 0.16, pz);
            // Emitter apertures facing inward across the lane
            for (const by of [0.38, 0.72]) {
              const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), lensMat);
              lens.position.set(0, by, pz - side * 0.14);
              grp.add(lens);
            }
            grp.add(housing, foot, cyanTrim);
          }

          // Twin razor-sharp horizontal laser beams + incandescent core filaments + delicate veil
          for (const by of [0.38, 0.72]) {
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, barW, 8), lensMat);
            beam.rotation.x = Math.PI / 2;
            beam.position.set(0, by, laneZ);
            const filament = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, barW, 6), coreMat);
            filament.rotation.x = Math.PI / 2;
            filament.position.set(0, by, laneZ);
            grp.add(beam, filament);
          }
          const veil = new THREE.Mesh(
            new THREE.PlaneGeometry(barW, 0.36),
            new THREE.MeshBasicMaterial({
              color: 0xff8822,
              transparent: true,
              opacity: 0.18,
              side: THREE.DoubleSide
            })
          );
          veil.rotation.y = Math.PI / 2;
          veil.position.set(0, 0.55, laneZ);
          grp.add(veil);
        } else {
          // 1998 Half-Life / Unreal Machined Armored Blast Bulkhead:
          // Beveled steel armor plating, horizontal blast louvers, twin vertical edge warning strips & hazard kickplate!
          const h = 3.2;
          const laneW = CORRIDOR_LANE_WIDTH * 0.7;
          const armorMat = new THREE.MeshStandardMaterial({
            map: tex.polyPanel,
            color: 0x525a8c,
            emissive: 0x1e224a,
            emissiveIntensity: 0.55,
            metalness: 0.62,
            roughness: 0.34
          });
          const frameMat = new THREE.MeshStandardMaterial({
            color: 0x1b203d,
            emissive: 0x121530,
            emissiveIntensity: 0.45,
            metalness: 0.78,
            roughness: 0.26,
            flatShading: true
          });
          const ribTrimMat = new THREE.MeshBasicMaterial({ color: 0x6f98cc });
          const crimsonMat = new THREE.MeshBasicMaterial({ color: 0xff3b70 });
          const amberMat = new THREE.MeshBasicMaterial({ color: 0xffb840 });

          // Main textured titanium-steel bulkhead body + crisp silhouette edge outline
          const bodyGeom = new THREE.BoxGeometry(0.76, h - 0.24, laneW - 0.24);
          const body = new THREE.Mesh(bodyGeom, armorMat);
          body.position.set(0, h * 0.5, laneZ);
          const bodyWire = new THREE.LineSegments(
            new THREE.EdgesGeometry(bodyGeom),
            new THREE.LineBasicMaterial({ color: 0x6d92c8, transparent: true, opacity: 0.55 })
          );
          bodyWire.position.set(0, h * 0.5, laneZ);
          grp.add(body, bodyWire);

          // Twin heavy armored side buttresses with vertical crimson "LANE BLOCKED" light strips
          for (const side of [-1, 1]) {
            const buttressZ = laneZ + side * (laneW * 0.45);
            const rib = new THREE.Mesh(new THREE.BoxGeometry(0.98, h, 0.24), frameMat);
            rib.position.set(0, h * 0.5, buttressZ);
            // Vertical crimson edge warning strip facing the approaching player (-X)
            const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, h - 0.92, 0.08), crimsonMat);
            edgeStrip.position.set(-0.48, h * 0.5 + 0.14, laneZ + side * (laneW * 0.38));
            // Top corner strobe beacon
            const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.26), crimsonMat);
            beacon.position.set(-0.34, h - 0.15, buttressZ);
            grp.add(rib, edgeStrip, beacon);
            const ribWire = new THREE.LineSegments(
              new THREE.EdgesGeometry(rib.geometry),
              new THREE.LineBasicMaterial({ color: 0x3a78c0, transparent: true, opacity: 0.9 })
            );
            ribWire.position.copy(rib.position);
            grp.add(ribWire);
          }

          // Three machined horizontal blast-door armor louvers across the center face (-X)
          for (const ry of [1.0, 1.7, 2.41]) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, laneW * 0.68), frameMat);
            slat.position.set(-0.38, ry, laneZ);
            const lip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, laneW * 0.64), ribTrimMat);
            lip.position.set(-0.44, ry + 0.1, laneZ);
            grp.add(slat, lip);
          }

          // Armored top lintel with crimson status bar & industrial hazard kickplate at deck level
          const header = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, laneW + 0.06), frameMat);
          header.position.set(0, h - 0.15, laneZ);
          const headerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, laneW * 0.62), crimsonMat);
          headerTrim.position.set(-0.49, h - 0.15, laneZ);
          const kickplate = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.5, laneW + 0.04), frameMat);
          kickplate.position.set(0, 0.25, laneZ);

          // Four crisp diagonal amber hazard warning chevrons across the front kickplate (-X)
          for (const cz of [-0.52, -0.175, 0.175, 0.52]) {
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.16), amberMat);
            stripe.position.set(-0.49, 0.25, laneZ + cz);
            stripe.rotation.x = 0.52;
            grp.add(stripe);
          }

          grp.add(header, headerTrim, kickplate);
        }
      }
      if (!isLow) {
        // Ch III observer render-in: collect per-item fadeable solids + outline materials once (no per-frame traversal).
        const bulkMats = new Set<THREE.Material>();
        const bulkWires: THREE.LineBasicMaterial[] = [];
        grp.traverse((o) => {
          if ((o as THREE.LineSegments).isLineSegments) {
            const lm = (o as THREE.LineSegments).material as THREE.LineBasicMaterial;
            lm.opacity = 0.9;
            bulkWires.push(lm);
          } else if ((o as THREE.Mesh).isMesh) {
            const m = (o as THREE.Mesh).material as THREE.Material;
            m.transparent = true;
            m.opacity = 0.1;
            bulkMats.add(m);
          }
        });
        grp.userData.bulkMats = [...bulkMats];
        grp.userData.bulkWires = bulkWires;
        // Lock-in LIGHT pop: remember each lit solid's base emissive so the flare can settle back exactly.
        const bulkLit: THREE.MeshStandardMaterial[] = [];
        for (const m of bulkMats) {
          if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) bulkLit.push(m as THREE.MeshStandardMaterial);
        }
        grp.userData.bulkLit = bulkLit;
        grp.userData.bulkLitBase = bulkLit.map((m) => ({ hex: m.emissive.getHex(), k: m.emissiveIntensity }));
      }
      grp.position.set(cx, 0, 0);
      return { mesh: grp };
    }

    if (item.kind === 'iris_gate') {
      // Ch IV monumental photonic aperture (see RetinaAperture): opening = getIrisOpening, centred on getItemY.
      const aperture = new RetinaAperture(item, cx, zPos);
      aperture.root.userData.irisFx = aperture;
      return { mesh: aperture.root };
    }

    if (item.kind === 'twin_cue') {
      // Ch IV Lead-mode cue: a small hollow white-gold beat diamond on the twin's plane (just under the glass) that
      // flashes as the twin jumps. Hollow + lead colour so it never reads as a (solid magenta) twin hazard.
      const grp = new THREE.Group();
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.5, depthWrite: false });
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 1.4), lineMat);
      line.position.y = -0.03;
      const glyphMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.6, depthWrite: false });
      const glyph = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 4, 4), glyphMat);
      glyph.position.set(0, -0.24, 0.62);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffd0dc,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(this.pulseRingGeom, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.04;
      ring.visible = false;
      grp.add(line, glyph, ring);
      const cueFx: CueFx = { glyph, glyphMat, lineMat, ring, ringMat, wasTriggered: false, flashStart: null };
      grp.userData.cueFx = cueFx;
      grp.position.set(cx, 0, zPos);
      return { mesh: grp };
    }

    if (item.kind === 'veil_beam' || item.kind === 'veil_pillar') {
      const col = item.kind === 'veil_beam' ? 0xff4488 : 0xffaa44;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(item.w, item.h, 1.05),
        new THREE.MeshBasicMaterial({ color: col })
      );
      m.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(item.w + 0.24, item.h + 0.24, 1.3),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.26 })
        )
      );
      m.position.set(cx, cy, zPos);
      return { mesh: m };
    }

    return null;
  }

  public processEvents(events: SimEvent[], visualEra: EraId, hero?: HeroState): void {
    const pal = this.getPalette(visualEra);
    for (const ev of events) {
      const z = ev.z ?? 0;
      if (ev.type === 'jump' && visualEra >= 2) {
        this.particles.burst(ev.x + 0.4, ev.y + 0.1, z, 7, pal.accent, 4.5, 0.14, 0.35);
      } else if (ev.type === 'relay') {
        this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 14, 0x38f2ff, 7.0, 0.18, 0.45);
        this.addShake(0.12);
      } else if (ev.type === 'qualia') {
        // Twin pickups (detail 'twin') arrive in world space under the glass: rose-gold sparks.
        this.particles.burst(ev.x, ev.y, z, 24, ev.detail === 'twin' ? 0xffc0a0 : 0xffd700, 8.5, 0.2, 0.55);
      } else if (ev.type === 'gate') {
        if (ev.detail === 'double_slit') {
          // Two coherent circular wavefront ripples emerging from the upper and lower slits!
          this.spawnWavePulse(ev.x + 0.5, 2.0, z, 0x5ef2ff, 'ripple', 0.9, 0.25, 5.6, 0.88);
          this.spawnWavePulse(ev.x + 0.5, 4.2, z, 0xffd24c, 'ripple', 0.9, 0.25, 5.6, 0.82);
          this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 28, 0x5ef2ff, 9.5, 0.2, 0.58);
          this.addShake(0.22);
          this.triggerFlash(0.32);
        } else if (ev.detail === 'observer_gate') {
          // Photon Detector measurement: bright golden scan flash + contracting wave-collapse ring!
          this.spawnWavePulse(ev.x + 0.5, 3.2, z, 0xffd24c, 'beam_flash', 0.42, 1.0, 1.0, 0.65);
          this.spawnWavePulse(ev.x + 0.5, ev.y + 0.5, z, 0xffd24c, 'collapse_ring', 0.34, 3.4, 0.38, 0.95);
          this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 24, 0xffd24c, 8.5, 0.18, 0.5);
          this.addShake(0.24);
          this.triggerFlash(0.36);
        } else if (ev.detail === 'trace_b' || ev.detail === 'trace_a') {
          const viaCol = ev.detail === 'trace_b' ? 0xd88cff : 0x44ff99;
          this.spawnWavePulse(ev.x + 0.5, ev.y + 0.6, z, viaCol, 'ripple', 0.55, 0.3, 3.8, 0.9);
          this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 24, viaCol, 8.5, 0.18, 0.52);
          this.addShake(0.18);
          this.triggerFlash(0.26);
        } else {
          this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 22, 0x5ef2ff, 9.0, 0.2, 0.55);
          this.addShake(0.2);
          this.triggerFlash(0.28);
        }
        // Shared portal-pass FX on top of the bespoke one: the portal flares and a shockwave crosses its plane.
        for (const v of this.visuals) {
          if (v.portal && v.item.x === ev.x && v.item.gateKind === ev.detail) {
            this.portalPassFx(v, visualEra, hero);
            break;
          }
        }
      } else if (ev.type === 'iris_pass') {
        // The light enters the eye: the aperture blooms (RetinaAperture flare) and a warm spray of light follows.
        for (const v of this.visuals) {
          if (v.iris && Math.abs(v.item.x + v.item.w - ev.x) < 0.05) v.iris.triggerPass(this.lastTime);
        }
        this.particles.burst(ev.x, ev.y, z, 34, 0xffe2a8, 9.5, 0.2, 0.75);
        this.particles.burst(ev.x, ev.y, z, 14, 0xf4a08c, 7.0, 0.16, 0.6);
      } else if (ev.type === 'twin_jump') {
        // Soft rose-gold ripple on the glass where the twin pushes off.
        this.spawnWavePulse(ev.x + 0.5, -0.02, z, 0xffa8a0, 'ripple', 0.55, 0.3, 2.4, 0.75, true);
        this.particles.burst(ev.x + 0.5, -0.15, z, 6, 0xffb8c8, 3.5, 0.11, 0.3);
      } else if (ev.type === 'phase_shift') {
        this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 18, 0xffffff, 8.0, 0.18, 0.4);
        this.triggerFlash(0.38);
        this.addShake(0.16);
      } else if (ev.type === 'shield_absorb') {
        this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 22, 0x5ef2ff, 9.5, 0.22, 0.5);
        this.addShake(0.35);
        this.triggerFlash(0.45);
      } else if (ev.type === 'collapse') {
        const twin = ev.detail === 'twin';
        this.collapseWho = twin ? 'twin' : 'hero';
        if (twin) {
          // The Echo Twin fractures exactly like the hero does, in rose-gold (ev.y = twin world bottom).
          this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 30, 0xff8fb8, 11.5, 0.22, 0.62);
          this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 10, 0xffd27a, 9.0, 0.18, 0.5);
          this.spawnWavePulse(ev.x + 0.5, ev.y + 0.5, z, 0xff9ac0, 'collapse_ring', 0.34, 3.0, 0.4, 0.9);
        } else {
          this.particles.burst(
            ev.x + 0.5,
            ev.y + 0.5,
            z,
            visualEra === 1 ? 14 : visualEra === 2 ? 20 : 38,
            visualEra === 1 ? 0xffffff : visualEra === 2 ? 0xd86a6e : pal.haz,
            11.5,
            0.22,
            0.62
          );
        }
        this.addShake(0.5);
        this.triggerFlash(0.4);
      }
      // 'chapter_complete': main.ts drives the exit fly-in (beginPortalExit / releasePortalExit).
    }
  }

  public render(
    dt: number,
    time: number,
    musicTime: number,
    hero: HeroState,
    chapter: CompiledChapter,
    visualEra: EraId,
    spectrum: SpectrumData,
    progress: number,
    veilMembranesLeft: number,
    ghost: GhostSample | null,
    epilogueMode: boolean
  ): void {
    // Full-Circle Epilogue Mode: single calm 1974 green phosphor pixel floating in infinite starry cosmos!
    this.epiloguePixel.visible = epilogueMode;
    this.chapterGroup.visible = !epilogueMode;

    if (epilogueMode) {
      this.heroGroup.visible = false;
      this.heroRailGlow.visible = false;
      this.waveRibbon.update(false, 0, 0, 0, 0, time, 0x5ef2ff, 0xffd24c, 0);
      this.mirrorGroup.visible = false;
      this.mirrorTether.visible = false;
      this.twinRibbon.update(false, 0, 0, 0, 0, time, 0xff8fb8, 0xffd27a, 0);
      this.ghostMesh.visible = false;
      this.veil.update(dt, time, 0, spectrum.bass, 0, false);

      this.camera.position.set(0, 0, 12);
      this.camera.lookAt(0, 0, 0);
      this.camera.fov = 42;
      this.camera.updateProjectionMatrix();

      this.epiloguePixel.position.set(0, 2.35 + Math.sin(time * 1.4) * 0.2, 0);
      this.epiloguePixel.rotation.y = Math.sin(time * 0.5) * 0.25;
      const pulse = 1.0 + Math.sin(time * 2.2) * 0.06;
      this.epiloguePixel.scale.setScalar(pulse);

      const camDir = new THREE.Vector3();
      this.camera.getWorldDirection(camDir);
      this.skyMesh.position.copy(this.camera.position).addScaledVector(camDir, 90);
      this.skyMesh.quaternion.copy(this.camera.quaternion);
      this.skyMesh.scale.set(2.2, 2.2, 1);

      this.skyMat.uniforms.uTime.value = time;
      this.skyMat.uniforms.uEpilogue.value = 1.0;
      this.skyMat.uniforms.uBass.value = 0.2;

      this.env.update(visualEra, 0, time, spectrum, false, false, true);
      this.post.render(this.scene, this.camera, {
        time,
        era: 5,
        bass: 0.15,
        progress: 1,
        chrono: 0,
        flash: this.flash,
        riftSplitX: 0,
        viewportTilt: 0,
        lensFlare: 0,
        lensFlareX: 0.5,
        lensFlareY: 0.5
      });
      this.flash = Math.max(0, this.flash - dt * 1.5);
      return;
    }

    this.skyMat.uniforms.uEpilogue.value = 0.0;
    this.lastTime = time;
    if (hero.alive) this.collapseWho = null;
    this.updatePortalExit(dt, time, hero);
    const exitGone = this.exitState === EXIT_RELEASED;

    // 1. Hero: Particle Square OR Uncollapsed Wave Ribbon!
    const hx = hero.x + 0.5;
    const hy = hero.y + 0.5;
    const hz = hero.z;

    const blinkHide = hero.invulnTimer > 0 && Math.floor(time * 24) % 2 === 1;
    // When the Echo Twin collapses, the hero stays frozen in view while the twin fractures.
    this.heroGroup.visible =
      (hero.alive || (this.collapseWho === 'twin' && hero.mirrorActive)) && !hero.waveForm && !blinkHide && !exitGone;
    this.heroRailGlow.visible = hero.alive && visualEra === 2 && !hero.waveForm;

    if (hero.alive) {
      this.heroGroup.position.set(hx, hy, hz);
      this.heroGroup.rotation.z = hero.inCorridor3D ? 0 : hero.rotation;
      this.heroGroup.rotation.x = hero.inCorridor3D ? -hero.rotation * 0.5 : 0;
      this.heroGroup.scale.set(hero.scaleX, hero.scaleY, 1);
      if (this.exitState === EXIT_FLYING) {
        // Drawn into the final portal: spinning faster and faster as it shrinks into a point of light
        this.heroGroup.scale.multiplyScalar(this.exitShrink());
        this.heroGroup.rotation.z += this.exitSpin;
      }
      this.shieldMesh.visible = hero.shieldCharges > 0;
      if (this.shieldMesh.visible) this.shieldMesh.rotation.y = time * 2.2;

      // Ch II Parallel Bus visual cue: hero & floor contact anchor shift cleanly Gold (Trace A) <-> Electric Violet (Trace B)!
      if (visualEra === 2) {
        const onB = hero.busLayer === 'b';
        const hMat = this.heroBox.material as THREE.MeshStandardMaterial;
        const hIn = this.heroInner.material as THREE.MeshBasicMaterial;
        hMat.color.setHex(onB ? 0xe4adff : 0xffd24c);
        hMat.emissive.setHex(onB ? 0x9b44ff : 0xffa800);
        hMat.emissiveIntensity = onB ? 0.72 : 0.5;
        hIn.color.setHex(onB ? 0x1e0e38 : 0x0c242a);

        this.heroRailGlow.position.set(hx, 0.06, hz);
        const railScale = Math.max(0.55, 1.0 - hero.y * 0.09);
        this.heroRailGlow.scale.set(railScale, 1, railScale);
        const rMat = this.heroRailGlow.material as THREE.MeshBasicMaterial;
        rMat.color.setHex(onB ? 0xe096ff : 0xffd24c);
        rMat.opacity = onB ? 0.85 : 0.58;
      }

      const wavePrimary =
        visualEra === 2
          ? 0xffd24c
          : visualEra === 4
            ? 0xffb84d
            : visualEra === 6 && hero.quantumPhase === 'retro'
              ? 0x44ff77
              : 0x5ef2ff;
      const waveSecondary =
        visualEra === 2
          ? 0x5ef2ff
          : visualEra === 4
            ? hero.mirrorActive
              ? 0xfff0c8 // rose belongs to the twin's ribbon while the duet is active
              : 0xff66aa
            : visualEra === 6 && hero.quantumPhase === 'retro'
              ? 0xffffff
              : 0xc088ff;
      const audioPulse = Math.min(1, spectrum.bass * 0.65 + spectrum.mid * 0.35);
      this.waveRibbon.update(
        hero.waveForm && !blinkHide && !exitGone,
        hx,
        hy,
        hz,
        hero.vy,
        time,
        wavePrimary,
        waveSecondary,
        audioPulse
      );

      this.trailTimer += dt;
      if (!hero.waveForm && !exitGone && this.trailTimer >= 0.028) {
        this.trailTimer = 0;
        this.particles.trail(hero.x, hero.y + 0.45, hz, visualEra);
      }
    } else {
      this.waveRibbon.update(false, hx, hy, hz, 0, time, 0x5ef2ff, 0xffd24c, 0);
    }

    if (this.ch3Trap) this.ch3Trap.mat.uniforms.uTime.value = time;

    // Update Double-Slit chamber two-source interference backdrop & transient wave collapse pulses
    if (this.chamberInterferenceMat) {
      this.chamberInterferenceMat.uniforms.uTime.value = time;
      this.chamberInterferenceMat.uniforms.uBass.value = spectrum.bass;
    }
    for (let i = this.wavePulses.length - 1; i >= 0; i--) {
      const fx = this.wavePulses[i];
      fx.age += dt;
      if (fx.age < 0) continue; // staggered (delayed) pulse not started yet
      fx.mesh.visible = true;
      const p = Math.min(1, fx.age / fx.duration);
      if (p >= 1) {
        this.waveFxGroup.remove(fx.mesh);
        fx.mat.dispose();
        this.wavePulses.splice(i, 1);
        continue;
      }
      const ease = fx.kind === 'collapse_ring' ? p * p : 1 - Math.pow(1 - p, 2.2);
      if (fx.kind === 'beam_flash') {
        fx.mesh.scale.set(1.0 + (1 - p) * 0.75, 1.0, 1.0);
        fx.mat.opacity = fx.startOpacity * (1 - p);
      } else if (fx.kind === 'portal_ring' || fx.kind === 'portal_disc') {
        const e = 1 - (1 - p) * (1 - p) * (1 - p);
        const s = fx.startScale + (fx.endScale - fx.startScale) * e;
        fx.mesh.scale.set(s * fx.sx, s, s);
        fx.mat.opacity = fx.startOpacity * (fx.kind === 'portal_disc' ? (1 - p) * (1 - p) : Math.pow(1 - p, 1.4));
      } else {
        const s = fx.startScale + (fx.endScale - fx.startScale) * ease;
        fx.mesh.scale.setScalar(s);
        fx.mat.opacity = fx.startOpacity * (1 - p);
      }
    }

    // 2. Echo Twin (Ch IV): lives under the glass at the hero's x. World box = [mirrorY, mirrorY + 1].
    this.updateTwin(dt, time, musicTime, hero, chapter, visualEra, spectrum);

    // 3. Best-run Ghost
    if (ghost && hero.alive && visualEra >= 2) {
      this.ghostMesh.visible = true;
      this.ghostMesh.position.set(ghost.x + 0.5, ghost.y + 0.5, ghost.z);
      this.ghostMesh.rotation.z = ghost.rot;
    } else {
      this.ghostMesh.visible = false;
    }

    // 4. Dynamic Item Updates (bobbing, Observer materialization, Qualia spin, Quantum Phase opacity)
    // Reflections of the hero's world recede while the Echo Twin owns the space under the glass.
    const reflectK = 1 - 0.85 * this.mirrorBlend;
    // Caustic splinters crackle for the first ~0.14 beat after each beat (a sharp, stepped jolt, then stillness).
    const splinterBeats = musicTime / (60 / chapter.meta.bpm);
    const splinterPhase = splinterBeats - Math.floor(splinterBeats);
    const splinterCrackle = splinterPhase < 0.14 ? 1 - splinterPhase / 0.14 : 0;
    const splinterTick = Math.floor(time * 28);
    this.irisFocus = 0;
    this.irisFlare = 0;
    for (const v of this.visuals) {
      const it = v.item;
      if (it.collected) {
        v.mesh.visible = false;
        if (v.mirrorMesh) v.mirrorMesh.visible = false;
        continue;
      }

      // hiddenUntilNear: invisible until ~6u ahead of the hero, fades in over ~2u.
      let fade = 1;
      if (it.hiddenUntilNear) {
        const f = Math.max(0, Math.min(1, (6 - (it.x - hero.x)) / 2));
        fade = f * f * (3 - 2 * f);
        if (v.fadeMats && v.fadeBase) {
          for (let i = 0; i < v.fadeMats.length; i++) v.fadeMats[i].opacity = v.fadeBase[i] * fade;
        }
      }
      v.mesh.visible = fade > 0.002;
      if (v.mirrorMesh && v.mirrorMat) {
        v.mirrorMesh.visible = v.mesh.visible;
        v.mirrorMat.opacity = v.mirrorBaseOpacity * reflectK * fade;
      }
      if (!v.mesh.visible) continue;

      let bobDy = 0;
      if (it.bobAmp && it.kind !== 'iris_gate') {
        bobDy = getItemY(it, musicTime) - it.y;
        v.mesh.position.y = v.baseY + v.ySign * bobDy;
        if (v.mirrorMesh) v.mirrorMesh.position.y = -(v.baseY + bobDy);
      }

      // Ch II Parallel Bus depth dimming: Trace A becomes translucent while hero rides Trace B!
      if (visualEra === 2 && it.busLayer === 'a' && v.solidMat && typeof v.solidMat.opacity === 'number') {
        const onB = hero.busLayer === 'b';
        v.solidMat.opacity = onB ? (it.visualStyle === 'transistor_lock' ? 0.26 : 0.34) : 1.0;
        if (it.visualStyle === 'transistor_lock') {
          v.mesh.traverse((child) => {
            const m = (child as THREE.Mesh).material as THREE.Material & {
              opacity?: number;
              transparent?: boolean;
            };
            if (m && m !== v.solidMat && m.transparent && typeof m.opacity === 'number') {
              m.opacity = onB ? 0.34 : 0.85;
            }
          });
        }
      }

      // Ch III OBSERVER PLATFORMS: wireframe outline flares bright white-cyan as it locks into solid 3D geometry!
      if (it.observerMaterialize && v.solidMat && typeof v.solidMat.opacity === 'number') {
        const distAhead = it.x - hero.x;
        const t = Math.max(0, Math.min(1, 1 - (distAhead - 5.0) / 8.5));
        v.solidMat.opacity = 0.06 + t * 0.94;
        for (const child of v.mesh.children) {
          if ((child as THREE.LineSegments).isLineSegments) {
            const lm = (child as THREE.LineSegments).material as THREE.LineBasicMaterial;
            if (t > 0.15 && t < 0.88) lm.color.setHex(0xa8fcff);
            else if (t >= 0.88) lm.color.setHex(0x00e5ff);
            else lm.color.setHex(0x2884a8);
          }
        }
        // Lock-in LIGHT pop (no scale change): the first frame t crosses 0.88 the emissive + outline flare toward
        // white-cyan, then settle back (fast attack, ease-out decay ~0.3s). Re-arms when t drops below 0.88.
        const ud = v.mesh.userData as { obsPopStart?: number; obsBaseEmissive?: number; obsBaseK?: number };
        const sm = v.solidMat as THREE.MeshStandardMaterial;
        if (sm.isMeshStandardMaterial && ud.obsBaseEmissive === undefined) {
          ud.obsBaseEmissive = sm.emissive.getHex();
          ud.obsBaseK = sm.emissiveIntensity;
        }
        let flare = 0;
        if (t >= 0.88) {
          if (ud.obsPopStart === undefined) ud.obsPopStart = time;
          flare = this.lockInFlare(time - ud.obsPopStart);
        } else if (ud.obsPopStart !== undefined) {
          ud.obsPopStart = undefined;
        }
        if (sm.isMeshStandardMaterial && ud.obsBaseEmissive !== undefined) {
          sm.emissive.setHex(ud.obsBaseEmissive).lerp(this.flareEmissive, flare * 0.55);
          sm.emissiveIntensity = (ud.obsBaseK ?? 0.5) + 0.55 * flare;
        }
        if (flare > 0) {
          for (const child of v.mesh.children) {
            if ((child as THREE.LineSegments).isLineSegments) {
              ((child as THREE.LineSegments).material as THREE.LineBasicMaterial).color.lerp(this.flareWire, flare);
            }
          }
        }
      }

      // Ch III BULKHEAD OBSERVER RENDER-IN: wire silhouette always visible; solids fade 0.1 @24u -> 1.0 @9u ahead.
      {
        const bud = v.mesh.userData as {
          bulkMats?: THREE.Material[];
          bulkWires?: THREE.LineBasicMaterial[];
          bulkPopStart?: number;
          bulkLit?: THREE.MeshStandardMaterial[];
          bulkLitBase?: { hex: number; k: number }[];
        };
        if (bud.bulkMats && bud.bulkWires) {
          const dAhead = it.x + it.w * 0.5 - hero.x;
          const t = Math.max(0, Math.min(1, (24 - dAhead) / 15));
          const op = 0.1 + 0.9 * t * t * (3 - 2 * t);
          for (const m of bud.bulkMats) m.opacity = op;
          const wc = t > 0.12 && t < 0.88 ? 0xa8fcff : t >= 0.88 ? 0x00e5ff : 0x3a78c0;
          for (const lm of bud.bulkWires) {
            lm.color.setHex(wc);
            lm.opacity = t > 0.12 && t < 0.88 ? 1 : 0.9;
          }
          // Lock-in LIGHT pop (same language as observer platforms; scale never changes).
          let flare = 0;
          if (t >= 0.88) {
            if (bud.bulkPopStart === undefined) bud.bulkPopStart = time;
            flare = this.lockInFlare(time - bud.bulkPopStart);
          } else if (bud.bulkPopStart !== undefined) {
            bud.bulkPopStart = undefined;
          }
          if (bud.bulkLit && bud.bulkLitBase) {
            for (let i = 0; i < bud.bulkLit.length; i++) {
              const m = bud.bulkLit[i];
              const b = bud.bulkLitBase[i];
              m.emissive.setHex(b.hex).lerp(this.flareEmissive, flare * 0.5);
              m.emissiveIntensity = b.k + 0.6 * flare;
            }
          }
          if (flare > 0) for (const lm of bud.bulkWires) lm.color.lerp(this.flareWire, flare);
        }
      }

      if (v.iris) {
        this.updateIris(v, dt, time, musicTime, hero.x, chapter, fade);
      } else if (v.cue) {
        this.updateCue(v, hero, time, fade);
      } else if (it.kind === 'qualia') {
        v.mesh.rotation.y = time * 3.2;
        v.mesh.position.y = v.baseY + v.ySign * bobDy + Math.sin(time * 3.8 + it.id) * 0.14;
      } else if (it.kind === 'hazard' && it.visualStyle === 'caustic_knot' && visualEra === 4) {
        // Caustic splinter: dead still between beats; on the beat the shards jolt outward with a stepped jitter
        // and the fracture lines flash hot, then snap back.
        const ud = v.mesh.userData as { splinterHot?: THREE.MeshBasicMaterial[]; splinterHotBase?: THREE.Color[] };
        for (const child of v.mesh.children) {
          const sd = child.userData as { splinterShard?: boolean; baseRot?: number; seed?: number };
          if (!sd.splinterShard) continue;
          const j = Math.sin((splinterTick + (sd.seed ?? 0)) * 91.7 + it.id * 13.1);
          child.rotation.z = (sd.baseRot ?? 0) + splinterCrackle * j * 0.09;
          child.scale.set(1, 1 + splinterCrackle * (0.07 + 0.05 * Math.abs(j)), 1);
        }
        if (ud.splinterHot && ud.splinterHotBase) {
          const flick = splinterCrackle > 0 ? 1 + splinterCrackle * (splinterTick % 2 === 0 ? 0.6 : 0.25) : 1;
          for (let i = 0; i < ud.splinterHot.length; i++) {
            ud.splinterHot[i].color.copy(ud.splinterHotBase[i]).multiplyScalar(flick);
          }
        }
      } else if (it.kind === 'hazard' && visualEra === 2) {
        // Subtle 1987 chip-clock electrical crackle on Short-Circuit Arcs
        for (const child of v.mesh.children) {
          if (child.userData.isArc) {
            const tick = Math.floor(time * 6 + it.id * 3);
            child.scale.x = tick % 2 === 0 ? 1 : -1;
            child.scale.y = 0.94 + (tick % 3) * 0.04;
          }
        }
      } else if (it.kind === 'capacitor') {
        for (const child of v.mesh.children) {
          if (child.userData.isPulse) {
            const by = (child.userData.baseY as number) ?? 0.44;
            child.position.y = by + Math.sin(time * 5.2 + it.id) * 0.08;
            child.scale.setScalar(1.0 + spectrum.bass * 0.18);
          }
        }
      } else if (it.kind === 'relay') {
        v.mesh.rotation.z = time * 2.6;
        v.mesh.scale.setScalar(it.triggered ? 0.01 : 1.0 + spectrum.bass * 0.2);
        for (const child of v.mesh.children) {
          if (child.userData.isGimbal) {
            child.rotation.x = time * 3.4 + it.id;
            child.rotation.y = time * 2.4;
          }
        }
      } else if (it.kind === 'gate') {
        for (const child of v.mesh.children) {
          if (child.userData.isSpinRing) {
            child.rotation.z = time * 1.4;
          }
        }
        const mp = v.mesh.userData.mirrorPortal as
          | {
              fields: THREE.MeshBasicMaterial[];
              ripples: THREE.Mesh[];
              rippleMats: THREE.MeshBasicMaterial[];
              seamMat: THREE.MeshBasicMaterial;
            }
          | undefined;
        if (mp) {
          // Mirror exit portal: a ripple crosses both fields on every beat; the whole portal warms on approach.
          const near = Math.max(0, Math.min(1, (16 - (it.x - hero.x)) / 12));
          const pulse = (1 - splinterPhase) * (1 - splinterPhase);
          for (const m of mp.fields) m.opacity = (0.14 + 0.1 * near + 0.07 * pulse) * fade;
          const rs = 0.3 + 0.72 * splinterPhase;
          for (const r of mp.ripples) r.scale.set(0.78 * rs, rs, rs);
          for (const m of mp.rippleMats) m.opacity = 0.6 * (1 - splinterPhase) * (0.35 + 0.65 * near) * fade;
          mp.seamMat.opacity = (0.5 + 0.3 * near + 0.2 * pulse) * fade;
        }
        if (
          it.requireAperture ||
          it.gateKind === 'double_slit' ||
          it.gateKind === 'observer_gate' ||
          it.gateKind === 'trace_b' ||
          it.gateKind === 'trace_a'
        ) {
          v.mesh.scale.set(1.0 + spectrum.bass * 0.08, 1.0, 1.0);
        } else {
          v.mesh.scale.set(1.0 + spectrum.bass * 0.12, 1.0 + spectrum.bass * 0.12, 1);
        }
        // Portal pass: the ring flares open (fast attack) and settles back in ~0.5 s.
        let pop = 0;
        if (v.passAge >= 0) {
          v.passAge += dt;
          const a = v.passAge;
          pop = a < 0.07 ? a / 0.07 : Math.exp(-(a - 0.07) * 7.5);
          if (a > 0.75) {
            v.passAge = -1;
            pop = 0;
          }
        }
        const doorScale = v === this.exitVisual ? this.exitDoorScale(time) : 1 + 0.3 * pop;
        if (v.doorways && v.doorways.length > 0) {
          for (const d of v.doorways) d.scale.setScalar(doorScale);
        } else if (doorScale !== 1) {
          v.mesh.scale.x *= doorScale;
          v.mesh.scale.z *= doorScale;
        }
      }

      if (it.realityMask && it.realityMask !== 'any') {
        const solid = it.realityMask === hero.quantumPhase;
        v.mesh.traverse((child) => {
          const m = (child as THREE.Mesh).material as THREE.Material & {
            opacity?: number;
            transparent?: boolean;
          };
          if (m && typeof m.opacity === 'number') {
            m.transparent = true;
            m.opacity = solid ? 0.96 : 0.14;
          }
        });
      }
    }

    // 5. Dynamic Camera Rig
    this.updateCamera(dt, time, hero, visualEra, progress, spectrum.bass);

    const camDir = this.camDir;
    this.camera.getWorldDirection(camDir);
    this.skyMesh.position.copy(this.camera.position).addScaledVector(camDir, 95);
    this.skyMesh.quaternion.copy(this.camera.quaternion);
    this.skyMesh.scale.set(2.2, 2.2, 1);

    this.skyMat.uniforms.uTime.value = time;
    this.skyMat.uniforms.uEra.value = visualEra;
    this.skyMat.uniforms.uBass.value = spectrum.bass;
    this.skyMat.uniforms.uChrono.value = hero.chronoActive ? 1.0 : 0.0;
    this.skyMat.uniforms.uQuantumRetro.value = hero.quantumPhase === 'retro' ? 1.0 : 0.0;

    // 6. Environment, Dissolving Veil Iris & Particles
    this.env.update(
      visualEra,
      hero.x,
      time,
      spectrum,
      hero.inCorridor3D || this.corridorBlend > 0.04,
      hero.waveForm || hero.gravityDir === -1,
      false,
      hero.busLayer,
      hero.corridorZOffset,
      visualEra === 4 ? this.mirrorBlend : 0
    );
    this.veil.update(dt, time, hero.x, spectrum.bass, veilMembranesLeft, Boolean(chapter.hasVeil) && progress > 0.1);
    this.particles.update(dt * hero.timeScale);

    // 7. Ch VI Quantum Rift Split Sweep
    const targetSplit =
      visualEra === 6
        ? hero.quantumPhase === 'retro'
          ? 0.85 + Math.sin(time * 2.2) * 0.025
          : 0.16 + Math.sin(time * 2.2) * 0.025
        : 0;
    this.riftSplitX += (targetSplit - this.riftSplitX) * Math.min(1, dt * 11);

    const viewportTilt =
      visualEra === 6 && progress > 0.58
        ? Math.sin(time * 2.2) * 0.04 * ((progress - 0.58) / 0.42)
        : 0;

    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.shake = Math.max(0, this.shake - dt * 2.2);

    // Ch IV aperture crossing: warm anamorphic lens flare anchored on the pupil's screen position.
    let lensFlare = 0;
    const flareNdc = this.irisFlareNdc;
    if (this.irisFlare > 0.001) {
      flareNdc.copy(this.irisFlarePos).project(this.camera);
      if (flareNdc.z < 1) lensFlare = this.irisFlare;
    }
    // Chapter exit release: the same lens flare, tinted to the portal's accent, at the portal centre.
    let flareTint: THREE.Color | undefined;
    if (this.exitFlare > 0.001 && this.exitFlare > lensFlare) {
      flareNdc.copy(this.exitFlarePos).project(this.camera);
      if (flareNdc.z < 1) {
        lensFlare = this.exitFlare;
        flareTint = this.exitFlareTint;
      }
    }

    this.post.render(this.scene, this.camera, {
      time,
      era: visualEra,
      bass: spectrum.bass,
      progress,
      chrono: hero.chronoActive ? 1.0 : 0.0,
      flash: this.flash,
      riftSplitX: this.riftSplitX,
      viewportTilt,
      lensFlare,
      lensFlareX: flareNdc.x * 0.5 + 0.5,
      lensFlareY: flareNdc.y * 0.5 + 0.5,
      lensFlareTint: flareTint
    });
  }

  /**
   * Ch IV chapter exit (Retinal Horizon Aperture) as a MIRROR PORTAL: the same era-4 lens doorway as the
   * mirror_sync gate that wakes the twin (obsidian bezel, glowing ring, translucent field, emitter pedestal),
   * built twice: the hero's amber half above the glass and its exact reflection in the twin's rose below it,
   * joined through the glass by a white-gold seam and the sync glyph (you above, the twin directly below).
   * Visual only: the exit hitbox is still the upper aperture (item.y .. item.y + item.h).
   * Local frame: origin = upper ring centre (world y = ringCenterY); the glass is at local y = -ringCenterY.
   */
  private buildMirrorExitPortal(grp: THREE.Group, item: LevelItem, ringCenterY: number, ringTall: number): void {
    const glassY = -ringCenterY;
    const fields: THREE.MeshBasicMaterial[] = [];
    const ripples: THREE.Mesh[] = [];
    const rippleMats: THREE.MeshBasicMaterial[] = [];

    const makeHalf = (twin: boolean): void => {
      const col = twin ? 0xff7eb6 : 0xffb84d;
      const ringCol = twin ? 0xff9cc8 : 0xffc84a;
      const half = new THREE.Group();
      const doorway = new THREE.Group();
      // A touch more open than the mirror_sync doorway (-0.42 PI) so both apertures still read as rings at the
      // crossing, where the camera (ahead of the hero) sees them nearly edge-on.
      doorway.rotation.y = -Math.PI * 0.37;
      doorway.userData.isDoorway = true;
      const bezel = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * 0.46, 0.15, 12, 40),
        new THREE.MeshStandardMaterial({
          color: 0x100c1e,
          emissive: twin ? 0x3a1030 : 0x3a2010,
          emissiveIntensity: 0.5,
          metalness: 0.88,
          roughness: 0.16
        })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * 0.4, 0.07, 10, 40),
        new THREE.MeshBasicMaterial({ color: ringCol })
      );
      // Thin outer hairline: the lens's outer meniscus
      const hair = new THREE.Mesh(
        new THREE.TorusGeometry(ringTall * 0.53, 0.022, 6, 48),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false })
      );
      const fieldMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      fields.push(fieldMat);
      const field = new THREE.Mesh(new THREE.CircleGeometry(ringTall * 0.4, 36), fieldMat);
      // Beat ripple travelling outward across the field (both halves in sync: one wave, two sides)
      const rippleMat = new THREE.MeshBasicMaterial({
        color: ringCol,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      rippleMats.push(rippleMat);
      const ripple = new THREE.Mesh(new THREE.TorusGeometry(ringTall * 0.4, 0.035, 6, 40), rippleMat);
      ripples.push(ripple);
      for (const o of [bezel, ring, hair, field, ripple]) o.scale.set(0.78, 1.0, 1.0);
      doorway.add(bezel, hair, ring, field, ripple);
      half.add(doorway);

      // Emitter pedestal from the glass up to the aperture (the Universal Portal Jump Law look)
      const pedH = item.y;
      if (pedH > 0.1) {
        const pedGeom = new THREE.BoxGeometry(1.06, pedH, 0.72);
        const ped = new THREE.Mesh(
          pedGeom,
          new THREE.MeshStandardMaterial({
            color: 0x0d1b24,
            emissive: twin ? 0x2a1028 : 0x1a1426,
            emissiveIntensity: 0.45,
            roughness: 0.45,
            metalness: 0.4
          })
        );
        ped.position.y = glassY + pedH * 0.5;
        const pedWire = new THREE.LineSegments(new THREE.EdgesGeometry(pedGeom), new THREE.LineBasicMaterial({ color: col }));
        pedWire.position.y = ped.position.y;
        const collar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.82), new THREE.MeshBasicMaterial({ color: col }));
        collar.position.y = glassY + pedH - 0.05;
        half.add(ped, pedWire, collar);
      }
      if (twin) {
        // Exact reflection in the glass
        half.scale.y = -1;
        half.position.y = 2 * glassY;
      }
      grp.add(half);
    };
    makeHalf(false);
    makeHalf(true);

    // The seam where the two halves meet: a white-gold line across the glass and a thread of light down the
    // front of both pedestals (amber above, rose below), so the portal reads as ONE aperture through the glass.
    const seamMat = new THREE.MeshBasicMaterial({
      color: 0xfff0c8,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const seam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.05), seamMat);
    seam.position.set(0, glassY, 0.42);
    grp.add(seam);
    if (item.y > 0.1) {
      for (const twin of [false, true]) {
        const thread = new THREE.Mesh(
          new THREE.PlaneGeometry(0.05, item.y - 0.12),
          new THREE.MeshBasicMaterial({ color: twin ? 0xff7eb6 : 0xffb84d, transparent: true, opacity: 0.8, depthWrite: false })
        );
        thread.position.set(0, glassY + (twin ? -1 : 1) * (item.y - 0.12) * 0.5, 0.38);
        grp.add(thread);
      }
    }

    // Sync glyph at the glass (as on the mirror_sync gate): gold dot = you, rose dot = the twin directly below.
    const glyph = new THREE.Group();
    const dotGeom = new THREE.CircleGeometry(0.15, 18);
    const youDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    youDot.position.y = 0.3;
    const twinDot = new THREE.Mesh(dotGeom, new THREE.MeshBasicMaterial({ color: 0xff7eb6 }));
    twinDot.position.y = -0.3;
    glyph.add(youDot, twinDot);
    glyph.position.set(0, glassY, 0.44);
    grp.add(glyph);

    grp.userData.mirrorPortal = { fields, ripples, rippleMats, seamMat };
  }

  private causticKnotKey(item: LevelItem, x: number): string {
    return `${Math.round(x * 100)}|${item.y}|${item.mirror ?? 'top'}|${item.dir ?? 'up'}`;
  }

  /**
   * Ch IV mirrored Wave Form hazard ('caustic_knot'): a CAUSTIC SPLINTER. A shattered fragment of the eye's
   * own lens: near-black glass shards with hot fracture lines, splayed unevenly with sharp points outward.
   * Floor splinters burst up out of the glass like a spray of broken glass; floating ones (dir 'down') are a
   * lopsided splinter burst. Adjacent splinters of a fringe are joined by a cracked, thorny link (the gap
   * between their hitboxes is narrower than the wave). Hero side: crimson fractures; twin side: magenta.
   * Deliberately none of the pickup vocabulary (no ring, no round glow, no bright centre, no gold, no spin).
   * Built in the up-oriented local frame of `place()`: the physics box is x in [-0.25, 0.25],
   * y in [-0.46, 0.22] (floating ones centre on y = -0.12).
   */
  private buildCausticKnot(grp: THREE.Group, item: LevelItem, twinSpace: boolean): void {
    let seedN = 0;
    const rnd = (): number => {
      const v = Math.sin(item.id * 12.9898 + ++seedN * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    // Visual scale only (~13% larger than the physics box; floor shards stay rooted on the glass).
    const S = 1.13;
    // Rim = the shard's hot outline; crack = the hotter (never white, never gold) fracture line inside.
    const hotCol = new THREE.Color(twinSpace ? 0xff2fb8 : 0xff2a40);
    const crackCol = new THREE.Color(twinSpace ? 0xff6ad6 : 0xff5a62);
    const glassMat = new THREE.MeshStandardMaterial({
      color: twinSpace ? 0x2a1032 : 0x2a0e18,
      emissive: twinSpace ? 0x921480 : 0x7e1024,
      emissiveIntensity: twinSpace ? 0.92 : 0.86,
      metalness: 0.88,
      roughness: 0.16,
      flatShading: true
    });
    const hotMat = new THREE.MeshBasicMaterial({ color: crackCol.clone() });
    const edgeMat = new THREE.LineBasicMaterial({ color: crackCol.clone() });
    const rimMat = new THREE.MeshBasicMaterial({ color: hotCol.clone(), side: THREE.DoubleSide });
    // Faint shape-following glow (outer, around each silhouette) and inner crack glow: additive, low opacity.
    const glowMat = new THREE.MeshBasicMaterial({
      color: hotCol.clone(),
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const crackGlowMat = new THREE.MeshBasicMaterial({
      color: crackCol.clone(),
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    grp.userData.splinterHot = [hotMat, edgeMat, rimMat, glowMat, crackGlowMat];
    grp.userData.splinterHotBase = [crackCol.clone(), crackCol.clone(), hotCol.clone(), hotCol.clone(), crackCol.clone()];

    /** Mitred outward offset of a CCW polygon (sharp tips are clamped so they stay sharp, not spiky). */
    const inflate = (pts: THREE.Vector2[], d: number): THREE.Vector2[] => {
      const n = pts.length;
      return pts.map((p, i) => {
        const a = pts[(i + n - 1) % n];
        const b = pts[(i + 1) % n];
        const e1 = new THREE.Vector2().subVectors(p, a).normalize();
        const e2 = new THREE.Vector2().subVectors(b, p).normalize();
        const n1 = new THREE.Vector2(e1.y, -e1.x);
        const n2 = new THREE.Vector2(e2.y, -e2.x);
        const m = new THREE.Vector2().addVectors(n1, n2);
        if (m.lengthSq() < 1e-8) m.copy(n1);
        m.normalize();
        const k = Math.min(d / Math.max(m.dot(n1), 0.2), d * 2.4);
        return new THREE.Vector2(p.x + m.x * k, p.y + m.y * k);
      });
    };

    /** One shard pointing along +y from its root: a kinked, irregular sliver with a hot fracture line inside. */
    const shard = (len0: number, width: number, rootX: number, rootY: number, angle: number): void => {
      const len = len0 * S;
      const w = width * S;
      const kink = (rnd() - 0.5) * w * 0.5;
      const outline = [
        new THREE.Vector2(-w * 0.5, 0),
        new THREE.Vector2(w * 0.5, 0),
        new THREE.Vector2(w * (0.22 + rnd() * 0.12) + kink, len * (0.48 + rnd() * 0.14)),
        new THREE.Vector2(kink * 0.4, len),
        new THREE.Vector2(-w * (0.3 + rnd() * 0.12), len * (0.3 + rnd() * 0.2))
      ];
      const shape = new THREE.Shape(outline);
      const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
      geom.translate(0, 0, -0.035);
      const pivot = new THREE.Group();
      const body = new THREE.Mesh(geom, glassMat);
      body.rotation.y = (rnd() - 0.5) * 0.9;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom), edgeMat);
      edges.rotation.y = body.rotation.y;
      // Dark glass -> hot rim -> faint glow: a thick crimson/magenta outline just behind the glass, so the
      // silhouette reads against the dark purple sky (the shard's own glass stays dark inside it).
      const rim = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(inflate(outline, 0.024))), rimMat);
      rim.position.z = -0.045;
      rim.rotation.y = body.rotation.y;
      const glow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(inflate(outline, 0.07))), glowMat);
      glow.position.z = -0.055;
      glow.rotation.y = body.rotation.y;
      // Hot fracture line running up the shard (a jagged sliver just in front of the glass) + its faint glow
      const cw = w * 0.24;
      const crackPts = [
        new THREE.Vector2(-cw, len * 0.06),
        new THREE.Vector2(cw, len * 0.06),
        new THREE.Vector2(cw * 0.6 + kink * 0.5, len * 0.5),
        new THREE.Vector2(kink * 0.35, len * 0.88),
        new THREE.Vector2(-cw * 0.4 + kink * 0.3, len * 0.45)
      ];
      const crackMesh = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(crackPts)), hotMat);
      crackMesh.position.z = 0.045;
      crackMesh.rotation.y = body.rotation.y;
      const crackGlow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(inflate(crackPts, 0.022))), crackGlowMat);
      crackGlow.position.z = 0.04;
      crackGlow.rotation.y = body.rotation.y;
      pivot.add(glow, rim, body, edges, crackGlow, crackMesh);
      // Floor-rooted shards sit their tilted base on the glass instead of cutting through it.
      const y0 = rootY <= -0.5 ? -0.5 + 0.5 * w * Math.abs(Math.sin(angle)) : rootY;
      pivot.position.set(rootX, y0, 0);
      pivot.rotation.z = angle;
      pivot.userData.splinterShard = true;
      pivot.userData.baseRot = angle;
      pivot.userData.seed = seedN * 7;
      grp.add(pivot);
    };

    const cy = -0.12;
    if (item.dir !== 'down') {
      // Floor spray: a tall leaning blade, two flanking blades splayed outward, short shards at the root.
      const lean = (rnd() - 0.5) * 0.24;
      shard(0.72, 0.24, (rnd() - 0.5) * 0.06, -0.5, lean);
      shard(0.5 + rnd() * 0.08, 0.2, -0.08, -0.5, 0.42 + rnd() * 0.2);
      shard(0.44 + rnd() * 0.1, 0.19, 0.09, -0.5, -0.45 - rnd() * 0.2);
      shard(0.26, 0.15, -0.16, -0.5, 1.0 + rnd() * 0.2);
      shard(0.22, 0.14, 0.17, -0.5, -1.05 - rnd() * 0.2);
    } else {
      // Floating: a broken chunk of lens (a dark, lopsided crystal with hot fracture edges) with five
      // splinters of very uneven length jutting from its faces. Lopsided on purpose: never a star or a gem.
      const chunkGeom = new THREE.DodecahedronGeometry(0.17 * S, 0);
      chunkGeom.scale(1.0 + rnd() * 0.35, 0.75 + rnd() * 0.3, 0.8);
      const chunk = new THREE.Mesh(chunkGeom, glassMat);
      chunk.position.y = cy;
      chunk.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      const chunkEdges = new THREE.LineSegments(new THREE.EdgesGeometry(chunkGeom), edgeMat);
      chunkEdges.position.copy(chunk.position);
      chunkEdges.rotation.copy(chunk.rotation);
      // Hot rim around the chunk (inverted hull: back faces of a slightly larger copy)
      const hullMat = new THREE.MeshBasicMaterial({ color: hotCol.clone(), side: THREE.BackSide });
      (grp.userData.splinterHot as THREE.MeshBasicMaterial[]).push(hullMat);
      (grp.userData.splinterHotBase as THREE.Color[]).push(hotCol.clone());
      const hull = new THREE.Mesh(chunkGeom, hullMat);
      hull.position.copy(chunk.position);
      hull.rotation.copy(chunk.rotation);
      hull.scale.setScalar(1.2);
      grp.add(hull, chunk, chunkEdges);
      // Bunched, uneven fan (two long blades nearly crossing, short splinters elsewhere, one wide gap),
      // so the silhouette never settles into a regular star.
      const fan: [number, number, number][] = [
        [0, 0.38, 0.2],
        [0.5, 0.24, 0.15],
        [2.05, 0.33, 0.22],
        [3.25, 0.17, 0.13],
        [3.95, 0.27, 0.18]
      ];
      const off = rnd() * Math.PI * 2;
      for (const [da, len, w] of fan) {
        const a = off + da + (rnd() - 0.5) * 0.3;
        const r0 = 0.08 * S;
        shard(len + rnd() * 0.04, w, Math.cos(a) * r0, cy + Math.sin(a) * r0, a - Math.PI / 2);
      }
    }

    // Fringe: a cracked, thorny link to the next splinter (+1 in world x); place() may mirror x by PI rotation.
    if (this.causticKnotKeys.has(this.causticKnotKey(item, item.x + 1))) {
      const flipX = twinSpace ? item.dir !== 'down' : item.dir === 'down';
      const dx = flipX ? -1 : 1;
      const ly = item.dir === 'down' ? cy : -0.3;
      const pts: THREE.Vector2[] = [];
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const zig = i === 0 || i === steps ? 0 : (i % 2 === 0 ? 1 : -1) * (0.012 + rnd() * 0.018);
        pts.push(new THREE.Vector2(dx * (0.22 + t * 0.56), ly + zig));
      }
      for (let i = 0; i < steps; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const segLen = p0.distanceTo(p1);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.012, 0.026, 0.02), hotMat);
        seg.position.set((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5, 0.05);
        seg.rotation.z = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        grp.add(seg);
      }
      // The dark glass splinter-bar the crack runs through
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.075, 0.08), glassMat);
      bar.position.set(dx * 0.5, ly, 0);
      bar.rotation.z = (rnd() - 0.5) * 0.08;
      const barRim = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.115), rimMat);
      barRim.position.set(bar.position.x, ly, -0.05);
      barRim.rotation.z = bar.rotation.z;
      grp.add(barRim, bar);
      // Two thorns off the link, one each way
      const m1 = pts[2];
      const m2 = pts[4];
      shard(0.16, 0.09, m1.x, m1.y, 0.4 * dx);
      shard(0.14, 0.09, m2.x, m2.y, Math.PI - 0.35 * dx);
    }
  }

  /** Shared Ch III render-tear trap assets (built once, animated via a single uTime uniform). */
  private getCh3TrapAssets(): {
    mat: THREE.ShaderMaterial;
    wireMat: THREE.LineBasicMaterial;
    geoms: THREE.BufferGeometry[];
    edges: THREE.BufferGeometry[];
    decalGeom: THREE.BufferGeometry;
    decalMat: THREE.MeshBasicMaterial;
  } {
    if (this.ch3Trap) return this.ch3Trap;
    // Jagged torn-polygon outlines in the up-oriented local frame (x in [-0.25, 0.25], y in [-0.5, 0.22])
    const variants: [number, number][][] = [
      [[-0.25, -0.5], [0.25, -0.5], [0.21, -0.27], [0.25, -0.12], [0.11, -0.02], [0.17, 0.07], [0.02, 0.22], [-0.07, 0.05], [-0.2, 0.09], [-0.15, -0.12], [-0.25, -0.24]],
      [[-0.24, -0.5], [0.23, -0.5], [0.25, -0.33], [0.14, -0.2], [0.2, -0.04], [0.06, 0.12], [-0.03, 0.2], [-0.1, 0.0], [-0.25, -0.06], [-0.18, -0.3]],
      [[-0.22, -0.5], [0.25, -0.5], [0.18, -0.36], [0.24, -0.18], [0.08, 0.04], [0.12, 0.16], [-0.02, 0.1], [-0.16, 0.18], [-0.12, -0.05], [-0.25, -0.2]]
    ];
    const geoms: THREE.BufferGeometry[] = [];
    const edges: THREE.BufferGeometry[] = [];
    variants.forEach((pts, vi) => {
      const shape = new THREE.Shape();
      shape.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
      shape.lineTo(pts[0][0], pts[0][1]);
      const g = new THREE.ShapeGeometry(shape);
      const n = g.attributes.position.count;
      g.setAttribute('aPlane', new THREE.BufferAttribute(new Float32Array(n).fill(vi), 1));
      geoms.push(g);
      edges.push(new THREE.EdgesGeometry(g));
    });
    const mat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute float aPlane;
        uniform float uTime;
        varying vec2 vLocal;
        varying float vPlane;
        void main() {
          vec3 p = position;
          // Jittering tip vertex (quantized to 12 Hz like a vertex-snapping software rasterizer)
          float q = floor(uTime * 12.0) + aPlane * 7.0;
          float j = step(0.1, p.y) * (fract(sin(q * 7.13) * 917.3) - 0.5) * 0.07;
          p.x += j;
          p.y += abs(j) * 0.4;
          vLocal = position.xy;
          vPlane = aPlane;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform float uTime;
        varying vec2 vLocal;
        varying float vPlane;
        void main() {
          float f = floor(uTime * 18.0);
          float h = fract(sin(f * 12.9898 + vPlane * 4.1) * 43758.5453);
          // Diagonal Z-fight bands that re-shuffle every frame-step, interleaved with scanline fighting
          float bands = step(0.5, fract((vLocal.x * 0.8 + vLocal.y) * 7.0 + h * 3.0));
          float scan = step(0.5, fract(floor(gl_FragCoord.y / 3.0) * 0.5 + h));
          float pick = mix(bands, scan, step(0.72, h));
          vec3 crimson = vec3(1.0, 0.23, 0.49);
          vec3 indigo = vec3(0.11, 0.09, 0.3);
          vec3 col = mix(indigo, crimson, pick);
          // Hot rim near the jagged top so the lethal edge reads first
          col += crimson * smoothstep(-0.05, 0.22, vLocal.y) * 0.25;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      uniforms: { uTime: { value: 0 } },
      side: THREE.DoubleSide
    });
    const decalGeom = new THREE.PlaneGeometry(0.7, 0.7);
    decalGeom.rotateX(-Math.PI / 2);
    this.ch3Trap = {
      mat,
      wireMat: new THREE.LineBasicMaterial({ color: 0xff5a8c }),
      geoms,
      edges,
      decalGeom,
      decalMat: new THREE.MeshBasicMaterial({ color: 0x2a1446, transparent: true, opacity: 0.85, depthWrite: false })
    };
    return this.ch3Trap;
  }

  /** Ch III lock-in light pop envelope: ~0.04s attack, ease-out decay to 0 at 0.32s. */
  private lockInFlare(age: number): number {
    if (age < 0) return 0;
    if (age < 0.04) return age / 0.04;
    const u = (age - 0.04) / 0.28;
    return u >= 1 ? 0 : (1 - u) * (1 - u);
  }

  /**
   * Ch IV Echo Twin: box (particle) or mirrored rose-gold ribbon (wave), plus the resonance tether whose shape
   * expresses the mode — echo: elastic lag, lead: leans ahead + guiding pulses, sync: taut gold shimmer.
   */
  private updateTwin(
    dt: number,
    time: number,
    musicTime: number,
    hero: HeroState,
    chapter: CompiledChapter,
    visualEra: EraId,
    spectrum: SpectrumData
  ): void {
    const hx = hero.x + 0.5;
    const hz = hero.z;
    const active = hero.mirrorActive;
    const twinDead = !hero.alive && this.collapseWho === 'twin';
    // Wave Form: the twin mirrors the hero exactly -> visually it is in sync.
    const modeDelay = hero.waveForm ? 0 : hero.twinDelayBeats;
    const lead = modeDelay < 0;
    const echo = modeDelay > 0;
    const sync = modeDelay === 0;
    const spb = 60 / chapter.meta.bpm;
    const beatPhase = musicTime / spb - Math.floor(musicTime / spb);
    const beatPulse = Math.exp(-beatPhase * 6);

    // Particle-form twin (before the mirror_sync gate, era 4 keeps a faint true reflection of the hero)
    const exitGone = this.exitState === EXIT_RELEASED;
    const showBox = exitGone
      ? false
      : active
        ? !twinDead && !hero.waveForm
        : visualEra === 4 && hero.alive && !hero.waveForm;
    this.mirrorGroup.visible = showBox;
    const ty = active ? hero.mirrorY + 0.5 : -hero.y - 0.5;
    if (showBox) {
      this.mirrorGroup.position.set(hx, ty, hz);
      if (active) {
        this.mirrorGroup.rotation.z = -hero.twinRotation;
        this.mirrorGroup.scale.set(1, 1, 1);
        if (this.exitState === EXIT_FLYING) {
          // The twin is drawn into the rose half of the exit portal, mirroring the hero
          this.mirrorGroup.scale.setScalar(this.exitShrink());
          this.mirrorGroup.rotation.z -= this.exitSpin;
        }
      } else {
        this.mirrorGroup.rotation.z = -hero.rotation;
        this.mirrorGroup.scale.set(hero.scaleX, hero.scaleY, 1);
      }
      const boxMat = this.mirrorBox.material as THREE.MeshBasicMaterial;
      const coreMat = this.mirrorCore.material as THREE.MeshBasicMaterial;
      const wireMat = this.mirrorWire.material as THREE.LineBasicMaterial;
      const haloMat = this.mirrorHalo.material as THREE.MeshBasicMaterial;
      boxMat.opacity = active ? (lead ? 1.0 : 0.88) : 0.2;
      boxMat.color.setHex(active && lead ? 0xff9cc8 : 0xff70aa);
      coreMat.opacity = active ? 0.95 : 0.2;
      coreMat.color.setHex(active && lead ? 0xffffff : 0xfff0c8);
      wireMat.opacity = active ? 0.92 : 0.25;
      haloMat.opacity = active
        ? lead
          ? 0.26 + 0.2 * beatPulse
          : sync
            ? 0.1 + 0.08 * beatPulse
            : 0.08
        : 0;
      this.mirrorHalo.scale.setScalar(lead ? 1.0 + 0.12 * beatPulse : 0.85);
    }

    // Wave-form twin: mirrored rose-gold ribbon under the glass
    const audioPulse = Math.min(1, spectrum.bass * 0.65 + spectrum.mid * 0.35);
    this.twinRibbon.update(
      active && hero.waveForm && hero.alive && !exitGone,
      hx,
      ty,
      hz,
      -hero.twinVy,
      time,
      0xff8fb8,
      0xffd27a,
      audioPulse
    );

    // Resonance tether
    const showTether = active && hero.alive && !exitGone;
    this.mirrorTether.visible = showTether;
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
    this.tetherTargetColor.setHex(twinModeColor(modeDelay));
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
    (this.mirrorTether.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  /** Ch IV photonic aperture: animate it and gather the strongest camera focus / crossing flare of the frame. */
  private updateIris(v: ItemVisual, dt: number, time: number, musicTime: number, heroX: number, chapter: CompiledChapter, fade: number): void {
    const ap = v.iris!;
    const { bpm, baseSpeed } = chapter.meta;
    ap.update(dt, time, musicTime, bpm, baseSpeed * (60 / bpm), heroX, fade);
    if (ap.focus > this.irisFocus) {
      this.irisFocus = ap.focus;
      this.irisFocusPos.copy(ap.centre);
    }
    if (ap.flare > this.irisFlare) {
      this.irisFlare = ap.flare;
      this.irisFlarePos.copy(ap.centre);
    }
  }

  /** Ch IV twin_cue: subtle mark on the twin's plane; flashes when the hero crosses it in Lead mode. */
  private updateCue(v: ItemVisual, hero: HeroState, time: number, fade: number): void {
    const c = v.cue!;
    const it = v.item;
    const lead = hero.mirrorActive && hero.twinDelayBeats < 0 && !hero.waveForm;
    const trig = Boolean(it.triggered);
    if (trig && !c.wasTriggered && lead && Math.abs(it.x - hero.x) < 2) c.flashStart = time;
    c.wasTriggered = trig;

    let flash = 0;
    let f = 1;
    if (c.flashStart !== null) {
      f = (time - c.flashStart) / 0.5;
      if (f >= 1) c.flashStart = null;
      else flash = 1 - f;
    }
    const base = (lead ? 0.75 : hero.mirrorActive ? 0.35 : 0.18) * (trig && flash === 0 ? 0.35 : 1);
    c.glyphMat.opacity = Math.min(1, base + flash) * fade;
    c.glyphMat.color.setHex(flash > 0.3 ? 0xffffff : 0xfff0c8);
    c.lineMat.opacity = Math.min(1, base * 0.7 + flash * 0.6) * fade;
    c.glyph.scale.setScalar(1 + 0.9 * flash);
    c.ring.visible = flash > 0;
    if (flash > 0) {
      c.ring.scale.setScalar(0.3 + 2.0 * f);
      c.ringMat.opacity = 0.8 * flash * fade;
    }
  }

  private updateCamera(
    dt: number,
    time: number,
    hero: HeroState,
    visualEra: EraId,
    progress: number,
    bass: number
  ): void {
    const pos = this.camTargetPos;
    const look = this.camTargetLook;
    let fov = 42;

    // Smooth cinematic 90° camera orbit blend into/out of the 3D Z-Corridor!
    const targetBlend = hero.inCorridor3D ? 1 : 0;
    const blendStep = dt * (hero.inCorridor3D ? 1.45 : 1.75);
    if (this.corridorBlend < targetBlend) {
      this.corridorBlend = Math.min(1, this.corridorBlend + blendStep);
    } else if (this.corridorBlend > targetBlend) {
      this.corridorBlend = Math.max(0, this.corridorBlend - blendStep);
    }

    if (this.corridorBlend > 0.001) {
      const cEase = this.corridorBlend * this.corridorBlend * (3 - 2 * this.corridorBlend);
      const a0 = Math.atan2(2.4, 16.5);
      const a1 = -Math.PI * 0.5;
      const r0 = Math.hypot(2.4, 16.5);
      const r1 = 6.8;
      const ang = a0 + (a1 - a0) * cEase;
      const rad = r0 + (r1 - r0) * cEase;

      pos.set(
        hero.x + Math.sin(ang) * rad,
        (4.6 + hero.y * 0.2) * (1 - cEase) + (hero.y + 3.2) * cEase,
        Math.cos(ang) * rad + hero.corridorZOffset * 0.55 * cEase
      );
      look.set(
        hero.x + 6.8 * (1 - cEase) + 11.0 * cEase,
        (3.0 + hero.y * 0.18) * (1 - cEase) + 2.2 * cEase,
        hero.corridorZOffset * 0.25 * cEase
      );
      fov = 44 * (1 - cEase) + (58 + bass * 3.5) * cEase;
    } else if (visualEra === 1) {
      pos.set(hero.x + 5.2, 3.6, 17.5);
      look.set(hero.x + 5.2, 3.6, 0);
      fov = 34;
    } else if (visualEra === 2) {
      const mode7 = Math.max(0, (progress - 0.78) / 0.22);
      const layerB = Math.max(0, Math.min(1, -hero.z / 4.4));
      pos.set(
        hero.x + 5.5 - mode7 * 3.6 - layerB * 0.6,
        3.8 + mode7 * 1.4 + layerB * 1.85,
        17.5 + layerB * 2.2 - mode7 * 2.0
      );
      look.set(hero.x + 6.0 + mode7 * 2.4, 3.2 - layerB * 0.55, hero.z * 0.52);
      fov = 38 + mode7 * 8 + layerB * 3;
    } else if (visualEra === 3) {
      pos.set(hero.x + 2.4, 4.6 + hero.y * 0.2, 16.5);
      look.set(hero.x + 6.8, 3.0 + hero.y * 0.18, 0);
      fov = 44;
    } else if (visualEra === 4) {
      // Smoothly transition into symmetric dual-plane framing during Phase 4.3 Mirror Resonance!
      const targetMirror = hero.mirrorActive ? 1 : 0;
      const mStep = dt * 2.4;
      if (this.mirrorBlend < targetMirror) {
        this.mirrorBlend = Math.min(1, this.mirrorBlend + mStep);
      } else if (this.mirrorBlend > targetMirror) {
        this.mirrorBlend = Math.max(0, this.mirrorBlend - mStep);
      }
      const mEase = this.mirrorBlend * this.mirrorBlend * (3 - 2 * this.mirrorBlend);
      pos.set(
        hero.x + 4.8,
        (3.15 + hero.y * 0.16) * (1 - mEase) + (1.35 + hero.y * 0.1) * mEase,
        16.8 + mEase * 1.6
      );
      look.set(hero.x + 6.2, (2.35 + hero.y * 0.08) * (1 - mEase) + 0.45 * mEase, 0);
      fov = 44 + mEase * 1.5 + bass * 2.0;
    } else if (visualEra === 5) {
      const chronoZoom = hero.chronoActive ? -2.6 : 0;
      pos.set(hero.x + 3.6, 3.9 + hero.y * 0.24, 16.2 + chronoZoom);
      look.set(hero.x + 7.5, 3.3 + hero.y * 0.18, -1.5);
      fov = (hero.chronoActive ? 39 : 47) + bass * 3.0;
    } else {
      pos.set(hero.x + 4.0 + Math.sin(time * 0.9) * 1.1, 4.0 + hero.y * 0.2, 16.5);
      look.set(hero.x + 6.8, 3.2 + hero.y * 0.15, 0);
      fov = 46 + bass * 2.8;
    }

    // Ch IV aperture: over the last ~2 beats the camera pushes in, lowers its FOV and centres on the pupil; on the
    // crossing it breathes outward with the flare, then eases back to the normal framing (camera only, no time change).
    if (this.irisFocus > 0.001 && this.corridorBlend <= 0.001) {
      const w = this.irisFocus * this.irisFocus * (3 - 2 * this.irisFocus);
      const f = this.irisFocusPos;
      pos.x -= 2.6 * w;
      pos.z -= 3.0 * w;
      pos.y += (f.y + 0.5 - pos.y) * 0.35 * w;
      look.x += (f.x + 1.0 - look.x) * 0.62 * w;
      look.y += (f.y - look.y) * 0.45 * w;
      fov -= 5.5 * w;
    }
    fov += 6.5 * this.irisFlare;

    // Chapter exit: the camera swings round to look into the final portal (more face-on) while the hero is drawn
    // in, then holds on it for the release. Ch IV mirror: framed on the glass so both halves stay in view.
    if (this.exitFocus > 0.001) {
      const w = smooth01(this.exitFocus);
      const P = this.exitPortal;
      const fy = this.exitMirror ? 0.2 : P.y;
      if (this.corridorBlend <= 0.001) {
        pos.x += (P.x - 2.6 - pos.x) * w;
        pos.y += (fy + 0.9 - pos.y) * 0.55 * w;
        pos.z -= (this.exitMirror ? 1.0 : 2.4) * w;
      }
      look.x += (P.x + 0.6 - look.x) * 0.9 * w;
      look.y += (fy - look.y) * 0.65 * w;
      fov -= 3 * w;
    }
    fov += this.portalFovPunch + this.exitFovPunch;
    this.portalFovPunch = Math.max(0, this.portalFovPunch - dt * 10);

    if (hero.clockBoost > 1.05) fov += (hero.clockBoost - 1.0) * 16;

    const rate = Math.min(1, dt * (hero.inCorridor3D ? 8.5 : 10.5));
    this.camPos.lerp(pos, rate);
    this.camLook.lerp(look, rate);
    this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 8);
    this.camera.updateProjectionMatrix();

    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }
}
