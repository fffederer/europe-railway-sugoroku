/**
 * 言語版の数: 題材の記事がある Wikipedia の言語版の数。名所の格(src/board/price-scale.ts)を決める。
 * Wikidata の項目のサイトリンクのうち、Wikipedia の言語版(enwiki・jawiki・simplewiki など)だけを数える。
 */

/** サイトリンクの名前が「〜wiki」で終わるが、Wikipedia の言語版ではないもの。 */
const NON_WIKIPEDIA_SITES = new Set([
  'commonswiki',
  'specieswiki',
  'metawiki',
  'mediawikiwiki',
  'wikidatawiki',
  'testwikidatawiki',
  'sourceswiki',
  'incubatorwiki',
  'outreachwiki',
  'wikimaniawiki',
  'foundationwiki',
  'wikifunctionswiki',
  'strategywiki',
  'nostalgiawiki',
  'testwiki',
  'test2wiki',
]);

/** Wikidata のサイトリンクの名前の一覧から、Wikipedia の言語版の数を数える(Wikiquote・Wikivoyage などは数えない)。 */
export function wikipediaEditionCount(sitelinks: Iterable<string>): number {
  let count = 0;
  for (const site of sitelinks) if (/^[a-z0-9_]+wiki$/.test(site) && !NON_WIKIPEDIA_SITES.has(site)) count++;
  return count;
}
