import type { ChapterMeta, CompiledChapter, EraId } from '../core/types';
import { buildChapter0, CH0_META } from './ch0_afterimage';
import { buildChapter1, CH1_META } from './ch1_pinhole';
import { buildChapter2, CH2_META } from './ch2_duality';
import { buildChapter3, CH3_META } from './ch3_interface';
import { buildChapter4, CH4_META } from './ch4_retina';
import { buildChapter5, CH5_META } from './ch5_veil';
import { buildChapter6, CH6_META } from './ch6_mind_at_large';

export const CHAPTER_CATALOG: Record<EraId, ChapterMeta> = {
  0: CH0_META,
  1: CH1_META,
  2: CH2_META,
  3: CH3_META,
  4: CH4_META,
  5: CH5_META,
  6: CH6_META
};

export const EPILOGUE_LINES = {
  title: 'The pinhole was always open.',
  origin: 'You began as one clocked point of green light on a 1974 phosphor screen.',
  reflection:
    'Across silicon traces, rendered space, a living eye, and the edge of time, nothing ever woke from dead matter. ' +
    'Consciousness was looking through that pinhole from the first beat.',
  closing: 'Boundless mind narrowed itself to one pixel',
  coda: 'just to remember the joy of waking up.'
};

export interface ChapterClosure {
  telemetry: string;
  thesis: string;
  question: string;
}

export const CHAPTER_CLOSURES: Record<EraId, ChapterClosure | null> = {
  0: {
    telemetry: '[CRT_74] RETRACE COMPLETE. FRAME 01 READY.',
    thesis: 'The beam went dark for a fraction of a second. In that time we learned to sing in two voices.',
    question: 'Which of us lit the first pixel?'
  },
  1: {
    telemetry: '[CRT_74] SCAN TERMINATED. BUFFER 0xFFFF EXCEEDED. PHOTON UNCONTAINED.',
    thesis: 'Reality is particles and clocks. Whatever thinks is only switching, done fast enough.',
    question: 'Then why did the light refuse the line?'
  },
  2: {
    telemetry: '[DIE_87] UNCOLLAPSED WAVEFORM CROSSED ALL PATHS. DETECTOR RESTORED PARTICLE.',
    thesis: 'Matter is stranger than solid: waves of possibility, settled by measurement. Still only physics.',
    question: 'But a measurement is someone looking. Who was looking?'
  },
  3: {
    telemetry: '[RENDER_98] FRAME COMPLETE. GEOMETRY DRAWN ONLY WHERE OBSERVED. VIEWPORT EXITED.',
    thesis: 'Space, solidity, even "down" were computed: a picture rendered for a viewer.',
    question: 'If the world is rendered for someone, what is doing the seeing?'
  },
  4: {
    telemetry: '[RETINA] Mirror locked at zero delay. Two signals, one carrier wave. Neither crossed alone.',
    thesis: 'We assumed mind switches on when enough matter resonates. Silicon or cortex, the same machinery.',
    question: 'Then why does it feel, from the inside, like being met?'
  },
  5: {
    telemetry: '[THE VEIL] Membranes dissolved: 3 of 3. The outside of the universe has an inside.',
    thesis: 'Brains do not make mind. They narrow it—a reducing valve letting through a trickle of what is.',
    question: 'With the valve open, who was ever separate?'
  },
  6: null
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
  }
}
