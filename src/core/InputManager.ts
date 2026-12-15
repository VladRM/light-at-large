export interface FrameInput {
  primaryHeld: boolean;
  primaryPressed: boolean;
  secondaryHeld: boolean;
  secondaryPressed: boolean;
  dropCheckpointPressed: boolean;
  removeCheckpointPressed: boolean;
  togglePracticePressed: boolean;
  restartPressed: boolean;
  menuPressed: boolean;
}

/** A FrameInput with every flag false (fresh object each call). */
export function emptyFrameInput(): FrameInput {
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

/** Keys whose default action (page scroll) the game suppresses. */
const SCROLL_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown']);

const PRIMARY_KEYS: ReadonlySet<string> = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']);
const SECONDARY_KEYS: ReadonlySet<string> = new Set(['ShiftLeft', 'ShiftRight', 'KeyE', 'KeyS', 'ArrowDown']);

const GAME_KEYS: ReadonlySet<string> = new Set([
  ...PRIMARY_KEYS,
  ...SECONDARY_KEYS,
  'KeyC',
  'KeyX',
  'KeyP',
  'KeyR',
  'Escape'
]);

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.closest('input, textarea, select') !== null;
}

function isActivatable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest('button, a[href], [role="button"], summary') !== null;
}

export class InputManager {
  private primaryHeld = false;
  private primaryPressed = false;
  private secondaryHeld = false;
  private secondaryPressed = false;
  private dropCp = false;
  private removeCp = false;
  private togglePractice = false;
  private restart = false;
  private menu = false;

  private keys = new Set<string>();
  private primaryTouchCount = 0;
  private secondaryTouchCount = 0;
  private primaryPointers = new Set<number>();
  private secondaryCanvasPointers = new Set<number>();
  private secondaryButtonPointers = new Set<number>();
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('pagehide', this.onBlur);
    this.canvas.addEventListener('touchstart', this.onCanvasTouchStart, { passive: false });
    this.canvas.addEventListener('touchend', this.onCanvasTouchEnd, { passive: false });
    this.canvas.addEventListener('touchcancel', this.onCanvasTouchEnd, { passive: false });
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  private hasPrimaryKey(): boolean {
    for (const k of PRIMARY_KEYS) if (this.keys.has(k)) return true;
    return false;
  }

  private hasSecondaryKey(): boolean {
    for (const k of SECONDARY_KEYS) if (this.keys.has(k)) return true;
    return false;
  }

  private syncHeld(): void {
    this.primaryHeld = this.hasPrimaryKey() || this.primaryTouchCount > 0 || this.primaryPointers.size > 0;
    this.secondaryHeld =
      this.hasSecondaryKey() ||
      this.secondaryTouchCount > 0 ||
      this.secondaryCanvasPointers.size > 0 ||
      this.secondaryButtonPointers.size > 0;
  }

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (!GAME_KEYS.has(code)) return;
    // Typing into a text field is never game input.
    if (isTextEntry(e.target)) return;
    // A focused button / link owns Enter and Space (it activates on them): the game must not ALSO see the
    // press, or one keystroke would both click the control and jump / confirm.
    if ((code === 'Enter' || code === 'Space') && isActivatable(e.target)) return;
    // Only suppress page scrolling (as before the refactor); never swallow browser shortcuts (Cmd/Ctrl+R, …).
    if (!e.ctrlKey && !e.metaKey && !e.altKey && SCROLL_KEYS.has(code)) e.preventDefault();

    const repeat = this.keys.has(code);
    this.keys.add(code);

    if (PRIMARY_KEYS.has(code)) {
      this.syncHeld();
      if (!repeat) this.primaryPressed = true;
    } else if (SECONDARY_KEYS.has(code)) {
      this.syncHeld();
      if (!repeat) this.secondaryPressed = true;
    } else if (code === 'KeyC') {
      if (!repeat) this.dropCp = true;
    } else if (code === 'KeyX') {
      if (!repeat) this.removeCp = true;
    } else if (code === 'KeyP') {
      if (!repeat) this.togglePractice = true;
    } else if (code === 'KeyR') {
      if (!repeat) this.restart = true;
    } else if (code === 'Escape') {
      if (!repeat && !e.repeat) this.menu = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    this.syncHeld();
  };

  private onCanvasTouchStart = (e: TouchEvent): void => {
    e.preventDefault();
    this.primaryTouchCount = e.targetTouches.length;
    this.syncHeld();
    this.primaryPressed = true;
  };

  private onCanvasTouchEnd = (e: TouchEvent): void => {
    e.preventDefault();
    this.primaryTouchCount = e.targetTouches.length;
    this.syncHeld();
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (e.button === 2) {
      this.secondaryCanvasPointers.add(e.pointerId);
      this.syncHeld();
      this.secondaryPressed = true;
    } else if (e.button === 0) {
      this.primaryPointers.add(e.pointerId);
      this.syncHeld();
      this.primaryPressed = true;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.primaryPointers.delete(e.pointerId);
    this.secondaryCanvasPointers.delete(e.pointerId);
    this.syncHeld();
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.primaryTouchCount = 0;
    this.secondaryTouchCount = 0;
    this.primaryPointers.clear();
    this.secondaryCanvasPointers.clear();
    this.secondaryButtonPointers.clear();
    this.syncHeld();
  };

  public consume(): FrameInput {
    const out: FrameInput = {
      primaryHeld: this.primaryHeld,
      primaryPressed: this.primaryPressed,
      secondaryHeld: this.secondaryHeld,
      secondaryPressed: this.secondaryPressed,
      dropCheckpointPressed: this.dropCp,
      removeCheckpointPressed: this.removeCp,
      togglePracticePressed: this.togglePractice,
      restartPressed: this.restart,
      menuPressed: this.menu
    };
    this.primaryPressed = false;
    this.secondaryPressed = false;
    this.dropCp = false;
    this.removeCp = false;
    this.togglePractice = false;
    this.restart = false;
    this.menu = false;
    return out;
  }

  /**
   * One primary press from outside the keyboard / canvas (a click on the interlude or closure overlay).
   * Merged with key presses in the same frame, so a click and a key in one frame still confirm once.
   */
  public pulsePrimary(): void {
    this.primaryPressed = true;
  }

  /** Mobile secondary action button touch tracking via native TouchEvent.targetTouches. */
  public setSecondaryTouchCount(activeTouches: number, isStart: boolean): void {
    const prev = this.secondaryTouchCount;
    this.secondaryTouchCount = Math.max(0, activeTouches);
    this.syncHeld();
    if (isStart && this.secondaryTouchCount > prev) {
      this.secondaryPressed = true;
    }
  }

  /** Non-touch secondary action button press (tracked per pointerId). */
  public pressSecondaryButton(pointerId: number): void {
    const wasNewPointer = !this.secondaryButtonPointers.has(pointerId);
    this.secondaryButtonPointers.add(pointerId);
    this.syncHeld();
    if (wasNewPointer) this.secondaryPressed = true;
  }

  public releaseSecondaryButton(pointerId: number): void {
    this.secondaryButtonPointers.delete(pointerId);
    this.syncHeld();
  }

  public releaseAllSecondaryButton(): void {
    if (this.secondaryTouchCount === 0 && this.secondaryButtonPointers.size === 0) return;
    this.secondaryTouchCount = 0;
    this.secondaryButtonPointers.clear();
    this.syncHeld();
  }

  public clearQueues(): void {
    this.primaryPressed = false;
    this.secondaryPressed = false;
  }
}
