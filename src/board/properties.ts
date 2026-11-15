import { MONEY_UNIT, type Industry, type Property, type SquareId } from './types';

/**
 * 同梱の物件データ。駅ごとに、実在の特産品・産業・名所を題材にした物件を書く。
 * 価格は万円、収益率は%で書く。解説の事実は出典に基づく。
 * ID は「駅の ID - 駅の中での番号」で、読み込むときに付ける。
 */

type PropertyDef = [
  name: string,
  industry: Industry,
  priceInMan: number,
  ratePercent: number,
  description: string,
  source: string,
];

const WIKIPEDIA = 'https://en.wikipedia.org/wiki/';

const PROPERTIES: Record<SquareId, PropertyDef[]> = {
  paris: [
    ['バゲットのパン屋', 'food', 1000, 50, 'バゲットはフランスを代表する細長いパン。その職人技と文化は、2022年にユネスコの無形文化遺産に登録された。', 'Baguette'],
    ['オートクチュールの服飾店', 'commerce', 8000, 12, 'パリは、高級な注文服(オートクチュール)の中心地として知られる。', 'Haute_couture'],
    ['エッフェル塔', 'tourism', 200000, 5, '1889年のパリ万国博覧会に合わせて建てられた鉄の塔。高さは約330m。', 'Eiffel_Tower'],
    ['ルーヴル美術館', 'culture', 600000, 3, '「モナ・リザ」を所蔵する、世界最大級の美術館。建物はもとは王宮だった。', 'Louvre'],
  ],
  brussels: [
    ['ワッフルの店', 'food', 1000, 50, 'ブリュッセル風のワッフルは長方形で、軽い食感が特徴。', 'Belgian_waffle'],
    ['チョコレート工房', 'food', 5000, 20, '中に詰め物をしたチョコレート「プラリネ」は、1912年にブリュッセルで考案された。', 'Belgian_chocolate'],
    ['グラン=プラス', 'tourism', 150000, 5, '市庁舎とギルドハウスに囲まれた、ブリュッセルの中央広場。1998年に世界遺産に登録された。', 'Grand-Place'],
  ],
  amsterdam: [
    ['チーズの店', 'food', 1000, 50, 'ゴーダチーズはオランダを代表するチーズ。名前は、取引が行われた町ゴーダに由来する。', 'Gouda_cheese'],
    ['運河の花市場', 'commerce', 6000, 20, 'シンゲル運河には、水に浮かぶ花市場がある。オランダはチューリップなどの花と球根の輸出で知られる。', 'Bloemenmarkt'],
    ['ビール工場', 'manufacturing', 30000, 10, 'ハイネケンは、1864年にアムステルダムで創業したビール会社。', 'Heineken'],
    ['ゴッホ美術館', 'culture', 120000, 5, '画家フィンセント・ファン・ゴッホの作品を、世界で最も多く所蔵する美術館。', 'Van_Gogh_Museum'],
  ],
  cologne: [
    ['ケルシュビールの酒場', 'food', 1000, 50, 'ケルシュは、ケルンとその周辺で造られる、淡い色のビール。', 'K%C3%B6lsch_(beer)'],
    ['オーデコロンの香水店', 'commerce', 8000, 15, 'オーデコロンは「ケルンの水」という意味。18世紀の初めにケルンで生まれた香水。', 'Eau_de_Cologne'],
    ['ケルン大聖堂', 'tourism', 250000, 4, '高さ約157mの2本の塔をもつ、ゴシック様式の大聖堂。1248年に着工し、1880年に完成した。', 'Cologne_Cathedral'],
  ],
  frankfurt: [
    ['ソーセージの店', 'food', 1000, 50, 'フランクフルター・ヴュルストヒェンは、豚肉で作る細長い燻製のソーセージ。', 'Frankfurter_W%C3%BCrstchen'],
    ['りんご酒の酒場', 'food', 3000, 25, 'アプフェルヴァイン(りんご酒)は、フランクフルトのあるヘッセン州の名物。', 'Apfelwein'],
    ['ゲーテの生家', 'culture', 20000, 10, '文豪ゲーテは、1749年にフランクフルトで生まれた。', 'Goethe_House'],
    ['書籍見本市の会場', 'commerce', 50000, 8, 'フランクフルト・ブックフェアは、世界最大級の本の見本市。毎年10月に開かれる。', 'Frankfurt_Book_Fair'],
    ['金融街のオフィスビル', 'commerce', 400000, 3, 'フランクフルトは金融の中心地で、欧州中央銀行(ECB)の本部がある。', 'European_Central_Bank'],
  ],
  munich: [
    ['白ソーセージの店', 'food', 1000, 50, 'ヴァイスヴルストは、バイエルン地方の名物の白いソーセージ。', 'Weisswurst'],
    ['ビール醸造所', 'food', 10000, 15, 'ミュンヘンでは毎年秋に、世界最大級のビール祭り「オクトーバーフェスト」が開かれる。祭りは1810年に始まった。', 'Oktoberfest'],
    ['ドイツ博物館', 'culture', 80000, 6, '科学と技術を扱う、世界最大級の博物館。', 'Deutsches_Museum'],
    ['自動車工場', 'manufacturing', 500000, 4, 'ミュンヘンには、自動車メーカー BMW の本社と工場がある。', 'BMW'],
  ],
  zurich: [
    ['チーズフォンデュの店', 'food', 1000, 50, 'フォンデュは、溶かしたチーズにパンをからめて食べるスイスの料理。', 'Fondue'],
    ['チョコレート工場', 'manufacturing', 30000, 10, 'リンツ&シュプルングリーは、チューリッヒ近郊のキルヒベルクに本社を置くチョコレート会社。', 'Lindt_%26_Spr%C3%BCngli'],
    ['時計と宝飾の店', 'commerce', 60000, 8, 'チューリッヒのバーンホフ通りは、高級な店が並ぶことで知られる目抜き通り。', 'Bahnhofstrasse'],
    ['銀行', 'commerce', 600000, 3, 'チューリッヒはスイス最大の都市で、世界的な金融の中心地の1つ。', 'Z%C3%BCrich'],
  ],
  milan: [
    ['リゾットの食堂', 'food', 1000, 50, 'サフランで黄色く色づけた「リゾット・アッラ・ミラネーゼ」は、ミラノの名物。', 'Risotto'],
    ['ファッションの店', 'commerce', 40000, 10, 'ミラノはファッションの都として知られ、年に2回ミラノ・ファッションウィークが開かれる。', 'Milan_Fashion_Week'],
    ['スカラ座', 'culture', 100000, 6, '1778年に開場した、世界有数のオペラハウス。', 'La_Scala'],
    ['ミラノ大聖堂', 'tourism', 300000, 4, 'ゴシック様式の巨大な大聖堂(ドゥオーモ)。1386年に着工した。', 'Milan_Cathedral'],
  ],
  lyon: [
    ['ブションの食堂', 'food', 1000, 50, 'ブションは、リヨンの伝統的な料理を出す食堂。リヨンは美食の都として知られる。', 'Bouchon'],
    ['絹織物の工房', 'manufacturing', 20000, 12, 'リヨンは絹織物の産地として栄えた。絹織物の職人は「カニュ」と呼ばれた。', 'Canut'],
    ['リュミエール博物館', 'culture', 50000, 8, '映画の装置「シネマトグラフ」を1895年に作ったリュミエール兄弟は、リヨンで活動した。', 'Institut_Lumi%C3%A8re'],
    ['旧市街', 'tourism', 120000, 5, 'リヨンの歴史地区は、1998年に世界遺産に登録された。', 'Vieux_Lyon'],
  ],
  marseille: [
    ['ブイヤベースの食堂', 'food', 1000, 50, 'ブイヤベースは、魚介を煮込んだマルセイユ生まれのスープ料理。', 'Bouillabaisse'],
    ['石けんの工房', 'manufacturing', 2000, 30, 'マルセイユ石けんは、植物油から作る伝統的な固形の石けん。', 'Marseille_soap'],
    ['丘の上の聖堂', 'tourism', 60000, 7, 'ノートルダム・ド・ラ・ガルド聖堂は、丘の上から港と街を見下ろす、マルセイユの象徴。', 'Notre-Dame_de_la_Garde'],
    ['マルセイユ港', 'commerce', 350000, 4, 'マルセイユは地中海に面した、フランス最大の港町。紀元前600年ごろにギリシャ人が築いた町に始まる。', 'Marseille'],
  ],
};

/** 駅の物件。物件データのない駅は空。 */
export function bundledPropertiesOf(station: SquareId): Property[] {
  return (PROPERTIES[station] ?? []).map(
    ([name, industry, priceInMan, ratePercent, description, source], index) => ({
      id: `${station}-${index + 1}`,
      name,
      industry,
      price: priceInMan * MONEY_UNIT,
      ratePercent,
      description,
      source: WIKIPEDIA + source,
    }),
  );
}
