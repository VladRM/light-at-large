import { describe, expect, it } from 'vitest';
import { CAMPAIGN, compileChapter } from '../src/chapters';
import { deriveChapterFeatures } from '../src/chapters/ChapterBuilder';
import { routeSlug } from '../scripts/routes';

describe('deriveChapterFeatures', () => {
  it.each(CAMPAIGN)('chapter %i features match the snapshot', (era) => {
    const chapter = compileChapter(era);
    // compile() and a fresh derivation agree, and both are pinned per chapter.
    expect(deriveChapterFeatures(chapter.meta, chapter.items, chapter.features.veil)).toEqual(chapter.features);
    expect(chapter.features).toMatchSnapshot(routeSlug(era));
  });
});
