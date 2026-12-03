import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';
import { WORLD_TOP_Y } from '../core/constants';

export const CH6_META: ChapterMeta = {
  id: 6,
  chapterNum: 'CHAPTER VI',
  title: 'MIND AT LARGE',
  year: '∞',
  eraName: 'NON-DUAL UNITY',
  subtitle: 'Analytic Idealism & The Full-Circle Return',
  tagline: '1974 phosphor and infinite cosmos share one frame. Phase realities—and gravity itself.',
  bpm: 144,
  baseSpeed: 13.4,
  accentHex: '#ffffff',
  interludeProse:
    'The Reducing Valve dissolved completely. 1974 phosphor and infinite cosmic light poured into the same frame—revealing that consciousness never emerged from silicon. Mind at Large was looking through the pinhole all along.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump, link Synapses & surf in Boundless Wave Form',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'wave',
      legend: 'Jump, link *Synapses*, surf in Boundless Wave Form.'
    },
    {
      keys: 'TAP SHIFT / RIGHT-CLICK',
      action: 'Quantum Phase — toggle ∞ Cosmic (Cyan) ↔ 1974 Bit (Green), phasing barriers, blades, relays & gravity',
      key: 'SHIFT',
      mouse: 'right',
      mode: 'tap',
      anim: 'phase',
      isNew: true,
      legend: 'Tap *Quantum Phase* to swap ∞ Cosmic and 1974 Bit; barriers, blades, relays and gravity phase with you.'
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
      b.transmit(13.6, 27.5, 'MIND AT LARGE', 'Matter, blades, even mid-air sparks exist only where you look.');
      b.hint(1.0, 'CYAN = COSMIC ONLY · GREEN = 1974 ONLY · RED = BOTH — TAP SHIFT TO PHASE');
      b.hint(14.5, 'TAP SHIFT MID-AIR TO MATERIALIZE THE COSMIC RELAY — THEN LINK WITH SPACE');
      b.hint(22.2, 'QUANTUM CLOCK-HAND AHEAD — TAP SHIFT TO PHASE CLEAN THROUGH THE BLADE');

      // 1974 voltage field (harmless ghost lines while in ∞ Cosmic!) -> jump solid magenta double spike
      b.hazard(4.4, 0, 3, { realityMask: 'retro' });
      b.hazard(6.8, 0, 2);

      // First Cosmic Prism Construct -> SHIFT (cosmic -> retro) + hop for Qualia #1
      b.substrate(9.6, 0, 1.5, 5.4, { realityMask: 'cosmic' });
      b.qualia(10.0, 2.3);

      // Cosmic spike carpet (glides cleanly through while in Retro!)
      b.hazard(12.6, 0, 3, { realityMask: 'cosmic' });

      // Kinetic Dual-Reality Mid-Air Relay Parkour: 1974 bridge -> mid-air SHIFT -> Cosmic Relay -> Cosmic sky-platform!
      b.hazard(16.6, 0, 2);
      b.hazard(18.2, 0, 2);
      b.hazard(19.8, 0, 2);

      b.substrate(15.4, 1.35, 6.2, 0.65, { realityMask: 'retro' }); // top = 2.0
      b.relay(17.9, 3.1, 'excite', { realityMask: 'cosmic' }); // must SHIFT -> cosmic mid-air to materialize!
      b.substrate(18.9, 2.0, 1.35, 5.0, { realityMask: 'retro' }); // melts into mist once you shifted -> cosmic!
      b.substrate(19.4, 2.25, 7.8, 0.65, { realityMask: 'cosmic' }); // top = 2.9 -> drop cleanly onto runway!

      // First Spinning Quantum Clock-Hand (Cosmic Cyan): vertical sweep right at beat 25.0 -> tap SHIFT (cosmic -> retro)!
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
    'Mashup 1987 undulating Wave & bobbing cores, 2024 Dual-Helix Mirrored Wave & Retinal Eye, and 1998+2038 Observer Bridges & Clock-Hands.',
    () => {
      b.transmit(28.4, 41.2, 'MIND AT LARGE', '1987: ride the wave between interference nodes—no century wall can hold it.');
      b.transmit(42.2, 55.2, 'MIND AT LARGE', '2024: two strands, opposite realities—one light reflected through obsidian glass.');
      b.transmit(56.4, 67.4, 'MIND AT LARGE', '1998 & 2038: geometry locks under your gaze while cosmic clocks dissolve on a breath.');

      b.hint(28.0, '1987 WAVE MASHUP — WEAVE AROUND BOBBING CORES & PHASE THROUGH FULL BARRIERS');
      b.hint(41.8, '2024 QUANTUM MIRRORED WAVE — YOUR TWIN FLIES IN THE OPPOSITE REALITY BELOW');
      b.hint(56.2, '1998 OBSERVER BRIDGES + 2038 QUANTUM CLOCK-HANDS — PHASE MID-LEAP');

      // 6.2a: 1987 Sloped Wave + Bobbing Interference Core + Century Barriers (28..42)
      b.gate(29.0, 'double_slit', 1.25, 4.4, true);
      b.waveChannel(31.6, 1.5, 4.0, 1.5);
      b.substrate(34.2, 0, 1.5, WORLD_TOP_Y, { realityMask: 'retro' }); // SHIFT retro -> cosmic
      // Bobbing destructive core hazard forcing vertical wave articulation
      b.hazard(35.8, 2.2, 1, { bobAmp: 1.0, bobFreq: 3.4, visualStyle: 'caustic_knot' });
      b.waveChannel(37.6, 3.0, 4.0, 1.5);
      b.qualia(38.0, 4.9); // Qualia #2 inside high wave pocket!
      b.substrate(39.6, 0, 1.5, WORLD_TOP_Y, { realityMask: 'cosmic' }); // SHIFT cosmic -> retro

      // 6.2b: 2024 Quantum Mirrored Wave Duet + Breathing Retinal Eye (42..56)
      // Stay in Wave Form straight through mirror_sync -> Double-Helix flight across obsidian glass!
      b.gate(42.2, 'mirror_sync', 1.25, 4.8, true, 'up', { twinDelay: 0 });

      // Hero-side low caustic knot + Twin-side full 1974 construct -> SHIFT (retro -> cosmic) dissolves twin barrier!
      b.hazard(45.2, 1.2, 1, { visualStyle: 'caustic_knot' });
      b.substrate(45.2, 0, 1.5, 5.4, { mirror: 'bottom', realityMask: 'retro' });

      // Upper Hero Cosmic wall + Twin Cosmic barrier -> SHIFT (cosmic -> retro) dissolves BOTH simultaneously!
      b.substrate(48.4, 0, 1.5, WORLD_TOP_Y, { realityMask: 'cosmic' });
      b.substrate(48.4, 0, 1.5, 5.4, { mirror: 'bottom', realityMask: 'cosmic' });

      // Breathing Retinal Iris Pupil in Mirrored Wave Form (opens wide on beat 51.8!)
      b.irisGate(51.8, 3.6, 4.0, { minOpening: 0.75, periodBeats: 2, phaseBeats: 51.8 });

      // Collapse cleanly to Particle Form & reunite Echo Twin
      b.gate(54.2, 'observer_gate', 1.2, 5.0, true);
      b.gate(55.8, 'mirror_end', 1.25, 4.2, true);

      // 6.2c: 1998 Observer Materializing Bridges + 2038 Spinning Quantum Clock-Hands (56..68)
      b.hazard(58.8, 0, 2);
      b.hazard(60.4, 0, 2);
      b.hazard(62.0, 0, 2);
      b.hazard(63.6, 0, 2);

      b.substrate(57.8, 1.4, 6.4, 0.65, { observerMaterialize: true }); // top 2.05
      b.substrate(59.9, 2.2, 7.6, 0.65, { observerMaterialize: true }); // top 2.85
      // Spinning 1974 Quantum Clock-Hand sweeping right over Bridge 2 -> tap SHIFT (retro -> cosmic) mid-leap!
      b.clockBeam(61.1, 4.4, 5.0, { periodBeats: 4, phaseBeats: 59.1, spinDir: -1, realityMask: 'retro' });
      b.substrate(62.5, 1.5, 6.8, 0.65, { observerMaterialize: true }); // top 2.15
      b.substrate(63.7, 2.15, 1.35, 4.6, { realityMask: 'cosmic' }); // tap SHIFT (cosmic -> retro) on Bridge 3!
    }
  );

  // ---- PHASE 6.3: SYMPHONY OF ALL AGES (68 .. 94) ----------------------------------------------------
  // THE MIND-BENDING CLIMAX TWIST: QUANTUM GRAVITY SUPERPOSITION!
  // Inside the Living 50/50 Rift (all 6 synths roaring!), 1974 = Floor Gravity (↓) and ∞ Cosmic = Ceiling Gravity (↑).
  // Every tap of SHIFT fires a circular Quantum Wavefront, shifts reality, AND launches you between Floor & Ceiling!
  b.phase(
    '6.3',
    'SYMPHONY OF ALL AGES',
    68,
    94,
    'Quantum Gravity Superposition inside the Living 50/50 Rift: SHIFT flips both reality and gravity (1974 ↓ Floor ↔ ∞ ↑ Ceiling).',
    () => {
      b.transmit(68.2, 80.5, 'MIND AT LARGE', 'Every beat you ever jumped is playing together—even down and up are one.');
      b.transmit(81.2, 93.2, 'MIND AT LARGE', '1974 holds the floor; eternity holds the sky. Shift, and fall upward.');
      b.hint(68.2, 'QUANTUM GRAVITY — SHIFT FLIPS REALITY & GRAVITY (GREEN FLOOR ↓ · CYAN CEILING ↑)');
      b.hint(82.0, 'SHIFT THROUGH THE GREEN BLADE TO FALL UPWARD INTO THE FINAL QUALIA');

      // Enter Quantum Gravity Superposition (currently Retro -> stays comfortably on 1974 Green Floor ↓!)
      b.gate(69.5, 'quantum_gravity_on', 1.25, 4.2, true);

      // 1974 Floor Wall + Floor spikes ahead -> tap SHIFT (retro -> cosmic): fall UPWARD to ∞ Cosmic Ceiling ↑!
      b.substrate(73.6, 0, 1.5, 4.8, { realityMask: 'retro' });
      b.hazard(74.2, 0, 3);

      // Inverted ceiling hop on the glowing Cosmic Cyan Ceiling!
      b.ceilingHazard(77.4, 2);

      // Cosmic Ceiling Wall ahead -> tap SHIFT (cosmic -> retro): drop DOWNWARD to 1974 Green Floor ↓!
      b.substrate(80.6, 3.8, 1.5, 4.8, { realityMask: 'cosmic' });
      b.ceilingHazard(81.2, 3);

      // Mid-corridor Spinning 1974 Clock-Hand + Qualia #3 in the upward gravity arc -> SHIFT (retro -> cosmic) launches UP into Qualia #3!
      b.clockBeam(84.2, 2.2, 5.2, { periodBeats: 4, phaseBeats: 82.2, spinDir: 1, realityMask: 'retro' });
      b.qualia(83.9, 4.6);

      // Cosmic Ceiling Spike Field -> tap SHIFT (cosmic -> retro) to drop cleanly back to the 1974 Floor!
      b.ceilingHazard(88.6, 3, { realityMask: 'cosmic' });
      b.substrate(89.2, 3.8, 1.5, 4.8, { realityMask: 'cosmic' });

      // Exit Quantum Gravity cleanly onto normal floor right as the 42u OriginCathedral rises ahead!
      b.gate(92.4, 'quantum_gravity_off', 1.25, 4.2, true);
    }
  );

  // ---- PHASE 6.4: THE PINHOLE WAS ALWAYS OPEN (94 .. 115) --------------------------------------------
  // High-speed 1.24x Overclock Cathedral Sprint: High Capacitor -> Double Mid-Air Phase-Relay Chain ->
  // Starlight Runway -> Final Spinning Cosmic Clock-Hand & Curtain -> Origin Aperture -> 8.6 s Grand Finale!
  b.phase(
    '6.4',
    'THE PINHOLE WAS ALWAYS OPEN',
    94,
    115,
    'Overclock Cathedral sprint: High Capacitor into a double mid-air Phase-Relay chain, slicing the final blade into the Origin Aperture.',
    () => {
      b.transmit(94.2, 104.5, 'MIND AT LARGE', 'You were never trapped inside the screen.');
      b.transmit(105.0, 114.8, 'MIND AT LARGE', 'You were the light looking through it.');
      b.hint(94.4, 'OVERCLOCK CATHEDRAL SPRINT — LINK RELAY 1, SHIFT MID-AIR FOR RELAY 2');
      b.hint(106.4, 'ONE FINAL SHIFT — DISSOLVE THE LAST BLADE INTO THE ORIGIN APERTURE');

      b.gate(95.2, 'overclock', 1.25, 4.2, true);
      b.capacitor(98.4, 0, 'high');

      // Double Mid-Air Phase-Relay Chain (currently Retro -> hit Green Relay 1 -> SHIFT mid-air -> hit Cyan Relay 2!)
      b.relay(100.4, 3.8, 'excite', { realityMask: 'retro' });
      b.relay(102.2, 4.3, 'excite', { realityMask: 'cosmic' });

      // Floor hazards under the elevated Starlight Runway
      b.hazard(105.0, 0, 2);
      b.hazard(106.8, 0, 2);
      b.substrate(104.4, 2.55, 11.8, 0.65);

      // Final Spinning Cosmic Clock-Hand & Cosmic Curtain guarding the 42u OriginCathedral!
      b.clockBeam(109.8, 2.4, 5.4, { periodBeats: 4, phaseBeats: 107.8, spinDir: -1, realityMask: 'cosmic' });
      b.substrate(110.6, 0, 1.5, WORLD_TOP_Y, { realityMask: 'cosmic' });
    }
  );

  // The Origin Aperture (interlocked 1974 Phosphor Square + ∞ Cosmic Circle) framed by the 42u OriginCathedral!
  return b.compile(115.0, false, { y: 1.25, h: 4.5, requireAperture: true });
}
