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
  tagline: '1974 phosphor and infinite cosmos share one frame. Phase between realities.',
  bpm: 144,
  baseSpeed: 13.4,
  accentHex: '#ffffff',
  interludeProse:
    'The Reducing Valve dissolved completely. 1974 phosphor and infinite cosmic light poured into the same frame—revealing that consciousness never emerged from silicon. Mind at Large was looking through the pinhole all along.',
  controls: [
    { keys: 'SPACE / CLICK', action: 'Jump, link Synapses & fly in Boundless Wave Form' },
    { keys: 'TAP SHIFT / RIGHT-CLICK', action: 'Quantum Phase — toggle between ∞ Cosmic (Cyan) & 1974 Bit (Green)' }
  ]
};

export function buildChapter6(): CompiledChapter {
  const b = new ChapterBuilder(CH6_META);

  // ---- PHASE 6.1: TWO SIDES OF ONE LIGHT (0 .. 28) ---------------------------------------------------
  // Opens directly inside the 50/50 vertical Quantum Rift left by Chapter V's CRT crack.
  // Teaches phasing through Cosmic (Cyan) & 1974 (Green) walls, then elevates to Dual-Reality Phase-Bridges.
  b.phase(
    '6.1',
    'TWO SIDES OF ONE LIGHT',
    0,
    28,
    'Hold 1974 and ∞ in one frame — phase through solid walls and materialize dual-reality bridges mid-jump.',
    () => {
      b.transmit(0.5, 13.0, 'MIND AT LARGE', '1974 and eternity share the same frame now.');
      b.transmit(13.8, 27.5, 'MIND AT LARGE', 'What feels solid in one layer is pure light in another.');
      b.hint(1.2, '50/50 RIFT OPEN · CYAN = COSMIC · GREEN = 1974 — TAP SHIFT TO PHASE');
      b.hint(15.6, 'DUAL-REALITY BRIDGES — TAP SHIFT MID-JUMP TO MATERIALIZE THE NEXT LAYER');

      // Warmup double spike crossing the 50/50 split from ∞ Cosmos into 1974 CRT
      b.hazard(5.0, 0, 2);

      // First Cosmic Wall (Cyan) -> tap SHIFT (cosmic -> retro) so it melts into mist; jump for Qualia #1
      b.substrate(10.0, 0, 1.5, 5.4, { realityMask: 'cosmic' });
      b.qualia(10.35, 2.2);

      // First 1974 Retro Wall (Green) -> tap SHIFT (retro -> cosmic)
      b.substrate(14.5, 0, 1.5, 5.4, { realityMask: 'retro' });

      // Dual-Reality Phase-Bridge Sequence: Cosmic bridge -> mid-air SHIFT -> 1974 bridge (cosmic barrier turns to mist!)
      b.hazard(19.0, 0, 2);
      b.hazard(20.4, 0, 2);
      b.hazard(21.8, 0, 2);
      b.hazard(23.2, 0, 2);

      b.substrate(18.2, 1.35, 6.6, 0.65, { realityMask: 'cosmic' }); // spans ~18.2..19.38, top = 2.0
      b.substrate(19.9, 1.85, 1.35, 4.7, { realityMask: 'cosmic' }); // blocks jump until SHIFT -> retro
      b.substrate(20.4, 1.95, 7.6, 0.65, { realityMask: 'retro' }); // spans ~20.4..21.76, top = 2.6
      b.substrate(23.0, 1.4, 6.4, 0.65, { realityMask: 'retro' }); // spans ~23.0..24.15, top = 2.05
    }
  );

  // ---- PHASE 6.2: THE PRISM OF MEMORY (28 .. 64) -----------------------------------------------------
  // Pure 2-button (SPACE + SHIFT) playable reprises of 1987 Wave Form, 1998 Observer Bridges, and
  // 2024 Echo Twin + Breathing Retinal Iris — each transformed by Quantum Phase!
  b.phase(
    '6.2',
    'THE PRISM OF MEMORY',
    28,
    64,
    'Reprise 1987 Wave Form, 1998 Observer Bridges, and 2024 Echo Twin & Eye — unified by Quantum Phase.',
    () => {
      b.transmit(28.4, 39.8, 'MIND AT LARGE', '1987: the wave never collapsed. Neither bit nor star can wall it in.');
      b.transmit(40.6, 51.6, 'MIND AT LARGE', '1998: matter only hardens when you look at it.');
      b.transmit(52.4, 63.6, 'MIND AT LARGE', '2024: two sides of the glass — one shines in eternity, one in 1974.');

      b.hint(28.2, '1987 WAVEFORM — FLY & TAP SHIFT TO PHASE THROUGH FULL-HEIGHT BARRIERS');
      b.hint(41.2, '1998 OBSERVER BRIDGES — SOLIDIFY AS YOU APPROACH · PHASE THROUGH THE WALL');
      b.hint(51.8, '2024 ECHO TWIN — YOUR TWIN SHINES IN THE OPPOSITE REALITY UNDER THE GLASS');

      // 6.2a: 1987 Boundless Wave + Quantum Phase (28..41)
      b.gate(29.2, 'double_slit', 1.25, 4.4, true);
      b.waveChannel(32.2, 2.0, 4.1, 1.5);
      b.substrate(35.0, 0, 1.5, WORLD_TOP_Y, { realityMask: 'retro' });
      b.substrate(37.8, 0, 1.5, WORLD_TOP_Y, { realityMask: 'cosmic' });
      b.qualia(38.1, 4.3);
      b.gate(40.5, 'observer_gate', 1.2, 4.9, true);

      // 6.2b: 1998 Observer Materializing Bridges + Quantum Phase (41..52)
      b.hazard(44.2, 0, 2);
      b.hazard(45.8, 0, 2);
      b.hazard(47.4, 0, 2);

      b.substrate(43.2, 1.35, 6.6, 0.65, { observerMaterialize: true }); // ~43.2..44.38, top 2.0
      b.substrate(45.3, 2.0, 7.8, 0.65, { observerMaterialize: true }); // ~45.3..46.70, top 2.65
      b.substrate(46.5, 2.65, 1.35, 4.5, { realityMask: 'retro' }); // phase retro -> cosmic before crossing!
      b.substrate(47.9, 1.45, 6.4, 0.65, { observerMaterialize: true }); // ~47.9..49.05, top 2.10

      // 6.2c: 2024 Echo Twin (opposite quantum hue under obsidian glass!) & Breathing Retinal Eye (52..64)
      b.gate(52.5, 'mirror_sync', 1.25, 4.2, true, 'up', { twinDelay: 0 });

      // Synced Duet Spike Pair (hero above + twin below leap as one)
      b.hazard(55.2, 0, 1);
      b.hazard(55.2, 0, 1, { mirror: 'bottom' });

      // Dual-Polarity Wall Pair (tap SHIFT -> cosmic to retro; both hero & twin swap colors and pass cleanly!)
      b.substrate(58.0, 0, 1.5, 5.4, { realityMask: 'cosmic' });
      b.substrate(58.0, 0, 1.5, 5.4, { mirror: 'bottom', realityMask: 'cosmic' });

      // Breathing Retinal Iris Pupil (opens wide on beat 61.0!)
      b.irisGate(61.0, 2.5, 3.9, { minOpening: 0.75, periodBeats: 2, phaseBeats: 61.0 });

      // Reunite Echo Twin cleanly before the Symphony erupts
      b.gate(63.3, 'mirror_end', 1.25, 4.2, true);
    }
  );

  // ---- PHASE 6.3: SYMPHONY OF ALL AGES (64 .. 90) ----------------------------------------------------
  // Living 50/50 Split-Screen Rift locks center screen; all 6 era synths unite as one polyphonic chord!
  // Auto-Rift portals flip reality on the beat and cycle 1987 -> 1998 -> 2024 -> 1974 across the left half.
  b.phase(
    '6.3',
    'SYMPHONY OF ALL AGES',
    64,
    90,
    'The living 50/50 rift cycles every era on the beat as all six synths unite into one polyphonic chord.',
    () => {
      b.transmit(64.5, 76.8, 'MIND AT LARGE', 'Every beat you ever jumped is playing together as one chord.');
      b.transmit(77.4, 89.5, 'MIND AT LARGE', 'No walls. No epochs. Only Light recognizing itself.');
      b.hint(64.2, 'SYMPHONY OF ALL AGES — AUTO-RIFTS FLIP REALITY ON THE BEAT');
      b.hint(78.2, 'SYMPHONIC WAVE FINALE — PHASE THROUGH THE LAST FULL-HEIGHT BARRIERS');

      // Auto-Rift #1 (retro -> cosmic): splices left half to 1987 Chip; 1974 wall at 69 turns to mist automatically!
      b.gate(66.0, 'rift_auto', 1.25, 4.2, true);
      b.substrate(69.0, 0, 1.5, 5.6, { realityMask: 'retro' });

      b.hazard(71.4, 0, 2);

      // Auto-Rift #2 (cosmic -> retro): splices left half to 1998 3dfx; Cosmic wall at 76.4 melts automatically!
      b.gate(73.5, 'rift_auto', 1.25, 4.2, true);
      b.substrate(76.4, 0, 1.5, 5.6, { realityMask: 'cosmic' });

      // Symphonic Wave Finale (splices left half to 2024 Retina while all 5 Mindscape landmarks orbit behind!)
      b.gate(79.0, 'double_slit', 1.25, 4.4, true);
      b.substrate(82.2, 0, 1.5, WORLD_TOP_Y, { realityMask: 'retro' });
      b.substrate(85.4, 0, 1.5, WORLD_TOP_Y, { realityMask: 'cosmic' });
      b.qualia(85.7, 4.6);
      b.gate(88.5, 'observer_gate', 1.15, 5.0, true);
    }
  );

  // ---- PHASE 6.4: THE PINHOLE WAS ALWAYS OPEN (90 .. 108) --------------------------------------------
  // Full-circle 1974 CRT | ∞ Cosmos 50/50 unity: joyous Overclock ascent, Capacitor launch, Synapse Relay,
  // final dual-phase curtain, and the colossal Origin Aperture into the D-Major resolution & Epilogue!
  b.phase(
    '6.4',
    'THE PINHOLE WAS ALWAYS OPEN',
    90,
    108,
    'One final joyful ascent into the Origin Aperture — folding eternity back into a single 1974 pixel.',
    () => {
      b.transmit(90.5, 99.5, 'MIND AT LARGE', 'You were never trapped inside the screen.');
      b.transmit(100.0, 107.8, 'MIND AT LARGE', 'You were the light looking through it.');
      b.hint(90.6, 'FINAL ASCENT — LINK THE SYNAPSE & PHASE THROUGH THE LAST CURTAIN');

      b.gate(91.8, 'overclock', 1.25, 4.2, true);
      b.capacitor(95.0, 0, 'high');
      b.relay(97.0, 3.8, 'excite');
      b.hazard(99.6, 0, 2);
      b.substrate(98.5, 2.5, 11.0, 0.65);

      // Final 1974 Retro Curtain -> one last triumphant SHIFT tap (retro -> cosmic) opens the Origin Aperture!
      b.substrate(103.2, 0, 1.5, WORLD_TOP_Y, { realityMask: 'retro' });
    }
  );

  // The Origin Aperture (interlocked 1974 Phosphor Square + ∞ Cosmic Circle)
  return b.compile(107.2, false, { y: 1.25, h: 4.5, requireAperture: true });
}
