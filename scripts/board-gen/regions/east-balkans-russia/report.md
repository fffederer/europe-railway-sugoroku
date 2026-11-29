# 盤面の生成: 東欧・バルカン・ロシア欧州部・イスタンブール

乱数の種: 3。入力: 駅 76、駅のつながり 124(手で足す線 25、減らす線 49、色マスで分岐する線 0)。
盤面: 駅 76、駅以外のマス 151(目標 114)、接続 242。画像は board.svg。

## 利用者に判断を仰ぐ項目

### 陸に置けなかった駅・実際の位置から1格子以内に置けなかった駅(0)

なし

### 線が5本以上ある駅(7)

入力の駅のつながりの数。格子では1駅から縦横の4本までしか線を出せないので、ほかの駅を経由するか、分岐させる。

- ザグレブ: 6本
- ベオグラード: 6本
- ブカレスト: 5本
- キーウ: 5本
- ヴィンニツャ: 5本
- ミンスク: 5本
- スモレンスク: 5本

### ほかの駅を経由して最小の格子数でつながるので引かなかった線(7)

バルツィ–キシナウ、ベオグラード–ザグレブ、ブルガス–プロヴディフ、ミンスク–ヴィテプスク、モスクワ–スモレンスク、オデーサ–ヴィンニツャ、スプリト–ザグレブ

### 駅から引けず、分岐させた線(15。網の途中の駅から 2、分岐のマスから 13)

- カザンラク–ソフィア: カザンラクから網をたどって着く分岐のマス (74, 78)から引いた(5格子(最小))
- ベオグラード–ポドゴリツァ: ベオグラードから網をたどって着く分岐のマス (63, 74)から引いた(10格子、最小8格子)
- サンクトペテルブルク–ペトロザヴォーツク: サンクトペテルブルクから網をたどって着く分岐のマス (72, 29)から引いた(10格子(最小))
- ホメリ–ヴィテプスク: ホメリから網をたどって着く駅 ミンスクから引いた(17格子、最小11格子)
- ザグレブ–バニャ・ルカ: ザグレブから網をたどって着く分岐のマス (55, 73)から引いた(6格子(最小))
- ブカレスト–ヤシ: ブカレストから網をたどって着く分岐のマス (76, 72)から引いた(9格子(最小))
- スプリト–リエカ: スプリトから網をたどって着く分岐のマス (55, 76)から引いた(8格子(最小))
- シビウ–ティミショアラ: シビウから網をたどって着く分岐のマス (70, 70)から引いた(6格子(最小))
- ヴェリコ・タルノヴォ–ヴァルナ: ヴェリコ・タルノヴォから網をたどって着く分岐のマス (76, 77)から引いた(7格子(最小))
- ヴィンニツャ–リヴィウ: ヴィンニツャから網をたどって着く分岐のマス (76, 59)から引いた(10格子、最小8格子)
- スモレンスク–カルーガ: スモレンスクから網をたどって着く分岐のマス (78, 42)から引いた(9格子(最小))
- ミンスク–ブレスト(ベラルーシ): ミンスクから網をたどって着く分岐のマス (71, 47)から引いた(11格子(最小))
- キーウ–クリヴィー・リフ: キーウから網をたどって着く分岐のマス (79, 56)から引いた(12格子(最小))
- キーウ–リヴィウ: キーウから網をたどって着く分岐のマス (73, 59)から引いた(14格子(最小))
- サンクトペテルブルク–トヴェリ: サンクトペテルブルクから網をたどって着く駅 ヴェリーキー・ノヴゴロドから引いた(15格子(最小))

### 駅から駅へ引いたが、最小の格子数より長い経路になった線(3)

エディルネ–イスタンブール(7格子、最小5格子)、キーウ–ポルタヴァ(10格子、最小8格子)、ニシュ–スコピエ(6格子、最小4格子)

### 6マス以上になる駅間(0)

なし

### 航路(0)

なし

### つなげなかった線(0)

なし

### 使えなかった手で書いた指定(0)

なし

## 検証で見つかった問題(79)

- unreachableSquare: minsk
- unreachableSquare: brest-by
- unreachableSquare: vitebsk
- unreachableSquare: gomel
- unreachableSquare: hrodna
- unreachableSquare: moscow
- unreachableSquare: saint-petersburg
- unreachableSquare: kaliningrad
- unreachableSquare: murmansk
- unreachableSquare: apatity
- unreachableSquare: kem
- unreachableSquare: petrozavodsk
- unreachableSquare: vyborg
- unreachableSquare: veliky-novgorod
- unreachableSquare: pskov
- unreachableSquare: tver
- unreachableSquare: smolensk
- unreachableSquare: bryansk
- unreachableSquare: kursk
- unreachableSquare: belgorod
- unreachableSquare: tula
- unreachableSquare: kaluga
- unreachableSquare: apatity.kem.1
- unreachableSquare: apatity.kem.2
- unreachableSquare: apatity.kem.3
- unreachableSquare: apatity.kem.4
- unreachableSquare: apatity.murmansk.1
- unreachableSquare: belgorod.kursk.1
- unreachableSquare: bryansk.gomel.1
- unreachableSquare: bryansk.gomel.2
- unreachableSquare: bryansk.gomel.3
- unreachableSquare: bryansk.kaluga.1
- unreachableSquare: bryansk.kaluga.2
- unreachableSquare: bryansk.kursk.1
- unreachableSquare: bryansk.kursk.2
- unreachableSquare: bryansk.smolensk.1
- unreachableSquare: bryansk.smolensk.2
- unreachableSquare: gomel.minsk.1
- unreachableSquare: gomel.minsk.2
- unreachableSquare: gomel.minsk.3
- unreachableSquare: hrodna.minsk.1
- unreachableSquare: hrodna.minsk.2
- unreachableSquare: hrodna.minsk.3
- unreachableSquare: kaluga.moscow.1
- unreachableSquare: kaluga.moscow.2
- unreachableSquare: kem.petrozavodsk.1
- unreachableSquare: kem.petrozavodsk.2
- unreachableSquare: kem.petrozavodsk.3
- unreachableSquare: kursk.tula.1
- unreachableSquare: kursk.tula.2
- unreachableSquare: minsk.smolensk.1
- unreachableSquare: minsk.smolensk.2
- unreachableSquare: minsk.smolensk.3
- unreachableSquare: minsk.vitebsk.1
- unreachableSquare: minsk.vitebsk.2
- unreachableSquare: moscow.tula.1
- unreachableSquare: moscow.tula.2
- unreachableSquare: moscow.tver.1
- unreachableSquare: moscow.tver.2
- unreachableSquare: pskov.veliky-novgorod.1
- unreachableSquare: pskov.vitebsk.1
- unreachableSquare: pskov.vitebsk.2
- unreachableSquare: pskov.vitebsk.3
- unreachableSquare: pskov.vitebsk.4
- unreachableSquare: saint-petersburg.veliky-novgorod.1
- unreachableSquare: saint-petersburg.vyborg.1
- unreachableSquare: saint-petersburg.vyborg.2
- unreachableSquare: smolensk.vitebsk.1
- unreachableSquare: veliky-novgorod.tver.1
- unreachableSquare: veliky-novgorod.tver.2
- unreachableSquare: veliky-novgorod.tver.3
- unreachableSquare: hrodna.minsk.3.brest-by.1
- unreachableSquare: hrodna.minsk.3.brest-by.2
- unreachableSquare: hrodna.minsk.3.brest-by.3
- unreachableSquare: saint-petersburg.vyborg.1.petrozavodsk.1
- unreachableSquare: saint-petersburg.vyborg.1.petrozavodsk.2
- unreachableSquare: smolensk.vitebsk.1.kaluga.1
- unreachableSquare: smolensk.vitebsk.1.kaluga.2
- unreachableSquare: smolensk.vitebsk.1.kaluga.3

## 設計ルールの数値

目標値から外れた項目: 49 / 80

| 章 | 項目 | 値 | 目標値 | 判定 |
|---|---|---|---|---|
| 1 | 駅の数 | 76 | 約400 | − |
| 1 | 総マス数 | 227 | 約1,000 | − |
| 1 | 駅マスの割合 | 33.5% | 35〜45% | ✗ |
| 1 | 色マスで最も少ないのが青、最も多いのが黄 | はい | はい | ✓ |
| 4-1 | プラスマス(青)の割合 | 25.2% | 22〜28% | ✓ |
| 4-1 | マイナスマス(赤)の割合 | 35.1% | 32〜38% | ✓ |
| 4-1 | カードマス(黄)の割合 | 39.7% | 37〜43% | ✓ |
| 3 | 6マス以上の区間(特別な道を除く) | 0 | 0 | ✓ |
| 4-2 | 同色隣接率 | 63.4% | 50〜65% | ✓ |
| 4-2 | 青の次も青である確率 | 57.1% | 50〜65% | ✓ |
| 4-2 | 赤の次も赤である確率 | 62.3% | 50〜65% | ✓ |
| 4-2 | 黄の次も黄である確率 | 68.9% | 50〜65% | ✗ |
| 4-2 | 青の次が青でないとき、赤である割合 | 61.1% | 36.9〜56.9% | ✗ |
| 4-2 | 赤の次が赤でないとき、黄である割合 | 52.2% | 51.2〜71.2% | ✓ |
| 4-2 | 黄の次が黄でないとき、青である割合 | 36.8% | 31.8〜51.8% | ✓ |
| 4-3 | 区間の色マス2個: 1色 | 76.2% | 55〜70% | ✗ |
| 4-3 | 区間の色マス2個: 2色 | 23.8% | 30〜45% | ✗ |
| 4-3 | 区間の色マス3個: 1色 | 25.0% | 40〜50% | ✗ |
| 4-3 | 区間の色マス3個: 2色 | 75.0% | 50〜60% | ✗ |
| 4-3 | 区間の色マス3個: 3色 | 0.0% | 0% | ✓ |
| 4-3 | 区間の色マス4個: 1色 | 83.3% | 35〜50% | ✗ |
| 4-3 | 区間の色マス4個: 2色 | 16.7% | 30〜45% | ✗ |
| 4-3 | 区間の色マス4個: 3色 | 0.0% | 15〜20% | ✗ |
| 4-3 | 区間の色マス5〜6個: 1色 | 0.0% | 30〜40% | − |
| 4-3 | 区間の色マス5〜6個: 2色 | 0.0% | 30〜55% | − |
| 4-3 | 区間の色マス5〜6個: 3色 | 0.0% | 15〜35% | − |
| 4-3 | 区間の色マス7個以上: 1色 | 0.0% | 0% | − |
| 4-3 | 区間の色マス7個以上: 2色 | 0.0% | 25〜70% | − |
| 4-3 | 区間の色マス7個以上: 3色 | 0.0% | 30〜70% | − |
| 4-4 | 駅間ルートの色マス2個: 1色 | 62.5% | 55〜65% | ✓ |
| 4-4 | 駅間ルートの色マス2個: 2色 | 37.5% | 35〜45% | ✓ |
| 4-4 | 駅間ルートの色マス3個: 1色 | 11.8% | 25〜50% | ✗ |
| 4-4 | 駅間ルートの色マス3個: 2色 | 76.5% | 45〜65% | ✗ |
| 4-4 | 駅間ルートの色マス3個: 3色 | 11.8% | 0〜10% | ✗ |
| 4-4 | 駅間ルートの色マス4個: 1色 | 30.0% | 10〜20% | ✗ |
| 4-4 | 駅間ルートの色マス4個: 2色 | 60.0% | 60〜80% | ✓ |
| 4-4 | 駅間ルートの色マス4個: 3色 | 10.0% | 10〜25% | ✓ |
| 4-4 | 駅間ルートの色マス5〜6個: 1色 | 37.5% | 10〜30% | ✗ |
| 4-4 | 駅間ルートの色マス5〜6個: 2色 | 37.5% | 40〜50% | ✗ |
| 4-4 | 駅間ルートの色マス5〜6個: 3色 | 25.0% | 30〜40% | ✗ |
| 4-4 | 駅間ルートの色マス7個以上: 1色 | 0.0% | 0〜10% | ✓ |
| 4-4 | 駅間ルートの色マス7個以上: 2色 | 100.0% | 30〜50% | ✗ |
| 4-4 | 駅間ルートの色マス7個以上: 3色 | 0.0% | 40〜70% | ✗ |
| 5-1 | 1マスあたりの接続の本数 | 1.066 | 1.08〜1.09 | ✗ |
| 5-1 | ループの数(100マスあたり) | 7.9 | 8〜10 | ✗ |
| 5-1 | 接続1本のマス(行き止まり) | 7.0% | 5〜10% | ✓ |
| 5-1 | 接続2本のマス(一本道) | 74.4% | 65〜75% | ✓ |
| 5-1 | 接続3本のマス | 15.0% | 15〜20% | ✗ |
| 5-1 | 接続4本以上のマス(十字) | 3.1% | 2〜4% | ✓ |
| 5-1 | 分岐点の数(100マスあたり) | 18.1 | 15〜25 | ✓ |
| 5-2 | 分岐点の間隔: 1歩(隣どうし) | 24.6% | 30〜40% | ✗ |
| 5-2 | 分岐点の間隔: 2歩 | 12.3% | 10〜20% | ✓ |
| 5-2 | 分岐点の間隔: 3歩 | 28.1% | 10〜20% | ✗ |
| 5-2 | 分岐点の間隔: 4〜5歩 | 24.6% | 15〜25% | ✓ |
| 5-2 | 分岐点の間隔: 6〜9歩 | 10.5% | 10〜15% | ✓ |
| 5-2 | 分岐点の間隔: 10歩以上 | 0.0% | 0〜5% | ✓ |
| 5-3 | ループの大きさ: 4マス | 0.0% | 5〜15% | ✗ |
| 5-3 | ループの大きさ: 5〜8マス | 33.3% | 15〜25% | ✗ |
| 5-3 | ループの大きさ: 9〜12マス | 33.3% | 15〜25% | ✗ |
| 5-3 | ループの大きさ: 13〜20マス | 22.2% | 20〜30% | ✓ |
| 5-3 | ループの大きさ: 21〜40マス | 11.1% | 15〜25% | ✗ |
| 5-3 | ループの大きさ: 41マス以上 | 0.0% | 0〜10% | ✓ |
| 5-3 | ループに含まれるマスの割合 | 68.7% | 75〜85% | ✗ |
| 5-4 | 関節点(そのマスを通らないと先へ行けないマス) | 30.8% | 10〜20% | ✗ |
| 5-4 | 1本切ると盤面が分かれる接続 | 30.2% | 10〜20% | ✗ |
| 5-5 | 1回の移動で一度も選べない(サイコロ1個) | 10.5% | 5%以下 | ✗ |
| 5-5 | 駅から1個のサイコロで止まれる場所(中央値) | 25 | 25〜35 | ✓ |
| 5-6 | 分岐点のうち駅マスの割合 | 68.3% | 55〜65% | ✗ |
| 5-6 | 駅マスが分岐点になる割合 | 36.8% | 25〜35% | ✗ |
| 5-6 | 色マスが分岐点になる割合 | 8.6% | 10〜20% | ✗ |
| 5-6 | 分岐点から2マス以内に駅がある割合 | 100.0% | 95%以上 | ✓ |
| 5-6 | 行き止まりの先端が駅である割合 | 100.0% | 95%以上 | ✓ |
| 5-6 | 行き止まりの枝の長さ(中央値) | 3 | 1〜2 | ✗ |
| 6 | 分岐の先がすぐ駅である割合 | 20.8% | 45〜55% | ✗ |
| 6 | 青と赤のどちらへ行くかを選ばせる分岐 | 24.4% | 5〜15% | ✗ |
| 6 | 分岐の直後の赤の出やすさ(全マスの赤の割合との比) | 1.252 | 1未満 | ✗ |
| 7 | 駅に止まる確率(サイコロ1個) | 35.6% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ2個) | 37.2% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ3個) | 37.5% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ4個) | 38.1% | 40〜50% | ✗ |
| 7 | 駅に止まる確率(サイコロ5個) | 38.1% | 40〜50% | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ1個) | 21.2% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ2個) | 20.3% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ3個) | 20.3% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ4個) | 20.4% | 20%以下 | ✗ |
| 7 | マイナスマスに止まる確率(サイコロ5個) | 20.4% | 20%以下 | ✗ |
| 7 | 危ない駅(サイコロ1個でマイナスに止まる確率3割超) | 14.8% | 5%以上 | ✓ |
| 7 | 安全な駅(サイコロ1個でマイナスに止まる確率1割未満) | 11.1% | 5%以上 | ✓ |

