import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH0_META: ChapterMeta = {
  id: 0,
  chapterNum: 'CHAPTER VII',
  title: 'THE AFTERIMAGE',
  year: '00',
  eraName: 'BETWEEN MOMENTS',
  subtitle: 'Two Lights on Open Water',
  tagline: 'Follow a second light across an ocean with no horizon.',
  bpm: 120,
  baseSpeed: 10,
  accentHex: '#8fffea',
  interludeProse:
    'Water rises out of the dark. Your foot touches the surface. Somewhere beneath it, a second light starts to move.',
  controls: [
    {
      keys: 'SPACE / CLICK', action: 'Jump', key: 'SPACE', mouse: 'left', mode: 'press', anim: 'twin',
      legend: 'Jump as the *mint* light. The rose light follows your jumps after *16 beats*. Watch both sides.', isNew: true
    },
    {
      keys: 'HOLD SPACE / CLICK', action: 'Rise', key: 'SPACE', mouse: 'left', mode: 'hold', anim: 'wave',
      legend: 'In *Wave Form*, hold to rise and release to fall.'
    }
  ],
  secondaryAbility: 'none',
  heroStyle: 'squash'
};

// Four bars at 120 BPM are exactly 960 physics ticks. The first two phrases stay on
// flat glass so every takeoff can be reproduced by the twin, including extra jumps.
export const ECHO_BEATS = 16;
export const SYNC_BEAT = 56.75;

export function afterimageRoll(beat: number): number {
  const turn = (start: number) => {
    const t = Math.max(0, Math.min(1, (beat - start) / 3));
    return t * t * (3 - 2 * t);
  };
  return Math.PI * (turn(37.5) - turn(SYNC_BEAT));
}

export function buildChapter0(): CompiledChapter {
  const b = new ChapterBuilder(CH0_META);
  const below = { mirror: 'bottom' as const };
  // Each response starts one beat later than the previous voice. Keep the
  // replay's collision geometry identical to the part the player already passed.
  const phrase = (start: number, echo = false) => {
    const side = echo ? below : {};
    b.hazard(start + 0.7, 0, 1, side);
    b.hazard(start + 3.6, 0, 2, side);
    b.hazard(start + 5.7, 0, 1, side);
    b.hazard(start + 11.6, 0, 2, side);
  };

  b.phase('0.1', 'OPEN WATER', 0, 22, 'Enter the water and establish the first phrase of the duet.', () => {
    b.transmit(8, 17.5, 'LIGHT', 'I can hear my feet on the water.');
    b.hint(0.5, 'JUMP THROUGH THE ROSE RING');
    b.hint(13.5, 'JUMP FOR THE GOLD SPARK');
    b.gate(4.75, 'mirror_sync', 1.3, 3.6, true, 'up', { twinDelay: ECHO_BEATS });
    phrase(8);
    b.qualia(16.7, 3);
  });

  b.phase('0.2', 'SECOND VOICE', 22, 38, 'The first four bars play back underfoot. Answer one beat later.', () => {
    b.transmit(22, 30, 'ROSE LIGHT', 'I can hear you from under here.');
    b.hint(21.5, 'WATCH ROSE · JUMP ONE BEAT AFTER IT');
    b.hint(30, 'ROSE IS HEADING FOR THE LOWER SPARK');
    phrase(8 + ECHO_BEATS, true);
    b.qualia(16.7 + ECHO_BEATS, 3, below);
    phrase(25);
    b.hazard(33.7, 0);
  });

  b.phase('0.3', 'UNDERTOW', 38, 60, 'Trade sides as the second phrase unfolds.', () => {
    b.transmit(38, 46, 'LIGHT', 'We traded skies.');
    b.transmit(46.5, 55.5, 'ROSE LIGHT', 'From here, you look like my reflection.');
    b.hint(37.4, 'STAY ON THE MINT ARC');
    b.lightBridge(38, 41.55, 7.5, 10.1, { gain: 0.62, lift: 1.15 });
    b.hazard(38.85, 0, 9);
    b.hint(48.5, 'JUMP OFF THE LAST STEP');
    b.hint(54, 'JUMP THROUGH GOLD TO SYNC BOTH LIGHTS');
    phrase(25 + ECHO_BEATS, true);
    b.hazard(33.7 + ECHO_BEATS, 0, 1, below);
    // Answer the second voice on a rising staircase, then fall back to the seam.
    b.hazard(42.6, 0, 2);
    b.substrate(45.65, 0, 9.5, 1.2);
    b.substrate(47.7, 0, 13.75, 2.4);
    b.hazard(50.7, 0, 3);
    b.hazard(53.6, 0, 2);
    b.gate(SYNC_BEAT, 'twin_shift', 1.3, 3.6, true, 'up', { twinDelay: 0 });
  });

  b.phase('0.4', 'ZERO DELAY', 60, 88, 'The two voices lock, then draw the same waveform on opposite sides of the horizon.', () => {
    b.transmit(60, 67.5, 'LIGHT', 'One footfall. Two skies.');
    b.transmit(77, 83, 'LIGHT', 'There is a low hum beneath the water.');
    b.transmit(83.25, 87.8, 'ROSE LIGHT', 'Once more. Together.');
    b.hint(59.5, 'BOTH JUMP NOW · WATCH BOTH SIDES');
    b.hint(65.5, 'JUMP THROUGH CYAN TO BECOME A WAVE');
    b.hint(69.75, 'HOLD TO RISE · RELEASE TO GLIDE DOWN');
    b.hint(83, 'RISE THROUGH BOTH LENSES');
    b.hazard(61.7, 0, 1, below);
    b.hazard(63.6, 0, 2);
    b.hazard(65.6, 0, 2, below);
    b.hazard(65.7, 0);
    b.gate(68.75, 'double_slit', 1.3, 3.7, true);
    const lens = { visualStyle: 'optical_aperture' as const };
    const reflection = { ...lens, ...below };
    b.waveChannel(72.35, 1.4, 5.2, 1.3, lens);
    b.waveChannel(73, 1.5, 4.9, 1.3, reflection);
    b.hazard(74.65, 1.6, 3, { dir: 'down', ...below, visualStyle: 'caustic_knot' });
    b.waveChannel(77.4, 2.5, 5.3, 1.3, reflection);
    b.qualia(77.6, 5.6, below);
    b.waveChannel(78.1, 1.6, 5.5, 1.3, lens);
    b.hazard(80.9, 0, 2, { visualStyle: 'caustic_knot' });
    b.hazard(81, 4.6, 1, { dir: 'down', ...below, visualStyle: 'caustic_knot' });
    b.waveChannel(83.5, 0, 3.8, 1.3, reflection);
    b.waveChannel(86.5, 1.8, 4.9, 1.3, lens);
    b.waveChannel(86.5, 1.8, 4.9, 1.3, reflection);
  });
  b.phase('0.5', 'STANDING WAVE', 88, 104, 'Three answering swells and one last climb through both apertures.', () => {
    b.transmit(94.25, 99.5, 'ROSE LIGHT', 'Listen. There is only one note.');
    b.transmit(100.5, 104, 'LIGHT', 'There. A green line.');
    b.hint(87.5, 'RELEASE TO SINK · RISE FOR THE NEXT LENS');
    b.hint(94.8, 'SHORT PULSE · RELEASE TO SINK');
    b.hint(100, 'ONE LAST SWELL THROUGH BOTH RINGS');

    // The near lip belongs to one voice, the far lip to the other.
    // The low openings in between let both waves settle before the next press.
    const mint = { visualStyle: 'optical_aperture' as const };
    const rose = { ...mint, ...below };
    b.waveChannel(88.75, 0, 2.45, 1.3, rose);
    b.waveChannel(90.35, 2.45, 3.75, 1.4, mint);
    b.waveChannel(90.9, 2.35, 3.6, 1.35, rose);
    b.waveChannel(92.7, 0, 2.3, 1.3, mint);
    b.waveChannel(94.4, 3.55, 3.65, 1.45, rose);
    b.waveChannel(95.1, 3.1, 4.18, 1.35, mint);
    b.waveChannel(96.8, 0, 2.1, 1.3, rose);
    b.waveChannel(98.1, 1.35, 3.3, 1.4, mint);
    b.waveChannel(98.45, 1.3, 3.25, 1.3, rose);
    b.waveChannel(100.35, 0, 2.25, 1.4, mint);
    b.waveChannel(102.55, 2.35, 3.95, 1.5, mint);
    b.waveChannel(102.55, 2.35, 3.95, 1.5, rose);
  });
  return b.compile(104, false, { y: 1.3, h: 4.9, requireAperture: true });
}
