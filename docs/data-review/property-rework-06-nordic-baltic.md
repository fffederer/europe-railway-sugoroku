# 照合の結果: 物件の作り直し 06 北欧・バルト三国

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。ルールは `docs/EUsugoroku_property_rules.md`。

- 対象: 格子の盤面の50駅(デンマーク7・ノルウェー10・スウェーデン13・フィンランド10・エストニア3・ラトビア3・リトアニア4)の物件 200 行(同一物件をまとめた行。物件は274件)。照合したのは物件の題材と解説(価格・収益率・知名度・根拠の値はゲームの調整値で、照合の対象外)。
- 照合: 下書きとは別の AI(3つのサブエージェントが国ごとに担当)が、英語版 Wikipedia の記事の本文を開いて照合した(2026-12-04)。直した59行は、別のサブエージェントがもう一度照合した(2026-12-05)。
- 結果: 1回目は208行を照合に出し、一致148、食い違い58、出典が開けない1(デンマーク・ノルウェーの担当は68行を67行と数えたので、合計は207)。2回目(59行)は一致49、食い違い10(10行とも直す案のとおりに直した)。照合のあとに3行を消し、コードレビューの指摘で6行を消して1行を足し、いまは200行(下の「コードレビューで直したこと」)。
- 下書き前に記事がないとわかった題材(Brunsviger・Archipelago bread・Bergen Fish Market・Kukkolankoski・Rūta・SantaPark など13件)は、記事のある題材に替えるか、町の記事で確かめられる解説にしてから照合に出した。
- 下書き(記事名つき)は `.scratch/property-rework/drafts/06-*.txt`、言語版の数は `06-editions.tsv`、表への書き込みは `scripts/property-prices/draft.ts`。
- コペンハーゲン・ストックホルムは8件に決めきれず、候補を [property-rework-06-candidates.md](property-rework-06-candidates.md) に置いた。2026-12-05 に利用者が8件を選んだ。

2026-12-15 に利用者が一覧の表のすべての行を確認した(表の「確認」の ✓)。

食い違いと出典が開けない項目は、照合した AI の直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、表を直してからこの一覧に書く。

## 追加: トースハウン(2026-12-08)

トースハウン(torshavn、フェロー諸島)は、europe-map-grid 課題11で盤面全体(`europe`)にだけ足した駅で、地域ごとの駅の一覧(課題03〜07の対象)に入っておらず、物件が漏れていた。4行・5件を足した。下書きとは別の AI が照合し、4行とも一致(食い違い0、出典が開けない0)。価格・収益率・知名度はほかの駅に合わせた調整値。

- 下書き: `.scratch/property-rework/drafts/06-faroe.txt`
- 照合に使った記事: Skerpikjøt; Faroe Islands; Economy of the Faroe Islands; Tórshavn; Tinganes

## 特に確かめてほしい項目

照合の AI の直す案をそのまま使わず、物件を替えたり消したり、駅の件数を変えたりした行。

| 確認 | 駅 | 変えたこと | 理由 |
|---|---|---|---|
| ✓ | gothenburg | フェスケシェルカの魚屋(水産×2)→ フェスケシェルカの魚料理店(食品×1)。SKF の本社を消し、8件 → 5件の駅にした | 記事 Feskekôrka は「もとは魚市場で、いまは料理店が1軒入るだけ」。8件を保つには知名度の低い物件を足すことになるため、5件にした(SKF は5件の中で価格がいちばん低い企業) |
| ✓ | jonkoping | ハスクバーナの本社 → 安全マッチの工場(8000万) | 記事 Husqvarna Group の本社はストックホルム。ヨンシェーピングとの結びつきは記事にチェーンの工場だけ。記事 Jönköping のマッチ産業(駅の解説の題材と同じ)に替えた |
| ✓ | gavle | サンドビックの本社 → サンドビックの製鉄所(記事 Sandviken) | 記事 Sandvik に本社の場所がない。記事 Sandviken に「イェーヴレの西約25km、1862年に製鉄所とともに築かれた町」とある。根拠の値は会社全体の売上高のまま |
| ✓ | vaasa | ワルチラの工場を消し、バルト海のニシンの漁を2件 → 3件 | 記事 Wärtsilä・Vaasa のどちらにも、ヴァーサの工場の記述がない |
| ✓ | kalundborg | ノボネシスの工場を消し、ステクト・フレスクの食堂を3件 → 4件 | 記事 Novozymes・Kalundborg のどちらにも、カロンボーの工場の記述がない |
| ✓ | kalundborg | ノボ ノルディスクの工場の記事を Novo Nordisk → Kalundborg に替えた | 記事 Novo (company) にカロンボーがない。記事 Kalundborg は「Novo」とだけ書くので、解説も「ノボ」にした(物件名はノボ ノルディスクのまま) |
| ✓ | vejle | レゴの本社・レゴランド・ビルンの解説から「ヴァイレの西」を消した | 記事 The Lego Group・Legoland Billund Resort にヴァイレの記述がない。ビルンはヴァイレの西約25kmの町で、駅に置いた(課題05のアッシジ・マラネッロと同じ扱い) |
| ✓ | aalborg | アクアビットの酒場(記事 Akvavit) | 記事の解説は一致。ただ記事には「オールボーのブランドはいまノルウェーのアルクスが造る」ともあり、町との結びつきは弱い |
| ✓ | alesund | クリップフィスクの店を消し、タラの漁を2件 → 4件(記事 Ålesund Municipality の紋章) | 下書きの段階で、記事 Clipfish(転送先 Dried and salted cod)と Ålesund にオーレスンと干しダラ・漁業の記述がないことがわかった |
| ✓ | odense | ブランスヴィガーの菓子店(3件)を消し、アルバニの酒場(2件)とオーデンセ宮殿(1件)を足した | 下書きの段階で、記事 Brunsviger がないことがわかった。**利用者の判断(2026-12-05): ブランスヴィガーの菓子店(3件)を戻し、アルバニの酒場とオーデンセ宮殿を消した** |
| ✓ | bergen | ベルゲンの魚市場を消し、サーモンの養殖場を2件 → 3件 | 下書きの段階で、魚市場の記事がなく、記事 Bergen にも記述がないことがわかった。**利用者の判断: ベルゲンの魚市場を戻し、サーモンの養殖場を2件にした** |
| ✓ | tornio | クッコランコスキのシロマス漁(3件)→ ラピン・クルタの酒場(3件、記事 Tornio) | 下書きの段階で、記事 Kukkolankoski がないことがわかった。**利用者の判断: クッコランコスキのシロマス漁(3件)を戻し、ラピン・クルタの酒場を消した** |
| ✓ | siauliai | ルータのチョコレート店 → 菓子の店(記事 Šiauliai の「菓子の生産の35%」) | 下書きの段階で、記事 Rūta がないことがわかった。**利用者の判断: ルータのチョコレート店(2件)を戻し、菓子の店を消した** |
| ✓ | jyvaskyla | 揚げたムイックの店 → ヴェンダスの店(記事 Coregonus albula) | 記事 Vendace は曖昧さ回避のページで、Coregonus albula に「揚げる」「ムイック」がない |

## 利用者の判断の反映(2026-12-05)

上の表の4駅で戻した題材と、候補から選ばれて足した物件の6行を、別の AI が照合した(一致2、食い違い4)。直す案を反映した。題材そのものを英語版の記事で確かめられない行が3つあり、利用者の判断で残した。

| 確認 | 駅 | 物件名 | 照合の結果 | いまの解説(記事) |
|---|---|---|---|---|
| ✓ | copenhagen | ノボ ノルディスクの本社 | 一致 | コペンハーゲンの中心から北西に約12kmのバウスヴェアに本社を置く、デンマークの製薬会社。(Bagsværd) |
| ✓ | stockholm | スポティファイの本社 | 一致 | 2006年にストックホルムで創業した、音楽配信のサービスの会社。(Spotify) |
| ✓ | odense | ブランスヴィガーの菓子店 | 食い違い: 「焼いた」が記事にない。**ブランスヴィガーとオーデンセ(フュン島)の結びつきは、どの英語版の記事でも確かめられない** | 表面に黒砂糖をのせた、デンマークの発酵生地のケーキで、誕生日に食べる人形の形のケーキの土台によく使われる。(Kagemand) |
| ✓ | bergen | ベルゲンの魚市場 | 食い違い: 記事 Bergen に魚市場がない。記事 Lerøy に "started selling fish and other seafood on the fish market of Bergen" がある(「港にある」はどの記事にもない) | 19世紀には漁師が魚や魚介を売っていた、ベルゲンの魚市場。(Lerøy) |
| ✓ | tornio | クッコランコスキのシロマス漁 | 解説は一致("At Kukkola is Kukkolaforsen, a rapids which is also a tourist attraction")。**題材のシロマス漁は、どの英語版の記事でも確かめられない** | トルニオの上流のトルネ川にある急流で、観光地にもなっている。(Torne (Finnish and Swedish river)) |
| ✓ | siauliai | ルータのチョコレート店 | 食い違い: 記事 Šiauliai に Rūta も1913年もない。曖昧さ回避のページ Rūta には "a Lithuanian chocolate brand existing since 2013" とだけある。**題材のルータは確かめられない**。1913年は消した | シャウレイは、ロシア帝国の時代に、リトアニアの菓子の生産の35%を担っていた。(Šiauliai) |

## 食い違い(1回目 58件)と出典が開けない(1件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。町との結びつきや位置(「〜の西」など)の付け足しの違いも含む。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | odense | オーデンセ動物園 | "opening in 1930" / "Funen's most popular tourist attraction"(2008年)(「主な動物園の1つ」はない) | 1930年に開園した、オーデンセの動物園で、2008年にはフュン島で最も人気のある観光地だった。 |
| ✓ | odense | アンデルセン博物館 | "the main museum which incorporates Andersen's birthplace"(隣接ではない) | オーデンセで生まれた童話作家アンデルセンの、生家とされる家を含む博物館。 |
| ✓ | aarhus | ライ麦パンの店 | "a very common form of rye bread from Denmark" / "the base for Danish open sandwich smørrebrød" | デンマークでとてもよく食べられる、ライ麦で作る茶色いパンで、スモーブローの土台にもなる。 |
| ✓ | aarhus | ヴェスタスの本社 | 記事 Vestas に本社の場所がない。Aarhus: "major Danish companies such as Vestas ... have their headquarters there" | オーフスに本社を置く、風力発電の風車のメーカー。(記事 Aarhus) |
| ✓ | kalundborg | ノボネシスの工場 | カロンボーの記述がない | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | kalundborg | ノボ ノルディスクの工場 | (Novo (company) へ転送)カロンボーの記述がない。Kalundborg: "Novo has extensive production facilities in Kalundborg with a total of more than 2,400 employees" | カロンボーには、ノボの大きな生産の施設があり、2400人を超える人が働く。(記事 Kalundborg) |
| ✓ | vejle | レゴランド・ビルン | "opened on 7 June 1968 in Billund"(ヴァイレの記述はない) | 1968年にビルンに開園した、最初のレゴランド。 |
| ✓ | vejle | レゴの本社 | "based in Billund"(ヴァイレの記述はない) | ビルンに本社を置く、組み立てブロックのおもちゃのメーカー。 |
| ✓ | oslo | ホルメンコーレンのジャンプ台 | "located at Holmenkollen in Oslo"(「北の丘」はない) | オスロのホルメンコーレンにある、1892年から大会が開かれてきたスキーのジャンプ台。 |
| ✓ | bergen | 干し鱈の店 | 記事 Stockfish にベルゲンがない。Bergen: "Stockfish was the main reason that the city became one of North Europe's largest centres for trade" | 干したタラ(ストックフィッシュ)の交易で、ベルゲンは北ヨーロッパの大きな商業の中心になった。(記事 Bergen) |
| ✓ | bergen | フィヨルドの遊覧船 | "the longest and deepest fjord in Norway. Located in Vestland county"(「ベルゲンの北」はない) | ノルウェー西部のヴェストラン県にある、ノルウェーで最も長く、最も深いフィヨルド。 |
| ✓ | trondheim | 旧市街の橋 | "constructed ... in 1681" / "reconstructed in 1861"(「赤い」はない) | 1681年に架けられ、1861年に建て直された、ニデルヴァ川に架かる橋。 |
| ✓ | lillehammer | ハフィエルのスキー場 | "in the Øyer Municipality" / "alpine skiing events (giant slalom and slalom) at the 1994 Winter Olympics" | エイエル市にあるスキー場で、1994年の冬季オリンピックのアルペンスキーの大回転と回転の会場。 |
| ✓ | roros | 銅山の跡 | "The mines operated from 1644 until 1977"(精錬はない) | 1644年から1977年まで、レーロスで銅を掘った鉱山会社の跡。 |
| ✓ | roros | レーロスの鉱山町 | (Røros (town) へ転送)"Røros was added to the UNESCO World Heritage Site list in 1980"(「周りの地域」はない) | 木造の建物が残る鉱山町で、1980年に世界遺産に登録された。 |
| ✓ | bodo | スクレイ(タラ)の漁 | (Atlantic cod へ転送)"spawns in March and April along the Norwegian coast, about 40% around the Lofoten archipelago"(「冬に」ではない) | バレンツ海にすむタラで、3月と4月にノルウェーの沿岸で産卵し、その約4割がロフォーテン諸島の周りで産卵する。 |
| ✓ | bodo | サルトストラウメン | "one of the strongest tidal currents in the world" / "about 10 km southeast of the town of Bodø" | ボードーの南東約10kmにある、世界有数の強い潮流が流れる海峡。 |
| ✓ | stockholm | スカンセン | "the oldest open-air museum and zoo in Sweden"(世界で最初ではない) | 1891年に開かれた、スウェーデンで最も古い野外博物館で、動物園もある。 |
| ✓ | stockholm | ヴァーサ号博物館 | 記事 Vasa Museum に1961年の引き揚げがない | 1628年の最初の航海で沈んだ軍艦ヴァーサ号を展示する、ストックホルムの博物館。 |
| ✓ | gothenburg | フェスケシェルカの魚屋 | "formerly housed an indoor fish market" / "a single occupant ... operating a restaurant business" | 物件を替えた(「特に確かめてほしい項目」)。ネオゴシックの教会に似た形の、もとはヨーテボリの屋内の魚市場だった建物で、いまは料理店が入る。 |
| ✓ | uppsala | ガムラ・ウプサラ | "a parish and a village outside Uppsala" / "dated to the 5th and 6th centuries"(「北」はない) | 5〜6世紀のものとされる大きな王の墳丘が残る、ウプサラの郊外の村。 |
| ✓ | kiruna | アビスコ | "roughly 200 km north of the Arctic Circle" / "ideal for viewing the aurora borealis"(キルナ市に属するとは書いていない) | スウェーデン北部の北極圏の村で、光害がなく、オーロラを見るのに向いている。 |
| ✓ | malmo | スペッケカーカの菓子店 | "eggs, potato starch flour and sugar is rolled slowly onto a skewer"(塔の形はない) | スコーネ地方の、卵とじゃがいものでんぷんと砂糖の生地を、回る串に巻きつけて焼く菓子。 |
| ✓ | jonkoping | ポルカグリスの店 | "invented in 1859 by Amalia Eriksson in the town of Gränna"(ヨンシェーピング市はない) | 1859年にグレンナの町で生まれた、赤と白の棒の飴。 |
| ✓ | jonkoping | ヴィシンスエー島 | "lies 30 kilometres north of the city Jönköping" | ヴェッテルン湖の南半分に浮かぶ、ヨンシェーピングの町の北30kmの島。 |
| ✓ | jonkoping | ハスクバーナの本社 | "Headquartered in Stockholm" | 物件を替えた(「特に確かめてほしい項目」) |
| ✓ | mora | モーラナイフの工房 | "originates from knives manufactured by the cutleries in Mora, Dalarna"(木の柄はない) | ダーラナ地方のモーラの刃物工房で作られたことから名がついた、小さな鞘付きのナイフ。 |
| ✓ | gavle | サンドビックの本社 | 本社の場所がない | 物件名を替えた(「特に確かめてほしい項目」) |
| ✓ | ostersund | オーレのスキー場 | "the major center for alpine skiing in Sweden" / E14 と鉄道が "connecting the larger towns Östersund and Trondheim" | エステルスンドとトロンハイムを結ぶ鉄道が通る、スウェーデンのアルペンスキーの中心地。 |
| ✓ | lulea | カリックス・ロイロムの店 | 出典が開けない(記事 Kalix löjrom がない)。Coregonus albula: "granted a PDO status in the Swedish Bothnian Bay archipelago (Kalix löjrom)" | スウェーデンのボスニア湾の群島でとれる、シロマスの仲間ヴェンダスの卵で、原産地名称保護を受けている。(記事 Coregonus albula) |
| ✓ | helsinki | ファッツェルの菓子店 | "founded by Karl Fazer in 1891, as a "French-Russian café" in central Helsinki" | 1891年にヘルシンキの中心にカフェとして始まった、フィンランドの食品の大きな会社。 |
| ✓ | helsinki | ヘルシンキ大聖堂 | "nickname "White Cathedral""、壁は明るい灰色 | 元老院広場に建つ、緑の丸屋根の大聖堂で、「白い大聖堂」と呼ばれる。 |
| ✓ | helsinki | コネの本社 | "headquartered in Espoo"(「ヘルシンキの西」はない) | フィンランドのエスポーに本社を置く、エレベーターとエスカレーターのメーカー。 |
| ✓ | helsinki | ノキアの本社 | "main headquarters are in Espoo, Finland, in the Helsinki metropolitan area" | ヘルシンキ都市圏のエスポーに本社を置く、通信機器の会社。 |
| ✓ | turku | ムーミンワールド | "on the island of Kailo next to the old town of Naantali"(トゥルクの記述はない) | フィンランド南西部のナーンタリの旧市街の隣の島にある、ムーミンの物語をもとにしたテーマパーク。 |
| ✓ | turku | トゥルク城 | "began at around the year 1280" / "the largest surviving medieval building in Finland"(河口ではない) | 1280年ごろにアウラ川の岸に築かれ始めた、フィンランドに残る最も大きい中世の建物。 |
| ✓ | turku | 群島のパンの店 | "baked with cultured milk, malt, bran, rye flour and syrup"(糖蜜ではない) | 麦芽やシロップを使った、やや甘いライ麦パン「サーリストライスレイパ」は、トゥルクの地方の伝統の食べ物。 |
| ✓ | oulu | トリポリーシの像 | "has become an iconic symbol of Oulu"(太ったはない) | オウルの市場広場に立つ警官の像で、オウルの象徴になっている。 |
| ✓ | jyvaskyla | アールトの建物 | "the family moved to ... Jyväskylä" / "In 1923, he returned to Jyväskylä, where he opened an architectural office" | 建築家アルヴァ・アールトはユヴァスキュラで学校に通い、1923年にこの町で建築事務所を開いた。 |
| ✓ | vaasa | ワルチラの工場 | ヴァーサの工場の記述がない | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | joensuu | カレリア・パイの店 | (Karelian pasty へ転送)"a thin rye crust with a filling of rice"(かゆ・焼いたはない) | ライ麦の薄い生地に米などを詰めた、カレリア地方に由来する料理。 |
| ✓ | joensuu | コリ国立公園 | "forested hills on the western shore of Lake Pielinen" / "inspired many painters and composers, such as Jean Sibelius"(国の景色とされるはない) | ピエリネン湖の西岸の森の丘からなる国立公園で、シベリウスなどの画家や作曲家に影響を与えた。 |
| ✓ | tallinn | マジパンの店 | "Lübeck and Tallinn have a proud tradition of marzipan manufacture"(生まれた町ではない) | タリンはリューベックと並んでマジパン作りの伝統を誇る町で、マジパンの博物館がある。 |
| ✓ | tallinn | 歌の祭典の会場 | "held every five years" / "current arched stage was built in 1959" | 5年ごとにエストニアの歌の祭典が開かれる、タリンの会場で、いまのアーチ形の舞台は1959年にできた。 |
| ✓ | tartu | キスする学生の像 | "The fountain was built in 1948 ... The sculpture was created in 1998"(傘はない) | タルトゥの市庁舎の前の広場にある、キスをする学生の像と噴水で、像は1998年に作られた。 |
| ✓ | riga | リガ・ブラック・バルサムの店 | "national drink of Latvia" / "24 natural ingredients, including 17 botanicals" / "filled in clay bottles" | 17種の植物など24の材料で造り、陶器の瓶に詰める、ラトビアの国民的な酒とされるバルサム。 |
| ✓ | riga | リガ歴史地区 | (Vecrīga へ転送)1997年の記述がない。Riga: "historical centre is a UNESCO World Heritage Site, noted for its Art Nouveau architecture" | アール・ヌーヴォー様式の建物で知られる、世界遺産のリガの歴史地区。(記事 Riga) |
| ✓ | riga | エア・バルティックの本社 | "head office ... on the grounds of Riga International Airport in Mārupe municipality" | リガの近くのリガ国際空港の敷地に本社を置く、ラトビアの航空会社。 |
| ✓ | daugavpils | ラトガレの陶器の工房 | "the easternmost region of the country"(南東ではない) | ラトビアの最も東のラトガレ地方は、昔から陶器を最も多く作ってきた地域。 |
| ✓ | daugavpils | ダウガフピルス要塞 | "began in 1810 by decree of Tsar Alexander I"(ダウガヴァ川はない) | 1810年にロシア皇帝アレクサンドル1世の命で築き始めた、19世紀初めの要塞。 |
| ✓ | liepaja | スクランドラウシスの店 | "a traditional Latvian dish of Livonian origin ... a sweet pie"(クルゼメはない) | ライ麦の生地にじゃがいもとにんじんを詰めて焼いた、リーヴ人に由来するラトビアの甘いパイ。 |
| ✓ | liepaja | 北の要塞 | "partially blasted fortresses on the Baltic shore"(「北の要塞」の名はない) | 物件名を「カロスタの要塞跡」にした。カロスタのバルト海の岸に残る、一部が爆破された要塞の跡。 |
| ✓ | vilnius | ビリニュス旧市街 | "one of the largest surviving medieval old towns in Northern Europe"(ヨーロッパではない) | 北ヨーロッパに残る最も大きい中世の旧市街の1つで、1994年に世界遺産に登録された。 |
| ✓ | vilnius | トラカイ島城 | "on an island in Lake Galvė"(ビリニュスの西はない) | トラカイのガルヴェ湖の島に建つ、14世紀に築かれ始めた城。 |
| ✓ | kaunas | カウナス城 | "a stone castle was built on the site during the middle of the 14th century"(最も古いはない) | 14世紀の半ばに石の城が築かれた、カウナスの中世の城。 |
| ✓ | klaipeda | アンケ・フォン・タラウの像 | "a statue named after the poem ... which stands outside the theatre" | クライペダの劇場の前に立つ、詩「アンケ・フォン・タラウ」にちなむ像。 |
| ✓ | klaipeda | クライペダ港 | "the most northerly ice-free port in the Eastern part of the Baltic Sea"(リトアニアで最も大きいはない) | バルト海東部で最も北にある、冬も凍らない港。 |
| ✓ | siauliai | 十字架の丘 | "100,000 in 2006" / "about 12 km ... north of the city of Šiauliai" | 2006年には約10万の十字架が立っていた、シャウレイの北12kmの丘で、カトリックの巡礼地になっている。 |

## 2回目の照合(直した59行)の食い違い(10件)

10件とも直す案のとおりに直した(上の表の「反映した内容」は直したあとの文)。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 直したこと |
|---|---|---|---|---|
| ✓ | tartu | キスする学生の像 | "The fountain was built in 1948 ... The sculpture was created in 1998" | 1998年は像の年と書いた |
| ✓ | aarhus | ヴェスタスの本社 | 記事 Aarhus に1945年の創業がない | 「1945年創業」を消した |
| ✓ | kalundborg | ノボ ノルディスク工場 | 記事 Kalundborg は "Novo" とだけ書く | 解説を「ノボ」にした(「特に確かめてほしい項目」) |
| ✓ | jonkoping | 安全マッチの工場 | 記事に「兄弟」がない | 2人の名前を書いた(のちにコードレビューで物件を消した) |
| ✓ | helsinki | コネの本社 | 記事 Kone に「ヘルシンキ都市圏」がない | 「フィンランドのエスポー」にした |
| ✓ | joensuu | カレリア・パイの店 | 記事に「焼いた」がない | 「〜を詰めた、カレリア地方に由来する料理」にした |
| ✓ | liepaja | 北の要塞 | 記事に「北の要塞」の名がない | 物件名を「カロスタの要塞跡」にした |
| ✓ | bergen | 干し鱈の店 | 記事 Bergen に「塩をせずに」がない | その語を消した |
| ✓ | bergen | フィヨルドの遊覧船 | 記事 Sognefjord に「ベルゲンのある」がない | 「ノルウェー西部のヴェストラン県にある」にした |
| ✓ | lillehammer | ハフィエルのスキー場 | 記事 Hafjell にリレハンメルがない | 「1994年の冬季オリンピック」にした |

## 照合に使った記事で、転送されたもの

Gamla stan → Gamla Stan、Swedish meatballs → Meatball、Malmöhus Castle → Malmö Castle、Svenska Cellulosa Aktiebolaget → SCA (company)、Man Meets the Sea → Men at Sea、Vigeland installation → Frogner Park、Baltic herring → Atlantic herring、Daugavpils Fortress → Daugavpils fortress、Gediminas' Tower → Gediminas's Tower、Kvarken Archipelago → Kvarken、Narva Castle → Hermann Castle、Puijo → Puijo (hill)、Šaltibarščiai → Cold beet soup、Narvik (town)。

## コードレビューで直したこと

| 確認 | 駅 | 直したこと | 理由 |
|---|---|---|---|
| ✓ | kalundborg・gothenburg | 「ノボ ノルディスクの工場」「ボルボ・カーズの工場」→「〜工場」 | 物件名の決まり(「〜の工場」は「〜工場」) |
| ✓ | copenhagen | スモーブローの店の収益率 80% → 100% | 知名度4の1000万の店は100%(5章の表) |
| ✓ | malmo | エーレスンド橋 30億 → 10億 | C(知名度4は3〜10億)。前例の橋も C で決めている |
| ✓ | rovaniemi・stavanger | サンタクロース村・プレーケストーレンの根拠の指標を「無料の来訪者数」にした(160億 → 80億、110億 → 50億) | 入るのに料金がいらない名所(5章) |
| ✓ | aarhus・lillehammer・linkoping・ostersund | 野外博物館(デン・ガムレ・ビュ・マイハウゲン・ガムラ・リンシェーピング・ヤムトリ。知名度2〜3)を消し、駅の安い物件を1件ずつ増やした | 文化の施設は知名度4以上だけ(1章)。観光にして避ける形になっていた |
| ✓ | stockholm | スカンセン(知名度4)の種別を観光 → 文化(収益率 3% → 2%) | 野外博物館は文化の施設 |
| ✓ | jonkoping・stavanger | 安全マッチの工場・魚の缶詰工場(いまは動いていない産業)を消した。ヨンシェーピングはポルカグリスの店を3件 → 4件、スタヴァンゲルはグラッドマット(食の祭り)の会場を足した(足した行は別の AI が記事 Stavanger と照合し、「スカンジナビア」「中心部」に直した) | 価格の決め方がルールのどの区分にもあたらないため |
| ✓ | tampere | フィンレイソンの工場跡 → フィンレイソンの店(商業・1000万) | 解説は会社の説明で、物件名と合っていなかった |
| ✓ | daugavpils | ラトガレの陶器の工房の収益率 15% → 10% | 4件以上の15〜50%は畑・漁の目安。工房は同一物件の8〜10% |

## レビューで出た判断の問題(いまの扱いのまま)

- 駅の町の外にある題材を、近くの駅に置いた: レゴの本社・レゴランド(ビルン → ヴァイレ)、コネ・ノキアの本社(エスポー → ヘルシンキ)、ムーミンワールド(ナーンタリ → トゥルク)、アイスホテル・アビスコ(キルナ市)、サンドビック(サンドビーケン → イェーヴレ)、ハフィエル(エイエル → リレハンメル)、トラカイ島城(→ ビリニュス)、カリックス・ロイロム(カリックス → ルレオ)。
- アルムフルトのイケアの店は、ブランドを表す店としてイケア全体の売上高(450億ユーロ)で1290億にした(5章。人口約1万の町の駅で、駅の合計額が地域の6位になる)。
- サンドビックの製鉄所(イェーヴレ)は、物件名は製鉄所だが、ブランドを表さない工場なので会社全体の売上高を使った(5章)。駅から約25km離れた町にある。
- 漁の物件(タラ・スクレイ・北海・ニシン)にタグ「港」を付けて3〜4件重ねた。港そのものは重ねていないが、イベント「港の繁忙期」の対象が増える。
- カロスタの監獄(いまは博物館としても開く元の監獄)は、歴史のある名所として観光にした(マルメ城と同じ扱い)。
- アンデルセン博物館は言語版の数が10と少ないが、題材のアンデルセンが世界的なので知名度4にした。
- 「菓子の店」「石の町」「アールトの建物」「モダニズムの建物」「国境のゴルフ場」「公衆サウナ」は、名前が一般的(記事の書き方に合わせた)。
- 5件の駅で、名物が町の記事で確かめられる一般的な題材(デンマークのライ麦パン、ノルウェーのルートフィスク、トナカイ肉など)にした駅がある。
