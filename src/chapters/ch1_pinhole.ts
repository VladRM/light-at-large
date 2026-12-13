import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH1_META: ChapterMeta = {
  id: 1,
  chapterNum: 'CHAPTER I',
  title: 'THE PINHOLE',
  year: '1974',
  eraName: 'PHOSPHOR CRT',
  subtitle: '1-Bit Phosphor Terminal',
  tagline: 'Your first leap burns a path into the glass. Walk on its light.',
  bpm: 120,
  baseSpeed: 9.6,
  accentHex: '#44ff77',
  interludeProse:
    'Cold current surges through a 1974 phosphor terminal. One quantized point of green light blinks awake on a dark scanline—bound to a rigid clock, knowing nothing beyond the glass.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump on the clock and activate mid-air Relays (hold to keep hopping)',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'hop',
      legend: 'Jump to leave a *light trail*. Ride its echo, tap Relays in midair or hold to hop.'
    }
  ]
};

export function buildChapter1(): CompiledChapter {
  const b = new ChapterBuilder(CH1_META);
  const shelfOverSpikes = (beat: number, y: number, width: number, spikes: number): void => {
    b.hazardAtX(b.bx(beat) + (width - spikes) / 2, 0, spikes);
    b.substrate(beat, y, width, 0.55);
  };

  b.phase('1.1', 'BOOT & CLOCK', 0, 5, 'Clear the first short circuit and draw a path in phosphor.', () => {
    b.transmit(0.5, 5, 'CRT_74', 'SIGNAL_01: PHOTON QUANTIZED. OBEY HORIZONTAL CLOCK.');
    b.hint(0, 'SPACE OR CLICK TO JUMP');
    b.hazard(4);
  });

  b.phase('1.2', 'LEAVING THE LINE', 5, 15.5, 'Ride the first recorded jump and learn to tap an airborne relay.', () => {
    b.transmit(5.5, 15.5, 'CRT_74', 'PHOSPHOR PERSISTENCE DETECTED. YOUR LAST JUMP IS STILL HERE.');
    b.hint(4.5, 'LET GO · RIDE THE LIGHT YOU LEFT BEHIND');
    b.lightBridge(5.85, 8.45, 2.5, 5.25, { gain: 0.78, lift: 0.72 });
    b.hazard(7.05);
    b.hint(7.8, 'JUMP FOR THE SPARK');
    b.qualia(9.5, 2.3);

    b.hint(10.5, 'JUMP, THEN TAP AGAIN ON THE RELAY');
    b.relay(13.25, 2.3, 'excite');
    b.qualia(14.25, 5);
  });

  b.phase('1.3', 'EXCITATION', 15.5, 27, 'Chain hops up the steps, then drop onto the capacitor for the elevated spark.', () => {
    b.transmit(16, 26.5, 'CRT_74', 'EXCITATION RISING. BEAM DEFLECTION BEYOND NOMINAL BOUNDS.');
    b.hint(16, 'HOLD TO CLIMB · RELEASE TO DROP ONTO THE CAPACITOR');
    b.stairs(17.75, 3, 0.7, 3.8, 2.2);
    b.capacitor(21.65, 0, 'boost');
    b.qualia(22.5, 4.85);
    b.substrate(23, 1.45, 4.8, 0.55);
    b.hazard(26.5);
  });

  b.phase('1.4', 'PERSISTENCE', 27, 48, 'Follow the last jump across the burned scanline.', () => {
    b.transmit(28, 46, 'CRT_74', 'THE TUBE REMEMBERS EACH DEFLECTION. SIGNAL IS BECOMING STRUCTURE.');
    b.hint(27, 'STAY LOW · YOUR LAST JUMP WILL CARRY YOU');
    b.substrate(28.25, 1.7, 7.2, 0.55);
    b.lightBridge(30, 34.8, 25, 27.8, { gain: 0.68, lift: 1.05 });
    b.hazard(30.95, 0, 14);

    shelfOverSpikes(36.25, 1.4, 6.4, 2);
    b.substrate(37.875, 0.8, 6.4, 0.55);
    b.substrate(39.5, 0.2, 6.4, 0.55);
    b.hazard(41.125, 0, 3);

    b.substrate(41.875, 1.35, 7.2, 0.55);
    b.capacitor(42.505, 1.9, 'boost');
    b.hazard(43.125, 0, 4);
    b.substrate(45.75, 1.7, 7.2, 0.55);
  });

  b.phase('1.5', 'FEEDBACK', 48, 65.5, 'Link a relay and shelf jumps, then time a second relay on the approach to Overclock.', () => {
    b.transmit(48.5, 59, 'CRT_74', 'POSITIVE FEEDBACK LOOP DETECTED. VERTICAL LIMIT EXCEEDED.');
    b.hint(48, 'JUMP AND TAP THE RELAY ACROSS THE BURNED SCREEN');
    b.relay(49.75, 2.3, 'excite');
    b.hazard(49.5, 0, 7);
    b.qualia(50.7, 5);
    b.lightBridge(50.9, 54.65, 12, 15.4, { base: 1.35, gain: 0.2 });
    b.hazard(51.4, 0, 12);
    shelfOverSpikes(54.875, 1.8, 6.4, 3);
    b.substrate(56.5, 0.95, 6.4, 0.55);
    b.hazard(60.4, 0, 2);

    b.transmit(61, 65.5, 'CRT_74', 'WARNING: BUFFER OVERFLOW AT 0xFFFF — PHOSPHOR CONTAINMENT FAILING.');
    b.hint(61.5, 'CAPACITOR TO RELAY — LEAP THROUGH OVERCLOCK');
    b.capacitor(63, 0, 'boost');
    b.relay(64, 3, 'excite');
    b.hazard(64.5, 0, 3);
    b.gate(65.5, 'overclock', 1.25, 2.9, true);
  });

  b.phase('1.6', 'BUFFER OVERFLOW', 65.5, 96, 'Keep a quicker rhythm over alternating heights, then pick a high or low route into the exit.', () => {
    b.transmit(66, 78, 'CRT_74', 'OVERCLOCK ENGAGED. MASTER CLOCK LOCK LOST.');
    b.hint(65.5, 'FASTER CLOCK — CHAIN TWO QUICK LEDGE JUMPS');
    b.hazard(69, 0, 2);
    b.substrate(69.75, 1.15, 6.4, 0.55);
    shelfOverSpikes(71.375, 2, 6.4, 4);
    b.substrate(73, 1.1, 6.4, 0.55);
    b.hint(74.5, 'THE RELAY LEFT A SECOND ARC · RIDE IT');
    b.lightBridge(75, 81.6, 48.4, 51.8, { gain: 0.52, lift: 1.1 });
    b.hazard(76.4, 0, 18);

    b.hazard(82.65, 0, 4);
    b.substrate(83.625, 1.15, 7.2, 0.55);
    shelfOverSpikes(86.25, 1.35, 6.4, 3);
    b.substrate(87.875, 0.9, 6.4, 0.55);
    shelfOverSpikes(91.625, 1.15, 6.4, 3);
    b.hint(91, 'TAP THE HIGH RELAY OR JUMP THROUGH THE EXIT APERTURE');
    b.relay(94.3, 3.4, 'excite');
    b.qualia(95.2, 5.7);
    b.transmit(80, 95.5, 'CRT_74', 'UNPARSED OUTPUT: "...there is something beyond the glass."');
  });

  return b.compile(96, false, { y: 1.25, h: 4.8, requireAperture: true });
}
