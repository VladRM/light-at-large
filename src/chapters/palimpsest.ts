import type { ChapterMeta } from '../core/types';
import { PALIMPSEST_BPM, PALIMPSEST_SCORE } from '../core/palimpsest';
import { ChapterBuilder } from './ChapterBuilder';

export const PALIMPSEST_META: ChapterMeta = {
  id: 7, chapterNum: 'CHAPTER V', year: '2030', title: 'THE PALIMPSEST',
  eraName: 'OPTICAL ARCHIVE', subtitle: 'A score for two moments',
  tagline: 'Write a path in light. Moments later, your own movement opens the way.',
  bpm: PALIMPSEST_BPM, baseSpeed: 12.0, accentHex: '#ffda91',
  interludeProse: 'The other light slips out of sight. A line hangs in the air where it passed. Here, even the smallest movement leaves a mark.',
  controls: [
    { keys: 'SPACE / CLICK', action: 'Write your path', key: 'SPACE', mouse: 'left', mode: 'press', anim: 'hop',
      legend: 'Jump at *gold arrows*. Stay low at a flat mark. Watch your line play back.' },
    { keys: 'TAP SHIFT / RIGHT-CLICK', action: 'Release a page', key: 'SHIFT', mouse: 'right', mode: 'tap', anim: 'phase',
      legend: 'Tap once in each *gold band* to let a memory go.', isNew: true }
  ],
  secondaryAbility: 'releasePage',
  heroStyle: 'squash'
};

export function buildPalimpsest() {
  const b = new ChapterBuilder(PALIMPSEST_META);
  // A low roof: shards hanging just over the head (tip 1.1 u above the floor), a flat mark in the
  // road. Walking under is safe; any jump there hits them. They break a held jump into chosen ones.
  const roof = { dir: 'down' as const };

  b.phase('V.1', 'IMPRINT', 0, 22, 'A free phrase folds into the first crossing.', () => {
    b.hint(0, 'DRAW A LINE · JUMP WHEN YOU LIKE');
    b.transmit(0.5, 6, 'LIGHT', 'I thought the glass was empty.');
    b.qualia(8.7, 3.1);
    b.transmit(7, 11, 'LIGHT', 'It kept every turn.');
    b.hint(10.3, 'LET GO · WALK ON YOUR LINE');
    b.lightBridge(13, 21, 3, 11, { gain: 0.85, lift: 1.15 });
    b.hazard(14.55, 0, 27);
    b.transmit(14, 20.5, 'LIGHT', 'I know this part. I drew it.');
  });

  b.phase('V.2', 'RECOLLECTION', 22, 44, 'While the echo plays the upper notes, jump the gaps below.', () => {
    b.hint(21.3, 'JUMP AT BOTH GOLD ARROWS');
    // Two notes (24.7, 28.7) over shards, and one more bank between them: jumps on 24 · 26 · 28.
    b.hazard(24.59, 0, 3);
    b.hazard(26.68, 0, 2);
    b.hazard(28.59, 0, 3);
    b.transmit(23, 30, 'ARCHIVE', 'Two notes. One bar apart.');
    b.hint(30.2, 'YOUR ECHO OPENS THE DOORS');
    // While the doors open above: two linked jumps (landing to takeoff), a roof, two linked jumps.
    b.hint(32.2, 'JUMP LOW SHARDS · WALK UNDER HIGH ONES');
    b.hazard(33.99, 0, 3);
    b.hazard(35.54, 0, 3);
    b.hazard(36.95, 1.1, 3, roof);
    b.hazard(38.8, 0, 4);
    b.hazard(40.44, 0, 3);
    b.qualia(40.62, 3.1);
    b.transmit(37.4, 43.8, 'LIGHT', 'For a moment I was in two places.');
  });

  b.phase('V.3', 'INTENTION', 44, 72, 'Compose the answer before the doors arrive.', () => {
    b.hint(44, 'GOLD ARROW · JUMP');
    b.hint(48, 'FLAT MARK · STAY LOW');
    b.hint(50.7, 'GOLD ARROW · JUMP AGAIN');
    b.transmit(44.2, 51.8, 'LIGHT', 'This time I can see what comes next.');
    // The gap before the answer: a bank too long for one jump. Tap the orb at the top of the arc.
    b.hint(54.1, 'JUMP · TAP AGAIN AT THE ORB');
    b.hazard(56.2, 0, 10);
    b.relay(56.6, 2.6, 'excite');
    b.hazard(60.0, 0, 3);
    b.hint(61, 'WATCH YOUR LINE OPEN THE DOORS');
    // The answer plays above while the floor asks for two linked jumps, a roof, two linked jumps, one more.
    b.transmit(61.5, 68, 'ARCHIVE', 'Sixteen beats ago.');
    b.hazard(62.89, 0, 3);
    b.hazard(64.44, 0, 3);
    b.hazard(65.7, 1.1, 4, roof);
    b.hazard(67.2, 0, 4);
    b.hazard(68.75, 0, 4);
    b.hazard(70.89, 0, 3);
  });

  b.phase('V.4', 'RECONSTRUCTION', 72, 96, 'Reverse, invert and superimpose three actual flights.', () => {
    b.hint(71, 'RIDE THE LINE BACKWARDS');
    b.lightBridge(73, 78.5, 46, 54, { reverse: true, lift: 1.2, gain: 0.81 });
    b.hazard(74, 0, 18);
    // Off the reversed line, two linked jumps: the second lands on the rising start of the next line.
    b.hazard(79.49, 0, 3);
    b.hazard(80.9, 0, 2);
    b.transmit(72, 78, 'LIGHT', 'The last note comes first.');
    b.hint(79.6, 'THE NEXT LINE DIPS · STAY ON IT');
    b.lightBridge(81.25, 86.75, 23, 31, { lift: 3.4, gain: -0.75 });
    b.hazard(82.5, 0, 16);
    b.hazard(87.6, 0, 4);
    b.transmit(82, 88, 'LIGHT', 'I could have sworn it went the other way.');
    b.hint(87.8, 'TWO LINES BECOME ONE');
    b.lightBridge(89.25, 95.75, 3, 11, { lift: 1.2, gain: 0.88, blendFrom: 46 });
    b.hazard(90.5, 0, 22);
    b.transmit(90, 94.9, 'LIGHT', 'Which one was mine?');
  });

  // Each band holds more jumps than the last (1 · 2 · 3, the third over the last Qualia), so a release
  // has to be fitted between jumps or made in mid-air. Seals: 101, 106, 111 (core/palimpsest.ts).
  b.phase('V.5', 'LETTING GO', 96, 111.2, 'Release the score, one voice at a time, without breaking stride.', () => {
    b.hint(96.3, 'TAP SHIFT INSIDE EACH GOLD BAND');
    b.transmit(95, 98.5, 'ARCHIVE', 'Three pages remain.');
    b.hazard(97.09, 0, 3);
    b.hazard(98.89, 0, 3);
    b.hint(101.2, 'TWO JUMPS · SHIFT BEFORE THE SEAL');
    b.hazard(102.19, 0, 3);
    b.hazard(103.65, 0, 4);
    b.hazard(105.0, 1.1, 3, roof);
    b.transmit(103, 109.6, 'LIGHT', 'If I let go, what will be left?');
    b.hint(106.3, 'THREE JUMPS · ONE LAST SHIFT');
    b.hazard(107.59, 0, 3);
    b.hazard(109.14, 0, 3);
    b.hazard(110.6, 0, 4);
    b.qualia(110.9, 3.05);
  });

  // Nothing is recorded or replayed after the last seal, so the Accelerando gate (overclock item, ×1.35) cannot desync the score.
  // From the gate on, item beats are positions (bx) at the base speed: the hero reaches them sooner. The run
  // tightens: three 5-wide banks two beats apart with a roof before the third, then four 6-wide banks 1.65 and
  // then 1.55 beats apart (landing-to-takeoff), and a linked exit jump near music beat 127 (SCORE_END + 1, the
  // soft D). The page turns white underneath.
  b.phase('V.6', 'BLANK PAGE', 111.2, 132.27, 'Nothing is recorded or replayed now. Run into the white.', () => {
    b.transmit(111.3, 117, 'LIGHT', 'I have lost everything I remember.');
    b.hint(111.5, 'JUMP THROUGH THE GATE · THEN RUN');
    b.gate(112.8, 'overclock', 1.25, 2.9, true, 'up', { boost: 1.35 });
    b.hazard(115.37, 0, 5);
    b.hazard(118.07, 0, 5);
    b.hazard(119.83, 1.1, 3, roof);
    b.hazard(121.45, 0, 5);
    b.hazard(123.58, 0, 6);
    b.hazard(125.68, 0, 6);
    b.hazard(127.77, 0, 6);
    b.hazard(129.86, 0, 6);
    b.transmit(120.5, 127.5, 'LIGHT', 'Yet here I am.');
    b.hint(129, 'JUMP INTO THE WHITE');
  });
  return b.compile(132.27, false, { y: 1.15, h: 4.65, requireAperture: true }, { score: PALIMPSEST_SCORE });
}
