import type { ControlSpec, EraId } from '../core/types';
import { CHAPTER_CATALOG, CHAPTER_CLOSURES, type ChapterClosure } from '../chapters';

/**
 * The passage between chapters: ONE screen that is first the chapter's closure, then the next chapter's interlude,
 * then opens into the next chapter. It is the inside of a pinhole camera: darkness and one point of light (the hero,
 * in the era's accent) at the optical centre; text near it is lit, text far away falls into shadow.
 *
 *  closure    the chapter's world (the real `#game-canvas`) collapses into the point — a CRT power-off for 1974,
 *             an iris closing for the later eras — then three voices arrive: machine telemetry, the belief (thesis)
 *             and the question; plus the run record and a slowly breathing continue prompt.
 *  interlude  (first press) same screen, no swap: the closure voices fade, the question rises to become the next
 *             chapter's epigraph, the accent crossfades to the next era and the point opens into an aperture through
 *             which the next chapter's world (already built behind it) is visible; title, prose and controls arrive.
 *  begin      (second press) the point hops, the aperture widens to fill the screen and the words dissolve outward.
 *
 * Visual timeline only: `main.ts` owns the UiState machine, the input rules and audio, and drives `tick(dt)`.
 * The canvas collapse / aperture is CSS on the canvas element (`data-pass` + custom properties, see style.css);
 * `hide()` always clears it.
 */

/** The run record shown on the closure: qualia carried and (walk mode only) attempts. */
export interface RunRecord {
  qualia: number;
  total: number;
  /** Attempts in this chapter (walk mode); null hides the log line. */
  attempts: number | null;
}

/** A position on screen in CSS pixels. */
export interface ScreenPoint {
  x: number;
  y: number;
}

type PassState = 'off' | 'closure' | 'interlude' | 'begin' | 'reopen';
/** How the machine telemetry arrives: typed, latched on clock ticks, typed through a dither, or faded in like stars. */
type TeleVoice = 'type' | 'latch' | 'dither' | 'stars';
/** How the interlude's chapter numeral and year line arrive. */
type HeadVoice = 'type' | 'stars' | 'fade';

const ERA_VOICE: Record<EraId, { tele: TeleVoice; charSec: number; head: HeadVoice; upperLog: boolean }> = {
  0: { tele: 'type', charSec: 0.036, head: 'stars', upperLog: true },
  1: { tele: 'type', charSec: 0.03, head: 'type', upperLog: true },
  2: { tele: 'latch', charSec: 0, head: 'type', upperLog: true },
  3: { tele: 'dither', charSec: 0.024, head: 'type', upperLog: true },
  4: { tele: 'type', charSec: 0.02, head: 'type', upperLog: false },
  5: { tele: 'stars', charSec: 0, head: 'stars', upperLog: false },
  6: { tele: 'type', charSec: 0.026, head: 'fade', upperLog: false },
  7: { tele: 'stars', charSec: 0, head: 'fade', upperLog: false }
};

/** Seconds; they match the CSS animations / transitions in style.css (PASSAGE section; tests/passage-timings.test.ts). */
export const COLLAPSE_CRT = 0.8;
export const COLLAPSE_IRIS = 1.3;
const COLLAPSE_REDUCED = 0.5;
/** The point glides from where the hero vanished to the optical centre. */
const GLIDE = 0.7;
/** Point hop + aperture fills the screen (begin), and its reduced-motion crossfade. */
const BEGIN_FULL = 1.06;
const BEGIN_REDUCED = 0.65;
/** Reduced motion, begin: fade the clipped world out, then back in unclipped. */
const RM_BEGIN_SWAP = 0.28;
/** Interlude without a closure: the world fades out before the aperture opens from the point. */
const FRESH_DARK = 0.38;
/** Characters latched per clock tick (1987). */
const LATCH_CHARS = 4;
const STAR_SPREAD = 1.6;
const STAR_FADE = 0.9;
const HEAD_NUM_CHAR = 0.042;
const HEAD_YEAR_CHAR = 0.034;

/** Inline custom properties the passage may set on the canvas (all removed by hide()). */
const CANVAS_VARS = ['--pass-x', '--pass-y', '--pass-R', '--pass-ap-delay', '--pass-hx', '--pass-hy'];

const TOUCH_INPUT = '(pointer: coarse) and (hover: none)';

/** Deterministic jitter so typing rhythm does not depend on Math.random (stable between runs). */
function jitter(i: number): number {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Per-character appearance times for typed text: punctuation pauses, spaces a little longer, slight jitter. */
function typeSchedule(text: string, charSec: number): number[] {
  const out: number[] = [];
  let t = 0;
  for (let i = 0; i < text.length; i++) {
    t += charSec * (0.7 + jitter(i) * 0.6);
    out.push(t);
    const ch = text[i];
    if (ch === '.' || ch === ':' || ch === '?' || ch === '—') t += charSec * 5;
    else if (ch === ' ' || ch === ',' || ch === ';') t += charSec * 0.6;
  }
  return out;
}

function countUntil(times: number[], t: number): number {
  let n = 0;
  while (n < times.length && times[n] <= t) n++;
  return n;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// ---- static SVG (no data is interpolated into these templates) --------------------------------------------------

const GEM_DEFS = `
  <svg class="pass-defs" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="pass-gem-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fffaf0"/><stop offset=".45" stop-color="#ffe2a0"/><stop offset="1" stop-color="#d8952c"/>
      </linearGradient>
      <radialGradient id="pass-gem-halo"><stop offset="0" stop-color="#ffd98a" stop-opacity=".32"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
      <symbol id="pass-gem" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" style="fill:var(--gem-halo)"/>
        <circle cx="12" cy="12" r="10.6" fill="none" stroke-width=".8" style="stroke:var(--gem-ring)"/>
        <path d="M6 10 L8.6 6.6 H15.4 L18 10 L12 18.4 Z" stroke-width=".7" stroke-linejoin="round" style="fill:var(--gem-body);stroke:var(--gem-edge)"/>
        <path d="M6 10 H18 M8.6 6.6 L10.2 10 L12 6.6 L13.8 10 L15.4 6.6 M10.2 10 L12 18.4 L13.8 10" fill="none" stroke-width=".55" stroke-linejoin="round" style="stroke:var(--gem-facet)"/>
      </symbol>
    </defs>
  </svg>`;

function mouseSvg(side: ControlSpec['mouse']): string {
  const btn = side === 'left' ? 'M7 1.6 A5.4 5.4 0 0 0 1.6 7 V8 H7 Z' : 'M7 1.6 A5.4 5.4 0 0 1 12.4 7 V8 H7 Z';
  return `<svg class="pass-mouse" viewBox="0 0 14 20" aria-hidden="true"><rect x="1" y="1" width="12" height="18" rx="6" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M7 1 V8 M1 8 H13" stroke="currentColor" stroke-width="1" fill="none"/><path d="${btn}" class="lit"/></svg>`;
}

const WAVE_D = (() => {
  let d = '';
  for (let x = -20; x <= 70; x += 1) d += (x === -20 ? 'M' : 'L') + x + ' ' + (12 + 6 * Math.sin((2 * Math.PI * x) / 20)).toFixed(2);
  return d;
})();

let animUid = 0;

/** Tiny looping illustration of what the light does; loops on the next chapter's beat (`--pulse` = 2 beats). */
function animSvg(anim: ControlSpec['anim']): string {
  const open = '<svg class="pass-anim" viewBox="0 0 50 24" aria-hidden="true">';
  switch (anim) {
    case 'hop':
      return `${open}<line class="base" x1="6" y1="21.5" x2="44" y2="21.5"/><ellipse class="shadow" cx="25" cy="21.5" rx="3.4" ry=".9"/><rect class="sq hop" x="22.25" y="15.5" width="5.5" height="5.5"/></svg>`;
    case 'wave': {
      const id = ++animUid;
      return `${open}<defs><clipPath id="pass-wa${id}"><rect x="3" y="0" width="32" height="24"/></clipPath><clipPath id="pass-wb${id}"><rect x="35" y="0" width="12" height="24"/></clipPath></defs><g clip-path="url(#pass-wa${id})"><path class="trail wave-move" d="${WAVE_D}"/></g><g clip-path="url(#pass-wb${id})"><path class="ahead wave-move" d="${WAVE_D}"/></g><circle class="dot" cx="35" cy="12" r="2.3"/></svg>`;
    }
    case 'freeze': {
      let dots = '';
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        dots += `<circle cx="${(25 + 7.5 * Math.cos(a)).toFixed(2)}" cy="${(12 + 7.5 * Math.sin(a)).toFixed(2)}" r="${k === 0 ? 1.6 : 1.05}" opacity="${k === 0 ? 1 : 0.5}"/>`;
      }
      return `${open}<circle class="frame" cx="25" cy="12" r="10.6"/><g class="ring">${dots}</g></svg>`;
    }
    case 'lane':
      // Two depth lanes of the Z-corridor seen in perspective; the light switches between them.
      return `${open}<line class="base" x1="4" y1="20.5" x2="46" y2="20.5"/><line class="base far" x1="9" y1="9.5" x2="41" y2="9.5"/><g class="lane"><rect class="sq" x="22.25" y="15" width="5.5" height="5.5"/></g></svg>`;
    case 'twin':
      // The glass line, the light hopping above it and its twin hopping below, mirrored.
      return `${open}<line class="glass" x1="6" y1="12" x2="44" y2="12"/><rect class="sq hop-up" x="22.5" y="6.8" width="5" height="5"/><rect class="sq twin hop-down" x="22.5" y="12.2" width="5" height="5"/></svg>`;
    case 'phase':
      // Quantum phase: the light swaps between ∞ cosmic cyan and 1974 bit green.
      return `${open}<line class="base" x1="6" y1="21.5" x2="44" y2="21.5"/><circle class="phase-ring" cx="25" cy="13" r="7"/><rect class="sq phase" x="22.25" y="10.25" width="5.5" height="5.5"/></svg>`;
    default: {
      const never: never = anim;
      return never;
    }
  }
}

export class PassageScreen {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;

  private iris: HTMLElement;
  private point: HTMLElement;
  private eyebrow: HTMLElement;
  private tele: HTMLElement;
  private teleText: HTMLElement;
  private teleDith: HTMLElement;
  private thesis: HTMLElement;
  private thesisText: HTMLElement;
  private record: HTMLElement;
  private gems: HTMLElement;
  private recordLog: HTMLElement;
  private qWrap: HTMLElement;
  private question: HTMLElement;
  private mirror: HTMLElement;
  private epiSrc: HTMLElement;
  private num: HTMLElement;
  private title: HTMLElement;
  private year: HTMLElement;
  private prose: HTMLElement;
  private legend: HTMLElement;
  private prompt: HTMLElement;
  private promptLabel: HTMLElement;

  private state: PassState = 'off';
  private reduced = false;
  /** Seconds in the current state. */
  private t = 0;

  // closure
  private fromEra: EraId = 1;
  private closure: ChapterClosure | null = null;
  private litAt = 0;
  private glideAt = 0;
  private lit = false;
  private glided = false;
  private textRunning = false;
  private textT = 0;
  private teleTimes: number[] = [];
  private teleDur = 0;
  private teleShown = -1;
  private teleFull = '';

  // interlude
  private era: EraId = 1;
  private fresh = false;
  private apertureOpened = false;
  private revealDone = false;
  private headStartAt = 0;
  private headYearAt = 0;
  private promptAt = 0;
  private numTimes: number[] = [];
  private yearTimes: number[] = [];
  private numShown = -1;
  private yearShown = -1;
  private headStarted = false;
  private numFull = '';
  private yearFull = '';

  // begin
  private rmSwapped = false;

  // where the next chapter's hero is on screen (the aperture frames it)
  private heroLocator: (() => ScreenPoint | null) | null = null;
  /** Real seconds since the interlude opened (not advanced by completeInterludeReveal). */
  private since = 0;
  private heroFound = false;
  private heroInAt = 0;
  private measuredW = 0;
  private measuredH = 0;

  constructor(parent: HTMLElement, canvas: HTMLCanvasElement, onPress: () => void) {
    this.canvas = canvas;
    const r = el('div', 'passage hidden');
    r.id = 'passage';
    r.dataset.state = 'closure';
    r.setAttribute('role', 'button');
    r.setAttribute('aria-label', 'Between chapters. Click or press Space to continue.');
    r.innerHTML = `
      ${GEM_DEFS}
      <div class="pass-glow"></div>
      <div class="pass-iris" aria-hidden="true"></div>
      <div class="pass-rim" aria-hidden="true"></div>
      <div class="pass-a">
        <p class="pass-eyebrow pass-rv"></p>
        <p class="pass-tele pass-rv"><span class="pass-tele-text"></span><span class="pass-dith"></span><span class="pass-cursor"></span></p>
        <div class="pass-thesis pass-rv"><span class="pass-rule"></span><p class="pass-thesis-text"></p><span class="pass-rule"></span></div>
        <div class="pass-record pass-rv"><div class="pass-gems"></div><p class="pass-log"></p></div>
      </div>
      <div class="pass-q"><p class="pass-question"></p><span class="pass-glass"></span><p class="pass-mirror" aria-hidden="true"></p></div>
      <div class="pass-b">
        <p class="pass-epi-src pass-bi"></p>
        <div class="pass-main">
          <div class="pass-head">
            <p class="pass-num pass-bi"></p>
            <h2 class="pass-title pass-bi"></h2>
            <p class="pass-year pass-bi"></p>
          </div>
          <div class="pass-band"><p class="pass-prose pass-bi"></p><div class="pass-legend"></div></div>
        </div>
      </div>
      <div class="pass-falloff"></div>
      <div class="pass-point"><span class="hop"><span class="halo"></span><span class="core"></span></span></div>
      <div class="pass-prompt"><span class="pd"></span><span class="pl"></span></div>
    `;
    parent.appendChild(r);
    this.root = r;
    const q = (sel: string) => r.querySelector(sel) as HTMLElement;
    this.iris = q('.pass-iris');
    this.point = q('.pass-point');
    this.eyebrow = q('.pass-eyebrow');
    this.tele = q('.pass-tele');
    this.teleText = q('.pass-tele-text');
    this.teleDith = q('.pass-dith');
    this.thesis = q('.pass-thesis');
    this.thesisText = q('.pass-thesis-text');
    this.record = q('.pass-record');
    this.gems = q('.pass-gems');
    this.recordLog = q('.pass-log');
    this.qWrap = q('.pass-q');
    this.question = q('.pass-question');
    this.mirror = q('.pass-mirror');
    this.epiSrc = q('.pass-epi-src');
    this.num = q('.pass-num');
    this.title = q('.pass-title');
    this.year = q('.pass-year');
    this.prose = q('.pass-prose');
    this.legend = q('.pass-legend');
    this.prompt = q('.pass-prompt');
    this.promptLabel = q('.pass-prompt .pl');
    r.addEventListener('click', () => {
      if (this.state !== 'off') onPress();
    });
  }

  /**
   * How to find the hero on screen (CSS px), e.g. `SceneManager.heroScreenPosition`. The interlude's aperture is
   * clipped around that point and the canvas is translated so the hero sits in the aperture: the point becomes the hero.
   */
  public setHeroLocator(fn: () => ScreenPoint | null): void {
    this.heroLocator = fn;
  }

  /** True while the passage is on screen (any state). */
  public get active(): boolean {
    return this.state !== 'off';
  }

  // ---- closure ----------------------------------------------------------------------------------------------------

  /**
   * Chapter end: collapse the live world into the point (at `focus`, the hero's screen position, or the centre) and
   * prepare the closure voices. Returns the seconds until the closure text may start (collapse + glide).
   */
  public showClosure(era: EraId, record: RunRecord | null, opts: { reduced: boolean; focus: ScreenPoint | null }): number {
    this.resetAll();
    this.state = 'closure';
    this.reduced = opts.reduced;
    this.fromEra = era;
    this.era = era;
    this.closure = CHAPTER_CLOSURES[era];
    const m = CHAPTER_CATALOG[era];
    const r = this.root;

    this.snap(() => {
      r.dataset.state = 'closure';
      r.dataset.from = String(era);
      r.dataset.era = String(era);
      r.classList.toggle('reduced', this.reduced);
      r.style.setProperty('--accent', m.accentHex);
      r.style.setProperty('--pulse', `${(120 / m.bpm).toFixed(4)}s`);
      r.classList.remove('hidden');
    });

    // Text (all via textContent).
    const c = this.closure;
    this.eyebrow.textContent = `${m.chapterNum} · ${m.year} · ${m.title}`;
    this.thesisText.textContent = c?.thesis ?? '';
    this.question.textContent = c?.question ?? '';
    this.mirror.textContent = era === 4 ? (c?.question ?? '') : '';
    this.promptLabel.textContent = matchMedia(TOUCH_INPUT).matches ? 'tap to continue' : 'click or press space';
    this.buildRecord(era, record);
    this.prepareTelemetry(c?.telemetry ?? '');

    // Geometry of the collapse.
    const W = window.innerWidth;
    const H = window.innerHeight;
    const u = Math.min(W / 100, (H * 1.7778) / 100);
    const fx = focus(opts.focus, W, H);
    const crt = era === 1;
    let collapse: number;
    if (this.reduced) {
      collapse = COLLAPSE_REDUCED;
      this.setCanvas('rm-out');
      this.litAt = 0.25;
      this.glideAt = 0;
    } else {
      collapse = crt ? COLLAPSE_CRT : COLLAPSE_IRIS;
      const R = Math.hypot(Math.max(fx.x, W - fx.x), Math.max(fx.y, H - fx.y)) + 2;
      this.setCanvas(crt ? 'crt' : 'iris', {
        '--pass-x': `${fx.x.toFixed(1)}px`,
        '--pass-y': `${fx.y.toFixed(1)}px`,
        '--pass-R': `${R.toFixed(1)}px`
      });
      this.iris.style.left = `${fx.x.toFixed(1)}px`;
      this.iris.style.top = `${fx.y.toFixed(1)}px`;
      this.iris.style.setProperty('--pass-s0', (R / (50 * u)).toFixed(3));
      r.classList.add('collapsing');
      // The point lands where the hero vanished, then glides to the optical centre.
      this.snap(() => {
        this.point.style.setProperty('--pdx', `${(fx.x - W / 2).toFixed(1)}px`);
        this.point.style.setProperty('--pdy', `${(fx.y - H / 2).toFixed(1)}px`);
      });
      this.litAt = collapse - 0.14;
      this.glideAt = collapse + 0.02;
    }
    const offCentre = Math.hypot(fx.x - W / 2, fx.y - H / 2) > 4;
    return collapse + (!this.reduced && offCentre ? GLIDE : 0);
  }

  /** Begin the closure text timeline (once the collapse has settled). */
  public startClosureText(): void {
    if (this.state !== 'closure') return;
    this.textRunning = !!this.closure;
    this.textT = 0;
    this.renderClosureText();
  }

  /** A press during the closure text: reveal everything at once. */
  public skipClosureText(): void {
    if (!this.textRunning) return;
    this.textT = Math.max(this.textT, this.closureCues().prompt);
    this.tele.classList.add('done');
    this.renderClosureText();
  }

  public closureAllShown(): boolean {
    return !this.closure || (this.textRunning && this.textT >= this.closureCues().prompt);
  }

  private closureCues(): { eyebrow: number; tele: number; thesis: number; question: number; record: number; prompt: number } {
    const k = this.reduced ? 0.5 : 1;
    const tele = 0.45 * k;
    const typeEnd = tele + (this.reduced ? 0 : this.teleDur);
    return {
      eyebrow: 0.1 * k,
      tele,
      thesis: typeEnd + 0.35 * k,
      question: typeEnd + 1.1 * k,
      record: typeEnd + 1.9 * k,
      prompt: typeEnd + 2.4 * k
    };
  }

  private prepareTelemetry(text: string): void {
    const voice = ERA_VOICE[this.fromEra];
    this.teleText.textContent = '';
    this.teleDith.textContent = '';
    this.teleShown = -1;
    this.tele.classList.remove('stars', 'twinkle', 'done');
    this.tele.dataset.voice = voice.tele;
    if (voice.tele === 'stars') {
      // Letters fade in like stars: one span per character, each with its own delay.
      this.teleTimes = [];
      for (let i = 0; i < text.length; i++) {
        const s = document.createElement('span');
        s.textContent = text[i];
        s.style.transitionDelay = `${(jitter(i + 7) * STAR_SPREAD).toFixed(2)}s`;
        this.teleText.appendChild(s);
      }
      this.tele.classList.add('stars');
      this.teleDur = STAR_SPREAD + STAR_FADE;
    } else if (voice.tele === 'latch') {
      // Characters latch in groups on the clock's 16th-note ticks.
      const tick = 60 / CHAPTER_CATALOG[this.fromEra].bpm / 4;
      this.teleTimes = Array.from({ length: text.length }, (_, i) => (Math.floor(i / LATCH_CHARS) + 1) * tick);
      this.teleDur = this.teleTimes[this.teleTimes.length - 1] ?? 0;
    } else {
      this.teleTimes = typeSchedule(text, voice.charSec);
      this.teleDur = this.teleTimes[this.teleTimes.length - 1] ?? 0;
    }
    this.teleFull = text;
  }

  private renderClosureText(): void {
    if (!this.closure) return;
    const cu = this.closureCues();
    const t = this.textT;
    this.eyebrow.classList.toggle('on', t >= cu.eyebrow);
    const teleOn = t >= cu.tele;
    this.tele.classList.toggle('on', teleOn);
    const voice = ERA_VOICE[this.fromEra].tele;
    if (voice === 'stars') {
      if (teleOn && !this.tele.classList.contains('twinkle')) {
        void this.tele.offsetWidth;
        this.tele.classList.add('twinkle');
      }
      if (this.reduced || t >= cu.thesis) this.tele.classList.add('done');
    } else {
      const full = this.teleFull;
      const n = !teleOn ? 0 : this.reduced ? full.length : countUntil(this.teleTimes, t - cu.tele);
      if (n !== this.teleShown) {
        this.teleShown = n;
        this.teleText.textContent = full.slice(0, n);
        // 1998: the next characters are still resolving through the dither.
        this.teleDith.textContent = voice === 'dither' && n > 0 && n < full.length ? full.slice(n, n + 2) : '';
      }
      this.tele.classList.toggle('typing', teleOn && n < full.length);
    }
    this.thesis.classList.toggle('on', t >= cu.thesis);
    const qOn = t >= cu.question;
    this.qWrap.classList.toggle('on', qOn);
    this.root.classList.toggle('q-on', qOn);
    this.record.classList.toggle('on', t >= cu.record);
    this.prompt.classList.toggle('on', t >= cu.prompt);
  }

  private buildRecord(era: EraId, record: RunRecord | null): void {
    this.gems.textContent = '';
    this.recordLog.textContent = '';
    this.record.hidden = !record || (record.total <= 0 && record.attempts === null);
    if (!record) return;
    if (record.total > 0) {
      const svgNs = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < record.total; i++) {
        const svg = document.createElementNS(svgNs, 'svg');
        svg.setAttribute('class', `pass-gem${i < record.qualia ? ' lit' : ''}`);
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const use = document.createElementNS(svgNs, 'use');
        use.setAttribute('href', '#pass-gem');
        svg.appendChild(use);
        this.gems.appendChild(svg);
      }
      this.gems.setAttribute('aria-label', `Qualia ${record.qualia} of ${record.total}`);
    }
    this.gems.hidden = record.total <= 0;
    if (record.attempts !== null) {
      const events = Math.max(0, record.attempts - 1);
      this.recordLog.textContent = ERA_VOICE[era].upperLog
        ? `DECOHERENCE EVENTS: ${String(events).padStart(3, '0')}`
        : `Decoherence events: ${events}`;
    }
    this.recordLog.hidden = record.attempts === null;
  }

  // ---- interlude ---------------------------------------------------------------------------------------------------

  /**
   * Show the chapter intro. Straight after a closure the same screen morphs (the question becomes the epigraph);
   * otherwise (title, chapter select, URL) it starts dark with no epigraph and the aperture opens from the point.
   * `instant` lands on the fully revealed screen with no motion (skip via Esc / menu).
   */
  public showInterlude(era: EraId, opts: { reduced: boolean; instant?: boolean }): void {
    const morph = this.state === 'closure';
    const r = this.root;
    if (!morph) this.resetAll();
    this.state = 'interlude';
    this.t = 0;
    this.reduced = opts.reduced;
    this.era = era;
    this.fresh = !morph;
    this.revealDone = false;
    this.headStarted = false;
    this.apertureOpened = false;
    this.textRunning = false;
    this.since = 0;
    this.heroFound = false;
    this.measuredW = this.measuredH = 0;
    const m = CHAPTER_CATALOG[era];
    const instant = !!opts.instant;
    // The overlay's point hands over to the real hero once the aperture has opened around it.
    this.heroInAt = instant ? 0 : morph ? 1.25 : FRESH_DARK + 0.8;
    const hasEpi = morph && !!this.closure;

    // Content of the interlude layer.
    this.epiSrc.textContent = hasEpi
      ? this.fromEra === 0 ? '— left open in The Afterimage' : `— left open in ${CHAPTER_CATALOG[this.fromEra].year}`
      : '';
    this.title.textContent = m.title;
    this.buildProse(m.interludeProse);
    this.buildLegend(m.controls);
    this.numFull = m.chapterNum;
    this.yearFull = `${m.year} // ${m.eraName}`;
    this.num.textContent = '';
    this.year.textContent = '';
    this.num.classList.remove('stars', 'twinkle', 'done');
    this.year.classList.remove('stars', 'twinkle', 'done');
    this.numShown = this.yearShown = -1;
    this.numTimes = typeSchedule(this.numFull, HEAD_NUM_CHAR);
    this.yearTimes = typeSchedule(this.yearFull, HEAD_YEAR_CHAR);
    const k = this.reduced ? 0 : 1;
    this.headStartAt = this.reduced ? 0.3 : 1.25;
    const head = ERA_VOICE[era].head;
    const numDur = head === 'type' ? (this.numTimes[this.numTimes.length - 1] ?? 0) : 0;
    this.headYearAt = this.headStartAt + (head === 'type' ? numDur + 0.2 : head === 'stars' ? 0.45 : 0) * k;
    const yearDur = head === 'type' ? (this.yearTimes[this.yearTimes.length - 1] ?? 0) : 0;
    this.promptAt = this.reduced ? 0.9 : Math.max(2.8, this.headYearAt + yearDur + 0.25);

    const apply = () => {
      r.dataset.state = 'interlude';
      r.dataset.era = String(era);
      if (!morph) r.dataset.from = String(era);
      r.classList.toggle('reduced', this.reduced);
      r.classList.toggle('has-epi', hasEpi);
      r.classList.remove('hidden', 'collapsing', 'hero-in');
      r.classList.add('lit');
      r.style.setProperty('--accent', m.accentHex);
      r.style.setProperty('--pulse', `${(120 / m.bpm).toFixed(4)}s`);
      r.style.setProperty('--pass-ap-delay', morph ? '0.55s' : '0.1s');
      this.point.style.removeProperty('--pdx');
      this.point.style.removeProperty('--pdy');
      this.prompt.classList.remove('on');
      if (hasEpi) this.qWrap.classList.add('on');
    };
    if (morph && !instant) apply();
    else this.snap(apply);

    if (instant) {
      this.completeInterludeReveal();
      this.openAperture(true);
    } else if (morph) {
      this.openAperture(false);
    } else {
      // Fade the world out first (it was visible under the title / menu), then open the aperture in tick().
      this.setCanvas(this.reduced ? 'rm-out' : 'dark');
    }
  }
  private openAperture(instant: boolean): void {
    this.apertureOpened = true;
    this.setCanvas(this.reduced ? 'rm-aperture' : 'aperture', { '--pass-ap-delay': this.root.style.getPropertyValue('--pass-ap-delay') }, instant);
  }

  /** True once the whole interlude (including the begin prompt) is on screen. */
  public interludeRevealDone(): boolean {
    return this.state === 'interlude' && this.revealDone;
  }

  /** A press during the interlude reveal: show everything at once. */
  public completeInterludeReveal(): void {
    if (this.state !== 'interlude') return;
    this.root.classList.add('instant');
    this.t = Math.max(this.t, this.promptAt);
    this.num.classList.add('done');
    this.year.classList.add('done');
    this.renderHead(true);
    this.showBeginPrompt();
    if (!this.apertureOpened) this.openAperture(false);
  }

  private showBeginPrompt(): void {
    this.promptLabel.textContent = matchMedia(TOUCH_INPUT).matches ? 'tap to begin' : 'click or press space to begin';
    this.prompt.classList.add('on');
    this.revealDone = true;
  }

  private renderHead(force = false): void {
    const head = ERA_VOICE[this.era].head;
    const t = this.t;
    if (!force && t < this.headStartAt) return;
    if (!this.headStarted) {
      this.headStarted = true;
      if (head === 'stars') {
        this.starText(this.num, this.numFull);
        this.starText(this.year, this.yearFull);
      } else if (head === 'fade') {
        this.num.textContent = this.numFull;
        this.year.textContent = this.yearFull;
      }
    }
    if (head === 'stars') {
      if (force || t >= this.headStartAt) this.twinkle(this.num);
      if (force || t >= this.headYearAt) this.twinkle(this.year);
      return;
    }
    if (head !== 'type') return;
    const full = force || this.reduced;
    const n = full ? this.numFull.length : countUntil(this.numTimes, t - this.headStartAt);
    if (n !== this.numShown) {
      this.numShown = n;
      this.num.textContent = this.numFull.slice(0, n);
    }
    const y = full ? this.yearFull.length : t < this.headYearAt ? 0 : countUntil(this.yearTimes, t - this.headYearAt);
    if (y !== this.yearShown) {
      this.yearShown = y;
      this.year.textContent = this.yearFull.slice(0, y);
    }
  }

  private starText(node: HTMLElement, text: string): void {
    node.textContent = '';
    node.classList.add('stars');
    for (let i = 0; i < text.length; i++) {
      const s = document.createElement('span');
      s.textContent = text[i];
      s.style.transitionDelay = `${(jitter(i + text.length * 3) * 1.2).toFixed(2)}s`;
      node.appendChild(s);
    }
  }

  private twinkle(node: HTMLElement): void {
    if (node.classList.contains('twinkle')) return;
    void node.offsetWidth;
    node.classList.add('twinkle');
  }

  private buildProse(text: string): void {
    this.prose.textContent = '';
    // Book-chapter opening: the first three words in small caps.
    const words = text.split(' ');
    const lead = words.slice(0, 3).join(' ');
    const rest = words.slice(3).join(' ');
    this.prose.appendChild(el('span', 'pass-sc', lead));
    if (rest) this.prose.appendChild(document.createTextNode(` ${rest}`));
  }

  private buildLegend(controls: ControlSpec[]): void {
    this.legend.textContent = '';
    for (const c of controls) {
      const row = el('div', 'pass-ctl pass-bi');
      const keys = el('span', 'pass-keys');
      if (c.mode !== 'press') keys.appendChild(el('span', 'pass-mode', c.mode));
      keys.appendChild(el('kbd', `pass-key${c.mode === 'hold' ? ' held' : ''}`, c.key));
      keys.appendChild(el('span', 'pass-or', '/'));
      keys.insertAdjacentHTML('beforeend', mouseSvg(c.mouse === 'right' ? 'right' : 'left'));
      const touchKeys = el('span', 'pass-touch-keys');
      const touchMode = c.mode === 'hold' ? 'Hold' : 'Tap';
      touchKeys.append(
        el('span', 'pass-mode', touchMode),
        el('kbd', 'pass-key', c.key === 'SHIFT' ? 'SHIFT' : 'SCREEN')
      );
      const verb = el('p', 'pass-verb');
      // NEW leads the line so it can never be orphaned on a wrapped last line.
      if (c.isNew) verb.appendChild(el('span', 'pass-new', 'new'));
      // `*term*` marks the mechanic's key term: rendered as an accent span (text nodes only).
      c.legend.split(/\*([^*]+)\*/).forEach((part, i) => {
        if (!part) return;
        if (i % 2 === 1) verb.appendChild(el('span', 'term', part));
        else verb.appendChild(document.createTextNode(part));
      });
      row.append(keys, touchKeys, verb);
      row.insertAdjacentHTML('beforeend', animSvg(c.anim));
      this.legend.appendChild(row);
    }
  }

  // ---- begin / reopen / hide ---------------------------------------------------------------------------------------

  /** Second press: the point hops and the aperture fills the screen. Returns the seconds until the world is whole. */
  public begin(): number {
    if (this.state !== 'interlude') return 0;
    this.state = 'begin';
    this.t = 0;
    this.rmSwapped = false;
    this.root.dataset.state = 'begin';
    if (this.reduced) {
      this.setCanvas('rm-begin');
      return BEGIN_REDUCED;
    }
    this.setCanvas('begin');
    return BEGIN_FULL;
  }

  /** Closure with no interlude after it (single chapter, epilogue): the voices fade and the world reopens. */
  public reopen(): void {
    if (this.state === 'off') return;
    this.state = 'reopen';
    this.t = 0;
    this.textRunning = false;
    this.root.dataset.state = 'reopen';
    this.setCanvas(this.reduced ? 'rm-in' : 'reopen');
  }

  /** Remove the passage at once and give the canvas back untouched (no clip, transform, filter or opacity). */
  public hide(): void {
    if (this.state === 'off' && this.root.classList.contains('hidden') && !this.canvas.dataset.pass) return;
    this.state = 'off';
    this.textRunning = false;
    this.snap(() => {
      this.root.classList.add('hidden');
      this.root.classList.remove('collapsing', 'lit', 'q-on', 'instant', 'has-epi', 'hero-in');
      this.root.dataset.state = 'closure';
    });
    this.setCanvas(null);
  }

  // ---- per frame ---------------------------------------------------------------------------------------------------

  public tick(dt: number): void {
    switch (this.state) {
      case 'off':
      case 'reopen':
        return;
      case 'closure':
        this.t += dt;
        if (!this.lit && this.t >= this.litAt) {
          this.lit = true;
          this.root.classList.add('lit');
        }
        if (!this.glided && this.t >= this.glideAt) {
          this.glided = true;
          this.point.style.removeProperty('--pdx');
          this.point.style.removeProperty('--pdy');
        }
        if (this.textRunning) {
          this.textT += dt;
          this.renderClosureText();
        }
        return;
      case 'interlude':
        this.t += dt;
        this.since += dt;
        // The chapter was just built: its hero is only placed on screen by the next rendered frame, so measure in the
        // first moments (and again after a resize) rather than at showInterlude().
        if (this.since < 0.6 || window.innerWidth !== this.measuredW || window.innerHeight !== this.measuredH) this.measureHero();
        if (this.heroFound && this.since >= this.heroInAt) this.root.classList.add('hero-in');
        if (this.fresh && !this.apertureOpened && this.t >= FRESH_DARK) this.openAperture(false);
        if (!this.revealDone) {
          this.renderHead();
          if (this.t >= this.promptAt) this.showBeginPrompt();
        }
        return;
      case 'begin':
        this.t += dt;
        if (this.reduced && !this.rmSwapped && this.t >= RM_BEGIN_SWAP) {
          this.rmSwapped = true;
          this.setCanvas('rm-in');
        }
        return;
      default: {
        const never: never = this.state;
        return never;
      }
    }
  }

  // ---- helpers -----------------------------------------------------------------------------------------------------

  private measureHero(): void {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const p = this.heroLocator?.() ?? null;
    this.measuredW = W;
    this.measuredH = H;
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > W || p.y < 0 || p.y > H) return;
    this.heroFound = true;
    const s = this.canvas.style;
    s.setProperty('--pass-hx', `${p.x.toFixed(1)}px`);
    s.setProperty('--pass-hy', `${p.y.toFixed(1)}px`);
  }

  private resetAll(): void {
    this.t = 0;
    this.lit = false;
    this.glided = false;
    this.textRunning = false;
    this.textT = 0;
    this.closure = null;
    const r = this.root;
    this.snap(() => {
      r.classList.remove('collapsing', 'lit', 'q-on', 'instant', 'has-epi', 'hero-in');
      for (const n of r.querySelectorAll('.on')) n.classList.remove('on');
      this.point.style.removeProperty('--pdx');
      this.point.style.removeProperty('--pdy');
    });
    this.teleText.textContent = '';
    this.teleDith.textContent = '';
    this.epiSrc.textContent = '';
    this.mirror.textContent = '';
  }

  /** Apply DOM changes with every transition / animation in the passage suppressed (no tweening into them). */
  private snap(fn: () => void): void {
    this.root.classList.add('pass-snap');
    fn();
    void this.root.offsetWidth;
    this.root.classList.remove('pass-snap');
  }

  /**
   * Set the canvas's passage mode (`data-pass`, styled in style.css) and its custom properties; null clears every
   * trace (attribute and inline properties) so the game renders untouched.
   */
  private setCanvas(mode: string | null, vars: Record<string, string> = {}, instant = false): void {
    const c = this.canvas;
    const s = c.style;
    if (mode === null) for (const p of CANVAS_VARS) s.removeProperty(p);
    for (const [k, v] of Object.entries(vars)) s.setProperty(k, v);
    if (mode === null || instant) s.transition = 'none';
    if (mode === null) delete c.dataset.pass;
    else c.dataset.pass = mode;
    if (mode === null || instant) {
      void c.offsetWidth;
      s.removeProperty('transition');
    }
  }
}

function focus(p: ScreenPoint | null, W: number, H: number): ScreenPoint {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return { x: W / 2, y: H / 2 };
  return {
    x: Math.max(W * 0.06, Math.min(W * 0.94, p.x)),
    y: Math.max(H * 0.08, Math.min(H * 0.92, p.y))
  };
}
