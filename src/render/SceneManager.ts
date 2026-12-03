import * as THREE from 'three';
import type { ChapterFeatures, CompiledChapter, EraId, HeroState, LevelItem, SimEvent } from '../core/types';
import { SKY_FRAGMENT, SKY_VERTEX } from './shaders/skyBackdrop.glsl';
import { INTERFERENCE_FRAGMENT, INTERFERENCE_VERTEX } from './shaders/interference.glsl';
import { PostPipeline } from './PostPipeline';
import { EnvironmentFactory } from './EnvironmentFactory';
import { getEraTextures } from './EraTextures';
import { ParticleSystem } from './ParticleSystem';
import { WaveRibbon } from './WaveRibbon';
import { VeilIris } from './VeilIris';
import { ERA_THEMES } from './theme';
import { disposeObject3D, markShared } from './dispose';
import { collectCausticKnotKeys } from './items/hazard/causticKnot';
import { tickCh3Trap } from './items/hazard/renderTear';
import type { ItemBuildContext, ItemFrameContext, ItemVisual } from './items/types';
import { buildItemVisual, updateItemVisuals } from './ItemLayer';
import { ScreenFx } from './ScreenFx';
import { PulseFx } from './PulseFx';
import { HeroVisual } from './HeroVisual';
import { TwinRenderer } from './TwinRenderer';
import { PortalFx } from './PortalFx';
import { EventFx } from './EventFx';
import { CameraRig } from './CameraRig';
import type { FrameContext } from './types';

/** Features before the first buildChapter (title screen / no chapter yet): no gameplay structures. */
const NO_FEATURES: ChapterFeatures = {
  mirror: false,
  mirrorAtExit: false,
  twinSpace: false,
  twinCues: false,
  waveForm: false,
  interferenceChamber: false,
  busB: false,
  corridor3D: false,
  gravityFlip: false,
  irisGates: false,
  veil: false,
  veilObstacles: false,
  chrono: false,
  quantumPhase: false
};

/**
 * The renderer facade: owns the THREE renderer / scene / camera / post pipeline, the sky, lights, environment and
 * the chapter's item visuals, and wires the subsystems (HeroVisual, TwinRenderer, PulseFx, PortalFx, EventFx,
 * CameraRig) together. main.ts drives it through `buildChapter`, `processEvents` and one `render(FrameContext)`
 * per frame.
 */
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
  private ambient: THREE.AmbientLight;
  private sunLight: THREE.DirectionalLight;

  private screen = new ScreenFx();
  private pulses: PulseFx;
  private hero: HeroVisual;
  private twin: TwinRenderer;
  private portalFx: PortalFx;
  private eventFx: EventFx;
  private camRig: CameraRig;

  // Epilogue Full-Circle 1974 Phosphor Pixel floating in infinite cosmos!
  private epiloguePixel: THREE.Group;
  // Best-run Ghost
  private ghostMesh: THREE.Mesh;

  private chapterGroup: THREE.Group;
  private chamberInterferenceMat: THREE.ShaderMaterial | null = null;
  private visuals: ItemVisual[] = [];
  private visualById = new Map<number, ItemVisual>();
  /** Gameplay structures of the built chapter: gameplay-relevant visuals follow these, never the skin. */
  private features: ChapterFeatures = NO_FEATURES;
  /** Seconds per beat of the built chapter (60 / bpm). */
  private secPerBeat = 0.5;
  private lastTime = 0;
  private checkpointFlags: THREE.Mesh[] = [];

  // What this frame's item updates report back (Ch IV aperture & Ch V Gargantua Event Horizon).
  private itemOut: ItemFrameContext['out'] = {
    irisFocus: 0,
    irisFocusPos: new THREE.Vector3(),
    irisFlare: 0,
    irisFlarePos: new THREE.Vector3(),
    singularityFocus: 0,
    singularityLens: 0,
    singularityPull: 0,
    singularityEscape: 0,
    singularityDive: 0,
    singularityDivePhase: 0,
    singularityReveal: 1,
    singularityAstrolabe: 1,
    hasSingularity: false,
    singularityPos: new THREE.Vector3()
  };
  private irisFlareNdc = new THREE.Vector3();
  private gravityWellNdc = new THREE.Vector3();
  private camDir = new THREE.Vector3();

  /** Smoothed Ch V shader envelopes (Photon Frame stillness, Phase 5.3 X-Ray, Surrender ∞ & 1974 Rift Crack). */
  private chronoBlend = 0;
  private chronoInfBlend = 0;
  private veilXrayBlend = 0;
  private veilCrackBlend = 0;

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
        uVeilTime: { value: 0 },
        uEra: { value: 1 },
        uBass: { value: 0 },
        uChrono: { value: 0 },
        uVeilReveal: { value: 1 },
        uVeilXray: { value: 0 },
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

    // Era textures are cached module-wide (EraTextures.getEraTextures): never freed with a chapter.
    for (const t of Object.values(getEraTextures())) markShared(t);
    this.env = new EnvironmentFactory();
    this.particles = new ParticleSystem();
    this.waveRibbon = new WaveRibbon();
    this.veil = new VeilIris();
    this.chapterGroup = new THREE.Group();
    this.pulses = new PulseFx();
    this.scene.add(
      this.env.group,
      this.particles.mesh,
      this.waveRibbon.group,
      this.veil.group,
      this.chapterGroup,
      this.pulses.group
    );

    // Creation order below matches the scene's original build order (object ids break transparent-sort ties).
    this.hero = new HeroVisual(this.scene, this.waveRibbon, this.particles, this.pulses, this.screen);
    this.twin = new TwinRenderer(this.scene);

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

    this.portalFx = new PortalFx(this.scene, {
      pulses: this.pulses,
      particles: this.particles,
      screen: this.screen,
      heroLight: this.hero,
      ribbons: [this.waveRibbon, this.twin.ribbon]
    });
    this.eventFx = new EventFx({
      particles: this.particles,
      pulses: this.pulses,
      screen: this.screen,
      portals: this.portalFx
    });
    this.camRig = new CameraRig(this.camera, this.screen);
  }

  /** prefers-reduced-motion: the portal FX keep their shakes / flashes gentle. */
  public get reducedMotion(): boolean {
    return this.portalFx.reducedMotion;
  }

  public set reducedMotion(on: boolean) {
    this.portalFx.reducedMotion = on;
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

  /** Dev tooling: attach/detach a world-space object (e.g. the debug overlay) to the live scene. */
  public addOverlay(obj: THREE.Object3D): void {
    this.scene.add(obj);
  }

  public removeOverlay(obj: THREE.Object3D): void {
    this.scene.remove(obj);
  }

  /** Dev tooling: the camera used for the main pass (read-only use, e.g. projecting labels). */
  public get debugCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  public triggerFlash(amount = 0.85): void {
    this.screen.triggerFlash(amount);
  }

  public addShake(amount: number): void {
    this.screen.addShake(amount);
  }

  public resetTrails(): void {
    for (const v of this.visuals) {
      v.iris?.reset();
      v.singularity?.reset();
    }
    this.waveRibbon.reset();
    this.twin.reset();
    this.hero.resetSingularityFx();
    this.eventFx.collapseWho = null;
    this.particles.clear();
    this.pulses.clear();
    this.portalFx.clear();
    this.camRig.resetBlends();
    this.chronoBlend = 0;
    this.chronoInfBlend = 0;
    this.veilXrayBlend = 0;
    this.veilCrackBlend = 0;
    this.veil.reset(3);
  }

  public snapCamera(
    heroX: number,
    heroY: number,
    heroZ: number,
    visualEra: EraId,
    progress: number,
    inCorridor3D = false,
    mirrorActive = false,
    veilMembranesLeft?: number,
    horizonRoll = 0
  ): void {
    this.camRig.snap(heroX, heroY, heroZ, visualEra, progress, inCorridor3D, mirrorActive, this.features, horizonRoll);
    if (veilMembranesLeft !== undefined) this.veil.reset(veilMembranesLeft);
  }

  // ---- chapter exit: drawn into the final portal (PortalFx) -----------------------------------------

  /** Start drawing the hero (and the Ch IV twin) into the final portal. Returns the portal centre. */
  public beginPortalExit(item: LevelItem | null, hero: HeroState, visualEra: EraId): { x: number; y: number; z: number } {
    const v = item ? (this.visualById.get(item.id) ?? null) : null;
    return this.portalFx.begin(v, hero, visualEra, this.features.mirror);
  }

  /** Fly-in progress (0..1), driven by main.ts while it moves the hero into the portal. */
  public setPortalExitProgress(u: number): void {
    this.portalFx.setProgress(u);
  }

  /** The hero is in: the portal releases the big burst and collapses. */
  public releasePortalExit(): void {
    this.portalFx.release();
  }

  // ---- checkpoints ----------------------------------------------------------------------------------

  public clearCheckpoints(): void {
    for (const f of this.checkpointFlags) {
      this.scene.remove(f);
      disposeObject3D(f);
    }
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
    if (last) {
      this.scene.remove(last);
      disposeObject3D(last);
    }
  }

  // ---- chapter build ----------------------------------------------------------------------------------

  public buildChapter(chapter: CompiledChapter, visualEra: EraId): void {
    // Free the previous chapter's GPU resources (shared caches are flagged with markShared and survive).
    for (const child of [...this.chapterGroup.children]) {
      this.chapterGroup.remove(child);
      disposeObject3D(child);
    }
    this.features = chapter.features;
    // Skin (visualEra) look of the built chapter: palette / mood only.
    const theme = ERA_THEMES[visualEra];
    this.secPerBeat = 60 / chapter.meta.bpm;
    this.visuals = [];
    this.visualById.clear();
    this.eventFx.setChapter(this.visuals, this.features);
    this.waveRibbon.reset();
    this.twin.ribbon.reset();
    this.portalFx.clear();
    this.eventFx.collapseWho = null;
    this.particles.clear();
    this.pulses.clear();
    this.camRig.resetBlends();
    this.chronoBlend = 0;
    this.chronoInfBlend = 0;
    this.veilXrayBlend = 0;
    this.veilCrackBlend = 0;
    this.chamberInterferenceMat = null;

    const ctx: ItemBuildContext = {
      era: visualEra,
      palette: theme.palette,
      tex: getEraTextures(),
      features: this.features,
      pulseRingGeom: this.pulses.ringGeom,
      causticKnotKeys: collectCausticKnotKeys(chapter.items)
    };

    // Ch II Double-Slit Chamber: calm low-luminance two-source interference backdrop behind the play line.
    // Decorative Ch II mood (not a gameplay cue): stays on the skin, deliberately not on features.interferenceChamber.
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
      const v = buildItemVisual(item, ctx, this.chapterGroup);
      this.visuals.push(v);
      this.visualById.set(item.id, v);
    }

    const lights = theme.lights;
    this.ambient.intensity = lights.ambient;
    this.sunLight.intensity = lights.sun;
    this.hero.applyTheme(theme);
  }

  public processEvents(events: SimEvent[], visualEra: EraId, hero?: HeroState): void {
    this.eventFx.process(events, visualEra, this.lastTime, hero);
  }

  // ---- frame ------------------------------------------------------------------------------------------

  public render(f: FrameContext): void {
    // Full-Circle Epilogue Mode: single calm 1974 green phosphor pixel floating in infinite starry cosmos!
    this.epiloguePixel.visible = f.epilogue;
    this.chapterGroup.visible = !f.epilogue;
    if (f.epilogue) {
      this.renderEpilogue(f);
      return;
    }

    const { dt, time, hero, visualEra, spectrum, progress } = f;
    this.skyMat.uniforms.uEpilogue.value = 0.0;
    this.lastTime = time;
    if (hero.alive) this.eventFx.collapseWho = null;
    this.portalFx.update(dt, time, hero);
    const collapseWho = this.eventFx.collapseWho;

    // 1. Dynamic Item Updates (first so Gargantua pull/escape/core state is current for HeroVisual & CameraRig)
    this.updateItems(f);

    // 2. Hero: Particle Square OR Uncollapsed Wave Ribbon (+ Gargantua tug / spaghettification / relativistic escape)
    const singHero = this.itemOut.hasSingularity
      ? {
          coreX: this.itemOut.singularityPos.x,
          coreY: this.itemOut.singularityPos.y,
          coreZ: -1.85,
          pull: this.itemOut.singularityPull,
          escape: this.itemOut.singularityEscape
        }
      : undefined;
    this.hero.update(f, this.features, collapseWho, this.portalFx, singHero);

    tickCh3Trap(time);

    // Update Double-Slit chamber two-source interference backdrop & transient wave collapse pulses
    if (this.chamberInterferenceMat) {
      this.chamberInterferenceMat.uniforms.uTime.value = time;
      this.chamberInterferenceMat.uniforms.uBass.value = spectrum.bass;
    }
    this.pulses.update(dt);

    // 3. Echo Twin (Ch IV): lives under the glass at the hero's x.
    this.twin.update(f, this.features.mirror, this.secPerBeat, collapseWho, this.portalFx);

    // 4. Best-run Ghost
    const ghost = f.ghost;
    if (ghost && hero.alive && visualEra >= 2) {
      this.ghostMesh.visible = true;
      this.ghostMesh.position.set(ghost.x + 0.5, ghost.y + 0.5, ghost.z);
      this.ghostMesh.rotation.z = ghost.rot;
    } else {
      this.ghostMesh.visible = false;
    }

    // 5. Dynamic Camera Rig
    this.camRig.update(f, this.features, this.itemOut, this.portalFx, collapseWho);

    const camDir = this.camDir;
    this.camera.getWorldDirection(camDir);
    this.skyMesh.position.copy(this.camera.position).addScaledVector(camDir, 95);
    this.skyMesh.quaternion.copy(this.camera.quaternion);
    this.skyMesh.scale.set(2.2, 2.2, 1);

    this.skyMat.uniforms.uTime.value = time;
    this.skyMat.uniforms.uVeilTime.value = this.features.veil ? hero.veilTime : time;
    this.skyMat.uniforms.uEra.value = visualEra;
    this.skyMat.uniforms.uBass.value = spectrum.bass;

    // Smooth Ch V Photon Frame, X-Ray Reality (after Ring 2 shatters), Surrender ∞ & 1974 CRT Crack
    const targetChrono = hero.chronoActive ? 1.0 : 0.0;
    this.chronoBlend += (targetChrono - this.chronoBlend) * Math.min(1, dt * 14);
    const targetInf = hero.chronoInfinite ? 1.0 : 0.0;
    this.chronoInfBlend += (targetInf - this.chronoInfBlend) * Math.min(1, dt * 8);
    const targetXray = this.features.veil && f.veilMembranesLeft <= 1 && hero.chronoActive ? 1.0 : 0.0;
    this.veilXrayBlend += (targetXray - this.veilXrayBlend) * Math.min(1, dt * 7);
    const targetCrack = this.features.veil && hero.surrenderPassed ? 1.0 : 0.0;
    this.veilCrackBlend += (targetCrack - this.veilCrackBlend) * Math.min(1, dt * 3.4);

    const veilReveal = this.itemOut.hasSingularity ? this.itemOut.singularityReveal : 1.0;
    const astrolabeReveal = this.itemOut.hasSingularity ? this.itemOut.singularityAstrolabe : 1.0;
    this.skyMat.uniforms.uChrono.value = this.chronoBlend;
    this.skyMat.uniforms.uVeilReveal.value = veilReveal;
    this.skyMat.uniforms.uVeilXray.value = this.veilXrayBlend;
    this.skyMat.uniforms.uQuantumRetro.value = hero.quantumPhase === 'retro' ? 1.0 : 0.0;

    // 6. Environment, Dissolving Veil Iris & Particles
    this.env.update(
      visualEra,
      this.features,
      hero.x,
      this.features.veil ? hero.veilTime : time,
      spectrum,
      hero.inCorridor3D || this.camRig.corridorBlend > 0.04,
      hero.waveForm || hero.gravityDir === -1,
      false,
      hero.busLayer,
      hero.corridorZOffset,
      this.features.mirror ? this.camRig.mirrorBlend : 0,
      astrolabeReveal
    );
    this.veil.update(
      dt,
      time,
      hero.veilTime,
      hero.x,
      spectrum.bass,
      progress,
      f.veilMembranesLeft,
      hero.chronoActive,
      this.features.veil && progress > 0.04,
      astrolabeReveal
    );
    this.particles.update(dt * (hero.chronoActive && this.features.veil ? 0.12 : hero.timeScale));

    // 7. Ch VI Quantum Rift Split Sweep: tracks the quantum phase, so it follows the chapter (the post shader only
    // draws the split in the era-6 skin; the tilt applies in any skin).
    const quantum = this.features.quantumPhase;
    const targetSplit =
      quantum
        ? hero.quantumPhase === 'retro'
          ? 0.85 + Math.sin(time * 2.2) * 0.025
          : 0.16 + Math.sin(time * 2.2) * 0.025
        : 0;
    this.riftSplitX += (targetSplit - this.riftSplitX) * Math.min(1, dt * 11);

    const viewportTilt =
      quantum && progress > 0.58
        ? Math.sin(time * 2.2) * 0.04 * ((progress - 0.58) / 0.42)
        : 0;

    this.screen.flash = Math.max(0, this.screen.flash - dt * 2.4);
    this.screen.shake = Math.max(0, this.screen.shake - dt * 2.2);

    // Ch IV / Ch V monumental aperture crossing: anamorphic lens flare anchored on the aperture's screen position.
    let lensFlare = 0;
    let flareTint: THREE.Color | undefined;
    const flareNdc = this.irisFlareNdc;
    if (this.itemOut.irisFlare > 0.001) {
      flareNdc.copy(this.itemOut.irisFlarePos).project(this.camera);
      if (flareNdc.z < 1) {
        lensFlare = this.itemOut.irisFlare;
        flareTint = this.itemOut.irisFlareTint;
      }
    }
    // Chapter exit release: the same lens flare, tinted to the portal's accent, at the portal centre.
    const exitFlare = this.portalFx.flare;
    if (exitFlare > 0.001 && exitFlare > lensFlare) {
      flareNdc.copy(this.portalFx.flarePos).project(this.camera);
      if (flareNdc.z < 1) {
        lensFlare = exitFlare;
        flareTint = this.portalFx.flareTint;
      }
    }

    // Ch V Opening Gargantua: project the black hole centre into screen UV for Einstein lensing & dive ring.
    let gravityWellStrength = 0;
    const gwNdc = this.gravityWellNdc;
    if (this.itemOut.singularityLens > 0.002 || this.itemOut.singularityDive > 0.002) {
      gwNdc.copy(this.itemOut.singularityPos).project(this.camera);
      if (gwNdc.z < 1) {
        gravityWellStrength = this.itemOut.singularityLens;
      }
    }

    this.post.render(this.scene, this.camera, {
      time,
      era: visualEra,
      bass: spectrum.bass,
      progress,
      chrono: this.chronoBlend,
      chronoInfinite: this.chronoInfBlend,
      veilRiftCrack: this.veilCrackBlend,
      gravityWellX: gwNdc.x * 0.5 + 0.5,
      gravityWellY: gwNdc.y * 0.5 + 0.5,
      gravityWellStrength,
      horizonDive: this.itemOut.singularityDive,
      horizonDivePhase: this.itemOut.singularityDivePhase,
      flash: this.screen.flash,
      riftSplitX: this.riftSplitX,
      viewportTilt,
      lensFlare,
      lensFlareX: flareNdc.x * 0.5 + 0.5,
      lensFlareY: flareNdc.y * 0.5 + 0.5,
      lensFlareTint: flareTint
    });
  }

  private renderEpilogue(f: FrameContext): void {
    const { dt, time, visualEra, spectrum } = f;
    this.hero.hide(time);
    this.twin.hide(time);
    this.ghostMesh.visible = false;
    this.veil.update(dt, time, time, 0, spectrum.bass, 1, 0, false, false);

    this.camRig.epilogue();

    this.epiloguePixel.position.set(0, 2.35 + Math.sin(time * 1.4) * 0.2, 0);
    this.epiloguePixel.rotation.y = Math.sin(time * 0.5) * 0.25;
    const pulse = 1.0 + Math.sin(time * 2.2) * 0.06;
    this.epiloguePixel.scale.setScalar(pulse);

    const camDir = this.camDir;
    this.camera.getWorldDirection(camDir);
    this.skyMesh.position.copy(this.camera.position).addScaledVector(camDir, 90);
    this.skyMesh.quaternion.copy(this.camera.quaternion);
    this.skyMesh.scale.set(2.2, 2.2, 1);

    this.skyMat.uniforms.uTime.value = time;
    this.skyMat.uniforms.uVeilTime.value = time;
    this.skyMat.uniforms.uVeilReveal.value = 1.0;
    this.skyMat.uniforms.uVeilXray.value = 0.0;
    this.skyMat.uniforms.uEpilogue.value = 1.0;
    this.skyMat.uniforms.uBass.value = 0.2;

    this.env.update(visualEra, this.features, 0, time, spectrum, false, false, true);
    this.post.render(this.scene, this.camera, {
      time,
      era: 5,
      bass: 0.15,
      progress: 1,
      chrono: 0,
      flash: this.screen.flash,
      riftSplitX: 0,
      viewportTilt: 0,
      lensFlare: 0,
      lensFlareX: 0.5,
      lensFlareY: 0.5
    });
    this.screen.flash = Math.max(0, this.screen.flash - dt * 1.5);
  }

  /** Fill this frame's item context, then run the generic item loop (ItemLayer) over the chapter's visuals. */
  private updateItems(f: FrameContext): void {
    const { hero, musicTime, time } = f;
    // Reflections of the hero's world recede while the Echo Twin owns the space under the glass.
    const reflectK = 1 - 0.85 * this.camRig.mirrorBlend;
    const beats = musicTime / this.secPerBeat;
    this.itemOut.irisFocus = 0;
    this.itemOut.irisFlare = 0;
    this.itemOut.irisFlareTint = undefined;
    this.itemOut.singularityFocus = 0;
    this.itemOut.singularityLens = 0;
    this.itemOut.singularityPull = 0;
    this.itemOut.singularityEscape = 0;
    this.itemOut.singularityDive = 0;
    this.itemOut.singularityDivePhase = 0;
    this.itemOut.singularityReveal = 1;
    this.itemOut.singularityAstrolabe = 1;
    this.itemOut.hasSingularity = false;
    const exitVisual = this.portalFx.visual;
    const frame: ItemFrameContext = {
      dt: f.dt,
      time,
      musicTime,
      hero,
      visualEra: f.visualEra,
      features: this.features,
      bpm: f.chapter.meta.bpm,
      baseSpeed: f.chapter.meta.baseSpeed,
      secPerBeat: this.secPerBeat,
      bass: f.spectrum.bass,
      beatPhase: beats - Math.floor(beats),
      exitVisual,
      exitDoorScale: exitVisual ? this.portalFx.doorScale(time) : 1,
      fade: 1,
      bobDy: 0,
      out: this.itemOut
    };
    updateItemVisuals(this.visuals, frame, reflectK);
  }
}
