# 照合の結果: 格子の盤面 15 北欧・バルト三国の新しい駅の解説

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。課題は `.scratch/europe-map-grid/issues/15-info-nordic-baltic.md`。

- 対象: 課題09で足した31駅の解説93項目(人口・一言の解説・歴史上の出来事。`src/board/station-info.ts`)。国名は駅の国コードから出す。クイズは別の作業(`.scratch/quiz-rework/`)で作るので、この31駅は持たない。
- 照合: 下書きとは別の AI(3つのサブエージェントが9〜11駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-29)。人口は、記事の市(自治体)の人口と ±10% 以内かを見た。課題14と同じく、文の一部でも記事にないもの、その年の称号、記事どうしで年が食い違うもの、記事が含みを持たせているのに言い切っているもの、方角や位置の言い方も食い違いに数えるよう頼んだ。
- 結果: 一致65件、一致しない28件(食い違い28件、出典が開けない0件)。28件のうち2件(jonkoping の人口・kuopio の歴史)と、almhult の歴史の直しは、照合のあとのコードレビューで見つかった

一致しなかった28件は、照合した AI(またはレビュー)が出した直す案を下書きに反映し、人が28件とも確認した(2026-11-29)。

## 食い違い(28件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。28件のうち11件は、「北部」「東岸」などの方角や位置の言い方が記事と違うもの。

| 確認 | 駅 | 項目 | 記事の記述 | 反映した内容 |
|---|---|---|---|---|
|✓| esbjerg | 一言の解説 | "on the west coast of the Jutland peninsula in southwestern Denmark" / "Esbjerg is the main town for Denmark's oil and offshore activities" | 「デンマーク南西部、ユトランド半島の西岸にある北海の港町。デンマークの石油・海洋開発の拠点」に直した |
|✓| kalundborg | 一言の解説 | "situated on the northwestern coast of the largest Danish island, Zealand" | 「西岸」を「北西岸」に直した |
|✓| kalundborg | 歴史上の出来事 | Kalundborg: "is said to have been built by Absalon's brother, Esbern Snare" / Church of Our Lady: "constructed no earlier than 1170" "its architecture indicates the early part of the 13th century"(年代が記事どうしで合わず、建てた人も「とされる」止まり) | 「13世紀の初めごろ、5つの塔を持つ聖母教会が建てられたとみられる」に直した(レビューの指摘で、推測になる「12世紀の終わり」と建てた人の名前を消した) |
|✓| vejle | 一言の解説 | "in the southeast of the Jutland Peninsula at the head of Vejle Fjord" | 「東岸」を「南東部」に直した |
|✓| stavanger | 歴史上の出来事 | Ekofisk: "about 320 km (200 mi) southwest of Stavanger"(「近く」とは言えない) | 「近くの北海」を「ノルウェー沖の北海」に直した |
|✓| alesund | 人口 | Ålesund Municipality: "a population of 58,509"(2024年)。町は 55,684 | 67,000 を 58,000 に直した |
|✓| lillehammer | 一言の解説 | "Lillehammer is a municipality in Innlandet, Norway." "at the northern end of lake Mjøsa."(「南部」は記事にない) | 「ノルウェー南部」を「ノルウェーのインランデット県」に直した |
|✓| roros | 一言の解説 | Røros (town): "Place in Central Norway"。「山あい」は記事になく、Røros Municipality は高原にあると書く | 「山あいの町」を「高原の町」に直した |
|✓| bodo | 歴史上の出来事 | Actions in Nordland: "420 of the town's 760 buildings were destroyed"(「焼けた」とは書かれていない) | 「町の大部分が焼けた」を「町の建物の半分以上が壊された」に直した |
|✓| jonkoping | 歴史上の出来事 | Johan Edvard Lundström: "In 1845 Lundström started to experiment with safety matches in a small workshop" / "started a large-scale match industry in Jönköping … around 1847"(1845年は工場ではなく作業場) | 「1845年にマッチ作りが始まり、のちに安全マッチで知られるマッチ産業の町になった」に直した |
|✓| almhult | 一言の解説・歴史上の出来事 | Älmhult: "It was in Älmhult that the first IKEA store was built." IKEA は1943年に創業("in Sweden" とだけある)。「南部」も記事にない。「事業の中心地」と「1958年」は引用で支えられない(レビューで指摘) | 解説を「スウェーデンのスモーランド地方の小さな町」に、歴史を「家具会社イケアの最初の店が、この町に建てられた」に直した |
|✓| gavle | 一言の解説 | Gävle: "situated by the Baltic Sea near the mouth of the river Dalälven"(「東部」は記事にない) | 「スウェーデン東部、ボスニア湾に面した」を「スウェーデンの、バルト海(ボスニア湾)に面した」に直した |
|✓| gavle | 歴史上の出来事 | Gävle goat: "In 2022 it was moved a few blocks north to Rådhusesplanaden"(いつも同じ広場ではない) | 「町の広場に」を「町の中心に」に直した |
|✓| mora | 一言の解説 | Mora: "between the northern shore of lake Siljan and the southern shore of lake Orsasjön" / "dalahäst … is produced in the village Nusnäs just outside Mora." | 「シリヤン湖の北岸の町。近くのヌスネース村で木彫りのダーラナホースが作られている」に直した |
|✓| mora | 歴史上の出来事 | Vasaloppet: "the first race was held on 19 March 1922" / "ends in the town of Mora"(1922年からずっとゴールだったとは書かれていない) | 「1922年に始まった…ヴァーサロペットは、この町がゴールになっている」に直した |
|✓| sundsvall | 人口 | "As of 2023, the city has a population of 70,918" | 58,000 を 71,000 に直した |
|✓| sundsvall | 一言の解説 | "It has a port by the Gulf of Bothnia, and is located 395 km north of Stockholm."(「北部」は記事にない) | 「スウェーデン北部」を「ストックホルムの北にある」に直した |
|✓| lulea | 一言の解説 | "a city on the coast of northern Sweden"(ボスニア湾の「奥」とは書かれていない) | 「ボスニア湾の奥にある」を「ボスニア湾に面した」に直した |
|✓| kuopio | 一言の解説 | "one of the main centres of Eastern Finland" / "almost completely surrounded by lake Kallavesi"(「中東部」は記事にない) | 「フィンランド東部、カッラヴェシ湖にほぼ囲まれた都市」に直した |
|✓| jonkoping | 人口 | 100,000 は urban area(103,032)とだけ一致。市は 112,766、自治体は 144,699(照合では一致、レビューで指摘) | 100,000 を市の 113,000 に直した |
|✓| kuopio | 歴史上の出来事 | Kuopio: 1775年のグスタフ3世は "ordered the city's formal establishment"(「町を築いた」より弱い。レビューで指摘) | 「町を築いた」を「命令で、町が正式に置かれた」に直した |
|✓| vaasa | 一言の解説 | "The population consists of 62% Finnish speakers, 23% Swedish speakers"(「多い」とは言えない) | 「スウェーデン語を話す住民が多い」を「住民のおよそ4分の1がスウェーデン語を話す」に直した |
|✓| tornio | 一言の解説 | "Town in Lapland, Finland."(「北西部」は記事にない) | 「フィンランド北西部」を「フィンランドのラッピ(ラップランド)地方」に直した |
|✓| klaipeda | 一言の解説 | "the only major seaport in the country" | 「ただ1つの港町」を「ただ1つの大きな港をもつ町」に直した |
|✓| klaipeda | 歴史上の出来事 | "The Teutonic Knights built a castle … and named it Memelburg."(下書きはリヴォニア騎士団。史実で築いたのは、ドイツ騎士団の支部のリヴォニア騎士団とされる。記事の書き方に合わせた) | 「リヴォニア騎士団」を「ドイツ騎士団」に直した |
|✓| liepaja | 歴史上の出来事 | Karosta: "originally constructed in 1890–1906" / Liepāja: "early in the twentieth century"(記事どうしで年が違う) | 「1890年代」を「19世紀末から20世紀初めにかけて」に直した |
|✓| siauliai | 人口 | "with a population of 112,581 in 2024."(2021年の国勢調査は 100,653) | 100,000 を 113,000 に直した |
|✓| siauliai | 歴史上の出来事 | Battle of Saule: "The exact location where the battle took place is unknown." 相手は "Samogitians and Semigallians" | 「近くの」を消し、「ジェマイティア人とゼムガレ人が…破った。町の名はこの戦いの記録に初めて出てくる」に直した |

## 出典が開けない項目

なし。下書きが挙げた記事名のうち、次は曖昧さ回避のページや記事がないものだったが、照合した AI が正しい記事で確かめた(下の「照合に使った記事」は正しい記事名にしてある)。

- roros: Røros(曖昧さ回避)→ Røros (town)・Røros Municipality
- bodo: Bodø は市の記事で、1940年の爆撃の記述がない → Bodø (town)・Actions in Nordland
- jonkoping: Jönköpings Tändsticksfabrik(記事がない)→ Johan Edvard Lundström

## 一致としたが、見ておくとよい項目

照合した AI が一致に数えたもの。直さなくてよいが、気になれば決めてほしい。

- almhult(人口): 10,000 は記事の基本情報の欄(11,003、2020年)と一致。本文の 17,950(2024年)は自治体の数とみられる。
- tromso(歴史上の出来事): Tromsø から飛び立ったことは Roald Amundsen の記事になく、Latham 47 の記事("On 18 June the aircraft left Tromsø")で確かめた。

## 追加: トースハウン(課題11で盤面全体に足した駅)

トースハウン(torshavn、フェロー諸島)は課題11で盤面全体に足した駅で、地域の課題12〜16のどれにも入っていなかった。管轄のデンマークを含むこの課題で解説を作り、下書きとは別の AI が照合した(2026-11-29)。3項目のうち一致2件、食い違い1件(出典が開けない0件)。直す案を下書きにもう反映してある。人は「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。

| 確認 | 駅 | 項目 | 記事の記述 | 反映した内容 |
|---|---|---|---|---|
| | torshavn | 歴史上の出来事 | Tórshavn: "established their parliament on the Tinganes peninsula in AD 850"(825年説も紹介)/ Tinganes: "in 825" / Løgting: "the Løgting's foundation is not historically documented"。議会は "moved from Tinganes to the town square, Vaglið, in 1856" | 「岬で…開かれてきたとされる」を「半島で、フェロー諸島の議会(ティング)が開かれるようになったとされる」に直した(今も開かれているようには読めないようにした) |

- 人口 23,000 は自治体(Tórshavn Municipality)の約 23,242(2024年)と一致。町だけなら 14,223。
- 照合に使った記事: Tórshavn; Tinganes; Løgting; Tórshavn Municipality

## 照合に使った記事

| 駅 | 記事 |
|---|---|
| aalborg | Aalborg; Aalborg University |
| esbjerg | Esbjerg |
| kalundborg | Kalundborg; Church of Our Lady, Kalundborg |
| vejle | Vejle; Jelling stones |
| stavanger | Stavanger; Ekofisk oil field |
| alesund | Ålesund; Ålesund Municipality; Ålesund Fire |
| lillehammer | Lillehammer |
| roros | Røros (town); Røros Municipality; Røros Copper Works |
| bodo | Bodø; Bodø (town); Actions in Nordland |
| narvik | Narvik; Battles of Narvik |
| tromso | Tromsø; Roald Amundsen; Latham 47 |
| malmo | Malmö; Øresund Bridge |
| linkoping | Linköping; Battle of Stångebro; Saab AB |
| jonkoping | Jönköping; Johan Edvard Lundström |
| almhult | Älmhult; IKEA |
| gavle | Gävle; Gävle goat; Gulf of Bothnia |
| mora | Mora, Sweden; Vasaloppet; Dala horse |
| sundsvall | Sundsvall; Gulf of Bothnia |
| ostersund | Östersund |
| lulea | Luleå; Gammelstad Church Town; Gulf of Bothnia |
| oulu | Oulu |
| kuopio | Kuopio |
| jyvaskyla | Jyväskylä |
| vaasa | Vaasa |
| joensuu | Joensuu |
| tornio | Tornio |
| narva | Narva; Battle of Narva (1700) |
| daugavpils | Daugavpils; Mark Rothko |
| liepaja | Liepāja; Karosta |
| klaipeda | Klaipėda |
| siauliai | Šiauliai; Battle of Saule; Hill of Crosses |
