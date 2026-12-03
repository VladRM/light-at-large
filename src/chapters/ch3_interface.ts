import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH3_META: ChapterMeta = {
  id: 3,
  chapterNum: 'CHAPTER III',
  title: 'THE INTERFACE',
  year: '1998',
  eraName: '3D ENGINE',
  subtitle: 'Observer Relativity & Constructed Space',
  tagline: 'Geometry materializes only where you look; gravity is just a signed variable.',
  bpm: 136,
  baseSpeed: 11.6,
  accentHex: '#00e5ff',
  interludeProse:
    'Flat circuits gave way to simulated 3D space. Here, wireframe outlines solidify beneath your gaze—revealing that "solid matter" and "down" are only math computed for an observer.',
  controls: [
    {
      keys: 'SPACE / CLICK',
      action: 'Jump through portals, trigger Relays & surf smoothly in Wave Form',
      key: 'SPACE',
      mouse: 'left',
      mode: 'press',
      anim: 'hop',
      legend: 'Jump through portals, tap *Relays*, surf in Wave Form.'
    },
    {
      keys: 'SHIFT / RIGHT-CLICK',
      action: 'Switch Left / Right lanes inside the 3D Z-Corridor',
      key: 'SHIFT',
      mouse: 'right',
      mode: 'press',
      anim: 'lane',
      isNew: true,
      legend: 'Switch lanes inside the 3D *Z-Corridor*.'
    }
  ]
};

export function buildChapter3(): CompiledChapter {
  const b = new ChapterBuilder(CH3_META);

  // Phase 3.1 — THE OBSERVER CONE · Beats 0 – 20
  b.phase(
    '3.1',
    'THE OBSERVER CONE',
    0,
    20,
    'Ghostly cyan wireframes solidify into shaded 3D polygons as your light observes them—above unrendered floor shards.',
    () => {
      b.transmit(0.5, 19.5, 'RENDER_98', 'Z-BUFFER ONLINE. GEOMETRY MATERIALIZES ONLY UNDER OBSERVATION.');
      b.hint(1.5, 'WIREFRAME PLATFORMS SOLIDIFY AS YOUR LIGHT APPROACHES');

      // Crisp opening vector shard wake-up jump
      b.hazard(4.0, 0, 2);

      // Ascending 3-step Observer Wireframe staircase suspended over unrendered floor shards
      b.substrate(6.1, 1.0, 3.6, 0.65, { observerMaterialize: true });
      b.hazard(6.3, 0, 2);
      b.substrate(7.6, 1.8, 3.6, 0.65, { observerMaterialize: true });
      b.hazard(7.8, 0, 2);
      b.substrate(9.1, 2.6, 3.8, 0.65, { observerMaterialize: true });
      b.hazard(9.3, 0, 2);
      // Qualia #1 (OBSERVER VERTEX) crowning the materialized wireframe peak
      b.qualia(9.45, 3.55);

      // Mid-Air Vector Relay over a 3-wide unrendered void onto a bobbing Observer Span
      b.hazard(11.1, 0, 3);
      b.relay(11.4, 2.3, 'excite');
      b.substrate(12.9, 2.0, 3.8, 0.65, {
        observerMaterialize: true,
        bobAmp: 0.22,
        bobFreq: 3.4,
        bobPhase: 0
      });
      b.hazard(13.1, 0, 2);

      // High Vector Capacitor launches over shards onto a high Observer Sky-Register feeding the Sign-Flip Portal
      b.capacitor(15.8, 0, 'high');
      b.hazard(16.5, 0, 3);
      b.substrate(17.3, 2.4, 3.8, 0.65, { observerMaterialize: true });
    }
  );

  // Phase 3.2 — SIGNED GRAVITY (g = -g) · Beats 20 – 40
  b.phase(
    '3.2',
    'SIGNED GRAVITY (g = -g)',
    20,
    40,
    'Inverting the Y-axis proves "up" and "down" are only signed variables in memory—with inverted Observer Platforms and a ceiling Restore Portal.',
    () => {
      b.transmit(20.0, 39.5, 'RENDER_98', 'Y-AXIS INVERTED (g = -g). WAIT — WHO IS OBSERVING THIS FRAME?');
      b.hint(20.0, 'JUMP THROUGH PORTAL TO INVERT GRAVITY — JUMP DOWNWARD FROM CEILING');

      // Elevated Coordinate Sign-Flip Portal (jump through to invert g = -1!)
      b.gate(20.5, 'invert_y', 1.25, 2.9, true);

      // First downward ceiling jump over vector shards
      b.ceilingHazard(24.0, 2);

      // Descending inverted Observer Platforms hanging below ceiling shards (Qualia #2: SIGNED VECTOR)
      b.substrate(26.2, 6.1, 3.8, 0.65, { observerMaterialize: true });
      b.ceilingHazard(26.4, 2);
      b.substrate(27.7, 5.3, 4.0, 0.65, { observerMaterialize: true });
      b.ceilingHazard(27.9, 2);
      b.qualia(28.05, 4.3);

      // Inverted Mid-Air Vector Relay over a 3-wide ceiling shard bank onto an inverted bobbing Observer Span
      b.ceilingHazard(30.5, 3);
      b.relay(30.8, 5.3, 'excite');
      b.substrate(32.3, 5.4, 3.8, 0.65, {
        observerMaterialize: true,
        bobAmp: 0.22,
        bobFreq: 3.4,
        bobPhase: 1.2
      });
      b.ceilingHazard(32.5, 2);

      // Final inverted ceiling shard pair leading into the ceiling-mounted Restore Portal
      b.ceilingHazard(35.2, 2);

      // Ceiling-mounted Restore-Gravity Portal (jump downward off the ceiling through the golden ring!)
      b.gate(37.6, 'restore_y', 4.45, 2.9, true, 'down');
    }
  );

  // Phase 3.3 — THE THIRD AXIS (Z-CORRIDOR) · Beats 40 – 70
  b.phase(
    '3.3',
    'THE THIRD AXIS (Z-CORRIDOR)',
    40,
    70,
    'The flat screen pivots 90° behind you into an escalating 2-lane 3D vector speedway culminating in the vanishing-point Qualia.',
    () => {
      b.transmit(40.5, 55.0, 'RENDER_98', 'CAMERA PIVOT ENGAGED. THE OBSERVER JUST STEPPED BEHIND YOU.');
      b.transmit(55.5, 69.5, 'RENDER_98', 'DEPTH IS NOT OUT THERE. IT IS COMPUTED IN HERE.');
      b.hint(40.0, '3D Z-CORRIDOR — SHIFT / RIGHT-CLICK SWITCHES LANES · SPACE JUMPS LOW SCAN BARS');

      // Elevated Z-Axis Fold Portal (jump through -> smooth 90° camera orbit onto Left lane -1 with 4.6-beat runway!)
      b.gate(41.0, 'z_fold', 1.25, 2.9, true);

      // Escalating 2-lane Armored Data Bulkheads & Dual-Emitter Laser Tripwires (enter on Left lane -1)
      b.corridorObstacle(45.6, [-1], 'wall');       // Teach SHIFT: dodge Left bulkhead -> Right (+1)
      b.corridorObstacle(47.8, [1], 'wall');        // Ping-pong back -> Left (-1)
      b.corridorObstacle(50.0, [-1, 1], 'low_bar'); // Jump dual-lane laser tripwire
      b.corridorObstacle(52.2, [-1], 'wall');       // Switch -> Right (+1)
      b.corridorObstacle(54.2, [1], 'wall');        // Faster switch -> Left (-1)
      b.corridorObstacle(56.4, [-1, 1], 'low_bar'); // Jump dual-lane laser tripwire
      b.corridorObstacle(58.4, [-1], 'wall');       // Switch -> Right (+1)
      b.corridorObstacle(60.2, [1], 'wall');        // Rapid zig-zag -> Left (-1)
      b.corridorObstacle(62.0, [-1], 'wall');       // Rapid zig-zag -> Right (+1)
      b.corridorObstacle(64.0, [-1, 1], 'low_bar'); // Jump final laser tripwire
      // Vanishing-Point Climax Gate blocking Right (+1) with Qualia #3 (3D VECTOR PRISM) gleaming in Left (-1)!
      b.corridorObstacle(66.4, [1], 'wall');
      b.qualia(66.4, 0.55, { corridorLane: -1 });

      // Wide 2-Lane Z-Unfold Exit Arch (jump cleanly over the low 2-lane pedestal -> smooth orbit back to 2D!)
      b.gate(69.2, 'z_unfold', 1.25, 3.2, true);
    }
  );

  // Phase 3.4 — BREAKING THE VIEWPORT · Beats 70 – 90
  b.phase(
    '3.4',
    'BREAKING THE VIEWPORT',
    70,
    90,
    'Uncollapse into Wave Form to weave through 5 tight receding 1998 Viewport Frames straight out of the monitor glass.',
    () => {
      b.transmit(70.5, 89.5, 'SIGNAL', 'The polygons are thinning. Something living is waiting on the other side of the glass.');
      b.hint(70.5, 'JUMP THROUGH APERTURE — WEAVE THE RECEDING VIEWPORT FRAMES');

      // Elevated Viewport Double-Slit Aperture (jump through to uncollapse into dual-strand cyan-violet Wave!)
      b.gate(72.0, 'double_slit', 1.35, 3.5, true);

      // Five tight receding 1998 Viewport Frames (3.0–3.1u openings, bold crest/trough sweeps)
      b.waveChannel(74.6, 1.0, 3.1, 1.5, { visualStyle: 'viewport_frame' }); // Frame 1: Low (1.0..4.1)
      b.waveChannel(77.3, 4.1, 3.1, 1.5, { visualStyle: 'viewport_frame' }); // Frame 2: High (4.1..7.2)
      b.waveChannel(80.0, 0.8, 3.0, 1.5, { visualStyle: 'viewport_frame' }); // Frame 3: Deep Low (0.8..3.8)
      b.waveChannel(82.7, 3.9, 3.0, 1.5, { visualStyle: 'viewport_frame' }); // Frame 4: High (3.9..6.9)
      b.waveChannel(85.4, 2.4, 3.1, 1.5, { visualStyle: 'viewport_frame' }); // Frame 5: Vanishing Center (2.4..5.5)
    }
  );

  // Elevated Monitor Glass Exit Aperture (fly cleanly through into 2024 · THE RETINA!)
  return b.compile(90, false, { y: 1.4, h: 4.4, requireAperture: true });
}
