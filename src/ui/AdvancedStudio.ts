import './advancedStudio.css';
import type { EraId, RuntimeSnapshot } from '../core/types';
import { CAMPAIGN, CHAPTER_CATALOG } from '../chapters';
import afterimage from './studio/afterimage.webp';
import pinhole from './studio/pinhole.webp';
import duality from './studio/duality.webp';
import interfaceImage from './studio/interface.webp';
import retina from './studio/retina.webp';
import veil from './studio/veil.webp';
import mindAtLarge from './studio/mind-at-large.webp';
import palimpsest from './studio/palimpsest.webp';

const ERA_ART: Record<EraId, { image: string; preset: string }> = {
  0: { image: afterimage, preset: 'Afterimage' },
  1: { image: pinhole, preset: '1974 CRT' },
  2: { image: duality, preset: '1987 PCB Die' },
  3: { image: interfaceImage, preset: '1998 3D Void' },
  4: { image: retina, preset: '2024 Retina' },
  5: { image: veil, preset: '2038 Cosmos' },
  6: { image: mindAtLarge, preset: '∞ Quantum Rift' },
  7: { image: palimpsest, preset: '2030 Palimpsest' }
};

const chapters = CAMPAIGN.map(id => CHAPTER_CATALOG[id]);

function chapterTitle(era: EraId): string {
  return CHAPTER_CATALOG[era].title.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()).replace(' At ', ' at ');
}

export interface StudioCallbacks {
  onBeginWalk: () => void;
  onSelectChapter: (era: EraId) => void;
  onToggleZen: () => void;
  onTogglePractice: () => void;
  onSetVisualOverride: (era: EraId | null) => void;
  onCloseAdvanced: () => void;
  onReturnTitle: () => void;
}

export class AdvancedStudio {
  private readonly dialog: HTMLDialogElement;
  private readonly more: HTMLDetailsElement;
  private readonly resume: HTMLButtonElement;
  private readonly close: HTMLButtonElement;
  private readonly tabs: HTMLButtonElement[];
  private readonly panels: HTMLElement[];
  private readonly eraButtons = new Map<EraId, HTMLButtonElement>();
  private readonly art: HTMLImageElement;
  private readonly play: HTMLButtonElement;
  private readonly chapterNumber: HTMLElement;
  private readonly chapterBest: HTMLElement;
  private readonly title: HTMLElement;
  private readonly subtitle: HTMLElement;
  private readonly description: HTMLElement;
  private readonly zen: HTMLInputElement;
  private readonly practice: HTMLInputElement;
  private readonly override: HTMLSelectElement;
  private readonly overrideShortcut: HTMLButtonElement;
  private selectedEra: EraId = 1;
  private snapshot: RuntimeSnapshot | null = null;

  constructor(root: HTMLElement, cb: StudioCallbacks) {
    this.dialog = document.createElement('dialog');
    this.dialog.id = 'advanced-overlay';
    this.dialog.className = 'advanced-studio';
    this.dialog.setAttribute('aria-labelledby', 'studio-title');
    this.dialog.innerHTML = `
      <header class="studio-toolbar">
        <h2 id="studio-title">Advanced Studio</h2>
        <div class="studio-tabs" role="tablist" aria-label="Studio sections">
          <button type="button" id="studio-tab-chapters" role="tab" aria-controls="studio-chapters">Chapters</button>
          <button type="button" id="studio-tab-setup" role="tab" aria-controls="studio-setup">Setup</button>
          <button type="button" id="studio-tab-controls" role="tab" aria-controls="studio-controls">Controls</button>
        </div>
        <div class="studio-actions">
          <details class="studio-more">
            <summary aria-label="More actions">···</summary>
            <div class="studio-more-actions">
              <button type="button" id="btn-adv-walk">Restart Walk</button>
              <button type="button" id="btn-adv-title">Return to title</button>
            </div>
          </details>
          <button type="button" class="studio-resume" id="btn-adv-resume" hidden>Resume</button>
          <button type="button" class="studio-close" id="btn-adv-close" aria-label="Close Advanced Studio">×</button>
        </div>
      </header>
      <div class="studio-content">
        <section id="studio-chapters" role="tabpanel" aria-labelledby="studio-tab-chapters">
          <div class="studio-years" role="group" aria-label="Chapters in campaign order"></div>
          <article class="studio-chapter" aria-labelledby="studio-chapter-title">
            <div class="studio-art">
              <img alt="" width="900" height="404">
              <button type="button" class="studio-play" id="btn-adv-play" aria-label="Play chapter"></button>
            </div>
            <div class="studio-caption" aria-live="polite">
              <p class="studio-meta"><span id="studio-chapter-number"></span><span id="studio-chapter-best"></span></p>
              <h3 id="studio-chapter-title"></h3>
              <p class="studio-subtitle"></p>
              <p class="studio-description"></p>
              <button type="button" class="studio-override-shortcut" hidden></button>
            </div>
          </article>
        </section>
        <section id="studio-setup" class="studio-settings" role="tabpanel" aria-labelledby="studio-tab-setup" hidden>
          <fieldset>
            <legend>Assists</legend>
            <label class="studio-setting">
              <span>Zen Shield <small>Absorbs up to three hits.</small></span>
              <input type="checkbox" id="studio-zen" role="switch">
            </label>
            <label class="studio-setting">
              <span>Practice Checkpoints <small>Retry from checkpoints.</small></span>
              <input type="checkbox" id="studio-practice" role="switch">
            </label>
          </fieldset>
          <fieldset>
            <legend>Reality Override</legend>
            <label class="studio-select-label" for="studio-override">Gameplay visuals and sound</label>
            <select id="studio-override">
              <option value="">Native era</option>
              ${chapters.filter(({ id }) => id !== 0).map(({ id }) => `<option value="${id}">${ERA_ART[id].preset}</option>`).join('')}
            </select>
          </fieldset>
        </section>
        <section id="studio-controls" class="studio-settings" role="tabpanel" aria-labelledby="studio-tab-controls" tabindex="0" hidden>
          <dl class="studio-bindings">
            <div><dt>Jump, tap a relay, or hold to rise in wave form</dt><dd><kbd>Space</kbd><kbd>Click</kbd></dd></div>
            <div><dt>Tap to switch lanes in The Interface</dt><dd><kbd>Shift</kbd><kbd>Right-click</kbd></dd></div>
            <div><dt>Tap to let go in The Palimpsest</dt><dd><kbd>Shift</kbd><kbd>Right-click</kbd></dd></div>
            <div><dt>Hold to freeze the Veil’s clock</dt><dd><kbd>Shift</kbd><kbd>Right-click</kbd></dd></div>
            <div><dt>Tap to switch phases and reverse your fall in Mind at Large</dt><dd><kbd>Shift</kbd><kbd>Right-click</kbd></dd></div>
            <div><dt>Toggle practice</dt><dd><kbd>P</kbd></dd></div>
            <div><dt>Place or remove a checkpoint</dt><dd><kbd>C</kbd><kbd>X</kbd></dd></div>
            <div><dt>Restart chapter</dt><dd><kbd>R</kbd></dd></div>
            <div><dt>Open or close Advanced Studio</dt><dd><kbd>Esc</kbd></dd></div>
          </dl>
        </section>
      </div>
    `;

    this.more = this.dialog.querySelector('.studio-more')!;
    this.resume = this.dialog.querySelector('#btn-adv-resume')!;
    this.close = this.dialog.querySelector('#btn-adv-close')!;
    this.tabs = Array.from(this.dialog.querySelectorAll('[role="tab"]'));
    this.panels = Array.from(this.dialog.querySelectorAll('[role="tabpanel"]'));
    this.art = this.dialog.querySelector('.studio-art img')!;
    this.play = this.dialog.querySelector('#btn-adv-play')!;
    this.chapterNumber = this.dialog.querySelector('#studio-chapter-number')!;
    this.chapterBest = this.dialog.querySelector('#studio-chapter-best')!;
    this.title = this.dialog.querySelector('#studio-chapter-title')!;
    this.subtitle = this.dialog.querySelector('.studio-subtitle')!;
    this.description = this.dialog.querySelector('.studio-description')!;
    this.zen = this.dialog.querySelector('#studio-zen')!;
    this.practice = this.dialog.querySelector('#studio-practice')!;
    this.override = this.dialog.querySelector('#studio-override')!;
    this.overrideShortcut = this.dialog.querySelector('.studio-override-shortcut')!;

    const years = this.dialog.querySelector('.studio-years')!;
    for (const { id, year, chapterNum } of chapters) {
      const button = document.createElement('button');
      button.type = 'button';
      const number = document.createElement('span');
      number.className = 'studio-chapter-numeral';
      number.textContent = chapterNum.replace(/^CHAPTER /i, '');
      button.append(number, year);
      button.setAttribute('aria-label', `${chapterNum} · ${chapterTitle(id)} · ${year}`);
      button.addEventListener('click', () => this.selectEra(id));
      this.eraButtons.set(id, button);
      years.appendChild(button);
    }

    this.tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => this.selectTab(index));
      tab.addEventListener('keydown', (event) => {
        const last = this.tabs.length - 1;
        const next: Record<string, number> = {
          ArrowLeft: index === 0 ? last : index - 1,
          ArrowRight: index === last ? 0 : index + 1,
          Home: 0,
          End: last
        };
        if (!Object.hasOwn(next, event.key)) return;
        event.preventDefault();
        this.selectTab(next[event.key]);
        this.tabs[next[event.key]].focus();
      });
    });

    this.play.addEventListener('click', () => cb.onSelectChapter(this.selectedEra));
    this.zen.addEventListener('change', cb.onToggleZen);
    this.practice.addEventListener('change', cb.onTogglePractice);
    this.override.addEventListener('change', () => cb.onSetVisualOverride(this.override.value ? Number(this.override.value) as EraId : null));
    this.overrideShortcut.addEventListener('click', () => {
      this.selectTab(1);
      this.override.focus();
    });
    this.resume.addEventListener('click', cb.onCloseAdvanced);
    this.close.addEventListener('click', cb.onCloseAdvanced);
    this.dialog.querySelector('#btn-adv-walk')!.addEventListener('click', cb.onBeginWalk);
    this.dialog.querySelector('#btn-adv-title')!.addEventListener('click', cb.onReturnTitle);
    this.dialog.addEventListener('click', (event) => {
      if (event.target instanceof Node && !this.more.contains(event.target)) this.more.open = false;
    });
    this.dialog.addEventListener('keydown', (event) => {
      // The dialog owns keyboard input. Native controls still receive their default actions.
      event.stopPropagation();
      if (event.key === 'Escape' && this.more.open) {
        event.preventDefault();
        this.more.open = false;
        this.more.querySelector('summary')!.focus();
      }
    });
    this.dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      cb.onCloseAdvanced();
    });

    this.selectTab(0);
    root.appendChild(this.dialog);
  }

  public setVisible(visible: boolean, canResume: boolean, era: EraId): void {
    if (!visible) {
      if (!this.dialog.open) return;
      const wasResumable = !this.resume.hidden;
      this.more.open = false;
      this.dialog.close();
      // The restored HUD button would intercept the player's next Space / Enter.
      if (wasResumable && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      return;
    }

    this.resume.hidden = !canResume;
    this.close.hidden = canResume;
    if (this.dialog.open) return;
    this.selectEra(era);
    this.selectTab(0);
    this.dialog.showModal();
    this.tabs[0].focus({ preventScroll: true });
  }

  public update(snapshot: RuntimeSnapshot): void {
    this.snapshot = snapshot;
    if (this.dialog.open) this.updateStatus();
  }

  private selectTab(index: number): void {
    this.tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      this.panels[i].hidden = i !== index;
    });
    this.dialog.querySelector('.studio-content')!.scrollTop = 0;
  }

  private selectEra(era: EraId): void {
    this.selectedEra = era;
    const chapter = CHAPTER_CATALOG[era];
    const title = chapterTitle(era);
    this.dialog.style.setProperty('--studio-era', chapter.accentHex);
    this.art.src = ERA_ART[era].image;
    this.play.setAttribute('aria-label', `Play ${title}`);
    this.chapterNumber.textContent = chapter.chapterNum;
    this.title.textContent = title;
    this.subtitle.textContent = chapter.subtitle;
    this.description.textContent = chapter.tagline;
    this.eraButtons.forEach((button, id) => button.setAttribute('aria-pressed', String(id === era)));
    this.updateStatus();
  }

  private updateStatus(): void {
    const snapshot = this.snapshot;
    const best = Math.round((snapshot?.bestProgress[this.selectedEra] ?? 0) * 100);
    const bestLabel = best >= 100 ? 'Clear' : `Best ${best}%`;
    if (this.chapterBest.textContent !== bestLabel) this.chapterBest.textContent = bestLabel;
    this.zen.checked = snapshot?.zenMode ?? false;
    this.practice.checked = snapshot?.practiceMode ?? false;

    const override = snapshot?.visualOverride ?? null;
    const value = override === null ? '' : String(override);
    if (this.override.value !== value) this.override.value = value;
    this.overrideShortcut.hidden = override === null;
    if (override !== null) {
      const label = `Override · ${ERA_ART[override].preset}`;
      if (this.overrideShortcut.textContent !== label) this.overrideShortcut.textContent = label;
    }
  }
}
