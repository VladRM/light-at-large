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
import { compileChapter } from './chapters';
import { resetChapterRuntimeState } from './chapters/ChapterBuilder';
import { HudManager } from './ui/HudManager';

const FIXED_DT = 1 / 120;
const COLLAPSE_RESPAWN_DELAY = 0.42;
const INTERLUDE_GUARD_SEC = 0.28;

type UiState = 'title' | 'interlude' | 'playing' | 'epilogue';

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

  private chapter: CompiledChapter;
  private checkpoints: CheckpointState[] = [];
  private autoCpTimer = 0;

  private attempt = 1;
  private totalWalkAttempts = 1;
  private bestProgress: Record<EraId, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

  private lastFrame = performance.now();
  private accumulator = 0;
  private realTime = 0;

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
      onConfirmInterlude: () => this.confirmInterlude()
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

  private confirmInterlude(): void {
    if (this.uiState !== 'interlude') return;
    if (this.interludeElapsed < INTERLUDE_GUARD_SEC) return;
    this.hud.hideInterlude();
    this.uiState = 'playing';
    this.hud.setHudVisible(true);
    this.scene.triggerFlash(0.5);
    this.input.clearQueues();
  }

  private loadChapter(era: EraId): void {
    this.currentEra = era;
    this.chapter = compileChapter(era);
    this.clock.setBpm(this.chapter.meta.bpm);
    this.clock.reset();
    this.autoCpTimer = 0;

    this.physics.reset(this.zenMode);
    this.ghost.startRun();
    this.scene.buildChapter(this.chapter, this.effectiveVisualEra());
    this.scene.triggerFlash(0.8);
    this.input.clearQueues();
  }

  private openAdvanced(): void {
    this.advancedOpen = true;
    this.hud.setAdvancedVisible(true, this.uiState === 'playing' || this.uiState === 'interlude');
  }

  private closeAdvanced(): void {
    this.advancedOpen = false;
    this.hud.setAdvancedVisible(false, false);
    if (this.uiState === 'playing') {
      this.synth.unlock();
      this.input.clearQueues();
    }
  }

  private returnTitle(): void {
    this.advancedOpen = false;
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
    this.scene.resetTrails();
    this.clock.reset();
    if (cp) {
      this.clock.update(cp.musicTime);
      for (const it of this.chapter.items) {
        if (it.x < cp.x - 0.5) {
          if (it.kind === 'gate' || it.kind === 'relay' || it.kind === 'capacitor') it.triggered = true;
          if (it.kind === 'decoherence_wall') it.shattered = true;
        }
      }
    } else {
      this.ghost.startRun();
    }
    this.autoCpTimer = 0;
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

    if (inp.menuPressed) {
      if (this.advancedOpen) this.closeAdvanced();
      else this.openAdvanced();
    }

    if (!this.advancedOpen) {
      if (this.uiState === 'title') {
        this.physics.hero.x = (this.realTime * 4.0) % Math.max(20, this.chapter.lengthX * 0.45);
        this.physics.hero.y = 0;
        if (inp.primaryPressed) this.beginWalk();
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

    let first = true;
    while (this.accumulator >= FIXED_DT) {
      const sub = first
        ? inp
        : {
            ...inp,
            primaryPressed: false,
            secondaryPressed: false,
            laneLeftPressed: false,
            laneRightPressed: false
          };
      first = false;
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
        if (this.playMode === 'walk' && this.currentEra < 6) {
          this.checkpoints = [];
          this.scene.clearCheckpoints();
          this.attempt = 1;
          this.enterChapterInterlude((this.currentEra + 1) as EraId);
        } else if (this.currentEra === 6) {
          this.uiState = 'epilogue';
          this.hud.setHudVisible(false);
          this.hud.showEpilogue(this.totalWalkAttempts);
        } else {
          this.openAdvanced();
        }
      }
    }
    this.scene.processEvents(events, this.effectiveVisualEra());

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
    }
  }
}

new LightAtLargeApp();
