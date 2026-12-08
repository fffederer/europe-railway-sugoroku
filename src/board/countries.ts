/**
 * 国の一覧。駅の所属国は、ここにある国コード(ISO 3166-1 alpha-2)で書く。
 * コソボは ISO 3166-1 に正式なコードがないため、欧州委員会などが使う利用者割り当てのコード XK で書く。
 * 国旗は絵文字で、国コードの2文字を地域指示記号に置き換えて作る。
 */

export type Country = { nameKana: string; flag: string };

const NAMES = {
  AD: 'アンドラ',
  AL: 'アルバニア',
  AT: 'オーストリア',
  BA: 'ボスニア・ヘルツェゴビナ',
  BE: 'ベルギー',
  BG: 'ブルガリア',
  BY: 'ベラルーシ',
  CH: 'スイス',
  CY: 'キプロス',
  CZ: 'チェコ',
  DE: 'ドイツ',
  DK: 'デンマーク',
  EE: 'エストニア',
  ES: 'スペイン',
  FI: 'フィンランド',
  FR: 'フランス',
  GB: 'イギリス',
  GR: 'ギリシャ',
  HR: 'クロアチア',
  HU: 'ハンガリー',
  IE: 'アイルランド',
  IS: 'アイスランド',
  IT: 'イタリア',
  LI: 'リヒテンシュタイン',
  LT: 'リトアニア',
  LU: 'ルクセンブルク',
  LV: 'ラトビア',
  MC: 'モナコ',
  MD: 'モルドバ',
  ME: 'モンテネグロ',
  MK: '北マケドニア',
  MT: 'マルタ',
  NL: 'オランダ',
  NO: 'ノルウェー',
  PL: 'ポーランド',
  PT: 'ポルトガル',
  RO: 'ルーマニア',
  RS: 'セルビア',
  RU: 'ロシア',
  SE: 'スウェーデン',
  SI: 'スロベニア',
  SK: 'スロバキア',
  SM: 'サンマリノ',
  TR: 'トルコ',
  UA: 'ウクライナ',
  VA: 'バチカン',
  XK: 'コソボ',
} as const satisfies Record<string, string>;

/** 国コード。国の一覧にある国だけ。 */
export type CountryCode = keyof typeof NAMES;

/** 首都の駅の ID。トルコの首都アンカラは盤面にない。 */
export const CAPITAL_STATION_IDS: ReadonlySet<string> = new Set([
  'amsterdam', 'andorra-la-vella', 'athens', 'belgrade', 'berlin', 'bern', 'bratislava', 'brussels', 'bucharest',
  'budapest', 'chisinau', 'copenhagen', 'dublin', 'helsinki', 'kyiv', 'lisbon', 'ljubljana', 'london',
  'luxembourg', 'madrid', 'minsk', 'monaco', 'moscow', 'nicosia', 'oslo', 'paris', 'podgorica', 'prague',
  'pristina', 'reykjavik', 'riga', 'rome', 'san-marino', 'sarajevo', 'skopje', 'sofia', 'stockholm', 'tallinn',
  'tirana', 'vaduz', 'valletta', 'vatican', 'vienna', 'vilnius', 'warsaw', 'zagreb',
]);

/** 国コードの1文字(A〜Z)を、国旗の絵文字を作る地域指示記号にする。 */
const regionalIndicator = (letter: string): string =>
  String.fromCodePoint(0x1f1e6 + letter.charCodeAt(0) - 'A'.charCodeAt(0));

/** 国コードの国。国コードがないか、一覧にない国コードなら undefined。 */
export function countryOf(code: string | undefined): Country | undefined {
  if (code === undefined || !Object.hasOwn(NAMES, code)) return undefined;
  const nameKana: string = NAMES[code as CountryCode];
  return { nameKana, flag: [...code].map(regionalIndicator).join('') };
}
