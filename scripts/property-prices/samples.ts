import type { Industry, PriceBasis, SquareId } from '../../src/board/types';

/**
 * 価格の換算表を確かめるための代表の物件(課題 property-rework 09)。全地域から、名所と企業の両方を、価格の段が散らばるように選ぶ。
 * 地域の物件を作るとき(03〜07)の題材の候補でもあるが、物件データの表には入れていない。
 *
 * - 来訪者数(万人/年)と売上高(億ユーロ、2022〜2024年の平均)は概数(AI の知識による目安)で、照合の対象外(docs/data-workflow.md)。
 * - 言語版の数は、2026-12-02 に editions.ts で数えた値。article はそのときの英語版 Wikipedia の記事名。
 */
export type ScaleSample = {
  station: SquareId;
  city: string;
  region: string;
  name: string;
  industry: Industry;
  basis: PriceBasis;
  /** 名所の題材の、英語版 Wikipedia の記事名(言語版の数を数えるのに使う)。 */
  article?: string;
  /** 根拠の値の補足(何を数えたか)。 */
  note?: string;
};

// 地域(課題 property-rework 03〜07 の分け方)
const FB = 'フランス・ベネルクス・イギリス諸島';
const DA = 'ドイツ・アルプス・中欧';
const II = 'イベリア・イタリア・ギリシャ';
const NB = '北欧・バルト';
const EB = '東欧・バルカン・ロシア';

type Place = { station: SquareId; city: string; region: string };

const at = (station: SquareId, city: string, region: string): Place => ({ station, city, region });

const site = (
  place: Place,
  name: string,
  industry: 'tourism' | 'culture',
  article: string,
  visitors: number,
  editions: number,
  note?: string,
): ScaleSample => ({ ...place, name, industry, article, basis: { kind: 'visitors', value: visitors, editions }, ...(note && { note }) });

const company = (place: Place, name: string, industry: 'manufacturing' | 'commerce', revenue: number, note?: string): ScaleSample => ({
  ...place,
  name,
  industry,
  basis: { kind: 'revenue', value: revenue },
  ...(note && { note }),
});

export const SCALE_SAMPLES: readonly ScaleSample[] = [
  // ---- 歴史のある名所(来訪者数・万人/年、言語版の数) ----
  site(at('paris', 'パリ', FB), 'ルーヴル美術館', 'culture', 'Louvre', 870, 159, '名所の頂点'),
  site(at('rome', 'ローマ', II), 'コロッセオ', 'tourism', 'Colosseum', 740, 143, 'コロッセオ単独(フォロ・ロマーノ、パラティーノの丘を含まない)'),
  site(at('paris', 'パリ', FB), 'エッフェル塔', 'tourism', 'Eiffel Tower', 600, 177),
  site(at('cologne', 'ケルン', DA), 'ケルン大聖堂', 'culture', 'Cologne Cathedral', 600, 84),
  site(at('barcelona', 'バルセロナ', II), 'サグラダ・ファミリア', 'culture', 'Sagrada Família', 470, 104),
  site(at('athens', 'アテネ', II), 'アクロポリス', 'tourism', 'Acropolis of Athens', 400, 93),
  site(at('saint-petersburg', 'サンクトペテルブルク', EB), 'エルミタージュ美術館', 'culture', 'Hermitage Museum', 330, 81),
  site(at('london', 'ロンドン', FB), 'ロンドン塔', 'tourism', 'Tower of London', 280, 86),
  site(at('granada', 'グラナダ', II), 'アルハンブラ宮殿', 'tourism', 'Alhambra', 270, 91),
  site(at('prague', 'プラハ', DA), 'プラハ城', 'tourism', 'Prague Castle', 250, 65),
  site(at('krakow', 'クラクフ', DA), 'ヴィエリチカ岩塩坑', 'tourism', 'Wieliczka Salt Mine', 190, 49),
  site(at('stockholm', 'ストックホルム', NB), 'ヴァーサ号博物館', 'culture', 'Vasa Museum', 150, 39),
  site(at('fussen', 'フュッセン', DA), 'ノイシュヴァンシュタイン城', 'tourism', 'Neuschwanstein Castle', 140, 90),
  site(at('bruges', 'ブルッヘ', FB), '鐘楼', 'tourism', 'Belfry of Bruges', 30, 24),
  site(at('turku', 'トゥルク', NB), 'トゥルク城', 'tourism', 'Turku Castle', 15, 30),
  site(at('kazanlak', 'カザンラク', EB), 'トラキア人の墳墓', 'tourism', 'Thracian Tomb of Kazanlak', 3, 42),

  // ---- 企業(売上高・億ユーロ、2022〜2024年の平均) ----
  company(at('wolfsburg', 'ヴォルフスブルク', DA), 'フォルクスワーゲンの自動車工場', 'manufacturing', 3090, 'グループ全体。企業の頂点'),
  company(at('stuttgart', 'シュトゥットガルト', DA), 'メルセデス・ベンツの自動車工場', 'manufacturing', 1500, 'グループ全体'),
  company(at('munich', 'ミュンヘン', DA), 'シーメンスの本社', 'manufacturing', 750),
  company(at('almhult', 'エルムフルト', NB), 'イケアの家具の店', 'commerce', 460, 'イケアの小売り全体'),
  company(at('amsterdam', 'アムステルダム', FB), 'ハイネケンの醸造所', 'manufacturing', 300, '酒税を引いた売上高'),
  company(at('mlada-boleslav', 'ムラダー・ボレスラフ', DA), 'シュコダの自動車工場', 'manufacturing', 255),
  company(at('helsinki', 'ヘルシンキ', NB), 'ノキアの本社', 'manufacturing', 220, '本社はエスポー'),
  company(at('geneva', 'ジュネーヴ', DA), 'ロレックスの時計工房', 'manufacturing', 100, '非公開会社のため推計'),
  company(at('vejle', 'ヴァイレ', NB), 'レゴの工場', 'manufacturing', 90, '本社はヴァイレ県のビルン'),
  company(at('pitesti', 'ピテシュティ', EB), 'ダチアの自動車工場', 'manufacturing', 60, '工場は近くのミオヴェニ'),
  company(at('milan', 'ミラノ', II), 'プラダのファッションの店', 'commerce', 48),
  company(at('madrid', 'マドリード', II), 'レアル・マドリード', 'commerce', 9),
  company(at('karlovy-vary', 'カルロヴィ・ヴァリ', DA), 'モーゼルのガラス工房', 'manufacturing', 0.2),
  company(at('la-chaux-de-fonds', 'ラ・ショー・ド・フォン', DA), '小さな時計の工房', 'manufacturing', 0.05, '地元の独立系の工房を想定した値'),
];
