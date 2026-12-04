import { describe, expect, it } from 'vitest';
import { PROPERTY_TABLE_HEADER, parsePropertyTable, propertiesByStation, serializePropertyTable } from './property-table';
import { PROPERTY_TAG_NAMES } from './types';

const MAN = 10_000;

/** 見出しの行に、行を続けた表(TSV)。行は列をタブでつないだもの。 */
const table = (...rows: string[][]): string => [PROPERTY_TABLE_HEADER, ...rows.map((r) => r.join('\t'))].join('\n');

const row = (
  overrides: Partial<Record<'station' | 'name' | 'industry' | 'tags' | 'fame' | 'price' | 'rate' | 'count' | 'basis' | 'basisValue' | 'editions' | 'description', string>> = {},
): string[] => {
  const r = {
    station: 'bordeaux',
    name: 'ワインの醸造所',
    industry: '食品',
    tags: 'ワイン',
    fame: '5',
    price: '8000',
    rate: '10',
    count: '1',
    basis: '',
    basisValue: '',
    editions: '',
    description: 'ボルドーはワインの産地。',
    ...overrides,
  };
  return [r.station, r.name, r.industry, r.tags, r.fame, r.price, r.rate, r.count, r.basis, r.basisValue, r.editions, r.description];
};

const parsed = (text: string) => {
  const result = parsePropertyTable(text);
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
  return result.rows;
};

describe('物件データの表(TSV)を読む', () => {
  it('1行を、種別・タグ・知名度・価格(円)・収益率・件数・解説を持つ行として読む', () => {
    const rows = parsed(table(row({ tags: 'ワイン,祭り', price: '8000', rate: '-20' })));
    expect(rows).toEqual([
      {
        station: 'bordeaux',
        name: 'ワインの醸造所',
        industry: 'food',
        tags: ['wine', 'festival'],
        fame: 5,
        price: 8000 * MAN,
        ratePercent: -20,
        count: 1,
        description: 'ボルドーはワインの産地。',
      },
    ]);
  });

  it('タグの列は空でよく、読点でも区切れる。改行が CRLF でも読める', () => {
    const text = table(row({ tags: '' }), row({ tags: 'ワイン、 港' })).replace(/\n/g, '\r\n') + '\r\n';
    expect(parsed(text).map((r) => r.tags)).toEqual([[], ['wine', 'port']]);
  });

  it('タグの一覧のどの名前も、そのタグとして読む', () => {
    for (const [tag, name] of Object.entries(PROPERTY_TAG_NAMES)) {
      expect(parsed(table(row({ tags: name }))).map((r) => r.tags)).toEqual([[tag]]);
    }
  });

  it('不正な値を、行番号と列名で示す', () => {
    const result = parsePropertyTable(
      table(
        row({ industry: '鉱業', tags: 'ワイン,鉄道', fame: '6' }),
        row({ price: '1234.5', rate: '-60', count: '0', description: ' ' }),
        ['bordeaux', '列が足りない'],
      ),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.map((p) => `${p.line}:${p.column}`)).toEqual([
      '2:種別',
      '2:タグ',
      '2:知名度',
      '3:価格(万円)',
      '3:収益率(%)',
      '3:件数',
      '3:解説',
      '4:行全体',
    ]);
  });

  it('見出しの行が違えば読まない', () => {
    const result = parsePropertyTable('駅\t名前\n');
    expect(result.ok).toBe(false);
  });

  it('根拠の指標と値の列を、価格の根拠として読む。値は小数でよい。どちらも空なら根拠なし', () => {
    const rows = parsed(
      table(
        row({ name: 'コロッセオ', industry: '観光', basis: '来訪者数', basisValue: '740', editions: '142' }),
        row({ name: 'ガラス工房', industry: '製造', basis: '売上高', basisValue: '0.15' }),
        row(),
      ),
    );
    expect(rows.map((r) => r.basis)).toEqual([{ kind: 'visitors', value: 740, editions: 142 }, { kind: 'revenue', value: 0.15 }, undefined]);
    expect('basis' in rows[2]!).toBe(false);
  });

  it('無料の名所は「無料の来訪者数」として、言語版の数と一緒に読み書きする', () => {
    const text = table(row({ name: 'ノートルダム大聖堂', industry: '文化', basis: '無料の来訪者数', basisValue: '1200', editions: '116' }));
    const rows = parsed(text);
    expect(rows[0]!.basis).toEqual({ kind: 'freeVisitors', value: 1200, editions: 116 });
    expect(serializePropertyTable(rows)).toContain('\t無料の来訪者数\t1200\t116\t');
  });

  it('根拠の指標が一覧にない、値だけ・指標だけ、値が正の数でなければ、その列を示す', () => {
    const result = parsePropertyTable(
      table(
        row({ basis: '従業員数', basisValue: '100' }),
        row({ basisValue: '100' }),
        row({ basis: '売上高' }),
        row({ basis: '売上高', basisValue: '0' }),
        row({ basis: '売上高', basisValue: '1,000' }),
        row({ basis: '来訪者数', basisValue: '100' }),
        row({ basis: '来訪者数', basisValue: '100', editions: '1.5' }),
        row({ basis: '売上高', basisValue: '100', editions: '30' }),
      ),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.map((p) => `${p.line}:${p.column}`)).toEqual([
      '2:根拠の指標',
      '3:根拠の指標',
      '4:根拠の値',
      '5:根拠の値',
      '6:根拠の値',
      '7:言語版の数',
      '8:言語版の数',
      '9:言語版の数',
    ]);
  });
});

describe('表の行を、駅ごとの物件にする', () => {
  it('件数 n の行は n 件の同一物件になり、駅の中は価格の安い順・同じ価格なら収益率の低い順に並ぶ', () => {
    const rows = parsed(
      table(
        row({ name: '大聖堂', industry: '文化', tags: '', price: '200000', rate: '1' }),
        row({ name: 'ワインの店', price: '1000', rate: '80', count: '2' }),
        row({ name: 'ぶどう畑', industry: '農林', price: '8000', rate: '10', count: '3' }),
        row({ name: 'カヌレの店', price: '1000', rate: '50' }),
        row({ station: 'lyon', name: 'ソーセージの店' }),
      ),
    );
    const stations = propertiesByStation(rows);
    expect([...stations.keys()]).toEqual(['bordeaux', 'lyon']);
    const bordeaux = stations.get('bordeaux')!;
    expect(bordeaux.map((p) => [p.id, p.name, p.price / MAN, p.ratePercent])).toEqual([
      ['bordeaux-1', 'カヌレの店', 1000, 50],
      ['bordeaux-2', 'ワインの店', 1000, 80],
      ['bordeaux-3', 'ワインの店', 1000, 80],
      ['bordeaux-4', 'ぶどう畑', 8000, 10],
      ['bordeaux-5', 'ぶどう畑', 8000, 10],
      ['bordeaux-6', 'ぶどう畑', 8000, 10],
      ['bordeaux-7', '大聖堂', 200000, 1],
    ]);
    expect(bordeaux[3]).toMatchObject({ industry: 'agriculture', tags: ['wine'], fame: 5 });
    expect(bordeaux[6]!.tags).toEqual([]);
  });

  it('同一物件のタグは、物件ごとに別の配列になる', () => {
    const [a, b] = propertiesByStation(parsed(table(row({ count: '2' })))).get('bordeaux')!;
    expect(a!.tags).not.toBe(b!.tags);
  });
});

describe('表の行を、物件データの表(TSV)に書き出す', () => {
  it('見出しの行と、1行1物件を LF でつなぎ、最後に改行を付ける。読み直すと同じ行になる', () => {
    const rows = parsed(table(row({ tags: 'ワイン、祭り', rate: '-20', basis: '売上高', basisValue: '2.5' }), row({ station: 'lyon', name: 'ソーセージの店', tags: '', price: '1000', count: '3' })));
    const text = serializePropertyTable(rows);
    expect(text).toBe(
      [
        PROPERTY_TABLE_HEADER,
        'bordeaux\tワインの醸造所\t食品\tワイン,祭り\t5\t8000\t-20\t1\t売上高\t2.5\t\tボルドーはワインの産地。',
        'lyon\tソーセージの店\t食品\t\t5\t1000\t10\t3\t\t\t\tボルドーはワインの産地。',
        '',
      ].join('\n'),
    );
    expect(parsed(text)).toEqual(rows);
  });

  it('物件名や解説にタブや改行があれば、空白に置き換える(列がずれないように)', () => {
    const [r] = parsed(table(row()));
    const text = serializePropertyTable([{ ...r!, name: 'ワイン\tの店', description: '1文目。\r\n2文目。' }]);
    expect(parsed(text)[0]).toMatchObject({ name: 'ワイン の店', description: '1文目。 2文目。' });
  });

  it('行がなければ、見出しの行だけになる', () => {
    expect(serializePropertyTable([])).toBe(PROPERTY_TABLE_HEADER + '\n');
  });
});
