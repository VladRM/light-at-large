import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH1_META: ChapterMeta = {
  id: 1,
  chapterNum: 'CHAPTER I',
  title: 'THE PINHOLE',
  year: '1974',
  eraName: 'PHOSPHOR CRT',
  subtitle: '1-Bit Transistor Terminal',
  tagline: 'A quantized speck of light wakes inside naive materialism.',
  bpm: 120,
  baseSpeed: 9.6,
  accentHex: '#44ff77',
  interludeProse:
    'Power surges through a cold 1974 oscilloscope terminal. A single quantized square of green light blinks awake on phosphor glass—believing it is only a particle trapped on a line.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Quantized Jump & excite mid-air Relays (hold to auto-hop)',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'hop',
      legend: 'Jump on the clock and tap mid-air *Relays*. Hold to keep hopping.'
    }
  ]
};

export function buildChapter1(): CompiledChapter {
  const b = new ChapterBuilder(CH1_META);

  b.phase('1.1', 'BOOT & CLOCK', 0, 18, 'Establish rigid 1-bit rules and crisp clock-locked rhythm.', () => {
    b.transmit(0.5, 11.5, 'CRT_74', 'GATE_01: PHOTON QUANTIZED. OBEY CLOCK. AVOID VOLTAGE SPIKES.');
    b.hint(1.2, 'SPACE OR CLICK TO JUMP');
    b.hazard(6, 0, 1);
    b.hazard(10, 0, 1);
    b.stairs(13.5, 3, 0.85, 2.8, 2.6, { qualiaOnTop: true });
  });

  b.phase('1.2', 'LEAVING THE LINE', 19, 34, 'The spark discovers vertical space off the ground rail.', () => {
    b.transmit(19.5, 31.5, 'CRT_74', 'ANOMALY: PHOTON LEFT GROUND PLANE. CLIMBING UNMAPPED REGISTERS.');
    b.hint(20.5, 'RIDE THE UPPER MEMORY REGISTERS');
    b.skyBridge(22, [1.0, 2.0, 2.6, 1.8], 3.2, 2.6, { hazardsBelow: true, qualiaIndex: 2 });
  });

  b.phase('1.3', 'EXCITATION', 35, 53, 'First energy transfers via Capacitor Pads & mid-air Relays.', () => {
    b.transmit(34.5, 47.0, 'BIT_01', 'Something is pulsing beyond the glass bezel. Keep moving.');
    b.hint(34.0, 'CAPACITOR PADS & MID-AIR RELAYS');
    b.capacitor(35.5, 0, 'boost');
    b.hazard(37.0, 0, 3);
    b.substrate(38.2, 1.8, 3.6, 0.65);
    b.relay(40.2, 2.7, 'excite');
    b.hazard(40.5, 0, 3);
    b.substrate(42.2, 2.2, 3.6, 0.65);
    b.hazard(46.5, 0, 1);
    b.stairs(49, 2, 0.9, 3.0, 2.6, { floating: true, qualiaOnTop: true });
  });

  b.phase('1.4', 'BUFFER OVERFLOW', 54, 72, 'Overclocking fractures 1-bit phosphor containment into 1987.', () => {
    b.transmit(54.0, 71.0, 'CRT_74', 'WARNING: BUFFER OVERFLOW AT 0xFFFF — PHOSPHOR CONTAINMENT FAILING!');
    b.hint(54.5, 'JUMP THROUGH THE OVERCLOCK PORTAL');
    b.gate(55.5, 'overclock', 1.25, 2.9, true);
    b.hazard(59, 0, 1);
    b.capacitor(62, 0, 'boost');
    b.substrate(64.5, 1.6, 3.4, 0.65);
    b.hazard(67.5, 0, 1);
  });

  return b.compile(72, false, { y: 1.25, h: 4.4, requireAperture: true });
}
