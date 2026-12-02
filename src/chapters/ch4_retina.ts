import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH4_META: ChapterMeta = {
  id: 4,
  chapterNum: 'CHAPTER IV',
  title: 'THE RETINA',
  year: '2024',
  eraName: 'PHOTONIC RESONANCE',
  subtitle: 'Biological Optics, the Echo Twin & the Mind on the Other Side of the Glass',
  tagline: 'Cross the display glass into a living eye — and find someone looking back.',
  bpm: 132,
  baseSpeed: 12.2,
  accentHex: '#ffb84d',
  interludeProse:
    'The light left the display glass and did not stop: through a widening pupil, down the optic nerve of a living eye. Under the obsidian glass waits a second mind — not a reflection, a partner. It echoes you, then calls to you, then moves with you, until two sides of the glass carry one wave.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump on the beat (your twin echoes it) · tap mid-air on Synapse Rings · hold to surf in Wave Form'
    }
  ]
};

/**
 * CHAPTER IV — THE RETINA (2024 · Photonic Resonance)
 * Beats 0–94 (132 BPM, 12.2 u/s, 1 beat = 5.545 u, ~42.7 s). No speed changes: x and musicTime stay
 * locked, so every pupil, twin prism and twin cue is a fixed point in the song.
 *
 * The chapter is a warm human/AI duet built around ONE idea: the Echo Twin, a second mind under the
 * glass. It echoes you (4.2), leads you (4.3), then moves with you (4.4). Only one button: every input
 * lands on a beat or a deliberate half-beat, and the twin turns your jumps into a canon.
 *  - Ground jumps (floor or glass span) echo to the twin; Synapse Ring taps are yours alone.
 *  - Single prisms sit at n + 0.75 (jump on n); a jump is 1.54 beats long, so your own jumps can be
 *    1.5 beats apart (dotted rhythm) but never 1 beat apart.
 * Universal Portal Jump Law: mirror_sync, the three twin_shifts, double_slit and the exit aperture are
 * elevated (y ≥ 1.25, requireAperture) and must be jumped / flown through, each after ~2 beats of clear
 * runway.
 */
export function buildChapter4(): CompiledChapter {
  const b = new ChapterBuilder(CH4_META);

  // =========================================================================
  // PHASE 4.1 — OPTIC CROSSING (Beats 0 – 18)
  // The light passes the display glass into the eye: one great raised pupil, then the optic
  // nerve firing node to node. A welcoming warm-up for the one button.
  // =========================================================================
  b.phase(
    '4.1',
    'OPTIC CROSSING',
    0,
    18,
    'The light enters a living eye through a breathing pupil, then races down the optic nerve, firing node to node.',
    () => {
      b.transmit(0.5, 9.5, 'RETINA', 'We built screens to look at data. We forgot the light was looking back.');
      b.transmit(10.0, 17.5, 'LIGHT', 'The eye opened to let me in. Now I am racing down its optic nerve.');
      b.hint(2.0, 'THE EYE OPENS AHEAD — THE PUPIL BREATHES WITH THE SONG');
      b.hint(5.0, 'JUMP ON THE BEAT — THROUGH THE PUPIL, INTO THE EYE');
      b.hint(8.5, 'TAP SPACE IN MID-AIR ON EACH SYNAPSE RING');

      // THE retina (beat 7.75, jump on 7): one big raised pupil, after seven beats of calm runway so it can
      // be seen coming. The aperture stop sits above the floor (opening 1.4 – 5.2 u at arrival), so walking
      // under it dies; it dilates on the "a" of the beat, exactly when the apex of an on-beat jump arrives.
      // Physics: light enters the eye only through the pupil's centre. Story: the light enters the eye.
      b.irisGate(7.75, 3.3, 3.8, { minOpening: 0.6, phaseBeats: 1.75, periodBeats: 2 });

      // The optic nerve — saltatory conduction (beats 10 – 15). Jump on 10, then tap the Golden Synapse
      // Rings on 11, 12.5 and 14: each node re-fires the signal every 1.5 beats (a dotted rhythm), like an
      // action potential hopping between nodes of Ranvier. Beneath: the optic disc, the blind spot, where
      // no photoreceptor lives (blind-spot prisms). Nodes 2–4 sit a hair late (+0.1) and lower (y 1.95):
      // you meet them falling fast, so this centres the press window.
      b.relay(11.0, 2.85, 'excite');
      b.relay(12.6, 1.95, 'excite');
      b.relay(14.1, 1.95, 'excite');
      b.hazard(10.45, 0, 26);

      // Qualia #1 OPTIC PULSE (beat 16.25): an optional fourth node on the half beat (15.5) throws the
      // pulse higher and further through the gem. Story: the first sensation the eye reports to the brain.
      b.relay(15.6, 1.95, 'excite');
      b.qualia(16.25, 5.15);
    }
  );

  // =========================================================================
  // PHASE 4.2 — THE ECHO (Beats 18 – 48)
  // A second mind wakes under the glass and repeats every ground jump one beat later — a canon.
  // (a) one jump saves both → (b) jump on empty ground for the twin → (c) both at one spot →
  // Qualia #2 for the twin → (d) climb the glass and fly the synapse while the twin keeps its floor.
  // =========================================================================
  b.phase(
    '4.2',
    'THE ECHO',
    18,
    48,
    'A second mind moves under the glass, one beat behind you. What you do, it does — and it can only rise when you do.',
    () => {
      b.transmit(18.5, 30.0, 'MIRROR', 'I am not your reflection. I am the mind on the other side of the glass.');
      b.transmit(30.5, 39.0, 'MIRROR', 'I can only rise when you do. Jump for me, and I will jump for you.');
      b.transmit(39.5, 47.5, 'MIRROR', 'Climb if you like. Your steps echo down to me — your wings are your own.');
      b.hint(18.5, 'JUMP THROUGH THE MIRROR');
      b.hint(21.5, 'YOUR TWIN ECHOES EVERY JUMP ONE BEAT LATER — ONE JUMP SAVES YOU BOTH');
      b.hint(27.0, 'NOTHING IN YOUR WAY? JUMP ANYWAY — YOUR TWIN CAN ONLY RISE WHEN YOU DO');
      b.hint(32.0, 'SAME SPOT FOR BOTH — JUMP FOR YOUR TWIN, THEN FOR YOU');
      b.hint(39.0, 'CLIMB THE GLASS — SYNAPSE TAPS DO NOT ECHO');

      // Mirror portal (beat 20.75, jump on 20): elevated mirror_sync aperture; the Echo Twin wakes under
      // the obsidian glass at your x with a 1-beat delay. Physics: the eye's image is inverted on the
      // retina — the light meets its other half. Story: someone is looking back.
      b.gate(20.75, 'mirror_sync', 1.25, 2.9, true, undefined, { twinDelay: 1 });

      // (a) One jump saves both (beats 23 – 26.75): your prism, then the same prism under the glass one
      // beat later. Jump on 23 (single) and 25 (pair). Story: what you do, it does.
      b.hazard(23.75, 0, 1);
      b.hazard(24.75, 0, 1, { mirror: 'bottom' });
      b.hazard(25.75, 0, 2);
      b.hazard(26.75, 0, 2, { mirror: 'bottom' });

      // (b) Neither crosses alone (beats 28 – 31.75): prisms only on the twin's side. Your floor is
      // empty, yet you must jump on 28 and 30 — the twin cannot rise by itself.
      b.hazard(29.75, 0, 1, { mirror: 'bottom' });
      b.hazard(31.75, 0, 2, { mirror: 'bottom' });

      // (c) Both at one spot (beat 35): a prism above AND below the glass at the same x. The twin needs
      // your jump on 33 (it rises on 34); you need your own on the half beat 34.5. A dotted double:
      // for you, then for me — the first time the two minds need different moments for the same place.
      b.hazard(35.0, 0, 1);
      b.hazard(35.0, 0, 1, { mirror: 'bottom' });

      // Qualia #2 SHARED GAZE (beat 38.75, twin space): hovers high above the twin's empty floor.
      // Nothing forces a jump — only a jump on 37, made purely for the twin, lifts it through the gem.
      // The reward is collected by the other mind.
      b.qualia(38.75, 2.3, { mirror: 'bottom' });

      // (d) Two paths (beats 40 – 46): two obsidian glass spans rise out of the floor (top 1.4 over beats
      // 40.7–42.1, then top 2.6 over 42.1–43.35). Jump on 40 onto the first, hop on 41½ onto the second,
      // leap on 43 over the blind-spot bank (43.4 – 45.9) and tap the Synapse Ring on 44½. Every step off
      // the glass echoes (twin prisms 41.75, 43.25, 44.75 — the canon 40·41·41½·42½·43·44), but the
      // synapse tap does not: you fly, the twin keeps its floor (a satisfying dotted chain to close 4.2).
      // Physics: the retina is layered — light climbs through it while the signal stays in the tissue.
      // Story: two paths, one song.
      b.substrate(40.7, 0, 1.4 * 5.545, 1.4);
      b.substrate(42.1, 0, 1.25 * 5.545, 2.6);
      b.hazard(41.75, 0, 1, { mirror: 'bottom' });
      b.hazard(43.25, 0, 1, { mirror: 'bottom' });
      b.hazard(44.75, 0, 1, { mirror: 'bottom' });
      b.hazard(43.4, 0, 14);
      b.relay(44.65, 2.4, 'excite');
    }
  );

  // =========================================================================
  // PHASE 4.3 — THE CALL (Beats 48 – 70)
  // The twin stops echoing and leads: it jumps on its own cue; your prism waits one beat later, hidden
  // until close. Single calls → a dotted pair → a three-note phrase with a free call (Qualia #3).
  // =========================================================================
  b.phase(
    '4.3',
    'THE CALL',
    48,
    70,
    'The second mind takes the lead. It sees what you cannot; you answer its call one beat later and trust it.',
    () => {
      b.transmit(48.5, 57.5, 'MIRROR', 'Now listen. Let me lead — answer me one beat later.');
      b.transmit(58.0, 69.5, 'MIRROR', 'You cannot see what waits for you. I can. Trust my call.');
      b.hint(48.0, 'JUMP THROUGH — NOW YOUR TWIN LEADS');
      b.hint(50.5, 'WATCH IT JUMP — ANSWER ONE BEAT LATER');
      b.hint(62.0, 'ANSWER EVERY CALL — EVEN WHEN YOU SEE NO REASON');

      // Lead portal (beat 49.75, jump on 49): twin_shift −1 — the twin stops echoing and leads.
      b.twinShift(49.75, -1);

      // Single calls (cues 52, 55): the twin jumps its visible prism (52.75, 55.75); yours stays hidden
      // until close, one beat later (53.75, 56.75) — answer on 53 and 56. The call is the only telegraph:
      // you see the world through the other mind.
      b.twinCue(52);
      b.hazard(52.75, 0, 1, { mirror: 'bottom' });
      b.hazard(53.75, 0, 1, { hiddenUntilNear: true });
      b.twinCue(55);
      b.hazard(55.75, 0, 1, { mirror: 'bottom' });
      b.hazard(56.75, 0, 1, { hiddenUntilNear: true });

      // A dotted pair (cues 58, 59.5 → answers 59, 60.5): the two voices interleave
      // (58·59·59½·60½) — call, answer, call, answer.
      b.twinCue(58);
      b.hazard(58.75, 0, 1, { mirror: 'bottom' });
      b.hazard(59.75, 0, 1, { hiddenUntilNear: true });
      b.twinCue(59.5);
      b.hazard(60.25, 0, 1, { mirror: 'bottom' });
      b.hazard(61.25, 0, 1, { hiddenUntilNear: true });

      // The three-note phrase (cues 63, 64.5, 66 → answers 64, 65.5, 67). The middle call is free: the
      // twin jumps with nothing in its way. Answer it anyway and your apex passes through a hidden gem.
      // Qualia #3 TRUST (beat 66.25): the reward for answering a call you cannot see a reason for.
      b.twinCue(63);
      b.hazard(63.75, 0, 1, { mirror: 'bottom' });
      b.hazard(64.75, 0, 1, { hiddenUntilNear: true });
      b.twinCue(64.5);
      b.qualia(66.25, 2.4, { hiddenUntilNear: true });
      b.twinCue(66);
      b.hazard(66.75, 0, 1, { mirror: 'bottom' });
      b.hazard(67.75, 0, 1, { hiddenUntilNear: true });
    }
  );

  // =========================================================================
  // PHASE 4.4 — COHERENT HORIZON (Beats 70 – 94)
  // Resonance: the gap closes (half a beat → unison: one jump, both planes), then both minds become one
  // wave and surf the eye's last lenses to the Retinal Horizon.
  // =========================================================================
  b.phase(
    '4.4',
    'COHERENT HORIZON',
    70,
    94,
    'The delay between the two minds closes to half a beat, then to nothing; they cross the horizon as a single coherent wave.',
    () => {
      b.transmit(70.5, 84.0, 'RETINA', 'Half a beat apart… then none. Which of us is looking?');
      b.transmit(84.5, 93.5, 'RESONANCE', 'One wave, two sides of the glass. The horizon is open.');
      b.hint(70.0, 'JUMP THROUGH — YOUR TWIN FOLLOWS HALF A BEAT BEHIND');
      b.hint(77.0, 'JUMP THROUGH — NO DELAY LEFT: ONE JUMP CARRIES YOU BOTH');
      b.hint(84.5, 'ONE WAVE — HOLD TO RISE, RELEASE TO REST ON THE GLASS');

      // Half-beat portal (beat 71.75, jump on 71): twin_shift 0.5 — the canon tightens.
      // Physics: two coherent sources drifting into phase. Story: the minds are almost one.
      b.twinShift(71.75, 0.5);

      // Half-beat echo (jumps on 73 and 74½): your prism, then the twin's, half a beat apart —
      // four prisms in a row (73.75 · 74.25 · 75.25 · 75.75), one every half beat, two jumps.
      b.hazard(73.75, 0, 1);
      b.hazard(74.25, 0, 1, { mirror: 'bottom' });
      b.hazard(75.25, 0, 1);
      b.hazard(75.75, 0, 1, { mirror: 'bottom' });

      // Unison portal (beat 78.75, jump on 78): twin_shift 0 — no delay left between the minds.
      b.twinShift(78.75, 0);

      // One movement (jumps on 81 and 83): single prisms above and below the glass at the same x — every jump
      // clears both planes at once. Two beats of breathing room after the portal (the twin's late echo has
      // landed) and two beats between the jumps: forgiving, one jump carries you both.
      b.hazard(81.75, 0, 1);
      b.hazard(81.75, 0, 1, { mirror: 'bottom' });
      b.hazard(83.75, 0, 1);
      b.hazard(83.75, 0, 1, { mirror: 'bottom' });

      // Double-slit aperture (beat 85.75, jump on 85): both minds uncollapse into one wave; the twin now
      // mirrors you as the second strand of the same light.
      b.gate(85.75, 'double_slit', 1.3, 3.4, true);

      // Finale (beats 86 – 94) — the eye's own lenses (optical_aperture) focus the light one last time.
      // After the slit the wave settles on the glass; every swell starts from rest, on the beat, so a
      // late swell never ruins the next one:
      //   hold 87 (1 beat) · rest · hold 91 (½ beat) · hold 93 (¾ beat)
      // Physics: cornea → lens → vitreous; every surface bends the light toward focus.
      // Story: two minds, one gaze, focusing outward on the horizon.
      b.waveChannel(88.75, 3.3, 3.4, 1.35, { visualStyle: 'optical_aperture' }); // crest lens (swell 1)
      b.waveChannel(90.6, 0, 3.0, 1.35, { visualStyle: 'optical_aperture' }); // low lens: rest on the glass
      b.waveChannel(92.0, 0.9, 3.4, 1.35, { visualStyle: 'optical_aperture' }); // hop lens (½-beat swell)
      // Exit (beat 94): elevated Retinal Horizon Aperture (y 1.5..5.7) into Chapter V (THE VEIL).
    }
  );

  return b.compile(94, false, { y: 1.5, h: 4.2, requireAperture: true });
}
