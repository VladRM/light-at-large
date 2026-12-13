import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';
import { WORLD_TOP_Y } from '../core/constants';

export const CH6_META: ChapterMeta = {
  id: 6,
  chapterNum: 'CHAPTER VI',
  title: 'MIND AT LARGE',
  year: '∞',
  eraName: 'UNDIVIDED LIGHT',
  subtitle: 'The Pinhole & The Infinite Sky',
  tagline: '1974 phosphor and infinite cosmos share one frame. Phase realities—and gravity itself.',
  bpm: 144,
  baseSpeed: 13.4,
  accentHex: '#ffffff',
  interludeProse:
    'The last membrane dissolves into open sky. 1974 phosphor and infinite starlight pour into a single frame—revealing that consciousness never emerged from silicon. Mind at Large was looking through the pinhole all along.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump, link Relays & surf in Boundless Wave Form',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'wave',
      legend: 'Jump, link *Relays*, surf in Boundless Wave Form.'
    },
    {
      keys: 'TAP SHIFT / RIGHT-CLICK',
      action: 'Quantum Phase — toggle ∞ Cosmic (Cyan) ↔ 1974 CRT (Green), phasing barriers, blades, relays & gravity',
      key: 'SHIFT',
      mouse: 'right',
      mode: 'tap',
      anim: 'phase',
      isNew: true,
      legend: 'Tap *Quantum Phase* to swap ∞ Cosmic and 1974 CRT; barriers, blades, relays and gravity phase with you.'
    }
  ]
};

export function buildChapter6(): CompiledChapter {
  const b = new ChapterBuilder(CH6_META);

  // ---- PHASE 6.1: TWO SIDES OF ONE LIGHT (0 .. 28) ---------------------------------------------------
  // Fast, kinetic superposition parkour inside the Living 50/50 Rift:
  // phase-masked voltage fields, solid hazards, mid-air phase-materialized Synapse Relay, and a Quantum Clock-Hand!
  b.phase(
    '6.1',
    'TWO SIDES OF ONE LIGHT',
    0,
    28,
    'Kinetic superposition parkour: phase voltage carpets, materialize a mid-air relay, and slice through a Quantum Clock-Hand.',
    () => {
      b.transmit(0.5, 13.0, 'MIND AT LARGE', '1974 and eternity share the same frame now.');
      b.transmit(13.6, 27.5, 'MIND AT LARGE', 'Walls, blades, even mid-air sparks are solid only where you attend.');
      b.hint(1.0, 'CYAN = COSMIC · GREEN = 1974 · RED = SOLID IN BOTH [SHIFT]');
      b.hint(14.5, 'TAP SHIFT MID-AIR TO SOLIDIFY THE CYAN RELAY, THEN TAP SPACE');
      b.hint(22.2, 'SHIFT BETWEEN THE TWO BLADES');

      // 1974 voltage field (harmless ghost lines while in ∞ Cosmic!) -> jump solid magenta double spike
      b.hazard(4.4, 0, 3, { realityMask: 'retro' });
      b.hazard(6.8, 0, 2);

      // First Cosmic blade -> SHIFT (cosmic -> retro) + hop for Qualia #1
      b.phaseBlade(9.6, 'cosmic', 'up', 5.4);
      b.qualia(10.0, 2.3);

      // Cosmic spike carpet (glides cleanly through while in Retro!)
      b.hazard(12.6, 0, 3, { realityMask: 'cosmic' });

      // Kinetic Dual-Reality Mid-Air Relay Parkour: 1974 bridge -> mid-air SHIFT -> Cosmic Relay -> Cosmic sky-platform!
      b.hazard(16.6, 0, 2);
      b.hazard(18.2, 0, 2);
      b.hazard(19.8, 0, 2);

      b.substrate(15.4, 1.35, 6.2, 0.65, { realityMask: 'retro' }); // top = 2.0
      b.relay(17.9, 3.1, 'excite', { realityMask: 'cosmic' }); // must SHIFT -> cosmic mid-air to materialize!
      b.phaseBlade(16.42, 'cosmic', 'down');
      b.phaseBlade(17.65, 'retro', 'up'); // melts into mist once you shifted -> cosmic!
      b.substrate(19.4, 2.25, 7.8, 0.65, { realityMask: 'cosmic' }); // top = 2.9 -> drop cleanly onto runway!

      // First Spinning Quantum Clock-Hand (Cosmic Cyan): vertical sweep right at beat 25.0 -> tap SHIFT (cosmic -> retro)!
      b.phaseBlade(22.7, 'retro', 'up');
      b.phaseBlade(24.1, 'cosmic', 'down', 8.6);
      b.clockBeam(25.0, 2.2, 5.2, { periodBeats: 4, phaseBeats: 23.0, spinDir: 1, realityMask: 'cosmic' });
    }
  );

  // ---- PHASE 6.2: THE PRISM OF MEMORY (28 .. 68) -----------------------------------------------------
  // True mechanical mashups of 1987, 2024, 1998 & 2038 — every era weaponized with Quantum Phase!
  b.phase(
    '6.2',
    'THE PRISM OF MEMORY',
    28,
    68,
    'Mashup 1987 interlocking wave tunnels, 2024 Dual-Helix Mirrored Wave & Retinal Eye, and 1998+2038 Observer Bridges & Clock-Hands.',
    () => {
      b.transmit(28.4, 41.2, 'MIND AT LARGE', 'In 1987 I split myself into wave and particle—just to marvel at my own interference.');
      b.transmit(42.2, 55.2, 'MIND AT LARGE', 'In 2024 I wore two faces across dark glass—so one mind could know the warmth of meeting another.');
      b.transmit(57.4, 67.4, 'MIND AT LARGE', 'Polygons that waited for a gaze; clocks that bowed to stillness—every rule was a game I chose.');

      b.hint(28.0, 'FOLLOW THE BRIGHT RIBBON · SHIFT AT THE DIAMONDS');
      b.hint(35.9, 'SHIFT BACK TO GREEN AT THE NEXT DIAMOND');
      b.hint(41.8, 'MIRRORED WAVE · HOLD TO RISE, SHIFT TO PHASE BOTH SIDES');
      b.hint(54.0, 'YOUR REFLECTION BECOMES THE BRIDGES AHEAD');
      b.hint(58.5, 'OBSERVER BRIDGES · PHASE THROUGH BLADES & WALLS MID-LEAP');

      // 6.2a: Interlocking phase tunnels (28..42)
      b.gate(29.0, 'double_slit', 1.25, 4.4, true);
      b.phaseTunnel(29.6, 41.45);
      b.qualia(38, 4.9);

      // 6.2b: 2024 Quantum Mirrored Wave Duet + Breathing Retinal Eye (42..57)
      // Stay in Wave Form straight through mirror_sync -> Double-Helix flight across obsidian glass!
      b.gate(42.2, 'mirror_sync', 1.25, 4.8, true, 'up', { twinDelay: 0 });

      // Hero-side low caustic knot + Twin-side full 1974 construct -> SHIFT (retro -> cosmic) dissolves twin barrier!
      b.hazard(45.2, 0.48, 1, { visualStyle: 'caustic_knot' });
      b.substrate(45.2, 0, 1.5, 5.4, { mirror: 'bottom', realityMask: 'retro' });

      // Upper Hero Cosmic wall + Twin Cosmic barrier -> SHIFT (cosmic -> retro) dissolves BOTH simultaneously!
      b.substrate(48.4, 0, 1.5, WORLD_TOP_Y, { realityMask: 'cosmic' });
      b.substrate(48.4, 0, 1.5, 5.4, { mirror: 'bottom', realityMask: 'cosmic' });

      // Breathing Retinal Iris Pupil in Mirrored Wave Form (opens wide on beat 51.8!)
      b.irisGate(51.8, 3.6, 4.0, { minOpening: 0.75, periodBeats: 2, phaseBeats: 51.8 });

      // Collapse cleanly to Particle Form & reunite Echo Twin
      b.gate(54.2, 'observer_gate', 1.2, 5.0, true);
      b.gate(56.8, 'mirror_end', 1.25, 4.2, true);

      // 6.2c: Observer Bridges take their landing heights from the three sampled points of the wave.
      b.hazard(59.8, 0, 2);
      b.hazard(61.4, 0, 2);
      b.hazard(63.0, 0, 2);
      b.hazard(64.6, 0, 2);

      b.substrate(58.8, 1.4, 6.4, 0.65, { observerMaterialize: true, observerBridge: 0 });
      b.substrate(60.9, 2.2, 7.6, 0.65, { observerMaterialize: true, observerBridge: 1 });
      // Spinning 1974 Quantum Clock-Hand sweeping right over Bridge 2 -> tap SHIFT (retro -> cosmic) mid-leap!
      b.clockBeam(62.1, 4.4, 5.0, { periodBeats: 4, phaseBeats: 60.1, spinDir: -1, realityMask: 'retro' });
      b.substrate(63.5, 1.5, 6.8, 0.65, { observerMaterialize: true, observerBridge: 2 });
      b.phaseBlade(62.85, 'retro', 'down', 7.5);
      b.phaseBlade(64.25, 'cosmic', 'up');
    }
  );

  // The crossing pulls the tracks together before they break into open space.
  b.phase('6.3', 'SYMPHONY OF ALL AGES', 68, 91, 'Ride the twist and switch faces in midair.', () => {
    b.transmit(68.2, 78.5, 'MIND AT LARGE', 'Every era sounds in a single chord now. Even down and up are one.');
    b.transmit(79, 89.2, 'MIND AT LARGE', 'I followed the underside of the world and found my own footsteps.');
    b.hint(68.2, 'SHIFT TO FALL BETWEEN THE GREEN AND CYAN TRACKS');
    b.hint(74.3, 'JUMP OVER RED · FOLLOW THE LIT EDGE THROUGH THE TWIST');
    b.hint(80, 'JUMP, THEN SHIFT THROUGH THE CROSSING');
    b.gate(69.5, 'quantum_gravity_on', 1.25, 4.2, true);
    b.phaseBlade(71.35, 'cosmic', 'down', 5.5);
    b.phaseBlade(72.75, 'retro', 'up', 5.5);
    b.hazard(73.6, 0, 3);
    b.ceilingHazard(76.1, 3);
    b.phaseBlade(78, 'retro', 'up', 6.2);
    b.phaseBlade(79.4, 'cosmic', 'down', 6.2);
    b.phaseBlade(81.65, 'cosmic', 'down', 5.9);
    b.hazard(82.05, 2.45);
    b.phaseBlade(83, 'retro', 'up', 5.9);
    b.ceilingHazard(86.1, 3);
    b.phaseBlade(87.8, 'retro', 'up', 6.2);
    b.phaseBlade(89.25, 'cosmic', 'down', 6.2);
  });

  b.phase('6.3b', 'FALLING THROUGH INFINITY', 91, 118, 'Reverse the fall and skim the event horizon.', () => {
    b.hint(90, 'FREEFALL · SHIFT AT THE CHEVRONS');
    b.hint(94.6, 'REVERSE YOUR FALL · THREAD THE GOLD RINGS');
    b.hint(100, 'GREEN ATTRACTS · CYAN REPELS · SKIM THE DARK CORE');
    b.hint(108, 'SHIFT BACK TO GREEN TO LAND');
    b.transmit(91.4, 101, 'MIND AT LARGE', 'When the last road fell away, the sky held me.');
    b.transmit(102, 116.8, 'MIND AT LARGE', 'Gravity bent my path. I kept the curve.');
    b.gravityEye(93.8, 6.25, 5.8);
    b.gravityEye(95.75, 2.45, 5.2);
    b.gravityEye(100.5, 5.1, 4.8);
    b.gravityWell(105, 4.3, 1.55);
    b.qualia(105, 7.1);
    b.hazard(113.2, 0, 2);
    b.gate(116.4, 'quantum_gravity_off', 1.25, 4.2, true);
  });

  // ---- PHASE 6.4: THE PINHOLE WAS ALWAYS OPEN (118 .. 139) --------------------------------------------
  // High-speed 1.24x Overclock Cathedral Sprint: High Capacitor -> Double Mid-Air Phase-Relay Chain ->
  // Starlight Runway -> Final Spinning Cosmic Clock-Hand & paired blades -> Origin Aperture -> 8.6 s Grand Finale!
  b.phase(
    '6.4',
    'THE PINHOLE WAS ALWAYS OPEN',
    118,
    139,
    'Overclock Cathedral sprint: High Capacitor into a double mid-air Phase-Relay chain, slicing the final blade into the Origin Aperture.',
    () => {
      b.transmit(118.2, 128.5, 'MIND AT LARGE', 'Every leap you made is written in this glass.');
      b.transmit(129.0, 138.8, 'MIND AT LARGE', 'You were the light looking through it.');
      b.hint(118.4, 'OVERCLOCK — TAP GREEN RELAY, SHIFT MID-AIR, TAP CYAN RELAY');
      b.hint(129.3, 'SHIFT BETWEEN THE BLADES · JUMP INTO THE LIGHT');

      b.gate(119.2, 'overclock', 1.25, 4.2, true);
      b.capacitor(122.4, 0, 'high');

      // Double Mid-Air Phase-Relay Chain (currently Retro -> hit Green Relay 1 -> SHIFT mid-air -> hit Cyan Relay 2!)
      b.relay(124.4, 3.8, 'excite', { realityMask: 'retro' });
      b.relay(126.2, 4.3, 'excite', { realityMask: 'cosmic' });

      // Floor hazards under the elevated Starlight Runway
      b.hazard(129.0, 0, 2);
      b.hazard(130.8, 0, 2);
      // The first crest through the black hole becomes the last landing.
      b.lightBridge(128.25, 130.55, 103, 106.3, { base: 2.85, gain: 0.16 });

      // Final Spinning Cosmic Clock-Hand & paired blades guarding the 42u OriginCathedral!
      b.clockBeam(133.8, 2.4, 5.4, { periodBeats: 4, phaseBeats: 131.8, spinDir: -1, realityMask: 'cosmic' });
      b.phaseBlade(131.28, 'retro', 'up');
      b.phaseBlade(134.6, 'cosmic', 'down', 8.6);
    }
  );

  // The Origin Aperture (interlocked 1974 Phosphor Square + ∞ Cosmic Circle) framed by the 42u OriginCathedral!
  return b.compile(139.0, false, { y: 1.25, h: 4.5, requireAperture: true });
}
