export interface FrameInput {
  primaryHeld: boolean;
  primaryPressed: boolean;
  secondaryHeld: boolean;
  secondaryPressed: boolean;
  laneLeftPressed: boolean;
  laneRightPressed: boolean;
  dropCheckpointPressed: boolean;
  removeCheckpointPressed: boolean;
  togglePracticePressed: boolean;
  restartPressed: boolean;
  menuPressed: boolean;
}

/** Keys the game handles; they are preventDefault-ed (no page scroll / button activation) unless typing. */
/** Keys whose default action (page scroll) the game suppresses. */
const SCROLL_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const GAME_KEYS = new Set([
  'Space',
  'Enter',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyE',
  'ShiftLeft',
  'ShiftRight',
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
  private laneLeft = false;
  private laneRight = false;
  private dropCp = false;
  private removeCp = false;
  private togglePractice = false;
  private restart = false;
  private menu = false;

  private keys = new Set<string>();
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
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

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') {
      this.primaryHeld = true;
      if (!repeat) this.primaryPressed = true;
    } else if (
      code === 'ShiftLeft' ||
      code === 'ShiftRight' ||
      code === 'KeyE' ||
      code === 'KeyS' ||
      code === 'ArrowDown'
    ) {
      this.secondaryHeld = true;
      if (!repeat) this.secondaryPressed = true;
    } else if (code === 'KeyA' || code === 'ArrowLeft') {
      if (!repeat) this.laneLeft = true;
    } else if (code === 'KeyD' || code === 'ArrowRight') {
      if (!repeat) this.laneRight = true;
    } else if (code === 'KeyC') {
      if (!repeat) this.dropCp = true;
    } else if (code === 'KeyX') {
      if (!repeat) this.removeCp = true;
    } else if (code === 'KeyP') {
      if (!repeat) this.togglePractice = true;
    } else if (code === 'KeyR') {
      if (!repeat) this.restart = true;
    } else if (code === 'Escape') {
      if (!repeat) this.menu = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.delete(code);

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') {
      this.primaryHeld =
        this.keys.has('Space') ||
        this.keys.has('ArrowUp') ||
        this.keys.has('KeyW') ||
        this.keys.has('Enter');
    } else if (
      code === 'ShiftLeft' ||
      code === 'ShiftRight' ||
      code === 'KeyE' ||
      code === 'KeyS' ||
      code === 'ArrowDown'
    ) {
      this.secondaryHeld =
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.keys.has('KeyE') ||
        this.keys.has('KeyS') ||
        this.keys.has('ArrowDown');
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button === 2) {
      this.secondaryHeld = true;
      this.secondaryPressed = true;
    } else if (e.button === 0) {
      this.primaryHeld = true;
      this.primaryPressed = true;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button === 2) this.secondaryHeld = false;
    else if (e.button === 0) this.primaryHeld = false;
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.primaryHeld = false;
    this.secondaryHeld = false;
  };

  public consume(): FrameInput {
    const out: FrameInput = {
      primaryHeld: this.primaryHeld,
      primaryPressed: this.primaryPressed,
      secondaryHeld: this.secondaryHeld,
      secondaryPressed: this.secondaryPressed,
      laneLeftPressed: this.laneLeft,
      laneRightPressed: this.laneRight,
      dropCheckpointPressed: this.dropCp,
      removeCheckpointPressed: this.removeCp,
      togglePracticePressed: this.togglePractice,
      restartPressed: this.restart,
      menuPressed: this.menu
    };
    this.primaryPressed = false;
    this.secondaryPressed = false;
    this.laneLeft = false;
    this.laneRight = false;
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

  public clearQueues(): void {
    this.primaryPressed = false;
    this.secondaryPressed = false;
    this.laneLeft = false;
    this.laneRight = false;
  }
}
