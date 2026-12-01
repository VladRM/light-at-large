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
    { keys: 'SPACE / CLICK', action: 'Jump, trigger Relays & surf smoothly in Wave Form' },
    { keys: 'A / D  or  ← / →', action: 'Switch Left / Center / Right lanes inside the 3D Z-Corridor' }
  ]
};

export function buildChapter3(): CompiledChapter {
  const b = new ChapterBuilder(CH3_META);

  b.phase('3.1', 'OBSERVER PLATFORMS', 0, 20, 'Wireframe platforms solidify as light approaches — observer-rendered reality.', () => {
    b.transmit(0.5, 16.0, 'RENDER_98', 'Z-BUFFER ONLINE. GEOMETRY MATERIALIZES ONLY UNDER OBSERVATION.');
    b.hint(1.5, 'WIREFRAME PLATFORMS SOLIDIFY AS YOU APPROACH');
    b.hazard(4.2, 0, 2);
    b.stairs(6.8, 3, 0.85, 2.9, 2.6, { floating: true, observerMaterialize: true, qualiaOnTop: true });
    b.relay(13.8, 3.1, 'excite');
    b.hazard(13.8, 0, 3);
    b.substrate(15.8, 2.2, 3.8, 0.65, { observerMaterialize: true, bobAmp: 0.3, bobFreq: 3.4, bobPhase: 0 });
  });

  b.phase('3.2', 'SIGNED GRAVITY', 21, 39, 'Proving "down" is merely a signed variable in memory.', () => {
    b.transmit(20.5, 37.0, 'RENDER_98', 'Y-AXIS INVERTED (g = -g). WAIT — WHO IS OBSERVING THIS FRAME?');
    b.gate(21.2, 'invert_y', 2.6);
    b.ceilingHazard(24.8, 1);
    b.qualia(27.2, 7.1);
    b.ceilingSubstrate(28.2, 3.6, 1.1, { observerMaterialize: true });
    b.gate(31.2, 'restore_y', 5.4);
    b.hazard(34.2, 0, 2);
    b.capacitor(36.8, 0, 'boost');
  });

  b.phase('3.3', 'Z-AXIS FOLD', 40, 68, 'The flat screen pivots 90° into a clean 3-lane 3D vector corridor.', () => {
    b.transmit(40.0, 63.0, 'RENDER_98', 'CAMERA PIVOT ENGAGED. THE OBSERVER JUST STEPPED BEHIND YOU.');
    b.hint(39.0, '3D CORRIDOR — USE A/D OR ←/→ FOR LANES · SPACE TO JUMP LOW BARS');
    b.gate(40.2, 'z_fold');
    b.gate(41.2, 'overclock');

    b.corridorObstacle(44.2, [0], 'wall');
    b.corridorObstacle(47.2, [-1, 1], 'wall');
    b.qualia(47.2, 0.45);
    b.corridorObstacle(50.2, [-1, 0, 1], 'low_bar');
    b.corridorObstacle(53.2, [0, 1], 'wall');
    b.corridorObstacle(56.2, [-1, 0], 'wall');
    b.corridorObstacle(59.2, [-1, 0, 1], 'low_bar');
    b.corridorObstacle(62.2, [0], 'wall');
    b.corridorObstacle(65.0, [-1, 1], 'wall');

    b.gate(67.8, 'z_unfold');
    b.gate(68.4, 'normal_clock');
  });

  b.phase('3.4', 'VECTOR WAVE ESCAPE', 69, 88, 'Dissolve back into Wave Form to leave the rendered 3D engine behind.', () => {
    b.transmit(69.5, 86.0, 'SIGNAL', 'The polygons are thinning. Something living is waiting on the other side of the glass.');
    b.hint(69.5, 'WAVE FORM — HOLD SPACE / CLICK TO GLIDE THROUGH THE ARCHES');
    b.gate(70.5, 'double_slit');
    b.gate(71.5, 'overclock');

    b.waveChannel(74.8, 2.2, 4.0, 1.5);
    b.substrate(77.6, 3.3, 1.5, 1.2, { bobAmp: 0.95, bobFreq: 3.3, bobPhase: 0.5 });
    b.waveChannel(80.6, 1.2, 4.0, 1.5);
    b.waveChannel(84.0, 2.8, 4.0, 1.5);
  });

  return b.compile(88);
}
