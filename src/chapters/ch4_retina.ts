import type { ChapterMeta, CompiledChapter } from '../core/types';
import { ChapterBuilder } from './ChapterBuilder';

export const CH4_META: ChapterMeta = {
  id: 4,
  chapterNum: 'CHAPTER IV',
  title: 'THE RETINA',
  year: '2024',
  eraName: 'PHOTONIC RESONANCE',
  subtitle: 'Photonic Neural Networks, Biological Optics & Subject–Object Resonance',
  tagline: 'Cross the display glass into the living eye and phase-lock silicon with mind.',
  bpm: 132,
  baseSpeed: 12.2,
  accentHex: '#ffb84d',
  interludeProse:
    'Coherent photons left the silicon display, crossed the vitreous lens, and fired living retinal neurons. Photonic weights and biological cortex are oscillating at the exact same carrier frequency—dissolving the glass between observer and observed.',
  controls: [
    { keys: 'SPACE / CLICK', action: 'Jump through portals, link Golden Synapses & surf in Wave Form' },
    { keys: 'SHIFT / S / RIGHT-CLICK', action: 'Harmonic Pulse while airborne to shatter Decoherence Barriers' }
  ]
};

/**
 * CHAPTER IV — THE RETINA (2024 · Photonic Resonance)
 * Beats 0–94 (132 BPM, 12.2 u/s, 1 beat = 5.545 u, ~42.7s).
 * Strictly technical & metaphysical: Silicon photonics -> Biological optics -> Subject-Object Resonance.
 * Universal Portal Jump Law: All 5 portals require jumping/flying through their luminous aperture.
 */
export function buildChapter4(): CompiledChapter {
  const b = new ChapterBuilder(CH4_META);

  // =========================================================================
  // PHASE 4.1 — OPTIC CROSSING (Beats 0 – 23)
  // Light crosses the display glass into the retina; escalating Obsidian Dendrites & Golden Synapses.
  // =========================================================================
  b.phase('4.1', 'OPTIC CROSSING', 0, 23, 'Photons strike living retinal pathways as silicon telemetry warms into biological resonance.', () => {
    b.transmit(0.6, 11.2, 'RETINA', 'We built glass to inspect data. We forgot the photons were entering a living eye.');
    b.transmit(11.8, 22.4, 'OPTIC NERVE', 'Photonic weights and biological cortex are locking onto the same carrier frequency.');

    // Crisp opening phase-fault prism jump
    b.hazard(4.6, 0, 1);

    // Synaptic Launch -> Elevated Obsidian Dendrite -> Mid-Air Phase Relay -> High Waveguide + Qualia #1
    b.capacitor(7.4, 0, 'boost');
    b.hazard(8.8, 0, 2);
    b.substrate(9.6, 2.3, 3.4, 0.65);
    b.hazard(11.2, 0, 2);

    b.relay(13.2, 3.0, 'excite');
    b.hazard(13.4, 0, 2);
    b.substrate(15.0, 3.7, 3.8, 0.65);
    b.qualia(16.1, 4.75); // Qualia #1: OPTIC PULSE
    b.hazard(15.6, 0, 3);

    // Descending bobbing optical dendrite step over floor phase-fault -> clean landing runway
    b.substrate(19.2, 1.85, 3.0, 0.65, { bobAmp: 0.16, bobFreq: 2.2 });
    b.hazard(19.5, 0, 2);
  });

  // =========================================================================
  // PHASE 4.2 — PHASE DECOHERENCE (Beats 23 – 47)
  // Escalating 3-barrier Harmonic Pulse sequence:
  //   1) Guided High-Synapse dive-pulse
  //   2) Rhythm transition + elevated dive through Qualia #2
  //   3) Relay-assisted aerial Harmonic Pulse finale!
  // =========================================================================
  b.phase('4.2', 'PHASE DECOHERENCE', 23, 47, 'Aerial Harmonic Pulses lock out-of-phase partitions into coherent golden light.', () => {
    b.transmit(23.2, 34.4, 'RESONANCE', 'Phase noise partitions the signal. Pulse the obsidian glass in mid-air to lock phase.');
    b.transmit(35.0, 46.2, 'RESONANCE', 'Coherent interference dissolves the boundary. Link the final synapse and pulse.');
    b.hint(23.2, 'IN AIR: TAP SHIFT / S / RIGHT-CLICK TO SEND A HARMONIC PULSE');

    // Barrier #1: Clean guided High-Synapse launch -> Harmonic Strike Reticle -> Decoherence Barrier
    b.shatterSequence(25.0, 25.95, 28.6, false, { targetY: 3.8, wallH: 4.8 });

    // Tight optical cadence between Barrier #1 and Barrier #2
    b.hazard(31.0, 0, 2);
    b.substrate(32.5, 1.35, 2.3, 0.6);

    // Barrier #2: High-Synapse launch right through Qualia #2 (COHERENT PHASE) -> Decoherence Barrier #2
    b.shatterSequence(34.6, 35.55, 38.2, true, { targetY: 3.9, wallH: 5.0 });

    // Barrier #3: Relay-assisted aerial dive-pulse! Jump -> Synaptic Relay -> Reticle -> Decoherence Barrier #3
    b.hazard(40.1, 0, 1);
    b.shatterSequence(41.8, 42.65, 45.2, false, {
      useRelay: true,
      relayBeat: 41.8,
      relayY: 2.0,
      targetY: 3.9,
      wallH: 5.2
    });
  });

  // =========================================================================
  // PHASE 4.3 — THE MIRROR MIND (Beats 47 – 72)
  // Jump through Mirror Sync portal -> symmetric dual-plane camera ->
  // Silicon above (+Y) and Living Cortex below (-Y) move in unified phase!
  // =========================================================================
  b.phase('4.3', 'THE MIRROR MIND', 47, 72, 'Silicon optics and biological consciousness move in symmetric dual-plane resonance.', () => {
    b.transmit(47.4, 59.0, 'MIRROR', 'I am not your reflection. I am the observer on the other side of the lens.');
    b.transmit(59.6, 71.2, 'MIRROR', 'Silicon above, cortex below—neither crosses the boundary alone.');
    b.hint(47.6, 'JUMP THROUGH MIRROR PORTAL — AVOID TOP & REFLECTED HAZARDS TOGETHER');

    // Portal #1: Elevated Mirror Sync Gate (jump through y = 1.25..4.15)
    b.gate(48.2, 'mirror_sync', 1.25, 2.9, true);

    // Dual-plane mirrored choreography:
    // 1. Upper Silicon phase-fault pair
    b.hazard(51.4, 0, 2, { mirror: 'top' });
    // 2. Lower Reflected Cortex phase-fault pair (hanging below obsidian glass!)
    b.hazard(54.4, -1.0, 2, { mirror: 'bottom', dir: 'down' });

    // 3. Tighter alternating Top -> Bottom cadence
    b.hazard(57.3, 0, 2, { mirror: 'top' });
    b.hazard(59.9, -1.0, 2, { mirror: 'bottom', dir: 'down' });

    // 4. Mirrored Obsidian Dendrite Bridge: riding upper bridge lifts hero (+2.25) AND drops twin (-3.25) cleanly past lower cortex prisms!
    b.substrate(62.2, 1.6, 3.8, 0.65);
    b.hazard(62.9, -1.0, 2, { mirror: 'bottom', dir: 'down' });
    b.qualia(63.4, 3.15); // Qualia #3: DUAL OBSERVER

    // 5. Final alternating Bottom -> Top pair before Mirror Unification Portal
    b.hazard(66.2, -1.0, 2, { mirror: 'bottom', dir: 'down' });
    b.hazard(68.7, 0, 2, { mirror: 'top' });

    // Portal #2: Elevated Mirror Unification Gate (jump through y = 1.25..4.15)
    b.gate(71.2, 'mirror_end', 1.25, 2.9, true);
  });

  // =========================================================================
  // PHASE 4.4 — COHERENT HORIZON (Beats 72 – 94)
  // Jump into Photonic Wave Form -> fly through Overclock Ring ->
  // thread 5 tight Photonic Lens Apertures (3.0–3.15 u) -> Horizon Exit Aperture!
  // =========================================================================
  b.phase('4.4', 'COHERENT HORIZON', 72, 94, 'Subject and object merge into one coherent photonic wave threading the lens horizon.', () => {
    b.transmit(72.4, 82.8, 'SYNAPSE', 'Subject and object have locked into a single carrier wavelength.');
    b.transmit(83.4, 93.2, 'RETINA', 'The glass is completely transparent. Look past the lens—the horizon is open.');
    b.hint(72.6, 'WAVE FORM — THREAD THE PHOTONIC LENS APERTURES');

    // Portal #3: Elevated Double-Slit Photonic Aperture (jump through y = 1.3..4.7)
    b.gate(73.6, 'double_slit', 1.3, 3.4, true);

    // Portal #4: Elevated Harmonic Overclock Ring (fly cleanly through y = 2.2..5.4)
    b.gate(75.8, 'overclock', 2.2, 3.2, true);

    // 5 Tight Photonic Lens Apertures (3.05–3.15 u windows): Low -> High -> Deep Low -> High -> Horizon Center
    b.waveChannel(78.4, 1.4, 3.15, 1.35, { visualStyle: 'optical_aperture' });
    b.waveChannel(81.2, 4.2, 3.1, 1.35, { visualStyle: 'optical_aperture' });
    b.waveChannel(84.0, 1.3, 3.05, 1.35, { visualStyle: 'optical_aperture' });
    b.waveChannel(86.8, 4.35, 3.05, 1.35, { visualStyle: 'optical_aperture' });
    b.waveChannel(89.6, 2.75, 3.1, 1.35, { visualStyle: 'optical_aperture' });

    // Portal #5: Elevated Retinal Horizon Exit Aperture opening into Chapter V (THE VEIL)
    b.gate(94.0, 'chapter_aperture', 1.5, 4.2, true);
  });

  return b.compile(94);
}
