# 照合の結果: 17 ランダムイベント

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。

- 対象: ランダムイベント8種の説明(`description`)と学べる内容(`lesson`)、起きる月、対象の駅の地理(`src/board/events.ts`)
- 照合: 下書きとは別の AI(サブエージェント)が、英語版 Wikipedia の出典記事16本を開いて照合した(2026-11-18)。出典が開けない記事はなかった。
- 結果: 一致4種(アルプスの大雪、バルト海の結氷、バラの谷の花摘み、北欧の白夜)と、ドナウ川の対象の4駅。食い違い4種。

## 照合に使った記事

出典はデータに持たない([手順](../data-workflow.md))ので、照合に使った英語版 Wikipedia の記事をここに残す。

| イベント | 記事 |
|---|---|
| アルプスの大雪 | Simplon_Pass, Gotthard_Base_Tunnel |
| バルト海の結氷 | Baltic_Sea, Icebreaker |
| 北大西洋の冬の嵐 | European_windstorm |
| ドナウ川の増水 | Danube, 2002_European_floods, 2013_European_floods |
| バラの谷の花摘み | Rose_Valley,_Bulgaria |
| 黒土地帯の豊作 | Chernozem, Agriculture_in_Ukraine, Winter_wheat |
| 地中海の夏のバカンス | Mediterranean_climate。説明の文は Tourism_in_Italy, Tourism_in_Malta, Tourism_in_Greece, Tourism_in_Spain, Mediterranean_Sea。対象の駅は各都市の記事 |
| 北欧の白夜 | Midnight_sun, White_Nights_Festival, Midsummer |

食い違いのうち、説明の文は照合した AI の直す案を下書きに反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。
対象の駅や起きる月は、チケット16で承認された一覧そのものなので、反映せずに「人が決めること」に挙げた。

## 食い違い(4種)

| 確認 | イベント | 項目 | 記事の記述(要旨) | 反映した内容 |
|---|---|---|---|---|
| | 北大西洋の冬の嵐 | 学べる内容 | 「偏西風に乗った」の記述がない(European_windstorm は Polar jet stream の変化に触れるだけ)。"most frequent between October and March, with peak intensity in the winter months" | 「北大西洋で発達した低気圧が、10月から3月を中心に北西ヨーロッパへ強い風をもたらす。嵐は真冬に最も強くなる。」 |
| | ドナウ川の増水 | 学べる内容 | 2002年・2013年の洪水は、どちらも大雨による("a week of intense rainfall"、"caused by heavy rainfall")。アルプスの雪解けの記述がない | 「アルプスの雪解けと大雨が重なると」を「大雨が続くと」に直し、4つの首都の名前を足した |
| | 黒土地帯の豊作 | 学べる内容 | 農地の約60%が黒土、主な穀物は冬小麦(Agriculture_in_Ukraine)。冬小麦は "harvested in the summer or early autumn of the next year"(Winter_wheat)。7〜8月はどの記事にもない | 「ウクライナの農地の約6割は肥えた黒土(チェルノーゼム)で、主な穀物は冬小麦。秋にまいた冬小麦は、次の年の夏に収穫する。」。出典に Winter_wheat を足した ★ |
| | 地中海の夏のバカンス | 学べる内容 | 夏の乾燥は合う("dry summers and wet winters")。「夏に観光客が集まる」は記事にない | 「地中海性気候は、夏に雨が少なく乾いて晴れが続き、冬に雨が多い。」(観光の文を消した) ★ |

## 人が決めること

| 決定 | イベント | 内容 |
|---|---|---|
| 外す(2026-11-18) | 地中海の夏のバカンス | イスタンブールはボスポラス海峡とマルマラ海に面していて、地中海の沿岸ではない。対象から外すか、「地中海とその周りの海」として残すか。(ローマは海岸から約25km 内陸だが、地中海性気候の都市としては合う) |
| 照合して一致、そのまま(2026-11-18) | 地中海の夏のバカンス | 起きたときの説明(`description`)の「地中海の海辺に観光客が集まっています」。観光の記事を探して照合した(下の「追加の照合」)。 |
| 外す(2026-11-18) | 地中海の夏のバカンス | ローマは中心部が海岸から約24km 内陸で、海辺の観光地としての記述が見つからなかった。説明の「地中海沿岸の駅」に合わない。対象から外すか、説明を「地中海に近い駅」に変えて残すか。 |
| 7月だけにする(2026-11-18) | 黒土地帯の豊作 | 起きる月(7〜8月)。収穫が7月後半に始まることは、Wikipedia 以外の出典(UkrAgroConsult "Traditionally, the winter wheat harvest begins in the second half of July" https://ukragroconsult.com/en/news/harvest-in-ukraine-may-start-with-significant-delays/)で確かめた。8月まで続くことの出典は見つからなかった(USDA の作物カレンダー https://ipad.fas.usda.gov/rssiws/al/crop_calendar/umb.aspx は開けなかった)。7〜8月のまま残すか、7月だけにするか。 |

## 追加の照合: 地中海の夏のバカンスの説明と対象の駅(2026-11-18)

下書きとは別の AI(サブエージェント)が、観光について書いた記事を探して照合した。

| 対象 | 結果 | 記事の記述 |
|---|---|---|
| 地中海の海辺に観光客が集まる | 一致 | Tourism_in_Italy "seaside tourism is widespread in coastal locations along the Mediterranean Sea"、"in summer, due to the favourable climate"。Tourism_in_Malta "stretched to capacity in the summer months of July and August"。Tourism_in_Greece "peak between May and September"。Tourism_in_Spain "The most popular Spanish mainland coasts are on its Mediterranean side"。Mediterranean_Sea "the beaches became places of longing for many Europeans and travellers." |
| マルセイユ | 一致 | "the eastern end of the Côte Bleue on the Mediterranean coast" |
| バルセロナ | 一致 | "facing the Mediterranean Sea" |
| ナポリ | 一致 | "one of the major Mediterranean port cities" |
| バレッタ | 一致 | "overlooking the Mediterranean" |
| アテネ | 一致 | "A significant coastal urban area in the Mediterranean" |
| ローマ | 食い違い | "the city centre is about 24 km (15 mi) inland from the Tyrrhenian Sea"、"the city territory extends to the shore, where the south-western district of Ostia is located." 海辺の観光地としての記述はない(人が決めること に挙げた) |
