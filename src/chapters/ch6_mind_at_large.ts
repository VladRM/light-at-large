import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';
import { WORLD_TOP_Y } from '../core/constants';
import { TUNNEL_END, TUNNEL_START, VOID_START } from '../core/quantumFlight';

export const CH6_META: ChapterMeta = {
  id: 6,
  chapterNum: 'CHAPTER VIII',
  title: 'MIND AT LARGE',
  year: '∞',
  eraName: 'UNDIVIDED LIGHT',
  subtitle: 'The Pinhole & The Infinite Sky',
  tagline: 'Switch between the first green line and an open sky.',
  bpm: 144,
  baseSpeed: 13.4,
  accentHex: '#ffffff',
  interludeProse:
    'On one side of the glass, the first green line. On the other, the whole night sky. Your light can cross between them.',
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
      action: 'Switch the active color. On the rails and in freefall, reverse gravity.',
      key: 'SHIFT',
      mouse: 'right',
      mode: 'tap',
      anim: 'phase',
      isNew: true,
      legend: 'Tap to switch green and cyan. Your color is solid. Red hurts in both phases.'
    }
  ],
  secondaryAbility: 'phaseShift',
  heroStyle: 'squash'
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
      b.transmit(0.5, 10.0, 'MIND AT LARGE', 'I know this glass.');
      b.hint(1.0, 'TAP SHIFT TO SWITCH COLORS · RED ALWAYS HURTS');
      b.hint(14.5, 'JUMP · SHIFT TO CYAN IN MID-AIR · TAP THE RELAY');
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

  // ---- PHASE 6.2: THE PRISM (28 .. 68) ---------------------------------------------------------------
  // True mechanical mashups of 1987, 2024, 1998 & 2038 — every era weaponized with Quantum Phase!
  b.phase(
    '6.2',
    'THE PRISM',
    28,
    68,
    'Mashup 1987 interlocking wave tunnels, 2024 Dual-Helix Mirrored Wave & Retinal Eye, and 1998+2038 Observer Bridges & Clock-Hands.',
    () => {
      b.transmit(52.5, 56.0, 'MIND AT LARGE', 'From down here, you look like the reflection.');

      b.hint(28.0, 'FOLLOW THE BRIGHT RIBBON · SHIFT AT THE DIAMONDS');
      b.hint(35.9, 'SHIFT BACK TO GREEN AT THE NEXT DIAMOND');
      b.hint(41.8, 'MIRRORED WAVE · HOLD TO RISE, SHIFT TO PHASE BOTH SIDES');
      b.hint(54.0, 'JUMP THROUGH THE EXIT ABOVE THE GLASS');
      b.hint(57.6, 'JUMP BETWEEN BRIDGES · SHIFT PAST THE BLADES');

      // 6.2a: Interlocking phase tunnels (28..42)
      b.gate(29.0, 'double_slit', 1.25, 4.4, true);
      b.phaseTunnel(TUNNEL_START, TUNNEL_END);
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
  b.phase('6.3', 'SYMPHONY OF ALL AGES', 68, VOID_START, 'Ride the twist and switch faces in midair.', () => {
    b.transmit(79, 86.0, 'MIND AT LARGE', 'I can stand on either side.');
    b.hint(68.2, 'SHIFT TO FALL TOWARD THE OTHER TRACK');
    b.hint(74.3, 'JUMP OVER RED · FOLLOW THE LIT EDGE THROUGH THE TWIST');
    b.hint(80, 'JUMP, THEN SHIFT THROUGH THE CROSSING');
    b.hint(86.7, 'FREEFALL AHEAD · SHIFT REVERSES YOUR FALL');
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

  b.phase('6.3b', 'FALLING THROUGH INFINITY', VOID_START, 118, 'Reverse the fall and skim the event horizon.', () => {
    b.hint(90, 'TAP SHIFT AT EACH DOUBLE ARROW');
    b.hint(95.2, 'KEEP SHIFTING AT ARROWS · AIM THROUGH GOLD');
    b.hint(100.5, 'AT THE CORE · GREEN PULLS IN · CYAN PUSHES AWAY');
    b.hint(107.5, 'SHIFT TO GREEN AT THE LAST ARROW TO LAND');
    b.transmit(111.0, 116.5, 'MIND AT LARGE', 'When the road fell away, the sky held me.');
    b.gravityEye(93.8, 6.25, 5.8);
    b.gravityEye(95.75, 2.45, 5.2);
    b.gravityEye(100.5, 5.1, 4.8);
    b.gravityWell(105, 4.3, 1.55);
    b.qualia(105, 7.1);
    b.hazard(113.2, 0, 2);
    b.gate(116.4, 'quantum_gravity_off', 1.25, 4.2, true);
  });

  // ---- PHASE 6.4: THE FIRST LINE (118 .. 143.1) ------------------------------------------------------
  // High-speed ×1.5 UNBOUND sprint (the fastest gate of the walk): High Capacitor -> Double Mid-Air Phase-Relay Chain ->
  // Starlight Runway -> green blade, SHIFT, spike bank -> Spinning Cosmic Clock-Hand & cyan blade -> linked spike bank
  // -> Origin Aperture -> 8.6 s Grand Finale! From the gate on, item beats are road positions (bx) at the base speed;
  // the road runs to 143.1 so the aperture still lands near music beat 135 (cathedral arrival 130-134, rift fade 129-134).
  b.phase(
    '6.4',
    'THE FIRST LINE',
    118,
    143.1,
    'Overclock Cathedral sprint: High Capacitor into a double mid-air Phase-Relay chain, slicing the final blade into the Origin Aperture.',
    () => {
      b.transmit(132.0, 138.8, 'MIND AT LARGE', 'You were the light looking through it.');
      b.hint(118.4, 'TAP GREEN RELAY · SHIFT IN MID-AIR · TAP CYAN RELAY');
      b.hint(132, 'SHIFT BETWEEN THE BLADES · JUMP INTO THE LIGHT');

      b.gate(119.2, 'overclock', 1.25, 4.2, true, 'up', { boost: 1.5 });
      b.capacitor(123.08, 0, 'high');

      // Double Mid-Air Phase-Relay Chain (currently Retro -> hit Green Relay 1 -> SHIFT mid-air -> hit Cyan Relay 2!)
      b.relay(125.39, 3.8, 'excite', { realityMask: 'retro' });
      b.relay(127.58, 4.3, 'excite', { realityMask: 'cosmic' });

      // Floor hazards under the elevated Starlight Runway
      b.hazard(130.75, 0, 2);
      b.hazard(132.6, 0, 2);
      // The first crest through the black hole becomes the last landing.
      b.lightBridge(130.0, 132.5, 103, 106.3, { base: 2.85, gain: 0.16 });

      // Final Spinning Cosmic Clock-Hand & paired blades guarding the 42u OriginCathedral, with a spike bank
      // on either side of the clock-hand: SHIFT after the green blade, then two jumps into the aperture.
      b.phaseBlade(134.6, 'retro', 'up');
      b.hazard(137.86, 0, 3);
      b.clockBeam(139.0, 2.4, 5.4, { periodBeats: 4, phaseBeats: 133.4, spinDir: -1, realityMask: 'cosmic' });
      b.phaseBlade(140.1, 'cosmic', 'down', 8.6);
      b.hazard(140.77, 0, 4);
    }
  );

  // The Origin Aperture (interlocked 1974 Phosphor Square + ∞ Cosmic Circle) framed by the 42u OriginCathedral!
  return b.compile(143.1, false, { y: 1.25, h: 4.5, requireAperture: true }, { countOverclockRelays: true });
}
