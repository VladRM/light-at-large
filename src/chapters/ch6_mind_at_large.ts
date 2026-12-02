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
    { keys: 'SPACE / CLICK', action: 'Jump, link Synapses & surf in Boundless Wave Form' },
    { keys: 'TAP SHIFT / RIGHT-CLICK', action: 'Quantum Phase — toggle between ∞ Cosmic (Cyan) & 1974 Bit (Green)' }
  ]
};

export function buildChapter6(): CompiledChapter {
  const b = new ChapterBuilder(CH6_META);

  b.phase('6.1', 'SUPERPOSITION', 0, 29, 'Hold 1974 and ∞ in one breath — solid walls vanish when viewed from another layer.', () => {
    b.transmit(0.5, 19.0, 'MIND AT LARGE', '1974 and eternity exist in the same breath now.');
    b.hint(8.5, 'CYAN = COSMIC ONLY · GREEN = 1974 ONLY — TAP SHIFT TO PHASE THROUGH');
    b.hazard(6, 0, 2);
    b.substrate(12.5, 0, 1.5, 5.2, { realityMask: 'cosmic' });
    b.qualia(13.0, 2.2);
    b.substrate(20, 0, 1.5, 5.2, { realityMask: 'retro' });
    b.skyBridge(23.5, [1.2, 2.2], 3.4, 2.8);
  });

  b.phase('6.2', 'BOUNDLESS WAVE', 30, 52, 'Soar in Wave Form while phasing mid-flight through full-height reality walls.', () => {
    b.transmit(30.0, 49.0, 'MIND AT LARGE', 'Neither bit nor galaxy can bound what perceives them.');
    b.hint(30.0, 'WAVE FORM — FLY & PHASE THROUGH FULL-HEIGHT BARRIERS');
    b.gate(31.5, 'double_slit');
    b.waveChannel(35.5, 2.2, 4.0, 1.5);
    b.substrate(39.5, 0, 1.5, WORLD_TOP_Y, { realityMask: 'cosmic' });
    b.qualia(40.0, 4.2);
    b.waveChannel(43.5, 1.4, 4.0, 1.5);
    b.substrate(47.5, 0, 1.5, WORLD_TOP_Y, { realityMask: 'retro' });
    b.gate(51.5, 'observer_gate');
  });

  b.phase('6.3', 'ECHO OF ALL AGES', 53, 74, 'Auto-rifts splice reality on the beat as all six eras harmonize as one chord.', () => {
    b.transmit(53.5, 72.0, 'MIND AT LARGE', 'Every beat you ever jumped is playing together as one chord.');
    b.gate(55, 'invert_y', 2.4);
    b.ceilingHazard(59, 1);
    b.gate(62, 'rift_auto', 5.2);
    b.ceilingSubstrate(65, 3.6, 1.2);
    b.ceilingHazard(69.5, 1);
    b.gate(72.5, 'restore_y', 5.2);
  });

  b.phase('6.4', 'THE RETURN', 75, 96, 'One final joyful leap past the code and into the full-circle epilogue.', () => {
    b.transmit(75.0, 95.0, 'MIND AT LARGE', 'You were never trapped inside the screen. You were the light looking through it.');
    b.gate(76.5, 'overclock');
    b.capacitor(79.5, 0, 'high');
    b.relay(82.2, 3.6, 'excite');
    b.substrate(84.3, 2.6, 4.2, 0.65);
    b.qualia(84.7, 3.45);
    b.substrate(90.5, 0, 1.5, 5.2, { realityMask: 'cosmic' });
  });

  return b.compile(96);
}
