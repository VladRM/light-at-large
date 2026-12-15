import './ui/fonts';
import './style.css';
import type {
  CheckpointState,
  CompiledChapter,
  EraId,
  PlayMode,
  RuntimeSnapshot,
  SimEvent
} from './core/types';
import { BeatClock } from './core/BeatClock';
import { InputManager, type FrameInput } from './core/InputManager';
import { PhysicsEngine } from './core/PhysicsEngine';
import { GhostRecorder } from './core/GhostRecorder';
import { BUS_B_Z } from './core/constants';
import { hasMissedNote, SEALS } from './core/palimpsest';
import { gravityRoll } from './core/quantumFlight';
import { getCh6Choreography } from './core/quantum';
import { getHorizonRollAngle } from './core/veil';
import { assertNever } from './core/util';
import { SynthEngine } from './audio/SynthEngine';
import { SceneManager } from './render/SceneManager';
import { HeroRenderInterpolation } from './render/HeroRenderInterpolation';
import { CAMPAIGN, CHAPTER_CLOSURES, compileChapter } from './chapters';
import { resetChapterRuntimeState } from './chapters/ChapterBuilder';
import { HudManager } from './ui/HudManager';
import type { RunRecord } from './ui/PassageScreen';
import type { DebugConsoleApi, DebugContext, DebugHooks } from './debug/types';
import type { RouteStep } from '../scripts/routes/types';

const ROUTE_LOADERS: Record<EraId, () => Promise<{ route: RouteStep[] }>> = {
  7: () => import('../scripts/routes/palimpsest.ts'),
  0: () => import('../scripts/routes/afterimage.ts'),
  1: () => import('../scripts/routes/pinhole.ts'),
  2: () => import('../scripts/routes/duality.ts'),
  3: () => import('../scripts/routes/interface.ts'),
  4: () => import('../scripts/routes/retina.ts'),
  5: () => import('../scripts/routes/veil.ts'),
  6: () => import('../scripts/routes/mind-at-large.ts')
};

const FIXED_DT = 1 / 120;
const COLLAPSE_RESPAWN_DELAY = 0.42;
const AUTO_CHECKPOINT_SEC = 6.5;
const INTERLUDE_GUARD_SEC = 0.5;
const CLOSURE_MIN_ADVANCE_GAP = 0.25;
/** Upper bound on fixed steps for a URL fast-forward (a stuck route must not hang the tab). */
const SEEK_MAX_STEPS = 200_000;

/**
 * Timings (seconds) that have a reduced-motion variant. The passage screen's own visual timeline (world collapse,
 * aperture, begin) lives in ui/PassageScreen.ts with its CSS; it reports its durations to the state machine.
 * closure*: chapter-end closure. finish*: fly-in into the final portal, then the delay (after the portal's release)
 * before the world collapses into the passage's point.
 * ambience* / musicFadeIn: interlude ambience (starts under the closure) and the chapter music's return on play.
 */
interface Timings {
  /** Pause after the world has collapsed into the point, before the closure text starts. */
  closureSettle: number;
  /** The beat-locked music keeps playing (muffled, fading) this long into the closure. */
  closureMusicFade: number;
  closureGuard: number;
  /** Hand-off to a target other than the next interlude (epilogue / single chapter): the world reopens. */
  closureHandoff: number;
  /** When, during that hand-off, the target screen is revealed. */
  closureSwap: number;
  ambienceDelay: number;
  ambienceFadeIn: number;
  ambienceFadeOut: number;
  musicFadeIn: number;
  finishFly: number;
  finishClosureDelay: number;
  grandFinale: number;
}
const TIMINGS: Record<'full' | 'reduced', Timings> = {
  full: {
    closureSettle: 0.3,
    closureMusicFade: 2.6,
    closureGuard: 1.2,
    closureHandoff: 1.3,
    closureSwap: 0.5,
    ambienceDelay: 0.8,
    ambienceFadeIn: 3.0,
    ambienceFadeOut: 1.5,
    musicFadeIn: 1.0,
    finishFly: 0.95,
    finishClosureDelay: 0.4,
    grandFinale: 8.6
  },
  reduced: {
    closureSettle: 0.15,
    closureMusicFade: 1.2,
    closureGuard: 0.6,
    closureHandoff: 0.6,
    closureSwap: 0.2,
    ambienceDelay: 0.2,
    ambienceFadeIn: 1.5,
    ambienceFadeOut: 0.8,
    musicFadeIn: 0.5,
    finishFly: 0.5,
    finishClosureDelay: 0.2,
    grandFinale: 3.4
  }
};
/** Short ambience fade when leaving the chapter flow (finale, URL seek). */
const AMBIENCE_QUICK_FADE = 0.6;
const EPILOGUE_AMBIENCE_FADE = 2.4;

/** Feeds a headless reference route (scripts/routes/<slug>.ts) into the live game: URL seek + dev autoplay. */
interface RouteInput {
  seek(musicTime: number): void;
  apply(stepEnd: number, input: { primaryHeld: boolean; primaryPressed: boolean; secondaryHeld: boolean; secondaryPressed: boolean }): void;
}

type ClosurePhase = 'exit' | 'card' | 'handoff';
type ClosureTarget = { kind: 'interlude'; era: EraId } | { kind: 'epilogue' } | { kind: 'advanced' };

// ---- app-level state table ------------------------------------------------
// Each state carries its own timers. `transition()` runs the old state's exit and the new state's enter
// (HUD show/hide, input clearing); `updateState()` dispatches the per-frame update.
type UiState =
  | { name: 'title' }
  /** URL preview: the chapter is loaded and the route module is being fetched for the fast-forward. */
  | { name: 'seeking' }
  | {
      name: 'interlude';
      era: EraId;
      elapsed: number;
      /** Seconds into the begin animation (aperture fills the screen); null while waiting for the press. */
      beginT: number | null;
      beginDur: number;
    }
  | { name: 'playing'; autoCpTimer: number }
  /** Fly-in into the final portal (hero is animated here; physics is already finished). */
  | {
      name: 'finishing';
      t: number;
      dur: number;
      closureAt: number;
      released: boolean;
      x0: number;
      x1: number;
      y0: number;
      y1: number;
      twinY0: number;
      mirror: boolean;
      ease: number;
    }
  /** Chapter VI 8.6 s zero-cut Grand Finale ("The Observer Wakes Up") flowing seamlessly into the Epilogue. */
  | {
      name: 'finale';
      t: number;
      dur: number;
      /** Highest audio cue already triggered (0 = align, 1 = implode, 2 = ping, 3 = awaken). */
      cue: number;
      x0: number;
      y0: number;
      x1: number;
      y1: number;
    }
  | {
      name: 'closure';
      era: EraId;
      target: ClosureTarget;
      record: RunRecord | null;
      fromPortal: boolean;
      phase: ClosurePhase;
      /** Length of the 'exit' phase: the world collapsing into the point (set on enter). */
      exitDur: number;
      /** Time in the current phase. */
      t: number;
      /** Total time in the closure (drives the music tail). */
      age: number;
      sinceAdvance: number;
      /** The target has been revealed (next chapter built / epilogue shown). */
      swapped: boolean;
    }
  /** A single chapter was completed: nothing to resume; the Advanced Studio is shown over the finished scene. */
  | { name: 'complete' }
  | { name: 'epilogue'; attempts: number };

type StateOf<N extends UiState['name']> = Extract<UiState, { name: N }>;

interface TransitionCtx {
  /** Drop overlays instantly instead of fading them (skips, title). */
  instant?: boolean;
}

function emptyInput(): FrameInput {
  return {
    primaryHeld: false,
    primaryPressed: false,
    secondaryHeld: false,
    secondaryPressed: false,
    dropCheckpointPressed: false,
    removeCheckpointPressed: false,
    togglePracticePressed: false,
    restartPressed: false,
    menuPressed: false
  };
}

class LightAtLargeApp {
  private canvas: HTMLCanvasElement;
  private input: InputManager;
  private physics: PhysicsEngine;
  private clock: BeatClock;
  private ghost: GhostRecorder;
  private synth: SynthEngine;
  private scene: SceneManager;
  private hud: HudManager;

  private currentEra: EraId = 1;
  private visualOverride: EraId | null = null;
  private playMode: PlayMode = 'walk';
  private practiceMode = false;
  private zenMode = false;

  private ui: UiState = { name: 'title' };
  private advancedOpen = false;
  private reducedMotion =
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private timings: Timings = this.reducedMotion ? TIMINGS.reduced : TIMINGS.full;

  private chapter: CompiledChapter;
  private checkpoints: CheckpointState[] = [];
  private scoreStart?: CheckpointState;
  private journey: number[] = [];
  private readonly hudSnap = {} as RuntimeSnapshot;

  private attempt = 1;
  private totalWalkAttempts = 1;
  private bestProgress: Record<EraId, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };

  private lastFrame = performance.now();
  private accumulator = 0;
  /** Render-only hero smoothing between fixed steps. */
  private readonly heroInterp = new HeroRenderInterpolation();
  // Edge presses not yet delivered to a physics step (a frame can run zero sub-steps).
  private pendingPress = { primary: false, secondary: false };
  private realTime = 0;
  /** URL-driven autoplay (?autoplay=1): the route keeps driving the live game across chapters. */
  private autoplayMode = false;
  private autoplay: RouteInput | null = null;
  /** DEV-only debug tools (src/debug, attached after load); always null in production. */
  private debug: DebugHooks | null = null;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    const hudRoot = document.getElementById('hud-root') as HTMLElement;

    this.input = new InputManager(this.canvas);
    this.physics = new PhysicsEngine(false);
    this.chapter = compileChapter(1);
    this.clock = new BeatClock(this.chapter.meta.bpm);
    this.ghost = new GhostRecorder();
    this.synth = new SynthEngine();
    this.scene = new SceneManager(this.canvas);
    this.scene.reducedMotion = this.reducedMotion;

    this.hud = new HudManager(hudRoot, this.canvas, {
      onBeginWalk: () => this.beginWalk(),
      onSelectChapter: (era) => this.selectChapter(era, false),
      onToggleZen: () => {
        this.zenMode = !this.zenMode;
        if (this.ui.name === 'playing') this.restartAttempt(false);
      },
      onTogglePractice: () => this.togglePractice(),
      onToggleMute: () => this.synth.setMuted(!this.synth.isMuted()),
      onSetVisualOverride: (era) => {
        this.visualOverride = era;
        this.scene.buildChapter(this.chapter, this.effectiveVisualEra());
        this.scene.triggerFlash(0.45);
      },
      onOpenAdvanced: () => this.openAdvanced(),
      onCloseAdvanced: () => this.closeAdvanced(),
      onReturnTitle: () => this.returnTitle(),
      onRestart: () => {
        this.checkpoints = [];
        this.scene.clearCheckpoints();
        this.restartAttempt(true);
      },
      // A click on the passage screen (closure / interlude) is one primary press: it is handled by the same
      // per-state update as Space / Enter, so each physical press confirms exactly once.
      onOverlayPress: () => this.input.pulsePrimary(),
      onSecondaryTouch: (count, isStart) => this.input.setSecondaryTouchCount(count, isStart),
      onSecondaryDown: (pointerId) => this.input.pressSecondaryButton(pointerId),
      onSecondaryUp: (pointerId) => this.input.releaseSecondaryButton(pointerId),
      onSecondaryReset: () => this.input.releaseAllSecondaryButton()
    });

    this.hud.passage.setHeroLocator(() => this.scene.heroScreenPosition());
    this.scene.buildChapter(this.chapter, 1);
    this.hud.setTitleVisible(true);
    this.hud.setAdvancedVisible(false, false);

    new ResizeObserver(() => this.scene.resize()).observe(this.canvas);
    window.addEventListener('resize', () => this.scene.resize());
    const unlockAudio = () => {
      this.synth.unlock();
      if (this.ui.name === 'title') this.synth.startInterludeMusic(1, 3);
      if (this.ui.name === 'epilogue' && !this.synth.isInterludeMusicPlaying()) {
        this.synth.startInterludeMusic(1, EPILOGUE_AMBIENCE_FADE);
      }
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio);
    this.applyUrlPreview();
    requestAnimationFrame(this.loop);
  }

  private effectiveVisualEra(): EraId {
    return this.visualOverride ?? this.currentEra;
  }

  // ---- state machine ----------------------------------------------------
  private transition(next: UiState, ctx: TransitionCtx = {}): void {
    const prev = this.ui;
    this.exitState(prev, next, ctx);
    this.ui = next;
    this.enterState(next, prev, ctx);
    this.clearInput();
  }

  private exitState(s: UiState, next: UiState, _ctx: TransitionCtx): void {
    switch (s.name) {
      case 'title':
        this.hud.setTitleVisible(false);
        break;
      case 'interlude':
      case 'closure':
        // closure → interlude is one continuous screen (the passage morphs); anything else removes it and gives
        // the canvas back unclipped.
        if (next.name !== 'interlude') this.hud.passage.hide();
        break;
      case 'epilogue':
        this.hud.hideEpilogue();
        break;
      case 'seeking':
      case 'playing':
      case 'finishing': // the HUD stays up under the fly-in and the closure
      case 'finale':
      case 'complete':
        break;
      default:
        assertNever(s, 'exitState');
    }
  }

  private enterState(s: UiState, prev: UiState, ctx: TransitionCtx): void {
    const T = this.timings;
    // Only the closure and the interlude show the passage; every other state starts with the canvas untouched.
    if (s.name !== 'closure' && s.name !== 'interlude') this.hud.passage.hide();
    switch (s.name) {
      case 'title':
        // Title is the full reset: no other overlay may survive under it.
        // Title plays the calm track in Chapter I colour; it carries on into the Chapter I intro.
        this.synth.startInterludeMusic(1, 3);
        this.hud.hideEpilogue();
        this.hud.setTitleVisible(true);
        break;
      case 'seeking':
        this.synth.stopInterludeMusic(AMBIENCE_QUICK_FADE);
        this.hud.setHudVisible(false);
        break;
      case 'complete':
        // The closure's ambience plays on under the Advanced Studio (returnTitle stops it). The Veil's closure (era 5, Ch VI) starts
        // none (the Veil closes on silence), so make sure it is playing here: idempotent when it already is.
        this.synth.startInterludeMusic(this.currentEra, 2);
        this.hud.setHudVisible(false);
        break;
      case 'interlude':
        this.hud.setHudVisible(false);
        // Idempotent: after a closure the ambience is already playing. Straight after a closure the passage morphs
        // in place (the question becomes the epigraph); otherwise it opens fresh from the point.
        this.synth.startInterludeMusic(s.era, 2);
        this.hud.passage.showInterlude(s.era, { reduced: this.reducedMotion, instant: ctx.instant });
        break;
      case 'playing':
        this.hud.setHudVisible(true);
        if (prev.name === 'interlude') {
          this.synth.stopInterludeMusic(T.ambienceFadeOut);
          this.synth.fadeInMusic(T.musicFadeIn);
        } else {
          this.synth.stopInterludeMusic(AMBIENCE_QUICK_FADE);
        }
        break;
      case 'finishing':
        break;
      case 'finale':
        this.synth.stopInterludeMusic(AMBIENCE_QUICK_FADE);
        this.hud.setHudVisible(false);
        break;
      case 'closure': {
        if (!s.fromPortal) this.scene.triggerFlash(0.35);
        // The music recedes (muffled) while SFX such as the portal burst ring out; the next screen's ambience rises.
        this.synth.fadeOutMusic(T.closureMusicFade, true);
        const ambienceEra = s.target.kind === 'interlude' ? s.target.era : s.era;
        if (s.era !== 5) this.synth.startInterludeMusic(ambienceEra, T.ambienceFadeIn, T.ambienceDelay);
        this.hud.setHudVisible(false);
        this.scene.resize();
        // The world collapses into the point where the hero vanished (projected through the live camera).
        s.exitDur =
          this.hud.passage.showClosure(s.era, s.record, {
            reduced: this.reducedMotion,
            focus: this.scene.heroScreenPosition()
          }) + T.closureSettle + (s.era === 5 || s.era === 0 ? 1.2 : 0);
        break;
      }
      case 'epilogue':
        // Bring back the Chapter I version of the interlude as the phosphor pixel returns.
        this.synth.startInterludeMusic(1, EPILOGUE_AMBIENCE_FADE);
        this.hud.setHudVisible(false);
        this.hud.showEpilogue(s.attempts, this.playMode === 'walk');
        break;
      default:
        assertNever(s, 'enterState');
    }
  }

  private updateState(dt: number, inp: FrameInput): void {
    const s = this.ui;
    switch (s.name) {
      case 'title':
        this.physics.hero.x = (this.realTime * 4.0) % Math.max(20, this.chapter.lengthX * 0.45);
        this.physics.hero.y = 0;
        if (inp.primaryPressed) this.beginWalk();
        break;
      case 'seeking':
      case 'complete':
        break;
      case 'epilogue':
        if (inp.primaryPressed) this.hud.acknowledgeEpilogue();
        break;
      case 'interlude':
        // Strictly wait for explicit human input (Space / Enter / Click) — never auto-start!
        // A press while the screen is still revealing only completes the reveal; the next one opens the aperture
        // onto the chapter, which starts once the world fills the screen (input is ignored meanwhile).
        s.elapsed += dt;
        this.hud.passage.tick(dt);
        if (s.beginT !== null) {
          s.beginT += dt;
          if (s.beginT >= s.beginDur) {
            this.transition({ name: 'playing', autoCpTimer: 0 });
            this.scene.triggerFlash(0.25);
          }
        } else if (inp.primaryPressed && s.elapsed >= INTERLUDE_GUARD_SEC) {
          if (!this.hud.passage.interludeRevealDone()) {
            this.hud.passage.completeInterludeReveal();
          } else {
            s.beginT = 0;
            s.beginDur = this.hud.passage.begin();
          }
        }
        break;
      case 'playing':
        this.updatePlaying(s, dt, inp);
        break;
      case 'finishing':
        // Input is ignored while the hero is drawn into the final portal (Esc / menu is handled in the loop).
        this.updateFinishing(s, dt);
        break;
      case 'finale':
        this.updateGrandFinale(s, dt);
        break;
      case 'closure':
        this.updateClosure(s, dt, inp.primaryPressed);
        break;
      default:
        assertNever(s, 'updateState');
    }
  }

  private clearInput(): void {
    this.input.clearQueues();
    this.pendingPress = { primary: false, secondary: false };
  }

  // ---- entry points -------------------------------------------------------
  /** Common reset before a new run (walk or single chapter). */
  private prepareRun(mode: PlayMode): void {
    this.synth.unlock();
    this.journey = [];
    this.playMode = mode;
    this.advancedOpen = false;
    this.attempt = 1;
    this.checkpoints = [];
    this.scene.clearCheckpoints();
    this.hud.setAdvancedVisible(false, false);
  }

  private beginWalk(): void {
    this.prepareRun('walk');
    this.visualOverride = null;
    this.totalWalkAttempts = 1;
    this.enterChapterInterlude(1);
  }

  private selectChapter(era: EraId, skipInterlude: boolean): void {
    this.prepareRun('chapter');
    if (skipInterlude) {
      this.loadChapter(era);
      this.transition({ name: 'playing', autoCpTimer: 0 });
    } else {
      this.enterChapterInterlude(era);
    }
  }

  private enterChapterInterlude(era: EraId): void {
    this.loadChapter(era);
    this.transition({ name: 'interlude', era, elapsed: 0, beginT: null, beginDur: 0 });
  }

  /** `flash` = false when the chapter is built while the world is hidden (inside the closure's collapsed point). */
  private loadChapter(era: EraId, flash = true, attachAutoplay = true): void {
    this.currentEra = era;
    this.scoreStart = undefined;
    this.autoplay = null;
    this.chapter = compileChapter(era);
    this.clock.setBpm(this.chapter.meta.bpm);
    this.clock.reset();
    this.synth.restoreMaster();

    this.physics.reset(this.zenMode);
    this.heroInterp.invalidate();
    this.ghost.startRun();
    this.scene.buildChapter(this.chapter, this.effectiveVisualEra());
    // Frame the start at once: the interlude's aperture shows this world, so no camera glide from the old one.
    const h = this.physics.hero;
    this.scene.snapCamera(h.x, h.y, h.z, this.effectiveVisualEra(), 0);
    if (flash) this.scene.triggerFlash(0.8);
    this.clearInput();
    if (attachAutoplay && this.autoplayMode) {
      void this.attachAutoplayForEra(era);
    }
  }

  private async attachAutoplayForEra(era: EraId): Promise<void> {
    const route = await this.loadRoute(era);
    if (!route || !this.autoplayMode || this.currentEra !== era) return;
    route.seek(this.physics.musicTime);
    this.autoplay = route;
    this.showAutoplayTag();
  }

  private canResume(): boolean {
    return this.ui.name === 'playing' || this.ui.name === 'interlude';
  }

  private openAdvanced(): void {
    // Esc / menu during the chapter ending skips straight to its target screen.
    if (this.ui.name === 'finale') {
      this.enterEpilogue(true);
    }
    if (this.ui.name === 'finishing') this.beginClosure(true);
    if (this.ui.name === 'closure') this.landOnClosureTarget(this.ui, true);
    // The simulation (and its per-frame chrono audio update) is frozen under the menu: release a held Photon Frame
    // so its pad and muffle do not hang over the studio. The next played frame re-applies the hero's state.
    if (this.ui.name === 'playing') this.synth.setChronoState(false, false);
    this.advancedOpen = true;
    this.hud.setAdvancedVisible(true, this.canResume(), this.currentEra);
  }

  private closeAdvanced(): void {
    this.advancedOpen = false;
    this.hud.setAdvancedVisible(false, false);
    if (this.ui.name === 'playing') {
      this.synth.unlock();
      this.clearInput();
    } else if (this.ui.name === 'complete') {
      // The chapter is over and there is nothing to resume: closing the studio goes back to the title.
      this.returnTitle();
    }
  }

  private returnTitle(): void {
    this.advancedOpen = false;
    this.hud.setAdvancedVisible(false, false);
    this.synth.restoreMaster();
    this.autoplay = null;
    this.transition({ name: 'title' }, { instant: true });
    this.visualOverride = null;
    this.currentEra = 1;
    this.chapter = compileChapter(1);
    this.scene.buildChapter(this.chapter, 1);
  }

  // ---- playing --------------------------------------------------------------
  private updatePlaying(s: StateOf<'playing'>, dt: number, inp: FrameInput): void {
    if (inp.togglePracticePressed) this.togglePractice();
    if (inp.restartPressed) {
      this.checkpoints = [];
      this.scene.clearCheckpoints();
      this.restartAttempt(true);
    }
    if (this.practiceMode && inp.dropCheckpointPressed && this.physics.hero.alive) {
      this.dropCheckpoint();
    }
    if (this.practiceMode && inp.removeCheckpointPressed) {
      this.removeCheckpoint();
    }
    this.stepSimulation(s, dt, inp);
  }

  private togglePractice(): void {
    this.practiceMode = !this.practiceMode;
    if (!this.practiceMode) {
      this.checkpoints = [];
      this.scene.clearCheckpoints();
    } else if (this.ui.name === 'playing' && this.physics.hero.alive) {
      this.dropCheckpoint();
    }
  }

  private dropCheckpoint(): void {
    if (this.currentEra === 7) {
      // Avoid saving an uncorrectable recording or a locked page with no reaction time.
      const beat = this.physics.musicTime * this.chapter.meta.bpm / 60;
      const h = this.physics.hero;
      const seal = SEALS[h.releasedPages];
      if (hasMissedNote(h.lightTrace, beat) || (seal !== undefined && seal - beat < 0.75)) return;
    }
    const cp = this.physics.captureCheckpoint(this.chapter);
    this.checkpoints.push(cp);
    this.scene.addCheckpointMarker(cp.x, cp.y, cp.busLayer === 'b' ? BUS_B_Z : 0);
  }

  private removeCheckpoint(): void {
    if (this.checkpoints.length > 0) {
      this.checkpoints.pop();
      this.scene.popCheckpointMarker();
    }
  }

  private restartAttempt(count: boolean, rewind = false): void {
    if (count) {
      this.attempt++;
      this.totalWalkAttempts++;
    }
    this.ghost.commitIfBest(this.currentEra);
    const practice = this.practiceMode ? this.checkpoints.at(-1) : undefined;
    const redo = this.currentEra === 7 && rewind ? this.scoreStart : undefined;
    const cp = redo && (!practice || practice.musicTime < redo.musicTime) ? redo : practice;
    if (!cp || (this.scoreStart && this.scoreStart.musicTime > cp.musicTime)) this.scoreStart = undefined;
    // Single source of truth for per-attempt item flags (one-shot kinds behind a checkpoint stay consumed).
    resetChapterRuntimeState(this.chapter, cp);

    this.physics.reset(this.zenMode, cp);
    this.heroInterp.invalidate();
    this.pendingPress = { primary: false, secondary: false };
    this.scene.resetTrails();
    if (this.currentEra === 7) {
      const h = this.physics.hero;
      this.scene.snapCamera(h.x, h.y, h.z, this.effectiveVisualEra(), h.x / this.chapter.lengthX);
    }
    this.clock.reset();
    if (cp) {
      this.clock.update(cp.musicTime);
    } else {
      this.ghost.startRun();
    }
    if (this.ui.name === 'playing') this.ui.autoCpTimer = 0;
    this.autoplay?.seek(this.physics.musicTime);
  }

  /**
   * One fixed physics step. Shared by the live loop and the URL fast-forward: the route (if any) merges its
   * scripted presses for the step, then the engine advances.
   */
  private fixedStep(sub: FrameInput, events: SimEvent[], route: RouteInput | null): void {
    const h = this.physics.hero;
    if (this.currentEra === 7 && h.alive) {
      const beatsPerSecond = this.chapter.meta.bpm / 60;
      const beat = this.physics.musicTime * beatsPerSecond;
      const previous = beat - FIXED_DT * beatsPerSecond;
      if (this.chapter.phases.some(p => p.startBeat > 0 && previous < p.startBeat && beat >= p.startBeat)) {
        this.scoreStart = this.physics.captureCheckpoint(this.chapter);
      }
    }
    if (route && h.alive && !h.finished) route.apply(this.physics.musicTime + FIXED_DT * h.timeScale, sub);
    this.physics.step(FIXED_DT, this.chapter, sub, events);
  }

  private stepSimulation(s: StateOf<'playing'>, rawDt: number, inp: FrameInput): void {
    this.accumulator += rawDt;
    const events: SimEvent[] = [];

    // Edge presses are consumed once per frame, but a frame may run zero fixed sub-steps
    // (120/144 Hz displays + jitter). Carry them over so a press is never dropped.
    const pp = this.pendingPress;
    pp.primary ||= inp.primaryPressed;
    pp.secondary ||= inp.secondaryPressed;
    let steps = 0;
    while (this.accumulator >= FIXED_DT) {
      const sub: FrameInput = {
        ...inp,
        primaryPressed: pp.primary,
        secondaryPressed: pp.secondary
      };
      pp.primary = pp.secondary = false;
      this.heroInterp.capture(this.physics.hero, this.physics.musicTime);
      this.fixedStep(sub, events, this.autoplay);
      this.accumulator -= FIXED_DT;
      steps++;
    }

    const h = this.physics.hero;
    // A platform held in time can vanish as soon as the player releases
    // Shift. Leave manual saves available but prefer stable auto-checkpoints.
    if (this.practiceMode && h.alive && h.grounded && !h.chronoActive && !h.finished) {
      s.autoCpTimer += rawDt;
      if (s.autoCpTimer >= AUTO_CHECKPOINT_SEC) {
        s.autoCpTimer = 0;
        this.dropCheckpoint();
      }
    }

    if (h.alive && !this.practiceMode) {
      this.ghost.record(h.x, h.y, h.z, h.rotation);
    }

    if (h.alive && !h.finished) {
      this.synth.setTimeScale(h.timeScale);
      this.synth.setChronoState(h.chronoActive, h.chronoInfinite);
      const steps = this.clock.update(this.physics.musicTime);
      const heroBeat = this.physics.musicTime / (60 / this.chapter.meta.bpm);
      const symphony = this.currentEra === 6 && getCh6Choreography(heroBeat).isSymphony;
      for (const st of steps) {
        this.synth.triggerStep(st, this.effectiveVisualEra(), h.quantumPhase, symphony, h);
      }
    } else {
      this.synth.setChronoState(false, false);
    }

    this.debug?.onSteps(events, steps);

    let completed = false;
    for (const ev of events) {
      this.synth.playSfx(ev, this.effectiveVisualEra(), h.quantumPhase, this.clock.currentBeat, h.releasedPages);
      if (ev.type === 'chapter_complete') completed = true;
    }
    this.scene.processEvents(events, this.effectiveVisualEra(), h);
    if (completed) {
      this.completeChapter();
      return;
    }

    const respawnDelay =
      this.physics.lastCollapse?.item?.kind === 'event_horizon' ? 1.25 : COLLAPSE_RESPAWN_DELAY;
    if (!h.alive && h.deathTimer >= respawnDelay) {
      this.restartAttempt(true, true);
    }
  }

  private completeChapter(): void {
    this.bestProgress[this.currentEra] = 1.0;
    this.ghost.commitIfBest(this.currentEra);
    if (this.currentEra === 6) {
      this.beginGrandFinale();
    } else {
      if (this.playMode === 'walk') this.journey.push(...this.physics.hero.flightPath);
      this.beginFinishing();
    }
  }

  /**
   * Chapter VI Grand Finale ("The Observer Wakes Up"): zero-cut live 8.6 s cinematic.
   * Stage 1 (0..2.1s): 42u Nested-Era Cathedral aligns + Prismatic Supernova Shockwave + Sub-Bass Drop.
   * Stage 2 (2.1..4.7s): Reverse Big Bang Implosion into a razor-sharp pinpoint + Dead Silence + lone 1974 Ping.
   * Stage 3 (4.7..8.6s): Pull back from the pinpoint through 1974 CRT glass into the field of light
   *                      + Cathedral D-Major 9th choir resolution, flowing seamlessly into the live Epilogue!
   */
  private beginGrandFinale(initialProgress = 0): void {
    const h = this.physics.hero;
    const aperture = this.chapter.items.find((i) => i.kind === 'gate' && i.gateKind === 'chapter_aperture') ?? null;
    const c = this.scene.beginPortalExit(aperture, h, this.effectiveVisualEra());
    const dur = this.timings.grandFinale;
    const t0 = Math.max(0, Math.min(0.99, initialProgress)) * dur;
    let initialCue = initialProgress > 0.59 ? 3 : initialProgress > 0.53 ? 2 : initialProgress > 0.19 ? 1 : -1;
    if (initialProgress <= 0.001) {
      // Fade only the beat-locked music bus so our 4-stage cathedral finale sound design plays at 100% power!
      this.synth.fadeOutMusic(1.55);
      this.scene.addShake(0.28);
      if (this.synth.isRunning()) {
        this.synth.playFinaleStage('align');
        initialCue = 0;
      }
    }
    this.transition({
      name: 'finale',
      t: t0,
      dur,
      cue: initialCue,
      x0: h.x,
      y0: h.y,
      x1: Math.max(h.x + 0.5, c.x - 0.5 + 0.4),
      y1: c.y - 0.5
    });
  }

  private updateGrandFinale(f: StateOf<'finale'>, dt: number): void {
    const h = this.physics.hero;
    f.t += dt;
    const u = Math.min(1, f.t / f.dur);

    // Hero glides rapidly into the blazing Origin Core during Stage 1, then dissolves at alignment lock!
    const flyU = Math.min(1, u / 0.18);
    const eFly = 1 - Math.pow(1 - flyU, 3);
    h.x = f.x0 + (f.x1 - f.x0) * eFly;
    h.y = f.y0 + (f.y1 - f.y0) * eFly;
    this.scene.setPortalExitProgress(flyU);

    if (f.cue < 0 && u < 0.18 && this.synth.isRunning()) {
      f.cue = 0;
      this.synth.playFinaleStage('align');
    } else if (f.cue < 1 && u >= 0.19) {
      f.cue = 1;
      this.scene.releasePortalExit();
      this.scene.triggerFlash(0.65);
      this.scene.addShake(0.55);
      this.synth.playFinaleStage('implode');
    } else if (f.cue < 2 && u >= 0.53) {
      f.cue = 2;
      this.synth.playFinaleStage('ping');
    } else if (f.cue < 3 && u >= 0.59) {
      f.cue = 3;
      this.synth.playFinaleStage('awaken');
    }

    if (u >= 1) {
      this.enterEpilogue();
    }
  }

  private enterEpilogue(instant = false): void {
    const attempts = this.playMode === 'walk' ? this.totalWalkAttempts : this.attempt;
    this.transition({ name: 'epilogue', attempts }, { instant });
  }

  // ---- chapter ending: fly-in → closure → target ----------------------------
  /**
   * The hero touched the final portal (or ran past the chapter end): instead of stopping dead, it is drawn into
   * the portal (~1 s), the portal releases a big burst, and only then does the closure fade in.
   */
  private beginFinishing(): void {
    const h = this.physics.hero;
    const aperture = this.chapter.items.find((i) => i.kind === 'gate' && i.gateKind === 'chapter_aperture') ?? null;
    const c = this.scene.beginPortalExit(aperture, h, this.effectiveVisualEra());
    const dur = this.timings.finishFly;
    // Rendered body centre = (x + 0.5, y + 0.5): end at the aperture's centre height, just past its plane: the hero
    // keeps moving a little beyond the plane while it shrinks to a point, so it reads as flying INTO the portal.
    const x1 = Math.max(h.x + 0.6, c.x - 0.5 + 0.9);
    // Ease-out exponent so the fly-in starts at the hero's running speed (then glides to a stop inside the ring).
    const speed = this.chapter.meta.baseSpeed * h.speedMultiplier;
    this.transition({
      name: 'finishing',
      t: 0,
      dur,
      closureAt: dur + this.timings.finishClosureDelay,
      released: false,
      x0: h.x,
      x1,
      y0: h.y,
      y1: c.y - 0.5,
      twinY0: h.twinY,
      mirror: h.mirrorActive,
      ease: Math.max(2, Math.min(10, (speed * dur) / Math.max(0.05, x1 - h.x)))
    });
  }

  private updateFinishing(f: StateOf<'finishing'>, dt: number): void {
    const h = this.physics.hero;
    f.t += dt;
    const u = Math.min(1, f.t / f.dur);
    const ex = 1 - Math.pow(1 - u, f.ease);
    const uy = Math.min(1, u / 0.55);
    const ey = uy * uy * (3 - 2 * uy);
    h.x = f.x0 + (f.x1 - f.x0) * ex;
    h.y = f.y0 + (f.y1 - f.y0) * ey;
    h.vy *= Math.exp(-dt * 6);
    if (f.mirror) {
      // The Echo Twin flies into the rose half under the glass: its bottom mirrors the hero's (twinY = y).
      h.twinY = f.twinY0 + (f.y1 - f.twinY0) * ey;
      h.twinVy *= Math.exp(-dt * 6);
      h.mirrorY = -h.twinY - 1.0;
    }

    // The music plays on until the closure fades it out.
    this.stepMusicTail(dt);

    this.scene.setPortalExitProgress(u);
    if (!f.released && u >= 1) {
      f.released = true;
      this.scene.releasePortalExit();
      this.synth.playSfx({ type: 'gate', x: h.x, y: h.y, z: h.z, detail: 'chapter_aperture' }, this.effectiveVisualEra(), h.quantumPhase, this.clock.currentBeat, h.releasedPages);
    }
    if (f.released && f.t >= f.closureAt) this.beginClosure(true);
  }

  /** Keep the beat-locked music sequenced after the run ended (fly-in, closure fade). */
  private stepMusicTail(dt: number): void {
    const h = this.physics.hero;
    this.physics.musicTime += dt;
    const steps = this.clock.update(this.physics.musicTime);
    const beat = this.physics.musicTime / (60 / this.chapter.meta.bpm);
    const sym = this.currentEra === 6 && getCh6Choreography(beat).isSymphony;
    for (const st of steps) this.synth.triggerStep(st, this.effectiveVisualEra(), h.quantumPhase, sym, h);
  }

  private beginClosure(fromPortal = false): void {
    const era = this.currentEra;
    const next = CAMPAIGN[CAMPAIGN.indexOf(era) + 1];
    const target: ClosureTarget = this.playMode === 'walk' && next !== undefined
      ? { kind: 'interlude', era: next }
      : era === 6
        ? { kind: 'epilogue' }
        : { kind: 'advanced' };

    const total = this.chapter.totalQualia;
    const record: RunRecord | null =
      total > 0 || this.playMode === 'walk'
        ? {
            qualia: this.physics.hero.qualiaCollected,
            total,
            attempts: this.playMode === 'walk' ? this.attempt : null
          }
        : null;

    this.transition({
      name: 'closure',
      era,
      target,
      record,
      fromPortal,
      phase: 'exit',
      exitDur: 0,
      t: 0,
      age: 0,
      sinceAdvance: 0,
      swapped: false
    });
  }

  private updateClosure(s: StateOf<'closure'>, dt: number, pressed: boolean): void {
    const T = this.timings;
    // The music tail plays (fading) under the passage; never after the next chapter was built.
    if (!s.swapped && s.age < T.closureMusicFade) this.stepMusicTail(dt);
    s.t += dt;
    s.age += dt;
    s.sinceAdvance += dt;
    this.hud.passage.tick(dt);
    switch (s.phase) {
      case 'exit':
        if (s.t >= s.exitDur) {
          if (CHAPTER_CLOSURES[s.era]) {
            s.phase = 'card';
            s.t = 0;
            this.hud.passage.startClosureText();
          } else {
            this.startHandoff(s);
          }
        }
        break;
      case 'card':
        // No timer: the closure only moves on with a press.
        if (pressed) this.advanceClosure(s);
        break;
      case 'handoff':
        if (!s.swapped && s.t >= T.closureSwap) this.revealClosureTarget(s);
        if (s.t >= T.closureHandoff) {
          const kind = s.target.kind;
          this.landOnClosureTarget(s, false);
          if (kind === 'advanced') this.openAdvanced();
        }
        break;
      default:
        assertNever(s.phase, 'updateClosure');
    }
  }

  /** Space / Enter / click during the closure: first reveals all of its text, then hands off. */
  private advanceClosure(s: StateOf<'closure'>): void {
    if (s.sinceAdvance < CLOSURE_MIN_ADVANCE_GAP) return;
    if (s.t < this.timings.closureGuard) return;
    s.sinceAdvance = 0;
    if (!this.hud.passage.closureAllShown()) this.hud.passage.skipClosureText();
    else this.startHandoff(s);
  }

  /**
   * Leave the closure. The next chapter's interlude is the same screen: the chapter is built at once (the world is
   * collapsed into the point, so nothing is visible) and the passage morphs. Other targets reopen the world first.
   */
  private startHandoff(s: StateOf<'closure'>): void {
    if (s.target.kind === 'interlude') {
      this.landOnClosureTarget(s, false);
      return;
    }
    s.phase = 'handoff';
    s.t = 0;
    this.hud.passage.reopen();
    this.clearInput();
  }

  /** Swap in the target scene while the passage reopens. The state stays 'closure'. */
  private revealClosureTarget(s: StateOf<'closure'>): void {
    s.swapped = true;
    this.checkpoints = [];
    this.scene.clearCheckpoints();
    const target = s.target;
    switch (target.kind) {
      case 'interlude':
        this.attempt = 1;
        this.loadChapter(target.era, false);
        this.hud.setHudVisible(false);
        break;
      case 'epilogue':
      case 'advanced':
        break;
      default:
        assertNever(target, 'revealClosureTarget');
    }
    this.clearInput();
  }

  /** Leave the closure for its target (natural end of the hand-off, or a skip with `instant`). */
  private landOnClosureTarget(s: StateOf<'closure'>, instant: boolean): void {
    if (!s.swapped) this.revealClosureTarget(s);
    const target = s.target;
    switch (target.kind) {
      case 'interlude':
        this.transition({ name: 'interlude', era: target.era, elapsed: 0, beginT: null, beginDur: 0 }, { instant });
        break;
      case 'epilogue':
        this.enterEpilogue(instant);
        break;
      case 'advanced':
        // Single chapter done: the hero is finished, so this is not 'playing' (nothing to resume).
        this.transition({ name: 'complete' }, { instant });
        break;
      default:
        assertNever(target, 'landOnClosureTarget');
    }
  }

  // ---- HUD helpers ------------------------------------------------------------
  private activePhaseName(beat: number): string {
    for (const ph of this.chapter.phases) {
      if (beat >= ph.startBeat && beat <= ph.endBeat) return ph.name;
    }
    return this.chapter.phases[this.chapter.phases.length - 1]?.name ?? this.chapter.meta.title;
  }

  private activeTransmission(beat: number) {
    for (const tr of this.chapter.transmissions) {
      if (beat >= tr.beatStart && beat <= tr.beatEnd) return tr;
    }
    return null;
  }

  private activeHint(heroX: number): string | null {
    // Markers can be authored out of order. A newer instruction takes priority immediately.
    let latest = -Infinity;
    let hint = null;
    for (const h of this.chapter.hints) {
      if (heroX >= h.x - 2 && heroX <= h.x + 24 && h.x > latest) {
        latest = h.x;
        hint = h.text;
      }
    }
    return hint;
  }

  // ---- frame loop -----------------------------------------------------------
  private loop = (now: number): void => {
    this.debug?.beginFrame(now);
    const rawDt = Math.min(0.05, Math.max(0.0001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.realTime += rawDt;

    const inp = this.input.consume();

    if (inp.menuPressed) {
      const ending = this.ui.name === 'closure' || this.ui.name === 'finishing' || this.ui.name === 'finale';
      if (ending || !this.advancedOpen) this.openAdvanced();
      else this.closeAdvanced();
    }

    // The debug tools (DEV) may pause, single-step or slow the simulation; rendering always runs at rawDt.
    const simDt = this.debug ? this.debug.simDt(rawDt) : rawDt;
    if (!this.advancedOpen) this.updateState(simDt, inp);

    const playing = this.ui.name === 'playing';
    const spectrum = this.synth.getSpectrum();
    const progress = Math.max(0, Math.min(1, this.physics.hero.x / Math.max(1, this.chapter.lengthX)));
    if (playing && progress > this.bestProgress[this.currentEra]) {
      this.bestProgress[this.currentEra] = progress;
    }

    this.debug?.onFrame(rawDt);
    // Only the render call sees the smoothed hero pose; the exact physics values are restored right after it, before
    // the HUD reads the hero.
    const visualEra = this.effectiveVisualEra();
    const hero = this.physics.hero;
    const renderMusicTime = this.heroInterp.apply(
      hero,
      this.physics.musicTime,
      this.accumulator / FIXED_DT,
      playing && hero.alive
    );
    try {
      // The ghost is a render-only lookup: sample it at the drawn x so it stays glued to the smoothed timeline.
      const ghost = playing ? this.ghost.sampleBestAtX(this.currentEra, hero.x) : null;
      this.scene.render({
        dt: rawDt,
        time: this.realTime,
        musicTime: renderMusicTime,
        journey: this.journey,
        hero,
        chapter: this.chapter,
        visualEra,
        spectrum,
        progress,
        veilMembranesLeft: this.physics.veilMembranesLeft,
        ghost,
        epilogue: this.ui.name === 'epilogue' ||
          (this.ui.name === 'closure' && this.ui.swapped && this.ui.target.kind === 'epilogue'),
        epilogueAcknowledged: this.ui.name === 'epilogue' && this.hud.epilogueAcknowledged,
        finaleProgress: this.ui.name === 'finale' ? Math.min(1, this.ui.t / this.ui.dur) : undefined
      });
    } finally {
      this.heroInterp.restore(hero);
    }

    const h = this.physics.hero;
    const live = playing && !this.advancedOpen;
    // Reused every frame: HudManager/AdvancedStudio only read the latest snapshot and nothing retains an old one.
    const snap = this.hudSnap;
    snap.eraId = this.currentEra;
    snap.visualOverride = this.visualOverride;
    snap.playMode = this.playMode;
    snap.practiceMode = this.practiceMode;
    snap.zenMode = this.zenMode;
    snap.progress = progress;
    snap.attempt = this.attempt;
    snap.bestProgress = this.bestProgress;
    snap.beat = this.clock.currentBeat;
    snap.releasedPages = h.releasedPages;
    snap.scoreMiss = this.currentEra === 7 && hasMissedNote(h.lightTrace, snap.beat);
    snap.beatPhase = this.clock.beatPhase;
    snap.cameraRoll = this.currentEra === 6 && !this.reducedMotion ? gravityRoll(this.clock.currentBeat) : 0;
    snap.timeScale = h.timeScale;
    snap.chronoEnergy = h.chronoEnergy;
    snap.chronoActive = h.chronoActive;
    snap.chronoInfinite = h.chronoInfinite;
    snap.quantumPhase = h.quantumPhase;
    snap.quantumGravity = h.quantumGravity;
    snap.waveForm = h.waveForm;
    snap.gravityDir = h.gravityDir;
    snap.clockBoost = h.clockBoost;
    snap.busLayer = h.busLayer;
    snap.inCorridor3D = h.inCorridor3D;
    snap.mirrorActive = h.mirrorActive;
    snap.twinDelayBeats = h.twinDelayBeats;
    snap.twinPendingJumps = h.twinPendingJumps;
    snap.qualiaCollected = h.qualiaCollected;
    snap.totalQualia = this.chapter.totalQualia;
    snap.veilMembranesLeft = this.physics.veilMembranesLeft;
    snap.checkpointCount = this.checkpoints.length;
    snap.activePhaseName = this.activePhaseName(this.clock.currentBeat);
    snap.activeStory = live ? this.activeTransmission(this.clock.currentBeat) : null;
    snap.activeHint = live ? this.activeHint(h.x) : null;
    this.hud.update(snap, this.synth.isMuted(), h.shieldCharges);

    this.debug?.endFrame();
    requestAnimationFrame(this.loop);
  };

  // ---- URL preview / seek -----------------------------------------------------
  private applyUrlPreview(): void {
    const p = new URLSearchParams(window.location.search);
    this.autoplayMode = p.get('autoplay') === '1';
    if (p.get('advanced') === '1') {
      this.openAdvanced();
      return;
    }
    if (p.get('epilogue') === '1') {
      this.transition({ name: 'epilogue', attempts: 7 });
      return;
    }
    const finParam = p.get('finale');
    if (finParam !== null) {
      this.prepareRun('chapter');
      this.loadChapter(6);
      const h = this.physics.hero;
      h.x = this.chapter.lengthX - 0.6;
      h.y = 3.0;
      const u = finParam === '1' ? 0 : Math.max(0, Math.min(0.99, Number(finParam) || 0));
      this.scene.snapCamera(h.x, h.y, h.z, 6, 1, false, false, undefined, 0, 'cosmic', 107);
      this.beginGrandFinale(u);
      return;
    }
    // Zero is a playable chapter. An absent (or empty) parameter still means the title screen.
    const previewEra = (key: string): EraId | null => {
      const value = p.get(key);
      if (value === '0') return 0;
      const n = Number(value);
      return Number.isInteger(n) && n >= 1 && n <= 7 ? n as EraId : null;
    };
    const clo = previewEra('closure');
    if (clo !== null) {
      this.synth.unlock();
      this.playMode = 'walk';
      this.loadChapter(clo);
      const h = this.physics.hero;
      h.x = this.chapter.lengthX;
      this.scene.snapCamera(h.x, h.y, h.z, this.effectiveVisualEra(), 1, false, false);
      this.beginClosure();
      return;
    }
    const inter = previewEra('interlude');
    if (inter !== null) {
      this.enterChapterInterlude(inter);
      return;
    }
    const era = previewEra('era');
    if (era !== null) {
      void this.seekPreview(era, p, 'chapter');
    } else if (this.autoplayMode) {
      void this.seekPreview(1, p, 'walk');
    }
  }

  /**
   * `?era=N&beat=B` / `?era=N&p=R` (R = fraction of totalBeats, default 0, max 0.95): load the chapter, then
   * fast-forward the real PhysicsEngine headlessly along the chapter's reference route up to the target music
   * time, so every gate / twin / pickup happens for real. Without a route the chapter starts from its beginning.
   * `?phase=retro` (Ch VI) and `?autoplay=1` (the same route keeps playing) apply after the seek.
   */
  private async seekPreview(era: EraId, p: URLSearchParams, mode: PlayMode = 'chapter'): Promise<void> {
    this.prepareRun(mode);
    this.loadChapter(era, true, false);
    this.transition({ name: 'seeking' });

    const total = this.chapter.totalBeats;
    const beatParam = p.get('beat');
    const pParam = p.get('p');
    const targetBeat =
      beatParam !== null
        ? Math.max(0, Math.min(total, Number(beatParam) || 0))
        : pParam !== null
          ? total * Math.max(0, Math.min(0.95, Number(pParam) || 0))
          : 0;
    const wantAutoplay = p.get('autoplay') === '1';
    if (wantAutoplay) this.autoplayMode = true;

    const route = targetBeat > 0 || wantAutoplay ? await this.loadRoute(era) : null;
    if (this.ui.name !== 'seeking' || this.currentEra !== era) return; // the player moved on meanwhile

    if (route) {
      if (targetBeat > 0) this.fastForward(route, targetBeat * (60 / this.chapter.meta.bpm));
      else route.seek(0);
    } else if (targetBeat > 0) {
      console.warn(`[seek] no route for chapter ${era}: starting from the chapter start`);
    }

    const h = this.physics.hero;
    if (era === 6 && p.get('phase') === 'retro') h.quantumPhase = 'retro';
    this.settleAfterSeek();

    if (wantAutoplay && route) {
      this.autoplay = route;
      this.showAutoplayTag();
    }
    this.transition({ name: 'playing', autoCpTimer: 0 });
    if (h.finished) this.completeChapter();
  }

  /** Step the simulation headlessly to `targetTime` (music seconds); sim events are discarded. */
  private fastForward(route: RouteInput, targetTime: number): void {
    const h = this.physics.hero;
    const events: SimEvent[] = [];
    route.seek(this.physics.musicTime);
    let n = 0;
    while (this.physics.musicTime < targetTime - 1e-9 && h.alive && !h.finished && n++ < SEEK_MAX_STEPS) {
      this.fixedStep(emptyInput(), events, route);
      events.length = 0;
    }
    if (!h.alive) {
      const beat = this.physics.musicTime / (60 / this.chapter.meta.bpm);
      console.warn(`[seek] route collapsed at beat ${beat.toFixed(2)} before reaching the target`);
    }
  }

  /** After a seek: swallow skipped music steps, drop stale FX/trails, and snap the camera onto the hero. */
  private settleAfterSeek(): void {
    const h = this.physics.hero;
    this.lastFrame = performance.now();
    this.accumulator = 0;
    this.heroInterp.invalidate();
    this.clock.reset();
    this.clock.update(this.physics.musicTime);
    this.synth.setTimeScale(h.timeScale);
    this.scene.resetTrails();
    const progress = Math.max(0, Math.min(1, h.x / Math.max(1, this.chapter.lengthX)));
    const heroBeat = this.physics.musicTime / (60 / this.chapter.meta.bpm);
    const horizonRoll = this.chapter.features.chrono && !this.reducedMotion
      ? getHorizonRollAngle(h.veilTime, heroBeat, this.chapter.meta.bpm)
      : this.currentEra === 6 && !this.reducedMotion ? gravityRoll(heroBeat) : 0;
    this.scene.snapCamera(
      h.x,
      h.y,
      h.z,
      this.effectiveVisualEra(),
      progress,
      h.inCorridor3D,
      h.mirrorActive,
      this.physics.veilMembranesLeft,
      horizonRoll,
      h.quantumPhase,
      heroBeat
    );
  }

  private async loadRoute(era: EraId): Promise<RouteInput | null> {
    try {
      const [mod, fm] = await Promise.all([
        ROUTE_LOADERS[era](),
        import('../scripts/route-feeder.ts')
      ]);
      return new fm.RouteFeeder(mod.route, this.chapter.meta.bpm);
    } catch (e) {
      console.warn(`[route] no route for chapter ${era}`, e);
      return null;
    }
  }

  /** DEV: hand the debug tools their view of the app (see src/debug/types.ts). */
  public attachDebug(create: (ctx: DebugContext) => DebugHooks): DebugHooks {
    this.debug = create({
      physics: this.physics,
      scene: this.scene,
      fixedDt: FIXED_DT,
      chapter: () => this.chapter,
      era: () => this.currentEra,
      visualEra: () => this.effectiveVisualEra(),
      uiState: () => this.ui.name,
      seek: (beat) => {
        const p = new URLSearchParams({ beat: String(beat) });
        if (this.autoplay) p.set('autoplay', '1');
        this.autoplay = null;
        void this.seekPreview(this.currentEra, p);
      }
    });
    return this.debug;
  }

  private showAutoplayTag(): void {
    if (document.getElementById('autoplay-tag')) return;
    const tag = document.createElement('div');
    tag.id = 'autoplay-tag';
    tag.textContent = 'AUTOPLAY';
    this.canvas.after(tag);
  }
}

/** DEV-only debug handle (`window.__lal`) for console poking and browser tests; src/debug adds its API on load. */
interface LalDebugHandle extends Partial<DebugConsoleApi> {
  app: LightAtLargeApp;
}
declare global {
  interface Window {
    __lal?: LalDebugHandle;
  }
}

const app = new LightAtLargeApp();
if (import.meta.env.DEV) {
  const handle: LalDebugHandle = { app };
  window.__lal = handle;
  // Dynamic import inside the DEV branch: production builds drop the branch, so src/debug is never bundled.
  void import('./debug/DebugTools').then(({ createDebugTools }) => {
    Object.assign(handle, app.attachDebug(createDebugTools).console);
  });
}
