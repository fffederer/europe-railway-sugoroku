import { describe, expect, it } from 'vitest';
import { wikipediaEditionCount } from './editions-count';

describe('言語版の数', () => {
  it('Wikipedia の言語版のサイトリンクだけを数え、Commons・Wikiquote・Wikivoyage などは数えない', () => {
    const sitelinks = ['enwiki', 'jawiki', 'zh_min_nanwiki', 'simplewiki', 'commonswiki', 'enwikiquote', 'dewikivoyage', 'specieswiki', 'metawiki'];
    expect(wikipediaEditionCount(sitelinks)).toBe(4);
  });
});
