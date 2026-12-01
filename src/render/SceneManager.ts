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

  // Mirror Twin (Ch IV Retina)
  private mirrorGroup: THREE.Group;
  private mirrorBox: THREE.Mesh;

  // Epilogue Full-Circle 1974 Phosphor Pixel floating in infinite cosmos!
  private epiloguePixel: THREE.Group;

  // Best-run Ghost
  private ghostMesh: THREE.Mesh;

  private chapterGroup: THREE.Group;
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
    this.scene.add(
      this.env.group,
      this.particles.mesh,
      this.waveRibbon.group,
      this.veil.group,
      this.chapterGroup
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

    const pal = this.getPalette(visualEra);
    const tex = getEraTextures();

    for (const item of chapter.items) {
      const zPos = item.busLayer === 'b' ? -4.4 : 0;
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
    const depth = era === 1 ? 0.5 : era === 2 ? 0.9 : 1.25;

    if (item.kind === 'substrate') {
      const grp = new THREE.Group();
      const geom = new THREE.BoxGeometry(item.w, item.h, depth);
      const isRetro = item.realityMask === 'retro';
      const isCosmic = item.realityMask === 'cosmic';

      let mat: THREE.Material & { opacity?: number; transparent?: boolean };
      if (era === 1) {
        mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      } else if (era === 2 && !isRetro && !isCosmic) {
        mat = new THREE.MeshStandardMaterial({
          map: item.busLayer === 'b' ? tex.pcbTraceB : tex.pcbTraceA,
          emissive: item.busLayer === 'b' ? 0x351a66 : 0x0d3034,
          emissiveIntensity: 0.45,
          roughness: 0.5,
          metalness: 0.2,
          transparent: true,
          opacity: 1
        });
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
      const wireCol = isRetro
        ? 0x66ff99
        : isCosmic
          ? 0x88f8ff
          : item.observerMaterialize
            ? 0x44f0ff
            : pal.edge;
      grp.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geom),
          new THREE.LineBasicMaterial({ color: wireCol })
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
        // Iconic Double-Slit vertical aperture pillars!
        const barGeom = new THREE.BoxGeometry(0.24, tall, 0.4);
        const barMat = new THREE.MeshBasicMaterial({ color: col });
        const left = new THREE.Mesh(barGeom, barMat);
        const right = new THREE.Mesh(barGeom, barMat);
        left.position.x = -0.35;
        right.position.x = 0.35;
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.9, tall),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        grp.add(left, right, glow);
      } else {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(tall * 0.42, 0.13, 10, 28),
          new THREE.MeshBasicMaterial({ color: col })
        );
        ring.scale.set(0.45, 1.0, 1.0);
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(tall * 0.35, tall * 0.8),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        grp.add(ring, glow);
      }
      grp.position.set(cx, Math.max(2.2, cy), zPos);
      return { mesh: grp };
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
        this.particles.burst(ev.x + 0.5, ev.y + 0.5, z, 22, 0x5ef2ff, 9.0, 0.2, 0.55);
        this.addShake(0.2);
        this.triggerFlash(0.28);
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
      this.waveRibbon.update(false, 0, 0, 0, time, 0x5ef2ff);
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

    if (hero.alive) {
      this.heroGroup.position.set(hx, hy, hz);
      this.heroGroup.rotation.z = hero.inCorridor3D ? 0 : hero.rotation;
      this.heroGroup.rotation.x = hero.inCorridor3D ? -hero.rotation * 0.5 : 0;
      this.heroGroup.scale.set(hero.scaleX, hero.scaleY, 1);
      this.shieldMesh.visible = hero.shieldCharges > 0;
      if (this.shieldMesh.visible) this.shieldMesh.rotation.y = time * 2.2;

      const waveColor =
        visualEra === 2
          ? 0xffd24c
          : visualEra === 4
            ? 0xffb84d
            : visualEra === 6 && hero.quantumPhase === 'retro'
              ? 0x44ff77
              : 0x5ef2ff;
      this.waveRibbon.update(hero.waveForm && !blinkHide, hx, hy, hz, time, waveColor);

      this.trailTimer += dt;
      if (!hero.waveForm && this.trailTimer >= 0.028) {
        this.trailTimer = 0;
        this.particles.trail(hero.x, hero.y + 0.45, hz, visualEra);
      }
    } else {
      this.waveRibbon.update(false, hx, hy, hz, time, 0x5ef2ff);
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
        v.solidMat.opacity = hero.busLayer === 'b' ? 0.34 : 1.0;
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
        v.mesh.scale.set(1.0 + spectrum.bass * 0.12, 1.0 + spectrum.bass * 0.12, 1);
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
      false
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
      const mode7 = Math.max(0, (progress - 0.82) / 0.18);
      const busDepth = hero.busLayer === 'b' ? 2.0 : 0;
      pos.set(hero.x + 5.5 - mode7 * 3.6, 3.8 + mode7 * 1.4, 17.5 + busDepth - mode7 * 2.0);
      look.set(hero.x + 6.0 + mode7 * 2.4, 3.2, hero.z * 0.45);
      fov = 38 + mode7 * 8;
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
