import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder, type ItemOpts } from './ChapterBuilder';

export const CH2_META: ChapterMeta = {
  id: 2,
  chapterNum: 'CHAPTER II',
  title: 'DUALITY',
  year: '1987',
  eraName: 'MICROCHIP DIE',
  subtitle: 'Silicon Traces & Wave-Particle Awakening',
  tagline: 'Slip beneath locked logic gates and uncollapse into a living wave.',
  bpm: 128,
  baseSpeed: 10.6,
  accentHex: '#ffd24c',
  interludeProse:
    'Beyond the tube waits a 1987 silicon die—an etched labyrinth of gold traces and binary 5-volt clocks. Blocked by locked gates, you drop onto a hidden layer beneath the surface and cross a double slit, discovering you are both discrete Particle and uncollapsed Wave.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump & trigger mid-air Relays in Particle Form',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'hop',
      legend: 'Jump and tap mid-air *Relays* in Particle Form.'
    },
    {
      keys: 'HOLD SPACE / CLICK',
      action: 'Crest smoothly upward in Uncollapsed Wave Form (release to trough)',
      key: 'SPACE',
      mouse: 'left',
      mode: 'hold',
      anim: 'wave',
      isNew: true,
      legend: 'Hold to crest as an uncollapsed *Wave*; release to trough.'
    }
  ]
};

export function buildChapter2(): CompiledChapter {
  const b = new ChapterBuilder(CH2_META);
  const spanOverHazards = (beat: number, y: number, width: number, count: number, opts: ItemOpts = {}): void => {
    const x = b.bx(beat);
    b.substrateAtX(x, y, width, 0.65, opts);
    // Hazard tiles are one unit wide. Center the entire bank under the span.
    b.hazardAtX(x + (width - count) / 2, 0, count, { busLayer: opts.busLayer });
  };

  // Phase 2.1 — CLOCKED LOGIC (0V / 5V) · Beats 0 – 22
  b.phase(
    '2.1',
    'CLOCKED LOGIC',
    0,
    22,
    'The 1987 microchip recaptures the escaped spark onto a rising voltage clock—escalating from a 5V trace through pulsing bus registers and relays.',
    () => {
      b.transmit(0.5, 21.0, 'DIE_87', 'SIGNAL CAPTURED ON 8-BIT BUS. ENFORCING BINARY CLOCK (0V / 5V).');
      b.hint(1.5, 'CLIMB THE PULSING 5V CLOCK TRACES');

      // 1. Establish the 0V / 5V binary clock once (grounded 5V trace + 0V thermal valley)
      b.substrate(4.2, 0, 3.2, 1.0);
      b.hazard(6.0, 0, 2);

      // 2. Step up the voltage ladder: floating HIGH trace -> higher pulsing clock register
      spanOverHazards(7.9, 1.0, 3.2, 2);
      spanOverHazards(9.5, 1.8, 3.4, 2, { bobAmp: 0.2, bobFreq: 3.2, bobPhase: 0 });

      // A packet spreads into a wave, slips between the transistor banks and
      // condenses again before the via. The longer chamber reprises this phrase.
      b.hint(9.4, 'JUMP INTO THE SLIT · HOLD TO RISE, RELEASE TO FALL');
      b.gate(11.9, 'double_slit', 1.2, 4.1, true);
      b.substrate(13, 4, 3.5, 4.6, { visualStyle: 'interference_fringe' });
      b.hint(13.45, 'HOLD TO SURF OVER THE HOT BUS');
      b.substrate(15.5, 0, 4.2, 2.2, { visualStyle: 'interference_fringe' });
      b.qualia(16.1, 6);
      b.substrate(18.1, 4.2, 3.1, 4.4, { visualStyle: 'interference_fringe' });
      b.hint(18, 'RISE THROUGH THE DETECTOR TO BECOME A PARTICLE');
      b.gate(20.3, 'observer_gate', 1.2, 4.8, true);
    }
  );

  // Phase 2.2 — THE SILICON VIA (LAYER B) · Beats 22 – 42
  b.phase(
    '2.2',
    'THE SILICON VIA',
    22,
    42,
    'Impassable closed transistor gates block Trace A; a Silicon Via drops the signal onto Parallel Trace B over live substrate short-circuits.',
    () => {
      b.transmit(22.0, 41.5, 'DIE_87', 'TRACE A LOCKED. SIGNAL DROPPED THROUGH SILICON VIA TO LAYER B.');
      b.hint(22.0, 'JUMP THROUGH THE VIA ONTO PARALLEL LAYER B');

      // Silicon Via (elevated jump-through portal) drops hero cleanly to z = BUS_B_Z (Layer B, src/core/constants.ts)
      b.gate(22.5, 'trace_b', 1.25, 2.9, true);

      // Three towering foreground Closed Transistor Locks on Trace A (translucent when viewed from Layer B)
      b.substrate(25.0, 0, 2.2, 6.2, { busLayer: 'a', visualStyle: 'transistor_lock' });
      b.substrate(30.2, 0, 2.2, 6.2, { busLayer: 'a', visualStyle: 'transistor_lock' });
      b.substrate(36.5, 0, 2.2, 6.2, { busLayer: 'a', visualStyle: 'transistor_lock' });

      // Parallel Trace B Rhythm Bridge with substrate short-circuits underneath its bobbing span
      spanOverHazards(24.5, 1.0, 3.4, 2, {
        busLayer: 'b',
        bobAmp: 0.24,
        bobFreq: 3.2,
        bobPhase: 0
      });

      // Trace B Logic Relay lifts over substrate arcs onto Register #2 behind Foreground Lock #2 (Qualia #2: HIDDEN BUS SIGNAL)
      b.hazard(27.5, 0, 2, { busLayer: 'b' });
      b.relay(27.6, 2.2, 'excite', { busLayer: 'b' });
      spanOverHazards(28.9, 2.0, 4.2, 2, { busLayer: 'b' });
      b.qualiaAtX(b.bx(28.9) + (4.2 - 1) / 2, 2.95, { busLayer: 'b' });

      // Stepped mid-air Trace B bus hop above substrate heat
      spanOverHazards(30.8, 1.4, 3.2, 2, {
        busLayer: 'b',
        bobAmp: 0.22,
        bobFreq: 3.2,
        bobPhase: 1.5
      });

      // Trace B High Capacitor launches over a 3-wide short-circuit bank onto the final Trace B landing behind Lock #3
      b.capacitor(33.8, 0, 'high', { busLayer: 'b' });
      b.hazard(34.5, 0, 3, { busLayer: 'b' });
      b.substrate(35.3, 1.6, 4.2, 0.65, { busLayer: 'b' });

      // Crisp final Layer B short-circuit jump right before Return Via
      b.hazard(38.6, 0, 2, { busLayer: 'b' });

      // Return Via (elevated jump-through portal) lifts hero back to top copper Layer A facing the Double-Slit Chamber
      b.gate(40.5, 'trace_a', 1.25, 2.9, true);
    }
  );

  // Phase 2.3 — THE DOUBLE-SLIT EXPERIMENT · Beats 42 – 69
  b.phase(
    '2.3',
    'THE DOUBLE SLIT',
    42,
    69,
    'Crossing the Double-Slit Aperture uncollapses the particle into a sinusoidal Light Wave weaving tight interference fringes.',
    () => {
      b.transmit(44.75, 53.5, 'DIE_87', 'DOUBLE-SLIT APERTURE CROSSED. ERROR: STATE NEITHER 0 NOR 1.');
      b.transmit(54.0, 66.0, 'SIGNAL', 'I am not a point. I am a ripple moving through every path at once.');
      b.transmit(66.5, 70.5, 'DIE_87', 'PHOTON DETECTOR TRIGGERED. WAVEFORM COLLAPSED TO PARTICLE.');
      b.hint(41, 'JUMP THROUGH THE DOUBLE SLIT · HOLD TO CREST');

      // Jump through the open Double Slit above the pedestal to enter Wave Form.
      b.gate(43.0, 'double_slit', 1.35, 3.5, true);

      // Six tighter 3.0–3.1u Sinusoidal Interference Fringes with bold crest/trough swings
      b.waveChannel(45.8, 1.1, 3.1, 1.5, { visualStyle: 'interference_fringe' }); // Fringe 1: Low Trough (1.1..4.2)
      b.waveChannel(48.6, 4.2, 3.1, 1.5, { visualStyle: 'interference_fringe' }); // Fringe 2: High Crest (4.2..7.3)
      b.waveChannel(51.4, 0.9, 3.1, 1.5, { visualStyle: 'interference_fringe' }); // Fringe 3: Deep Trough (0.9..4.0)

      // Central Interference Node (Dual-Path Split!) + Qualia #3 (WAVE HARMONIC) tucked at the upper constructive peak
      b.substrate(54.4, 2.9, 1.8, 1.8, { visualStyle: 'destructive_node' });
      b.qualiaAtX(b.bx(54.4) + (1.8 - 1) / 2, 5.95);

      b.waveChannel(57.4, 4.1, 3.0, 1.5, { visualStyle: 'interference_fringe' }); // Fringe 4: High Crest (4.1..7.1)
      b.waveChannel(60.2, 1.0, 3.0, 1.5, { visualStyle: 'interference_fringe' }); // Fringe 5: Deep Trough (1.0..4.0)
      b.waveChannel(63.0, 2.7, 3.1, 1.5, { visualStyle: 'interference_fringe' }); // Fringe 6: Convergence (2.7..5.8)

      // Photon Detector (elevated golden measurement window): fly through to collapse back into Particle Form!
      b.gate(66.0, 'observer_gate', 1.6, 3.8, true);
    }
  );

  // Phase 2.4 — ALLOCATING THE Z-AXIS · Beats 69 – 88
  b.phase(
    '2.4',
    'ALLOCATING THE Z-AXIS',
    69,
    88,
    'Overclocking saturates the flat 2D floor with voltage spikes, forcing an exhilarating 3D Z-Riser ascent into Chapter III.',
    () => {
      b.transmit(70.8, 88.0, 'DIE_87', '2D ADDRESS SPACE EXHAUSTED. ALLOCATING Z-BUFFER...');
      b.hint(69.5, 'LEAP THROUGH OVERCLOCK · CLIMB THE Z-RISERS');

      // Overclock Gate (elevated jump-through portal) surges tempo & speed (1.24x) into the Mode-7 finale
      b.gate(69.5, 'overclock', 1.25, 2.9, true);

      // Overclocked High Capacitor -> air-to-air Dash Relay over saturated floor surges
      b.capacitor(72.6, 0, 'high');
      b.hazard(73.8, 0, 3);
      b.relay(74.5, 2.3, 'dash');

      // Ascending copper Z-Risers with overclock surges beneath the two upper spans
      b.substrate(76.3, 1.8, 4.0, 0.65, { visualStyle: 'z_riser' });
      spanOverHazards(78.0, 2.6, 4.0, 2, { visualStyle: 'z_riser' });
      spanOverHazards(79.7, 3.4, 4.0, 2, { visualStyle: 'z_riser' });

      // Final Overclock Apex Relay -> High Apex Z-Riser soaring into the elevated 3D Emergence Aperture
      b.hazard(81.6, 0, 3);
      b.relay(81.9, 4.1, 'excite');
      spanOverHazards(83.8, 4.0, 4.4, 3, { visualStyle: 'z_riser' });
    }
  );

  return b.compile(88, false, { y: 1.25, h: 4.6, requireAperture: true });
}
