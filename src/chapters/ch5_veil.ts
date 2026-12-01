import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH5_META: ChapterMeta = {
  id: 5,
  chapterNum: 'CHAPTER V',
  title: 'THE VEIL',
  year: '2038',
  eraName: 'COSMIC HORIZON',
  subtitle: 'Deep Space & The Reducing Valve',
  tagline: 'Bend subjective time to dissolve the dissociative boundary between self and cosmos.',
  bpm: 140,
  baseSpeed: 12.8,
  accentHex: '#5ef2ff',
  interludeProse:
    'Augmented humanity ventured outward into deep space—only to discover the stars are the outer appearance of a living mind. Standing at the horizon is The Veil: the ancient boundary separating self from Mind at Large.',
  controls: [
    { keys: 'SPACE / CLICK', action: 'Jump, link Synapses & surf smoothly in Wave Form' },
    { keys: 'HOLD SHIFT / RIGHT-CLICK', action: 'Chrono-Dilate — slow subjective time & music through Veil beams' }
  ]
};

export function buildChapter5(): CompiledChapter {
  const b = new ChapterBuilder(CH5_META);

  b.phase('5.1', 'OUTER = INNER', 0, 23, 'Approaching The Veil across luminous starlight filaments.', () => {
    b.transmit(0.5, 18.0, 'HORIZON', 'We flew outward into deep space—only to find the outer skin of a living mind.');
    b.capacitor(5.5, 0, 'boost');
    b.skyBridge(7.8, [1.8, 2.8, 3.6], 3.4, 2.9, { qualiaIndex: 2 });
    b.relay(17.5, 3.2, 'dash');
    b.substrate(19.8, 2.6, 3.8, 0.65);
  });

  b.phase('5.2', 'FIRST MEMBRANE', 24, 47, 'Surf in Wave Form and hold Chrono-Dilate to dissolve The Veil’s outer ring.', () => {
    b.transmit(23.5, 44.0, 'THE VEIL', 'Time is how separation measures itself. Bend the clock to slip through.');
    b.hint(23.5, 'WAVE FORM + HOLD SHIFT FOR CHRONO-DILATE SLOW MOTION');
    b.gate(25, 'double_slit');
    b.waveChannel(29, 2.6, 3.9, 1.4);
    b.veilBeam(32.5, 0, 1.0, 2.8);
    b.waveChannel(36, 0.8, 3.9, 1.4, { withQualia: true });
    b.veilBeam(39.5, 4.4, 1.0, 4.2);
    b.waveChannel(43, 2.4, 3.9, 1.4);
    b.gate(46.5, 'observer_gate');
  });

  b.phase('5.3', 'SECOND MEMBRANE', 48, 69, 'Inverted cosmic rail — outlasting the middle dissociative membrane.', () => {
    b.transmit(48.5, 67.0, 'AWARENESS', 'There is no real edge between who watches and what shines.');
    b.gate(50, 'invert_y', 2.4);
    b.ceilingHazard(54, 1);
    b.veilBeam(57.5, 3.2, 1.0, 2.5);
    b.ceilingSubstrate(60.5, 3.6, 1.2);
    b.qualia(61.0, 6.4);
    b.ceilingHazard(65, 2);
    b.gate(68.5, 'restore_y', 5.0);
  });

  b.phase('5.4', 'OPENING THE APERTURE', 70, 93, 'Final sprint as the Reducing Valve’s last iris dissolves into pure light.', () => {
    b.transmit(70.5, 92.0, 'THE VEIL', 'The boundary is thinning... let go of the border.');
    b.gate(71.8, 'overclock');
    b.veilPillar(75, 0, 1.3, 1.4);
    b.capacitor(78.5, 0, 'high');
    b.relay(81.4, 3.6, 'dash');
    b.substrate(83.6, 2.6, 4.2, 0.65);
    b.veilBeam(88, 0, 1.0, 1.5);
  });

  return b.compile(93, true);
}
