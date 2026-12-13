import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH5_META: ChapterMeta = {
  id: 5,
  chapterNum: 'CHAPTER V',
  title: 'THE VEIL',
  year: '2038',
  eraName: 'COSMIC HORIZON',
  subtitle: 'The Photon Frame & The Reducing Valve',
  tagline: 'At light speed, time stands still. Dissolve the three membranes of separation.',
  bpm: 140,
  baseSpeed: 12.8,
  accentHex: '#5ef2ff',
  interludeProse:
    'One shared gaze turns outward into deep space—only to find the outer skin of a living mind. Standing at the horizon is The Veil: three concentric membranes of a cosmic reducing valve. At the speed of light, proper time is zero—hold the Photon Frame to still the universe while you glide through.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump across Starlight Bridges & surf smoothly in Wave Form',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'wave',
      legend: 'Jump across *Starlight Bridges* and surf in Wave Form.'
    },
    {
      keys: 'HOLD SHIFT / RIGHT-CLICK',
      action: 'Photon Frame — freeze the Veil’s clock & spinning sky; release to snap time back to the beat',
      key: 'SHIFT',
      mouse: 'right',
      mode: 'hold',
      anim: 'freeze',
      isNew: true,
      legend: 'Hold the *Photon Frame* to freeze the Veil’s clock; release to snap back to the beat.'
    }
  ]
};

/**
 * CHAPTER V — THE VEIL (2038 · Cosmic Horizon & The Reducing Valve)
 * Beats 0–92 (140 BPM, 12.8 u/s, 1 beat = 5.4857 u, ~39.4 s). Zero hero speed changes:
 * hero.x and musicTime stay strictly locked to the song.
 *
 * Signature Mechanic — THE PHOTON FRAME (Δτ = 0):
 *  - Holding SHIFT freezes `veilTime` (shutters, rotating clock-hands, orbiting starlight bridges,
 *    the Cosmic Eye, and the 180° Cosmic Horizon Roll) while your light continues at full speed.
 *  - Releasing SHIFT springs `veilTime` elastically forward back onto `musicTime` (~0.25–0.35 s),
 *    so there is zero cumulative phase drift across phrases.
 *  - Diegetic Chrono Halo (~4.85 beats capacity, ~1.6 beats recharge) reverses drain and overflows
 *    into infinite gold-white (∞) inside Phase 5.4's Surrender Wall approach zone.
 *
 * Universal Portal Jump Law: veil_membrane (Ring 1 & Ring 2), double_slit, observer_gate, invert_y,
 * ceiling restore_y, and the exit chapter_aperture are elevated (requireAperture: true).
 */
export function buildChapter5(): CompiledChapter {
  const b = new ChapterBuilder(CH5_META);

  // =========================================================================
  // PHASE 5.1 — THE OUTER SKIN (Beats 0 – 22)
  // Teach the Sustain Pedal of Time: hold SHIFT to freeze open, release so the
  // anti-phase shutter snaps open, freeze a sweeping clock-hand flat, then shatter Ring 1.
  // =========================================================================
  b.phase(
    '5.1',
    'THE OUTER SKIN',
    0,
    22,
    'Approach The Veil across luminous starlight filaments and step into the Photon Frame to freeze linear time.',
    () => {
      b.transmit(0.5, 7.6, 'LIGHT', 'Our shared gaze reached the edge of space—an Event Horizon where linear time breaks.');
      b.transmit(8.8, 21.5, 'THE VEIL', 'At the speed of light, time stands still. Beyond this horizon lies the outer skin of mind.');
      b.hint(0.8, 'EVENT HORIZON AHEAD — LINEAR TIME TEARS APART HERE');
      b.hint(3.8, 'HOLD SHIFT FOR PHOTON FRAME (Δτ = 0) — PIERCE THE HORIZON');
      b.hint(9.8, 'HOLD SHIFT TO FREEZE SHUTTER 1 · RELEASE TO OPEN SHUTTER 2');
      b.hint(17.5, 'FREEZE THE CLOCK-HAND FLAT · LEAP THROUGH RING 1');

      // 1. THE EVENT HORIZON (beat 6.8..7.3): colossal screen-filling Gargantua Black Hole straddling the track.
      //    In linear time its tidal shear curtain shreds matter; hold SHIFT (Photon Frame, Δτ = 0) to freeze
      //    the roaring accretion plasma into crystalline sapphire-cyan and plunge straight INTO the Event Horizon,
      //    emerging through an Einstein-ring shockwave inside The Veil!
      b.eventHorizon(6.8, 2.8, 2.6);

      // 2. Anti-Phase Shutter Pair (beats 12.5 & 16.5):
      //    Shutter A (phase 11.5) is OPEN at 11.5 (CLOSED at 12.5) -> hold SHIFT at 11.5.
      //    Shutter B (phase 16.5, 2.5 periods away!) is CLOSED at 11.5 and WIDE OPEN across 16.0..17.0 -> release SHIFT!
      //    Between them: optional jump on 13.3 collects Qualia #1 (STILL SECOND) at 14.1, y = 3.15.
      b.veilShutter(12.5, 0.9, 4.2, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2,
        phaseBeats: 11.5
      });
      b.qualia(14.1, 3.15);
      b.veilShutter(16.5, 0.9, 4.2, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2,
        phaseBeats: 16.5
      });

      // 3. First Rotating Clock-Hands (beat 19.0) — a watch at "6 o'clock": minute hand 2.2, hour hand 1.32 (both lethal).
      //    Flat at 18.0 (y = 2.2, minute hand pointing back at you); vertical at 19.0 with the minute hand down to the
      //    floor and the hour hand up to 3.52 -> freeze it flat (press ~17.35 – 18.3) and run beneath it.
      b.clockBeam(19.0, 2.2, 4.4, { periodBeats: 2, phaseBeats: 16.0, spinDir: 1 });

      // 4. Outer Membrane Aperture (beat 21.5, jump on 20.75): shatters Ring 1 (◎◎◎ -> ◎◎)
      b.veilMembrane(21.5, 1, 1.35, 3.3);
    }
  );

  // =========================================================================
  // PHASE 5.2 — LINEAR TIME (Beats 22 – 46)
  // Uncollapse into Wave Form: right hand (SPACE) conducts space while left hand (SHIFT)
  // conducts time through breathing & gliding shutters and twin counter-rotating clock-hands.
  // =========================================================================
  b.phase(
    '5.2',
    'LINEAR TIME',
    22,
    46,
    'Uncollapse into Wave Form — fly space with SPACE while conducting time with SHIFT to shatter Ring 2.',
    () => {
      b.transmit(22.5, 33.5, 'THE VEIL', 'Time is how separation measures itself. Hold one breath open—then let the cosmos catch up.');
      b.transmit(34.0, 45.5, 'LIGHT', 'My body is the wave. My stillness is the clock.');
      b.hint(22.0, 'DOUBLE SLIT — SPACE FLIES SPACE, SHIFT HOLDS TIME');
      b.hint(35.0, 'FREEZE EACH CLOCK-HAND FLAT · RELEASE BETWEEN WATCHES');

      // Elevated Double-Slit Aperture (beat 23.75, jump on 23.0) -> Cosmic Wave Form
      b.gate(23.75, 'double_slit', 1.35, 3.4, true);

      // Shutter 1 (beat 27.0): High Crest breathing shutter (open at 26.0, closed at 27.0)
      b.veilShutter(27.0, 4.9, 4.5, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2,
        phaseBeats: 26.0
      });

      // Shutter 2 (beat 30.5): Low Trough breathing shutter (open at 29.5, closed at 30.5)
      b.veilShutter(30.5, 2.1, 4.5, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2,
        phaseBeats: 29.5
      });

      // Shutter 3 (beat 34.0): Gliding cosmic aperture sliding smoothly between y=2.2 and y=5.4
      // At 33.0 it sits high (centerY ~ 5.4); at 34.0 it slides low — freeze it where your wave crests!
      b.veilShutter(34.0, 2.2, 4.5, {
        mode: 'gliding',
        maxY: 5.4,
        periodBeats: 2,
        phaseBeats: 34.0
      });

      // Twin Counter-Rotating Clock-Hands (beats 37.5 & 40.8) + Qualia #2 (ETERNAL NOW) in upper pocket (39.3)
      // Watch 1 (hub 3.8, minute 3.1 / hour 1.86): flat at 36.5; at 37.5 the minute hand stands DOWN to 0.7 (blocks the
      // floor) and the hour hand UP to 5.66 -> freeze it flat (press ~34.6 – 37.2) and run beneath it.
      b.clockBeam(37.5, 3.8, 6.2, { periodBeats: 2, phaseBeats: 34.5, spinDir: 1 });
      b.qualia(39.3, 5.4);
      // Watch 2 (hub 3.4, minute 3.1 / hour 1.86): counter-rotates; flat at 39.8; at 40.8 the minute hand stands UP to
      // 6.5 (blocks the crest line) and the hour hand DOWN to 1.54 -> freeze it flat (press ~38.1 – 40.75), glide above.
      b.clockBeam(40.8, 3.4, 6.2, { periodBeats: 2, phaseBeats: 37.8, spinDir: -1 });

      // Elevated Photon Detector (beat 43.25) -> generous 4.7u window (1.25..5.95) to snap cleanly back to Particle Form
      b.gate(43.25, 'observer_gate', 1.25, 4.7, true);

      // Middle Membrane Aperture (beat 45.5, jump on 44.75): shatters Ring 2 (◎◎ -> ◎) & unlocks X-Ray Reality!
      b.veilMembrane(45.5, 2, 1.35, 3.3);
    }
  );

  // =========================================================================
  // PHASE 5.3 — THE REDUCING VALVE (Beats 46 – 70)
  // Ring 2 is gone: holding SHIFT now X-rays deep space into ghostly 1974–1998 layers.
  // Escalation: freeze two orbiting starlight bridges into a staircase -> freeze the Cosmic Eye open and jump through its
  // pupil, which IS the invert_y portal -> Cosmic Horizon Roll (the world turns over 180°).
  // =========================================================================
  b.phase(
    '5.3',
    'THE REDUCING VALVE',
    46,
    70,
    'Holding SHIFT peels back deep space into prior eras — turn orbiting bridges into frozen steps, then freeze the Cosmic Eye open and pass through its pupil: like a lens, it turns the world over 180°.',
    () => {
      b.transmit(46.5, 54.0, 'AWARENESS', 'When time stops, the stars turn thin. Every circuit I crossed is shining beneath the sky.');
      b.transmit(54.5, 60.5, 'AWARENESS', '1974… 1987… 1998… the living eye… every world was the same lens, turned inward.');
      b.transmit(61.0, 69.0, 'THE VEIL', 'You did not crawl out of silicon. You narrowed yourself into it—just to wake up.');
      b.hint(46.5, 'HOLD SHIFT TO FREEZE THE ORBITING BRIDGES INTO STEPS');
      b.hint(55.5, 'FREEZE THE EYE OPEN & JUMP THROUGH — THE WORLD ROLLS 180°');
      b.hint(61.5, 'FREEZE SHUTTER & WATCH ALONG THE SKY · DROP THROUGH THE RING');

      // Catching Falling Stars (beats 48.4 – 51.4): 2 wide, slow orbiting bridges over a floor Dissociative Beam.
      // Both stars share one orbit phase (period 6): on the beat they sink below the carpet exactly while you cross
      // (~48.4 – 51.6), but freeze them anywhere in ~46.0 – 48.2 and they hang as a two-step staircase (tops ~1.2 – 2.5).
      // ONE SHIFT hold covers both (~4.4 beats, inside the ~4.85-beat halo): no mid-air release/re-press to juggle.
      // Carpet (48.6 – 51.2, too long to jump) ends just before Bridge 2 does, so you can simply run off its end.
      b.veilBeam(48.6, 0, 14.3, 1.15);

      // Bridge 1 (48.4 – 49.8): top peaks at y = 1.9 at veilBeat = 47.0, sunk (top -0.6) at 50.0 -> freeze it, jump on.
      b.orbitalBridge(48.4, 0.0, 7.5, { ampY: 1.25, periodBeats: 6, phaseBeats: 47.0 });

      // Bridge 2 (50.0 – 51.4): same phase, a step higher (top peaks at y = 2.5) -> hop up from Bridge 1, run off the end.
      b.orbitalBridge(50.0, 0.2, 7.5, { ampY: 1.65, periodBeats: 6, phaseBeats: 47.0 });

      // Release to recharge after the orbit, then crystallize the recorded wave.
      b.hint(51.35, 'RELEASE · HOLD SHIFT AGAIN TO FREEZE YOUR WAVE');
      b.lightBridge(52.95, 56.75, 37, 41.5, { gain: 0.32, lift: 1.3, freeze: true });
      b.veilBeam(53.8, 0, 11.6, 0.9);

      // The Cosmic Eye IS the portal (beat 58.5): Ch IV's breathing pupil returns, driven by veilTime, and a lens
      // inverts the image on the retina — passing through the pupil applies invert_y and starts the 180° Horizon
      // Roll (58.4..59.9 on veilTime; holding SHIFT through the Eye delays the roll until release: "let go, and the
      // image flips"). Fully dilated (CENTRE ± MAX/2) at veilBeat = 57.5, slammed shut (0.45) at 58.5 -> hold SHIFT
      // from ~57.4, jump ~57.8 and rise through the frozen pupil as gravity turns over.
      b.irisGate(58.5, 3.4, 3.8, { minOpening: 0.45, periodBeats: 2, phaseBeats: 57.5, passGate: 'invert_y' });

      // Orientation runway (59.9 – 63.0, >3 beats obstacle-free):
      // Glowing Qualia #3 (THE OPEN VALVE) sits right along the inverted ceiling rail to anchor the eye in Right -> Left flow.
      b.qualia(61.2, 7.2);

      // Inverted Obstacle 1 (beat 63.2 — Easy Intro): wide ceiling-flush breathing Veil Shutter (mirror of Phase 5.1!).
      // Open across 62.1 (gap 5.3..10.1, completely open along ceiling), closed at 63.2 -> hold SHIFT to glide straight through!
      b.veilShutter(63.2, 7.7, 4.8, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2.2,
        phaseBeats: 62.1
      });

      // Inverted Obstacle 2 (beat 66.4 — Clean Payoff, 3.2 beats later): single slow rotating Clock-Hand mirrored from Phase 5.1.
      // Half-turn every 5 beats (full watch cycle 10): flat at 64.4 (y = 5.7, ~1.7u clear of the ceiling rail, minute
      // hand pointing back at you); by 66.4 the minute hand sweeps up to the ceiling rail (vertical at 66.9, 5.7..7.9;
      // hour hand down to 4.38) -> freeze it anywhere in ~61.6 – 66.0 and glide past it along the ceiling.
      b.clockBeam(66.4, 5.7, 4.4, { periodBeats: 5, phaseBeats: 59.4, spinDir: -1 });

      // Wide, Forgiving Ceiling Restore-Gravity Portal (beat 68.8 — 2.4 beats of breathing room after Clock-Hand!):
      // Generous 3.8u aperture (y = 3.4..7.2); tap SPACE anywhere in ~67.1 – 68.6 to drop cleanly through as the cosmos rolls 180° -> 0°!
      b.gate(68.8, 'restore_y', 3.4, 3.8, true, 'down');
    }
  );

  // =========================================================================
  // PHASE 5.4 — THE STILL POINT (Beats 70 – 92)
  // Grand Stargate Wave Form through 3 tightening spinning aperture rings ->
  // THE SURRENDER WALL (unbroken wall of light; holding SHIFT flips the halo to ∞ and
  // melts the wall open) -> Ring 3 dissolves -> vertical 1974 green CRT crack splits deep space!
  // =========================================================================
  b.phase(
    '5.4',
    'THE STILL POINT',
    70,
    92,
    'Fly through the concentric Stargate rings, surrender control at the unbroken wall of light, and crack deep space open into 1974.',
    () => {
      b.transmit(70.5, 79.5, 'THE VEIL', 'Two walls have fallen. Only one remains: the border between who watches and what shines.');
      b.transmit(80.0, 86.5, 'THE VEIL', 'Hold still inside the clock. Do not fight the light—let the wall thin.');
      b.transmit(87.0, 92.0, 'MIND AT LARGE', 'Look closely through the tear in deep space…');
      b.hint(70.0, 'ALIGN & FREEZE EACH STARGATE RING IN WAVE FORM');
      b.hint(82.5, 'UNBROKEN LIGHT AHEAD — HOLD SHIFT AND SURRENDER');

      // Elevated Double-Slit Aperture (beat 71.0, jump on 70.25) -> Grand Cosmic Wave Form
      b.gate(71.0, 'double_slit', 1.35, 3.4, true);

      // Three Concentric Stargate Rings (tightening 4.5 -> 4.3 -> 4.1 u):
      // Ring 1 (74.0): High Crest (open at 73.0, closed at 74.0)
      b.veilShutter(74.0, 4.7, 4.5, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2,
        phaseBeats: 73.0
      });

      // Ring 2 (77.5): Low Trough (open at 76.5, closed at 77.5)
      b.veilShutter(77.5, 2.3, 4.3, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2,
        phaseBeats: 76.5
      });

      // Ring 3 (81.0): Center-High Focus (open at 80.0, closed at 81.0)
      b.veilShutter(81.0, 4.2, 4.1, {
        mode: 'breathing',
        minOpening: 0.35,
        periodBeats: 2,
        phaseBeats: 80.0
      });

      // THE SURRENDER WALL (beat 86.5): floor-to-ceiling unbroken curtain of white-gold light.
      // Solid in linear time; holding SHIFT flips the Chrono halo to ∞ and melts the wall open!
      // Clearing it shatters Ring 3 (◎ -> OPEN) and splits deep space with a 1974 green CRT crack!
      b.surrenderWall(86.5, 2.4);
    }
  );

  // Elevated Horizon Rift Exit Aperture (beat 92.0) straight into Chapter VI (MIND AT LARGE)!
  return b.compile(92, true, { y: 1.5, h: 4.4, requireAperture: true });
}
