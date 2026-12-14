import { inFreefall } from '../core/quantumFlight';
import { RELEASE_WINDOW, SEALS } from '../core/palimpsest';
import type { EraId, RuntimeSnapshot } from '../core/types';
import { SYNC_BEAT } from '../chapters/ch0_afterimage';
import { CHAPTER_CATALOG, EPILOGUE_LINES } from '../chapters';
import { AdvancedStudio, type StudioCallbacks } from './AdvancedStudio';
import { PassageScreen } from './PassageScreen';

/**
 * The speed-boost gate (item kind 'overclock') gets a per-era name and voice: OVERCLOCK in the hardware chapters
 * (I, II; the default), ACCELERANDO in the Palimpsest (era 7) and UNBOUND in Mind at Large (era 6). Each entry drives the
 * full announcement (a short centred banner, then a beat-lit badge); `title` names the banner and badge. The wording
 * follows each chapter's telemetry voice. The multiplier grows across the walk (×1.25 in I and II, ×1.35 in V, ×1.5 in
 * VIII; each gate's `boost`), and the badge shows the live `clockBoost`.
 */
interface OverclockCopy {
  title?: string;
  source: string;
  line: string;
}
const OVERCLOCK_TITLE = 'OVERCLOCK';
const OVERCLOCK_ANNOUNCE: Partial<Record<EraId, OverclockCopy>> = {
  1: { source: 'CRT_74', line: 'MASTER CLOCK LOCK LOST' },
  2: { source: 'DIE_87', line: 'BUS SATURATED · TEMPO UP' },
  6: { title: 'UNBOUND', source: 'MIND AT LARGE', line: 'NOTHING LEFT TO HOLD THE LIGHT' },
  7: { title: 'ACCELERANDO', source: 'ARCHIVE', line: 'NO PAGES LEFT · NOTHING TO REPLAY' }
};
/** Banner timing in beats (the beat clock freezes with the sim, so a pause also holds the banner). */
const OC_HOLD_BEATS = 3;
const OC_OUT_BEATS = 1;
/** Share of each beat during which the overclock badge is lit (it then decays via a CSS transition). */
const OC_KICK_PHASE = 0.16;

export interface HudCallbacks extends StudioCallbacks {
  onToggleMute: () => void;
  onOpenAdvanced: () => void;
  onRestart: () => void;
  /**
   * A click on the passage screen (chapter closure / interlude). The app treats it as one primary press, handled by the same
   * per-state update as Space / Enter (single path: each physical press confirms exactly once).
   */
  onOverlayPress: () => void;
  onSecondaryTouch: (activeTouches: number, isStart: boolean) => void;
  onSecondaryDown: (pointerId: number) => void;
  onSecondaryUp: (pointerId: number) => void;
  onSecondaryReset: () => void;
}

export class HudManager {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private hudHeader!: HTMLElement;
  private hudCaptions!: HTMLElement;
  private eraLabel!: HTMLElement;
  private attemptLabel!: HTMLElement;
  private phaseLabel!: HTMLElement;
  private progressFill!: HTMLElement;
  private progressPct!: HTMLElement;
  private practiceBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private statusStrip!: HTMLElement;
  private storyBox!: HTMLElement;
  private storySpeaker!: HTMLElement;
  private storyText!: HTMLElement;
  private worldHint!: HTMLElement;
  private mobileShiftBtn!: HTMLButtonElement;
  private mobileShiftKey!: HTMLElement;
  private mobileShiftLabel!: HTMLElement;

  private ocAnnounce!: HTMLElement;
  private ocMult!: HTMLElement;
  private ocName!: HTMLElement;
  private ocSource!: HTMLElement;
  private ocLine!: HTMLElement;

  private titleOverlay!: HTMLElement;
  private titleZenBtn!: HTMLButtonElement;

  private readonly advanced: AdvancedStudio;

  /** The between-chapters screen (closure → interlude → begin). */
  public readonly passage: PassageScreen;

  private epilogueOverlay!: HTMLElement;
  private epilogueStats!: HTMLElement;
  private epilogueReading!: HTMLElement;
  private epilogueClosing!: HTMLElement;

  private lastStoryKey = '';
  private lastBadgeKey = '';
  private echoNotesEl: HTMLElement | null = null;
  private echoNotePool: HTMLElement[] = [];
  private lastEra = '';
  private lastAccent = '';
  private lastProgressWidth = '';
  private readonly textCache = new WeakMap<Node, string>();
  private hudVisible = false;
  private shiftTouchCount = 0;
  private shiftPointerIds = new Set<number>();
  private lastShiftKey = '';
  private lastShiftLabel = '';
  private lastShiftMode = '';
  private lastShiftFill = '';
  /** Overclock banner: 'off' (hidden), 'in' (entering / holding), 'out' (collapsing into the status strip). */
  private ocState: 'off' | 'in' | 'out' = 'off';
  private ocOnsetBeat = 0;
  private ocWasBoosted = false;
  private ocLastAttempt = -1;
  private ocBadgeEl: HTMLElement | null = null;
  private ocKick = false;

  constructor(root: HTMLElement, canvas: HTMLCanvasElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;
    this.buildDom();
    this.advanced = new AdvancedStudio(root, cb);
    this.passage = new PassageScreen(root, canvas, () => this.cb.onOverlayPress());
  }

  private buildDom(): void {
    this.root.dataset.era = '1';
    this.root.innerHTML = `
      <header class="hud-header" id="hud-header" hidden>
        <div class="hud-bar" id="hud-bar">
          <div class="hud-pill hud-chapter">
            <strong id="era-label">1974 // THE PINHOLE</strong>
            <span class="hud-separator" aria-hidden="true">|</span>
            <span id="attempt-label">ATT 001 · ★ 0/3</span>
          </div>

          <div class="hud-pill progress-wrap">
            <div class="progress-meta">
              <span id="phase-label">CHAPTER I · BOOT & CLOCK</span>
              <span id="progress-pct">0%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" id="progress-fill"></div>
            </div>
          </div>

          <div class="hud-pill hud-actions">
            <button class="hud-btn" id="btn-practice" title="Practice Checkpoints (P)">PRAC</button>
            <button class="hud-btn" id="btn-restart" title="Restart Chapter (R)">R</button>
            <button class="hud-btn" id="btn-mute" title="Toggle Audio">SOUND</button>
            <button class="hud-btn" id="btn-menu-hud" title="Advanced Studio & Chapters (ESC)">⚙ MENU</button>
          </div>
        </div>
        <div class="status-strip" id="status-strip"></div>
      </header>

      <button
        type="button"
        class="mobile-shift-btn"
        id="btn-mobile-shift"
        aria-label="Shift secondary action"
        hidden
      >
        <span class="mobile-shift-face">
          <span class="mobile-shift-fill" aria-hidden="true"></span>
          <span class="mobile-shift-key" id="mobile-shift-key">SHIFT</span>
          <span class="mobile-shift-label" id="mobile-shift-label">PHASE</span>
        </span>
      </button>

      <div class="oc-announce" id="oc-announce" role="status" hidden>
        <div class="oc-title"><span class="oc-chev" aria-hidden="true">»</span><span id="oc-name">OVERCLOCK</span> <b id="oc-mult">×1.25</b></div>
        <div class="oc-sub"><span id="oc-source"></span> <span id="oc-line"></span></div>
      </div>

      <footer class="hud-captions" id="hud-captions" hidden>
        <div class="world-hint" id="world-hint"></div>
        <div class="story-box" id="story-box">
          <span class="story-speaker" id="story-speaker"></span>
          <span class="story-text" id="story-text"></span>
        </div>
      </footer>

      <!-- SPOILER-FREE 1974 STORY TITLE SCREEN -->
      <div class="title-overlay" id="title-overlay">
        <div class="title-hero">
          <div class="title-eyebrow">SIGNAL_01 // YEAR 1974</div>
          <div class="logo-title">LIGHT AT LARGE</div>
          <div class="logo-subtitle">FRAME BY FRAME</div>
          <p class="prologue-block">
            A green dot crosses a phosphor screen.<br />
            This time, it leaves the line.
          </p>
          <button class="primary-cta" id="btn-begin-walk">BEGIN THE WALK</button>
          <div class="title-secondary-row">
            <button class="ghost-btn" id="btn-title-zen">ZEN SHIELD: OFF</button>
            <button class="ghost-btn" id="btn-open-advanced">⚙ ADVANCED</button>
          </div>
        </div>
        <div class="title-foot-whisper">SPACE / CLICK TO BEGIN · ESC FOR ADVANCED STUDIO</div>
      </div>

      <section class="epilogue-overlay hidden" id="epilogue-overlay" aria-labelledby="epilogue-label" inert>
        <div class="epilogue-content">
          <div class="epilogue-eyebrow" id="epilogue-label">Epilogue</div>
          <div class="epilogue-panels">
            <div class="epilogue-panel" id="epilogue-reading">
              <h1 class="epilogue-title" tabindex="-1">${EPILOGUE_LINES.title}</h1>
              <p>${EPILOGUE_LINES.origin}</p>
              <p>${EPILOGUE_LINES.reflection}</p>
              <button class="epilogue-link" id="btn-epilogue-continue" type="button">Continue <span aria-hidden="true">→</span></button>
            </div>
            <div class="epilogue-panel" id="epilogue-closing" inert>
              <h1 class="epilogue-coda" tabindex="-1">${EPILOGUE_LINES.closing} <em>${EPILOGUE_LINES.coda}</em></h1>
              <p class="epilogue-record" id="epilogue-stats"></p>
              <div class="epilogue-actions">
                <button class="epilogue-link" id="btn-epilogue-replay" type="button">Walk again <span aria-hidden="true">↗</span></button>
                <button class="epilogue-link secondary" id="btn-epilogue-studio" type="button">Advanced Studio</button>
              </div>
              <button class="epilogue-link secondary epilogue-reread" id="btn-epilogue-reread" type="button"><span aria-hidden="true">←</span> Read again</button>
            </div>
          </div>
        </div>
      </section>
    `;

    this.hudHeader = this.root.querySelector('#hud-header')!;
    this.hudCaptions = this.root.querySelector('#hud-captions')!;
    this.eraLabel = this.root.querySelector('#era-label')!;
    this.attemptLabel = this.root.querySelector('#attempt-label')!;
    this.phaseLabel = this.root.querySelector('#phase-label')!;
    this.progressFill = this.root.querySelector('#progress-fill')!;
    this.progressPct = this.root.querySelector('#progress-pct')!;
    this.practiceBtn = this.root.querySelector('#btn-practice')!;
    this.muteBtn = this.root.querySelector('#btn-mute')!;
    this.statusStrip = this.root.querySelector('#status-strip')!;
    this.storyBox = this.root.querySelector('#story-box')!;
    this.storySpeaker = this.root.querySelector('#story-speaker')!;
    this.storyText = this.root.querySelector('#story-text')!;
    this.worldHint = this.root.querySelector('#world-hint')!;
    this.mobileShiftBtn = this.root.querySelector('#btn-mobile-shift')!;
    this.mobileShiftKey = this.root.querySelector('#mobile-shift-key')!;
    this.mobileShiftLabel = this.root.querySelector('#mobile-shift-label')!;

    this.ocAnnounce = this.root.querySelector('#oc-announce')!;
    this.ocMult = this.root.querySelector('#oc-mult')!;
    this.ocName = this.root.querySelector('#oc-name')!;
    this.ocSource = this.root.querySelector('#oc-source')!;
    this.ocLine = this.root.querySelector('#oc-line')!;

    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.titleZenBtn = this.root.querySelector('#btn-title-zen')!;

    this.epilogueOverlay = this.root.querySelector('#epilogue-overlay')!;
    this.epilogueStats = this.root.querySelector('#epilogue-stats')!;
    this.epilogueReading = this.root.querySelector('#epilogue-reading')!;
    this.epilogueClosing = this.root.querySelector('#epilogue-closing')!;

    this.root.querySelector('#btn-begin-walk')!.addEventListener('click', () => this.cb.onBeginWalk());
    this.titleZenBtn.addEventListener('click', () => this.cb.onToggleZen());
    this.root.querySelector('#btn-open-advanced')!.addEventListener('click', () => this.cb.onOpenAdvanced());

    this.practiceBtn.addEventListener('click', () => this.cb.onTogglePractice());
    this.root.querySelector('#btn-restart')!.addEventListener('click', () => this.cb.onRestart());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.root.querySelector('#btn-menu-hud')!.addEventListener('click', () => this.cb.onOpenAdvanced());

    this.mobileShiftBtn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this.shiftTouchCount = e.targetTouches.length;
        this.syncShiftPressedClass();
        this.cb.onSecondaryTouch(this.shiftTouchCount, true);
      },
      { passive: false }
    );
    const onShiftTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      this.shiftTouchCount = e.targetTouches.length;
      this.syncShiftPressedClass();
      this.cb.onSecondaryTouch(this.shiftTouchCount, false);
    };
    this.mobileShiftBtn.addEventListener('touchend', onShiftTouchEnd, { passive: false });
    this.mobileShiftBtn.addEventListener('touchcancel', onShiftTouchEnd, { passive: false });
    this.mobileShiftBtn.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

    this.mobileShiftBtn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      e.preventDefault();
      this.shiftPointerIds.add(e.pointerId);
      this.syncShiftPressedClass();
      this.cb.onSecondaryDown(e.pointerId);
    });
    const onShiftUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (!this.shiftPointerIds.delete(e.pointerId)) return;
      this.syncShiftPressedClass();
      this.cb.onSecondaryUp(e.pointerId);
    };
    window.addEventListener('pointerup', onShiftUp);
    window.addEventListener('pointercancel', onShiftUp);
    this.mobileShiftBtn.addEventListener('contextmenu', (e) => e.preventDefault());

    // The title and gameplay HUD release focus so Enter / Space can go back to controlling the game.
    this.root.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('button') : null;
      if (btn && !btn.closest('dialog, .epilogue-overlay')) btn.blur();
    });

    this.epilogueOverlay.addEventListener('click', (e) => {
      if (e.target instanceof Element && !e.target.closest('button')) this.cb.onOverlayPress();
    });
    this.root.querySelector('#btn-epilogue-continue')!.addEventListener('click', () => this.cb.onOverlayPress());
    this.root.querySelector('#btn-epilogue-reread')!.addEventListener('click', () => this.setEpiloguePage(false));
    this.root.querySelector('#btn-epilogue-replay')!.addEventListener('click', () => this.cb.onBeginWalk());
    this.root.querySelector('#btn-epilogue-studio')!.addEventListener('click', () => this.cb.onOpenAdvanced());
  }

  public setTitleVisible(visible: boolean): void {
    this.titleOverlay.inert = !visible;
    this.titleOverlay.classList.toggle('hidden', !visible);
    if (visible) this.setHudVisible(false);
  }

  private syncShiftPressedClass(): void {
    this.mobileShiftBtn.classList.toggle('is-pressed', this.shiftTouchCount > 0 || this.shiftPointerIds.size > 0);
  }

  private resetMobileShift(): void {
    if (this.shiftTouchCount > 0 || this.shiftPointerIds.size > 0) {
      this.shiftTouchCount = 0;
      this.shiftPointerIds.clear();
      this.syncShiftPressedClass();
      this.cb.onSecondaryReset();
    }
  }

  public setHudVisible(visible: boolean): void {
    this.hudVisible = visible;
    this.hudHeader.hidden = !visible;
    this.hudCaptions.hidden = !visible;
    if (!visible) {
      this.storyBox.classList.remove('visible');
      this.worldHint.classList.remove('visible');
      this.statusStrip.innerHTML = '';
      this.lastBadgeKey = '';
      this.echoNotesEl = null;
      this.echoNotePool = [];
      this.ocBadgeEl = null;
      this.setOverclockBanner('off');
      this.mobileShiftBtn.hidden = true;
      this.resetMobileShift();
    }
  }

  public setAdvancedVisible(visible: boolean, canResume: boolean, era: EraId = 1): void {
    this.advanced.setVisible(visible, canResume, era);
  }

  public showEpilogue(attempts: number, fullWalk: boolean): void {
    this.epilogueStats.textContent =
      `${fullWalk ? 'Walk' : 'Chapter'} complete · ${attempts} attempt${attempts === 1 ? '' : 's'}`;
    this.epilogueOverlay.classList.remove('hidden');
    this.epilogueOverlay.inert = false;
    this.setEpiloguePage(false);
  }

  public hideEpilogue(): void {
    this.epilogueOverlay.classList.add('hidden');
    this.epilogueOverlay.inert = true;
  }

  public get epilogueAcknowledged(): boolean {
    return this.epilogueReading.inert;
  }

  public acknowledgeEpilogue(): void {
    if (!this.epilogueAcknowledged) this.setEpiloguePage(true);
  }

  private setEpiloguePage(acknowledged: boolean): void {
    this.epilogueReading.inert = acknowledged;
    this.epilogueClosing.inert = !acknowledged;
    this.epilogueOverlay.scrollTop = 0;
    const active = acknowledged ? this.epilogueClosing : this.epilogueReading;
    active.querySelector('h1')!.focus({ preventScroll: true });
  }

  private setText(el: HTMLElement, value: string): void {
    if (this.textCache.get(el) === value) return;
    this.textCache.set(el, value);
    el.textContent = value;
  }

  private setOverclockBanner(state: 'off' | 'in' | 'out'): void {
    if (state === this.ocState) return;
    this.ocState = state;
    const el = this.ocAnnounce;
    el.classList.remove('in', 'out');
    if (state === 'off') {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    if (state === 'in') void el.offsetWidth; // restart the entrance animation on a repeat overclock (practice respawn)
    el.classList.add(state);
  }

  /** Starts the banner when the clock boost engages; runs it on the beat clock; drops it on rewind or clock reset. */
  private updateOverclockBanner(
    snap: RuntimeSnapshot,
    boosted: boolean,
    mult: string,
    copy: OverclockCopy
  ): void {
    const respawned = snap.attempt !== this.ocLastAttempt;
    this.ocLastAttempt = snap.attempt;
    const engaged = boosted && !this.ocWasBoosted && !respawned && this.hudVisible;
    this.ocWasBoosted = boosted;
    if (engaged) {
      this.ocOnsetBeat = snap.beat;
      this.setText(this.ocName, copy.title ?? OVERCLOCK_TITLE);
      this.setText(this.ocMult, mult);
      this.setText(this.ocSource, `[${copy.source}]`);
      this.setText(this.ocLine, copy.line);
      this.setOverclockBanner('off');
      this.setOverclockBanner('in');
      return;
    }
    if (this.ocState === 'off') return;
    const t = snap.beat - this.ocOnsetBeat;
    if (!boosted || !this.hudVisible || t < 0 || t >= OC_HOLD_BEATS + OC_OUT_BEATS) this.setOverclockBanner('off');
    else if (t >= OC_HOLD_BEATS) this.setOverclockBanner('out');
  }

  public update(snap: RuntimeSnapshot, muted: boolean, shieldCharges: number): void {
    const visualEra = snap.visualOverride ?? snap.eraId;
    const m = CHAPTER_CATALOG[snap.eraId];
    const eraStr = String(visualEra);
    if (eraStr !== this.lastEra) {
      this.lastEra = eraStr;
      this.root.dataset.era = eraStr;
    }
    if (m.accentHex !== this.lastAccent) {
      this.lastAccent = m.accentHex;
      document.documentElement.style.setProperty('--accent', m.accentHex);
    }

    const att = String(snap.attempt).padStart(3, '0');
    this.setText(this.eraLabel, `${m.year} // ${m.title}`);
    const qStr = snap.totalQualia > 0 ? `  ·  ★ ${snap.qualiaCollected}/${snap.totalQualia}` : '';
    this.setText(this.attemptLabel, `ATT ${att}${qStr}`);

    this.setText(this.phaseLabel, `${m.chapterNum} · ${snap.activePhaseName}`);
    const pct = Math.min(100, Math.max(0, Math.round(snap.progress * 100)));
    const widthStr = `${pct}%`;
    if (widthStr !== this.lastProgressWidth) {
      this.lastProgressWidth = widthStr;
      this.progressFill.style.width = widthStr;
    }
    this.setText(this.progressPct, widthStr);

    this.practiceBtn.classList.toggle('active', snap.practiceMode);
    this.setText(this.practiceBtn, snap.practiceMode ? `PRAC (${snap.checkpointCount})` : 'PRAC');
    this.setText(this.muteBtn, muted ? 'MUTED' : 'SOUND');
    this.muteBtn.classList.toggle('active', !muted);

    this.titleZenBtn.classList.toggle('active', snap.zenMode);
    this.setText(this.titleZenBtn, `ZEN SHIELD: ${snap.zenMode ? 'ON (3 HITS)' : 'OFF'}`);

    this.advanced.update(snap);

    // Status badges
    const badges: string[] = [];
    let echoLefts: string[] | null = null;
    const releaseSeal = snap.eraId === 7 ? SEALS[snap.releasedPages] : undefined;
    const letGo = releaseSeal !== undefined && snap.beat >= SEALS[0] - RELEASE_WINDOW - 1 && snap.beat <= SEALS[SEALS.length - 1];
    const canRelease = letGo && snap.beat >= releaseSeal - RELEASE_WINDOW && snap.beat <= releaseSeal;
    if (snap.zenMode && shieldCharges > 0) {
      badges.push(`<div class="status-badge" style="border-color:#44ff77">SHIELD ${'◆'.repeat(shieldCharges)}</div>`);
    }
    if (snap.waveForm && snap.eraId !== 6) {
      badges.push(`<div class="status-badge" style="border-color:#5ef2ff;color:#a8f8ff">WAVE FORM · HOLD SPACE / CLICK</div>`);
    }
    if (snap.gravityDir === -1 && !snap.quantumGravity) {
      const gravityLabel = snap.eraId === 3 ? 'Y-AXIS INVERTED' : 'GRAVITY INVERTED';
      badges.push(`<div class="status-badge" style="border-color:#33ddff;color:#78eeff">${gravityLabel}</div>`);
    }
    const ocCopy = OVERCLOCK_ANNOUNCE[snap.eraId];
    const boosted = snap.clockBoost > 1.05;
    const ocMult = `×${snap.clockBoost.toFixed(2)}`;
    if (ocCopy) this.updateOverclockBanner(snap, boosted, ocMult, ocCopy);
    if (boosted && ocCopy) {
      // Held back while the banner is up, so the banner reads as collapsing into this badge.
      if (this.ocState !== 'in') {
        badges.push(`<div class="status-badge oc-badge" data-oc><span class="oc-chev" aria-hidden="true">»</span>${ocCopy.title ?? OVERCLOCK_TITLE} ${ocMult}</div>`);
      }
    } else if (boosted) {
      badges.push(`<div class="status-badge" style="border-color:#ff9933;color:#ffcc88">OVERCLOCK</div>`);
    }
    if (snap.eraId === 2 && snap.busLayer === 'b') {
      badges.push(`<div class="status-badge" style="border-color:#c078ff;color:#e0b8ff">PARALLEL TRACE B</div>`);
    }
    if (snap.inCorridor3D) {
      badges.push(`<div class="status-badge" style="border-color:#00e5ff">3D CORRIDOR · SHIFT / RIGHT-CLICK</div>`);
    }
    if ((snap.eraId === 0 || snap.eraId === 4) && snap.mirrorActive) {
      if (snap.twinDelayBeats > 0) {
        echoLefts = [];
        for (const time of snap.twinPendingJumps) {
          const due = time * m.bpm / 60;
          if (snap.eraId === 0 && due >= SYNC_BEAT) continue;
          const left = (due - snap.beat) / snap.twinDelayBeats * 100;
          echoLefts.push(`${left.toFixed(2)}%`);
        }
        badges.push(`<div class="echo-score">ECHO <span data-echo-notes></span> +${snap.twinDelayBeats} BEAT${snap.twinDelayBeats === 1 ? '' : 'S'}</div>`);
      } else {
        badges.push('<div class="echo-score">IN SYNC</div>');
      }
    } else if (snap.mirrorActive && snap.eraId !== 6) {
      badges.push(`<div class="status-badge" style="border-color:#ffb84d;color:#ffe099">MIRROR RESONANCE</div>`);
    }
    if (snap.eraId === 5) {
      const inf = snap.chronoInfinite;
      const ePct = inf ? 100 : Math.round(snap.chronoEnergy * 100);
      const badgeStyle = inf
        ? 'white-space:nowrap;border-color:#ffe688;color:#fff4c2;box-shadow:0 0 12px rgba(255,230,136,0.45)'
        : snap.chronoActive
          ? 'white-space:nowrap;border-color:#7ef8ff;color:#b8ffff'
          : 'white-space:nowrap';
      const fillStyle = inf
        ? 'width:100%;background:linear-gradient(90deg,#ffd24c,#fff5d6)'
        : `width:${ePct}%`;
      const label = inf ? 'PHOTON · ∞' : snap.chronoActive ? 'PHOTON · STILL' : 'PHOTON FRAME';
      badges.push(`
        <div class="status-badge" style="${badgeStyle}">
          <span>${label}</span>
          <div class="mini-meter"><div class="mini-meter-fill" style="${fillStyle}"></div></div>
        </div>
      `);
      if (snap.progress > 0.04) {
        const rings = '◎'.repeat(Math.max(0, snap.veilMembranesLeft)) || 'OPEN';
        const veilStyle =
          snap.veilMembranesLeft === 0
            ? 'white-space:nowrap;border-color:#44ff77;color:#99ffbb'
            : 'white-space:nowrap;border-color:#ff5ca8;color:#ffb8d8';
        badges.push(`<div class="status-badge" style="${veilStyle}">VEIL · ${rings}</div>`);
      }
    }
    if (snap.eraId === 7) {
      if (snap.scoreMiss) {
        badges.push('<div class="status-badge palimpsest-miss">MISSED A NOTE</div>');
      } else if (letGo) {
        badges.push(`<div class="status-badge palimpsest-pages${canRelease ? ' ready' : ''}">PAGES LEFT · ${SEALS.length - snap.releasedPages}${canRelease ? ' · TAP SHIFT' : ''}</div>`);
      }
    }
    const turn = Math.min(4, Math.max(0, Math.round(snap.cameraRoll * 4 / Math.PI)));
    const green = ['↓', '↙', '←', '↖', '↑'][turn];
    const cyan = ['↑', '↗', '→', '↘', '↓'][turn];
    const falling = snap.eraId === 6 && snap.quantumGravity && inFreefall(snap.beat);
    if (snap.eraId === 6) {
      const mode = falling ? 'FREEFALL' : snap.waveForm ? (snap.mirrorActive ? 'MIRRORED WAVE' : 'WAVE · HOLD TO RISE')
        : snap.mirrorActive ? 'TWIN JUMP' : snap.quantumGravity ? 'GRAVITY' : '';
      const retro = snap.quantumPhase === 'retro';
      badges.push(`
        <div class="phase-switch">
          ${mode ? `<span>${mode}</span>` : ''}
          <b class="retro" aria-current="${retro}">□ 1974${snap.quantumGravity ? ' ' + green : ''}</b>
          <span>${falling ? 'TAP SHIFT' : '⇄ SHIFT'}</span>
          <b class="cosmic" aria-current="${!retro}">○ COSMIC${snap.quantumGravity ? ' ' + cyan : ''}</b>
        </div>
      `);
    }
    const badgeKey = badges.join('');
    if (badgeKey !== this.lastBadgeKey) {
      this.lastBadgeKey = badgeKey;
      this.statusStrip.innerHTML = badgeKey;
      this.echoNotesEl = echoLefts ? this.statusStrip.querySelector<HTMLElement>('[data-echo-notes]') : null;
      this.echoNotePool = [];
      this.ocBadgeEl = this.statusStrip.querySelector<HTMLElement>('[data-oc]');
      if (this.ocBadgeEl && this.ocKick) this.ocBadgeEl.classList.add('kick');
    }
    if (this.ocBadgeEl) {
      // Lit on the downbeat, then decays through a CSS transition: two class writes per beat, no per-frame styles.
      const kick = snap.beatPhase < OC_KICK_PHASE;
      if (kick !== this.ocKick) {
        this.ocKick = kick;
        this.ocBadgeEl.classList.toggle('kick', kick);
      }
    }
    if (echoLefts && this.echoNotesEl) {
      const pool = this.echoNotePool;
      for (let i = 0; i < echoLefts.length; i++) {
        let note = pool[i];
        if (!note) {
          note = document.createElement('i');
          this.echoNotesEl.appendChild(note);
          pool[i] = note;
        } else if (note.hidden) {
          note.hidden = false;
        }
        if (note.style.left !== echoLefts[i]) note.style.left = echoLefts[i];
      }
      for (let i = echoLefts.length; i < pool.length; i++) {
        if (!pool[i].hidden) pool[i].hidden = true;
      }
    }

    if (snap.activeStory) {
      const key = `${snap.activeStory.speaker}:${snap.activeStory.text}`;
      if (key !== this.lastStoryKey) {
        this.lastStoryKey = key;
        this.storySpeaker.textContent = `[${snap.activeStory.speaker}]`;
        this.storyText.textContent = snap.activeStory.text;
      }
      this.storyBox.classList.add('visible');
    } else {
      this.storyBox.classList.remove('visible');
    }

    if (snap.activeHint) {
      this.setText(this.worldHint, snap.activeHint);
      this.worldHint.classList.add('visible');
    } else {
      this.worldHint.classList.remove('visible');
    }

    const hasSecondary = m.controls.some((c) => c.key === 'SHIFT');
    const showShift = this.hudVisible && hasSecondary && (snap.eraId !== 7 || letGo);
    this.mobileShiftBtn.hidden = !showShift;
    if (!showShift) {
      this.resetMobileShift();
    } else {
      let shiftKey = 'SHIFT';
      let shiftLabel = 'PHASE';
      let shiftMode = 'phase-cosmic';
      let shiftFill = '0%';
      let actionLabel = 'Switch phase';

      if (snap.eraId === 3) {
        shiftLabel = 'LANE';
        shiftMode = snap.inCorridor3D ? 'corridor-on' : 'corridor-idle';
        actionLabel = 'Switch lanes';
      } else if (snap.eraId === 5) {
        shiftLabel = snap.chronoInfinite ? 'STILL ∞' : snap.chronoActive ? 'STILL' : 'HOLD';
        shiftMode = snap.chronoInfinite ? 'veil-inf' : snap.chronoActive ? 'veil-on' : 'veil-ready';
        shiftFill = `${snap.chronoInfinite ? 100 : Math.round(snap.chronoEnergy * 100)}%`;
        actionLabel = 'Hold to freeze the Veil';
      } else if (snap.eraId === 6) {
        shiftKey = snap.quantumGravity ? 'SHIFT ' + (snap.quantumPhase === 'retro' ? cyan : green) : 'SHIFT';
        shiftLabel = falling ? 'REVERSE' : 'PHASE';
        shiftMode = snap.quantumPhase === 'retro' ? 'phase-retro' : 'phase-cosmic';
        if (falling) actionLabel = 'Reverse your fall';
      } else if (snap.eraId === 7) {
        shiftLabel = 'RELEASE';
        shiftMode = canRelease ? 'palimpsest-ready' : 'palimpsest-release';
        actionLabel = 'Let go of a memory';
      }

      if (shiftKey !== this.lastShiftKey) {
        this.lastShiftKey = shiftKey;
        this.mobileShiftKey.textContent = shiftKey;
      }
      if (shiftLabel !== this.lastShiftLabel) {
        this.lastShiftLabel = shiftLabel;
        this.mobileShiftLabel.textContent = shiftLabel;
        this.mobileShiftBtn.setAttribute('aria-label', actionLabel);
      }
      if (shiftMode !== this.lastShiftMode) {
        this.lastShiftMode = shiftMode;
        this.mobileShiftBtn.dataset.mode = shiftMode;
      }
      if (shiftFill !== this.lastShiftFill) {
        this.lastShiftFill = shiftFill;
        this.mobileShiftBtn.style.setProperty('--shift-fill', shiftFill);
      }
    }
  }
}
