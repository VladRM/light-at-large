import type { EraId } from '../core/types';

/**
 * The timbre each era's synth plays the score with, keyed by era id (the SKIN: a Reality Override restyles the voice,
 * never the score). Era ids are not in chapter order (campaign: 1, 2, 3, 4, 7, 5, 0, 6), so every era is spelled out
 * instead of compared with `>=`; a missing era is a compile error.
 */
export interface VoiceProfile {
  kick: { wave: OscillatorType; dur: number; f0: number; f1: number; level: number };
  snare: { freq: number; q: number; dur: number; level: number };
  hat: { freq: number; dur: number };
  /** `doubled`: a second, slightly sharp saw thickens the bass. */
  bass: { wave: OscillatorType; cutoff: number; q: number; dur: number; level: number; doubled: boolean };
  /** One oscillator per detune (cents); the level is split between them. */
  lead: { wave: OscillatorType; cutoff: number; dur: number; level: number; detunes: readonly number[] };
  arpVoice: { wave: OscillatorType; level: number };
  chord: { wave: OscillatorType; cutoff: number; level: number };
  /** The voice plays the score's arp line. */
  arp: boolean;
  /** The voice plays the score's chords. */
  chords: boolean;
}

// Shared pieces (values as the eras had them; read the table below by era).
const KICK = { wave: 'sine', dur: 0.12, f0: 140, f1: 48, level: 0.28 } as const;
const KICK_1974 = { wave: 'square', dur: 0.12, f0: 120, f1: 48, level: 0.28 } as const;
const KICK_DEEP = { wave: 'sine', dur: 0.19, f0: 155, f1: 38, level: 0.42 } as const;
const SNARE = { freq: 1700, q: 0.9, dur: 0.09, level: 0.24 } as const;
const SNARE_1974 = { freq: 1100, q: 2.5, dur: 0.09, level: 0.16 } as const;
const SNARE_DEEP = { freq: 2200, q: 0.9, dur: 0.14, level: 0.24 } as const;
const HAT = { freq: 7500, dur: 0.03 } as const;
const HAT_1974 = { freq: 4500, dur: 0.03 } as const;
const HAT_DEEP = { freq: 7500, dur: 0.045 } as const;
const BASS_DEEP = { wave: 'sawtooth', cutoff: 1400, q: 4.2, dur: 0.19, level: 0.24 } as const;
const LEAD_ONE: readonly number[] = [0];
const LEAD_TWO: readonly number[] = [-6, 6];
const LEAD_THREE: readonly number[] = [-10, 0, 10];
const ARP = { wave: 'triangle', level: 0.06 } as const;
const ARP_WIDE = { wave: 'triangle', level: 0.075 } as const;
const CHORD = { wave: 'sawtooth', cutoff: 1400, level: 0.065 } as const;
const CHORD_WIDE = { wave: 'sawtooth', cutoff: 2400, level: 0.09 } as const;

/** Ch VI The Veil (5), Ch VIII Mind at Large (6) and Ch V The Palimpsest's skin (7) share the widest voice. */
const WIDE: VoiceProfile = {
  kick: KICK_DEEP,
  snare: SNARE_DEEP,
  hat: HAT_DEEP,
  bass: { ...BASS_DEEP, doubled: true },
  lead: { wave: 'sawtooth', cutoff: 5200, dur: 0.24, level: 0.14, detunes: LEAD_THREE },
  arpVoice: ARP_WIDE,
  chord: CHORD_WIDE,
  arp: true,
  chords: true
};

export const VOICE_PROFILE: Record<EraId, VoiceProfile> = {
  // Ch VII The Afterimage: a long sine lead and triangle chords over the plain kit.
  0: {
    kick: KICK,
    snare: SNARE,
    hat: HAT,
    bass: { wave: 'sawtooth', cutoff: 950, q: 1.5, dur: 0.15, level: 0.24, doubled: false },
    lead: { wave: 'sine', cutoff: 3400, dur: 0.86, level: 0.14, detunes: LEAD_ONE },
    arpVoice: ARP,
    chord: { wave: 'triangle', cutoff: 1400, level: 0.065 },
    arp: false,
    chords: false
  },
  // Ch I The Pinhole (1974): 1-bit squares, short and dry.
  1: {
    kick: KICK_1974,
    snare: SNARE_1974,
    hat: HAT_1974,
    bass: { wave: 'square', cutoff: 800, q: 1.5, dur: 0.15, level: 0.15, doubled: false },
    lead: { wave: 'square', cutoff: 2400, dur: 0.14, level: 0.13, detunes: LEAD_ONE },
    arpVoice: ARP,
    chord: CHORD,
    arp: false,
    chords: false
  },
  // Ch II Duality: chip square lead and arp, triangle bass.
  2: {
    kick: KICK,
    snare: SNARE,
    hat: HAT,
    bass: { wave: 'triangle', cutoff: 950, q: 1.5, dur: 0.15, level: 0.24, doubled: false },
    lead: { wave: 'square', cutoff: 3400, dur: 0.24, level: 0.14, detunes: LEAD_ONE },
    arpVoice: { wave: 'square', level: 0.06 },
    chord: CHORD,
    arp: true,
    chords: false
  },
  // Ch III The Interface: saw lead and bass, chords.
  3: {
    kick: KICK,
    snare: SNARE,
    hat: HAT,
    bass: { wave: 'sawtooth', cutoff: 950, q: 1.5, dur: 0.15, level: 0.24, doubled: false },
    lead: { wave: 'sawtooth', cutoff: 3400, dur: 0.24, level: 0.14, detunes: LEAD_ONE },
    arpVoice: ARP,
    chord: CHORD,
    arp: true,
    chords: true
  },
  // Ch IV The Retina: deeper kit, resonant bass, a two-voice lead.
  4: {
    kick: KICK_DEEP,
    snare: SNARE_DEEP,
    hat: HAT_DEEP,
    bass: { ...BASS_DEEP, doubled: false },
    lead: { wave: 'sawtooth', cutoff: 5200, dur: 0.24, level: 0.14, detunes: LEAD_TWO },
    arpVoice: ARP,
    chord: CHORD,
    arp: true,
    chords: true
  },
  5: WIDE,
  6: WIDE,
  7: WIDE
};

/** The voice SFX are played with, keyed by era id (the skin; Ch VIII's retro phase plays the 1974 voice). */
export interface SfxVoice {
  jump: { wave: OscillatorType; f0: number; f1: number };
  traceContactWave: OscillatorType;
  relayWave: OscillatorType;
  capacitorWave: OscillatorType;
  qualiaWave: OscillatorType;
  gateWave: OscillatorType;
  collapse: { wave: OscillatorType; f0: number; noiseCutoff: number };
}

/** The chip eras (0, 1, 2) play square SFX. */
const SFX_CHIP: SfxVoice = {
  jump: { wave: 'square', f0: 320, f1: 680 },
  traceContactWave: 'sine',
  relayWave: 'square',
  capacitorWave: 'square',
  qualiaWave: 'square',
  gateWave: 'square',
  collapse: { wave: 'square', f0: 290, noiseCutoff: 3000 }
};

/** 1974: chip squares, lower and darker. */
const SFX_1974: SfxVoice = {
  jump: { wave: 'square', f0: 260, f1: 520 },
  traceContactWave: 'square',
  relayWave: 'square',
  capacitorWave: 'square',
  qualiaWave: 'square',
  gateWave: 'square',
  collapse: { wave: 'square', f0: 210, noiseCutoff: 1400 }
};

const SFX_SMOOTH: SfxVoice = {
  jump: { wave: 'sine', f0: 320, f1: 680 },
  traceContactWave: 'sine',
  relayWave: 'triangle',
  capacitorWave: 'sawtooth',
  qualiaWave: 'sine',
  gateWave: 'sawtooth',
  collapse: { wave: 'sawtooth', f0: 290, noiseCutoff: 3000 }
};

export const SFX_VOICE: Record<EraId, SfxVoice> = {
  0: SFX_CHIP,
  1: SFX_1974,
  2: SFX_CHIP,
  3: SFX_SMOOTH,
  4: SFX_SMOOTH,
  5: SFX_SMOOTH,
  6: SFX_SMOOTH,
  7: SFX_SMOOTH
};
