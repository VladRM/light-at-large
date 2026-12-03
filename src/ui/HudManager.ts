import type { EraId, RuntimeSnapshot } from '../core/types';
import { CHAPTER_CATALOG, CHAPTER_CLOSURES, EPILOGUE_LINES } from '../chapters';

export interface HudCallbacks {
  onBeginWalk: () => void;
  onSelectChapter: (era: EraId) => void;
  onToggleZen: () => void;
  onTogglePractice: () => void;
  onToggleMute: () => void;
  onSetVisualOverride: (era: EraId | null) => void;
  onOpenAdvanced: () => void;
  onCloseAdvanced: () => void;
  onReturnTitle: () => void;
  onRestart: () => void;
  /**
   * A click on the interlude or closure overlay. The app treats it as one primary press, handled by the same
   * per-state update as Space / Enter (single path: each physical press confirms exactly once).
   */
  onOverlayPress: () => void;
}

export class HudManager {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private hudBar!: HTMLElement;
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

  private titleOverlay!: HTMLElement;
  private titleZenBtn!: HTMLButtonElement;

  private advancedOverlay!: HTMLElement;
  private advZenChip!: HTMLButtonElement;
  private advPracticeChip!: HTMLButtonElement;
  private advResumeBtn!: HTMLButtonElement;

  private interludeOverlay!: HTMLElement;
  private interludeChapter!: HTMLElement;
  private interludeTitle!: HTMLElement;
  private interludeYear!: HTMLElement;
  private interludeProse!: HTMLElement;
  private interludeControls!: HTMLElement;
  private interludeContinue!: HTMLElement;
  private interludeEra: EraId | null = null;
  private interludeTimers: number[] = [];

  private closureOverlay!: HTMLElement;
  private closureEls!: Record<'eyebrow' | 'title' | 'telemetry' | 'thesis' | 'question' | 'stats' | 'continue', HTMLElement>;
  private closureText: { telemetry: string; thesis: string; question: string } | null = null;
  private closureT = 0;
  private closureRunning = false;
  private closureReduced = false;
  private closureLeaveTimer = 0;

  private epilogueOverlay!: HTMLElement;
  private epilogueStats!: HTMLElement;

  private eraBestEls = new Map<EraId, HTMLElement>();
  private overrideBtns = new Map<string, HTMLButtonElement>();
  private lastStoryKey = '';

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;
    this.buildDom();
  }

  private buildDom(): void {
    this.root.dataset.era = '1';
    this.root.innerHTML = `
      <div class="hud-bar hidden" id="hud-bar">
        <div class="hud-pill">
          <strong id="era-label">1974 // THE PINHOLE</strong>
          <span style="opacity:0.45">|</span>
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

        <div class="hud-pill">
          <button class="hud-btn" id="btn-practice" title="Practice Checkpoints (P)">PRAC</button>
          <button class="hud-btn" id="btn-restart" title="Restart Chapter (R)">R</button>
          <button class="hud-btn" id="btn-mute" title="Toggle Audio">SFX</button>
          <button class="hud-btn" id="btn-menu-hud" title="Advanced Studio & Chapters (ESC)">⚙ MENU</button>
        </div>
      </div>

      <div class="status-strip" id="status-strip"></div>

      <div class="story-box" id="story-box">
        <span class="story-speaker" id="story-speaker"></span>
        <span class="story-text" id="story-text"></span>
      </div>

      <div class="world-hint" id="world-hint"></div>

      <!-- WAIT-FOR-INPUT CHAPTER INTERLUDE WITH EXPLICIT CONTROLS -->
      <div class="interlude-overlay hidden" id="interlude-overlay">
        <div class="interlude-chapter" id="interlude-chapter">CHAPTER I</div>
        <div class="interlude-title" id="interlude-title">THE PINHOLE</div>
        <div class="interlude-year" id="interlude-year">1974 // PHOSPHOR CRT</div>
        <p class="interlude-prose" id="interlude-prose"></p>
        <div class="interlude-controls" id="interlude-controls"></div>
        <div class="interlude-continue" id="interlude-continue">[ CLICK OR PRESS SPACE TO BEGIN CHAPTER ]</div>
      </div>

      <!-- CHAPTER-END CLOSURE CARD -->
      <div class="closure-overlay hidden" id="closure-overlay">
        <div class="closure-card" id="closure-card">
          <div class="closure-eyebrow" id="closure-eyebrow"></div>
          <div class="closure-title"><span id="closure-title"></span><span class="closure-mark">— CLOSED</span></div>
          <p class="closure-line closure-telemetry" id="closure-telemetry"></p>
          <p class="closure-line closure-thesis" id="closure-thesis"></p>
          <p class="closure-line closure-question" id="closure-question"></p>
          <div class="closure-line closure-stats" id="closure-stats"></div>
          <div class="closure-line closure-continue" id="closure-continue">[ CLICK OR PRESS SPACE TO CONTINUE ]</div>
        </div>
      </div>

      <!-- SPOILER-FREE 1974 STORY TITLE SCREEN -->
      <div class="title-overlay" id="title-overlay">
        <div class="title-hero">
          <div class="title-eyebrow">GATE_01 // YEAR 1974</div>
          <div class="logo-title">LIGHT AT LARGE</div>
          <div class="logo-subtitle">From Pinhole to Mind at Large</div>
          <p class="prologue-block">
            A quantized speck of green light wakes on a 1974 oscilloscope tube.<br />
            Follow its journey through silicon, rendered worlds, the human retina, and beyond the veil.
          </p>
          <button class="primary-cta" id="btn-begin-walk">BEGIN THE WALK</button>
          <div class="title-secondary-row">
            <button class="ghost-btn" id="btn-title-zen">ZEN SHIELD: OFF</button>
            <button class="ghost-btn" id="btn-open-advanced">⚙ ADVANCED</button>
          </div>
        </div>
        <div class="title-foot-whisper">SPACE / CLICK TO BEGIN · ESC FOR ADVANCED STUDIO</div>
      </div>

      <!-- HIDDEN-BY-DEFAULT ADVANCED STUDIO & CHAPTER SELECT -->
      <div class="advanced-overlay hidden" id="advanced-overlay">
        <div class="advanced-card">
          <div class="adv-header">
            <div>
              <div class="adv-title">ADVANCED STUDIO & SETTINGS</div>
              <div class="adv-sub">Jump directly to any chapter, remix rendering eras, or toggle assist modes</div>
            </div>
            <div class="adv-actions-row">
              <button class="toggle-chip active" id="btn-adv-resume" style="display:none">RESUME</button>
              <button class="toggle-chip" id="btn-adv-walk">RESTART WALK (CH. I)</button>
              <button class="toggle-chip" id="btn-adv-title">TITLE</button>
              <button class="toggle-chip" id="btn-adv-close">✕ CLOSE</button>
            </div>
          </div>

          <div class="adv-actions-row">
            <button class="toggle-chip" id="chip-zen">ZEN SHIELD (3 HITS): OFF</button>
            <button class="toggle-chip" id="chip-practice">PRACTICE CHECKPOINTS: OFF</button>
          </div>

          <div>
            <div class="section-label">CHAPTER SELECT — JUMP DIRECTLY INTO ANY AGE</div>
            <div class="era-grid" id="era-grid"></div>
          </div>

          <div>
            <div class="section-label">REALITY OVERRIDE — RENDER ANY CHAPTER THROUGH ANY ERA'S GRAPHICS & SYNTH ENGINE</div>
            <div class="override-row" id="override-row"></div>
          </div>

          <div class="controls-footer">
            <span><kbd>SPACE</kbd> / <kbd>CLICK</kbd> Jump, Relays & Wave Crest</span>
            <span><kbd>A</kbd><kbd>D</kbd> / <kbd>←</kbd><kbd>→</kbd> 3D Z-Corridor Lanes</span>
            <span><kbd>SHIFT</kbd> / <kbd>R-CLICK</kbd> Chrono-Dilate · Quantum Phase</span>
            <span><kbd>P</kbd> Practice · <kbd>C</kbd>/<kbd>X</kbd> Checkpoint · <kbd>ESC</kbd> Menu</span>
          </div>
        </div>
      </div>

      <!-- FULL-CIRCLE EPILOGUE OVERLAY (OVER LIVE 1974 PIXEL IN INFINITE COSMOS) -->
      <div class="epilogue-overlay hidden" id="epilogue-overlay">
        <div class="epilogue-card">
          <div class="interlude-chapter" style="margin-bottom:0">${EPILOGUE_LINES.eyebrow}</div>
          <div class="epilogue-title">${EPILOGUE_LINES.title}</div>
          <p id="epilogue-stats" style="color:rgba(232,244,255,0.9);line-height:1.65;font-size:14.5px;"></p>
          <div class="title-secondary-row" style="margin-top:4px;">
            <button class="primary-cta" id="btn-epilogue-replay" style="margin-top:0;padding:12px 26px;font-size:14px;">WALK AGAIN</button>
            <button class="ghost-btn" id="btn-epilogue-studio">⚙ OPEN ADVANCED STUDIO</button>
          </div>
        </div>
      </div>
    `;

    this.hudBar = this.root.querySelector('#hud-bar')!;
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

    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.titleZenBtn = this.root.querySelector('#btn-title-zen')!;

    this.advancedOverlay = this.root.querySelector('#advanced-overlay')!;
    this.advZenChip = this.root.querySelector('#chip-zen')!;
    this.advPracticeChip = this.root.querySelector('#chip-practice')!;
    this.advResumeBtn = this.root.querySelector('#btn-adv-resume')!;

    this.interludeOverlay = this.root.querySelector('#interlude-overlay')!;
    this.interludeChapter = this.root.querySelector('#interlude-chapter')!;
    this.interludeTitle = this.root.querySelector('#interlude-title')!;
    this.interludeYear = this.root.querySelector('#interlude-year')!;
    this.interludeProse = this.root.querySelector('#interlude-prose')!;
    this.interludeControls = this.root.querySelector('#interlude-controls')!;
    this.interludeContinue = this.root.querySelector('#interlude-continue')!;

    this.closureOverlay = this.root.querySelector('#closure-overlay')!;
    const cq = (id: string) => this.root.querySelector(`#closure-${id}`) as HTMLElement;
    this.closureEls = {
      eyebrow: cq('eyebrow'),
      title: cq('title'),
      telemetry: cq('telemetry'),
      thesis: cq('thesis'),
      question: cq('question'),
      stats: cq('stats'),
      continue: cq('continue')
    };

    this.epilogueOverlay = this.root.querySelector('#epilogue-overlay')!;
    this.epilogueStats = this.root.querySelector('#epilogue-stats')!;

    const eraGrid = this.root.querySelector('#era-grid')!;
    ([1, 2, 3, 4, 5, 6] as EraId[]).forEach((id) => {
      const m = CHAPTER_CATALOG[id];
      const btn = document.createElement('button');
      btn.className = 'era-card';
      btn.style.setProperty('--card-accent', m.accentHex);
      btn.innerHTML = `
        <div class="era-card-top">
          <span>${m.chapterNum} · ${m.year}</span>
          <span class="era-best">0%</span>
        </div>
        <div class="era-card-name">${m.title}</div>
        <div class="era-card-desc">${m.subtitle} — ${m.tagline}</div>
      `;
      btn.addEventListener('click', () => this.cb.onSelectChapter(id));
      eraGrid.appendChild(btn);
      this.eraBestEls.set(id, btn.querySelector('.era-best')!);
    });

    const overrideRow = this.root.querySelector('#override-row')!;
    const overrides: { key: string; label: string; era: EraId | null }[] = [
      { key: 'auto', label: 'AUTO (NATIVE)', era: null },
      { key: '1', label: '1974 CRT', era: 1 },
      { key: '2', label: '1987 PCB DIE', era: 2 },
      { key: '3', label: '1998 3D VOID', era: 3 },
      { key: '4', label: '2024 RETINA', era: 4 },
      { key: '5', label: '2038 COSMOS', era: 5 },
      { key: '6', label: '∞ QUANTUM RIFT', era: 6 }
    ];
    for (const o of overrides) {
      const b = document.createElement('button');
      b.className = 'override-btn' + (o.key === 'auto' ? ' active' : '');
      b.textContent = o.label;
      b.addEventListener('click', () => this.cb.onSetVisualOverride(o.era));
      overrideRow.appendChild(b);
      this.overrideBtns.set(o.key, b);
    }

    this.root.querySelector('#btn-begin-walk')!.addEventListener('click', () => this.cb.onBeginWalk());
    this.titleZenBtn.addEventListener('click', () => this.cb.onToggleZen());
    this.root.querySelector('#btn-open-advanced')!.addEventListener('click', () => this.cb.onOpenAdvanced());

    this.advZenChip.addEventListener('click', () => this.cb.onToggleZen());
    this.advPracticeChip.addEventListener('click', () => this.cb.onTogglePractice());
    this.advResumeBtn.addEventListener('click', () => this.cb.onCloseAdvanced());
    this.root.querySelector('#btn-adv-close')!.addEventListener('click', () => this.cb.onCloseAdvanced());
    this.root.querySelector('#btn-adv-walk')!.addEventListener('click', () => this.cb.onBeginWalk());
    this.root.querySelector('#btn-adv-title')!.addEventListener('click', () => this.cb.onReturnTitle());

    this.practiceBtn.addEventListener('click', () => this.cb.onTogglePractice());
    this.root.querySelector('#btn-restart')!.addEventListener('click', () => this.cb.onRestart());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.root.querySelector('#btn-menu-hud')!.addEventListener('click', () => this.cb.onOpenAdvanced());

    this.interludeOverlay.addEventListener('click', () => this.cb.onOverlayPress());
    this.closureOverlay.addEventListener('click', () => this.cb.onOverlayPress());

    // Overlays hide by opacity, so a clicked button would keep focus while invisible and a later Enter / Space
    // would re-activate it. Drop focus once a button has done its job (bubbles after the button's own handler).
    this.root.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('button') : null;
      if (btn) btn.blur();
    });

    this.root.querySelector('#btn-epilogue-replay')!.addEventListener('click', () => {
      this.hideEpilogue();
      this.cb.onBeginWalk();
    });
    this.root.querySelector('#btn-epilogue-studio')!.addEventListener('click', () => {
      this.hideEpilogue();
      this.cb.onOpenAdvanced();
    });
  }

  public setTitleVisible(visible: boolean): void {
    this.titleOverlay.classList.toggle('hidden', !visible);
    if (visible) this.setHudVisible(false);
  }

  public setHudVisible(visible: boolean): void {
    this.hudBar.classList.toggle('hidden', !visible);
    this.statusStrip.style.display = visible ? '' : 'none';
    if (!visible) {
      this.storyBox.classList.remove('visible');
      this.worldHint.classList.remove('visible');
      this.statusStrip.innerHTML = '';
    }
  }

  public setAdvancedVisible(visible: boolean, canResume: boolean): void {
    this.advancedOverlay.classList.toggle('hidden', !visible);
    this.advResumeBtn.style.display = canResume ? 'inline-block' : 'none';
  }

  private static readonly INTERLUDE_STAGGER_START_MS = 500;
  private static readonly INTERLUDE_STAGGER_STEP_MS = 280;

  private interludeLines(): HTMLElement[] {
    return [
      this.interludeChapter,
      this.interludeTitle,
      this.interludeYear,
      this.interludeProse,
      this.interludeControls,
      this.interludeContinue,
    ];
  }

  private clearInterludeTimers(): void {
    for (const t of this.interludeTimers) window.clearTimeout(t);
    this.interludeTimers = [];
  }

  /**
   * Show the chapter intro screen. With `stagger` the lines (chapter, title, year, prose, controls, prompt) rise in one by
   * one (done after 500 + 5 * 280 = 1900 ms); otherwise everything is visible at once. A second call for the era that is
   * already on screen is a no-op so it never resets an in-progress reveal.
   */
  public showInterlude(eraId: EraId, opts: { stagger?: boolean; reduced?: boolean } = {}): void {
    if (this.interludeEra === eraId && this.interludeOverlay.classList.contains('visible')) return;
    const reduced = !!opts.reduced;
    const stagger = !!opts.stagger && !reduced;
    this.clearInterludeTimers();
    this.interludeEra = eraId;
    const m = CHAPTER_CATALOG[eraId];
    document.documentElement.style.setProperty('--accent', m.accentHex);
    this.interludeChapter.textContent = m.chapterNum;
    this.interludeTitle.textContent = m.title;
    this.interludeYear.textContent = `${m.year} // ${m.eraName}`;
    this.interludeProse.textContent = m.interludeProse;
    this.interludeControls.innerHTML = `
      <div class="interlude-controls-label">CONTROLS AVAILABLE IN THIS CHAPTER</div>
      ${m.controls
        .map(
          (c) => `
        <div class="interlude-control-row">
          <span class="interlude-key">${c.keys}</span>
          <span>${c.action}</span>
        </div>`
        )
        .join('')}
    `;
    const o = this.interludeOverlay;
    const lines = this.interludeLines();
    o.style.transition = '';
    o.classList.toggle('stagger', stagger);
    o.classList.toggle('reduced', reduced);
    for (const l of lines) {
      l.classList.add('interlude-line');
      l.classList.remove('shown');
    }
    if (stagger) {
      lines.forEach((l, i) => {
        this.interludeTimers.push(
          window.setTimeout(
            () => l.classList.add('shown'),
            HudManager.INTERLUDE_STAGGER_START_MS + i * HudManager.INTERLUDE_STAGGER_STEP_MS
          )
        );
      });
    } else {
      for (const l of lines) l.classList.add('shown');
    }
    o.classList.remove('hidden');
    requestAnimationFrame(() => o.classList.add('visible'));
  }

  /** True once every interlude line, including the continue prompt, is shown. */
  public interludeRevealDone(): boolean {
    return this.interludeContinue.classList.contains('shown');
  }

  /** Show every interlude line immediately. */
  public completeInterludeReveal(): void {
    this.clearInterludeTimers();
    for (const l of this.interludeLines()) l.classList.add('shown');
  }

  /** Fade the interlude out (~0.9 s), or drop it with no transition. */
  public hideInterlude(instant = false): void {
    const o = this.interludeOverlay;
    this.clearInterludeTimers();
    this.interludeEra = null;
    if (instant) {
      o.style.transition = 'none';
      o.classList.remove('visible');
      o.classList.add('hidden');
      void o.offsetWidth;
      o.style.transition = '';
      return;
    }
    o.classList.remove('visible');
    o.classList.add('hidden');
  }

  // ---- closure card -------------------------------------------------
  private static readonly CLOSURE_CHAR_SEC = 0.035;

  private closureTimes(): { type: number; thesis: number; question: number; footer: number } {
    const text = this.closureText;
    const k = this.closureReduced ? 0.3 : 1;
    const type = text && !this.closureReduced ? text.telemetry.length * HudManager.CLOSURE_CHAR_SEC : 0;
    const thesis = type + 0.6 * k;
    const question = thesis + 1.2 * k;
    // Stats and the continue prompt appear together with the question line.
    return { type, thesis, question, footer: question };
  }

  /** Fade the closure overlay in. `stats` null (or no closure text for the era) shows only the dark fade. */
  public showClosure(eraId: EraId, stats: string | null, reduced: boolean): void {
    window.clearTimeout(this.closureLeaveTimer);
    const m = CHAPTER_CATALOG[eraId];
    const text = CHAPTER_CLOSURES[eraId];
    this.closureText = text;
    this.closureReduced = reduced;
    this.closureT = 0;
    this.closureRunning = false;
    this.closureOverlay.style.setProperty('--accent', m.accentHex);
    this.closureOverlay.classList.remove('leaving');
    this.closureOverlay.classList.toggle('no-card', !text);
    const e = this.closureEls;
    e.eyebrow.textContent = `${m.chapterNum} · ${m.year}`;
    e.title.textContent = m.title;
    e.telemetry.textContent = '';
    e.thesis.textContent = text?.thesis ?? '';
    e.question.textContent = text?.question ?? '';
    e.stats.textContent = stats ?? '';
    for (const k of ['telemetry', 'thesis', 'question', 'stats', 'continue'] as const) e[k].classList.remove('shown');
    this.closureOverlay.classList.remove('hidden');
    requestAnimationFrame(() => this.closureOverlay.classList.add('visible'));
  }

  /** Begin the typed/staggered text timeline (called once the overlay is fully in). */
  public startClosureText(): void {
    this.closureRunning = !!this.closureText;
    this.closureT = 0;
    this.renderClosure();
  }

  public tickClosure(dt: number): void {
    if (!this.closureRunning) return;
    this.closureT += dt;
    this.renderClosure();
  }

  private renderClosure(): void {
    const text = this.closureText;
    if (!text) return;
    const t = this.closureTimes();
    const e = this.closureEls;
    const n = this.closureReduced
      ? text.telemetry.length
      : Math.min(text.telemetry.length, Math.floor(this.closureT / HudManager.CLOSURE_CHAR_SEC));
    if (e.telemetry.textContent !== text.telemetry.slice(0, n)) e.telemetry.textContent = text.telemetry.slice(0, n);
    e.telemetry.classList.add('shown');
    e.thesis.classList.toggle('shown', this.closureT >= t.thesis);
    e.question.classList.toggle('shown', this.closureT >= t.question);
    const footer = this.closureT >= t.footer;
    e.stats.classList.toggle('shown', footer);
    e.continue.classList.toggle('shown', footer);
  }

  /** Jump to the fully-revealed state. */
  public skipClosureText(): void {
    if (!this.closureRunning) return;
    this.closureT = Math.max(this.closureT, this.closureTimes().footer);
    this.renderClosure();
  }

  public closureAllShown(): boolean {
    return !this.closureText || (this.closureRunning && this.closureT >= this.closureTimes().footer);
  }

  public closureElapsed(): number {
    return this.closureT;
  }

  /** Seconds since the last (question) line appeared; negative before that. */
  public closureQuestionAge(): number {
    return this.closureT - this.closureTimes().question;
  }

  /** Fade the card content out (hand-off, first half). */
  public leaveClosure(): void {
    this.closureOverlay.classList.add('leaving');
  }

  /** Fade the whole overlay out, or drop it instantly. */
  public hideClosure(instant = false): void {
    this.closureRunning = false;
    window.clearTimeout(this.closureLeaveTimer);
    const o = this.closureOverlay;
    if (instant) {
      o.style.transition = 'none';
      o.classList.remove('visible', 'leaving');
      o.classList.add('hidden');
      void o.offsetWidth;
      o.style.transition = '';
      return;
    }
    o.classList.remove('visible');
    o.classList.add('hidden');
    this.closureLeaveTimer = window.setTimeout(() => o.classList.remove('leaving'), 1300);
  }

  public showEpilogue(totalAttempts: number): void {
    this.epilogueStats.innerHTML = `
      ${EPILOGUE_LINES.prose}<br /><br />
      <span style="opacity:0.75;font-size:13px;">
        Walk completed in <strong>${totalAttempts}</strong> attempt${totalAttempts === 1 ? '' : 's'}.
        Open <strong>Advanced Studio</strong> anytime to revisit chapters or remix eras with Reality Override.
      </span>
    `;
    this.epilogueOverlay.classList.remove('hidden');
  }

  public hideEpilogue(): void {
    this.epilogueOverlay.classList.add('hidden');
  }

  public update(snap: RuntimeSnapshot, muted: boolean, shieldCharges: number): void {
    const visualEra = snap.visualOverride ?? snap.eraId;
    const m = CHAPTER_CATALOG[snap.eraId];
    this.root.dataset.era = String(visualEra);
    document.documentElement.style.setProperty('--accent', m.accentHex);

    const att = String(snap.attempt).padStart(3, '0');
    this.eraLabel.textContent = `${m.year} // ${m.title}`;
    const qStr = snap.totalQualia > 0 ? `  ·  ★ ${snap.qualiaCollected}/${snap.totalQualia}` : '';
    this.attemptLabel.textContent = `ATT ${att}${qStr}`;

    this.phaseLabel.textContent = `${m.chapterNum} · ${snap.activePhaseName}`;
    const pct = Math.min(100, Math.max(0, Math.round(snap.progress * 100)));
    this.progressFill.style.width = `${pct}%`;
    this.progressPct.textContent = `${pct}%`;

    this.practiceBtn.classList.toggle('active', snap.practiceMode);
    this.practiceBtn.textContent = snap.practiceMode ? `PRAC (${snap.checkpointCount})` : 'PRAC';
    this.muteBtn.textContent = muted ? 'MUTE' : 'SFX';
    this.muteBtn.classList.toggle('active', !muted);

    this.titleZenBtn.classList.toggle('active', snap.zenMode);
    this.titleZenBtn.textContent = `ZEN SHIELD: ${snap.zenMode ? 'ON (3 HITS)' : 'OFF'}`;

    this.advZenChip.classList.toggle('active', snap.zenMode);
    this.advZenChip.textContent = `ZEN SHIELD (3 HITS): ${snap.zenMode ? 'ON' : 'OFF'}`;
    this.advPracticeChip.classList.toggle('active', snap.practiceMode);
    this.advPracticeChip.textContent = `PRACTICE CHECKPOINTS: ${snap.practiceMode ? 'ON' : 'OFF'}`;

    ([1, 2, 3, 4, 5, 6] as EraId[]).forEach((id) => {
      const el = this.eraBestEls.get(id);
      if (el) {
        const best = Math.round((snap.bestProgress[id] ?? 0) * 100);
        el.textContent = best >= 100 ? 'CLEAR ★' : `${best}%`;
      }
    });

    const activeKey = snap.visualOverride === null ? 'auto' : String(snap.visualOverride);
    this.overrideBtns.forEach((btn, key) => btn.classList.toggle('active', key === activeKey));

    // Status badges
    const badges: string[] = [];
    if (snap.zenMode && shieldCharges > 0) {
      badges.push(`<div class="status-badge" style="border-color:#44ff77">SHIELD ${'◆'.repeat(shieldCharges)}</div>`);
    }
    if (snap.waveForm) {
      badges.push(`<div class="status-badge" style="border-color:#5ef2ff;color:#a8f8ff">WAVE FORM · HOLD SPACE / CLICK</div>`);
    }
    if (snap.gravityDir === -1) {
      badges.push(`<div class="status-badge" style="border-color:#33ddff;color:#78eeff">Y-AXIS INVERTED</div>`);
    }
    if (snap.clockBoost > 1.05) {
      badges.push(`<div class="status-badge" style="border-color:#ff9933;color:#ffcc88">OVERCLOCK</div>`);
    }
    if (snap.eraId === 2 && snap.busLayer === 'b') {
      badges.push(`<div class="status-badge" style="border-color:#c078ff;color:#e0b8ff">PARALLEL TRACE B</div>`);
    }
    if (snap.inCorridor3D) {
      badges.push(`<div class="status-badge" style="border-color:#00e5ff">3D CORRIDOR · SHIFT / RIGHT-CLICK</div>`);
    }
    if (snap.mirrorActive) {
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
    if (snap.eraId === 6) {
      if (snap.quantumGravity) {
        badges.push(
          `<div class="status-badge" style="border-color:#5ef2ff;color:#e0ffff;box-shadow:0 0 10px rgba(94,242,255,0.35)">QUANTUM GRAVITY · SHIFT FLIPS WORLD</div>`
        );
      }
      const isRetro = snap.quantumPhase === 'retro';
      badges.push(`
        <div class="status-badge" style="border-color:${isRetro ? '#44ff77' : '#5ef2ff'};color:${isRetro ? '#44ff77' : '#5ef2ff'}">
          PHASE: ${isRetro ? '1974 BIT ↓' : '∞ COSMIC ↑'} [SHIFT]
        </div>
      `);
    }
    this.statusStrip.innerHTML = badges.join('');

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
      this.worldHint.textContent = snap.activeHint;
      this.worldHint.classList.add('visible');
    } else {
      this.worldHint.classList.remove('visible');
    }
  }
}
