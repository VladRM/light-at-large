import type { ChapterFeatures, EraId, GateKind, HeroState, SimEvent } from '../core/types';
import { assertNever } from '../core/util';
import type { ItemVisual } from './items/types';
import type { ParticleSystem } from './ParticleSystem';
import type { PulseFx } from './PulseFx';
import { CYAN, ERA_THEMES, GATE_COLORS, GOLD, WHITE } from './theme';
import type { CollapseWho, ScreenImpulses } from './types';

/** What EventFx drives. */
export interface EventFxDeps {
  readonly particles: ParticleSystem;
  readonly pulses: Pick<PulseFx, 'spawnWave'>;
  readonly screen: ScreenImpulses;
  /** The shared portal-pass FX of a gate's doorway (PortalFx). */
  readonly portals: {
    passFx(v: ItemVisual, hero: Readonly<HeroState> | undefined, mirrorChapter: boolean): void;
  };
}

/** Sim event -> render FX dispatch (particles, wave pulses, flash / shake, portal passes). */
export class EventFx {
  /** Who collapsed last (the survivor stays visible while the other fractures); cleared while the hero lives. */
  public collapseWho: CollapseWho = null;
  private deps: EventFxDeps;
  private visuals: readonly ItemVisual[] = [];
  private features: ChapterFeatures | null = null;

  constructor(deps: EventFxDeps) {
    this.deps = deps;
  }

  /** The built chapter's item visuals (gate / iris lookups) and its gameplay features. */
  public setChapter(visuals: readonly ItemVisual[], features: ChapterFeatures): void {
    this.visuals = visuals;
    this.features = features;
  }

  /** `time`: the renderer's animation clock of the last frame (iris pass flares start from it). */
  public process(events: SimEvent[], visualEra: EraId, time: number, hero?: Readonly<HeroState>): void {
    const { particles, pulses, screen } = this.deps;
    const theme = ERA_THEMES[visualEra];
    for (const ev of events) {
      const z = ev.z ?? 0;
      switch (ev.type) {
        case 'jump':
          if (visualEra >= 2) particles.burst(ev.x + 0.4, ev.y + 0.1, z, 7, theme.palette.accent, 4.5, 0.14, 0.35);
          break;
        case 'relay':
          particles.burst(ev.x + 0.5, ev.y + 0.5, z, 14, 0x38f2ff, 7.0, 0.18, 0.45);
          screen.addShake(0.12);
          break;
        case 'qualia':
          // Twin pickups (detail 'twin') arrive in world space under the glass: rose-gold sparks.
          particles.burst(ev.x, ev.y, z, 24, ev.detail === 'twin' ? 0xffc0a0 : 0xffd700, 8.5, 0.2, 0.55);
          break;
        case 'gate':
          this.gateEventFx(ev, z, hero);
          break;
        case 'iris_pass':
          // The light enters the eye: the aperture blooms (RetinaAperture flare) and a warm spray of light follows.
          for (const v of this.visuals) {
            if (v.iris && Math.abs(v.item.x + v.item.w - ev.x) < 0.05) v.iris.triggerPass(time);
          }
          particles.burst(ev.x, ev.y, z, 34, 0xffe2a8, 9.5, 0.2, 0.75);
          particles.burst(ev.x, ev.y, z, 14, 0xf4a08c, 7.0, 0.16, 0.6);
          break;
        case 'twin_jump':
          // Soft rose-gold ripple on the glass where the twin pushes off.
          pulses.spawnWave(ev.x + 0.5, -0.02, z, 0xffa8a0, 'ripple', 0.55, 0.3, 2.4, 0.75, true);
          particles.burst(ev.x + 0.5, -0.15, z, 6, 0xffb8c8, 3.5, 0.11, 0.3);
          break;
        case 'phase_shift': {
          const isRetro = ev.detail === 'retro';
          const col = isRetro ? 0x44ff77 : 0x5ef2ff;
          pulses.spawnWave(ev.x + 0.5, ev.y + 0.5, z, col, 'ripple', 0.45, 0.35, 6.2, 0.88);
          particles.burst(ev.x + 0.5, ev.y + 0.5, z, 20, col, 8.8, 0.18, 0.44);
          particles.burst(ev.x + 0.5, ev.y + 0.5, z, 8, WHITE, 6.5, 0.13, 0.32);
          screen.triggerFlash(0.24);
          screen.addShake(0.12);
          screen.kickFov(2.2);
          break;
        }
        case 'shield_absorb':
          particles.burst(ev.x + 0.5, ev.y + 0.5, z, 22, CYAN, 9.5, 0.22, 0.5);
          screen.addShake(0.35);
          screen.triggerFlash(0.45);
          break;
        case 'collapse': {
          const twin = ev.detail === 'twin';
          const singularity = ev.detail === 'singularity';
          this.collapseWho = singularity ? 'singularity' : twin ? 'twin' : 'hero';
          if (singularity) {
            // Gargantua physically sucks the hero off the track into the Event Horizon — no instant floor explosion!
            for (const v of this.visuals) {
              if (v.singularity) {
                v.singularity.triggerCapture(time);
                const c = v.singularity.centre;
                for (let k = 0; k < 18; k++) {
                  particles.pullSpark(ev.x + 0.5, ev.y + 0.5, z, c.x, c.y, -1.8, k % 2 === 0 ? 0xff9238 : 0xff2842, 0.16, 0.55);
                }
              }
            }
            screen.addShake(0.32);
            screen.kickFov(-3.5);
          } else if (twin) {
            // The Echo Twin fractures exactly like the hero does, in rose-gold (ev.y = twin world bottom).
            particles.burst(ev.x + 0.5, ev.y + 0.5, z, 30, 0xff8fb8, 11.5, 0.22, 0.62);
            particles.burst(ev.x + 0.5, ev.y + 0.5, z, 10, 0xffd27a, 9.0, 0.18, 0.5);
            pulses.spawnWave(ev.x + 0.5, ev.y + 0.5, z, 0xff9ac0, 'collapse_ring', 0.34, 3.0, 0.4, 0.9);
            screen.addShake(0.5);
            screen.triggerFlash(0.4);
          } else {
            particles.burst(ev.x + 0.5, ev.y + 0.5, z, theme.collapse.count, theme.collapse.color, 11.5, 0.22, 0.62);
            screen.addShake(0.5);
            screen.triggerFlash(0.4);
          }
          break;
        }
        case 'trace_contact':
          if (ev.detail === 'release' || ev.detail === 'unlock') {
            particles.burst(ev.x + 0.5, ev.y, z, 32, 0xffdc99, 6.5, 0.4, 0.68);
            pulses.spawnWave(ev.x + 0.5, ev.y, z, 0xffe6be, 'ripple', 0.6, 0.4, 4.5, 0.68);
          }
          pulses.spawnWave(ev.x + 0.5, ev.y, z, theme.palette.accent, 'ripple', 0.34, 0.12, 1.65, 0.66);
          break;
        case 'land':
        case 'capacitor':
          // No render FX (audio / HUD only).
          break;
        case 'lane_switch':
          particles.burst(ev.x + 0.5, ev.y + 0.5, z, 8, CYAN, 5.5, 0.14, 0.24);
          break;
        case 'chrono_enter':
          pulses.spawnWave(ev.x + 0.5, ev.y + 0.5, z, CYAN, 'ripple', 0.48, 0.4, 5.2, 0.72);
          screen.kickFov(-2.5);
          break;
        case 'chrono_release':
          pulses.spawnWave(ev.x + 0.5, ev.y + 0.5, z, 0xb8f8ff, 'collapse_ring', 0.3, 3.6, 0.5, 0.65);
          screen.kickFov(3.8);
          break;
        case 'membrane_shatter': {
          const idx = ev.detail ?? '1';
          const col = idx === '1' ? 0xff5ca8 : idx === '2' ? 0x9b88ff : 0xfff5d6;
          pulses.spawnWave(ev.x + 0.5, ev.y, z, col, 'ripple', 0.95, 0.5, 9.5, 0.95);
          particles.burst(ev.x + 0.5, ev.y, z, 42, col, 13.5, 0.24, 0.95);
          particles.burst(ev.x + 0.5, ev.y, z, 20, WHITE, 10.5, 0.18, 0.75);
          screen.addShake(0.38);
          screen.triggerFlash(0.55);
          screen.kickFov(6.5);
          break;
        }
        case 'singularity_pass':
          for (const v of this.visuals) {
            if (v.singularity && Math.abs(v.item.x + v.item.w * 0.5 - ev.x) < 0.05) v.singularity.triggerPass(time);
          }
          pulses.spawnWave(ev.x, ev.y, z, CYAN, 'ripple', 1.15, 0.6, 12.5, 0.95);
          pulses.spawnWave(ev.x, ev.y, z, GOLD, 'ripple', 0.9, 0.4, 9.0, 0.78);
          particles.burst(ev.x, ev.y, z, 48, 0x78f4ff, 13.5, 0.22, 0.95);
          particles.burst(ev.x, ev.y, z, 24, 0xffd268, 10.5, 0.18, 0.8);
          screen.triggerFlash(0.45);
          screen.kickFov(7.5);
          break;
        case 'surrender_pass':
          pulses.spawnWave(ev.x, ev.y, z, 0x44ff77, 'beam_flash', 0.75, 1.0, 1.0, 0.85);
          particles.burst(ev.x, ev.y, z, 36, 0xfff5d6, 11.0, 0.22, 0.9);
          particles.burst(ev.x, ev.y, z, 18, 0x44ff77, 9.0, 0.16, 0.8);
          screen.triggerFlash(0.62);
          screen.kickFov(5.0);
          break;
        case 'chapter_complete':
          // main.ts drives the exit fly-in (beginPortalExit / releasePortalExit).
          break;
        default:
          assertNever(ev.type, 'processEvents');
      }
    }
  }

  /** Gate pass: the gate's bespoke FX, then the shared portal-pass FX of its doorway. */
  private gateEventFx(ev: SimEvent, z: number, hero: Readonly<HeroState> | undefined): void {
    const { particles, pulses, screen } = this.deps;
    // PhysicsEngine emits gate events with detail = item.gateKind.
    const gk = ev.detail as GateKind | undefined;
    switch (gk) {
      case 'double_slit':
        // Two coherent circular wavefront ripples emerging from the upper and lower slits!
        pulses.spawnWave(ev.x + 0.5, 2.0, z, GATE_COLORS.double_slit, 'ripple', 0.9, 0.25, 5.6, 0.88);
        pulses.spawnWave(ev.x + 0.5, 4.2, z, GOLD, 'ripple', 0.9, 0.25, 5.6, 0.82);
        particles.burst(ev.x + 0.5, ev.y + 0.5, z, 28, GATE_COLORS.double_slit, 9.5, 0.2, 0.58);
        screen.addShake(0.22);
        screen.triggerFlash(0.32);
        break;
      case 'observer_gate': {
        // Photon Detector measurement: bright golden scan flash + contracting wave-collapse ring!
        const col = GATE_COLORS.observer_gate;
        pulses.spawnWave(ev.x + 0.5, 3.2, z, col, 'beam_flash', 0.42, 1.0, 1.0, 0.65);
        pulses.spawnWave(ev.x + 0.5, ev.y + 0.5, z, col, 'collapse_ring', 0.34, 3.4, 0.38, 0.95);
        particles.burst(ev.x + 0.5, ev.y + 0.5, z, 24, col, 8.5, 0.18, 0.5);
        screen.addShake(0.24);
        screen.triggerFlash(0.36);
        break;
      }
      case 'trace_b':
      case 'trace_a': {
        const viaCol = GATE_COLORS[gk];
        pulses.spawnWave(ev.x + 0.5, ev.y + 0.6, z, viaCol, 'ripple', 0.55, 0.3, 3.8, 0.9);
        particles.burst(ev.x + 0.5, ev.y + 0.5, z, 24, viaCol, 8.5, 0.18, 0.52);
        screen.addShake(0.18);
        screen.triggerFlash(0.26);
        break;
      }
      case 'quantum_gravity_on':
      case 'quantum_gravity_off': {
        const qCol = gk === 'quantum_gravity_on' ? CYAN : GOLD;
        pulses.spawnWave(ev.x + 0.5, ev.y + 0.5, z, qCol, 'ripple', 0.72, 0.4, 7.2, 0.92);
        pulses.spawnWave(ev.x + 0.5, ev.y + 0.5, z, 0x44ff77, 'ripple', 0.55, 0.25, 5.2, 0.78);
        particles.burst(ev.x + 0.5, ev.y + 0.5, z, 32, qCol, 10.5, 0.2, 0.65);
        screen.addShake(0.28);
        screen.triggerFlash(0.36);
        screen.kickFov(4.0);
        break;
      }
      case 'invert_y':
      case 'restore_y':
      case 'z_fold':
      case 'z_unfold':
      case 'mirror_sync':
      case 'mirror_end':
      case 'twin_shift':
      case 'overclock':
      case 'normal_clock':
      case 'rift_auto':
      case 'veil_membrane':
      case 'chapter_aperture':
      case undefined:
        particles.burst(ev.x + 0.5, ev.y + 0.5, z, 22, CYAN, 9.0, 0.2, 0.55);
        screen.addShake(0.2);
        screen.triggerFlash(0.28);
        break;
      default:
        assertNever(gk, 'gateEventFx');
    }
    // Shared portal-pass FX on top of the bespoke one: the portal flares and a shockwave crosses its plane.
    for (const v of this.visuals) {
      if (v.portal && v.item.x === ev.x && v.item.gateKind === gk) {
        this.deps.portals.passFx(v, hero, this.features?.mirror ?? false);
        break;
      }
    }
  }
}
