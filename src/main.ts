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
import { InputManager } from './core/InputManager';
import { PhysicsEngine } from './core/PhysicsEngine';
import { GhostRecorder } from './core/GhostRecorder';
import { SynthEngine } from './audio/SynthEngine';
import { SceneManager } from './render/SceneManager';
import { CHAPTER_CLOSURES, compileChapter } from './chapters';
import { resetChapterRuntimeState } from './chapters/ChapterBuilder';
import { HudManager } from './ui/HudManager';

const FIXED_DT = 1 / 120;

/** Dev-only autoplay: feeds the headless reference route (scripts/routes/ch<N>.ts) into the live game. */
interface AutoplayFeeder {
  seek(musicTime: number): void;
  apply(stepEnd: number, input: { primaryHeld: boolean; primaryPressed: boolean; secondaryHeld: boolean; secondaryPressed: boolean }): void;
}
const COLLAPSE_RESPAWN_DELAY = 0.42;
const INTERLUDE_GUARD_SEC = 0.5;

// Chapter-end closure timings (seconds). Reduced-motion variants are shorter.
const CLOSURE_EXIT_SEC = 1.4;
const CLOSURE_MUSIC_FADE_SEC = 1.5;
const CLOSURE_GUARD_SEC = 1.2;
const CLOSURE_AUTO_SEC = 5;
const CLOSURE_HANDOFF_SEC = 0.7;
const CLOSURE_SWAP_SEC = 0.35; // when the target screen is shown during hand-off
const CLOSURE_MIN_ADVANCE_GAP = 0.25;

// Chapter-end fly-in: the hero is drawn into the final portal, the portal releases, then the closure fades in.
const FINISH_FLY_SEC = 0.95;
const FINISH_CLOSURE_DELAY_SEC = 0.4; // after the release (the overlay's own 1.2 s fade overlaps the burst)
const FINISH_FLY_SEC_REDUCED = 0.5;
const FINISH_CLOSURE_DELAY_SEC_REDUCED = 0.2;

type UiState = 'title' | 'interlude' | 'playing' | 'finishing' | 'epilogue' | 'closure';
type ClosurePhase = 'exit' | 'card' | 'handoff';
type ClosureTarget = { kind: 'interlude'; era: EraId } | { kind: 'epilogue' } | { kind: 'advanced' };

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

  private uiState: UiState = 'title';
  private advancedOpen = false;
  private interludeElapsed = 0;

  private closurePhase: ClosurePhase = 'exit';
  private closureT = 0;
  private closureEra: EraId = 1;
  private closureTarget: ClosureTarget = { kind: 'advanced' };
  private closureSwapped = false;
  private closureSinceAdvance = 0;
  private reducedMotion =
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** 'finishing': fly-in into the final portal (hero state is animated here; physics is already finished). */
  private finish = {
    t: 0,
    dur: FINISH_FLY_SEC,
    closureAt: FINISH_FLY_SEC + FINISH_CLOSURE_DELAY_SEC,
    released: false,
    x0: 0,
    x1: 0,
    y0: 0,
    y1: 0,
    twinY0: 0,
    mirror: false,
    ease: 6
  };

  private chapter: CompiledChapter;
  private checkpoints: CheckpointState[] = [];
  private autoCpTimer = 0;

  private attempt = 1;
  private totalWalkAttempts = 1;
  private bestProgress: Record<EraId, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

  private lastFrame = performance.now();
  private accumulator = 0;
  // Edge presses not yet delivered to a physics step (a frame can run zero sub-steps).
  private pendingPress = { primary: false, secondary: false, left: false, right: false };
  private realTime = 0;
  private autoplay: AutoplayFeeder | null = null;
  private autoplayToken = 0;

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

    this.hud = new HudManager(hudRoot, {
      onBeginWalk: () => this.beginWalk(),
      onSelectChapter: (era) => this.selectChapter(era, false),
      onToggleZen: () => {
        this.zenMode = !this.zenMode;
        if (this.uiState === 'playing') this.restartAttempt(false);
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
      onConfirmInterlude: () => this.confirmInterlude(),
      onAdvanceClosure: () => this.advanceClosure()
    });

    this.scene.buildChapter(this.chapter, 1);
    this.hud.setTitleVisible(true);
    this.hud.setAdvancedVisible(false, false);

    window.addEventListener('resize', () => this.scene.resize());
    this.applyUrlPreview();
    requestAnimationFrame(this.loop);
  }

  private effectiveVisualEra(): EraId {
    return this.visualOverride ?? this.currentEra;
  }

  private beginWalk(): void {
    this.synth.unlock();
    this.playMode = 'walk';
    this.visualOverride = null;
    this.advancedOpen = false;
    this.totalWalkAttempts = 1;
    this.attempt = 1;
    this.checkpoints = [];
    this.scene.clearCheckpoints();

    this.hud.setTitleVisible(false);
    this.hud.setAdvancedVisible(false, false);
    this.hud.hideEpilogue();
    this.enterChapterInterlude(1);
  }

  private selectChapter(era: EraId, skipInterlude: boolean): void {
    this.synth.unlock();
    this.playMode = 'chapter';
    this.advancedOpen = false;
    this.attempt = 1;
    this.checkpoints = [];
    this.scene.clearCheckpoints();

    this.hud.setTitleVisible(false);
    this.hud.setAdvancedVisible(false, false);
    this.hud.hideEpilogue();
    if (skipInterlude) {
      this.loadChapter(era);
      this.uiState = 'playing';
      this.hud.setHudVisible(true);
    } else {
      this.enterChapterInterlude(era);
    }
  }

  private enterChapterInterlude(era: EraId): void {
    this.loadChapter(era);
    this.uiState = 'interlude';
    this.interludeElapsed = 0;
    this.hud.setHudVisible(false);
    this.hud.showInterlude(era);
  }

  private clearInput(): void {
    this.input.clearQueues();
    this.pendingPress = { primary: false, secondary: false, left: false, right: false };
  }

  private confirmInterlude(): void {
    if (this.uiState !== 'interlude') return;
    if (this.interludeElapsed < INTERLUDE_GUARD_SEC) return;
    this.hud.hideInterlude();
    this.uiState = 'playing';
    this.hud.setHudVisible(true);
    this.scene.triggerFlash(0.5);
    this.clearInput();
  }

  // ---- chapter-end closure ------------------------------------------
  private beginClosure(fromPortal = false): void {
    const era = this.currentEra;
    const walkNext = this.playMode === 'walk' && era < 6;
    this.closureEra = era;
    this.closureTarget = walkNext
      ? { kind: 'interlude', era: (era + 1) as EraId }
      : era === 6
        ? { kind: 'epilogue' }
        : { kind: 'advanced' };

    const total = this.chapter.totalQualia;
    let stats: string | null = null;
    if (total > 0 || this.playMode === 'walk') {
      const parts = [`QUALIA ${this.physics.hero.qualiaCollected} / ${total}`];
      if (this.playMode === 'walk') parts.push(`ATTEMPTS ${this.attempt}`);
      stats = parts.join('  ·  ');
    }

    this.uiState = 'closure';
    this.closurePhase = 'exit';
    this.closureT = 0;
    this.closureSwapped = false;
    this.closureSinceAdvance = 0;
    this.clearInput();

    if (!fromPortal) this.scene.triggerFlash(0.35);
    this.synth.fadeOutMaster(this.reducedMotion ? 0.5 : CLOSURE_MUSIC_FADE_SEC);
    this.hud.showClosure(era, stats, this.reducedMotion);
  }

  /**
   * The hero touched the final portal (or ran past the chapter end): instead of stopping dead, it is drawn into
   * the portal (~1 s), the portal releases a big burst, and only then does the closure fade in.
   */
  private beginFinishing(): void {
    const h = this.physics.hero;
    const aperture = this.chapter.items.find((i) => i.kind === 'gate' && i.gateKind === 'chapter_aperture') ?? null;
    const c = this.scene.beginPortalExit(aperture, h, this.effectiveVisualEra());
    const f = this.finish;
    const rm = this.reducedMotion;
    f.t = 0;
    f.dur = rm ? FINISH_FLY_SEC_REDUCED : FINISH_FLY_SEC;
    f.closureAt = f.dur + (rm ? FINISH_CLOSURE_DELAY_SEC_REDUCED : FINISH_CLOSURE_DELAY_SEC);
    f.released = false;
    f.x0 = h.x;
    f.y0 = h.y;
    // Rendered body centre = (x + 0.5, y + 0.5): end at the aperture's centre height, just past its plane: the hero
    // keeps moving a little beyond the plane while it shrinks to a point, so it reads as flying INTO the portal.
    f.x1 = Math.max(h.x + 0.6, c.x - 0.5 + 0.9);
    f.y1 = c.y - 0.5;
    f.mirror = h.mirrorActive;
    f.twinY0 = h.twinY;
    // Ease-out exponent so the fly-in starts at the hero's running speed (then glides to a stop inside the ring).
    const speed = this.chapter.meta.baseSpeed * h.speedMultiplier;
    f.ease = Math.max(2, Math.min(10, (speed * f.dur) / Math.max(0.05, f.x1 - f.x0)));
    this.uiState = 'finishing';
    this.clearInput();
  }

  private updateFinishing(dt: number): void {
    const f = this.finish;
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
    this.physics.musicTime += dt;
    const steps = this.clock.update(this.physics.musicTime);
    for (const s of steps) this.synth.triggerStep(s, this.effectiveVisualEra(), h.quantumPhase);

    this.scene.setPortalExitProgress(u);
    if (!f.released && u >= 1) {
      f.released = true;
      this.scene.releasePortalExit();
      this.synth.playSfx({ type: 'gate', x: h.x, y: h.y, z: h.z, detail: 'chapter_aperture' }, this.effectiveVisualEra(), h.quantumPhase);
    }
    if (f.released && f.t >= f.closureAt) this.beginClosure(true);
  }

  private updateClosure(dt: number, pressed: boolean): void {
    this.closureT += dt;
    this.closureSinceAdvance += dt;
    const exitSec = this.reducedMotion ? 0.5 : CLOSURE_EXIT_SEC;
    const handoffSec = this.reducedMotion ? 0.3 : CLOSURE_HANDOFF_SEC;

    if (this.closurePhase === 'exit') {
      if (this.closureT >= exitSec) {
        if (CHAPTER_CLOSURES[this.closureEra]) {
          this.closurePhase = 'card';
          this.closureT = 0;
          this.hud.startClosureText();
        } else {
          this.startHandoff();
        }
      }
    } else if (this.closurePhase === 'card') {
      this.hud.tickClosure(dt);
      const guard = this.reducedMotion ? CLOSURE_GUARD_SEC * 0.5 : CLOSURE_GUARD_SEC;
      if (pressed) this.advanceClosure();
      if (this.closurePhase === 'card' && this.hud.closureQuestionAge() >= CLOSURE_AUTO_SEC && this.closureT >= guard) {
        this.startHandoff();
      }
    } else {
      const swapAt = handoffSec * (CLOSURE_SWAP_SEC / CLOSURE_HANDOFF_SEC);
      if (!this.closureSwapped && this.closureT >= swapAt) this.swapClosureTarget();
      if (this.closureT >= handoffSec) {
        if (!this.closureSwapped) this.swapClosureTarget();
        this.hud.hideClosure();
        if (this.closureTarget.kind === 'advanced') this.openAdvanced();
        else this.uiState = this.closureTarget.kind === 'epilogue' ? 'epilogue' : 'interlude';
        this.clearInput();
      }
    }
  }

  /** Space / Enter / click during the closure card. */
  private advanceClosure(): void {
    if (this.uiState !== 'closure' || this.closurePhase !== 'card') return;
    if (this.closureSinceAdvance < CLOSURE_MIN_ADVANCE_GAP) return;
    const guard = this.reducedMotion ? CLOSURE_GUARD_SEC * 0.5 : CLOSURE_GUARD_SEC;
    if (this.closureT < guard) return;
    this.closureSinceAdvance = 0;
    if (!this.hud.closureAllShown()) this.hud.skipClosureText();
    else this.startHandoff();
  }

  private startHandoff(): void {
    this.closurePhase = 'handoff';
    this.closureT = 0;
    this.hud.leaveClosure();
    this.clearInput();
  }

  /** Show the screen the closure hands off to (it is revealed as the closure overlay fades out). */
  private swapClosureTarget(): void {
    this.closureSwapped = true;
    const target = this.closureTarget;
    this.checkpoints = [];
    this.scene.clearCheckpoints();
    if (target.kind === 'interlude') {
      this.attempt = 1;
      this.enterChapterInterlude(target.era);
      this.uiState = 'closure'; // keep the hand-off running; it switches to 'interlude' when the overlay has faded out
    } else if (target.kind === 'epilogue') {
      this.hud.setHudVisible(false);
      this.hud.showEpilogue(this.totalWalkAttempts);
    }
    this.clearInput();
  }

  /** Skip the rest of the closure and land on the target screen right away. */
  private finishClosureNow(): void {
    if (this.uiState !== 'closure') return;
    if (!this.closureSwapped) this.swapClosureTarget();
    this.hud.hideClosure(true);
    const k = this.closureTarget.kind;
    this.uiState = k === 'epilogue' ? 'epilogue' : k === 'interlude' ? 'interlude' : 'playing';
    if (k === 'advanced') this.hud.setHudVisible(true);
    this.clearInput();
  }

  private loadChapter(era: EraId): void {
    this.currentEra = era;
    this.chapter = compileChapter(era);
    this.clock.setBpm(this.chapter.meta.bpm);
    this.clock.reset();
    this.synth.restoreMaster();
    this.autoCpTimer = 0;

    this.physics.reset(this.zenMode);
    this.ghost.startRun();
    this.scene.buildChapter(this.chapter, this.effectiveVisualEra());
    this.scene.triggerFlash(0.8);
    this.clearInput();
  }

  private openAdvanced(): void {
    if (this.uiState === 'finishing') this.beginClosure(true);
    if (this.uiState === 'closure') this.finishClosureNow();
    this.advancedOpen = true;
    this.hud.setAdvancedVisible(true, this.uiState === 'playing' || this.uiState === 'interlude');
  }

  private closeAdvanced(): void {
    this.advancedOpen = false;
    this.hud.setAdvancedVisible(false, false);
    if (this.uiState === 'playing') {
      this.synth.unlock();
      this.clearInput();
    }
  }

  private returnTitle(): void {
    this.advancedOpen = false;
    this.hud.hideClosure(true);
    this.synth.restoreMaster();
    this.uiState = 'title';
    this.hud.hideInterlude();
    this.hud.hideEpilogue();
    this.hud.setAdvancedVisible(false, false);
    this.hud.setTitleVisible(true);
    this.visualOverride = null;
    this.currentEra = 1;
    this.chapter = compileChapter(1);
    this.scene.buildChapter(this.chapter, 1);
  }

  private togglePractice(): void {
    this.practiceMode = !this.practiceMode;
    if (!this.practiceMode) {
      this.checkpoints = [];
      this.scene.clearCheckpoints();
    } else if (this.uiState === 'playing' && this.physics.hero.alive) {
      this.dropCheckpoint();
    }
  }

  private dropCheckpoint(): void {
    const cp = this.physics.captureCheckpoint();
    this.checkpoints.push(cp);
    this.scene.addCheckpointMarker(cp.x, cp.y, cp.busLayer === 'b' ? -4.4 : 0);
  }

  private removeCheckpoint(): void {
    if (this.checkpoints.length > 0) {
      this.checkpoints.pop();
      this.scene.popCheckpointMarker();
    }
  }

  private restartAttempt(count: boolean): void {
    if (count) {
      this.attempt++;
      this.totalWalkAttempts++;
    }
    this.ghost.commitIfBest(this.currentEra);
    resetChapterRuntimeState(this.chapter);

    const cp =
      this.practiceMode && this.checkpoints.length > 0
        ? this.checkpoints[this.checkpoints.length - 1]
        : undefined;

    this.physics.reset(this.zenMode, cp);
    this.pendingPress = { primary: false, secondary: false, left: false, right: false };
    this.scene.resetTrails();
    this.clock.reset();
    if (cp) {
      this.clock.update(cp.musicTime);
      for (const it of this.chapter.items) {
        if (it.x < cp.x - 0.5) {
          if (
            it.kind === 'gate' ||
            it.kind === 'relay' ||
            it.kind === 'capacitor' ||
            it.kind === 'twin_cue'
          ) {
            it.triggered = true;
          }
        }
      }
    } else {
      this.ghost.startRun();
    }
    this.autoCpTimer = 0;
    this.autoplay?.seek(this.physics.musicTime);
  }

  private async startAutoplay(era: EraId): Promise<void> {
    if (!import.meta.env.DEV) return;
    const token = ++this.autoplayToken;
    try {
      const [mod, fm] = await Promise.all([
        import(/* @vite-ignore */ `../scripts/routes/ch${era}.ts`),
        import('../scripts/route-feeder.ts')
      ]);
      if (token !== this.autoplayToken) return;
      const feeder = new fm.RouteFeeder(mod.route, this.chapter.meta.bpm);
      feeder.seek(this.physics.musicTime);
      this.autoplay = feeder;
      let tag = document.getElementById('autoplay-tag');
      if (!tag) {
        tag = document.createElement('div');
        tag.id = 'autoplay-tag';
        tag.textContent = 'AUTOPLAY';
        tag.style.cssText =
          'position:fixed;top:8px;right:8px;z-index:9999;padding:3px 8px;font:700 12px monospace;letter-spacing:2px;color:#000;background:#ffd24a;border-radius:3px;pointer-events:none';
        document.body.appendChild(tag);
      }
    } catch (e) {
      console.warn(`[autoplay] no route for chapter ${era}`, e);
    }
  }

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
    for (const h of this.chapter.hints) {
      if (heroX >= h.x - 2 && heroX <= h.x + 24) return h.text;
    }
    return null;
  }

  private loop = (now: number): void => {
    const rawDt = Math.min(0.05, Math.max(0.0001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.realTime += rawDt;

    const inp = this.input.consume();

    if (inp.menuPressed && (this.uiState === 'closure' || this.uiState === 'finishing')) {
      this.openAdvanced();
    } else if (inp.menuPressed) {
      if (this.advancedOpen) this.closeAdvanced();
      else this.openAdvanced();
    }

    if (!this.advancedOpen) {
      if (this.uiState === 'title') {
        this.physics.hero.x = (this.realTime * 4.0) % Math.max(20, this.chapter.lengthX * 0.45);
        this.physics.hero.y = 0;
        if (inp.primaryPressed) this.beginWalk();
      } else if (this.uiState === 'finishing') {
        // Input is ignored while the hero is drawn into the final portal (Esc / menu is handled above).
        this.updateFinishing(rawDt);
      } else if (this.uiState === 'closure') {
        this.updateClosure(rawDt, inp.primaryPressed);
      } else if (this.uiState === 'interlude') {
        // Strictly wait for explicit human input (Space / Enter / Click) — never auto-start!
        this.interludeElapsed += rawDt;
        if (inp.primaryPressed && this.interludeElapsed >= INTERLUDE_GUARD_SEC) {
          this.confirmInterlude();
        }
      } else if (this.uiState === 'playing') {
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
        this.stepSimulation(rawDt, inp);
      }
    }

    const spectrum = this.synth.getSpectrum();
    const progress = Math.max(0, Math.min(1, this.physics.hero.x / Math.max(1, this.chapter.lengthX)));
    if (this.uiState === 'playing' && progress > this.bestProgress[this.currentEra]) {
      this.bestProgress[this.currentEra] = progress;
    }

    const ghost =
      this.uiState !== 'playing'
        ? null
        : this.ghost.sampleBestAtX(this.currentEra, this.physics.hero.x);

    this.scene.render(
      rawDt,
      this.realTime,
      this.physics.musicTime,
      this.physics.hero,
      this.chapter,
      this.effectiveVisualEra(),
      spectrum,
      progress,
      this.physics.veilMembranesLeft,
      ghost,
      this.uiState === 'epilogue'
    );

    const h = this.physics.hero;
    const snap: RuntimeSnapshot = {
      eraId: this.currentEra,
      visualOverride: this.visualOverride,
      playMode: this.playMode,
      practiceMode: this.practiceMode,
      zenMode: this.zenMode,
      progress,
      attempt: this.attempt,
      bestProgress: this.bestProgress,
      beat: this.clock.currentBeat,
      beatPhase: this.clock.beatPhase,
      timeScale: h.timeScale,
      chronoEnergy: h.chronoEnergy,
      chronoActive: h.chronoActive,
      quantumPhase: h.quantumPhase,
      waveForm: h.waveForm,
      gravityDir: h.gravityDir,
      clockBoost: h.clockBoost,
      busLayer: h.busLayer,
      inCorridor3D: h.inCorridor3D,
      mirrorActive: h.mirrorActive,
      qualiaCollected: h.qualiaCollected,
      totalQualia: this.chapter.totalQualia,
      veilMembranesLeft: this.physics.veilMembranesLeft,
      checkpointCount: this.checkpoints.length,
      activePhaseName: this.activePhaseName(this.clock.currentBeat),
      activeStory: this.uiState === 'playing' && !this.advancedOpen ? this.activeTransmission(this.clock.currentBeat) : null,
      activeHint: this.uiState === 'playing' && !this.advancedOpen ? this.activeHint(h.x) : null
    };
    this.hud.update(snap, this.synth.isMuted(), h.shieldCharges);

    requestAnimationFrame(this.loop);
  };

  private stepSimulation(rawDt: number, inp: ReturnType<InputManager['consume']>): void {
    this.accumulator += rawDt;
    const events: SimEvent[] = [];

    // Edge presses are consumed once per frame, but a frame may run zero fixed sub-steps
    // (120/144 Hz displays + jitter). Carry them over so a press is never dropped.
    const pp = this.pendingPress;
    pp.primary ||= inp.primaryPressed;
    pp.secondary ||= inp.secondaryPressed;
    pp.left ||= inp.laneLeftPressed;
    pp.right ||= inp.laneRightPressed;
    while (this.accumulator >= FIXED_DT) {
      const sub = {
        ...inp,
        primaryPressed: pp.primary,
        secondaryPressed: pp.secondary,
        laneLeftPressed: pp.left,
        laneRightPressed: pp.right
      };
      pp.primary = pp.secondary = pp.left = pp.right = false;
      if (this.autoplay) {
        const h0 = this.physics.hero;
        if (h0.alive && !h0.finished) {
          this.autoplay.apply(this.physics.musicTime + FIXED_DT * h0.timeScale, sub);
        }
      }
      this.physics.step(FIXED_DT, this.chapter, sub, events);
      this.accumulator -= FIXED_DT;
    }

    const h = this.physics.hero;
    if (this.practiceMode && h.alive && h.grounded && !h.finished) {
      this.autoCpTimer += rawDt;
      if (this.autoCpTimer >= 6.5) {
        this.autoCpTimer = 0;
        this.dropCheckpoint();
      }
    }

    if (h.alive && !this.practiceMode) {
      this.ghost.record(h.x, h.y, h.z, h.rotation);
    }

    if (h.alive && !h.finished) {
      this.synth.setTimeScale(h.timeScale);
      const steps = this.clock.update(this.physics.musicTime);
      for (const s of steps) {
        this.synth.triggerStep(s, this.effectiveVisualEra(), h.quantumPhase);
      }
    }

    for (const ev of events) {
      this.synth.playSfx(ev, this.effectiveVisualEra(), h.quantumPhase);
      if (ev.type === 'chapter_complete') {
        this.bestProgress[this.currentEra] = 1.0;
        this.ghost.commitIfBest(this.currentEra);
        this.beginFinishing();
      }
    }
    this.scene.processEvents(events, this.effectiveVisualEra(), h);

    if (!h.alive && h.deathTimer >= COLLAPSE_RESPAWN_DELAY) {
      this.restartAttempt(true);
    }
  }

  private applyUrlPreview(): void {
    const p = new URLSearchParams(window.location.search);
    if (p.get('advanced') === '1') {
      this.openAdvanced();
      return;
    }
    if (p.get('epilogue') === '1') {
      this.hud.setTitleVisible(false);
      this.uiState = 'epilogue';
      this.hud.showEpilogue(7);
      return;
    }
    const clo = Number(p.get('closure'));
    if (clo >= 1 && clo <= 6) {
      this.synth.unlock();
      this.hud.setTitleVisible(false);
      this.playMode = 'walk';
      this.loadChapter(clo as EraId);
      this.physics.hero.x = this.chapter.lengthX;
      this.scene.snapCamera(
        this.physics.hero.x,
        this.physics.hero.y,
        this.physics.hero.z,
        this.effectiveVisualEra(),
        1,
        false,
        false
      );
      this.beginClosure();
      return;
    }
    const inter = Number(p.get('interlude'));
    if (inter >= 1 && inter <= 6) {
      this.hud.setTitleVisible(false);
      this.enterChapterInterlude(inter as EraId);
      return;
    }
    const era = Number(p.get('era'));
    if (era >= 1 && era <= 6) {
      const ratio = Math.max(0, Math.min(0.95, Number(p.get('p') ?? '0.1')));
      this.selectChapter(era as EraId, true);
      this.physics.hero.x = this.chapter.lengthX * ratio;
      const beat = this.chapter.totalBeats * ratio;
      this.physics.musicTime = beat * (60 / this.chapter.meta.bpm);
      this.clock.update(this.physics.musicTime);
      for (const it of this.chapter.items) {
        if (it.x <= this.physics.hero.x) {
          if (it.kind === 'twin_cue') it.triggered = true;
        }
        if (it.kind === 'gate' && it.x <= this.physics.hero.x) {
          it.triggered = true;
          if (it.gateKind === 'double_slit') {
            this.physics.hero.waveForm = true;
            this.physics.hero.y = 3.4;
          } else if (it.gateKind === 'observer_gate') {
            this.physics.hero.waveForm = false;
          } else if (it.gateKind === 'invert_y') {
            this.physics.hero.gravityDir = -1;
            this.physics.hero.y = 7.6;
          } else if (it.gateKind === 'restore_y') {
            this.physics.hero.gravityDir = 1;
            this.physics.hero.y = 0;
          } else if (it.gateKind === 'trace_b') {
            this.physics.hero.busLayer = 'b';
            this.physics.hero.z = -4.4;
            this.physics.hero.targetZ = -4.4;
          } else if (it.gateKind === 'trace_a') {
            this.physics.hero.busLayer = 'a';
            this.physics.hero.z = 0;
            this.physics.hero.targetZ = 0;
          } else if (it.gateKind === 'z_fold') {
            this.physics.hero.inCorridor3D = true;
          } else if (it.gateKind === 'z_unfold') {
            this.physics.hero.inCorridor3D = false;
          } else if (it.gateKind === 'mirror_sync') {
            this.physics.hero.mirrorActive = true;
            this.physics.hero.twinDelayBeats = it.twinDelay ?? 1;
          } else if (it.gateKind === 'twin_shift') {
            this.physics.hero.twinDelayBeats = it.twinDelay ?? this.physics.hero.twinDelayBeats;
          } else if (it.gateKind === 'mirror_end') {
            this.physics.hero.mirrorActive = false;
          }
        }
      }
      if (era === 5 && ratio >= 0.35) this.physics.hero.chronoActive = true;
      if (era === 6 && p.get('phase') === 'retro') this.physics.hero.quantumPhase = 'retro';
      this.scene.snapCamera(
        this.physics.hero.x,
        this.physics.hero.y,
        this.physics.hero.z,
        this.effectiveVisualEra(),
        ratio,
        this.physics.hero.inCorridor3D,
        this.physics.hero.mirrorActive
      );
      if (import.meta.env.DEV && p.get('autoplay') === '1') void this.startAutoplay(era as EraId);
    }
  }
}

new LightAtLargeApp();
