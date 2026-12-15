import type { CheckpointState, CompiledChapter, EraId, PlayMode, RuntimeSnapshot, SimEvent } from '../core/types';
import { BeatClock, beatAt } from '../core/BeatClock';
import { emptyFrameInput, InputManager, type FrameInput } from '../core/InputManager';
import { PhysicsEngine } from '../core/PhysicsEngine';
import { GhostRecorder } from '../core/GhostRecorder';
import { BUS_B_Z } from '../core/constants';
import { hasMissedNote } from '../core/palimpsest';
import { gravityRoll } from '../core/quantumFlight';
import { getCh6Choreography } from '../core/quantum';
import { getHorizonRollAngle } from '../core/veil';
import { assertNever } from '../core/util';
import { SynthEngine } from '../audio/SynthEngine';
import { CHAPTER_ENDING } from '../audio/chapterEnding';
import { SceneManager } from '../render/SceneManager';
import { HeroRenderInterpolation } from '../render/HeroRenderInterpolation';
import { CHAPTER_CLOSURES, compileChapter } from '../chapters';
import { resetChapterRuntimeState } from '../chapters/ChapterBuilder';
import { HudManager } from '../ui/HudManager';
import type { DebugContext, DebugHooks } from '../debug/types';
import type { RouteStep } from '../../scripts/routes/types';
import { applyAmbienceOnUnlock, applyAudioPlan, audioPlanOnEnter, type AudioPlanCtx } from './audioPlan';
import { chapterAperture, closureTarget, runRecord } from './closure';
import { FINALE_ALIGN_UNTIL, finaleCuePast, finaleCuesPastAt, nextFinaleCue } from './finale';
import { fillHudSnapshot, type HudSnapshotInput } from './hudSnapshot';
import { parsePreviewUrl, seekTargetBeat, type SeekRequest } from './previewUrl';
import {
  AUTO_CHECKPOINT_SEC,
  CLOSURE_MIN_ADVANCE_GAP,
  COLLAPSE_RESPAWN_DELAY,
  FIXED_DT,
  INTERLUDE_GUARD_SEC,
  SEEK_MAX_STEPS,
  SINGULARITY_RESPAWN_DELAY,
  TIMINGS,
  type Timings
} from './timings';
import type { StateOf, UiState } from './uiState';

const ROUTE_LOADERS: Record<EraId, () => Promise<{ route: RouteStep[] }>> = {
  7: () => import('../../scripts/routes/palimpsest.ts'),
  0: () => import('../../scripts/routes/afterimage.ts'),
  1: () => import('../../scripts/routes/pinhole.ts'),
  2: () => import('../../scripts/routes/duality.ts'),
  3: () => import('../../scripts/routes/interface.ts'),
  4: () => import('../../scripts/routes/retina.ts'),
  5: () => import('../../scripts/routes/veil.ts'),
  6: () => import('../../scripts/routes/mind-at-large.ts')
};

/** Feeds a headless reference route (scripts/routes/<slug>.ts) into the live game: URL seek + autoplay. */
interface RouteInput {
  seek(musicTime: number): void;
  apply(stepEnd: number, input: { primaryHeld: boolean; primaryPressed: boolean; secondaryHeld: boolean; secondaryPressed: boolean }): void;
}

interface TransitionCtx {
  /** Drop overlays instantly instead of fading them (skips, title). */
  instant?: boolean;
}

/** Copy every field (a fixed step's input is rebuilt from the frame's input each step: a route may modify it). */
function copyInput(dst: FrameInput, src: Readonly<FrameInput>): FrameInput {
  dst.primaryHeld = src.primaryHeld;
  dst.primaryPressed = src.primaryPressed;
  dst.secondaryHeld = src.secondaryHeld;
  dst.secondaryPressed = src.secondaryPressed;
  dst.dropCheckpointPressed = src.dropCheckpointPressed;
  dst.removeCheckpointPressed = src.removeCheckpointPressed;
  dst.togglePracticePressed = src.togglePracticePressed;
  dst.restartPressed = src.restartPressed;
  dst.menuPressed = src.menuPressed;
  return dst;
}

const EMPTY_INPUT: Readonly<FrameInput> = emptyFrameInput();

/**
 * The app: UiState machine, frame loop, URL preview / seek, autoplay.
 *
 * Chapter vs skin (Reality Override): `currentEra` is the loaded chapter; `effectiveVisualEra()` is the skin. Anything
 * structural (physics, score, outro, step gating, exit SFX, ambience at the closure) follows the chapter; the skin only
 * picks palette, mood and the synth's voices (see SynthEngine.triggerStep / playSfx).
 */
export class LightAtLargeApp {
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
  /** sequenceMusic's Ch VIII choreography (getCh6Choreography writes into it). */
  private readonly ch6Step = getCh6Choreography(0);
  private readonly hudIn: HudSnapshotInput;

  private attempt = 1;
  private totalWalkAttempts = 1;
  private bestProgress: Record<EraId, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };

  private lastFrame = performance.now();
  private accumulator = 0;
  /** Render-only hero smoothing between fixed steps. */
  private readonly heroInterp = new HeroRenderInterpolation();
  // Edge presses not yet delivered to a physics step (a frame can run zero sub-steps).
  private pendingPress = { primary: false, secondary: false };
  /** Reused per frame: the sim events of the frame's fixed steps, and one fixed step's input. */
  private readonly frameEvents: SimEvent[] = [];
  private readonly stepInput: FrameInput = emptyFrameInput();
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
    this.hudIn = {
      era: 1,
      visualOverride: null,
      playMode: 'walk',
      practiceMode: false,
      zenMode: false,
      reducedMotion: this.reducedMotion,
      progress: 0,
      attempt: 1,
      bestProgress: this.bestProgress,
      beat: 0,
      beatPhase: 0,
      veilMembranesLeft: 3,
      checkpointCount: 0,
      live: false
    };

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
    // The AudioContext only exists after a gesture: the state entered before it (title, ?interlude=N, ?epilogue=1, …)
    // gets its ambience now.
    const unlockAudio = () => {
      this.synth.unlock();
      applyAmbienceOnUnlock(this.synth, audioPlanOnEnter(this.ui, this.ui, this.audioPlanCtx()));
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio);
    this.applyUrlPreview();
    requestAnimationFrame(this.loop);
  }

  /** The skin (Reality Override, else the chapter's own): palette, mood and synth voices only. */
  private effectiveVisualEra(): EraId {
    return this.visualOverride ?? this.currentEra;
  }

  private audioPlanCtx(): AudioPlanCtx {
    return { timings: this.timings, chapterEra: this.currentEra };
  }

  // ---- state machine ----------------------------------------------------
  private transition(next: UiState, ctx: TransitionCtx = {}): void {
    const prev = this.ui;
    this.exitState(prev, next, ctx);
    this.ui = next;
    applyAudioPlan(this.synth, audioPlanOnEnter(next, prev, this.audioPlanCtx()));
    this.enterState(next, ctx);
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

  /** Non-audio side of entering a state (the audio is the state's plan, applied by `transition`). */
  private enterState(s: UiState, ctx: TransitionCtx): void {
    // Only the closure and the interlude show the passage; every other state starts with the canvas untouched.
    if (s.name !== 'closure' && s.name !== 'interlude') this.hud.passage.hide();
    switch (s.name) {
      case 'title':
        // Title is the full reset: no other overlay may survive under it.
        this.hud.hideEpilogue();
        this.hud.setTitleVisible(true);
        break;
      case 'seeking':
      case 'complete':
      case 'finale':
        this.hud.setHudVisible(false);
        break;
      case 'interlude':
        this.hud.setHudVisible(false);
        // Straight after a closure the passage morphs in place (the question becomes the epigraph); otherwise it
        // opens fresh from the point.
        this.hud.passage.showInterlude(s.era, { reduced: this.reducedMotion, instant: ctx.instant });
        break;
      case 'playing':
        this.hud.setHudVisible(true);
        break;
      case 'finishing':
        break;
      case 'closure': {
        if (!s.fromPortal) this.scene.triggerFlash(0.35);
        this.hud.setHudVisible(false);
        this.scene.resize();
        // The world collapses into the point where the hero vanished (projected through the live camera).
        s.exitDur =
          this.hud.passage.showClosure(s.era, s.record, {
            reduced: this.reducedMotion,
            focus: this.scene.heroScreenPosition()
          }) + this.timings.closureSettle + CHAPTER_ENDING[s.era].closureSettleExtra;
        break;
      }
      case 'epilogue':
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
    // Chapter reset (not a state's audio plan): master and music bus back to normal, Photon Frame released.
    this.synth.restoreMaster();

    this.physics.reset(this.zenMode);
    this.heroInterp.invalidate();
    this.ghost.startRun();
    this.scene.buildChapter(this.chapter, this.effectiveVisualEra());
    // Frame the start at once: the interlude's aperture shows this world, so no camera glide from the old one.
    const h = this.physics.hero;
    this.scene.snapCameraTo({ heroX: h.x, heroY: h.y, heroZ: h.z, visualEra: this.effectiveVisualEra(), progress: 0 });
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
    // The simulation is frozen under the menu; the frame loop releases a held Photon Frame (syncChronoAudio) so its
    // pad and muffle do not hang over the studio, and re-applies the hero's state on the next played frame.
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
    this.autoplay = null;
    this.transition({ name: 'title' }, { instant: true });
    this.visualOverride = null;
    this.currentEra = 1;
    this.chapter = compileChapter(1);
    // The title backdrop runs a fresh hero: nothing of the last run (dead, wave form, inverted gravity) carries over.
    this.physics.reset(this.zenMode);
    this.heroInterp.invalidate();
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
    const score = this.chapter.score;
    if (score) {
      // Avoid saving an uncorrectable recording or a locked page with no reaction time.
      const beat = beatAt(this.physics.musicTime, this.chapter.meta.bpm);
      const h = this.physics.hero;
      const seal = score.seals[h.releasedPages];
      if (hasMissedNote(score, h.lightTrace, beat) || (seal !== undefined && seal - beat < 0.75)) return;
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
      this.scene.snapCameraTo({
        heroX: h.x, heroY: h.y, heroZ: h.z, visualEra: this.effectiveVisualEra(), progress: h.x / this.chapter.lengthX
      });
    }
    this.clock.reset();
    if (cp) {
      this.clock.update(cp.musicTime); // swallow the steps up to the checkpoint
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
      const bpm = this.chapter.meta.bpm;
      const beat = beatAt(this.physics.musicTime, bpm);
      const previous = beat - FIXED_DT * bpm / 60;
      if (this.chapter.phases.some(p => p.startBeat > 0 && previous < p.startBeat && beat >= p.startBeat)) {
        this.scoreStart = this.physics.captureCheckpoint(this.chapter);
      }
    }
    if (route && h.alive && !h.finished) route.apply(this.physics.musicTime + FIXED_DT, sub);
    this.physics.step(FIXED_DT, this.chapter, sub, events);
  }

  /**
   * The Photon Frame's audio follows the live hero only while the simulation runs (playing, studio closed); every
   * other frame releases it. Edge-triggered in SynthEngine, so calling it every frame costs nothing.
   */
  private syncChronoAudio(): void {
    const h = this.physics.hero;
    const live = this.ui.name === 'playing' && !this.advancedOpen && h.alive && !h.finished;
    this.synth.setChronoState(live && h.chronoActive, live && h.chronoInfinite);
  }

  private stepSimulation(s: StateOf<'playing'>, rawDt: number, inp: FrameInput): void {
    this.accumulator += rawDt;
    // Reused every frame: the debug ring copies the events and the scene only iterates them.
    const events = this.frameEvents;
    events.length = 0;

    // Edge presses are consumed once per frame, but a frame may run zero fixed sub-steps
    // (120/144 Hz displays + jitter). Carry them over so a press is never dropped.
    const pp = this.pendingPress;
    pp.primary ||= inp.primaryPressed;
    pp.secondary ||= inp.secondaryPressed;
    let steps = 0;
    while (this.accumulator >= FIXED_DT) {
      const sub = copyInput(this.stepInput, inp);
      sub.primaryPressed = pp.primary;
      sub.secondaryPressed = pp.secondary;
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

    // The chrono state must reach the synth before this frame's steps (the Veil's Surrender Wall strips the drums).
    this.syncChronoAudio();
    if (h.alive && !h.finished) this.sequenceMusic();

    this.debug?.onSteps(events, steps);

    const chapterEra = this.currentEra;
    const skinEra = this.effectiveVisualEra();
    let completed = false;
    for (const ev of events) {
      this.synth.playSfx(ev, chapterEra, skinEra, h.quantumPhase, this.clock.currentBeat, h.releasedPages);
      if (ev.type === 'chapter_complete') completed = true;
    }
    this.scene.processEvents(events, skinEra, h);
    if (completed) {
      this.completeChapter();
      return;
    }

    const respawnDelay =
      this.physics.lastCollapse?.item?.kind === 'event_horizon' ? SINGULARITY_RESPAWN_DELAY : COLLAPSE_RESPAWN_DELAY;
    if (!h.alive && h.deathTimer >= respawnDelay) {
      this.restartAttempt(true, true);
    }
  }

  /** Advance the beat clock to the music time and play the 16th steps it crossed (chapter score, skin voices). */
  private sequenceMusic(): void {
    const h = this.physics.hero;
    const steps = this.clock.update(this.physics.musicTime);
    if (steps.length === 0) return;
    const symphony = this.currentEra === 6 && getCh6Choreography(beatAt(this.physics.musicTime, this.chapter.meta.bpm), this.ch6Step).isSymphony;
    const chapterEra = this.currentEra;
    const skinEra = this.effectiveVisualEra();
    for (let i = 0; i < steps.length; i++) {
      this.synth.triggerStep(steps[i], chapterEra, skinEra, h.quantumPhase, symphony, h);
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
   * Chapter VIII Grand Finale ("The Observer Wakes Up"): zero-cut live 8.6 s cinematic.
   * Stage 1 (0..2.1s): 42u Nested-Era Cathedral aligns + Prismatic Supernova Shockwave + Sub-Bass Drop.
   * Stage 2 (2.1..4.7s): Reverse Big Bang Implosion into a razor-sharp pinpoint + Dead Silence + lone 1974 Ping.
   * Stage 3 (4.7..8.6s): Pull back from the pinpoint through 1974 CRT glass into the field of light
   *                      + Cathedral D-Major 9th choir resolution, flowing seamlessly into the live Epilogue!
   * Audio cues: FINALE_CUES (app/finale.ts).
   */
  private beginGrandFinale(initialProgress = 0): void {
    const h = this.physics.hero;
    const c = this.scene.beginPortalExit(chapterAperture(this.chapter), h, this.effectiveVisualEra());
    const dur = this.timings.grandFinale;
    const t0 = Math.max(0, Math.min(0.99, initialProgress)) * dur;
    let initialCue = finaleCuesPastAt(initialProgress);
    const fromStart = initialProgress <= 0.001;
    if (fromStart) {
      // The state's audio plan fades only the beat-locked music bus so the cathedral finale plays at 100% power.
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
      fromStart,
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
    const flyU = Math.min(1, u / FINALE_ALIGN_UNTIL);
    const eFly = 1 - Math.pow(1 - flyU, 3);
    h.x = f.x0 + (f.x1 - f.x0) * eFly;
    h.y = f.y0 + (f.y1 - f.y0) * eFly;
    this.scene.setPortalExitProgress(flyU);

    // At most one cue per frame, in order.
    const next = nextFinaleCue(f.cue);
    if (f.cue < 0 && u < FINALE_ALIGN_UNTIL && this.synth.isRunning()) {
      f.cue = 0;
      this.synth.playFinaleStage('align');
    } else if (next && finaleCuePast(u, next)) {
      f.cue = next.cue;
      if (next.stage === 'implode') {
        this.scene.releasePortalExit();
        this.scene.triggerFlash(0.65);
        this.scene.addShake(0.55);
      }
      this.synth.playFinaleStage(next.stage);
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
    const c = this.scene.beginPortalExit(chapterAperture(this.chapter), h, this.effectiveVisualEra());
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
      // The exit SFX (muted by the chapter's ending for the quiet chapters: CHAPTER_ENDING.muteExitSfx).
      this.synth.playSfx(
        { type: 'gate', x: h.x, y: h.y, z: h.z, detail: 'chapter_aperture' },
        this.currentEra,
        this.effectiveVisualEra(),
        h.quantumPhase,
        this.clock.currentBeat,
        h.releasedPages
      );
    }
    if (f.released && f.t >= f.closureAt) this.beginClosure(true);
  }

  /** Keep the beat-locked music sequenced after the run ended (fly-in, closure fade). */
  private stepMusicTail(dt: number): void {
    this.physics.musicTime += dt;
    this.sequenceMusic();
  }

  private beginClosure(fromPortal = false): void {
    const era = this.currentEra;
    this.transition({
      name: 'closure',
      era,
      target: closureTarget(this.playMode, era),
      record: runRecord(this.chapter.totalQualia, this.physics.hero.qualiaCollected, this.playMode, this.attempt),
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
    // Once per frame, whatever happened above: the Photon Frame follows the live hero or is released.
    this.syncChronoAudio();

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
    const src = this.hudIn;
    src.era = this.currentEra;
    src.visualOverride = this.visualOverride;
    src.playMode = this.playMode;
    src.practiceMode = this.practiceMode;
    src.zenMode = this.zenMode;
    src.progress = progress;
    src.attempt = this.attempt;
    src.bestProgress = this.bestProgress;
    src.beat = this.clock.currentBeat;
    src.beatPhase = this.clock.beatPhase;
    src.veilMembranesLeft = this.physics.veilMembranesLeft;
    src.checkpointCount = this.checkpoints.length;
    src.live = playing && !this.advancedOpen;
    this.hud.update(fillHudSnapshot(this.hudSnap, src, h, this.chapter), this.synth.isMuted(), h.shieldCharges);

    this.debug?.endFrame();
    requestAnimationFrame(this.loop);
  };

  // ---- URL preview / seek -----------------------------------------------------
  private applyUrlPreview(): void {
    const { autoplay, target } = parsePreviewUrl(window.location.search);
    this.autoplayMode = autoplay;
    switch (target.kind) {
      case 'title':
        break;
      case 'advanced':
        this.openAdvanced();
        break;
      case 'epilogue':
        this.transition({ name: 'epilogue', attempts: 7 });
        break;
      case 'finale': {
        this.prepareRun('chapter');
        this.loadChapter(6);
        const h = this.physics.hero;
        h.x = this.chapter.lengthX - 0.6;
        h.y = 3.0;
        this.scene.snapCameraTo({ heroX: h.x, heroY: h.y, heroZ: h.z, visualEra: 6, progress: 1, beat: 107 });
        this.beginGrandFinale(target.progress);
        break;
      }
      case 'closure': {
        this.synth.unlock();
        this.playMode = 'walk';
        this.loadChapter(target.era);
        const h = this.physics.hero;
        h.x = this.chapter.lengthX;
        this.scene.snapCameraTo({ heroX: h.x, heroY: h.y, heroZ: h.z, visualEra: this.effectiveVisualEra(), progress: 1 });
        this.beginClosure();
        break;
      }
      case 'interlude':
        this.enterChapterInterlude(target.era);
        break;
      case 'seek':
        void this.seekPreview(target.request);
        break;
      default:
        assertNever(target, 'applyUrlPreview');
    }
  }

  /**
   * `?era=N&beat=B` / `?era=N&p=R` (R = fraction of totalBeats, default 0, max 0.95): load the chapter, then
   * fast-forward the real PhysicsEngine headlessly along the chapter's reference route up to the target music
   * time, so every gate / twin / pickup happens for real. Without a route the chapter starts from its beginning.
   * `?phase=retro` (Ch VIII) and `?autoplay=1` (the same route keeps playing) apply after the seek.
   */
  private async seekPreview(req: SeekRequest): Promise<void> {
    const era = req.era;
    this.prepareRun(req.mode);
    this.loadChapter(era, true, false);
    this.transition({ name: 'seeking' });

    const targetBeat = seekTargetBeat(req, this.chapter.totalBeats);
    if (req.autoplay) this.autoplayMode = true;

    const route = targetBeat > 0 || req.autoplay ? await this.loadRoute(era) : null;
    if (this.ui.name !== 'seeking' || this.currentEra !== era) return; // the player moved on meanwhile

    if (route) {
      if (targetBeat > 0) this.fastForward(route, targetBeat * (60 / this.chapter.meta.bpm));
      else route.seek(0);
    } else if (targetBeat > 0) {
      console.warn(`[seek] no route for chapter ${era}: starting from the chapter start`);
    }

    const h = this.physics.hero;
    if (era === 6 && req.retro) h.quantumPhase = 'retro';
    this.settleAfterSeek();

    if (req.autoplay && route) {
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
      this.fixedStep(copyInput(this.stepInput, EMPTY_INPUT), events, route);
      events.length = 0;
    }
    if (!h.alive) {
      const beat = beatAt(this.physics.musicTime, this.chapter.meta.bpm);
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
    this.scene.resetTrails();
    const progress = Math.max(0, Math.min(1, h.x / Math.max(1, this.chapter.lengthX)));
    const heroBeat = beatAt(this.physics.musicTime, this.chapter.meta.bpm);
    const horizonRoll = this.chapter.features.chrono && !this.reducedMotion
      ? getHorizonRollAngle(h.veilTime, heroBeat, this.chapter.meta.bpm)
      : this.currentEra === 6 && !this.reducedMotion ? gravityRoll(heroBeat) : 0;
    this.scene.snapCameraTo({
      heroX: h.x,
      heroY: h.y,
      heroZ: h.z,
      visualEra: this.effectiveVisualEra(),
      progress,
      inCorridor3D: h.inCorridor3D,
      mirrorActive: h.mirrorActive,
      veilMembranesLeft: this.physics.veilMembranesLeft,
      horizonRoll,
      quantumPhase: h.quantumPhase,
      beat: heroBeat
    });
  }

  private async loadRoute(era: EraId): Promise<RouteInput | null> {
    try {
      const [mod, fm] = await Promise.all([
        ROUTE_LOADERS[era](),
        import('../../scripts/route-feeder.ts')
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
        const autoplay = this.autoplay !== null;
        this.autoplay = null;
        void this.seekPreview({ era: this.currentEra, mode: 'chapter', beat: beat || 0, p: null, retro: false, autoplay });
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
