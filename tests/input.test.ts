import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { InputManager } from '../src/core/InputManager';

class FakeEventTarget {
  private listeners = new Map<string, Set<(e: unknown) => void>>();

  public addEventListener(type: string, fn: (e: unknown) => void): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn);
  }

  public removeEventListener(type: string, fn: (e: unknown) => void): void {
    this.listeners.get(type)?.delete(fn);
  }

  public dispatch(type: string, event: Record<string, unknown> = {}): void {
    const evt = { preventDefault: () => {}, ...event };
    for (const fn of this.listeners.get(type) ?? []) {
      fn(evt);
    }
  }
}

describe('InputManager multi-touch and mobile secondary button', () => {
  let fakeWindow: FakeEventTarget;
  let fakeCanvas: FakeEventTarget;
  let originalWindow: unknown;

  beforeEach(() => {
    originalWindow = (globalThis as { window?: unknown }).window;
    fakeWindow = new FakeEventTarget();
    fakeCanvas = new FakeEventTarget();
    (globalThis as { window: unknown }).window = fakeWindow;
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = originalWindow;
    }
  });

  it('tracks secondary press and hold per pointerId until released', () => {
    const input = new InputManager(fakeCanvas as unknown as HTMLCanvasElement);

    input.pressSecondaryButton(1);
    const first = input.consume();
    expect(first.secondaryPressed).toBe(true);
    expect(first.secondaryHeld).toBe(true);

    // Subsequent frames keep secondaryHeld true with secondaryPressed false.
    const second = input.consume();
    expect(second.secondaryPressed).toBe(false);
    expect(second.secondaryHeld).toBe(true);

    // Releasing an unrelated pointerId does not drop pointer 1.
    input.releaseSecondaryButton(99);
    expect(input.consume().secondaryHeld).toBe(true);

    input.releaseSecondaryButton(1);
    const afterRelease = input.consume();
    expect(afterRelease.secondaryPressed).toBe(false);
    expect(afterRelease.secondaryHeld).toBe(false);
  });

  it('keeps secondaryHeld active during simultaneous canvas primary tap and release', () => {
    const input = new InputManager(fakeCanvas as unknown as HTMLCanvasElement);

    // Left thumb holds SHIFT button.
    input.pressSecondaryButton(1);
    expect(input.consume()).toMatchObject({ secondaryPressed: true, secondaryHeld: true, primaryHeld: false });

    // Right thumb taps and holds canvas while SHIFT remains held.
    fakeCanvas.dispatch('pointerdown', { pointerId: 2, button: 0 });
    expect(input.consume()).toMatchObject({
      primaryPressed: true,
      primaryHeld: true,
      secondaryPressed: false,
      secondaryHeld: true
    });

    // Right thumb releases canvas (bubbles to window); SHIFT stays held.
    fakeWindow.dispatch('pointerup', { pointerId: 2, button: 0 });
    expect(input.consume()).toMatchObject({
      primaryPressed: false,
      primaryHeld: false,
      secondaryPressed: false,
      secondaryHeld: true
    });

    // Canvas pointercancel also clears primary pointer without affecting SHIFT.
    fakeCanvas.dispatch('pointerdown', { pointerId: 3, button: 0 });
    expect(input.consume()).toMatchObject({ primaryHeld: true, secondaryHeld: true });
    fakeCanvas.dispatch('pointercancel', { pointerId: 3, button: 0 });
    expect(input.consume()).toMatchObject({ primaryHeld: false, secondaryHeld: true });

    // Left thumb releases SHIFT.
    input.releaseSecondaryButton(1);
    expect(input.consume()).toMatchObject({ primaryHeld: false, secondaryHeld: false });
  });

  it('clears all held pointer states on releaseAllSecondaryButton and window blur', () => {
    const input = new InputManager(fakeCanvas as unknown as HTMLCanvasElement);

    input.pressSecondaryButton(1);
    input.pressSecondaryButton(3);
    expect(input.consume().secondaryHeld).toBe(true);

    input.releaseAllSecondaryButton();
    expect(input.consume().secondaryHeld).toBe(false);

    input.pressSecondaryButton(4);
    fakeCanvas.dispatch('pointerdown', { pointerId: 5, button: 0 });
    expect(input.consume()).toMatchObject({ primaryHeld: true, secondaryHeld: true });

    fakeWindow.dispatch('blur');
    expect(input.consume()).toMatchObject({ primaryHeld: false, secondaryHeld: false });
  });
});
