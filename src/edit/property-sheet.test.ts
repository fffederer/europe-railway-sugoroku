import { describe, expect, it } from 'vitest';
import { PROPERTY_TABLE_HEADER, parsePropertyTable, serializePropertyTable } from '../board/property-table';
import { PRICE_SCALES } from '../board/price-scale';
import { checkPropertySheet, sheetRowsOf, type SheetRow } from './property-sheet';
import { MAN } from '../board/types';

const STATIONS = new Set(['bordeaux', 'lyon']);

/** 目安どおりの1行(1000万の店・知名度3・50%)。 */
const cells = (overrides: Partial<SheetRow> = {}): SheetRow => ({
  駅ID: 'bordeaux',
  物件名: 'カヌレの店',
  種別: '食品',
  タグ: '',
  知名度: '3',
  '価格(万円)': '1000',
  '収益率(%)': '50',
  件数: '1',
  根拠の指標: '',
  根拠の値: '',
  言語版の数: '',
  解説: 'ボルドーの菓子。',
  ...overrides,
});

/** bordeaux に、同一物件を含めて5件。 */
const validSheet = (): SheetRow[] => [
  cells(),
  cells({ 物件名: 'ぶどう畑', 種別: '農林', タグ: 'ワイン', '価格(万円)': '8000', '収益率(%)': '10', 件数: '3' }),
  cells({ 物件名: '大聖堂', 種別: '文化', '価格(万円)': '50000', '収益率(%)': '1' }),
];

const where = (sheet: SheetRow[]) =>
  checkPropertySheet(sheet, STATIONS).issues.map((i) => `${i.level} ${i.row ?? '-'}:${i.column ?? '-'}`);

describe('表の編集画面の表を読む', () => {
  it('物件データの表(TSV)を、列の名前で引けるセルの行にする', () => {
    const text = serializePropertyTable(parsed(validSheet()));
    const result = sheetRowsOf(text);
    expect(result).toEqual({ ok: true, rows: validSheet() });
  });

  it('見出しの行が違えば読まない', () => {
    expect(sheetRowsOf('駅\t名前\n').ok).toBe(false);
  });
});

describe('表の編集画面の表を確かめる', () => {
  it('ルールを守り目安どおりの表には問題がなく、保存する行を返す', () => {
    const check = checkPropertySheet(validSheet(), STATIONS);
    expect(check.issues).toEqual([]);
    expect(check.table).toEqual(parsed(validSheet()));
  });

  it('読めない値と盤面にない駅は、行と列を示す error になり、保存する行を返さない', () => {
    const sheet = validSheet();
    sheet[0] = cells({ 種別: '鉱業', タグ: 'ワイン,鉄道' });
    sheet[2] = cells({ 駅ID: 'atlantis', 知名度: '6' });
    const check = checkPropertySheet(sheet, STATIONS);
    expect(check.table).toBeNull();
    expect(check.issues.filter((i) => i.level === 'error').map((i) => `${i.row}:${i.column}`)).toEqual([
      '0:種別',
      '0:タグ',
      '2:駅ID',
      '2:知名度',
    ]);
  });

  it('価格の刻み・収益率の段・駅の件数に反する値は rule になり、件数は駅の全部の行に示す', () => {
    const sheet = validSheet();
    sheet[0] = cells({ '価格(万円)': '2000' });
    sheet[2] = cells({ 物件名: '大聖堂', 種別: '文化', '価格(万円)': '50000', '収益率(%)': '4', 件数: '2' });
    sheet.push(cells({ 駅ID: 'lyon', 件数: '5' }));
    expect(where(sheet).filter((w) => w.startsWith('rule'))).toEqual([
      'rule 0:価格(万円)',
      'rule 2:収益率(%)',
      'rule 0:件数',
      'rule 1:件数',
      'rule 2:件数',
    ]);
    expect(checkPropertySheet(sheet, STATIONS).table).toHaveLength(4);
  });

  it('0%とマイナスの物件が件数を数えて10件を超えると、表全体の rule と、その行の収益率の rule になる', () => {
    const lyon = [cells({ 駅ID: 'lyon', '収益率(%)': '0', 件数: '3' }), cells({ 駅ID: 'lyon', '収益率(%)': '-10', 件数: '5' })];
    expect(where([...validSheet(), ...lyon])).toEqual([]);
    const tooMany = [...validSheet(), ...lyon, cells({ 物件名: '赤字の工場', '収益率(%)': '-50', 件数: '3' })];
    expect(where(tooMany)).toEqual(['rule -:-', 'rule 3:収益率(%)', 'rule 4:収益率(%)', 'rule 5:収益率(%)']);
  });

  it('目安から外れた値は warning になり、保存する行は返す', () => {
    const sheet = validSheet();
    sheet[0] = cells({ '収益率(%)': '5' });
    const check = checkPropertySheet(sheet, STATIONS);
    expect(check.issues.map((i) => `${i.level} ${i.row}:${i.column}`)).toEqual(['warning 0:収益率(%)']);
    expect(check.table).not.toBeNull();
  });

  it('根拠のある行の価格が換算表の価格と違えば、換算表の価格を示す warning になる', () => {
    const sheet = validSheet();
    // 大聖堂(文化・5億・1%)に、頂点の名所と同じ来訪者数と、名所の格10の言語版の数を根拠として書く: 換算表では5000億。
    const { apex, rankThresholds } = PRICE_SCALES.visitors;
    sheet[2] = { ...sheet[2]!, 根拠の指標: '来訪者数', 根拠の値: String(apex.value), 言語版の数: String(rankThresholds.at(-1)) };
    const check = checkPropertySheet(sheet, STATIONS);
    expect(check.issues.map((i) => `${i.level} ${i.row}:${i.column}`)).toEqual(['warning 2:価格(万円)']);
    expect(check.issues[0]!.message).toContain('5000億');
    sheet[2] = { ...sheet[2]!, '価格(万円)': String(5000 * MAN) };
    expect(where(sheet)).toEqual([]);
  });

  it('根拠の指標が種別に合わなければ(来訪者数は観光・文化、売上高は製造・商業)、根拠の指標の warning になる', () => {
    const sheet = validSheet();
    sheet[0] = { ...sheet[0]!, 根拠の指標: '売上高', 根拠の値: '0.01' };
    sheet[2] = { ...sheet[2]!, 根拠の指標: '売上高', 根拠の値: '0.3' };
    expect(where(sheet).filter((w) => w.endsWith('根拠の指標'))).toEqual(['warning 0:根拠の指標', 'warning 2:根拠の指標']);
  });
});

/** セルの行を、物件データの表として読んだ行。 */
function parsed(sheet: SheetRow[]) {
  const text = [PROPERTY_TABLE_HEADER, ...sheet.map((r) => Object.values(r).join('\t'))].join('\n');
  const result = parsePropertyTable(text);
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
  return result.rows;
}


