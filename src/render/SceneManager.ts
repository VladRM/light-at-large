import * as THREE from 'three';
import type { ChapterFeatures, CompiledChapter, EraId, HeroState, LevelItem, SimEvent } from '../core/types';
import { getCh6Choreography } from '../core/quantum';
import { QuantumRails, buildTwist } from './QuantumRails';
import { ObserverBridges } from './ObserverBridges';
import { Afterimage } from './Afterimage';
import { SkySoftPass } from './SkySoftPass';
import { SKY_FRAGMENT, SKY_VERTEX } from './shaders/skyBackdrop.glsl';
import { INTERFERENCE_FRAGMENT, INTERFERENCE_VERTEX } from './shaders/interference.glsl';
import { PostPipeline, type PostState } from './PostPipeline';
import { EnvironmentFactory } from './EnvironmentFactory';
import { getEraTextures } from './EraTextures';
import { ParticleSystem } from './ParticleSystem';
import { WaveRibbon } from './WaveRibbon';
import { VeilIris } from './VeilIris';
import { OriginCathedral } from './OriginCathedral';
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
import { PhosphorTrail } from './items/lightBridge';
import { Photon } from './Photon';
import { Palimpsest } from './Palimpsest';
import { CameraRig } from './CameraRig';
import type { FrameContext } from './types';

/** Smoothstep of t over [0, 1]. */
function smooth01(t: number): number {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/** Features before the first buildChapter (title screen / no chapter yet): no gameplay structures. */
const NO_FEATURES: ChapterFeatures = {
  persistence: false,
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

// Side-scrolling cameras look ahead of the hero. Keep enough horizontal view on narrow screens.
const MIN_VIEW_ASPECT = 1.2;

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
  private cathedral: OriginCathedral;

  private skyMesh: THREE.Mesh;
  private gravityWell?: LevelItem;
  private archive?: Palimpsest;
  private phosphor = new PhosphorTrail();
  private skyMat: THREE.ShaderMaterial;
  private afterimage = new Afterimage();
  /** Eras 5 & 6: the sky's smooth layers at reduced size (sampled by skyMat). */
  private skySoft: SkySoftPass;
  private quantumRails = new QuantumRails();
  private observerBridges = new ObserverBridges();
  private ambient: THREE.AmbientLight;
  private sunLight: THREE.DirectionalLight;

  private screen = new ScreenFx();
  private pulses: PulseFx;
  private hero: HeroVisual;
  private twin: TwinRenderer;
  private portalFx: PortalFx;
  private eventFx: EventFx;
  private hasSeenWaveForm = false;
  private camRig: CameraRig;

  // The original phosphor pixel, held in view through both pages of the epilogue.
  private epiloguePixel: THREE.Group;
  private epilogueOpening = 0;
  private epilogueReducedMotion = false;
  // Best-run Ghost
  private ghostMesh: THREE.Mesh;

  private chapterGroup: THREE.Group;
  private chamberInterference: THREE.ShaderMaterial[] = [];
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
    astrolabeOpacity: 1,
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
  /** Filled in place by updateItems each frame (`out` is fixed here; every other field is overwritten). */
  private readonly itemFrame = { out: this.itemOut } as ItemFrameContext;
  private irisFlareNdc = new THREE.Vector3();
  private gravityWellNdc = new THREE.Vector3();
  private quantumWaveNdc = new THREE.Vector3();
  private camDir = new THREE.Vector3();
  private projTmp = new THREE.Vector3();
  /** Per-frame scratch (filled in place, never retained by the callee): Gargantua core for HeroVisual. */
  private readonly singHero = { coreX: 0, coreY: 0, coreZ: -1.85, pull: 0, escape: 0 };
  /** Per-frame post state of the live world, mutated in place each frame (PostPipeline only reads it). */
  private readonly postState: PostState = {
    trace: undefined,
    photonLens: undefined,
    time: 0,
    era: 1,
    bass: 0,
    progress: 0,
    chrono: 0,
    chronoInfinite: 0,
    veilRiftCrack: 0,
    gravityWellX: 0.5,
    gravityWellY: 0.5,
    gravityWellStrength: 0,
    horizonDive: 0,
    horizonDivePhase: 0,
    flash: 0,
    riftSplitX: 0,
    quantumWaveX: 0.35,
    quantumWaveY: 0.35,
    quantumWaveRadius: 0,
    quantumWaveStrength: 0,
    quantumLeftEra: 1,
    quantumRetro: 0,
    quantumRiftGlow: 1,
    quantumWaveToRetro: 0,
    finaleSupernova: 0,
    finaleImplode: 0,
    finaleCrtReveal: 0,
    finalePinpoint: 0,
    viewportTilt: 0,
    lensFlare: 0,
    lensFlareX: 0.5,
    lensFlareY: 0.5,
    lensFlareTint: undefined
  };
  /** The epilogue's post state: constant but for the fields renderEpilogue sets each frame. */
  private readonly epiloguePostState: PostState = {
    time: 0,
    era: 5,
    bass: 0.18,
    progress: 1,
    chrono: 0,
    flash: 0,
    riftSplitX: 0,
    finaleSupernova: 0,
    finaleImplode: 0,
    finaleCrtReveal: 0,
    finalePinpoint: 0,
    viewportTilt: 0,
    lensFlare: 0,
    lensFlareX: 0.5,
    lensFlareY: 0.5
  };

  /** Smoothed Ch V shader envelopes (Photon Frame stillness, Phase 5.3 X-Ray, Surrender ∞ & 1974 Rift Crack). */
  private chronoBlend = 0;
  private chronoInfBlend = 0;
  private veilXrayBlend = 0;
  private veilCrackBlend = 0;

  /** Ch VI Quantum Wavefront ripple + smoothed retro sky blend. */
  private quantumRetroBlend = 0;
  private quantumWaveAge = -1;
  private quantumWaveOriginX = 0.35;
  private quantumWaveOriginY = 0.35;
  private quantumWaveToRetro = 0;

  public riftSplitX = 0.5;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      // The world is drawn into PostPipeline's target; the canvas only ever gets the
      // full-screen composite quad, so MSAA here would smooth nothing.
      antialias: false,
      powerPreference: 'high-performance'
    });
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.autoClear = false;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 240);
    this.camera.zoom = Math.min(1, this.camera.aspect / MIN_VIEW_ASPECT);
    this.camera.updateProjectionMatrix();
    this.post = new PostPipeline(this.renderer, w * dpr, h * dpr);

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
        uSymEra: { value: 5 },
        uWell: { value: new THREE.Vector3() },
        uMind: { value: new THREE.Vector4() },
        uSymBlend: { value: 0 },
        uPaper: { value: 0 },
        uEpilogue: { value: 0 },
        uEpilogueOpening: { value: 0 },
        uEpilogueFocus: { value: new THREE.Vector2(0.5, 0.5) },
        uEpilogueResolution: { value: new THREE.Vector2(canvas.width, canvas.height) }
      },
      depthWrite: false
    });
    this.skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(180, 105), this.skyMat);
    this.skySoft = new SkySoftPass(this.skyMat, this.skyMesh);
    this.scene.add(this.skyMesh, this.afterimage.group, this.quantumRails.group, this.observerBridges.group);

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
    this.cathedral = new OriginCathedral();
    this.chapterGroup = new THREE.Group();
    this.pulses = new PulseFx();
    this.scene.add(
      this.env.group,
      this.particles.mesh,
      this.phosphor.mesh,
      this.waveRibbon.group,
      this.veil.group,
      this.cathedral.group,
      this.chapterGroup,
      this.pulses.group
    );

    // Creation order below matches the scene's original build order (object ids break transparent-sort ties).
    this.hero = new HeroVisual(this.scene, this.waveRibbon, this.particles, this.pulses, this.screen);
    this.twin = new TwinRenderer(this.scene);

    this.epiloguePixel = new THREE.Group();
    const spark = new Photon();
    spark.update(1, 0, 0x44ff77);
    this.epiloguePixel.add(spark);
    this.epiloguePixel.visible = false;
    this.scene.add(this.epiloguePixel);

    this.ghostMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.43),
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
    this.hero.reducedMotion = on;
    this.twin.reducedMotion = on;
    this.camRig.reducedMotion = on;
    this.portalFx.reducedMotion = on;
    this.env.reducedMotion = on;
    this.epilogueReducedMotion = on;
  }

  public resize(): void {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (
      this.canvas.width === Math.floor(w * dpr) &&
      this.canvas.height === Math.floor(h * dpr) &&
      this.renderer.getPixelRatio() === dpr
    ) {
      return;
    }
    this.camera.aspect = w / h;
    this.camera.zoom = Math.min(1, this.camera.aspect / MIN_VIEW_ASPECT);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.post.resize(w * dpr, h * dpr);
    this.afterimage.resize(this.canvas.width, this.canvas.height);
    this.skySoft.resize(this.canvas.width, this.canvas.height);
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

  /**
   * Where the rendered hero body is on screen (CSS px, viewport origin top-left), projected through the camera of the
   * last frame; null when it is behind the camera. Used by the passage screen to collapse the world onto the hero.
   */
  public heroScreenPosition(): { x: number; y: number } | null {
    const v = this.projTmp.copy(this.hero.worldPosition).project(this.camera);
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || v.z < -1 || v.z > 1) return null;
    return {
      x: this.canvas.offsetLeft + (v.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: this.canvas.offsetTop + (0.5 - v.y * 0.5) * this.canvas.clientHeight
    };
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
    this.quantumRetroBlend = 0;
    this.quantumWaveAge = -1;
    this.riftSplitX = 0.5;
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
    horizonRoll = 0,
    quantumPhase: 'cosmic' | 'retro' = 'cosmic',
    beat = 0
  ): void {
    this.camRig.snap(heroX, heroY, heroZ, visualEra, progress, inCorridor3D, mirrorActive, this.features, horizonRoll);
    if (veilMembranesLeft !== undefined) this.veil.reset(veilMembranesLeft);
    if (this.features.quantumPhase) {
      const ch6 = getCh6Choreography(beat);
      this.quantumRetroBlend = quantumPhase === 'retro' ? 1 : 0;
      this.riftSplitX = ch6.centerSplit
        ? 0.5 + (quantumPhase === 'retro' ? 0.025 : -0.025)
        : quantumPhase === 'retro'
          ? 0.85
          : 0.15;
    }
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
    this.observerBridges.buildChapter(chapter);
    // Free the previous chapter's GPU resources (shared caches are flagged with markShared and survive).
    for (const child of [...this.chapterGroup.children]) {
      this.chapterGroup.remove(child);
      disposeObject3D(child);
    }
    this.features = chapter.features;
    this.archive = chapter.meta.id === 7 ? new Palimpsest(chapter.meta.baseSpeed * 60 / chapter.meta.bpm) : undefined;
    if (this.archive) this.chapterGroup.add(this.archive.group);
    this.gravityWell = chapter.items.find(item => item.kind === 'gravity_well');
    if (chapter.meta.id === 6) {
      this.chapterGroup.add(buildTwist(chapter.meta.baseSpeed * 60 / chapter.meta.bpm));
    }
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
    this.quantumRetroBlend = 0;
    this.quantumWaveAge = -1;
    this.riftSplitX = 0.5;
    this.chamberInterference.length = 0;
    this.cathedral.setAnchor(chapter.lengthX, 3.5, -2.8);

    const ctx: ItemBuildContext = {
      beatWidth: chapter.meta.baseSpeed * this.secPerBeat,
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
      for (const slitGate of chapter.items) {
        if (slitGate.gateKind !== 'double_slit') continue;
        const detGate = chapter.items.find(i => i.gateKind === 'observer_gate' && i.x > slitGate.x);
        if (!detGate || detGate.x <= slitGate.x + 8) continue;
        const spanW = detGate.x - slitGate.x;
        const spanH = 8.4;
        const field = new THREE.ShaderMaterial({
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
          field
        );
        this.chamberInterference.push(field);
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

    // Warm every shader of the new chapter now, not on the frame a material first shows up (hidden objects
    // included). The sky plane's material is swapped per frame, so put this chapter's one on it first.
    this.skyMesh.material = visualEra === 0 ? this.afterimage.backdrop : this.skyMat;
    this.post.precompile(this.scene, this.camera);
    if (visualEra === 0) this.post.precompile(this.afterimage.skyScene, this.afterimage.skyCamera);
    else this.afterimage.dispose();
    if (visualEra === 5 || visualEra === 6) this.post.precompile(this.skySoft.scene, this.camera);
    else this.skySoft.dispose();
  }

  public processEvents(events: SimEvent[], visualEra: EraId, hero?: HeroState): void {
    for (const ev of events) {
      if (ev.type === 'phase_shift') {
        this.quantumWaveAge = 0;
        this.quantumWaveToRetro = ev.detail === 'retro' ? 1 : 0;
        this.quantumWaveNdc.set(ev.x + 0.5, ev.y + 0.5, ev.z ?? 0).project(this.camera);
        this.quantumWaveOriginX = Math.max(0.05, Math.min(0.95, this.quantumWaveNdc.x * 0.5 + 0.5));
        this.quantumWaveOriginY = Math.max(0.05, Math.min(0.95, this.quantumWaveNdc.y * 0.5 + 0.5));
      }
    }
    this.eventFx.process(events, visualEra, this.lastTime, hero);
  }

  // ---- frame ------------------------------------------------------------------------------------------

  public render(f: FrameContext): void {
    const fu = f.finaleProgress;
    // The finale's last stage and the epilogue share one live scene.
    const inEpilogueWorld = f.epilogue || (fu !== undefined && fu >= 0.55);
    this.epiloguePixel.visible = inEpilogueWorld;
    this.chapterGroup.visible = fu === undefined && !inEpilogueWorld;
    this.quantumRails.group.visible = !inEpilogueWorld && f.visualEra === 6;
    if (inEpilogueWorld) {
      this.observerBridges.group.visible = false;
      const pullback = fu !== undefined ? Math.max(0, Math.min(1, (fu - 0.55) / 0.45)) : 1;
      const pinpoint = fu !== undefined ? Math.max(0, 1 - Math.max(0, Math.min(1, (fu - 0.55) / 0.12))) : 0;
      const crtPhase = fu !== undefined ? Math.max(0, Math.min(1, (fu - 0.56) / 0.26)) : 0;
      const crtReveal = fu !== undefined && crtPhase > 0 && crtPhase < 1 ? Math.sin(crtPhase * Math.PI) : 0;
      this.renderEpilogue(f, pullback, crtReveal, pinpoint);
      return;
    }

    const { dt, time, hero, visualEra, spectrum, progress } = f;
    this.epilogueOpening = 0;
    this.skyMat.uniforms.uEpilogue.value = 0.0;
    this.lastTime = time;
    if (hero.alive) this.eventFx.collapseWho = null;
    this.portalFx.update(dt, time, hero);
    const collapseWho = this.eventFx.collapseWho;

    // 1. Dynamic Item Updates (first so Gargantua pull/escape/core state is current for HeroVisual & CameraRig)
    this.updateItems(f);
    this.observerBridges.update(f, this.reducedMotion);

    // 2. Hero: Particle Square OR Uncollapsed Wave Ribbon (+ Gargantua tug / spaghettification / relativistic escape)
    let singHero: SceneManager['singHero'] | undefined;
    if (this.itemOut.hasSingularity) {
      singHero = this.singHero;
      singHero.coreX = this.itemOut.singularityPos.x;
      singHero.coreY = this.itemOut.singularityPos.y;
      singHero.pull = this.itemOut.singularityPull;
      singHero.escape = this.itemOut.singularityEscape;
    }
    this.phosphor.update(f);
    this.archive?.update(f, this.reducedMotion);
    this.hero.update(f, this.features, collapseWho, this.portalFx, singHero);

    tickCh3Trap(this.reducedMotion ? 0 : time);

    // Update Double-Slit chamber two-source interference backdrop & transient wave collapse pulses
    for (const field of this.chamberInterference) {
      field.uniforms.uTime.value = this.reducedMotion ? 0 : time;
      field.uniforms.uBass.value = spectrum.bass;
    }
    this.pulses.update(dt);

    // 3. Echo Twin (Ch IV & Ch VI 2024 vignette): lives under the glass at the hero's x.
    this.twin.update(f, this.features.mirror, this.secPerBeat, collapseWho, this.portalFx, this.features.quantumPhase);

    // 4. Best-run Ghost
    const ghost = f.ghost;
    if (ghost && !this.archive && hero.alive && visualEra >= 2) {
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
    this.afterimage.group.visible = f.chapter.meta.id === 0;
    this.skyMesh.material = visualEra === 0 ? this.afterimage.backdrop : this.skyMat;
    if (f.chapter.meta.id === 0) {
      this.skyMesh.scale.setScalar(Math.max(2.2, 0.65 * this.camera.aspect) / this.camera.zoom);
      this.afterimage.update(f, this.camera, this.canvas, this.reducedMotion);
    } else if (visualEra === 6) {
      this.skyMesh.scale.setScalar(Math.max(2.2, this.camera.aspect) / this.camera.zoom);
    } else {
      this.skyMesh.scale.set(2.2, 2.2, 1);
    }

    this.skyMat.uniforms.uTime.value = time;
    this.skyMat.uniforms.uVeilTime.value = this.features.veil ? hero.veilTime : time;
    this.skyMat.uniforms.uEra.value = visualEra;
    this.skyMat.uniforms.uPaper.value = this.archive ? this.archive.paper : 0;
    if (visualEra === 7 && this.reducedMotion) this.skyMat.uniforms.uTime.value = 0;
    this.skyMat.uniforms.uBass.value = spectrum.bass;
    if (visualEra === 4 && this.reducedMotion) {
      // Ch IV: still haze / shafts / strands at a fixed pleasant phase; the bass glow is only a faint lift.
      this.skyMat.uniforms.uTime.value = 11.5;
      this.skyMat.uniforms.uBass.value = 0.3 + spectrum.bass * 0.1;
    }

    // Smooth Ch V Photon Frame, X-Ray Reality (after Ring 2 shatters), Surrender ∞ & 1974 CRT Crack
    const targetChrono = hero.chronoActive ? 1.0 : 0.0;
    this.chronoBlend += (targetChrono - this.chronoBlend) * Math.min(1, dt * 14);
    const targetInf = hero.chronoInfinite ? 1.0 : 0.0;
    this.chronoInfBlend += (targetInf - this.chronoInfBlend) * Math.min(1, dt * 8);
    const targetXray = this.features.veil && f.veilMembranesLeft <= 1 && hero.chronoActive ? 1.0 : 0.0;
    this.veilXrayBlend += (targetXray - this.veilXrayBlend) * Math.min(1, dt * 7);
    const targetCrack = this.features.veil && hero.surrenderPassed ? 1.0 : 0.0;
    this.veilCrackBlend += (targetCrack - this.veilCrackBlend) * Math.min(1, dt * 3.4);

    const beats = f.musicTime / this.secPerBeat;
    const ch6 = this.features.quantumPhase ? getCh6Choreography(beats) : null;
    const targetRetro = hero.quantumPhase === 'retro' ? 1.0 : 0.0;
    this.quantumRetroBlend += (targetRetro - this.quantumRetroBlend) * Math.min(1, dt * 14);

    const veilReveal = this.itemOut.hasSingularity ? this.itemOut.singularityReveal : 1.0;
    const astrolabeReveal = this.itemOut.hasSingularity ? this.itemOut.singularityAstrolabe : 1.0;
    this.skyMat.uniforms.uChrono.value = this.chronoBlend;
    this.skyMat.uniforms.uVeilReveal.value = veilReveal;
    this.skyMat.uniforms.uVeilXray.value = this.veilXrayBlend;
    this.skyMat.uniforms.uQuantumRetro.value = this.quantumRetroBlend;
    this.skyMat.uniforms.uSymEra.value = ch6 ? ch6.symEra : 5;
    this.skyMat.uniforms.uSymBlend.value = ch6 ? ch6.symBlend : 0;

    if (this.features.quantumPhase) this.quantumRails.group.visible = true;
    if (visualEra === 6 || this.features.quantumPhase) {
      const motionTime = this.reducedMotion ? 0 : f.musicTime;
      const ramp = THREE.MathUtils.smoothstep;
      this.quantumRails.update(
        hero.x, hero.y, motionTime, this.quantumRetroBlend, this.camRig.mirrorBlend,
        ramp(beats, 68.3, 69.5) * (1 - ramp(beats, 116.4, 118)),
        ramp(beats, 28, 29) * (1 - ramp(beats, 53.8, 54.2)),
        1 - ramp(fu ?? 0, 0, 0.17),
        this.features.quantumPhase ? f.chapter.meta.baseSpeed * this.secPerBeat : 0
      );
      this.skyMat.uniforms.uTime.value = motionTime;
      this.skyMat.uniforms.uBass.value = this.reducedMotion ? 0 : spectrum.bass;
    }

    // 6. Environment, Dissolving Veil Iris & Particles
    this.env.update(
      visualEra,
      this.features,
      hero.x,
      this.features.veil ? hero.veilTime : time,
      spectrum,
      hero.inCorridor3D || this.camRig.corridorBlend > 0.04,
      hero.waveForm || hero.gravityDir === -1 || hero.quantumGravity,
      false,
      hero.busLayer,
      hero.corridorZOffset,
      this.features.mirror ? this.camRig.mirrorBlend : 0,
      astrolabeReveal,
      beats,
      hero.quantumGravity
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
      astrolabeReveal,
      this.itemOut.astrolabeOpacity
    );
    // Ch VI Grand Finale envelopes during Stages 1 & 2 (fu in [0, 0.55))
    let fAlign = 0;
    let fBlast = 0;
    let fSupernova = 0;
    let fImplode = 0;
    let fPinpoint = 0;
    if (fu !== undefined) {
      fAlign = smooth01(fu / 0.19);
      fBlast = Math.exp(-Math.pow((fu - 0.195) / 0.038, 2));
      fSupernova = Math.max(0, Math.min(1, (fu - 0.18) / 0.16));
      fImplode = smooth01((fu - 0.35) / 0.16);
      fPinpoint = smooth01((fu - 0.43) / 0.10);
    }

    // Colossal 42u Nested-Era OriginCathedral looming at the end of Chapter VI!
    this.cathedral.update(
      this.features.quantumPhase && (beats >= 115 || fu !== undefined),
      this.reducedMotion ? 0 : time,
      beats,
      spectrum.bass,
      fAlign,
      fImplode,
      fBlast,
      hero,
      fu ?? 0,
      this.reducedMotion,
      f.journey
    );

    this.particles.update(dt * (hero.chronoActive && this.features.veil ? 0.12 : hero.timeScale));

    // 7. Ch VI Living 50/50 Quantum Rift & Expanding Circular Wavefront
    // During the live Grand Finale Stages 1 & 2, the 50/50 rift converges dead-center and dissolves into pure Cosmos!
    const quantum = this.features.quantumPhase;
    const eclipse = THREE.MathUtils.smoothstep(beats, 99, 102) * (1 - THREE.MathUtils.smoothstep(beats, 106, 109));
    const twist = THREE.MathUtils.smoothstep(beats, 71, 74) * (1 - THREE.MathUtils.smoothstep(beats, 89, 92));
    const riftGlow = (1 - eclipse) * (1 - 0.76 * twist) * (ch6?.centerSplit ? 1.1 : 0.85) * (1 - THREE.MathUtils.smoothstep(beats, 129, 134));
    const drift = this.reducedMotion ? 0 : 1;
    const targetSplit = quantum
      ? fu !== undefined
        ? 0.5 * (1 - fAlign)
        : ch6?.centerSplit
          ? 0.5 + (hero.quantumPhase === 'retro' ? 0.025 : -0.025) + drift * Math.sin(time * 2.4) * 0.016
          : (hero.quantumPhase === 'retro' ? 0.85 : 0.15) + drift * Math.sin(time * 2.2) * 0.018
      : 0;
    this.riftSplitX += (targetSplit - this.riftSplitX) * Math.min(1, dt * 10);

    this.skyMat.uniforms.uMind.value.set(this.canvas.width, this.canvas.height, beats, this.riftSplitX);

    const well = this.gravityWell;
    const lens = this.skyMat.uniforms.uWell.value;
    lens.z = 0;
    if (well && eclipse > 0 && !this.reducedMotion) {
      const core = this.projTmp.set(well.x + well.w / 2, well.y, -0.28).project(this.camera);
      lens.set(core.x * 0.5 + 0.5, core.y * 0.5 + 0.5, eclipse);
    }

    let waveRadius = 0;
    let waveStrength = 0;
    if (this.quantumWaveAge >= 0) {
      this.quantumWaveAge += dt;
      const dur = 0.52;
      if (this.quantumWaveAge >= dur) {
        this.quantumWaveAge = -1;
      } else {
        const u = this.quantumWaveAge / dur;
        const ease = 1 - (1 - u) * (1 - u);
        waveRadius = 0.04 + ease * 1.95;
        waveStrength = Math.sin(u * Math.PI) * (1 - u * 0.35);
      }
    }

    const viewportTilt = 0;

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

    const photonLens = !this.reducedMotion && visualEra === 5 && hero.alive && !hero.waveForm
      ? this.projTmp.copy(this.hero.worldPosition).project(this.camera) : undefined;
    // Ch 0 sky: its soft half is shaded at reduced size; the backdrop on the sky plane adds the crisp half over it.
    if (visualEra === 0) this.afterimage.renderSky(this.renderer, this.canvas);
    // Ch V (once the Veil shows) and Ch VI skies: their fbm layers likewise, sampled by skyMat.
    this.skySoft.render(this.renderer, this.camera, this.canvas, visualEra === 6 || (visualEra === 5 && veilReveal > 0.005));
    const ps = this.postState;
    ps.trace = visualEra === 1 ? hero.lightTrace : undefined;
    ps.photonLens = photonLens;
    ps.time = visualEra === 6 && this.reducedMotion ? 0 : time;
    ps.era = visualEra;
    ps.bass = spectrum.bass;
    ps.progress = progress;
    ps.chrono = this.chronoBlend;
    ps.chronoInfinite = this.chronoInfBlend;
    ps.veilRiftCrack = this.veilCrackBlend;
    ps.gravityWellX = gwNdc.x * 0.5 + 0.5;
    ps.gravityWellY = gwNdc.y * 0.5 + 0.5;
    ps.gravityWellStrength = gravityWellStrength;
    ps.horizonDive = this.itemOut.singularityDive;
    ps.horizonDivePhase = this.itemOut.singularityDivePhase;
    ps.flash = this.screen.flash;
    ps.riftSplitX = this.riftSplitX;
    ps.quantumWaveX = this.quantumWaveOriginX;
    ps.quantumWaveY = this.quantumWaveOriginY;
    ps.quantumWaveRadius = waveRadius;
    ps.quantumWaveStrength = this.reducedMotion ? 0 : waveStrength;
    ps.quantumLeftEra = ch6 ? 1 + (ch6.leftSplitEra - 1) * Math.min(1, ch6.symBlend / 0.65) : 1;
    ps.quantumRetro = this.quantumRetroBlend;
    ps.quantumRiftGlow = riftGlow;
    ps.quantumWaveToRetro = this.quantumWaveToRetro;
    ps.finaleSupernova = fSupernova;
    ps.finaleImplode = fImplode;
    ps.finaleCrtReveal = 0;
    ps.finalePinpoint = fPinpoint;
    ps.viewportTilt = viewportTilt;
    ps.lensFlare = lensFlare;
    ps.lensFlareX = flareNdc.x * 0.5 + 0.5;
    ps.lensFlareY = flareNdc.y * 0.5 + 0.5;
    ps.lensFlareTint = flareTint;
    this.post.render(this.scene, this.camera, ps);
  }

  private renderEpilogue(f: FrameContext, pullback = 1, crtReveal = 0, pinpoint = 0): void {
    const { dt, time, visualEra, spectrum } = f;
    this.phosphor.mesh.visible = false;
    this.hero.hide(time);
    this.twin.hide(time);
    this.ghostMesh.visible = false;
    this.cathedral.update(false, time, 0, 0);
    this.veil.update(dt, time, time, 0, spectrum.bass, 1, 0, false, false);

    this.camRig.epilogue(pullback);

    const motionTime = this.epilogueReducedMotion ? 0 : time;
    const restingY = 2.48;
    const bob = 0.065 * Math.sin(motionTime * 0.9) * pullback;
    this.epiloguePixel.position.set(0, restingY + bob, 0);
    this.epiloguePixel.rotation.set(
      0.16 + 0.09 * Math.sin(motionTime * 0.65) * pullback,
      -0.3 + 0.16 * Math.sin(motionTime * 0.48) * pullback,
      0
    );
    this.epiloguePixel.scale.setScalar(0.34);
    const target = f.epilogueAcknowledged ? 1 : 0;
    this.epilogueOpening = this.epilogueReducedMotion
      ? target
      : THREE.MathUtils.damp(this.epilogueOpening, target, 2.2, dt);

    const camDir = this.camDir;
    this.camera.getWorldDirection(camDir);
    this.skyMesh.position.copy(this.camera.position).addScaledVector(camDir, 90);
    this.skyMesh.quaternion.copy(this.camera.quaternion);
    this.skyMesh.scale.set(Math.max(2.2, this.camera.aspect * 0.48), 2.2, 1);

    this.camera.updateMatrixWorld();
    const focus = this.projTmp.set(0, restingY, 0).project(this.camera);
    const sky = this.skyMat.uniforms;
    sky.uTime.value = motionTime;
    sky.uEpilogue.value = 1;
    sky.uEpilogueOpening.value = this.epilogueOpening;
    (sky.uEpilogueFocus.value as THREE.Vector2).set(focus.x * 0.5 + 0.5, focus.y * 0.5 + 0.5);
    (sky.uEpilogueResolution.value as THREE.Vector2).set(this.canvas.width, this.canvas.height);

    this.env.update(visualEra, this.features, 0, time, spectrum, false, false, true);
    const ps = this.epiloguePostState;
    ps.time = motionTime;
    ps.flash = this.screen.flash;
    ps.finaleCrtReveal = crtReveal;
    ps.finalePinpoint = pinpoint;
    this.post.render(this.scene, this.camera, ps);
    this.screen.flash = Math.max(0, this.screen.flash - dt * 1.5);
  }

  /** Fill this frame's item context, then run the generic item loop (ItemLayer) over the chapter's visuals. */
  private updateItems(f: FrameContext): void {
    const { hero, musicTime, time } = f;
    // Reflections of the hero's world recede while the Echo Twin owns the space under the glass.
    // In Ch VI (quantum + mirror), keep the floor crisp outside the 2024 Echo Twin vignette.
    const reflectK = this.features.quantumPhase
      ? 0.14 * this.camRig.mirrorBlend
      : 1 - 0.85 * this.camRig.mirrorBlend;
    const beats = musicTime / this.secPerBeat;
    this.itemOut.astrolabeOpacity = 1;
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
    this.hasSeenWaveForm ||= hero.waveForm;
    const exitVisual = this.portalFx.visual;
    // Reused every frame: updateItemVisuals already mutates fade/bobDy per item and modules never retain it.
    const frame = this.itemFrame;
    frame.dt = f.dt;
    frame.time = time;
    frame.musicTime = musicTime;
    frame.reducedMotion = this.reducedMotion;
    frame.slitTrailOpacity = this.hasSeenWaveForm ? 0.64 : 0.84;
    frame.hero = hero;
    frame.visualEra = f.visualEra;
    frame.features = this.features;
    frame.bpm = f.chapter.meta.bpm;
    frame.baseSpeed = f.chapter.meta.baseSpeed;
    frame.secPerBeat = this.secPerBeat;
    frame.bass = f.spectrum.bass;
    frame.beatPhase = beats - Math.floor(beats);
    frame.exitVisual = exitVisual;
    frame.exitDoorScale = exitVisual ? this.portalFx.doorScale(time) : 1;
    frame.fade = 1;
    frame.bobDy = 0;
    updateItemVisuals(this.visuals, frame, reflectK);
  }
}
