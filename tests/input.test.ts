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

  it('tracks secondary touch holds continuously across frames alongside canvas touchstart/touchend', () => {
    const input = new InputManager(fakeCanvas as unknown as HTMLCanvasElement);

    // Left thumb starts holding mobile SHIFT (e.g. Ch V Photon Frame).
    input.setSecondaryTouchCount(1, true);
    expect(input.consume()).toMatchObject({
      secondaryPressed: true,
      secondaryHeld: true,
      primaryPressed: false,
      primaryHeld: false
    });

    // Multi-frame hold keeps secondaryHeld true.
    for (let i = 0; i < 10; i++) {
      expect(input.consume()).toMatchObject({
        secondaryPressed: false,
        secondaryHeld: true
      });
    }

    // Right thumb taps and holds canvas while SHIFT remains held.
    fakeCanvas.dispatch('touchstart', { targetTouches: [{ identifier: 2 }] });
    expect(input.consume()).toMatchObject({
      primaryPressed: true,
      primaryHeld: true,
      secondaryPressed: false,
      secondaryHeld: true
    });

    // Right thumb releases canvas; SHIFT remains held.
    fakeCanvas.dispatch('touchend', { targetTouches: [] });
    expect(input.consume()).toMatchObject({
      primaryPressed: false,
      primaryHeld: false,
      secondaryPressed: false,
      secondaryHeld: true
    });

    // Left thumb releases SHIFT.
    input.setSecondaryTouchCount(0, false);
    expect(input.consume()).toMatchObject({
      primaryHeld: false,
      secondaryPressed: false,
      secondaryHeld: false
    });
  });

  it('ignores touch pointer events on pointer listeners while keeping mouse support', () => {
    const input = new InputManager(fakeCanvas as unknown as HTMLCanvasElement);

    // Touch pointer events are ignored (native TouchEvent handles touch without pointercancel drops).
    fakeCanvas.dispatch('pointerdown', { pointerType: 'touch', pointerId: 10, button: 0 });
    expect(input.consume()).toMatchObject({ primaryPressed: false, primaryHeld: false });

    // Mouse primary/secondary pointer events still work normally.
    fakeCanvas.dispatch('pointerdown', { pointerType: 'mouse', pointerId: 1, button: 0 });
    expect(input.consume()).toMatchObject({ primaryPressed: true, primaryHeld: true });
    fakeWindow.dispatch('pointerup', { pointerType: 'mouse', pointerId: 1, button: 0 });
    expect(input.consume()).toMatchObject({ primaryHeld: false });

    input.pressSecondaryButton(2);
    expect(input.consume()).toMatchObject({ secondaryPressed: true, secondaryHeld: true });
    input.releaseSecondaryButton(2);
    expect(input.consume()).toMatchObject({ secondaryHeld: false });
  });

  it('clears touch and pointer held states on releaseAllSecondaryButton, blur, and pagehide', () => {
    const input = new InputManager(fakeCanvas as unknown as HTMLCanvasElement);

    input.setSecondaryTouchCount(1, true);
    input.pressSecondaryButton(3);
    expect(input.consume().secondaryHeld).toBe(true);

    input.releaseAllSecondaryButton();
    expect(input.consume().secondaryHeld).toBe(false);

    input.setSecondaryTouchCount(1, true);
    fakeCanvas.dispatch('touchstart', { targetTouches: [{ identifier: 5 }] });
    expect(input.consume()).toMatchObject({ primaryHeld: true, secondaryHeld: true });

    fakeWindow.dispatch('blur');
    expect(input.consume()).toMatchObject({ primaryHeld: false, secondaryHeld: false });

    input.setSecondaryTouchCount(1, true);
    fakeCanvas.dispatch('touchstart', { targetTouches: [{ identifier: 6 }] });
    expect(input.consume()).toMatchObject({ primaryHeld: true, secondaryHeld: true });

    fakeWindow.dispatch('pagehide');
    expect(input.consume()).toMatchObject({ primaryHeld: false, secondaryHeld: false });
  });
});
