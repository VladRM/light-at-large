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

interface ItemVisual {
  item: LevelItem;
  mesh: THREE.Object3D;
  solidMat?: THREE.Material & { opacity?: number; transparent?: boolean };
  mirrorMesh?: THREE.Object3D;
  baseY: number;
}

interface WavePulseFx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  kind: 'ripple' | 'collapse_ring' | 'beam_flash';
}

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

  // Epilogue Full-Circle 1974 Phosphor Pixel floating in infinite cosmos!
  private epiloguePixel: THREE.Group;

  // Best-run Ghost
  private ghostMesh: THREE.Mesh;

  private chapterGroup: THREE.Group;
  private waveFxGroup: THREE.Group;
  private wavePulses: WavePulseFx[] = [];
  private chamberInterferenceMat: THREE.ShaderMaterial | null = null;
  private visuals: ItemVisual[] = [];
  private checkpointFlags: THREE.Mesh[] = [];

  private ambient: THREE.AmbientLight;
  private sunLight: THREE.DirectionalLight;

  private camPos = new THREE.Vector3(4, 3.8, 16);
  private camLook = new THREE.Vector3(4, 3.0, 0);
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

    // Mirror Twin (Human Mind reflection in Ch IV)
    this.mirrorGroup = new THREE.Group();
    this.mirrorBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.96, 0.96),
      new THREE.MeshBasicMaterial({ color: 0xffd24c, transparent: true, opacity: 0.72 })
    );
    this.mirrorGroup.add(this.mirrorBox);
    this.mirrorGroup.visible = false;
    this.scene.add(this.mirrorGroup);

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
    this.waveRibbon.reset();
    this.particles.clear();
    this.clearWavePulses();
  }

  public snapCamera(heroX: number, heroY: number, heroZ: number, visualEra: EraId, progress: number): void {
    if (visualEra === 2) {
      const mode7 = Math.max(0, (progress - 0.78) / 0.22);
      const layerB = Math.max(0, Math.min(1, -heroZ / 4.4));
      this.camPos.set(
        heroX + 5.5 - mode7 * 3.6 - layerB * 0.6,
        3.8 + mode7 * 1.4 + layerB * 1.85,
        17.5 + layerB * 2.2 - mode7 * 2.0
      );
      this.camLook.set(heroX + 6.0 + mode7 * 2.4, 3.2 - layerB * 0.55, heroZ * 0.52);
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
      fx.mesh.geometry.dispose();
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
    startOpacity: number
  ): void {
    const geom =
      kind === 'beam_flash'
        ? new THREE.PlaneGeometry(1.1, 6.4)
        : new THREE.RingGeometry(0.84, 1.0, 36);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: startOpacity,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z + 0.12);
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
      kind
    });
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
    this.waveRibbon.reset();
    this.particles.clear();
    this.clearWavePulses();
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

    for (const item of chapter.items) {
      const zPos = item.busLayer === 'b' || item.gateKind === 'trace_a' ? -4.4 : 0;
      const built = this.createItemVisual(item, visualEra, pal, tex, zPos);
      if (!built) continue;
      this.chapterGroup.add(built.mesh);

      // Ch IV Retina: create mirrored reflections under the glass floor!
      let mirrorMesh: THREE.Object3D | undefined;
      if (
        visualEra === 4 &&
        (item.kind === 'substrate' || item.kind === 'hazard' || item.kind === 'scarcity_wall') &&
        item.mirror !== 'bottom'
      ) {
        mirrorMesh = built.mesh.clone();
        mirrorMesh.position.y = -built.mesh.position.y;
        mirrorMesh.scale.y = -built.mesh.scale.y;
        mirrorMesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            (child as THREE.Mesh).material = new THREE.MeshBasicMaterial({
              color: item.kind === 'hazard' ? 0xff4488 : 0xffb84d,
              transparent: true,
              opacity: 0.2
            });
          }
        });
        this.chapterGroup.add(mirrorMesh);
      }

      this.visuals.push({
        item,
        mesh: built.mesh,
        solidMat: built.solidMat,
        mirrorMesh,
        baseY: built.mesh.position.y
      });
    }

    this.ambient.intensity = visualEra === 1 ? 1.0 : visualEra >= 4 ? 0.58 : 0.8;
    this.sunLight.intensity = visualEra === 1 ? 0.2 : visualEra >= 4 ? 1.5 : 1.1;
    this.heroLight.intensity = visualEra >= 4 ? 4.0 : 0.0;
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
      grp.position.set(cx, cy, zPos);
      return { mesh: grp, solidMat: mat };
    }

    if (item.kind === 'hazard') {
      const geom = new THREE.ConeGeometry(item.w * 0.48, item.h, era <= 2 ? 3 : 4);
      const isRetro = item.realityMask === 'retro';
      const isCosmic = item.realityMask === 'cosmic';
      const col = isRetro ? 0x44ff77 : isCosmic ? 0xff4488 : pal.haz;
      const mat =
        era === 1
          ? new THREE.MeshBasicMaterial({ color: 0xffffff })
          : new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: era >= 4 ? 1.1 : 0.42,
              flatShading: true,
              transparent: isRetro || isCosmic
            });
      const m = new THREE.Mesh(geom, mat);
      if (item.dir === 'down') m.rotation.z = Math.PI;
      m.rotation.y = Math.PI / 4;
      m.position.set(cx, cy, zPos);
      return { mesh: m };
    }

    if (item.kind === 'capacitor') {
      const col =
        item.capacitorKind === 'polarity'
          ? 0x44ddff
          : item.capacitorKind === 'high'
            ? 0xff55cc
            : 0xffd24c;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(item.w * 0.48, item.w * 0.56, 0.24, 12),
        new THREE.MeshBasicMaterial({ color: era === 1 ? 0xffffff : col })
      );
      m.position.set(cx, item.y + 0.12, zPos);
      return { mesh: m };
    }

    if (item.kind === 'relay') {
      // Hollow pulsing Electric-Cyan / Magenta Target Ring — clearly distinct from solid Gold Qualia!
      const grp = new THREE.Group();
      const col =
        era === 1
          ? 0xffffff
          : item.relayKind === 'dash'
            ? 0xff44cc
            : item.relayKind === 'polarity'
              ? 0x44ffaa
              : 0x38f2ff;
      grp.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(0.52, 0.06, 8, 24),
          new THREE.MeshBasicMaterial({ color: col })
        ),
        new THREE.Mesh(
          new THREE.TorusGeometry(0.28, 0.04, 8, 20),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
        )
      );
      grp.position.set(cx, cy, zPos);
      return { mesh: grp };
    }

    if (item.kind === 'qualia') {
      // Unmistakable SOLID spinning 3D Gold / White Qualia Medallion!
      const grp = new THREE.Group();
      const col = era === 1 ? 0xffffff : 0xffd700;
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.16, 18),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: era === 1 ? 0xffffff : 0xffaa00,
          emissiveIntensity: era === 1 ? 1.0 : 0.78,
          metalness: 0.85,
          roughness: 0.2
        })
      );
      disc.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.055, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xfff5b8 })
      );
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      star.scale.set(1, 1, 0.45);
      grp.add(disc, rim, star);
      grp.position.set(cx, cy, zPos);
      return { mesh: grp };
    }

    if (item.kind === 'gate') {
      const colMap: Record<string, number> = {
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
        overclock: 0xff8833,
        normal_clock: 0x88ffaa,
        rift_auto: 0xffffff,
        chapter_aperture: 0xffffff
      };
      const col = era === 1 ? 0xffffff : colMap[item.gateKind ?? 'chapter_aperture'] ?? 0xffffff;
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
        reticle.scale.set(0.55, 1.0, 1.0);
        reticle.position.y = winCenterY;
        grp.add(beam, scanPlane, reticle);
        grp.position.set(cx, 0, zPos);
        return { mesh: grp };
      } else {
        const ringCenterY = item.requireAperture ? item.y + item.h * 0.5 : Math.max(2.2, cy);
        const ringTall = item.requireAperture
          ? Math.min(item.h * 0.96, item.gateKind === 'chapter_aperture' ? 4.2 : 2.85)
          : tall;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(ringTall * 0.44, 0.13, 10, 28),
          new THREE.MeshBasicMaterial({ color: col })
        );
        ring.scale.set(0.45, 1.0, 1.0);
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(ringTall * 0.36, ringTall * 0.84),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
        );
        grp.add(ring, glow);

        // Solid emitter pedestal beneath elevated jump-through portals (y = 0 .. item.y)
        if (item.requireAperture && item.y > 0.1) {
          const pedH = item.y;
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
          ped.position.y = -ringCenterY + pedH * 0.5;
          const pedWire = new THREE.LineSegments(
            new THREE.EdgesGeometry(pedGeom),
            new THREE.LineBasicMaterial({ color: col })
          );
          pedWire.position.y = ped.position.y;
          const collar = new THREE.Mesh(
            new THREE.BoxGeometry(1.22, 0.14, 0.82),
            new THREE.MeshBasicMaterial({ color: col })
          );
          collar.position.y = -ringCenterY + pedH - 0.05;
          grp.add(ped, pedWire, collar);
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
        const h = isLow ? 0.9 : 3.4;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, h, CORRIDOR_LANE_WIDTH * 0.8),
          new THREE.MeshStandardMaterial({
            color: isLow ? 0xffd24c : 0xff3b7d,
            emissive: isLow ? 0xff9900 : 0xff1855,
            emissiveIntensity: 0.85,
            flatShading: true
          })
        );
        m.position.set(0, h * 0.5, lane * CORRIDOR_LANE_WIDTH);
        grp.add(m);
      }
      grp.position.set(cx, 0, 0);
      return { mesh: grp };
    }

    if (item.kind === 'resonance_target') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffd24c })
      );
      ring.position.set(cx, cy, zPos);
      return { mesh: ring };
    }

    if (item.kind === 'scarcity_wall') {
      // Monolithic grey scarcity barrier that blooms into warm gold when shattered!
      const grp = new THREE.Group();
      const geom = new THREE.BoxGeometry(item.w, item.h, 1.3);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x3b3e4c,
        emissive: 0x62445a,
        emissiveIntensity: 0.35,
        roughness: 0.7,
        metalness: 0.35
      });
      grp.add(new THREE.Mesh(geom, mat));
      grp.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geom),
          new THREE.LineBasicMaterial({ color: 0xffb84d })
        )
      );
      grp.position.set(cx, cy, zPos);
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

  public processEvents(events: SimEvent[], visualEra: EraId): void {
    const pal = this.getPalette(visualEra);
    for (const ev of events) {
      const z = ev.z ?? 0;
      if (ev.type === 'jump' && visualEra >= 2) {
        this.particles.burst(ev.x + 0.4, ev.y + 0.1, z, 7, pal.accent, 4.5, 0.14, 0.35);
      } else if (ev.type === 'relay') {
        this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 14, 0x38f2ff, 7.0, 0.18, 0.45);
        this.addShake(0.12);
      } else if (ev.type === 'qualia') {
        this.particles.burst(ev.x, ev.y, z, 24, 0xffd700, 8.5, 0.2, 0.55);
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
      } else if (ev.type === 'shatter_impact') {
        this.particles.burst(ev.x + 0.5, 0.2, z, 24, 0xffd24c, 10.5, 0.22, 0.55);
        this.addShake(0.4);
      } else if (ev.type === 'scarcity_bloom') {
        // Warm golden abundance bloom!
        this.particles.burst(ev.x, ev.y, z, 38, 0xffd700, 13.0, 0.26, 0.78);
        this.addShake(0.28);
      } else if (ev.type === 'phase_shift') {
        this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 18, 0xffffff, 8.0, 0.18, 0.4);
        this.triggerFlash(0.38);
        this.addShake(0.16);
      } else if (ev.type === 'shield_absorb') {
        this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 22, 0x5ef2ff, 9.5, 0.22, 0.5);
        this.addShake(0.35);
        this.triggerFlash(0.45);
      } else if (ev.type === 'collapse') {
        this.particles.burst(
          ev.x + 0.5,
          ev.y + 0.5,
          z,
          visualEra === 1 ? 14 : 38,
          visualEra === 1 ? 0xffffff : pal.haz,
          11.5,
          0.22,
          0.62
        );
        this.addShake(0.5);
        this.triggerFlash(0.4);
      } else if (ev.type === 'chapter_complete') {
        this.triggerFlash(0.92);
        this.addShake(0.3);
      }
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

      this.env.update(visualEra, 0, time, spectrum, false, false, 0, 0, true);
      this.post.render(this.scene, this.camera, {
        time,
        era: 5,
        bass: 0.15,
        progress: 1,
        chrono: 0,
        flash: this.flash,
        riftSplitX: 0,
        viewportTilt: 0
      });
      this.flash = Math.max(0, this.flash - dt * 1.5);
      return;
    }

    this.skyMat.uniforms.uEpilogue.value = 0.0;

    // 1. Hero: Particle Square OR Uncollapsed Wave Ribbon!
    let hx = hero.x + 0.5;
    let hy = hero.y + 0.5;
    const hz = hero.z;
    if (visualEra === 3 && !hero.waveForm) {
      hx = Math.round(hx * 24) / 24;
      hy = Math.round(hy * 24) / 24;
    }

    const blinkHide = hero.invulnTimer > 0 && Math.floor(time * 24) % 2 === 1;
    this.heroGroup.visible = hero.alive && !hero.waveForm && !blinkHide;
    this.heroRailGlow.visible = hero.alive && visualEra === 2 && !hero.waveForm;

    if (hero.alive) {
      this.heroGroup.position.set(hx, hy, hz);
      this.heroGroup.rotation.z = hero.inCorridor3D ? 0 : hero.rotation;
      this.heroGroup.rotation.x = hero.inCorridor3D ? -hero.rotation * 0.5 : 0;
      this.heroGroup.scale.set(hero.scaleX, hero.scaleY, 1);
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
            ? 0xff66aa
            : visualEra === 6 && hero.quantumPhase === 'retro'
              ? 0xffffff
              : 0xc088ff;
      const audioPulse = Math.min(1, spectrum.bass * 0.65 + spectrum.mid * 0.35);
      this.waveRibbon.update(
        hero.waveForm && !blinkHide,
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
      if (!hero.waveForm && this.trailTimer >= 0.028) {
        this.trailTimer = 0;
        this.particles.trail(hero.x, hero.y + 0.45, hz, visualEra);
      }
    } else {
      this.waveRibbon.update(false, hx, hy, hz, 0, time, 0x5ef2ff, 0xffd24c, 0);
    }

    // Update Double-Slit chamber two-source interference backdrop & transient wave collapse pulses
    if (this.chamberInterferenceMat) {
      this.chamberInterferenceMat.uniforms.uTime.value = time;
      this.chamberInterferenceMat.uniforms.uBass.value = spectrum.bass;
    }
    for (let i = this.wavePulses.length - 1; i >= 0; i--) {
      const fx = this.wavePulses[i];
      fx.age += dt;
      const p = Math.min(1, fx.age / fx.duration);
      if (p >= 1) {
        this.waveFxGroup.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mat.dispose();
        this.wavePulses.splice(i, 1);
        continue;
      }
      const ease = fx.kind === 'collapse_ring' ? p * p : 1 - Math.pow(1 - p, 2.2);
      if (fx.kind === 'beam_flash') {
        fx.mesh.scale.set(1.0 + (1 - p) * 0.75, 1.0, 1.0);
        fx.mat.opacity = fx.startOpacity * (1 - p);
      } else {
        const s = fx.startScale + (fx.endScale - fx.startScale) * ease;
        fx.mesh.scale.setScalar(s);
        fx.mat.opacity = fx.startOpacity * (1 - p);
      }
    }

    // 2. Mirror Twin (Ch IV Retina)
    this.mirrorGroup.visible = hero.alive && !hero.waveForm && (visualEra === 4 || hero.mirrorActive);
    if (this.mirrorGroup.visible) {
      this.mirrorGroup.position.set(hx, -hero.y - 0.5, hz);
      this.mirrorGroup.rotation.z = -hero.rotation;
      this.mirrorGroup.scale.set(hero.scaleX, hero.scaleY, 1);
      (this.mirrorBox.material as THREE.MeshBasicMaterial).opacity = hero.mirrorActive ? 0.9 : 0.28;
    }

    // 3. Best-run Ghost
    if (ghost && hero.alive && visualEra >= 2) {
      this.ghostMesh.visible = true;
      this.ghostMesh.position.set(ghost.x + 0.5, ghost.y + 0.5, ghost.z);
      this.ghostMesh.rotation.z = ghost.rot;
    } else {
      this.ghostMesh.visible = false;
    }

    // 4. Dynamic Item Updates (bobbing, Observer materialization, Qualia spin, Quantum Phase opacity)
    for (const v of this.visuals) {
      const it = v.item;
      if (it.shattered || it.collected) {
        v.mesh.visible = false;
        if (v.mirrorMesh) v.mirrorMesh.visible = false;
        continue;
      }
      v.mesh.visible = true;

      if (it.bobAmp) {
        const dy = getItemY(it, musicTime) - it.y;
        v.mesh.position.y = v.baseY + dy;
        if (v.mirrorMesh) v.mirrorMesh.position.y = -(v.baseY + dy);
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

      // Ch III OBSERVER PLATFORMS: wireframe outline materializes into solid shaded 3D block as hero approaches!
      if (it.observerMaterialize && v.solidMat && typeof v.solidMat.opacity === 'number') {
        const distAhead = it.x - hero.x;
        const t = Math.max(0, Math.min(1, 1 - (distAhead - 5.0) / 8.0));
        v.solidMat.opacity = 0.06 + t * 0.94;
      }

      if (it.kind === 'qualia') {
        v.mesh.rotation.y = time * 3.2;
        v.mesh.position.y = v.baseY + Math.sin(time * 3.8 + it.id) * 0.14;
      } else if (it.kind === 'relay' || it.kind === 'resonance_target') {
        v.mesh.rotation.z = time * 2.6;
        v.mesh.scale.setScalar(it.triggered ? 0.01 : 1.0 + spectrum.bass * 0.2);
      } else if (it.kind === 'gate') {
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

    const camDir = new THREE.Vector3();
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
      hero.inCorridor3D,
      hero.waveForm || hero.gravityDir === -1,
      hero.shatterWaveX,
      hero.shatterWaveTimer,
      false,
      hero.busLayer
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

    this.post.render(this.scene, this.camera, {
      time,
      era: visualEra,
      bass: spectrum.bass,
      progress,
      chrono: hero.chronoActive ? 1.0 : 0.0,
      flash: this.flash,
      riftSplitX: this.riftSplitX,
      viewportTilt
    });
  }

  private updateCamera(
    dt: number,
    time: number,
    hero: HeroState,
    visualEra: EraId,
    progress: number,
    bass: number
  ): void {
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    let fov = 42;

    if (hero.inCorridor3D) {
      pos.set(hero.x - 6.8, hero.y + 3.2, hero.corridorZOffset * 0.55);
      look.set(hero.x + 11.0, 2.2, hero.corridorZOffset * 0.25);
      fov = 58 + bass * 3.5;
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
      pos.set(hero.x + 4.8, 2.4 + hero.y * 0.15, 16.8);
      look.set(hero.x + 6.2, 1.5, 0);
      fov = 44 + bass * 2.2;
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
