/** DEV-only fixed DOM readout (top-left, under the HUD bar). Pure text; never takes pointer input. */
export class DebugPanel {
  private readonly el: HTMLPreElement;
  private readonly badge: HTMLDivElement;

  constructor() {
    this.el = document.createElement('pre');
    this.el.id = 'lal-debug-panel';
    this.el.hidden = true;
    this.badge = document.createElement('div');
    this.badge.id = 'lal-debug-badge';
    this.badge.hidden = true;
    document.body.append(this.el, this.badge);
  }

  public get visible(): boolean {
    return !this.el.hidden;
  }

  public set visible(v: boolean) {
    this.el.hidden = !v;
  }

  public setText(text: string): void {
    if (!this.el.hidden && this.el.textContent !== text) this.el.textContent = text;
  }

  /** Small always-on tag for a non-default time state (paused / slowed) when it would otherwise be invisible. */
  public setBadge(text: string | null): void {
    this.badge.hidden = text === null;
    if (text !== null && this.badge.textContent !== text) this.badge.textContent = text;
  }

  public dispose(): void {
    this.el.remove();
    this.badge.remove();
  }
}
