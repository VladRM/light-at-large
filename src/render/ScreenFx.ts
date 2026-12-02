import type { ScreenImpulses } from './types';

/**
 * The renderer's screen-wide impulse state: `flash` feeds the post pipeline, `shake` and `fovKick` the camera rig.
 * SceneManager decays flash / shake once per frame; the camera rig decays the FOV kick.
 */
export class ScreenFx implements ScreenImpulses {
  public flash = 0;
  public shake = 0;
  public fovKick = 0;

  public triggerFlash(amount = 0.85): void {
    this.flash = Math.max(this.flash, amount);
  }

  public addShake(amount: number): void {
    this.shake = Math.min(0.8, this.shake + amount);
  }

  public kickFov(amount: number): void {
    this.fovKick = Math.max(this.fovKick, amount);
  }
}
