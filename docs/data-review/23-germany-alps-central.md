# 照合の結果: 23 ドイツ・スイス・オーストリア・リヒテンシュタイン・中欧の駅

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。

- 対象: 追加した12駅の物件53件(`src/board/properties.ts`)、解説・歴史・人口 各12件とクイズ36問(`src/board/station-info.ts`)
- 照合: 下書きとは別の AI(2つのサブエージェントが6駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-21)。クイズは、正解が記事で確かめられるか、問題文の事実が記事にあるか、不正解の選択肢が正解にもなりえないか(正解がちょうど1つか)を見た。人口は、記事の市の人口と ±10% 以内かを見た。
- 結果: 125項目のうち一致105件、一致しない20件(食い違い20件、出典が開けない0件)

一致しなかった20件は、照合した AI が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 追加した駅と選んだ理由

この地域の駅は、もとの9駅(ベルリン、フランクフルト、ミュンヘン、チューリッヒ、ウィーン、プラハ、ブラチスラバ、ブダペスト、ワルシャワ)に12駅を足して21駅になった。盤面全体は68駅。リヒテンシュタインは国の一覧(`src/board/countries.ts`)にも足した。

| 駅 | 国 | 選んだ理由 |
|---|---|---|
| ハンブルク | ドイツ | 人口がドイツで2番目。ドイツ最大の港、ハンザ同盟の都市。北欧(コペンハーゲン)への入口 |
| ケルン | ドイツ | 人口がドイツで4番目。ローマの植民市に始まる。ケルン大聖堂、オーデコロン。ベネルクスからドイツへの入口 |
| シュトゥットガルト | ドイツ | 自動車産業の中心(メルセデス・ベンツ、ポルシェ、ボッシュ)。ヴュルテンベルク王国の都 |
| ドレスデン | ドイツ | ザクセンの都。マイセン磁器、1945年の爆撃と聖母教会の再建。ベルリン–プラハの路線の途中 |
| ジュネーヴ | スイス | 国際機関(国連のヨーロッパ本部、赤十字国際委員会)、高級時計。フランス(リヨン)からスイスへの入口 |
| ベルン | スイス | スイスの連邦都市(連邦議会と連邦政府)。旧市街は世界遺産、アインシュタイン |
| ファドゥーツ | リヒテンシュタイン | リヒテンシュタインの首都(この地域の国のうち、駅がなかった唯一の国) |
| インスブルック | オーストリア | チロルの中心。冬季オリンピックを2回開いた。アルプスを東西に越える路線の途中 |
| ザルツブルク | オーストリア | モーツァルトの生地、ザルツブルク音楽祭。ミュンヘン–ウィーンの路線の途中 |
| ブルノ | チェコ | 人口がチェコで2番目。メンデルの遺伝の実験、トゥーゲントハット邸。プラハ–ウィーンの路線の途中 |
| クラクフ | ポーランド | 人口がポーランドで2番目。1596年までの首都。ヴァヴェル城、ヴィエリチカ岩塩坑 |
| グダニスク | ポーランド | バルト海の港。第二次世界大戦の始まりの地、「連帯」の生まれた造船所、琥珀 |

## 路線の変更

- ベルリン–プラハを、ドレスデン経由(ベルリン–ドレスデン、ドレスデン–プラハ)に替えた。
- プラハ–ウィーンを、ブルノ経由(プラハ–ブルノ、ブルノ–ウィーン)に替えた。
- ミュンヘン–ウィーンを、ザルツブルク経由(ミュンヘン–ザルツブルク、ザルツブルク–ウィーン)に替えた。
- アムステルダム–ベルリンを、アムステルダム–ケルン、ケルン–ハンブルク、ハンブルク–ベルリンに替えた。
- ベルリン–コペンハーゲンを、ハンブルク–コペンハーゲン(ユトランド半島回り)に替えた。
- フランクフルト–ミュンヘンを、シュトゥットガルト経由(フランクフルト–シュトゥットガルト、シュトゥットガルト–ミュンヘン)に替えた。
- フランクフルト–チューリッヒをやめた(フランクフルトからはストラスブール経由でチューリッヒへ行ける)。
- ミュンヘン–チューリッヒを、ファドゥーツ・インスブルック経由(チューリッヒ–ファドゥーツ、ファドゥーツ–インスブルック、インスブルック–ミュンヘン)に替えた。ファドゥーツ–インスブルックは、アールベルクのトンネルでアルプスを越える区間。
- 新しい路線: ブリュッセル–ケルン、ケルン–フランクフルト、リヨン–ジュネーヴ、ジュネーヴ–ベルン、ベルン–チューリッヒ、インスブルック–ザルツブルク、ワルシャワ–グダニスク、ワルシャワ–クラクフ、クラクフ–ブルノ。
- 距離の目安(130kmに1マス)は変えていない。総マス数は283(駅68、プラス97・マイナス75・カード43)。テストの目安は「駅約68、総マス数約270(250〜290)」にした(下の ★)。
- カード売り場をハンブルクとジュネーヴに足した(合わせて12駅)。自然地理ラベルにオーデル川を足した。
- 承認済みのランダムイベントが参照する区間(チューリッヒ–ミラノ、ウィーン–リュブリャナ、ドナウ川流域の駅)は変えていない。

## 食い違い(20件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。

| 確認 | 駅 | 項目 | 記事の記述(要旨) | 反映した内容 |
|---|---|---|---|---|
| | geneva | 物件「大噴水」とクイズ(ジェ・ドー) | Jet d'Eau: "jetted to an altitude of 150 metres" | 140m を 150m に直した |
| | geneva | 物件「エスカラードの菓子店」 | L'Escalade: 大鍋はマジパンの野菜などを詰めたチョコレート製で、割る。食べるとは書いていない | 「マジパンの野菜などを詰めたチョコレートの大鍋を割る」に直した |
| | dresden | 物件「ゼンパー・オーパー」 | Semperoper: "originally built by the architect Gottfried Semper in 1841"。ゼンパーの名で呼ばれるとは書いていない | 「最初の建物は建築家ゴットフリート・ゼンパーの設計で、1841年に建てられた」に直した |
| | bern | 物件「ベルナー・プラッテの食堂」 | Berner Platte: "various meat and sausage varieties such as smoked pork and beef"。ハムはない | 「ハム」を「燻製の豚肉」に直した |
| | vaduz | 物件「ケーゼクネップフレの食堂」 | Liechtenstein cuisine: "Kasknopfl – small dumplings topped with cheese or onions"。国民食とはどの記事にも書いていない | 「小さな団子にチーズや玉ねぎをのせた、リヒテンシュタインの料理」に直した |
| | innsbruck | 解説 | "the capital of the Austrian state of Tyrol"。「オーストリア西部」とは書いていない | 「オーストリアのチロル州の州都。アルプスに囲まれた、イン川のほとりにある」に直した |
| | salzburg | 解説 | "Capital of the state of Salzburg"、"lies on the Salzach River"。「中部」とは書いていない | 「オーストリアのザルツブルク州の州都で、ザルツァッハ川のほとりにある」に直した |
| | brno | 物件「ビール醸造所」 | Starobrno Brewery: "built as a successor of the brewery founded in 1325"。1872年は新しい醸造所の建設が始まった年 | 「1325年に創業した醸造所を受け継ぐ、ブルノのビールの醸造所」に直した |
| | brno | 物件「見本市会場」 | "Since 1958 … internationally known through the International Engineering Fair"。毎年とは書いていない | 「1958年から開かれている国際機械見本市で知られる」に直した |
| | cologne | 物件「オーデコロンの店」 | 1709年はファリナの兄の会社の創業年。ファリナ本人は自分の香水を Eau de Cologne と名付けた | 「1709年からケルンで作られている香水。イタリア出身の調香師ヨハン・マリア・ファリナが名付けた」に直した |
| | cologne | 物件「チョコレート博物館」 | 記事は "on the Rheinau peninsula"。ライン川のほとりとは書いていない | 「ケルンのラインアウ半島にある」に直した |
| | stuttgart | 解説 | 「ドイツ南西部」は記事に書いていない | 「ドイツのバーデン=ヴュルテンベルク州の州都」に直した |
| | stuttgart | 物件「自動車部品の工場」 | ゲルリンゲンがシュトゥットガルト近郊だという記述はない。"founded in Stuttgart in 1886" | 「1886年にシュトゥットガルトで創業したボッシュは、世界最大の自動車部品メーカー」に直した |
| | geneva | 物件「時計の工房」 | パテック・フィリップの本社はジュネーヴ州のプラン=レ=ズアトで、市内ではない | 「パテック・フィリップやロレックスなどの会社がある」に直した |
| | geneva | 歴史 | 1863年の設立は確かめられるが、設立の場所は書いていない。ジュネーヴ公益協会が設立の会合を開いた | 「1863年、ジュネーヴの市民らが赤十字国際委員会を設立した」に直した |
| | bern | 物件「アインシュタイン・ハウス」 | 「特殊」相対性理論とは書いていない。居住は1903〜1905年 | 「1905年に相対性理論などの論文を書いたころ(1903〜1905年)に住んでいた家」に直した |
| | vaduz | 物件「工具メーカーの工場」 | 記事は "Power tools …"。「建設用」とは書いていない | 「電動工具で知られる」に直した |
| | gdansk | 物件「港のクレーン」 | れんがの2つの塔の間に木造のクレーンがあり、全体が木造ではない。完成は1444年 | 「1444年に完成した港のクレーンで、れんがの2つの塔の間に木造のクレーンがある」に直した |
| | gdansk | 物件「ゴールドヴァッサーの酒場」 | 記事は "flakes of 23 karat gold"(金箔ではない)。グダニスクでの製造は1598年から2009年まで | 「金の小片を浮かべた…1598年から2009年までグダニスクで作られた」に直した |

(ジェ・ドーの物件とクイズを別々に数えて20件。照合の AI が「一致だが注意」とした項目のうち、記事と合わない・記事に書かれていないものは、手順のとおり食い違いに数え直した)

## 一致だが、照合の AI の注意を受けてデータを変えたもの

| 確認 | 駅 | 項目 | 照合の AI の注意 | 反映した内容 |
|---|---|---|---|---|
| | cologne | 人口 | 記事は 1,025,523(±10%以内) | 108万を103万に直した |
| | stuttgart | 人口 | 記事は約61万(±10%以内) | 63万を61万に直した |
| | stuttgart | 物件「テレビ塔」 | 記事は "the world's first telecommunications tower constructed from reinforced concrete"。今の語順だとテレビ塔として世界初とも読める | 「世界初の鉄筋コンクリート造りのテレビ塔」の語順に直した |
| | salzburg | 物件「ザルツブルガー・ノッケルン」 | 記事は "spooned … to form 3 peaks" | 「メレンゲで3つの峰の形を作って焼いた」に直した |
| | salzburg | 物件「モーツァルトクーゲル」 | 記事は "pistachio, marzipan, and nougat" | 「ピスタチオ、マジパン、ヌガーをチョコレートで包んだ」に直した |
| | gdansk | 歴史 | Gdańsk の記事は "one of the first events of World War II"、Battle of Westerplatte は "marking the start of World War II in Europe" | 「ヨーロッパでの第二次世界大戦が始まった」に直した |

## 一致したが、照合の AI が添えた注意(データは変えていない)

- stuttgart: ヴュルテンベルク王国は、Kingdom of Württemberg の記事では1806〜1918年、Stuttgart の記事では1805〜1918年。王国の記事に合わせて1806年のままにした。
- bern: トブラローネの1908年は、レシピが作られた年(Tobler の工場はベルン)。
- geneva: 「国連のヨーロッパ本部」は Geneva の記事の "the European headquarters of the United Nations" で確かめた。
- vaduz: 「ライン川の東岸」は、Liechtenstein の "The Rhine forms the entire western border" から導いた。
- innsbruck: 記事「Speckknödel」はない。Knödel と Austrian cuisine の記事で確かめた。
- krakow: 「1596年まで首都」は Kraków の記事の "official capital of Poland until 1596" で確かめた。

## ★ 人に決めてほしいこと

- **総マス数の目安**: 駅68で総マス数283。「約40駅で約200、約300駅で約800」を駅の数に比例させると約265で、それより約2割多い区間が残っている(22 のときも目安より多かった)。テストの範囲は250〜290にした。目安をこの数に合わせるか、区間をさらに減らすか、距離の目安(130km)を粗くするかを決めてほしい。
- **アルプスの大雪**: 新しいアルプス越えの区間(ファドゥーツ–インスブルック、アールベルク)を、承認済みのイベント「アルプスの大雪」の対象に足すかどうか。今は足していない。

## 使った記事

- hamburg: Hamburg / Fischbrötchen / Franzbrötchen / Speicherstadt / Elbphilharmonie / Port of Hamburg / Hanseatic League / Elbe
- cologne: Cologne / Kölsch (beer) / Eau de Cologne / Johann Maria Farina / Imhoff-Schokoladenmuseum / Gamescom / Cologne Cathedral / Hungary Water
- stuttgart: Stuttgart / Maultasche / Fernsehturm Stuttgart / Mercedes-Benz Museum / Robert Bosch GmbH / Kingdom of Württemberg / Porsche
- dresden: Dresden / Stollen / Meissen porcelain / Semperoper / Dresden Frauenkirche / Bombing of Dresden in World War II / Elbe
- geneva: Geneva / L'Escalade / Jet d'Eau / Patek Philippe / Rolex / United Nations Office at Geneva / International Committee of the Red Cross / Lake Geneva
- bern: Bern / Berner Platte / Einsteinhaus / Toblerone / Zytglogge / Old City of Bern
- vaduz: Vaduz / Liechtenstein / Liechtenstein cuisine / Käsespätzle / Kunstmuseum Liechtenstein / Vaduz Castle / Hilti / Schaan
- innsbruck: Innsbruck / Knödel / Austrian cuisine / Swarovski / Bergisel Ski Jump / Goldenes Dachl / Tyrol (federal state) / Inn (river)
- salzburg: Salzburg / Salzburger Nockerl / Mozartkugel / Mozart's birthplace / Salzburg Festival / Hohensalzburg Fortress
- brno: Brno / Starobrno Brewery / Gregor Mendel / Brno Exhibition Centre / Villa Tugendhat
- krakow: Kraków / Obwarzanek krakowski / Pierogi / Kraków Cloth Hall / Wieliczka Salt Mine / Wawel Castle
- gdansk: Gdańsk / Danziger Goldwasser / Amber / Neptune's Fountain, Gdańsk / Gdańsk Crane / Gdańsk Shipyard / Solidarity (Polish trade union) / Battle of Westerplatte
