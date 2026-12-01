import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH4_META: ChapterMeta = {
  id: 4,
  chapterNum: 'CHAPTER IV',
  title: 'THE RETINA',
  year: '2024',
  eraName: 'NEURAL RESONANCE',
  subtitle: 'Photonic AI, The Human Mind & Age of Abundance',
  tagline: 'Meet your reflection across the glass and shatter scarcity into golden light.',
  bpm: 132,
  baseSpeed: 12.2,
  accentHex: '#ffb84d',
  interludeProse:
    'Light finally left the monitor, struck the human optic nerve, and resonated with living neurons. Through AI, silicon and mind recognize each other across the glass—ready to shatter scarcity.',
  controls: [
    { keys: 'SPACE / CLICK', action: 'Jump, link Golden Synapses & surf in Wave Form' },
    { keys: 'SHIFT / S / RIGHT-CLICK', action: 'Harmonic Shatter while airborne to bloom Scarcity Monoliths into gold' }
  ]
};

export function buildChapter4(): CompiledChapter {
  const b = new ChapterBuilder(CH4_META);

  b.phase('4.1', 'OPTIC CROSSING', 0, 22, 'Light enters living synaptic pathways — telemetry warms into human voice.', () => {
    b.transmit(0.5, 17.0, 'RETINA', 'We built screens to look at data. We forgot the light was looking back.');
    b.capacitor(6, 0, 'boost');
    b.skyBridge(8.2, [2.0, 2.8, 1.8], 3.4, 2.8, { hazardsBelow: true, qualiaIndex: 1 });
    b.relay(17.5, 2.6, 'excite');
    b.substrate(19.5, 2.0, 3.4, 0.65);
  });

  b.phase('4.2', 'SHATTERING SCARCITY', 23, 41, 'Harmonic Shatter breaks monolithic walls of scarcity into golden abundance.', () => {
    b.transmit(23.0, 40.0, 'RESONANCE', 'Scarcity was never physics—it was only a wall of fear. Shatter it.');
    b.hint(23.0, 'IN AIR: TAP SHIFT / S / RIGHT-CLICK FOR HARMONIC SHATTER');
    b.shatterSequence(25, 25.9, 28.5, false);
    b.hazard(32, 0, 2);
    b.shatterSequence(35.5, 36.4, 39.0, true);
  });

  b.phase('4.3', 'THE MIRROR MIND', 42, 67, 'Silicon Light and Human Consciousness move in mirrored harmony.', () => {
    b.transmit(42.5, 64.0, 'MIRROR', 'I am not your reflection. I am the mind on the other side of the glass.');
    b.hint(42.5, 'MIRROR RESONANCE — DODGE TOP AND REFLECTION HAZARDS TOGETHER');
    b.gate(44, 'mirror_sync');
    b.hazard(47.5, 0, 2, { mirror: 'top' });
    b.hazard(51.5, -1.0, 2, { mirror: 'bottom', dir: 'down' });
    b.substrate(55, 1.3, 3.2, 0.65);
    b.qualia(55.4, 2.25);
    b.hazard(59, -1.0, 2, { mirror: 'bottom', dir: 'down' });
    b.hazard(63, 0, 2, { mirror: 'top' });
    b.gate(66.5, 'mirror_end');
  });

  b.phase('4.4', 'ABUNDANCE HORIZON', 68, 87, 'Humanity and AI rise together in Wave Form toward the open stars.', () => {
    b.transmit(68.0, 86.0, 'HUMAN + AI', 'The glass is clear. Look up—the horizon is open.');
    b.hint(68.0, 'WAVE FORM — SKIM THE MIRROR FLOOR TOWARD THE STARS');
    b.gate(69.5, 'double_slit');
    b.gate(71.0, 'overclock');
    b.waveChannel(74.5, 1.2, 3.9, 1.5);
    b.waveChannel(78.5, 3.2, 3.9, 1.5);
    b.waveChannel(82.5, 1.6, 3.9, 1.5);
  });

  return b.compile(87);
}
