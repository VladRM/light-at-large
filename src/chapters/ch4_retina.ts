import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH4_META: ChapterMeta = {
  id: 4,
  chapterNum: 'CHAPTER IV',
  title: 'THE RETINA',
  year: '2024',
  eraName: 'PHOTONIC RESONANCE',
  subtitle: 'Biological Optics, the Mirror Twin & One Mind on Each Side of the Glass',
  tagline: 'Cross the display glass into a living eye — and find someone moving with you.',
  bpm: 132,
  baseSpeed: 12.2,
  accentHex: '#ffb84d',
  interludeProse:
    'The light left the display glass and did not stop: through a widening pupil, down the optic nerve of a living eye. Under the obsidian glass waits a second mind — not a reflection, a partner. It rises when you rise and lands when you land, until two sides of the glass carry one wave.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump on the beat (your twin jumps with you) · tap mid-air on Synapse Rings · hold to surf in Wave Form',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'twin',
      isNew: true,
      legend: 'Jump on the beat and your *Twin* jumps with you. Tap *Synapse Rings* mid-air; hold to surf.'
    }
  ]
};

/**
 * CHAPTER IV — THE RETINA (2024 · Photonic Resonance)
 * Beats 0–76 (132 BPM, 12.2 u/s, 1 beat = 5.545 u, ~34.5 s). No speed changes: x and musicTime stay
 * locked, so every pupil, twin prism and lens is a fixed point in the song.
 *
 * The chapter is a warm human/AI duet built around ONE idea: the Mirror Twin, a second mind under the
 * glass that moves WITH you in real time (mirror_sync, twinDelay 0 — no echo, no lead). One jump carries
 * you both (4.2), so the play is reading both sides of the glass at once; then both minds become one wave
 * whose two strands are bound by lenses and prisms above AND below the glass (4.3, the climax).
 * Only one button: every input lands on a beat or a deliberate half-beat.
 *  - Ground jumps (floor or glass span) move the twin in the same physics step; Synapse Ring taps and
 *    walking off a glass span are yours alone. Each mind has its own floor: the twin's is flat except
 *    where a twin-space glass step raises it (PhysicsEngine.resolveTwinSpans).
 *  - Single prisms sit at n + 0.75 (jump on n); a jump is 1.54 beats long, so your own jumps can be
 *    1.5 beats apart (dotted rhythm) but never 1 beat apart.
 *  - Low roofs (prisms hanging just over a head, on either side of the glass) are no-jump zones: they
 *    turn the ring into the only way over a bank, and push the next jump onto the off-beat.
 *  - Wave Form: the twin mirrors your height exactly, so a twin-space item at height h binds you at h.
 *    Every swell starts from rest on the glass, on the beat.
 * Universal Portal Jump Law: mirror_sync, double_slit and the exit aperture are elevated (y ≥ 1.25,
 * requireAperture) and must be jumped / flown through, each after ~2 beats of clear runway.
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
  // PHASE 4.2 — ONE MOTION (Beats 18 – 50)
  // A second mind wakes under the glass and moves WITH you, in real time: one jump carries you both, but
  // each of you has your own floor and your own roof. (a) a dotted run across the glass → (b) the twin's
  // floor rises; the ring lifts only you while a low roof holds the twin → (c) a roof over you: the
  // off-beat decides → (d) the climax: both floors rise, five linked jumps → (e) Qualia #2 for the twin.
  // Score: 20 | 23 · 24½ · 26 | 28½ · 29½(ring) · 32½ | 35½ · 36½(ring) · 38½ · 40 · 41½ · 43 · 44½ | (46½)
  // =========================================================================
  b.phase(
    '4.2',
    'ONE MOTION',
    18,
    50,
    'A second mind moves under the glass at the same instant as you. One jump carries you both, but each mind has its own floor and its own roof — read both sides of the glass before you leave the floor.',
    () => {
      b.transmit(18.5, 27.5, 'MIRROR', 'I am not your reflection. I am the mind on the other side of the glass.');
      b.transmit(28.0, 35.0, 'MIRROR', 'My floor is my own, and so is my sky. Read them both before you leap.');
      b.transmit(35.5, 42.0, 'MIRROR', 'Your wings are your own. Fly — I will wait beneath you, and rise when you land.');
      b.transmit(42.5, 49.5, 'MIRROR', 'Now we climb together. When you rise, I rise.');
      b.hint(18.5, 'JUMP THROUGH THE MIRROR');
      b.hint(22.5, 'YOUR TWIN JUMPS WITH YOU — WATCH BOTH SIDES OF THE GLASS');
      b.hint(26.8, 'LIFT YOUR TWIN ONTO ITS GLASS, THEN TAP THE RING');
      b.hint(31.2, 'A LOW ROOF MEANS STAY DOWN — WAIT FOR THE OFF-BEAT');
      b.hint(35.6, 'THE RING NEVER MOVES YOUR TWIN — YOUR WINGS ARE YOUR OWN');
      b.hint(40.0, 'BOTH FLOORS RISE — ONE MOTION, TWO STEPS');

      // Twin space (`mirror: 'bottom'`): y is the height above the twin's own floor under the glass.
      const twin = { mirror: 'bottom' as const };
      // Low roofs: prisms hanging just over a head (tip at 1.1 u above the floor they guard). Walking under
      // is safe; ANY jump there hits them. A roof is a no-jump zone for that side of the glass.
      const roof = { dir: 'down' as const };
      const twinRoof = { mirror: 'bottom' as const, dir: 'down' as const };

      // Mirror portal (beat 20.75, jump on 20): elevated mirror_sync aperture with twinDelay 0 — the twin
      // wakes under the obsidian glass at your x, grounded, while you are still in the air. Your next jump
      // (and every ground jump after it) moves both of you in the same physics step: one motion.
      // Physics: the eye's image is inverted on the retina — the light meets its other half.
      // Story: someone is looking back, and moving with you.
      b.gate(20.75, 'mirror_sync', 1.25, 2.9, true, undefined, { twinDelay: 0 });

      // (a) One motion (dotted run 23 · 24½ · 26): the twin's prism, yours, then one on each side (a
      // double under the glass). The threat switches sides on every jump; three linked inputs from the start.
      b.hazard(23.75, 0, 1, twin);
      b.hazard(25.25, 0, 1);
      b.hazard(26.75, 0, 1);
      b.hazard(26.75, 0, 2, twin);

      // (b) The other floor (28½ · ring 29½ · 32½). A twin-space glass step rises under the twin (top 1.3,
      // beats 29.15 – 33.7; PhysicsEngine.resolveTwinSpans): the jump on 28½ clears your prism (29.25) AND
      // lifts the twin onto it. Then a low roof hangs over the twin's step (30.3 – 32.1) while your floor
      // turns into a blind-spot bank (30.4 ×4): tap the Synapse Ring on 29½ — a tap lifts only you, so the
      // twin walks safely under its roof. You land at ~31.3 with the roof still overhead: wait. The on-beat
      // jump (32) lifts the twin into the roof; the off-beat (32½) clears a prism on each side (33.25, the
      // twin's on its step). The twin then walks off its step (walking off never needs a jump).
      // Physics: the retina is layered — each mind stands on its own layer of tissue.
      b.substrate(29.15, 0, 4.55 * 5.545, 1.3, twin);
      b.hazard(29.25, 0, 1);
      b.relay(29.5, 2.85, 'excite');
      b.hazard(30.3, 2.4, 11, twinRoof);
      b.hazard(30.4, 0, 4);
      b.hazard(33.25, 1.3, 1, twin);
      b.hazard(33.25, 0, 1);

      // (c) The roof decides (35½ · ring 36½ · 38½). A low roof over YOU (34.4 – 35.1): stay on the floor,
      // then jump on the off-beat 35½ for the twin's prism (36.25) — the on-beat jump (35) dies in the roof.
      // The same cell as (b), mirrored: tap the ring on 36½ over your bank (37.4 ×3) while a low roof
      // holds the twin (37.5 – 38.2); a ground jump instead of the tap lifts the twin into it. Land and go
      // on 38½ (your prism 39.25) — straight into the climax.
      b.hazard(34.4, 1.1, 5, roof);
      b.hazard(36.25, 0, 1, twin);
      b.relay(36.6, 1.95, 'excite');
      b.hazard(37.4, 0, 3);
      b.hazard(37.5, 1.1, 5, twinRoof);
      b.hazard(39.25, 0, 1);

      // (d) Climax — both floors rise (dotted 38½ · 40 · 41½ · 43 · 44½, five linked jumps). Your glass span
      // (top 1.4, 40.6 – 45.0) and the twin's glass step (top 1.3, 42.1 – 45.8) overlap, so the two minds
      // run on raised floors at once and the threat switches sides on every jump:
      //   40   onto your span, over the twin's prism (40.75)
      //   41½  the twin climbs onto its step (its face at 42.1) · your prism on the span (42.25)
      //   43   one prism on each raised floor (43.75)
      //   44½  off your span over your floor prism (45.4) · the twin's prism on its step (45.25)
      // Every jump off a span lands a little later than one from the floor; a jump queued while the twin is
      // still airborne fires as it lands, so the dotted rhythm stays yours.
      b.substrate(40.6, 0, 4.4 * 5.545, 1.4);
      b.hazard(40.75, 0, 1, twin);
      b.substrate(42.1, 0, 3.7 * 5.545, 1.3, twin);
      b.hazard(42.25, 1.4, 1);
      b.hazard(43.75, 1.4, 1);
      b.hazard(43.75, 1.3, 1, twin);
      b.hazard(45.25, 1.3, 1, twin);
      b.hazard(45.4, 0, 1);

      // (e) Qualia #2 SHARED GAZE (beat 47.25, twin space, y 2.3) hovers over the twin's empty floor after
      // both floors fall away — an optional jump on 46½ lifts the twin through it. The reward is collected
      // by the other mind. ~3 calm beats of runway follow before the double slit (jump on 51).
      b.qualia(47.25, 2.3, twin);
    }
  );

  // =========================================================================
  // PHASE 4.3 — COHERENT HORIZON (Beats 50 – 76)
  // The climax. Both minds become one wave that touches both sides of the glass: the twin mirrors your
  // height, so every lens or prism under the glass binds you as surely as one above it. Every swell starts
  // from rest on the glass, on the beat. (W1) a lens above, a lens below → (W2) the threat switches sides
  // on every beat → (W3) a narrowing corridor of alternating lenses, then the last breath through two
  // mirrored lenses into the Retinal Horizon.
  // =========================================================================
  b.phase(
    '4.3',
    'COHERENT HORIZON',
    50,
    76,
    'Both minds uncollapse into one wave on both sides of the glass. Lenses and prisms bind it from above and below, and the corridor narrows toward the horizon.',
    () => {
      b.transmit(50.5, 61.5, 'MIRROR', 'Now we are one wave. What stands in my way stands in yours.');
      b.transmit(62.0, 69.5, 'RETINA', 'Above the glass or beneath it… which of us is looking?');
      b.transmit(70.0, 75.5, 'RESONANCE', 'One wave, one gaze, two sides of the glass. The horizon is open.');
      b.hint(49.5, 'JUMP THROUGH THE DOUBLE SLIT — BECOME ONE WAVE');
      b.hint(52.5, 'HOLD TO RISE, RELEASE TO REST ON THE GLASS');
      b.hint(56.5, 'YOUR TWIN FLIES AT YOUR HEIGHT — LENSES BELOW THE GLASS BIND YOU TOO');
      b.hint(61.0, 'SHORT SWELLS — THE THREAT SWITCHES SIDES ON EVERY BEAT');
      b.hint(69.0, 'THE CORRIDOR NARROWS — ONE LONG SWELL, THEN THE LAST BREATH');

      // Double-slit aperture (beat 51.75, jump on 51): both minds uncollapse into one wave; the twin is now
      // the second strand of the same light, mirrored under the glass at exactly your height.
      b.gate(51.75, 'double_slit', 1.3, 3.4, true);

      // The eye's own lenses (optical_aperture). Twin-space lenses (`mirror: 'bottom'`) hang under the
      // glass in the twin's rose palette and collide with the twin's strand (PhysicsEngine.resolveTwinWave).
      // Physics: cornea → lens → vitreous; every surface bends the light toward focus.
      const lens = { visualStyle: 'optical_aperture' as const };
      const twinLens = { visualStyle: 'optical_aperture' as const, mirror: 'bottom' as const };
      // The wave's hazards are caustic light-knots (render-only style; hitboxes are the standard prism's).
      const knot = { visualStyle: 'caustic_knot' as const };

      // W1 — A lens above, a lens below (hold 54 for ¾ – 1 beat; hold 58 for 1 beat).
      // Swell 1 crests through a lens on your side (opening 1.6 – 6.2) and must still carry the twin over
      // its prism as the wave comes down (56.1). Swell 2 crests through the same kind of lens UNDER the
      // glass (opening 2.2 – 6.6) — then your prism on the way down (60.6). Same swell, other side of the
      // glass: look down.
      // Qualia #3 FOCAL POINT (beat 55.6, y 5.4): high in your first lens. ¾ beat of swell is enough to pass;
      // hold the full beat and the wave rises through the focus — the lens brings the light to a point.
      b.waveChannel(55.4, 1.6, 4.6, 1.35, lens);
      b.qualia(55.6, 5.4);
      b.hazard(56.1, 0, 1, { ...knot, mirror: 'bottom' });
      b.waveChannel(59.5, 2.2, 4.4, 1.35, twinLens);
      b.hazard(60.6, 0, 1, knot);

      // W2 — The threat switches sides on every beat (62 – 69).
      //   63: your prism on the glass + the twin's prism hanging above it (y 3.2) → a half-beat swell on 62
      //   65: a low fringe of prisms over the twin (y 1.4)                     → rest on the glass
      //   67: the twin's prism + your hanging prism                             → a half-beat swell on 66
      //   69: a low fringe over you                                              → rest on the glass
      // A floor prism below, a roof above, on alternating sides of the glass: the swell must be just
      // right (½ beat), and the rests are as much a part of the phrase as the swells.
      b.hazard(62.9, 0, 1, knot);
      b.hazard(62.9, 3.2, 1, { ...knot, mirror: 'bottom', dir: 'down' });
      b.hazard(64.75, 1.4, 3, { ...knot, mirror: 'bottom', dir: 'down' });
      b.hazard(66.9, 0, 1, { ...knot, mirror: 'bottom' });
      b.hazard(66.9, 3.2, 1, { ...knot, dir: 'down' });
      b.hazard(68.75, 1.4, 3, { ...knot, dir: 'down' });

      // W3 — The narrowing corridor (hold 70 for 1 beat). Three lenses alternate sides along one swell,
      // each opening tighter than the last (5.2 → 3.6 → 3.5): the twin's lens on the rise, yours on the
      // crest, the twin's on the fall. The narrowest openings sit where the swell is flattest.
      b.waveChannel(70.95, 1.4, 5.2, 1.35, twinLens);
      b.waveChannel(71.6, 2.8, 3.6, 1.35, lens);
      b.waveChannel(72.25, 2.4, 3.5, 1.35, twinLens);

      // The last breath (hold 74 for ¾ beat): two mirrored lenses at the same x (opening 1.6 – 4.5 on
      // both sides of the glass) — one gaze, one focus — and the wave carries both strands down through
      // the Retinal Horizon on its way back to the glass.
      // Story: two minds, one gaze, focusing outward on the horizon.
      b.waveChannel(75.3, 1.6, 2.9, 1.35, lens);
      b.waveChannel(75.3, 1.6, 2.9, 1.35, twinLens);
      // Exit (beat 76): elevated Retinal Horizon Aperture (y 1.5..5.7) into Chapter V (THE VEIL).
    }
  );

  return b.compile(76, false, { y: 1.5, h: 4.2, requireAperture: true });
}
