import type { Fame, Industry, PriceBasis, SquareId } from '../../src/board/types';

/**
 * 価格の換算表を確かめるための代表の物件(課題 property-rework 09)。全地域から、名所と企業の両方を、価格の段が散らばるように選ぶ。
 * 地域の物件を作るとき(03〜07)の題材の候補でもあるが、物件データの表には入れていない。
 *
 * 根拠の値は概数(AI の知識による 2023〜2024年ごろの目安)で、照合の対象外(docs/data-workflow.md)。
 * 来訪者数は万人/年、売上高は億ユーロ。
 */
export type ScaleSample = {
  station: SquareId;
  city: string;
  region: string;
  name: string;
  industry: Industry;
  fame: Fame;
  basis: PriceBasis;
  /** 根拠の値の補足(何を数えたか)。 */
  note?: string;
};

// 地域(課題 property-rework 03〜07 の分け方)
const FB = 'フランス・ベネルクス・イギリス諸島';
const DA = 'ドイツ・アルプス・中欧';
const II = 'イベリア・イタリア・ギリシャ';
const NB = '北欧・バルト';
const EB = '東欧・バルカン・ロシア';

const site = (
  station: SquareId,
  city: string,
  region: string,
  name: string,
  industry: 'tourism' | 'culture',
  fame: Fame,
  visitors: number,
  note?: string,
): ScaleSample => ({ station, city, region, name, industry, fame, basis: { kind: 'visitors', value: visitors }, ...(note && { note }) });

const company = (
  station: SquareId,
  city: string,
  region: string,
  name: string,
  industry: 'manufacturing' | 'commerce',
  fame: Fame,
  revenue: number,
  note?: string,
): ScaleSample => ({ station, city, region, name, industry, fame, basis: { kind: 'revenue', value: revenue }, ...(note && { note }) });

export const SCALE_SAMPLES: readonly ScaleSample[] = [
  // ---- 歴史のある名所(来訪者数・万人/年) ----
  site('rome', 'ローマ', II, 'コロッセオ', 'tourism', 5, 1200, 'フォロ・ロマーノ、パラティーノの丘と合わせた考古学公園。名所の頂点'),
  site('paris', 'パリ', FB, 'ルーヴル美術館', 'culture', 5, 870),
  site('paris', 'パリ', FB, 'エッフェル塔', 'tourism', 5, 600),
  site('cologne', 'ケルン', DA, 'ケルン大聖堂', 'culture', 4, 600),
  site('barcelona', 'バルセロナ', II, 'サグラダ・ファミリア', 'culture', 5, 470),
  site('athens', 'アテネ', II, 'アクロポリス', 'tourism', 5, 400),
  site('saint-petersburg', 'サンクトペテルブルク', EB, 'エルミタージュ美術館', 'culture', 5, 330),
  site('london', 'ロンドン', FB, 'ロンドン塔', 'tourism', 5, 280),
  site('granada', 'グラナダ', II, 'アルハンブラ宮殿', 'tourism', 4, 270),
  site('prague', 'プラハ', DA, 'プラハ城', 'tourism', 4, 250),
  site('krakow', 'クラクフ', DA, 'ヴィエリチカ岩塩坑', 'tourism', 3, 190),
  site('stockholm', 'ストックホルム', NB, 'ヴァーサ号博物館', 'culture', 4, 150),
  site('fussen', 'フュッセン', DA, 'ノイシュヴァンシュタイン城', 'tourism', 5, 140),
  site('bruges', 'ブルッヘ', FB, '鐘楼', 'tourism', 3, 30),
  site('turku', 'トゥルク', NB, 'トゥルク城', 'tourism', 3, 15),
  site('kazanlak', 'カザンラク', EB, 'トラキア人の墳墓', 'tourism', 3, 3),

  // ---- 企業(売上高・億ユーロ) ----
  company('wolfsburg', 'ヴォルフスブルク', DA, 'フォルクスワーゲンの自動車工場', 'manufacturing', 5, 3200, 'グループ全体。企業の頂点'),
  company('stuttgart', 'シュトゥットガルト', DA, 'メルセデス・ベンツの自動車工場', 'manufacturing', 5, 1500, 'グループ全体'),
  company('munich', 'ミュンヘン', DA, 'シーメンスの本社', 'manufacturing', 4, 760),
  company('almhult', 'エルムフルト', NB, 'イケアの家具の店', 'commerce', 5, 450, 'イケアの小売り全体'),
  company('amsterdam', 'アムステルダム', FB, 'ハイネケンの醸造所', 'manufacturing', 5, 300, '酒税を引いた売上高'),
  company('mlada-boleslav', 'ムラダー・ボレスラフ', DA, 'シュコダの自動車工場', 'manufacturing', 4, 280),
  company('helsinki', 'ヘルシンキ', NB, 'ノキアの本社', 'manufacturing', 4, 190, '本社はエスポー'),
  company('geneva', 'ジュネーヴ', DA, 'ロレックスの時計工房', 'manufacturing', 5, 100, '非公開会社のため推計'),
  company('vejle', 'ヴァイレ', NB, 'レゴの工場', 'manufacturing', 5, 100, '本社はヴァイレ県のビルン'),
  company('pitesti', 'ピテシュティ', EB, 'ダチアの自動車工場', 'manufacturing', 4, 60, '工場は近くのミオヴェニ'),
  company('milan', 'ミラノ', II, 'プラダのファッションの店', 'commerce', 5, 54),
  company('madrid', 'マドリード', II, 'レアル・マドリード', 'commerce', 5, 11),
  company('la-chaux-de-fonds', 'ラ・ショー・ド・フォン', DA, '小さな時計の工房', 'manufacturing', 2, 0.05, '地元の独立系の工房を想定した値'),
  company('karlovy-vary', 'カルロヴィ・ヴァリ', DA, 'モーゼルのガラス工房', 'manufacturing', 3, 0.2),
];
