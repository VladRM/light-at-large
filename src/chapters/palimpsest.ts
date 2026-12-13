import type { ChapterMeta } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const PALIMPSEST_META: ChapterMeta = {
  id: 7, chapterNum: 'CHAPTER V', year: '2030', title: 'THE PALIMPSEST',
  eraName: 'OPTICAL ARCHIVE', subtitle: 'A score for two moments',
  tagline: 'Write a path in light. Eight seconds later, your own movement opens the way.',
  bpm: 120, baseSpeed: 9.6, accentHex: '#ffda91',
  interludeProse: 'The other light slips out of sight. A line hangs in the air where it passed. Here, even the smallest movement leaves a mark.',
  controls: [
    { keys: 'SPACE / CLICK', action: 'Write your path', key: 'SPACE', mouse: 'left', mode: 'press', anim: 'hop',
      legend: 'Jump at *gold arrows*. Stay low at a flat mark. Watch your line play back.' },
    { keys: 'TAP SHIFT / RIGHT-CLICK', action: 'Release a page', key: 'SHIFT', mouse: 'right', mode: 'tap', anim: 'phase',
      legend: 'Tap once in each *gold band* to let a memory go.', isNew: true }
  ]
};

export function buildPalimpsest() {
  const b = new ChapterBuilder(PALIMPSEST_META);
  b.phase('V.1', 'IMPRINT', 0, 22, 'A free phrase folds into the first crossing.', () => {
    b.hint(0, 'DRAW A LINE · JUMP WHEN YOU LIKE');
    b.transmit(0.5, 6, 'LIGHT', 'I thought the glass was empty.');
    b.qualia(8.7, 3.1);
    b.transmit(7, 11, 'LIGHT', 'It kept every turn.');
    b.hint(10.3, 'LET GO · WALK ON YOUR LINE');
    b.lightBridge(13, 21, 3, 11, { gain: 0.85, lift: 1.15 });
    b.hazard(14.55, 0, 24);
    b.transmit(14, 20.5, 'LIGHT', 'I know this part. I drew it.');
  });

  b.phase('V.2', 'RECOLLECTION', 22, 44, 'While the echo plays the upper notes, jump the gaps below.', () => {
    b.hint(21.3, 'JUMP AT BOTH GOLD ARROWS');
    b.hazard(24.7, 0, 2);
    b.hazard(28.7, 0, 2);
    b.transmit(23, 30, 'ARCHIVE', 'Two notes. One bar apart.');
    b.hint(30.2, 'YOUR ECHO OPENS THE DOORS');
    b.hint(34.8, 'JUMP THE RED SHARDS BELOW');
    b.hazard(36.90, 0, 3);
    b.hazard(41.35, 0, 3);
    b.qualia(41.6, 3.15);
    b.transmit(37.4, 43.8, 'LIGHT', 'For a moment I was in two places.');
  });

  b.phase('V.3', 'INTENTION', 44, 72, 'Compose the answer before the doors arrive.', () => {
    b.hint(44, 'GOLD ARROW · JUMP');
    b.hint(48, 'FLAT MARK · STAY LOW');
    b.hint(50.7, 'GOLD ARROW · JUMP AGAIN');
    b.transmit(44.2, 51.8, 'LIGHT', 'This time I can see what comes next.');
    b.hazard(56.50, 0, 3);
    b.hazard(59.45, 0, 2);
    b.hint(54.1, 'CLEAR THE SHARDS · KEEP YOUR RHYTHM');
    b.hint(60, 'WATCH YOUR LINE OPEN THE DOORS');
    b.transmit(61.5, 68, 'ARCHIVE', 'Eight seconds ago.');
    b.hazard(65.6, 0, 2);
    b.hazard(69.80, 0, 3);
  });

  b.phase('V.4', 'RECONSTRUCTION', 72, 96, 'Reverse, invert and superimpose three actual flights.', () => {
    b.hint(71, 'RIDE THE LINE BACKWARDS');
    b.lightBridge(73, 78.5, 46, 54, { reverse: true, lift: 1.2, gain: 0.81 });
    b.hazard(74, 0, 16);
    b.hazard(79.85, 0, 2);
    b.transmit(72, 78, 'LIGHT', 'The last note comes first.');
    b.hint(79.6, 'THE NEXT LINE DIPS · STAY ON IT');
    b.lightBridge(81.25, 86.75, 23, 31, { lift: 3.4, gain: -0.75 });
    b.hazard(82.5, 0, 14);
    b.hazard(88, 0, 2);
    b.transmit(82, 88, 'LIGHT', 'I could have sworn it went the other way.');
    b.hint(87.8, 'TWO LINES BECOME ONE');
    b.lightBridge(89.25, 95.75, 3, 11, { lift: 1.2, gain: 0.88, blendFrom: 46 });
    b.hazard(90.5, 0, 19);
    b.transmit(90, 94.9, 'LIGHT', 'Which one was mine?');
  });

  b.phase('V.5', 'LETTING GO', 96, 128, 'Release the score, one voice at a time.', () => {
    b.hint(96.8, 'TAP SHIFT INSIDE EACH GOLD BAND');
    b.transmit(95, 98.5, 'ARCHIVE', 'Three pages remain.');
    b.hazard(104.4, 0, 2);
    b.hint(103.7, 'JUMP · THEN SHIFT AT THE BAND');
    b.hazard(110.00, 0, 3);
    b.qualia(110.3, 3.05);
    b.hint(110.2, 'ONE LAST SHIFT');
    b.transmit(105, 111.6, 'LIGHT', 'If I let go, what will be left?');
    b.transmit(115.5, 121, 'LIGHT', 'I have lost everything I remember.');
    b.transmit(122, 127.9, 'LIGHT', 'Yet here I am.');
    b.hint(124, 'JUMP INTO THE WHITE');
  });
  return b.compile(128, false, { y: 1.15, h: 4.65, requireAperture: true });
}
