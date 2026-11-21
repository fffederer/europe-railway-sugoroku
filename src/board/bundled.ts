import { BUNDLED_CARDS } from './cards';
import { BUNDLED_EVENTS } from './events';
import { BUNDLED_KOBOLD } from './kobold';
import { bundledPropertiesOf } from './properties';
import { bundledInfoOf } from './station-info';
import {
  MAN,
  type Board,
  type CardDefinition,
  type KoboldSettings,
  type Link,
  type PlainSquare,
  type RandomEventDefinition,
  type Square,
  type SquareAmounts,
  type StationSquare,
} from './types';
import { validateBoard } from './validate';

/**
 * 同梱の盤面データ(約40駅の版に、フランス・ベネルクス・イギリス・アイルランド、ドイツ・アルプス・中欧、イベリア半島・イタリア・ギリシャと周辺の主要都市を足した版)。範囲は島国を含むヨーロッパ全域で、ロシアは欧州部、トルコはイスタンブールまで。
 * 駅と、駅どうしをつなぐ区間を書く。駅の物件は properties.ts に、解説とクイズは station-info.ts に、
 * カードの定義は cards.ts に、コボルトの悪さは kobold.ts に、ランダムイベントは events.ts に書く。
 * 区間の途中には、駅の間の実際の距離に比例した数の駅以外のマスを、等間隔で置く。マスの種類は盤面全体で決まった割合になるよう順に割り当てる。
 * カード売り場のある駅には、cardShop を書く。品ぞろえは止まるたびに抽選し、売り場での価格は、カードの定義の側にある。
 */

type StationDef = Omit<StationSquare, 'kind' | 'properties'>;

/** 駅どうしをつなぐ区間。sea は航路(両端は港のある駅)。 */
type SectionDef = { from: string; to: string; sea?: true };

const START_STATION_ID = 'paris';

/** 駅以外のマス1つあたりの距離(km)の目安。区間のマス数は、距離をこれで割って四捨五入する。 */
const KILOMETERS_PER_SQUARE = 130;
/** 1つの区間に置く駅以外のマスの数の範囲。近い都市どうし(ウィーンとブラチスラバなど)は、マスを挟まずに隣り合う。 */
const MIN_SQUARES_PER_SECTION = 0;
const MAX_SQUARES_PER_SECTION = 6;

/** 駅以外のマスの種類の割合。 */
const PLAIN_SHARES: [PlainSquare['kind'], number][] = [
  ['plus', 0.45],
  ['minus', 0.35],
  ['card', 0.2],
];

const STATIONS: StationDef[] = [
  // 西ヨーロッパと島国
  { id: 'paris', nameKana: 'パリ', nameEn: 'Paris', country: 'FR', lat: 48.8566, lon: 2.3522 },
  { id: 'marseille', nameKana: 'マルセイユ', nameEn: 'Marseille', country: 'FR', lat: 43.2965, lon: 5.3698 },
  {
    id: 'lyon',
    nameKana: 'リヨン',
    nameEn: 'Lyon',
    country: 'FR',
    lat: 45.764,
    lon: 4.8357,
    cardShop: true,
  },
  { id: 'lille', nameKana: 'リール', nameEn: 'Lille', country: 'FR', lat: 50.6292, lon: 3.0573 },
  { id: 'strasbourg', nameKana: 'ストラスブール', nameEn: 'Strasbourg', country: 'FR', lat: 48.5734, lon: 7.7521 },
  { id: 'bordeaux', nameKana: 'ボルドー', nameEn: 'Bordeaux', country: 'FR', lat: 44.8378, lon: -0.5792 },
  { id: 'toulouse', nameKana: 'トゥールーズ', nameEn: 'Toulouse', country: 'FR', lat: 43.6047, lon: 1.4442 },
  { id: 'nice', nameKana: 'ニース', nameEn: 'Nice', country: 'FR', lat: 43.7102, lon: 7.262 },
  { id: 'london', nameKana: 'ロンドン', nameEn: 'London', country: 'GB', lat: 51.5074, lon: -0.1278 },
  { id: 'cardiff', nameKana: 'カーディフ', nameEn: 'Cardiff', country: 'GB', lat: 51.4816, lon: -3.1791 },
  {
    id: 'manchester',
    nameKana: 'マンチェスター',
    nameEn: 'Manchester',
    country: 'GB',
    lat: 53.4808,
    lon: -2.2426,
    cardShop: true,
  },
  { id: 'liverpool', nameKana: 'リバプール', nameEn: 'Liverpool', country: 'GB', lat: 53.4084, lon: -2.9916, port: true },
  { id: 'edinburgh', nameKana: 'エディンバラ', nameEn: 'Edinburgh', country: 'GB', lat: 55.9533, lon: -3.1883 },
  { id: 'belfast', nameKana: 'ベルファスト', nameEn: 'Belfast', country: 'GB', lat: 54.5973, lon: -5.9301, port: true },
  { id: 'dublin', nameKana: 'ダブリン', nameEn: 'Dublin', country: 'IE', lat: 53.3498, lon: -6.2603, port: true },
  { id: 'cork', nameKana: 'コーク', nameEn: 'Cork', country: 'IE', lat: 51.8985, lon: -8.4756 },
  { id: 'reykjavik', nameKana: 'レイキャビク', nameEn: 'Reykjavik', country: 'IS', lat: 64.1466, lon: -21.9426, port: true },
  {
    id: 'brussels',
    nameKana: 'ブリュッセル',
    nameEn: 'Brussels',
    country: 'BE',
    lat: 50.8503,
    lon: 4.3517,
    cardShop: true,
  },
  { id: 'antwerp', nameKana: 'アントウェルペン', nameEn: 'Antwerp', country: 'BE', lat: 51.2194, lon: 4.4025 },
  { id: 'amsterdam', nameKana: 'アムステルダム', nameEn: 'Amsterdam', country: 'NL', lat: 52.3676, lon: 4.9041 },
  { id: 'rotterdam', nameKana: 'ロッテルダム', nameEn: 'Rotterdam', country: 'NL', lat: 51.9244, lon: 4.4777 },
  { id: 'luxembourg', nameKana: 'ルクセンブルク', nameEn: 'Luxembourg', country: 'LU', lat: 49.6116, lon: 6.1319 },
  // イベリア半島
  {
    id: 'madrid',
    nameKana: 'マドリード',
    nameEn: 'Madrid',
    country: 'ES',
    lat: 40.4168,
    lon: -3.7038,
    cardShop: true,
  },
  { id: 'barcelona', nameKana: 'バルセロナ', nameEn: 'Barcelona', country: 'ES', lat: 41.3874, lon: 2.1686 },
  {
    id: 'seville',
    nameKana: 'セビリア',
    nameEn: 'Seville',
    country: 'ES',
    lat: 37.3891,
    lon: -5.9845,
    cardShop: true,
  },
  { id: 'valencia', nameKana: 'バレンシア', nameEn: 'Valencia', country: 'ES', lat: 39.4699, lon: -0.3763 },
  { id: 'bilbao', nameKana: 'ビルバオ', nameEn: 'Bilbao', country: 'ES', lat: 43.263, lon: -2.935 },
  { id: 'lisbon', nameKana: 'リスボン', nameEn: 'Lisbon', country: 'PT', lat: 38.7223, lon: -9.1393 },
  { id: 'porto', nameKana: 'ポルト', nameEn: 'Porto', country: 'PT', lat: 41.1579, lon: -8.6291 },
  {
    id: 'andorra-la-vella',
    nameKana: 'アンドラ・ラ・ベリャ',
    nameEn: 'Andorra la Vella',
    country: 'AD',
    lat: 42.5063,
    lon: 1.5218,
  },
  // 中央ヨーロッパ
  { id: 'berlin', nameKana: 'ベルリン', nameEn: 'Berlin', country: 'DE', lat: 52.52, lon: 13.405 },
  {
    id: 'hamburg',
    nameKana: 'ハンブルク',
    nameEn: 'Hamburg',
    country: 'DE',
    lat: 53.5511,
    lon: 9.9937,
    cardShop: true,
  },
  { id: 'cologne', nameKana: 'ケルン', nameEn: 'Cologne', country: 'DE', lat: 50.9375, lon: 6.9603 },
  { id: 'stuttgart', nameKana: 'シュトゥットガルト', nameEn: 'Stuttgart', country: 'DE', lat: 48.7758, lon: 9.1829 },
  { id: 'dresden', nameKana: 'ドレスデン', nameEn: 'Dresden', country: 'DE', lat: 51.0504, lon: 13.7373 },
  {
    id: 'frankfurt',
    nameKana: 'フランクフルト',
    nameEn: 'Frankfurt',
    country: 'DE',
    lat: 50.1109,
    lon: 8.6821,
    cardShop: true,
  },
  { id: 'munich', nameKana: 'ミュンヘン', nameEn: 'Munich', country: 'DE', lat: 48.1351, lon: 11.582 },
  { id: 'zurich', nameKana: 'チューリッヒ', nameEn: 'Zurich', country: 'CH', lat: 47.3769, lon: 8.5417 },
  { id: 'bern', nameKana: 'ベルン', nameEn: 'Bern', country: 'CH', lat: 46.948, lon: 7.4474 },
  {
    id: 'geneva',
    nameKana: 'ジュネーヴ',
    nameEn: 'Geneva',
    country: 'CH',
    lat: 46.2044,
    lon: 6.1432,
    cardShop: true,
  },
  { id: 'vaduz', nameKana: 'ファドゥーツ', nameEn: 'Vaduz', country: 'LI', lat: 47.141, lon: 9.5209 },
  { id: 'innsbruck', nameKana: 'インスブルック', nameEn: 'Innsbruck', country: 'AT', lat: 47.2692, lon: 11.4041 },
  { id: 'salzburg', nameKana: 'ザルツブルク', nameEn: 'Salzburg', country: 'AT', lat: 47.8095, lon: 13.055 },
  {
    id: 'vienna',
    nameKana: 'ウィーン',
    nameEn: 'Vienna',
    country: 'AT',
    lat: 48.2082,
    lon: 16.3738,
    cardShop: true,
  },
  { id: 'prague', nameKana: 'プラハ', nameEn: 'Prague', country: 'CZ', lat: 50.0755, lon: 14.4378 },
  { id: 'brno', nameKana: 'ブルノ', nameEn: 'Brno', country: 'CZ', lat: 49.1951, lon: 16.6068 },
  { id: 'bratislava', nameKana: 'ブラチスラバ', nameEn: 'Bratislava', country: 'SK', lat: 48.1486, lon: 17.1077 },
  { id: 'budapest', nameKana: 'ブダペスト', nameEn: 'Budapest', country: 'HU', lat: 47.4979, lon: 19.0402 },
  {
    id: 'warsaw',
    nameKana: 'ワルシャワ',
    nameEn: 'Warsaw',
    country: 'PL',
    lat: 52.2297,
    lon: 21.0122,
    cardShop: true,
  },
  { id: 'krakow', nameKana: 'クラクフ', nameEn: 'Kraków', country: 'PL', lat: 50.0647, lon: 19.945 },
  { id: 'gdansk', nameKana: 'グダニスク', nameEn: 'Gdańsk', country: 'PL', lat: 54.352, lon: 18.6466 },
  // イタリア・サンマリノ・マルタ
  {
    id: 'milan',
    nameKana: 'ミラノ',
    nameEn: 'Milan',
    country: 'IT',
    lat: 45.4642,
    lon: 9.19,
    cardShop: true,
  },
  { id: 'turin', nameKana: 'トリノ', nameEn: 'Turin', country: 'IT', lat: 45.0703, lon: 7.6869 },
  { id: 'venice', nameKana: 'ヴェネツィア', nameEn: 'Venice', country: 'IT', lat: 45.4408, lon: 12.3155 },
  { id: 'bologna', nameKana: 'ボローニャ', nameEn: 'Bologna', country: 'IT', lat: 44.4949, lon: 11.3426 },
  { id: 'florence', nameKana: 'フィレンツェ', nameEn: 'Florence', country: 'IT', lat: 43.7696, lon: 11.2558 },
  { id: 'san-marino', nameKana: 'サンマリノ', nameEn: 'San Marino', country: 'SM', lat: 43.9356, lon: 12.4473 },
  { id: 'rome', nameKana: 'ローマ', nameEn: 'Rome', country: 'IT', lat: 41.9028, lon: 12.4964 },
  { id: 'naples', nameKana: 'ナポリ', nameEn: 'Naples', country: 'IT', lat: 40.8518, lon: 14.2681, port: true },
  { id: 'palermo', nameKana: 'パレルモ', nameEn: 'Palermo', country: 'IT', lat: 38.1157, lon: 13.3615, port: true },
  { id: 'valletta', nameKana: 'バレッタ', nameEn: 'Valletta', country: 'MT', lat: 35.8989, lon: 14.5146, port: true },
  // 北欧とバルト三国
  { id: 'copenhagen', nameKana: 'コペンハーゲン', nameEn: 'Copenhagen', country: 'DK', lat: 55.6761, lon: 12.5683, port: true },
  { id: 'oslo', nameKana: 'オスロ', nameEn: 'Oslo', country: 'NO', lat: 59.9139, lon: 10.7522, port: true },
  {
    id: 'stockholm',
    nameKana: 'ストックホルム',
    nameEn: 'Stockholm',
    country: 'SE',
    lat: 59.3293,
    lon: 18.0686,
    port: true,
    cardShop: true,
  },
  { id: 'helsinki', nameKana: 'ヘルシンキ', nameEn: 'Helsinki', country: 'FI', lat: 60.1699, lon: 24.9384, port: true },
  { id: 'tallinn', nameKana: 'タリン', nameEn: 'Tallinn', country: 'EE', lat: 59.437, lon: 24.7536, port: true },
  { id: 'riga', nameKana: 'リガ', nameEn: 'Riga', country: 'LV', lat: 56.9496, lon: 24.1052 },
  { id: 'vilnius', nameKana: 'ビリニュス', nameEn: 'Vilnius', country: 'LT', lat: 54.6872, lon: 25.2797 },
  // 東ヨーロッパとロシア欧州部
  { id: 'minsk', nameKana: 'ミンスク', nameEn: 'Minsk', country: 'BY', lat: 53.9006, lon: 27.559 },
  { id: 'kyiv', nameKana: 'キーウ', nameEn: 'Kyiv', country: 'UA', lat: 50.4501, lon: 30.5234 },
  {
    id: 'moscow',
    nameKana: 'モスクワ',
    nameEn: 'Moscow',
    country: 'RU',
    lat: 55.7558,
    lon: 37.6173,
    cardShop: true,
  },
  {
    id: 'saint-petersburg',
    nameKana: 'サンクトペテルブルク',
    nameEn: 'Saint Petersburg',
    country: 'RU',
    lat: 59.9311,
    lon: 30.3609,
  },
  // バルカン半島とイスタンブール
  { id: 'ljubljana', nameKana: 'リュブリャナ', nameEn: 'Ljubljana', country: 'SI', lat: 46.0569, lon: 14.5058 },
  { id: 'zagreb', nameKana: 'ザグレブ', nameEn: 'Zagreb', country: 'HR', lat: 45.815, lon: 15.9819 },
  { id: 'belgrade', nameKana: 'ベオグラード', nameEn: 'Belgrade', country: 'RS', lat: 44.7866, lon: 20.4489 },
  { id: 'sofia', nameKana: 'ソフィア', nameEn: 'Sofia', country: 'BG', lat: 42.6977, lon: 23.3219 },
  { id: 'bucharest', nameKana: 'ブカレスト', nameEn: 'Bucharest', country: 'RO', lat: 44.4268, lon: 26.1025 },
  { id: 'thessaloniki', nameKana: 'テッサロニキ', nameEn: 'Thessaloniki', country: 'GR', lat: 40.6401, lon: 22.9444 },
  {
    id: 'athens',
    nameKana: 'アテネ',
    nameEn: 'Athens',
    country: 'GR',
    lat: 37.9838,
    lon: 23.7275,
    port: true,
    cardShop: true,
  },
  // キプロスへは、アテネ(ピレウス港)から航路で渡る。ニコシアは内陸にあるが、キプロスの玄関口として航路の発着駅にする。
  { id: 'nicosia', nameKana: 'ニコシア', nameEn: 'Nicosia', country: 'CY', lat: 35.1856, lon: 33.3823, port: true },
  { id: 'istanbul', nameKana: 'イスタンブール', nameEn: 'Istanbul', country: 'TR', lat: 41.0082, lon: 28.9784 },
];

const SECTIONS: SectionDef[] = [
  // フランス
  { from: 'paris', to: 'lille' },
  { from: 'paris', to: 'luxembourg' },
  { from: 'paris', to: 'strasbourg' },
  { from: 'paris', to: 'lyon' },
  { from: 'paris', to: 'bordeaux' },
  { from: 'bordeaux', to: 'toulouse' },
  { from: 'toulouse', to: 'marseille' },
  { from: 'lyon', to: 'marseille' },
  { from: 'lyon', to: 'strasbourg' },
  // リヨンからトリノへは、アルプスをフレジュスのトンネルで越える。
  { from: 'lyon', to: 'turin' },
  { from: 'marseille', to: 'nice' },
  // ニースからミラノへは、ジェノヴァ回りの海沿いの路線。
  { from: 'nice', to: 'milan' },
  { from: 'strasbourg', to: 'frankfurt' },
  { from: 'strasbourg', to: 'zurich' },
  // ベネルクス
  { from: 'lille', to: 'brussels' },
  { from: 'brussels', to: 'antwerp' },
  { from: 'antwerp', to: 'rotterdam' },
  { from: 'rotterdam', to: 'amsterdam' },
  { from: 'brussels', to: 'luxembourg' },
  { from: 'luxembourg', to: 'frankfurt' },
  { from: 'amsterdam', to: 'cologne' },
  { from: 'brussels', to: 'cologne' },
  // イギリス(ロンドンへは、英仏海峡トンネルを通ってリールから渡る)
  { from: 'lille', to: 'london' },
  { from: 'london', to: 'cardiff' },
  { from: 'london', to: 'manchester' },
  { from: 'manchester', to: 'liverpool' },
  { from: 'manchester', to: 'edinburgh' },
  { from: 'london', to: 'edinburgh' },
  // アイルランド島(グレートブリテン島からは航路で渡る)
  { from: 'liverpool', to: 'dublin', sea: true },
  { from: 'liverpool', to: 'belfast', sea: true },
  { from: 'belfast', to: 'dublin' },
  { from: 'dublin', to: 'cork' },
  // 島国への航路
  { from: 'copenhagen', to: 'reykjavik', sea: true },
  // パレルモ–バレッタとアテネ–ニコシアは、定期の旅客航路ではないが、マルタとキプロスへ渡る航路として置く。
  { from: 'naples', to: 'palermo', sea: true },
  { from: 'palermo', to: 'valletta', sea: true },
  { from: 'athens', to: 'nicosia', sea: true },
  // イベリア半島
  { from: 'marseille', to: 'barcelona' },
  { from: 'barcelona', to: 'madrid' },
  { from: 'madrid', to: 'lisbon' },
  { from: 'lisbon', to: 'porto' },
  // リスボンからセビリアへは、直通の鉄道はないが、アルガルヴェ地方を回る道として結ぶ。
  { from: 'lisbon', to: 'seville' },
  { from: 'madrid', to: 'seville' },
  { from: 'madrid', to: 'valencia' },
  { from: 'valencia', to: 'barcelona' },
  { from: 'madrid', to: 'bilbao' },
  // ビルバオからボルドーへは、ピレネー山脈の西の端の、大西洋沿いを通る。
  { from: 'bilbao', to: 'bordeaux' },
  // アンドラには鉄道がないが、ピレネー山脈を越える道でバルセロナとトゥールーズを結ぶ。
  { from: 'barcelona', to: 'andorra-la-vella' },
  { from: 'andorra-la-vella', to: 'toulouse' },
  // ドイツ
  { from: 'cologne', to: 'frankfurt' },
  { from: 'cologne', to: 'hamburg' },
  { from: 'hamburg', to: 'berlin' },
  // ハンブルクからコペンハーゲンへは、ユトランド半島を回る。
  { from: 'hamburg', to: 'copenhagen' },
  { from: 'frankfurt', to: 'berlin' },
  { from: 'frankfurt', to: 'stuttgart' },
  { from: 'stuttgart', to: 'munich' },
  { from: 'berlin', to: 'dresden' },
  { from: 'dresden', to: 'prague' },
  // スイス・リヒテンシュタイン・オーストリア
  { from: 'lyon', to: 'geneva' },
  { from: 'geneva', to: 'bern' },
  { from: 'bern', to: 'zurich' },
  { from: 'zurich', to: 'milan' },
  { from: 'zurich', to: 'vaduz' },
  // ファドゥーツからインスブルックへは、アールベルクのトンネルでアルプスを越える。
  { from: 'vaduz', to: 'innsbruck' },
  { from: 'innsbruck', to: 'munich' },
  { from: 'innsbruck', to: 'salzburg' },
  { from: 'munich', to: 'salzburg' },
  { from: 'salzburg', to: 'vienna' },
  // チェコ・スロバキア・ハンガリー・ポーランド
  { from: 'munich', to: 'prague' },
  { from: 'prague', to: 'brno' },
  { from: 'brno', to: 'vienna' },
  { from: 'vienna', to: 'bratislava' },
  { from: 'bratislava', to: 'budapest' },
  { from: 'berlin', to: 'warsaw' },
  { from: 'gdansk', to: 'warsaw' },
  { from: 'warsaw', to: 'krakow' },
  { from: 'krakow', to: 'brno' },
  // イタリア
  { from: 'turin', to: 'milan' },
  { from: 'milan', to: 'venice' },
  { from: 'milan', to: 'bologna' },
  { from: 'venice', to: 'bologna' },
  { from: 'bologna', to: 'florence' },
  // サンマリノには鉄道がない(リミニからの鉄道は1944年に廃止された)が、リミニ経由の道としてボローニャと結ぶ。
  { from: 'bologna', to: 'san-marino' },
  { from: 'florence', to: 'rome' },
  { from: 'rome', to: 'naples' },
  { from: 'venice', to: 'ljubljana' },
  // バルカン半島
  { from: 'vienna', to: 'ljubljana' },
  { from: 'ljubljana', to: 'zagreb' },
  { from: 'zagreb', to: 'budapest' },
  { from: 'zagreb', to: 'belgrade' },
  { from: 'budapest', to: 'belgrade' },
  { from: 'belgrade', to: 'sofia' },
  { from: 'belgrade', to: 'bucharest' },
  { from: 'sofia', to: 'bucharest' },
  { from: 'sofia', to: 'thessaloniki' },
  { from: 'thessaloniki', to: 'athens' },
  { from: 'thessaloniki', to: 'istanbul' },
  { from: 'sofia', to: 'istanbul' },
  // 東ヨーロッパとロシア欧州部
  { from: 'bucharest', to: 'kyiv' },
  { from: 'warsaw', to: 'kyiv' },
  { from: 'warsaw', to: 'minsk' },
  { from: 'warsaw', to: 'vilnius' },
  { from: 'minsk', to: 'vilnius' },
  { from: 'minsk', to: 'kyiv' },
  { from: 'minsk', to: 'moscow' },
  { from: 'kyiv', to: 'moscow' },
  { from: 'moscow', to: 'saint-petersburg' },
  // バルト三国と北欧
  { from: 'vilnius', to: 'riga' },
  { from: 'riga', to: 'tallinn' },
  { from: 'tallinn', to: 'saint-petersburg' },
  { from: 'saint-petersburg', to: 'helsinki' },
  { from: 'helsinki', to: 'tallinn', sea: true },
  { from: 'stockholm', to: 'helsinki', sea: true },
  { from: 'copenhagen', to: 'oslo', sea: true },
  { from: 'oslo', to: 'stockholm' },
  { from: 'copenhagen', to: 'stockholm' },
];

/** 万円で書いた金額の並びを、円に直す。 */
const man = (...amounts: number[]): number[] => amounts.map((a) => a * MAN);

/**
 * プラスマス・マイナスマスの金額(万円で書く)。遊びながら調整する。
 * 金額の表・年数の補正値・当たりは、桃太郎電鉄の1年目の金額表(https://momotetsu-2020.com/plus-minus/)を参考にした。
 * プラスは夏(6〜9月)に大きく、マイナスは秋から冬(9〜3月)に大きい。
 */
const SQUARE_AMOUNTS: SquareAmounts = {
  plus: {
    4: man(500, 530, 580, 600, 650, 680, 690, 700),
    5: man(580, 600, 640, 680, 700, 720, 780, 840),
    6: man(1200, 1340, 1580, 1660, 2140, 2220, 2360, 2510),
    7: man(1730, 1840, 1900, 2060, 2330, 2430, 2560, 2680),
    8: man(3520, 3660, 3720, 3840, 3930, 4060, 4220, 4480),
    9: man(1180, 1300, 1550, 1670, 1850, 1920, 2040, 2200),
    10: man(700, 790, 810, 870, 900, 950, 1020, 1100),
    11: man(100, 120, 170, 230, 280, 350, 430, 550),
    12: man(80, 90, 100, 120, 140, 170, 220, 300),
    1: man(40, 50, 70, 90, 110, 130, 170, 180),
    2: man(50, 70, 80, 100, 120, 130, 150, 170),
    3: man(100, 120, 140, 180, 200, 220, 240, 260),
  },
  minus: {
    4: man(380, 400, 470, 560, 610, 670, 780, 930),
    5: man(290, 350, 380, 400, 460, 530, 580, 600),
    6: man(200, 220, 270, 310, 360, 430, 460, 500),
    7: man(40, 50, 70, 100, 120, 140, 180, 200),
    8: man(20, 30, 40, 50, 60, 70, 80, 100),
    9: man(900, 1020, 1290, 1370, 1480, 1520, 1640, 1750),
    10: man(1410, 1510, 1880, 2270, 2390, 2410, 2500, 2680),
    11: man(2540, 2760, 2880, 3400, 3540, 3860, 4020, 4210),
    12: man(3580, 3800, 3940, 4150, 4310, 4390, 4450, 4510),
    1: man(3840, 3910, 4090, 4220, 4350, 4520, 4730, 5240),
    2: man(4100, 4350, 4480, 4670, 4830, 4990, 5290, 5580),
    3: man(1130, 1520, 2000, 2270, 2420, 2510, 2530, 2580),
  },
  // 1年目は 1 倍、2年目は 1.2 倍、5年目は 1.8 倍、…と毎年上がる。
  yearlyGrowth: 0.2,
  // 63年目までは、低い確率で金額が何倍かになる。確率は参考の記事に載っていないので、遊びながら調整する。
  boosts: {
    plus: { months: [4, 5, 6, 7, 8, 9], untilYear: 63, chance: 0.05, factors: [2, 3, 4, 5] },
    minus: { months: [10, 11, 12, 1, 2, 3], untilYear: 63, chance: 0.05, factors: [2, 5, 8, 10] },
  },
};

/** 2点の間の大円距離(km)。 */
function kilometersBetween(a: StationDef, b: StationDef): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** 区間に置く駅以外のマスの数。距離に比例させ、決まった範囲に収める。 */
function squaresForDistance(kilometers: number): number {
  const count = Math.round(kilometers / KILOMETERS_PER_SQUARE);
  return Math.min(MAX_SQUARES_PER_SECTION, Math.max(MIN_SQUARES_PER_SECTION, count));
}

/**
 * 駅以外のマスの種類を、置いた順に割り当てる道具。
 * これまでに置いた数に対して、割合から見て最も足りていない種類を選ぶので、盤面全体で割合に近づき、同じ種類が固まりにくい。
 */
function plainKindAssigner(): () => PlainSquare['kind'] {
  const placed = new Map<PlainSquare['kind'], number>();
  let total = 0;
  return () => {
    total++;
    let best = PLAIN_SHARES[0]!;
    const shortage = ([kind, share]: [PlainSquare['kind'], number]) => share * total - (placed.get(kind) ?? 0);
    for (const candidate of PLAIN_SHARES) {
      if (shortage(candidate) > shortage(best)) best = candidate;
    }
    placed.set(best[0], (placed.get(best[0]) ?? 0) + 1);
    return best[0];
  };
}

function buildBoard(
  startStationId: string,
  stations: StationDef[],
  sections: SectionDef[],
  squareAmounts: SquareAmounts,
  cards: CardDefinition[],
  kobold: KoboldSettings,
  events: RandomEventDefinition[],
): Board {
  const squares: Square[] = stations.map((s) => ({
    ...s,
    kind: 'station',
    properties: bundledPropertiesOf(s.id),
    ...bundledInfoOf(s.id),
  }));
  const links: Link[] = [];
  const byId = new Map(stations.map((s) => [s.id, s]));
  const nextKind = plainKindAssigner();

  for (const { from, to, sea } of sections) {
    const a = byId.get(from);
    const b = byId.get(to);
    const link = (x: string, y: string): Link => (sea ? { a: x, b: y, sea } : { a: x, b: y });
    if (!a || !b) {
      // 参照切れは路線としてそのまま残し、整合性検証に報告させる。
      links.push(link(from, to));
      continue;
    }
    const count = squaresForDistance(kilometersBetween(a, b));
    let previous = from;
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const id = `${from}-${to}-${i}`;
      squares.push({
        id,
        kind: nextKind(),
        lat: a.lat + (b.lat - a.lat) * t,
        lon: a.lon + (b.lon - a.lon) * t,
      });
      links.push(link(previous, id));
      previous = id;
    }
    links.push(link(previous, to));
  }

  return { startStationId, squares, links, squareAmounts, cards, kobold, events };
}

/** 同梱の盤面を読み込む。読み込む時点で整合性を検証し、問題があれば例外を投げる。 */
export function loadBundledBoard(): Board {
  const board = buildBoard(
    START_STATION_ID,
    STATIONS,
    SECTIONS,
    SQUARE_AMOUNTS,
    BUNDLED_CARDS,
    BUNDLED_KOBOLD,
    BUNDLED_EVENTS,
  );
  const problems = validateBoard(board);
  if (problems.length > 0) {
    const list = problems.map((p) => `${p.code}: ${p.subject}`).join(', ');
    throw new Error(`同梱の盤面データに問題があります: ${list}`);
  }
  return board;
}
