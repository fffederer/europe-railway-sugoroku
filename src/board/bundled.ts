import { BUNDLED_CARDS } from './cards';
import { BUNDLED_KOBOLD } from './kobold';
import { bundledPropertiesOf } from './properties';
import {
  MAN,
  type Board,
  type CardDefinition,
  type KoboldSettings,
  type Link,
  type PlainSquare,
  type Square,
  type SquareAmounts,
  type StationSquare,
} from './types';
import { validateBoard } from './validate';

/**
 * 同梱の盤面データ(10駅の小さな版)。
 * 駅と、駅どうしをつなぐ区間を書く。駅の物件は properties.ts に、カードの定義は cards.ts に、コボルトの悪さは kobold.ts に書く。区間の途中のマスは、両端の駅の間に等間隔で置く。
 * カード売り場のある駅には、品ぞろえ(cardShop)を書く。売り場での価格は、カードの定義の側にある。
 */

type StationDef = Omit<StationSquare, 'kind' | 'properties'>;

/** 駅どうしをつなぐ区間。between は途中に置く駅以外のマスの種類(from 側から順)。 */
type SegmentDef = { from: string; to: string; between: PlainSquare['kind'][] };

const START_STATION_ID = 'paris';

const STATIONS: StationDef[] = [
  { id: 'paris', nameKana: 'パリ', nameEn: 'Paris', lat: 48.8566, lon: 2.3522 },
  {
    id: 'brussels',
    nameKana: 'ブリュッセル',
    nameEn: 'Brussels',
    lat: 50.8503,
    lon: 4.3517,
    // 安いきっぷと、短いマスきっぷの売り場。
    cardShop: ['ticket-rapid', 'ticket-express', 'steps-1', 'steps-2', 'steps-3', 'discount'],
  },
  { id: 'amsterdam', nameKana: 'アムステルダム', nameEn: 'Amsterdam', lat: 52.3676, lon: 4.9041 },
  { id: 'cologne', nameKana: 'ケルン', nameEn: 'Cologne', lat: 50.9375, lon: 6.9603 },
  {
    id: 'frankfurt',
    nameKana: 'フランクフルト',
    nameEn: 'Frankfurt',
    lat: 50.1109,
    lon: 8.6821,
    // 定期券と、妨害のカードの売り場。
    cardShop: ['pass-rapid', 'pass-express', 'ticket-high-speed', 'steps-4', 'slow', 'blow'],
  },
  { id: 'munich', nameKana: 'ミュンヘン', nameEn: 'Munich', lat: 48.1351, lon: 11.582 },
  { id: 'zurich', nameKana: 'チューリッヒ', nameEn: 'Zurich', lat: 47.3769, lon: 8.5417 },
  {
    id: 'milan',
    nameKana: 'ミラノ',
    nameEn: 'Milan',
    lat: 45.4642,
    lon: 9.19,
    // 高いカードの売り場。
    cardShop: [
      'pass-high-speed',
      'ticket-transcontinental',
      'pass-transcontinental',
      'steps-5',
      'steps-6',
      'blow-all',
      'fair',
    ],
  },
  { id: 'lyon', nameKana: 'リヨン', nameEn: 'Lyon', lat: 45.764, lon: 4.8357 },
  { id: 'marseille', nameKana: 'マルセイユ', nameEn: 'Marseille', lat: 43.2965, lon: 5.3698 },
];

const SEGMENTS: SegmentDef[] = [
  { from: 'paris', to: 'brussels', between: ['plus', 'minus'] },
  // ブリュッセル・アムステルダム・ケルンは環状
  { from: 'brussels', to: 'amsterdam', between: ['card'] },
  { from: 'amsterdam', to: 'cologne', between: ['plus'] },
  { from: 'cologne', to: 'brussels', between: ['minus'] },
  { from: 'cologne', to: 'frankfurt', between: ['plus'] },
  { from: 'frankfurt', to: 'munich', between: ['minus', 'plus'] },
  { from: 'frankfurt', to: 'zurich', between: ['plus', 'minus'] },
  { from: 'munich', to: 'zurich', between: ['card', 'plus'] },
  { from: 'zurich', to: 'milan', between: ['plus'] },
  { from: 'milan', to: 'lyon', between: ['minus', 'plus'] },
  { from: 'lyon', to: 'paris', between: ['plus', 'card', 'minus'] },
  // マルセイユは行き止まり
  { from: 'lyon', to: 'marseille', between: ['plus', 'minus'] },
];

/** 万円で書いた金額の並びを、円に直す。 */
const man = (...amounts: number[]): number[] => amounts.map((a) => a * MAN);

/**
 * プラスマス・マイナスマスの金額(万円で書く)。遊びながら調整する。
 * プラスは夏(6〜8月)に大きく、マイナスは冬(12〜2月)に大きい。
 */
const SQUARE_AMOUNTS: SquareAmounts = {
  plus: {
    4: man(200, 300, 400, 500),
    5: man(300, 400, 500, 700),
    6: man(600, 800, 1000, 1300),
    7: man(1000, 1400, 1800, 2400),
    8: man(1200, 1600, 2000, 2800),
    9: man(500, 700, 900, 1100),
    10: man(300, 400, 500, 700),
    11: man(200, 300, 400, 500),
    12: man(100, 200, 300, 400),
    1: man(100, 150, 200, 300),
    2: man(100, 150, 200, 300),
    3: man(200, 300, 400, 500),
  },
  minus: {
    4: man(100, 200, 300, 400),
    5: man(100, 150, 200, 300),
    6: man(50, 100, 150, 200),
    7: man(50, 100, 150, 200),
    8: man(50, 100, 150, 200),
    9: man(100, 200, 300, 400),
    10: man(200, 300, 400, 600),
    11: man(400, 600, 800, 1000),
    12: man(800, 1200, 1600, 2000),
    1: man(1200, 1600, 2000, 2800),
    2: man(1000, 1400, 1800, 2400),
    3: man(300, 500, 700, 900),
  },
  // 1年目は 1 倍、2年目は 1.25 倍、…と毎年上がる。
  yearlyGrowth: 0.25,
};

function buildBoard(
  startStationId: string,
  stations: StationDef[],
  segments: SegmentDef[],
  squareAmounts: SquareAmounts,
  cards: CardDefinition[],
  kobold: KoboldSettings,
): Board {
  const squares: Square[] = stations.map((s) => ({
    ...s,
    kind: 'station',
    properties: bundledPropertiesOf(s.id),
  }));
  const links: Link[] = [];
  const byId = new Map(stations.map((s) => [s.id, s]));

  for (const { from, to, between } of segments) {
    const a = byId.get(from);
    const b = byId.get(to);
    if (!a || !b) {
      // 参照切れは路線としてそのまま残し、整合性検証に報告させる。
      links.push({ a: from, b: to });
      continue;
    }
    let previous = from;
    between.forEach((kind, i) => {
      const t = (i + 1) / (between.length + 1);
      const id = `${from}-${to}-${i + 1}`;
      squares.push({
        id,
        kind,
        lat: a.lat + (b.lat - a.lat) * t,
        lon: a.lon + (b.lon - a.lon) * t,
      });
      links.push({ a: previous, b: id });
      previous = id;
    });
    links.push({ a: previous, b: to });
  }

  return { startStationId, squares, links, squareAmounts, cards, kobold };
}

/** 同梱の盤面を読み込む。読み込む時点で整合性を検証し、問題があれば例外を投げる。 */
export function loadBundledBoard(): Board {
  const board = buildBoard(
    START_STATION_ID,
    STATIONS,
    SEGMENTS,
    SQUARE_AMOUNTS,
    BUNDLED_CARDS,
    BUNDLED_KOBOLD,
  );
  const problems = validateBoard(board);
  if (problems.length > 0) {
    const list = problems.map((p) => `${p.code}: ${p.subject}`).join(', ');
    throw new Error(`同梱の盤面データに問題があります: ${list}`);
  }
  return board;
}
