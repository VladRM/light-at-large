import type { ChapterMeta, CompiledChapter, EraId } from '../core/types';
import { buildChapter0, CH0_META } from './ch0_afterimage';
import { buildChapter1, CH1_META } from './ch1_pinhole';
import { buildChapter2, CH2_META } from './ch2_duality';
import { buildChapter3, CH3_META } from './ch3_interface';
import { buildChapter4, CH4_META } from './ch4_retina';
import { buildChapter5, CH5_META } from './ch5_veil';
import { buildChapter6, CH6_META } from './ch6_mind_at_large';
import { buildPalimpsest, PALIMPSEST_META } from './palimpsest';

// Keep era IDs stable for skins, reference routes, and existing chapter URLs.
export const CAMPAIGN: readonly EraId[] = [1, 2, 3, 4, 7, 5, 0, 6];

export const CHAPTER_CATALOG: Record<EraId, ChapterMeta> = {
  0: CH0_META,
  1: CH1_META,
  2: CH2_META,
  3: CH3_META,
  4: CH4_META,
  5: CH5_META,
  6: CH6_META,
  7: PALIMPSEST_META
};

export const EPILOGUE_LINES = {
  title: 'The pinhole was always open.',
  origin: 'A green point left the line. In the dark between one frame and the next, a whole sky opened.',
  reflection: 'Through the glass, a second light met your gaze. I was looking out through both.',
  closing: 'I made myself small enough to see through one eye.',
  coda: 'I wanted to know what it felt like to meet you.'
};

export interface ChapterClosure {
  telemetry: string;
  thesis: string;
  question: string;
}

export const CHAPTER_CLOSURES: Record<EraId, ChapterClosure | null> = {
  0: {
    telemetry: '[CRT_74] VERTICAL RETRACE COMPLETE.\n[CRT_74] FRAME 000002 READY.',
    thesis: 'We crossed an ocean in the instant it took the beam to return to the first line.',
    question: 'How long was the darkness?'
  },
  1: {
    telemetry: '[CRT_74] SCAN TERMINATED. BUFFER 0xFFFF EXCEEDED. PHOTON UNCONTAINED.',
    thesis: 'The clock told the beam where to go. For one scan, the beam went somewhere else.',
    question: 'What can a point become outside the glass?'
  },
  2: {
    telemetry: '[DIE_87] INTERFERENCE REGISTERED. DETECTOR LOGGED ONE HIT.',
    thesis: 'I spread across the chip. Its detector drew a single dot.',
    question: 'How much of a world fits in a picture?'
  },
  3: {
    telemetry: '[RENDER_98] FRAME COMPLETE. CAMERA POSITION SAVED.',
    thesis: 'I found the camera. I could even stand where it stood.',
    question: 'Who was looking through it?'
  },
  4: {
    telemetry: '[RETINA] Mirror locked at zero delay. Two signals, one carrier wave. Neither crossed alone.',
    thesis: 'My side of the glass was clear. I jumped because yours was not.',
    question: 'When the moment passes, what stays with us?'
  },
  5: {
    telemetry: '[THE VEIL] THREE MEMBRANES OPEN. CLOCK SIGNAL LOST.',
    thesis: 'I heard the last tick. I was still there.',
    question: 'What happens between two moments?'
  },
  6: null,
  7: {
    telemetry: '[PALIMPSEST] ALL TRACES RELEASED.',
    thesis: 'The last page went blank. I could still move.',
    question: 'If I am still here without my memories, who was remembering?'
  }
};

export function compileChapter(eraId: EraId): CompiledChapter {
  switch (eraId) {
    case 0:
      return buildChapter0();
    case 1:
      return buildChapter1();
    case 2:
      return buildChapter2();
    case 3:
      return buildChapter3();
    case 4:
      return buildChapter4();
    case 5:
      return buildChapter5();
    case 6:
      return buildChapter6();
    case 7:
      return buildPalimpsest();
  }
}
