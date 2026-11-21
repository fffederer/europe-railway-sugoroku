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
 * 同梱の盤面データ(約40駅の版に、フランス・ベネルクス・イギリス・アイルランド、ドイツ・アルプス・中欧、イベリア半島・イタリア・ギリシャと周辺、北欧・バルト三国、東欧・バルカン・ロシア欧州部・イスタンブールの主要都市を足した版)。範囲は島国を含むヨーロッパ全域で、ロシアは欧州部、トルコはイスタンブールまで。
 * 駅と、駅どうしをつなぐ区間を書く。駅の物件は properties.ts に、解説とクイズは station-info.ts に、
 * カードの定義は cards.ts に、コボルトの悪さは kobold.ts に、ランダムイベントは events.ts に書く。
 * 区間の途中には、実際の主要な鉄道の経由地をたどった道のりに比例した数の駅以外のマスを、その線の上に等間隔で置く。
 * 2つの路線が同じ線路を通る所には、分岐のマス(駅以外のマス)を置いて路線を分ける。マスの種類は盤面全体で決まった割合になるよう順に割り当てる。
 * カード売り場のある駅には、cardShop を書く。品ぞろえは止まるたびに抽選し、売り場での価格は、カードの定義の側にある。
 */

type StationDef = Omit<StationSquare, 'kind' | 'properties'>;

/** 緯度と経度。 */
type LatLon = [lat: number, lon: number];

/**
 * 駅や分岐のマスどうしをつなぐ区間。sea は航路(両端は港のある駅)。
 * via は、実際の主要な鉄道が通る経由地(区間の途中の点)。マスは経由地をたどる線の上に置き、マスの数もその道のりで決める。
 * 海岸が入り組んだ所でも、陸の路線のマスが海の上に来ないようにする。
 */
type SectionDef = { from: string; to: string; sea?: true; via?: LatLon[] };

/** 分岐のマス: 2つの路線が同じ線路を通るときに、線路が分かれる所に置く、駅以外のマス。 */
type JunctionDef = { id: string; lat: number; lon: number };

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
  { id: 'aarhus', nameKana: 'オーフス', nameEn: 'Aarhus', country: 'DK', lat: 56.1629, lon: 10.2039 },
  { id: 'odense', nameKana: 'オーデンセ', nameEn: 'Odense', country: 'DK', lat: 55.4038, lon: 10.4024 },
  { id: 'oslo', nameKana: 'オスロ', nameEn: 'Oslo', country: 'NO', lat: 59.9139, lon: 10.7522, port: true },
  { id: 'bergen', nameKana: 'ベルゲン', nameEn: 'Bergen', country: 'NO', lat: 60.3913, lon: 5.3221 },
  { id: 'trondheim', nameKana: 'トロンハイム', nameEn: 'Trondheim', country: 'NO', lat: 63.4305, lon: 10.3951 },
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
  {
    id: 'gothenburg',
    nameKana: 'ヨーテボリ',
    nameEn: 'Gothenburg',
    country: 'SE',
    lat: 57.7089,
    lon: 11.9746,
    cardShop: true,
  },
  { id: 'uppsala', nameKana: 'ウプサラ', nameEn: 'Uppsala', country: 'SE', lat: 59.8586, lon: 17.6389 },
  { id: 'kiruna', nameKana: 'キルナ', nameEn: 'Kiruna', country: 'SE', lat: 67.8558, lon: 20.2253 },
  { id: 'helsinki', nameKana: 'ヘルシンキ', nameEn: 'Helsinki', country: 'FI', lat: 60.1699, lon: 24.9384, port: true },
  { id: 'turku', nameKana: 'トゥルク', nameEn: 'Turku', country: 'FI', lat: 60.4518, lon: 22.2666, port: true },
  { id: 'tampere', nameKana: 'タンペレ', nameEn: 'Tampere', country: 'FI', lat: 61.4978, lon: 23.761 },
  { id: 'rovaniemi', nameKana: 'ロヴァニエミ', nameEn: 'Rovaniemi', country: 'FI', lat: 66.5039, lon: 25.7294 },
  { id: 'tallinn', nameKana: 'タリン', nameEn: 'Tallinn', country: 'EE', lat: 59.437, lon: 24.7536, port: true },
  { id: 'tartu', nameKana: 'タルトゥ', nameEn: 'Tartu', country: 'EE', lat: 58.378, lon: 26.729 },
  { id: 'riga', nameKana: 'リガ', nameEn: 'Riga', country: 'LV', lat: 56.9496, lon: 24.1052, cardShop: true },
  { id: 'vilnius', nameKana: 'ビリニュス', nameEn: 'Vilnius', country: 'LT', lat: 54.6872, lon: 25.2797 },
  { id: 'kaunas', nameKana: 'カウナス', nameEn: 'Kaunas', country: 'LT', lat: 54.8985, lon: 23.9036 },
  // 東ヨーロッパとロシア欧州部
  { id: 'minsk', nameKana: 'ミンスク', nameEn: 'Minsk', country: 'BY', lat: 53.9006, lon: 27.559 },
  { id: 'kyiv', nameKana: 'キーウ', nameEn: 'Kyiv', country: 'UA', lat: 50.4501, lon: 30.5234 },
  { id: 'lviv', nameKana: 'リヴィウ', nameEn: 'Lviv', country: 'UA', lat: 49.8397, lon: 24.0297 },
  {
    id: 'odesa',
    nameKana: 'オデーサ',
    nameEn: 'Odesa',
    country: 'UA',
    lat: 46.4825,
    lon: 30.7233,
    cardShop: true,
  },
  { id: 'chisinau', nameKana: 'キシナウ', nameEn: 'Chișinău', country: 'MD', lat: 47.0105, lon: 28.8638 },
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
  { id: 'kazan', nameKana: 'カザン', nameEn: 'Kazan', country: 'RU', lat: 55.7963, lon: 49.1088 },
  // バルカン半島とイスタンブール
  { id: 'ljubljana', nameKana: 'リュブリャナ', nameEn: 'Ljubljana', country: 'SI', lat: 46.0569, lon: 14.5058 },
  { id: 'zagreb', nameKana: 'ザグレブ', nameEn: 'Zagreb', country: 'HR', lat: 45.815, lon: 15.9819 },
  { id: 'split', nameKana: 'スプリト', nameEn: 'Split', country: 'HR', lat: 43.5081, lon: 16.4402 },
  { id: 'sarajevo', nameKana: 'サラエボ', nameEn: 'Sarajevo', country: 'BA', lat: 43.8563, lon: 18.4131 },
  { id: 'belgrade', nameKana: 'ベオグラード', nameEn: 'Belgrade', country: 'RS', lat: 44.7866, lon: 20.4489 },
  { id: 'podgorica', nameKana: 'ポドゴリツァ', nameEn: 'Podgorica', country: 'ME', lat: 42.4304, lon: 19.2594 },
  { id: 'tirana', nameKana: 'ティラナ', nameEn: 'Tirana', country: 'AL', lat: 41.3275, lon: 19.8187 },
  {
    id: 'skopje',
    nameKana: 'スコピエ',
    nameEn: 'Skopje',
    country: 'MK',
    lat: 41.9981,
    lon: 21.4254,
    cardShop: true,
  },
  { id: 'sofia', nameKana: 'ソフィア', nameEn: 'Sofia', country: 'BG', lat: 42.6977, lon: 23.3219 },
  { id: 'plovdiv', nameKana: 'プロヴディフ', nameEn: 'Plovdiv', country: 'BG', lat: 42.1354, lon: 24.7453 },
  { id: 'varna', nameKana: 'ヴァルナ', nameEn: 'Varna', country: 'BG', lat: 43.2141, lon: 27.9147 },
  { id: 'bucharest', nameKana: 'ブカレスト', nameEn: 'Bucharest', country: 'RO', lat: 44.4268, lon: 26.1025 },
  { id: 'cluj-napoca', nameKana: 'クルジュ=ナポカ', nameEn: 'Cluj-Napoca', country: 'RO', lat: 46.7712, lon: 23.6236 },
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

const JUNCTIONS: JunctionDef[] = [
  // トゥールーズからの線路と、バルセロナからの線路が合わさり、マルセイユへ向かう。
  { id: 'narbonne', lat: 43.184, lon: 3.004 },
  // ソフィアからの線路(エディルネ経由)と、テッサロニキからの線路(ウズンキョプリュ経由)が合わさり、イスタンブールへ向かう。
  { id: 'pehlivankoy', lat: 41.35, lon: 26.92 },
  // ハンブルクからの線路が、オーフスへの線路と、オーデンセ(フュン島)への線路に分かれる。
  { id: 'fredericia', lat: 55.57, lon: 9.68 },
  // コペンハーゲンからエーレスンド橋で渡った線路が、ストックホルムへの線路(南部本線)と、ヨーテボリへの線路(西海岸線)に分かれる。
  { id: 'lund', lat: 55.705, lon: 13.187 },
  // ルンドからの線路(南部本線)と、ヨーテボリからの線路(西部本線)が合わさり、ストックホルムへ向かう。
  { id: 'katrineholm', lat: 58.996, lon: 16.207 },
  // ヨーテボリからの線路(西部本線)と、オスロからの線路(ヴェルムランド線)が合わさる。
  { id: 'laxa', lat: 58.99, lon: 14.62 },
  // ラクソーからの線路が、カトリーネホルムへの線路(西部本線)と、エーレブルーへの線路に分かれる。
  { id: 'hallsberg', lat: 59.066, lon: 15.11 },
  // タリンからの線路が、サンクトペテルブルクへの線路と、タルトゥへの線路に分かれる。
  { id: 'tapa', lat: 59.26, lon: 25.96 },
  // ビリニュスからの線路が、カウナスへの線路と、シャウレイを通ってリガへ向かう線路に分かれる。
  { id: 'kaisiadorys', lat: 54.862, lon: 24.454 },
  // ウプサラからの線路(北部本線)が、キルナへの線路(マルム線)と、ハパランダへの線路(ハパランダ線)に分かれる。
  { id: 'boden', lat: 65.83, lon: 21.69 },
  // タンペレからの線路が、ロヴァニエミへの線路と、トルニオを通って国境を越える線路に分かれる。
  { id: 'kemi', lat: 65.75, lon: 24.6 },
  // ザグレブからの線路が、サラエボへの線路と、シャマツを通ってクロアチアへ向かう線路に分かれる。
  { id: 'doboj', lat: 44.735, lon: 18.087 },
  // ザグレブからの線路と、ドボイからの線路が合わさり、ベオグラードへ向かう。
  { id: 'strizivojna-vrpolje', lat: 45.22, lon: 18.41 },
  // ベオグラードからの線路が、ソフィアへの線路と、スコピエへの線路に分かれる。
  { id: 'nis', lat: 43.321, lon: 21.896 },
  // ソフィアからの線路が、ヴァルナへの線路と、ルセを通ってブカレストへ向かう線路に分かれる。
  { id: 'gorna-oryahovitsa', lat: 43.127, lon: 25.69 },
  // ブカレストからの線路が、ブラショフへの線路と、ブザウを通ってモルドバへ向かう線路に分かれる。
  { id: 'ploiesti', lat: 44.94, lon: 26.02 },
  // オデーサからの線路が、キシナウへの線路と、キーウへの線路に分かれる。
  { id: 'rozdilna', lat: 46.845, lon: 30.078 },
  // キーウからの線路が、オデーサへの線路と、リヴィウへの線路に分かれる。
  { id: 'zhmerynka', lat: 49.037, lon: 28.111 },
];

const SECTIONS: SectionDef[] = [
  // フランス
  { from: 'paris', to: 'lille' },
  { from: 'paris', to: 'luxembourg' },
  { from: 'paris', to: 'strasbourg' },
  { from: 'paris', to: 'lyon' },
  { from: 'paris', to: 'bordeaux' },
  { from: 'bordeaux', to: 'toulouse' },
  // トゥールーズからマルセイユへは、カルカソンヌとナルボンヌを通り、ラングドックの海沿いを行く。
  { from: 'toulouse', to: 'narbonne', via: [[43.213, 2.351]] },
  {
    from: 'narbonne',
    to: 'marseille',
    via: [[43.344, 3.216], [43.605, 3.88], [43.837, 4.36], [43.806, 4.66], [43.677, 4.631], [43.58, 5.0]],
  },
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
  { from: 'belfast', to: 'dublin', via: [[54.176, -6.349], [54.0, -6.405], [53.717, -6.35]] },
  { from: 'dublin', to: 'cork' },
  // 島国への航路
  { from: 'copenhagen', to: 'reykjavik', sea: true },
  // パレルモ–バレッタとアテネ–ニコシアは、定期の旅客航路ではないが、マルタとキプロスへ渡る航路として置く。
  { from: 'naples', to: 'palermo', sea: true },
  { from: 'palermo', to: 'valletta', sea: true },
  { from: 'athens', to: 'nicosia', sea: true },
  // イベリア半島
  // バルセロナからは、ジローナとペルピニャンを通ってナルボンヌでトゥールーズからの線路と合わさり、マルセイユへ向かう。
  { from: 'barcelona', to: 'narbonne', via: [[41.98, 2.82], [42.27, 2.96], [42.699, 2.895]] },
  { from: 'barcelona', to: 'madrid' },
  { from: 'madrid', to: 'lisbon' },
  { from: 'lisbon', to: 'porto' },
  // リスボンからセビリアへは、直通の鉄道はないが、アルガルヴェ地方を回る道として結ぶ。
  { from: 'lisbon', to: 'seville' },
  { from: 'madrid', to: 'seville' },
  { from: 'madrid', to: 'valencia' },
  { from: 'valencia', to: 'barcelona', via: [[39.986, -0.051], [40.812, 0.521], [41.05, 0.9], [41.119, 1.245]] },
  { from: 'madrid', to: 'bilbao' },
  // ビルバオからボルドーへは、サン・セバスティアン、アンダイエ、バイヨンヌ、ダックスを通る。
  { from: 'bilbao', to: 'bordeaux', via: [[43.318, -1.981], [43.338, -1.789], [43.493, -1.475], [43.708, -1.051]] },
  // アンドラには鉄道がないが、ピレネー山脈を越える道でバルセロナとトゥールーズを結ぶ。
  { from: 'barcelona', to: 'andorra-la-vella' },
  { from: 'andorra-la-vella', to: 'toulouse' },
  // ドイツ
  { from: 'cologne', to: 'frankfurt' },
  { from: 'cologne', to: 'hamburg' },
  { from: 'hamburg', to: 'berlin' },
  // ハンブルクからは、ユトランド半島を北へ(フレンスブルク、コリング)進み、フレゼリシアで分かれる。
  { from: 'hamburg', to: 'fredericia', via: [[54.78, 9.44], [55.25, 9.3], [55.49, 9.47]] },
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
  // ザグレブからベオグラードへは、ドゥゴ・セロ、クティナ、ノフスカ、ノヴァ・グラディシュカ、スラヴォンスキ・ブロドを通り、
  // ストリジヴォイナ=ヴルポリェでボスニアからの線路と合わさって、ヴィンコヴツィ、トヴァルニク、シド、ルマを通る。
  {
    from: 'zagreb',
    to: 'strizivojna-vrpolje',
    via: [[45.81, 16.24], [45.48, 16.78], [45.34, 16.98], [45.26, 17.38], [45.16, 18.02]],
  },
  {
    from: 'strizivojna-vrpolje',
    to: 'belgrade',
    via: [[45.29, 18.8], [45.17, 19.15], [45.13, 19.23], [45.01, 19.82]],
  },
  { from: 'budapest', to: 'belgrade' },
  // ザグレブからスプリトへは、カルロヴァツ、(オグリン、)ゴスピッチ、グラチャツ、クニン、ペルコヴィッチを通る(リカ線)。
  {
    from: 'zagreb',
    to: 'split',
    via: [[45.49, 15.55], [44.55, 15.37], [44.3, 15.85], [44.04, 16.2], [43.69, 16.1]],
  },
  // ザグレブからは、シサク、スニャ、ノヴィ・グラード、プリイェドル、バニャ・ルカを通り、ドボイで分かれる。
  {
    from: 'zagreb',
    to: 'doboj',
    via: [[45.47, 16.37], [45.36, 16.56], [45.05, 16.38], [44.98, 16.71], [44.77, 17.19]],
  },
  // ドボイからサラエボへは、ゼニツァを通る。
  { from: 'doboj', to: 'sarajevo', via: [[44.2, 17.91]] },
  // ドボイからは、シャマツでサヴァ川を渡り、ストリジヴォイナ=ヴルポリェでザグレブ–ベオグラードの線路と合わさる。
  { from: 'doboj', to: 'strizivojna-vrpolje' },
  // ベオグラードからポドゴリツァへは、ヴァリェヴォ、ウジツェ、プリイェポリェ、ビイェロ・ポリェ、コラシンを通る(ベオグラード–バール線)。
  {
    from: 'belgrade',
    to: 'podgorica',
    via: [[44.27, 19.89], [43.86, 19.84], [43.39, 19.65], [43.04, 19.75], [42.82, 19.52]],
  },
  // ポドゴリツァからティラナへは、シュコドラ、レジャ、ヴォラを通る(国境を越える区間は貨物だけの線路)。
  { from: 'podgorica', to: 'tirana', via: [[42.07, 19.51], [41.78, 19.64], [41.39, 19.66]] },
  // ベオグラードからは、ヴェリカ・プラナ、ヤゴディナ、パラチンを通り、ニシュで分かれる。
  { from: 'belgrade', to: 'nis', via: [[44.33, 21.08], [43.98, 21.26], [43.86, 21.41]] },
  // ニシュからソフィアへは、ピロト、ディミトロフグラードを通る。
  { from: 'nis', to: 'sofia', via: [[43.15, 22.59], [43.02, 22.78]] },
  // ニシュからスコピエへは、レスコヴァツ、ヴラニェ、クマノヴォを通る。
  { from: 'nis', to: 'skopje', via: [[43.0, 21.95], [42.55, 21.9], [42.13, 21.71]] },
  // スコピエからテッサロニキへは、ヴァルダル川に沿ってヴェレス、ゲヴゲリヤを通る。
  { from: 'skopje', to: 'thessaloniki', via: [[41.72, 21.78], [41.14, 22.5]] },
  { from: 'belgrade', to: 'bucharest' },
  // ソフィアからは、メズドラ、プレヴェンを通り、ゴルナ・オリャホヴィツァで分かれる。
  { from: 'sofia', to: 'gorna-oryahovitsa', via: [[43.14, 23.71], [43.42, 24.62]] },
  // ゴルナ・オリャホヴィツァからヴァルナへは、シュメン、プロヴァディヤを通る。
  { from: 'gorna-oryahovitsa', to: 'varna', via: [[43.27, 26.93], [43.18, 27.44]] },
  // ゴルナ・オリャホヴィツァからブカレストへは、ルセからドナウ川の橋を渡り、ジュルジュを通る。
  { from: 'gorna-oryahovitsa', to: 'bucharest', via: [[43.85, 25.96], [43.9, 25.97]] },
  { from: 'sofia', to: 'thessaloniki' },
  // テッサロニキからアテネへは、ラリサ、リアノクラディ、テーベを通る。
  { from: 'thessaloniki', to: 'athens', via: [[40.27, 22.5], [39.639, 22.419], [38.89, 22.37], [38.32, 23.32]] },
  // テッサロニキからイスタンブールへは、セレス、ドラマ、クサンティ、アレクサンドルーポリを通り、国境を越える。
  {
    from: 'thessaloniki',
    to: 'pehlivankoy',
    via: [[41.09, 23.55], [41.15, 24.15], [41.14, 24.89], [41.12, 25.4], [40.85, 25.87], [41.37, 26.6], [41.27, 26.69]],
  },
  // ソフィアからイスタンブールへは、パザルジクを通ってプロヴディフへ行き、ディミトロフグラード、スヴィレングラード、エディルネを通る。
  { from: 'sofia', to: 'plovdiv', via: [[42.22, 24.12], [42.19, 24.33]] },
  { from: 'plovdiv', to: 'pehlivankoy', via: [[42.06, 25.59], [41.77, 26.2], [41.68, 26.56]] },
  { from: 'pehlivankoy', to: 'istanbul', via: [[41.29, 28.0]] },
  // 東ヨーロッパとロシア欧州部
  // ブダペストからクルジュ=ナポカへは、ソルノク、プシュペクラダーニ、オラデアを通る。
  { from: 'budapest', to: 'cluj-napoca', via: [[47.17, 20.18], [47.32, 21.12], [47.06, 21.93], [46.87, 23.04]] },
  // クルジュ=ナポカからは、テイウシュ、メディアシュ、(シギショアラ、)ブラショフ、シナヤを通り、プロイェシュティでブカレストへ向かう。
  {
    from: 'cluj-napoca',
    to: 'ploiesti',
    via: [[46.2, 23.68], [46.16, 24.35], [45.66, 25.61], [45.35, 25.55]],
  },
  { from: 'ploiesti', to: 'bucharest' },
  // プロイェシュティからキシナウへは、ブザウ、フォクシャニ、バカウ、(パシュカニ、)ヤシ、ウンゲニを通る。
  {
    from: 'ploiesti',
    to: 'chisinau',
    via: [[45.15, 26.82], [45.7, 27.18], [46.57, 26.91], [47.17, 27.57], [47.21, 27.8]],
  },
  // キシナウからオデーサへは、ベンデル、ティラスポリを通り、ロズディルナでキーウからの線路と合わさる。
  { from: 'chisinau', to: 'rozdilna', via: [[46.83, 29.48], [46.84, 29.63]] },
  { from: 'rozdilna', to: 'odesa' },
  // ロズディルナからキーウへは、ポジリスク、ヴァプニャルカを通り、ジュメリンカでリヴィウへの線路と分かれる。
  { from: 'rozdilna', to: 'zhmerynka', via: [[47.75, 29.53], [48.53, 28.75]] },
  // ジュメリンカからキーウへは、ヴィーンヌィツャ、コジャティン、ファスティウを通る。
  { from: 'zhmerynka', to: 'kyiv', via: [[49.23, 28.47], [49.71, 28.83], [50.08, 29.92]] },
  // ジュメリンカからリヴィウへは、フメリニツキー、テルノーピリ、クラスネを通る。
  { from: 'zhmerynka', to: 'lviv', via: [[49.42, 26.98], [49.55, 25.59], [49.91, 24.62]] },
  // クラクフからリヴィウへは、タルヌフ、ジェシュフ、プシェミシルを通り、国境を越える(国境の先は線路の幅が違う)。
  { from: 'krakow', to: 'lviv', via: [[50.01, 20.99], [50.04, 22.0], [49.78, 22.77]] },
  { from: 'warsaw', to: 'kyiv' },
  { from: 'warsaw', to: 'minsk' },
  // ワルシャワからカウナスへは、ビャウィストク、エウク、スヴァウキ、マリヤンポレを通る。
  { from: 'warsaw', to: 'kaunas', via: [[53.13, 23.16], [53.83, 22.36], [54.1, 22.93], [54.56, 23.35]] },
  { from: 'minsk', to: 'vilnius' },
  { from: 'minsk', to: 'kyiv' },
  { from: 'minsk', to: 'moscow' },
  { from: 'kyiv', to: 'moscow' },
  { from: 'moscow', to: 'saint-petersburg' },
  // モスクワからカザンへは、ウラジーミル、ムーロム、アルザマス、カナシュを通る。
  { from: 'moscow', to: 'kazan', via: [[56.13, 40.41], [55.57, 42.05], [55.39, 43.84], [55.51, 47.49]] },
  // バルト三国
  { from: 'vilnius', to: 'kaisiadorys' },
  { from: 'kaisiadorys', to: 'kaunas' },
  // カイシャドリスからリガへは、ヨナヴァ、ケダイニャイ、ラドヴィリシュキス、シャウレイ、イェルガヴァを通る。
  {
    from: 'kaisiadorys',
    to: 'riga',
    via: [[55.08, 24.28], [55.29, 23.97], [55.81, 23.54], [55.93, 23.31], [56.65, 23.72]],
  },
  // リガからタルトゥへは、スィグルダ、ヴァルミエラ、ヴァルガを通る。
  { from: 'riga', to: 'tartu', via: [[57.15, 24.85], [57.54, 25.43], [57.78, 26.05]] },
  { from: 'tartu', to: 'tapa', via: [[58.75, 26.39]] },
  { from: 'tallinn', to: 'tapa' },
  // タパからサンクトペテルブルクへは、ラクヴェレとナルヴァを通る。
  { from: 'tapa', to: 'saint-petersburg', via: [[59.35, 26.36], [59.38, 28.19], [59.37, 28.61]] },
  // サンクトペテルブルクからヘルシンキへは、ヴィボルグ、コウヴォラ、ラハティを通る。
  {
    from: 'saint-petersburg',
    to: 'helsinki',
    via: [[60.71, 28.75], [60.86, 28.31], [60.87, 26.7], [60.98, 25.66], [60.4, 25.1]],
  },
  // フィンランド
  // ヘルシンキからトゥルクへは、海沿いの線路でカルヤー、サロを通る。
  { from: 'helsinki', to: 'turku', via: [[60.22, 24.6], [60.07, 23.66], [60.38, 23.13]] },
  // ヘルシンキからタンペレへは、リーヒマキ、ハメーンリンナ、トイヤラを通る。
  { from: 'helsinki', to: 'tampere', via: [[60.74, 24.77], [60.99, 24.46], [61.17, 23.87]] },
  // タンペレからロヴァニエミへは、セイナヨキ、コッコラ、ユリヴィエスカ、オウルを通り、ケミで分かれる。
  { from: 'tampere', to: 'kemi', via: [[62.79, 22.84], [63.84, 23.13], [64.07, 24.53], [65.01, 25.47], [65.32, 25.45], [65.66, 25.06]] },
  { from: 'kemi', to: 'rovaniemi' },
  // ボーデンからケミへは、ボスニア湾の奥を回り、ハパランダからトルニオへ国境を越える(線路の幅が違い、国境の所は両方の幅の線路でつなぐ)。
  { from: 'boden', to: 'kemi', via: [[65.84, 24.14]] },
  // バルト海と北欧の航路
  { from: 'helsinki', to: 'tallinn', sea: true },
  { from: 'stockholm', to: 'helsinki', sea: true },
  { from: 'stockholm', to: 'turku', sea: true },
  // コペンハーゲンからオスロへは、エーレスンド海峡を北へ抜け、カテガット海峡、スカゲラク海峡を通ってオスロフィヨルドに入る。
  {
    from: 'copenhagen',
    to: 'oslo',
    sea: true,
    via: [[56.05, 12.65], [56.4, 12.3], [57.2, 11.6], [58.0, 11.0], [58.9, 10.65], [59.4, 10.57], [59.68, 10.6]],
  },
  // デンマーク
  { from: 'fredericia', to: 'aarhus', via: [[55.71, 9.54], [55.86, 9.85]] },
  { from: 'fredericia', to: 'odense', via: [[55.5, 9.73]] },
  // オーデンセからコペンハーゲンへは、ニューボーからグレートベルトの橋で渡り、コースーア、リングステズを通る。
  { from: 'odense', to: 'copenhagen', via: [[55.31, 10.79], [55.33, 11.14], [55.44, 11.79]] },
  // スウェーデン(コペンハーゲンからは、エーレスンド橋で渡る)
  { from: 'copenhagen', to: 'lund', via: [[55.62, 12.65], [55.565, 12.9], [55.605, 13.0]] },
  // ルンドからストックホルムへは、南部本線でヘスレホルム、アルヴェスタ、ネシェー、リンシェーピング、ノーショーピングを通る。
  {
    from: 'lund',
    to: 'katrineholm',
    via: [[56.16, 13.77], [56.9, 14.56], [57.65, 14.7], [58.41, 15.62], [58.59, 16.19]],
  },
  { from: 'katrineholm', to: 'stockholm', via: [[59.2, 17.63]] },
  // ルンドからヨーテボリへは、西海岸線でランツクルーナ、ヘルシンボリ、ハルムスタード、ヴァールベリを通る。
  {
    from: 'lund',
    to: 'gothenburg',
    via: [[55.87, 12.83], [56.05, 12.7], [56.24, 12.86], [56.67, 12.86], [57.11, 12.25], [57.49, 12.08]],
  },
  // ヨーテボリからストックホルムへは、西部本線でアリングソース、シェーヴデを通り、ラクソーでオスロからの線路と合わさる。
  { from: 'gothenburg', to: 'laxa', via: [[57.93, 12.53], [58.08, 13.02], [58.39, 13.85]] },
  { from: 'laxa', to: 'hallsberg' },
  { from: 'hallsberg', to: 'katrineholm' },
  // ヨーテボリからオスロへは、トロルヘッタン、ハルデン、サルプスボリ、モスを通る。
  {
    from: 'gothenburg',
    to: 'oslo',
    via: [[58.28, 12.29], [58.9, 11.93], [59.12, 11.39], [59.28, 11.11], [59.43, 10.66], [59.72, 10.84]],
  },
  // オスロからストックホルムへは、コングスヴィンゲル、カールスタード、クリスティーネハムンを通り、ラクソーで西部本線と合わさる。
  // ハルスベリからは、エーレブルー、アルボーガ、ヴェステロース、エンシェーピングを通る(西部本線のカトリーネホルム経由とは別の線路)。
  { from: 'oslo', to: 'laxa', via: [[60.19, 12.0], [59.65, 12.59], [59.38, 13.5], [59.31, 14.11]] },
  { from: 'hallsberg', to: 'stockholm', via: [[59.27, 15.21], [59.39, 15.84], [59.51, 16.0], [59.61, 16.55], [59.64, 17.08]] },
  { from: 'stockholm', to: 'uppsala' },
  // ウプサラからキルナへは、イェヴレ、オンゲ、ブレッケ、ヴェンネスを通ってボーデンで分かれ、イェリヴァーレを通る(北部本線とマルム線)。
  {
    from: 'uppsala',
    to: 'boden',
    via: [[60.67, 17.14], [62.52, 15.66], [62.75, 15.42], [63.91, 19.75]],
  },
  { from: 'boden', to: 'kiruna', via: [[67.13, 20.66]] },
  // ノルウェー
  // オスロからベルゲンへは、ドランメン、ヘーネフォス、ゴール、フィンセ、ヴォスを通る(ベルゲン線)。
  {
    from: 'oslo',
    to: 'bergen',
    via: [[59.74, 10.2], [60.17, 10.26], [60.7, 8.94], [60.6, 7.5], [60.63, 6.42]],
  },
  // オスロからトロンハイムへは、ハーマル、リレハンメル、ドンボス、オップダールを通る(ドブレ線)。
  {
    from: 'oslo',
    to: 'trondheim',
    via: [[60.79, 11.07], [61.12, 10.47], [62.07, 9.12], [62.59, 9.69], [63.04, 10.29]],
  },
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
function kilometersBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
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

/** 経由地をたどる線の上に、道のりで等間隔に count 個の点を置く(両端は含めない)。 */
function pointsAlong(path: { lat: number; lon: number }[], count: number): { lat: number; lon: number }[] {
  const lengths = path.slice(1).map((p, i) => kilometersBetween(path[i]!, p));
  const total = lengths.reduce((sum, l) => sum + l, 0);
  const points: { lat: number; lon: number }[] = [];
  for (let i = 1; i <= count; i++) {
    let rest = (total * i) / (count + 1);
    let segment = 0;
    while (segment < lengths.length - 1 && rest > lengths[segment]!) rest -= lengths[segment++]!;
    const a = path[segment]!;
    const b = path[segment + 1]!;
    const t = lengths[segment]! > 0 ? rest / lengths[segment]! : 0;
    points.push({ lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t });
  }
  return points;
}

function buildBoard(
  startStationId: string,
  stations: StationDef[],
  junctions: JunctionDef[],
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
  const nextKind = plainKindAssigner();
  for (const { id, lat, lon } of junctions) squares.push({ id, kind: nextKind(), lat, lon });
  const byId = new Map<string, { lat: number; lon: number }>([...stations, ...junctions].map((s) => [s.id, s]));

  for (const { from, to, sea, via = [] } of sections) {
    const a = byId.get(from);
    const b = byId.get(to);
    const link = (x: string, y: string): Link => (sea ? { a: x, b: y, sea } : { a: x, b: y });
    if (!a || !b) {
      // 参照切れは路線としてそのまま残し、整合性検証に報告させる。
      links.push(link(from, to));
      continue;
    }
    const path = [a, ...via.map(([lat, lon]) => ({ lat, lon })), b];
    const kilometers = path.slice(1).reduce((sum, p, i) => sum + kilometersBetween(path[i]!, p), 0);
    let previous = from;
    pointsAlong(path, squaresForDistance(kilometers)).forEach(({ lat, lon }, i) => {
      const id = `${from}-${to}-${i + 1}`;
      squares.push({ id, kind: nextKind(), lat, lon });
      links.push(link(previous, id));
      previous = id;
    });
    links.push(link(previous, to));
  }

  return { startStationId, squares, links, squareAmounts, cards, kobold, events };
}

/** 同梱の盤面を読み込む。読み込む時点で整合性を検証し、問題があれば例外を投げる。 */
export function loadBundledBoard(): Board {
  const board = buildBoard(
    START_STATION_ID,
    STATIONS,
    JUNCTIONS,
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
