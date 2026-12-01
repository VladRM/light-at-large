import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH2_META: ChapterMeta = {
  id: 2,
  chapterNum: 'CHAPTER II',
  title: 'DUALITY',
  year: '1987',
  eraName: 'MICROCHIP DIE',
  subtitle: 'Integrated Circuits & Wave-Particle Awakening',
  tagline: 'Discover parallel silicon traces and uncollapse into a flowing Light Wave.',
  bpm: 128,
  baseSpeed: 10.6,
  accentHex: '#ffd24c',
  interludeProse:
    'You overflowed the phosphor tube. Thirteen years passed in a single clock cycle—you wake inside a labyrinth of etched gold traces on a silicon die, about to discover you are both Particle and Wave.',
  controls: [
    { keys: 'SPACE / CLICK', action: 'Jump & trigger mid-air Relays in Particle Form' },
    { keys: 'HOLD SPACE / CLICK', action: 'Crest smoothly upward in Uncollapsed Wave Form (release to trough)' }
  ]
};

export function buildChapter2(): CompiledChapter {
  const b = new ChapterBuilder(CH2_META);

  b.phase('2.1', 'SILICON PULSE', 0, 20, 'Fast microchip routing with moving clock traces & polarity flip.', () => {
    b.transmit(0.5, 14.0, 'BUS_87', 'SILICON DIE LOADED. ROUTING PULSE ACROSS COPPER TRACE A.');
    b.hazard(4.0, 0, 1);
    b.capacitor(6.2, 0, 'boost');
    b.hazard(7.6, 0, 3);
    b.relay(8.5, 2.5, 'excite');
    b.substrate(10.2, 2.0, 3.6, 0.65, { bobAmp: 0.32, bobFreq: 3.4, bobPhase: 0 });
    b.qualia(10.8, 2.95);

    b.gate(13.2, 'invert_y', 2.4);
    b.ceilingHazard(16.2, 1);
    b.gate(18.5, 'restore_y', 5.2);
  });

  b.phase('2.2', 'PARALLEL BUS SHIFT', 21, 39, 'Step onto Parallel Trace B to bypass high-voltage Trace A barriers.', () => {
    b.transmit(20.5, 36.0, 'BUS_87', 'SIGNAL DETECTED ON PARALLEL TRACE B. IMPEDANCE BYPASSED.');
    b.hint(20.0, 'PARALLEL TRACE B — SLIP BEHIND FOREGROUND BUS WALLS');
    b.gate(21.0, 'trace_b');

    // Translucent foreground Trace A walls rushing past while hero zips cleanly along Trace B!
    b.substrate(23.5, 0, 2.4, 5.2, { busLayer: 'a' });
    b.hazard(26.0, 0, 3, { busLayer: 'a' });

    b.substrate(23.0, 1.1, 3.4, 0.65, { busLayer: 'b', bobAmp: 0.28, bobFreq: 3.2, bobPhase: 0 });
    b.relay(25.8, 2.3, 'excite', { busLayer: 'b' });
    b.substrate(27.5, 1.9, 3.6, 0.65, { busLayer: 'b' });
    b.qualia(28.0, 2.85, { busLayer: 'b' });

    b.gate(30.2, 'trace_a');
    b.capacitor(32.0, 0, 'boost');
    b.hazard(33.4, 0, 3);
    b.gate(34.8, 'trace_b');
    b.substrate(36.8, 0, 2.4, 5.0, { busLayer: 'a' });
    b.hazard(37.2, 0, 1, { busLayer: 'b' });
    b.gate(39.4, 'trace_a');
  });

  b.phase('2.3', 'DOUBLE-SLIT AWAKENING', 40, 65, 'Pass through a Double-Slit Aperture and unfurl into a flowing Wave of Light!', () => {
    b.transmit(40.5, 58.0, 'BUS_87', 'DOUBLE-SLIT APERTURE CROSSED. WAVEFORM UNCOLLAPSED.');
    b.hint(40.5, 'WAVE FORM — HOLD SPACE / CLICK TO CREST, RELEASE TO TROUGH');
    b.gate(41.5, 'double_slit');
    b.gate(42.6, 'overclock');

    b.waveChannel(45.5, 2.2, 4.0, 1.4);
    b.substrate(48.2, 3.2, 1.4, 1.1, { bobAmp: 0.95, bobFreq: 3.2, bobPhase: 0 });
    b.waveChannel(51.0, 1.0, 4.0, 1.4, { withQualia: true });
    b.substrate(53.8, 3.5, 1.4, 1.1, { bobAmp: 0.95, bobFreq: 3.2, bobPhase: 2.0 });
    b.waveChannel(56.6, 3.0, 3.9, 1.4);
    b.substrate(59.4, 3.1, 1.4, 1.1, { bobAmp: 0.95, bobFreq: 3.4, bobPhase: 1.0 });
    b.waveChannel(62.2, 1.8, 4.0, 1.4);

    b.gate(64.8, 'observer_gate');
    b.gate(65.5, 'normal_clock');
  });

  b.phase('2.4', 'PERSPECTIVE TILT', 66, 84, 'The flat silicon board tilts into 3D perspective.', () => {
    b.transmit(66.5, 83.0, 'SIGNAL', 'The flat board is bending outward... a third axis is opening.');
    b.capacitor(67.6, 0, 'boost');
    b.relay(69.8, 2.8, 'excite');
    b.hazard(69.8, 0, 3);
    b.substrate(71.6, 2.1, 3.6, 0.65, { bobAmp: 0.28, bobFreq: 3.8, bobPhase: 0 });
    b.capacitor(74.8, 0, 'high');
    b.relay(77.2, 3.7, 'dash');
    b.hazard(77.0, 0, 3);
    b.substrate(79.2, 2.5, 4.2, 0.65);
  });

  return b.compile(84);
}
