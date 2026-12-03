import type { RouteStep } from './types';

/**
 * Chapter V reference route for `npm run sim -- 5` — completes redesigned THE VEIL with 3/3 qualia.
 * Every phrase uses Photon Frame (secondary = SHIFT) to freeze shutters, rotating clock-hands,
 * orbiting starlight bridges, the Cosmic Eye, the 180° Horizon Roll, and the Surrender Wall.
 */
export const route: RouteStep[] = [
  // ---- 5.1 THE OUTER SKIN (beats 0 – 22) ----
  // Deep-space approach toward colossal Gargantua Event Horizon (beats 6.8..7.3): hold SHIFT to become Light (Δτ = 0) & plunge inside!
  { beat: 5.8, action: 'secondary', hold: 2.0 }, // Freeze Gargantua & part the tidal shear curtain; plunge straight into the Event Horizon!
  { beat: 11.5, action: 'secondary', hold: 1.4 }, // Freeze Anti-Phase Shutter A (12.5) wide open; release so B (16.5) opens!
  { beat: 13.3, action: 'jump' }, // Optional arc to collect Qualia #1 (STILL SECOND @ 14.1, y 3.15)
  { beat: 18.0, action: 'secondary', hold: 1.5 }, // Freeze Clock-Hand (19.0) flat horizontal overhead
  { beat: 20.75, action: 'jump' }, // Jump through Outer Membrane Aperture (21.5) -> shatters Ring 1!

  // ---- 5.2 LINEAR TIME (beats 22 – 46) ----
  { beat: 23.0, action: 'jump' }, // Jump through Double-Slit (23.75) -> Cosmic Wave Form
  { beat: 25.2, action: 'jump', hold: 1.3 }, // Crest up for Shutter 1 (27.0, centerY 5.1)
  { beat: 26.0, action: 'secondary', hold: 1.4 }, // Freeze Shutter 1 open
  { beat: 29.5, action: 'secondary', hold: 1.4 }, // Freeze Shutter 2 (30.5, centerY 2.2) open
  { beat: 29.7, action: 'jump', hold: 0.45 }, // Lift gently off the floor into Shutter 2's centre (y ~ 1.8)
  { beat: 32.0, action: 'jump', hold: 1.35 }, // Glide up through Gliding Shutter 3 (34.0)
  { beat: 33.0, action: 'secondary', hold: 1.4 }, // Lock Gliding Shutter 3 at high crest (centerY 5.8)
  { beat: 36.5, action: 'secondary', hold: 1.4 }, // Freeze Clock-Hand 1 (37.5) flat horizontal; pass beneath it
  { beat: 38.15, action: 'jump', hold: 1.55 }, // Crest up through Qualia #2 (ETERNAL NOW @ 39.3, y 5.4) & over Clock-Hand 2
  { beat: 39.8, action: 'secondary', hold: 1.6 }, // Freeze Clock-Hand 2 (40.8) flat horizontal; glide above it
  { beat: 41.7, action: 'jump', hold: 1.1 }, // Catch wave cleanly through Photon Detector (43.25) -> Particle Form
  { beat: 44.75, action: 'jump' }, // Jump through Middle Membrane Aperture (45.5) -> shatters Ring 2!

  // ---- 5.3 THE REDUCING VALVE (beats 46 – 70) ----
  { beat: 48.0, action: 'secondary', hold: 1.55 }, // Freeze Orbital Bridge 1 (48.8) low (y 1.5)
  { beat: 48.05, action: 'jump' }, // Land on Bridge 1
  { beat: 49.55, action: 'jump' }, // Leap from Bridge 1 toward Bridge 2
  { beat: 50.2, action: 'secondary', hold: 1.45 }, // Freeze Orbital Bridge 2 (50.8) reachable (y 2.3)
  { beat: 51.55, action: 'jump' }, // Leap from Bridge 2 toward Bridge 3
  { beat: 52.3, action: 'secondary', hold: 1.5 }, // Freeze Orbital Bridge 3 (52.9) reachable (y 3.1)
  { beat: 55.5, action: 'secondary', hold: 1.4 }, // Hold Cosmic Eye (56.5) wide open!
  { beat: 55.75, action: 'jump' }, // Leap through the frozen Cosmic Eye
  { beat: 57.8, action: 'jump' }, // Leap through invert_y (58.5) -> 180° Cosmic Horizon Roll + collect Qualia #3 (61.2)!
  { beat: 62.1, action: 'secondary', hold: 1.5 }, // Freeze wide ceiling Veil Shutter (63.2) open & glide straight through
  { beat: 65.0, action: 'secondary', hold: 1.5 }, // Freeze inverted Clock-Hand (66.0) flat horizontal & glide past
  { beat: 68.1, action: 'jump' }, // Wide forgiving downward jump through ceiling restore_y (68.8) -> cosmos rolls upright!

  // ---- 5.4 THE STILL POINT (beats 70 – 92) ----
  { beat: 70.25, action: 'jump' }, // Jump through Double-Slit (71.0) -> Grand Stargate Wave Form
  { beat: 72.3, action: 'jump', hold: 1.2 }, // Crest into Stargate Ring 1 (74.0, centerY 4.7)
  { beat: 73.0, action: 'secondary', hold: 1.4 }, // Freeze Stargate Ring 1 open
  { beat: 76.5, action: 'secondary', hold: 1.4 }, // Freeze Stargate Ring 2 (77.5, centerY 2.4) open
  { beat: 76.6, action: 'jump', hold: 0.55 }, // Lift gently off the glass into Ring 2's centre (y ~ 1.9)
  { beat: 79.4, action: 'jump', hold: 1.0 }, // Crest into Stargate Ring 3 (81.0) -> Qualia #3 (THE OPEN VALVE)
  { beat: 80.0, action: 'secondary', hold: 1.4 }, // Freeze Stargate Ring 3 open
  { beat: 85.0, action: 'secondary', hold: 3.0 }, // SURRENDER WALL (86.5) — hold SHIFT (∞) to melt through!
  { beat: 89.2, action: 'jump', hold: 1.1 } // Glide cleanly into the elevated Horizon Rift Exit Aperture (92.0)
];
