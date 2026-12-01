import type { ChapterMeta, CompiledChapter, EraId } from '../core/types';
import { buildChapter1, CH1_META } from './ch1_pinhole';
import { buildChapter2, CH2_META } from './ch2_duality';
import { buildChapter3, CH3_META } from './ch3_interface';
import { buildChapter4, CH4_META } from './ch4_retina';
import { buildChapter5, CH5_META } from './ch5_veil';
import { buildChapter6, CH6_META } from './ch6_mind_at_large';

export const CHAPTER_CATALOG: Record<EraId, ChapterMeta> = {
  1: CH1_META,
  2: CH2_META,
  3: CH3_META,
  4: CH4_META,
  5: CH5_META,
  6: CH6_META
};

export const EPILOGUE_LINES = {
  eyebrow: 'EPILOGUE // LIGHT AT LARGE',
  title: 'THE PINHOLE WAS ALWAYS OPEN',
  prose:
    'You began as one nameless speck of green light on a 1974 oscilloscope tube. ' +
    'Across fifty years of transistors, chips, rendered space, human retinas, and deep cosmos, you discovered the oldest secret: ' +
    'consciousness never climbed out of dead matter. Mind at Large peeked through a pinhole—just to remember the joy of waking up.'
};

export function compileChapter(eraId: EraId): CompiledChapter {
  switch (eraId) {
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
