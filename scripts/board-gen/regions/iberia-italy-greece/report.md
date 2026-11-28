# 盤面の生成: イベリア半島・イタリア・ギリシャ

乱数の種: 4。入力: 駅 90、駅のつながり 130(手で足す線 21、減らす線 40、色マスで分岐する線 0)。
盤面: 駅 90、駅以外のマス 135(目標 135)、接続 236。画像は board.svg。

## 利用者に判断を仰ぐ項目

### 陸に置けなかった駅・実際の位置から1格子以内に置けなかった駅(0)

なし

### 線が5本以上ある駅(7)

入力の駅のつながりの数。格子では1駅から縦横の4本までしか線を出せないので、ほかの駅を経由するか、分岐させる。

- マドリード: 7本
- コルドバ: 5本
- バリャドリード: 6本
- アヴェイロ: 5本
- ミラノ: 5本
- フィレンツェ: 5本
- ローマ: 6本

### ほかの駅を経由して最小の格子数でつながるので引かなかった線(10)

アグリジェント–カターニア、アルバセテ–マドリード、アテネ–カランバカ、アヴェイロ–メリダ、ブレシア–ミラノ、クレモナ–ミラノ、フィレンツェ–ローマ、カランバカ–ヴォロス、ログローニョ–サン・セバスティアン、サンティアゴ・デ・コンポステーラ–バリャドリード

### 駅から引けず、分岐させた線(31。網の途中の駅から 6、分岐のマスから 25)

- レッジョ・ディ・カラブリア–パレルモ: レッジョ・ディ・カラブリアから網をたどって着く駅 カターニアから引いた(9格子、最小7格子)
- マドリード–トレド: マドリードから網をたどって着く分岐のマス (14, 85)から引いた(2格子(最小))
- ブレシア–ヴェローナ: ブレシアから網をたどって着く分岐のマス (45, 74)から引いた(3格子(最小))
- リトホロ–ヴォロス: リトホロから網をたどって着く分岐のマス (70, 87)から引いた(4格子(最小))
- バレンシア–アルバセテ: バレンシアから網をたどって着く分岐のマス (18, 88)から引いた(5格子(最小))
- ボローニャ–サンマリノ: ボローニャから網をたどって着く分岐のマス (48, 78)から引いた(4格子(最小))
- ラ・スペツィア–パルマ: ラ・スペツィアから網をたどって着く分岐のマス (44, 76)から引いた(3格子(最小))
- パンプローナ–ビルバオ: パンプローナから網をたどって着く駅 サン・セバスティアンから引いた(4格子(最小))
- バリャドリード–オビエド: バリャドリードから網をたどって着く分岐のマス (13, 81)から引いた(7格子(最小))
- パレルモ–アグリジェント: パレルモから網をたどって着く分岐のマス (52, 95)から引いた(3格子(最小))
- ログローニョ–ビルバオ: ログローニョから網をたどって着く分岐のマス (18, 80)から引いた(6格子、最小4格子)
- ボローニャ–ヴェネツィア: ボローニャから網をたどって着く分岐のマス (46, 73)から引いた(6格子、最小4格子)
- ビルバオ–ブルゴス: ビルバオから網をたどって着く分岐のマス (17, 78)から引いた(4格子(最小))
- バーリ–ナポリ: バーリから網をたどって着く駅 マテーラから引いた(6格子(最小))
- ローマ–ペルージャ: ローマから網をたどって着く駅 バチカンから引いた(4格子(最小))
- リスボン–コヴィリャン: リスボンから網をたどって着く分岐のマス (3, 86)から引いた(8格子(最小))
- コルドバ–セビリア: コルドバから網をたどって着く分岐のマス (10, 91)から引いた(4格子(最小))
- サン・セバスティアン–ブルゴス: サン・セバスティアンから網をたどって着く分岐のマス (17, 79)から引いた(7格子、最小5格子)
- ペスカーラ–アンコーナ: ペスカーラから網をたどって着く分岐のマス (52, 82)から引いた(5格子(最小))
- トリノ–ジェノヴァ: トリノから網をたどって着く駅 アルバから引いた(5格子(最小))
- ローマ–ナポリ: ローマから網をたどって着く分岐のマス (53, 85)から引いた(8格子、最小6格子)
- アテネ–テッサロニキ: アテネから網をたどって着く駅 ヴォロスから引いた(10格子(最小))
- マドリード–バリャドリード: マドリードから網をたどって着く分岐のマス (15, 82)から引いた(5格子(最小))
- リスボン–コインブラ: リスボンから網をたどって着く分岐のマス (4, 86)から引いた(6格子(最小))
- タラゴナ–カステリョン: タラゴナから網をたどって着く分岐のマス (24, 84)から引いた(7格子(最小))
- マドリード–メリダ: マドリードから網をたどって着く分岐のマス (13, 85)から引いた(12格子、最小10格子)
- コヴィリャン–メリダ: コヴィリャンから網をたどって着く分岐のマス (7, 86)から引いた(6格子(最小))
- セトゥーバル–ファーロ: セトゥーバルから網をたどって着く分岐のマス (3, 88)から引いた(6格子(最小))
- ローマ–シエナ: ローマから網をたどって着く分岐のマス (49, 82)から引いた(7格子(最小))
- アヴェイロ–サラマンカ: アヴェイロから網をたどって着く分岐のマス (7, 82)から引いた(6格子(最小))
- ナポリ–レッジョ・ディ・カラブリア: ナポリから網をたどって着く分岐のマス (55, 86)から引いた(13格子、最小11格子)

### 駅から駅へ引いたが、最小の格子数より長い経路になった線(2)

コルドバ–マラガ(6格子、最小4格子)、サンタンデール–バリャドリード(8格子、最小6格子)

### 6マス以上になる駅間(0)

なし

### つなげなかった線(0)

なし

### 使えなかった手で書いた指定(0)

なし

## 検証で見つかった問題(116)

- portWithoutSeaRoute: naples
- portWithoutSeaRoute: palermo
- portWithoutSeaRoute: valletta
- portWithoutSeaRoute: athens
- portWithoutSeaRoute: nicosia
- unreachableSquare: palma
- unreachableSquare: milan
- unreachableSquare: turin
- unreachableSquare: venice
- unreachableSquare: bologna
- unreachableSquare: florence
- unreachableSquare: rome
- unreachableSquare: naples
- unreachableSquare: palermo
- unreachableSquare: genoa
- unreachableSquare: verona
- unreachableSquare: trieste
- unreachableSquare: trento
- unreachableSquare: bolzano
- unreachableSquare: bergamo
- unreachableSquare: brescia
- unreachableSquare: parma
- unreachableSquare: modena
- unreachableSquare: pisa
- unreachableSquare: siena
- unreachableSquare: perugia
- unreachableSquare: ancona
- unreachableSquare: pescara
- unreachableSquare: bari
- unreachableSquare: lecce
- unreachableSquare: taranto
- unreachableSquare: matera
- unreachableSquare: reggio-calabria
- unreachableSquare: catania
- unreachableSquare: siracusa
- unreachableSquare: agrigento
- unreachableSquare: marsala
- unreachableSquare: cagliari
- unreachableSquare: olbia
- unreachableSquare: alba
- unreachableSquare: cremona
- unreachableSquare: la-spezia
- unreachableSquare: vatican
- unreachableSquare: san-marino
- unreachableSquare: valletta
- unreachableSquare: athens
- unreachableSquare: thessaloniki
- unreachableSquare: patras
- unreachableSquare: litochoro
- unreachableSquare: volos
- unreachableSquare: kalambaka
- unreachableSquare: corinth
- unreachableSquare: xanthi
- unreachableSquare: heraklion
- unreachableSquare: rhodes
- unreachableSquare: corfu
- unreachableSquare: nicosia
- unreachableSquare: limassol
- unreachableSquare: alba.turin.1
- unreachableSquare: ancona.san-marino.1
- unreachableSquare: ancona.san-marino.2
- unreachableSquare: athens.corinth.1
- unreachableSquare: athens.volos.1
- unreachableSquare: athens.volos.2
- unreachableSquare: athens.volos.3
- unreachableSquare: bari.pescara.1
- unreachableSquare: bari.pescara.2
- unreachableSquare: bari.pescara.3
- unreachableSquare: bari.taranto.1
- unreachableSquare: bolzano.trento.1
- unreachableSquare: cagliari.olbia.1
- unreachableSquare: cagliari.olbia.2
- unreachableSquare: catania.palermo.1
- unreachableSquare: catania.palermo.2
- unreachableSquare: catania.reggio-calabria.1
- unreachableSquare: catania.reggio-calabria.2
- unreachableSquare: catania.reggio-calabria.3
- unreachableSquare: cremona.parma.1
- unreachableSquare: florence.perugia.1
- unreachableSquare: florence.perugia.2
- unreachableSquare: genoa.la-spezia.1
- unreachableSquare: genoa.milan.1
- unreachableSquare: kalambaka.litochoro.1
- unreachableSquare: la-spezia.pisa.1
- unreachableSquare: lecce.taranto.1
- unreachableSquare: limassol.nicosia.1
- unreachableSquare: limassol.nicosia.2
- unreachableSquare: litochoro.thessaloniki.1
- unreachableSquare: marsala.palermo.1
- unreachableSquare: matera.naples.1
- unreachableSquare: matera.naples.2
- unreachableSquare: matera.naples.3
- unreachableSquare: milan.turin.1
- unreachableSquare: modena.parma.1
- unreachableSquare: vatican.perugia.1
- unreachableSquare: pescara.rome.1
- unreachableSquare: pescara.rome.2
- unreachableSquare: volos.thessaloniki.1
- unreachableSquare: volos.thessaloniki.2
- unreachableSquare: thessaloniki.xanthi.1
- unreachableSquare: thessaloniki.xanthi.2
- unreachableSquare: thessaloniki.xanthi.3
- unreachableSquare: trento.verona.1
- unreachableSquare: venice.verona.1
- unreachableSquare: venice.verona.2
- unreachableSquare: genoa.la-spezia.1.parma.1
- unreachableSquare: vatican.perugia.1.siena.1
- unreachableSquare: pescara.rome.1.ancona.1
- unreachableSquare: pescara.rome.1.ancona.2
- unreachableSquare: pescara.rome.1.ancona.3
- unreachableSquare: matera.naples.3.reggio-calabria.1
- unreachableSquare: matera.naples.3.reggio-calabria.2
- unreachableSquare: matera.naples.3.reggio-calabria.3
- unreachableSquare: matera.naples.3.reggio-calabria.4
- unreachableSquare: matera.naples.3.reggio-calabria.5
- unreachableSquare: kalambaka.litochoro.1.volos.1

## 設計ルールの数値

目標値から外れた項目: 44 / 83

| 章 | 項目 | 値 | 目標値 | 判定 |
|---|---|---|---|---|
| 1 | 駅の数 | 90 | 約400 | − |
| 1 | 総マス数 | 225 | 約1,000 | − |
| 1 | 駅マスの割合 | 40.0% | 35〜45% | ✓ |
| 1 | 色マスで最も少ないのが青、最も多いのが黄 | はい | はい | ✓ |
| 4-1 | プラスマス(青)の割合 | 25.2% | 22〜28% | ✓ |
| 4-1 | マイナスマス(赤)の割合 | 34.8% | 32〜38% | ✓ |
| 4-1 | カードマス(黄)の割合 | 40.0% | 37〜43% | ✓ |
| 3 | 6マス以上の区間(特別な道を除く) | 0 | 0 | ✓ |
| 4-2 | 同色隣接率 | 64.6% | 50〜65% | ✓ |
| 4-2 | 青の次も青である確率 | 55.8% | 50〜65% | ✓ |
| 4-2 | 赤の次も赤である確率 | 64.0% | 50〜65% | ✓ |
| 4-2 | 黄の次も黄である確率 | 70.4% | 50〜65% | ✗ |
| 4-2 | 青の次が青でないとき、赤である割合 | 42.1% | 36.5〜56.5% | ✓ |
| 4-2 | 赤の次が赤でないとき、黄である割合 | 55.6% | 51.4〜71.4% | ✓ |
| 4-2 | 黄の次が黄でないとき、青である割合 | 52.4% | 32〜52% | ✗ |
| 4-3 | 区間の色マス2個: 1色 | 70.0% | 55〜70% | ✓ |
| 4-3 | 区間の色マス2個: 2色 | 30.0% | 30〜45% | ✓ |
| 4-3 | 区間の色マス3個: 1色 | 44.4% | 40〜50% | ✓ |
| 4-3 | 区間の色マス3個: 2色 | 55.6% | 50〜60% | ✓ |
| 4-3 | 区間の色マス3個: 3色 | 0.0% | 0% | ✓ |
| 4-3 | 区間の色マス4個: 1色 | 0.0% | 35〜50% | ✗ |
| 4-3 | 区間の色マス4個: 2色 | 0.0% | 30〜45% | ✗ |
| 4-3 | 区間の色マス4個: 3色 | 100.0% | 15〜20% | ✗ |
| 4-3 | 区間の色マス5〜6個: 1色 | 100.0% | 30〜40% | ✗ |
| 4-3 | 区間の色マス5〜6個: 2色 | 0.0% | 30〜55% | ✗ |
| 4-3 | 区間の色マス5〜6個: 3色 | 0.0% | 15〜35% | ✗ |
| 4-3 | 区間の色マス7個以上: 1色 | 0.0% | 0% | − |
| 4-3 | 区間の色マス7個以上: 2色 | 0.0% | 25〜70% | − |
| 4-3 | 区間の色マス7個以上: 3色 | 0.0% | 30〜70% | − |
| 4-4 | 駅間ルートの色マス2個: 1色 | 51.9% | 55〜65% | ✗ |
| 4-4 | 駅間ルートの色マス2個: 2色 | 48.1% | 35〜45% | ✗ |
| 4-4 | 駅間ルートの色マス3個: 1色 | 39.1% | 25〜50% | ✓ |
| 4-4 | 駅間ルートの色マス3個: 2色 | 52.2% | 45〜65% | ✓ |
| 4-4 | 駅間ルートの色マス3個: 3色 | 8.7% | 0〜10% | ✓ |
| 4-4 | 駅間ルートの色マス4個: 1色 | 44.4% | 10〜20% | ✗ |
| 4-4 | 駅間ルートの色マス4個: 2色 | 55.6% | 60〜80% | ✗ |
| 4-4 | 駅間ルートの色マス4個: 3色 | 0.0% | 10〜25% | ✗ |
| 4-4 | 駅間ルートの色マス5〜6個: 1色 | 15.4% | 10〜30% | ✓ |
| 4-4 | 駅間ルートの色マス5〜6個: 2色 | 23.1% | 40〜50% | ✗ |
| 4-4 | 駅間ルートの色マス5〜6個: 3色 | 61.5% | 30〜40% | ✗ |
| 4-4 | 駅間ルートの色マス7個以上: 1色 | 0.0% | 0〜10% | ✓ |
| 4-4 | 駅間ルートの色マス7個以上: 2色 | 66.7% | 30〜50% | ✗ |
| 4-4 | 駅間ルートの色マス7個以上: 3色 | 33.3% | 40〜70% | ✗ |
| 5-1 | 1マスあたりの接続の本数 | 1.049 | 1.08〜1.09 | ✗ |
| 5-1 | ループの数(100マスあたり) | 9.3 | 8〜10 | ✓ |
| 5-1 | 接続1本のマス(行き止まり) | 9.3% | 5〜10% | ✓ |
| 5-1 | 接続2本のマス(一本道) | 67.1% | 65〜75% | ✓ |
| 5-1 | 接続3本のマス | 19.1% | 15〜20% | ✓ |
| 5-1 | 接続4本以上のマス(十字) | 2.2% | 2〜4% | ✓ |
| 5-1 | 分岐点の数(100マスあたり) | 21.3 | 15〜25 | ✓ |
| 5-2 | 分岐点の間隔: 1歩(隣どうし) | 27.3% | 30〜40% | ✗ |
| 5-2 | 分岐点の間隔: 2歩 | 28.8% | 10〜20% | ✗ |
| 5-2 | 分岐点の間隔: 3歩 | 18.2% | 10〜20% | ✓ |
| 5-2 | 分岐点の間隔: 4〜5歩 | 16.7% | 15〜25% | ✓ |
| 5-2 | 分岐点の間隔: 6〜9歩 | 7.6% | 10〜15% | ✗ |
| 5-2 | 分岐点の間隔: 10歩以上 | 1.5% | 0〜5% | ✓ |
| 5-3 | ループの大きさ: 4マス | 4.8% | 5〜15% | ✗ |
| 5-3 | ループの大きさ: 5〜8マス | 28.6% | 15〜25% | ✗ |
| 5-3 | ループの大きさ: 9〜12マス | 38.1% | 15〜25% | ✗ |
| 5-3 | ループの大きさ: 13〜20マス | 28.6% | 20〜30% | ✓ |
| 5-3 | ループの大きさ: 21〜40マス | 0.0% | 15〜25% | ✗ |
| 5-3 | ループの大きさ: 41マス以上 | 0.0% | 0〜10% | ✓ |
| 5-3 | ループに含まれるマスの割合 | 68.9% | 75〜85% | ✗ |
| 5-4 | 関節点(そのマスを通らないと先へ行けないマス) | 27.1% | 10〜20% | ✗ |
| 5-4 | 1本切ると盤面が分かれる接続 | 27.1% | 10〜20% | ✗ |
| 5-5 | 1回の移動で一度も選べない(サイコロ1個) | 12.0% | 5%以下 | ✗ |
| 5-5 | 駅から1個のサイコロで止まれる場所(中央値) | 25 | 25〜35 | ✓ |
| 5-6 | 分岐点のうち駅マスの割合 | 47.9% | 55〜65% | ✗ |
| 5-6 | 駅マスが分岐点になる割合 | 25.6% | 25〜35% | ✓ |
| 5-6 | 色マスが分岐点になる割合 | 18.5% | 10〜20% | ✓ |
| 5-6 | 分岐点から2マス以内に駅がある割合 | 100.0% | 95%以上 | ✓ |
| 5-6 | 行き止まりの先端が駅である割合 | 100.0% | 95%以上 | ✓ |
| 5-6 | 行き止まりの枝の長さ(中央値) | 3 | 1〜2 | ✗ |
| 6 | 分岐の先がすぐ駅である割合 | 34.9% | 45〜55% | ✗ |
| 6 | 青と赤のどちらへ行くかを選ばせる分岐 | 16.7% | 5〜15% | ✗ |
| 6 | 分岐の直後の赤の出やすさ(全マスの赤の割合との比) | 1.189 | 1未満 | ✗ |
| 7 | 駅に止まる確率(サイコロ1個) | 30.9% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ2個) | 32.7% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ3個) | 32.2% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ4個) | 32.0% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ5個) | 32.2% | 40〜50% | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ1個) | 28.4% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ2個) | 26.5% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ3個) | 25.7% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ4個) | 25.6% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ5個) | 25.3% | 20%以下 | ✗ |
| 7 | 危ない駅(サイコロ1個でマイナスに止まる確率3割超) | 51.4% | 5%以上 | ✓ |
| 7 | 安全な駅(サイコロ1個でマイナスに止まる確率1割未満) | 5.4% | 5%以上 | ✓ |

