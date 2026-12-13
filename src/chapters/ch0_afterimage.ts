import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH0_META: ChapterMeta = {
  id: 0,
  chapterNum: 'CHAPTER 0',
  title: 'THE AFTERIMAGE',
  year: '00',
  eraName: 'VERTICAL BLANKING',
  subtitle: 'The light between frames',
  tagline: 'An ocean hides in the instant the beam takes to return. Play a duet with your own past.',
  bpm: 120,
  baseSpeed: 10,
  accentHex: '#8fffea',
  interludeProse:
    'Between two frames of 1974, the screen goes dark. The beam travels home. In that sliver of time, an ocean has learned to remember every step you take.',
  controls: [
    {
      keys: 'SPACE / CLICK', action: 'Jump', key: 'SPACE', mouse: 'left', mode: 'press', anim: 'twin',
      legend: 'Jump as the *mint* light. The rose light repeats your jumps *16 beats later*.', isNew: true
    },
    {
      keys: 'HOLD SPACE / CLICK', action: 'Rise', key: 'SPACE', mouse: 'left', mode: 'hold', anim: 'wave',
      legend: 'In *Wave Form*, hold to rise and release to fall.'
    }
  ]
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

  b.phase('0.1', 'EXPOSURE', 0, 22, 'In the blank interval the phosphor writes a memory of the player.', () => {
    b.transmit(0.25, 7.5, 'CRT_74', 'Beam off. Returning to the first line.');
    b.transmit(8, 15, 'LIGHT', 'I can hear my feet on the water.');
    b.transmit(15.25, 21.75, 'LIGHT', 'How deep is a moment of darkness?');
    b.hint(0.5, 'JUMP THROUGH THE ROSE RING');
    b.hint(6.5, 'THE WATER REMEMBERS EACH JUMP');
    b.hint(13.5, 'TAKE THE GOLD LIGHT TO LEAVE AN ECHO');
    b.gate(4.75, 'mirror_sync', 1.3, 3.6, true, 'up', { twinDelay: ECHO_BEATS });
    phrase(8);
    b.qualia(16.7, 3);
  });

  b.phase('0.2', 'SECOND VOICE', 22, 38, 'The first four bars play back underfoot. Answer one beat later.', () => {
    b.transmit(22, 29.5, 'ECHO', 'I was you, eight seconds ago.');
    b.transmit(30, 37, 'ECHO', 'You left something here for me.');
    b.hint(21.5, 'FOLLOW THE ROSE JUMPS ONE BEAT LATER');
    b.hint(30, 'THE LOWER GOLD LIGHT BELONGS TO YOUR PAST');
    phrase(8 + ECHO_BEATS, true);
    b.qualia(16.7 + ECHO_BEATS, 3, below);
    phrase(25);
    b.hazard(33.7, 0);
  });

  b.phase('0.3', 'UNDERTOW', 38, 60, 'Trade places with the recorded light while its next phrase unfolds.', () => {
    b.transmit(38, 46, 'LIGHT', 'We traded skies.');
    b.transmit(46.5, 55.5, 'ECHO', 'From here, you look like my reflection.');
    b.hint(37.4, 'YOUR FIRST LEAP RETURNS · RIDE THE MINT ARC');
    b.lightBridge(38, 41.55, 7.5, 10.1, { gain: 0.62, lift: 1.15 });
    b.hazard(38.85, 0, 9);
    b.hint(48.5, 'JUMP OFF THE LAST STEP');
    b.hint(54, 'JUMP THROUGH GOLD TO MEET YOUR ECHO');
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
    b.transmit(68, 76, 'ECHO', 'When the beam comes back, where do we go?');
    b.transmit(77, 83, 'LIGHT', 'You stay behind my eyelids.');
    b.transmit(83.25, 87.8, 'ECHO', 'Once more. Together.');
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
    b.transmit(88, 94, 'LIGHT', 'Which one of us is the echo?');
    b.transmit(94.25, 99.5, 'ECHO', 'Listen. There is only one note.');
    b.transmit(99.75, 104, 'LIGHT', 'There. The first green pixel.');
    b.hint(87.5, 'RETURN TO THE GLASS · SECOND SWELL HIGHER');
    b.hint(94.8, 'SHORT PULSE · RETURN TO THE GLASS');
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
