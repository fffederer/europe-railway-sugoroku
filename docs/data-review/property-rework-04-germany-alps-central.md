# 照合の結果: 物件の作り直し 04 ドイツ・スイス・オーストリア・リヒテンシュタイン・中欧

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。ルールは `docs/EUsugoroku_property_rules.md`。

- 対象: 格子の盤面の99駅の物件 374 行(同一物件をまとめた行。物件は536件)。照合したのは物件の題材と解説(価格・収益率・知名度・根拠の値はゲームの調整値で、照合の対象外)。
- 照合: 下書きとは別の AI(4つのサブエージェントが約95行ずつ担当)が、英語版 Wikipedia の記事の本文(wikitext)を開いて照合した(2026-12-04)。直した行のうち78行(記事・解説・題材を替えた行)は、別のサブエージェントがもう一度照合した。
- 結果: 1回目は376行のうち一致299、食い違い46、出典が開けない31。2回目(78行)は一致77、食い違い1(直す案を反映した)。照合のあとに2行を消し、いまは374行。
- 下書き(記事名つき)は `.scratch/property-rework/drafts/04-*.txt`、言語版の数は `04-editions.tsv`、表への書き込みは `scripts/property-prices/draft.ts`。
- ミュンヘンは8件に決めきれず、候補を [property-rework-04-candidates.md](property-rework-04-candidates.md) に置いた(案の8件を仮に入れた)。

食い違いと出典が開けない項目は、照合した AI の直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、表を直してからこの一覧に書く。

## 特に確かめてほしい項目

照合の AI の直す案をそのまま使わず、物件を替えたり消したりした行。

| 確認 | 駅 | 変えたこと | 理由 |
|---|---|---|---|
| ✓ | kiel | キーラー・シュプロッテンの店 → スプラットの燻製の店(記事 European sprat) | キールの名物であることを確かめられる英語版の記事がない。解説はスプラット一般のもので、キールとの結びつきは解説にない |
| ✓ | saarbrucken | リオナー・ソーセージの店 → カールスベルクのビアホール(記事 Karlsberg Brewery) | 記事 Lyoner は米国のボローニャ・ソーセージへ転送され、ザールラントの記述がない。ザールラント州ホムブルクの醸造所に替えた(2回目の照合で一致) |
| ✓ | poprad | タトラティーの蒸留所 → オシュチェピョクの店(記事 Oštiepok) | タトラティーの英語版の記事がない。スロバキアの燻製の羊乳チーズに替えた(2回目の照合で一致) |
| 戻す | krems | ヴァッハウのあんずの果樹園を消し、ヴァッハウのぶどう畑を2件→4件(収益率10%→15%) | 記事 Wachau にあんずの記述がない |
| ✓ | bamberg | 旧市庁舎を消し、ラオホビアの醸造所を3件→4件(収益率8%→15%) | 旧市庁舎の英語版の記事がなく、記事 Bamberg にも写真の説明しかない |
| ✓ | kosice | U. S. スチール・コシツェの製鉄所 → コシツェの製鉄所(記事 Nippon Steel Slovakia) | 記事が転送され、2026年10月に会社名が変わった |
| ✓ | vaduz | 侯爵家のぶどう畑(記事 Vaduz Castle) | ぶどう畑は記事の写真の説明にしか出てこない(2回目の照合でキャプションとして一致) |
| ✓ | maribor | 世界最古のぶどうの木(記事 Old vine) | 「樹齢400年を超える」は記事の写真の説明で確かめた |
| ✓ | ingolstadt | ビール純粋令の酒場 | 記事 Reinheitsgebot にインゴルシュタットの記述がなく、解説から町の名を外した。物件はインゴルシュタットに残している |

## 食い違い(46件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| 消す | stuttgart | ボッシュの本社 | "a German multinational engineering and technology company headquartered in Gerlingen" / "The company was founded by Robert Bosch in Stuttgart in 1886." / "Bosch had become the largest automotive supplier in the world." (「シュトゥットガルト近郊」という記述はない。「自動車部品のメーカー」は主な事業の一部) | 1886年にシュトゥットガルトで創業し、いまはゲーリンゲンに本社を置く、世界最大の自動車部品の供給元。 (記事 Bosch (company)) |
| ✓ | stuttgart | メルセデス・ベンツの本社 | "a German multinational automotive company headquartered in Stuttgart ... It is one of the world's leading car manufacturers." (会社を「高級車のメーカー」とする記述はない) | シュトゥットガルトに本社を置く、世界有数の自動車メーカー。 (記事 Mercedes-Benz Group) |
| ✓ | frankfurt | フランクフルト・ソーセージの店 | "a thin parboiled sausage in a casing of sheep's intestine. The flavour is acquired by low temperature smoking." (豚肉で作るという記述はない。豚肉と牛肉はウィーンのソーセージについての記述) | 羊の腸に詰めて低い温度で燻製にした、フランクフルトの名を持つ細いソーセージ。 (記事 Frankfurter Würstchen) |
| ✓ | bremen | ヤコブス・コーヒーの店 | "a brand of coffee that traces its beginnings to 1895 in Germany by Johann Jacobs (1869 in Borgfeld, Bremen – 1958 in Bremen)" (ブレーメンで始めたとは書かれていない。会社ではなくブランドとして書かれている) | ヤコブスは、ブレーメン生まれのヨハン・ヤコブスが1895年にドイツで始めたコーヒーのブランド。 (記事 Jacobs (coffee)) |
| ✓ | hanover | コンチネンタルの本社 | "a German multinational manufacturer of tires and industrial rubber and thermoplastic products. Founded in 1871, it is headquartered in Hanover" / "its automotive division as Aumovio in 2025" (自動車部品の部門は2025年に分離) | ハノーファーに本社を置く、1871年創業のタイヤのメーカー。 (記事 Continental AG) |
| ✓ | aachen | アーヘナー・プリンテンの菓子店 | "a type of Lebkuchen originating from the city of Aachen ... they were originally sweetened with honey, but are now generally sweetened with a syrup made from sugar beets." (「固い」という記述はない) | アーヘン発祥のレープクーヘンの一種で、もとははちみつで甘みを付けた焼き菓子。 (記事 Aachener Printen) |
| ✓ | aachen | アーヘン大聖堂 | "In 1978, Aachen Cathedral was one of the first 12 sites to be listed on the UNESCO list of World Heritage Sites" (「ドイツで初めて」という記述はない) | カール大帝の宮廷礼拝堂を中心とする大聖堂で、1978年に最初の12件の世界遺産の1つに登録された。 (記事 Aachen Cathedral) |
| ✓ | leipzig | ライプツィガー・レルヒェの菓子店 | "Today's version consists of a shortcrust filled with a mixture of crushed almonds, nuts and a cherry." (マジパンという記述はない) | 砕いたアーモンドやナッツとさくらんぼを詰めた、ライプツィヒ名物の焼き菓子。 (記事 Leipziger Lerche) |
| ✓ | leipzig | ゲヴァントハウス | "a concert hall in Leipzig, the home of the Leipzig Gewandhaus Orchestra" (楽団が「最古」という記述はこの記事にない。Leipzig Gewandhaus Orchestra の記事には "It is often considered the world's oldest civic symphony orchestra") | 世界最古の市民の交響楽団とよく言われる、ゲヴァントハウス管弦楽団のコンサートホール。 (記事 Leipzig Gewandhaus Orchestra) |
| ✓ | nuremberg | クリストキンドレスマルクトの屋台 | "the origins of the Nürnberger Christkindlesmarkt are unknown" / "one of the largest Christmas markets in Germany and one of the most famous in the world" (「最も古い〜の1つ」という記述はない) | ニュルンベルクの中央広場ハウプトマルクトで開かれる、ドイツ最大級のクリスマスマーケット。 (記事 Christkindlesmarkt, Nuremberg) |
| ✓ | nuremberg | アディダスの本社 | "a German multinational athletic apparel and footwear corporation headquartered in Herzogenaurach, Germany. It is the largest sportswear manufacturer in Europe" (「ニュルンベルク近郊」という記述はない) | バイエルン州のヘルツォーゲンアウラッハに本社を置く、ヨーロッパ最大のスポーツ用品のメーカー。 (記事 Adidas) |
| ✓ | kiel | キール運河 | "It is one of the world's most frequented artificial waterways, with an annual average of 32,000 ships" (「最も」ではなく「最も〜の1つ」) | 北海とバルト海を結ぶ、世界で最も船の通行の多い人工の水路の1つ。 (記事 Kiel Canal) |
| ✓ | kiel | キール・ウィークの会場 | "It is considered to be one of the largest sailing events globally" / "Kiel Week is held annually in the last week in June" (「世界最大」ではなく「最大級の1つ」) | 毎年6月の最後の週にキールで開かれる、世界最大級のセーリングの催し。 (記事 Kiel Week) |
| ✓ | magdeburg | 緑の城塞 | "a mixed use building in Magdeburg designed by Austrian architect Friedensreich Hundertwasser. Completed in 2005" / "The building's name comes from its grass covered roof"(ピンク色の記述はない) | 建築家フンデルトヴァッサーが設計し、2005年に完成した、屋上が草に覆われた建物。 (記事 Green Citadel of Magdeburg) |
| ✓ | magdeburg | マクデブルクの水路橋 | "The largest canal underbridge in Europe, it spans the river Elbe"(「世界最長」の記述はない) | エルベ川の上を運河が渡る、ヨーロッパ最大の運河の水路橋。 (記事 Magdeburg Water Bridge) |
| ✓ | heidelberg | SAP の本社 | "a German multinational software company based in Walldorf, Baden-Württemberg, that is the world's largest vendor of enterprise software"(ハイデルベルク近郊という記述はない) | バーデン=ヴュルテンベルク州のヴァルドルフに本社を置く、業務用のソフトウェアの会社。 (記事 SAP) |
| ✓ | freiburg | ヨーロッパ・パーク | "a theme park and resort in Rust, Baden-Württemberg" / "the third most visited theme park in Europe after Disneyland Paris and Efteling"(「ドイツ最大」は出典の題名にしか出てこない) | フライブルク近郊のルストにある、ヨーロッパで3番目に来場者の多いテーマパーク。 (記事 Europa-Park) |
| ✓ | ulm | 漁師の町 | "The old Fischerviertel (fishermen's quarter) on the River Blau, with half-timbered houses, cobblestone streets, and picturesque footbridges"(運河ではなくブラウ川) | ウルムの旧市街には、ブラウ川沿いに木組みの家が並ぶ「漁師の町」がある。 (記事 Ulm) |
| ✓ | ulm | ウルム大聖堂 | "It is the second-tallest church building in the world" | 世界で2番目に高い教会の建物。 (記事 Ulm Minster) |
| ✓ | augsburg | ツヴェッチゲンダッチの菓子店 | "It is popular throughout Germany, Austria, Switzerland..." / "There are claims that the cake was invented in Augsburg where it is considered the city's signature dish." | すももをのせて焼く平たいケーキで、アウクスブルクが発祥の地とされる。 (記事 Zwetschgenkuchen) |
| ✓ | ingolstadt | ビール純粋令の酒場 | "The best known version of the law was adopted in Bavaria in 1516 (by William IV)"(インゴルシュタットの記述はない) | 1516年にバイエルンで定められた、ビールの原料を限る法律「ビール純粋令」。 (記事 Reinheitsgebot) |
| ✓ | wolfsburg | VW のカリーヴルストの食堂 | "The Volkswagen plant at Wolfsburg runs its own butchery, producing about 7 million Volkswagen currywursts per year"(部品番号の記述はない) | フォルクスワーゲンは、自社の部品番号「199 398 500 A」を付けたカリーヴルストを作っている。 (記事 Volkswagen currywurst) |
| ✓ | bern | 熊公園 | "the bear is a symbol of both the city and surrounding canton, and is featured in their coat of arms" / "the adjacent BärenPark, a larger and more natural enclosure alongside the River Aar"(町の名の由来の記述はない) | ベルンの市と州の紋章に描かれる熊を飼う、アーレ川沿いの公園。 (記事 Bärengraben) |
| ✓ | geneva | 大噴水(ジェ・ドー) | "500 L of water per second are jetted to an altitude of 150 m" | レマン湖から高さ150mまで水を噴き上げる、ジュネーヴの噴水。 (記事 Jet d'Eau) |
| ✓ | lucerne | カペル橋 | "The bridge itself was originally built c. 1365" / "the Kapellbrücke is the oldest wooden covered bridge in Europe" | 1365年ごろに架けられた、ヨーロッパで最も古い屋根付きの木の橋。 (記事 Kapellbrücke) |
| ✓ | lugano | サン・サルヴァトーレ山のケーブルカー | "The Monte San Salvatore (912 m) is a mountain in the Lepontine Alps above Lake Lugano and the city of Lugano ... The Monte San Salvatore funicular links the city with the summit"(「湖に突き出た」は記事にない) | ルガーノ湖とルガーノの町を見下ろす標高912mの山で、町から山頂までケーブルカーで登れる。 (記事 Monte San Salvatore) |
| ✓ | vaduz | 侯爵家のぶどう畑 | 記事 Vaduz にぶどう畑・ワインの記述がない。Vaduz Castle の写真説明に "Vaduz Castle and the vineyards of the princely winery" | ファドゥーツ城のそばには、リヒテンシュタイン侯爵家のワイナリーのぶどう畑がある。 (記事 Vaduz Castle) |
| ✓ | vienna | ザッハートルテのカフェ | "It was invented by the Austrian confectioner Franz Sacher in the mid-19th century." / "In one story, Sacher invented Sachertorte in 1832 for Metternich"(1832年は諸説の1つ。1840年代・1849年頃とする説もある) | フランツ・ザッハーが19世紀半ばに考えた、ウィーンのチョコレートのケーキ。 (記事 Sachertorte) |
| ✓ | innsbruck | チロルのスペックの店 | "Speck can refer to a number of European cured pork products, typically salted and air-cured and often lightly smoked but not cooked." / "Tyrolean speck from Austria's Tyrol region, which has PGI status"(「香辛料」「もも肉」はチロルのスペックについて書かれていない) | チロル地方などで作られる、塩漬けにして乾かし、軽く燻製にすることも多い豚肉の加工品。 (記事 Speck) |
| ✓ | linz | リンツァートルテの菓子店 | "The Linzertorte has been cited as the oldest cake ever to be named after a place." | 地名を名前に持つケーキの中で最も古いとされる、リンツの名を持つタルト。 (記事 Linzer torte) |
| 戻す | krems | ヴァッハウのあんずの果樹園 | 記事に apricot(あんず)の記述がない。"attracts epicureans for its high-quality wines" / "viticulture and horticulture (fruits) became necessary" | 物件を消した |
| ✓ | prague | プラハの天文時計 | "The oldest part of the Orloj, the mechanical clock and astronomical dial, dates back to 1410"(「いまも動くものの中で世界最古」は本文にない。参考文献の見出しに "the oldest of its kind" があるだけ) | 1410年に作られた部分を持つ、プラハ旧市庁舎の中世の天文時計。 (記事 Prague astronomical clock) |
| ✓ | plzen | ピルスナー・ウルケルの醸造所 | 記事はビールの記事("a lager beer brewed at Asahi Breweries' Pilsner Urquell Brewery")で、物件の題材(醸造所)と食い違う。醸造所の記事: "a Czech brewery which opened in 1842 in Plzeň, Bohemia. It was the first brewery to produce a pale lager" | 1842年にプルゼニで開業し、世界で最初に淡い色のラガーを造った醸造所。 (記事 Pilsner Urquell Brewery) |
| ✓ | kosice | 歌う噴水 | 記事に噴水の記述がない(Main Street は "a thriving pedestrian zone with boutiques, cafés, and restaurants" とあるのみ) | コシツェの中央通りの、聖アルジュベタ大聖堂と国立劇場の間にある「歌う噴水」。 (記事 Hlavná ulica) |
| ✓ | kosice | U. S. スチール・コシツェの製鉄所 | 「スロバキア最大」の記述がない。"privatized in 2000 when U.S. Steel bought the company" / "The change took effect on October 1, 2026, and also brought a change in the company's name to NIPPON STEEL SLOVAKIA" | 2000年にUSスチールが買い取り、2026年に名前が「日本製鉄スロバキア」に変わった、コシツェの製鉄所。 (物件名を「コシツェの製鉄所」に替えた。記事 Nippon Steel Slovakia) |
| ✓ | poprad | スピシュ城 | "form one of the six largest castle sites in Slovakia" / "included in the UNESCO list of World Heritage Sites in 1993" | スロバキアで最大級の城の跡の1つで、1993年に世界遺産に登録された。 (記事 Spiš Castle) |
| ✓ | gdansk | 長い市場通り | "The Long Market Square ... is one of the most notable tourist attractions of the city. It is situated between the end of Ulica Długa ... and the Green Gate"(「色とりどりの家」の記述がない) | グダンスクの、ドゥウガ通りの端と緑の門の間にある広場で、町でも特に名高い観光地の1つ。 (物件名を「長い市場」に替えた。記事 Long Market) |
| ✓ | katowice | ニキショヴィエツ | "Initially it was the settlement of the Giesche coal mine built ... between 1908–1918" / "the original workers' housing estate familoks"(「赤れんが」「家族のため」の記述がない) | 1908年から1918年に、ギーシェ炭鉱の労働者の住宅地として建てられた、カトヴィツェの地区。 (記事 Nikiszowiec) |
| ✓ | lublin | ルブリン城 | "commissioned a set of frescoes for the chapel. They were completed in 1418" / "mixing Western and Eastern Orthodox influences"(ゴシック様式の壁画ではない) | 西方と東方正教会の様式がまじった、1418年に完成した壁画で知られる聖三位一体礼拝堂がある城。 (記事 Lublin Castle) |
| ✓ | zakopane | カスプロヴィ・ヴィェルフのロープウェイ | "a peak of a long crest in the Western Tatras, one of Poland's main winter ski areas" / "an aerial tramway ... was built between 1935 and 1936"(ザコパネからとは書かれていない) | 1936年にロープウェイが通じた、タトラ山地の西部の山で、ポーランドの主なスキー場の1つ。 (記事 Kasprowy Wierch) |
| ✓ | rzeszow | ウォンツトのウォッカの蒸留所 | "At the end of the 18th century, Duchess Izabela Lubomirska established a distillery ... in Łańcut" / "now exists under the name of Polmos Łańcut"(1764年の記述がない) | ジェシュフの近くの町ウォンツトで、18世紀の終わりにルボミルスカ公爵夫人が開いた蒸留所に始まる、ウォッカの蒸留所。 (記事 Łańcut) |
| ✓ | budapest | セーチェーニ温泉 | "is one of the largest spa complexes in Europe" | ブダペストにある、ヨーロッパで最大級の温泉の施設の1つ。 (記事 Széchenyi thermal bath) |
| ✓ | kecskemet | あんずのパーリンカの蒸留所 | 記事にケチケメートの記述がない。"the most common ones are plums, apricots, apples, pears, and cherries" | ケチケメートは、あんずの蒸留酒バラツクパーリンカで知られる町。 (記事 Kecskemét) |
| ✓ | siofok | フォガシュの食堂 | 「バラトン湖」「ハンガリーの名物」の本文の記述がない(画像の説明に "Whole baked zander served in a restaurant in Balatonfüred, Hungary" のみ)。"The zander is considered one of the most valuable food fish native to Europe." | ザンダー(フォガシュ)は、ヨーロッパの淡水の魚の中でも特に値打ちの高い食用の魚とされる。 (記事 Zander) |
| ✓ | maribor | シュタイエルスカのぶどう畑 | "Slovenia has three principal wine regions: the Drava Wine-Growing Region, the Lower Sava Wine-Growing Region, and the Littoral Wine-Growing Region" / "The Drava Wine-Growing Region ... is the largest wine region in Slovenia"(シュタイエルスカを産地とする記述はない) | マリボルを含むドラヴァ地方は、スロベニアで最大のワインの産地。 (物件名を「ドラヴァ地方のぶどう畑」に替えた。記事 Slovenian wine) |
| ✓ | bled | ブレッド湖の島の教会 | "The lake surrounds Bled Island ... the main one being the pilgrimage church dedicated to the Assumption of Mary"(「スロベニアでただ1つの天然の島」の記述がない) | ブレッド湖に浮かぶ島で、聖母被昇天にささげた巡礼の教会がある。 (記事 Lake Bled) |

## 出典が開けない(31件)

| 確認 | 駅 | 物件名 | 記事 | 状況 | 反映した内容(いまの解説) |
|---|---|---|---|---|---|
| ✓ | kiel | キーラー・シュプロッテンの店 | Kieler Sprotten | 記事がない(404)。Kieler Sprotte、Kiel sprats もない。Kiel の記事にも sprat の記述はない | スプラットは、缶詰や燻製、揚げ物にして食べられるニシンの仲間の小魚。 (物件名を「スプラットの燻製の店」に替えた。記事 European sprat) |
| ✓ | regensburg | ソーセージの台所(ヴルストクフル) | Wurstkuchl | 記事がない | 石橋の工事事務所として建てられた建物に始まる、世界で最も古くから続く食堂とされる店。 (記事 Historische Wurstkuchl) |
| ✓ | wurzburg | アルテ・マイン橋 | Old Main Bridge | 記事がない(Alte Mainbrücke も英語版になし) | 聖人などの12体の像が並ぶ、1473〜1543年に架けられたマイン川の古い橋。 (記事 Würzburg) |
| ✓ | bamberg | 旧市庁舎 | Altes Rathaus (Bamberg) | 記事がない | 物件を消した |
| ✓ | saarbrucken | リオナー・ソーセージの店 | Lyoner | Bologna sausage へ転送(アメリカのボローニャ・ソーセージが中心で、ザールラントやリオナーの記述はない。Saarland の記事にも記述なし) | ザールラント州のホムブルクにある、ビールの醸造所。 (物件名を「カールスベルクのビアホール」に替えた。記事 Karlsberg Brewery) |
| ✓ | saarbrucken | ザール川の湾曲部 | Saar Loop | 記事がない | メットラッハでザール川が大きく曲がって流れる、ザールラントで最も知られた名所の1つ。 (記事 Saarschleife) |
| ✓ | basel | レッカリの菓子店 | Läckerli | 記事がない | はちみつと香辛料を使う、バーゼル生まれの固い焼き菓子。 (記事 Basler Läckerli) |
| ✓ | lucerne | ブヘラーの時計店 | Bucherer AG | 記事がない | 1888年にルツェルンで創業した、時計と宝飾品の小売りの会社。 (記事 Bucherer) |
| ✓ | zermatt | マッターホルン・グレッシャー・パラダイスのロープウェイ | Matterhorn Glacier Paradise | Theodul Glacier(氷河の記事)へ転送。別の題材 | 「マッターホルン・グレッシャー・パラダイス」として売り出されるクライン・マッターホルンは、ロープウェイで行けるヨーロッパで最も高い場所。 (記事 Klein Matterhorn) |
| ✓ | graz | シュロスベルクの時計塔 | Graz Clock Tower | 記事がない | ナポレオンの軍が城を壊したとき、グラーツの市民が身代金を払って残された、シュロスベルクの時計塔。 (記事 Schlossberg (Graz)) |
| ✓ | klagenfurt | ケルンテンのカスヌーデルの食堂 | Kärntner Kasnudeln | 記事がない | クワルクとミントを生地で包んだ、ケルンテン州の料理。 (記事 Austrian cuisine) |
| ✓ | klagenfurt | 竜の噴水 | Lindwurm Fountain | 記事がない | クラーゲンフルトの町の紋章にもなっている竜(リントヴルム)の像の噴水。 (記事 Lindwurmbrunnen) |
| ✓ | hallstatt | 岩塩坑 | Hallstatt salt mine | 記事がない | ハルシュタットの岩塩坑は、いまも採掘が続く岩塩坑として世界で最も古い。 (記事 Hallstatt) |
| ✓ | brno | モラヴィアのぶどう畑 | Moravia wine region | 記事がない(Moravia (wine region) は Czech wine#Moravia へ転送) | チェコのぶどう畑の約96%は、モラヴィア地方にある。 (記事 Czech wine) |
| ✓ | ostrava | ラデガストのビアホール | Radegast Brewery | 記事がない | 1970年からモラヴィア・シレジア州のノショヴィツェで造られている、チェコのビール「ラデガスト」を出す酒場。 (記事 Radegast (beer)) |
| ✓ | ostrava | ドルニー・ヴィートコヴィツェ | Dolní Vítkovice | 記事がない(Dolní oblast Vítkovice は Lower Vítkovice へ転送) | 炭鉱・コークス炉・高炉が残る、オストラヴァのヴィートコヴィツェの製鉄所の産業遺産。 (記事 Lower Vítkovice) |
| 直す | zilina | キア・スロバキアの工場 | Kia Slovakia | 記事がない(404) | ジリナにある、韓国の自動車メーカー起亜のヨーロッパで最初の工場。 (記事 List of Kia design and manufacturing facilities) |
| ✓ | poprad | タトラティーの蒸留所 | Tatratea | 記事がない(404)。検索でも該当する英語版の記事が見つからない(Slovak cuisine にも記述なし) | 燻製にした羊の乳のチーズで、スロバキアの伝統的な食べ物。 (物件名を「オシュチェピョクの店」に替えた。記事 Oštiepok) |
| ✓ | poprad | アクアシティ・ポプラト | AquaCity Poprad | 記事がない(404) | ポプラトにある、ウォーターパーク(水の娯楽施設)。 (記事 Poprad) |
| ✓ | wroclaw | ヴロツワフの旧市庁舎 | Wrocław Old Town Hall | 記事がない(404) | 市場広場に建つ、ゴシック様式の旧市庁舎。 (記事 Wrocław Town Hall) |
| ✓ | wroclaw | 百年記念会館 | Centennial Hall | 曖昧さ回避のページで、題材の記事ではない | 1913年に完成した鉄筋コンクリートの会館で、2006年に世界遺産に登録された。 (記事 Centennial Hall (Wrocław)) |
| ✓ | poznan | フォルクスワーゲン・ポズナンの工場 | Volkswagen Poznań | 記事がない(404) | ポズナンにある、フォルクスワーゲンの商用車部門の工場。 (記事 List of Volkswagen Group factories) |
| ✓ | lodz | ポズナンスキ宮殿 | Poznański Palace | 記事がない(404) | ウッチの繊維産業を引っぱった実業家イズラエル・ポズナンスキの邸宅。 (記事 Izrael Poznański Palace) |
| ✓ | katowice | ポーランド石炭グループの炭鉱 | Polska Grupa Górnicza | 記事がない(404) | カトヴィツェに本社を置く、ヨーロッパ最大の石炭の採掘の会社。 (記事 Katowice) |
| ✓ | lublin | クラクフ門 | Kraków Gate, Lublin | 記事がない(404) | ルブリンの旧市街に建つ、14世紀のゴシック様式の門。 (記事 Kraków Gate (Lublin)) |
| ✓ | zakopane | クルプフキ通り | Krupówki | 記事がない(404) | ザコパネの中心の、店や食堂が並ぶ通り。 (記事 Zakopane) |
| ✓ | rzeszow | プラット・アンド・ホイットニー・ジェシュフの工場 | Pratt & Whitney Rzeszów | 記事がない(404) | ジェシュフにある、プラット・アンド・ホイットニーの航空機のエンジンの工場。 (記事 Rzeszów) |
| ✓ | debrecen | デブレツェンの花のカーニバルの会場 | Debrecen Flower Carnival | 記事がない(404)。Flower Carnival of Debrecen も 404 | デブレツェンで毎年8月20日に開かれる、花のカーニバル。 (記事 Debrecen) |
| ✓ | pecs | ヴィラーニのぶどう畑 | Villány wine region | 記事がない(404) | ハンガリーで最も南のワインの産地で、赤ワインの代表的な産地の1つ。 (記事 Villány) |
| ✓ | kecskemet | メルセデス・ベンツの工場 | Mercedes-Benz Manufacturing Hungary | 記事がない(404) | 2012年にケチケメートの近くに開いた、メルセデス・ベンツの自動車工場。 (記事 Kecskemét) |
| ✓ | maribor | 世界最古のぶどうの木 | Old Vine (Maribor) | 記事がない(404) | マリボルの「古いぶどうの木の家」の外に育つ、樹齢400年を超える、実をつけるぶどうの木として知られる最古のもの。 (記事 Old vine) |

## 2回目の照合

直した78行を、1回目とは別のサブエージェントが照合した(2026-12-04)。一致77、食い違い1。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | ostrava | ラデガストのビアホール | "brewed in Nošovice, Moravian-Silesian Region ... since 1970"(オストラヴァの名は出てこない) | 1970年からモラヴィア・シレジア州のノショヴィツェで造られている、チェコのビール「ラデガスト」を出す酒場。 |

## 照合のメモ(一致に数えたもの)

- 同じ題材の記事へ転送されたが、題材が同じなので一致とした行: Rewe Group → REWE Group、Dresden Frauenkirche → Frauenkirche, Dresden、Weisswurst → Weißwurst、Holstentor → Holsten Gate、Spreewald → Spree Forest、Thuringian sausage → Bratwurst、Rauchbier → Smoked beer、Lindt & Sprüngli → Lindt、Engadiner Nusstorte → Bündner Nusstorte、Budějovický Budvar → Budweiser Budvar Brewery、MOL Group → MOL (company)、Kremna rezina → Cremeschnitte など(約30行)。
- ホフブロイハウスのビアホール: 記事の冒頭(マクシミリアン1世)と歴史の節(ヴィルヘルム5世)で人物が違うため、解説から人物を外した(「1589年に造られたバイエルン公の醸造所に始まる」)。

## レビューのあとに直したこと(価格と題材。照合の対象外)

- 歴史のある名所のうち、C(知名度で決める価格)で入れていた橋・時計塔・市庁舎・宮殿・記念碑・歌劇場など25行を、来訪者数か無料の来訪者数で換算表に通した(例: カペル橋 5億→500億、くさり橋 5億→370億、ウィーン国立歌劇場 20億→250億)。エルプフィルハーモニー(2017年開館)も、広場の無料の来訪者数で換算表に通した。来訪者数は概数。
  - 英語版に単独の記事がない名所(アルテ・マイン橋・ブレッド湖の島の教会)と、来訪者数のわからない小さな城(シュパーレンブルク城・ブダティーン城・ファドゥーツ城)は C のまま。
- ミュンヘンのバイエルン・ミュンヘンは、利用者が決めるまで表に入れず、アリアンツ・アレーナを仮に入れた。アリアンツ・アレーナの解説は別のサブエージェントが照合した(一致: "officially opened on 30 May 2005" / "Bayern Munich have played their home games at the Allianz Arena since the start of the 2005–06 season")。
- B(事業)の観光の物件は、運営会社の売上高の推定から換算表で価格を出した(根拠の列には書かない。5章 B)。推定した売上高(億ユーロ): ゴルナーグラート鉄道 1.4、マッターホルン・グレッシャー・パラダイスのロープウェイ 1、氷河特急(レーティッシュ鉄道) 4、ルツェルン湖の遊覧船 1、ピラトゥス鉄道 0.4、ロムニツキー峰のロープウェイ 0.8、カスプロヴィ・ヴィェルフのロープウェイ(PKL) 0.35、ハノーファーの見本市会場(ドイツ・メッセ) 3。コンテナ港(ハンブルク)は課題03のル・アーヴルと同じ20億。
- フェルクリンゲン製鉄所からタグ「鉱山」を外した(製鉄所のため)。ヴュルテンベルクのぶどう畑(2件)の収益率を5%→8%にした。

### レビューで出た判断の問題(利用者が決めた。下の「利用者の確認」)

- 商業の店を重ねた行(シュコダの販売店×3・リネンの店×3・自転車の店×2): 6章の「同じ型の店が並ぶ通り」の例外に当たるとして重ねた。
- 醸造所・蒸留所(食品)を重ねた行(ラオホビア×4・ズブロッカ×3など): 6章は「食品は名物の店だけ重ねる」だが、課題03(コニャック×4・カルヴァドス×3)と同じやり方にした。規則を直すか、店に替えるか。
- 文化の施設の知名度: コペルニクスの生家・グーテンベルク博物館(言語版10・11)を知名度4にした。3にすると1章の制限で外れる。

## 利用者の確認(2026-12-04)

表の「確認」が ✓ の行は、反映した内容のままとした。✓ 以外の行と、判断の問題は次のとおり決め、データを直した。

- zilina: 物件名を「起亜（キア）・スロバキア工場」にした(解説はそのまま)。
- krems: ヴァッハウのあんずの果樹園(農林・8000万・8%・2件)を戻し、ヴァッハウのぶどう畑を4件→2件(収益率15%→10%)に戻した。解説は「ヴァッハウ渓谷は、あんずとぶどうの産地として知られる。」(記事 Wachau の Wine の節 "The Wachau valley is well known for its production of apricots and grapes")。
- stuttgart: ボッシュの本社を消した(本社はシュトゥットガルトではなくゲーリンゲン)。5件・8件の段に合わせ、マウルタッシェンの食堂を2件→3件にした。
- nuremberg: プーマの本社(製造・売上高86億ユーロ・400億・3%)を足した(記事 Puma (brand))。8件に合わせ、クリストキンドレスマルクトの屋台を2件→1件にした。
- munich: 利用者の選択で、アリアンツ・アレーナをバイエルン・ミュンヘン(商業・サッカークラブ・80億・3%)に替えた([候補の一覧](property-rework-04-candidates.md))。
- 商業の店を重ねた行(シュコダの販売店×3・リネンの店×3・自転車の店×2): このままでよい。
- コペルニクスの生家・グーテンベルク博物館: 知名度4のままでよい。
- 醸造所・蒸留所: 生産工場と店で物件名を分けることにした(ルールの物件名の節と5章。変更履歴 2026-12-04)。全地域の食品の醸造所・蒸留所25行を店(「〜の酒場」「〜の店」)にし、価格は1000万を基準に高級な酒を3000万〜5000万、収益率は店の目安にした。製造の醸造所(ハイネケン・ギネス・クローネンブルグ・ピルスナー・ウルケル・ブドヴァル・ベックス)は「〜の醸造所」のまま。
  - 3000万: スコッチ・ウイスキーの店・ジェムソンの酒場・オーヘントッシャンの店・カルヴァドスの店・シャルトリューズの酒場。5000万: シャンパンの店・コニャックの店。ほかは1000万。
  - 解説を書き換えた5行(カンティヨン・ヒューガルデン・ハルヴ・マーン・オーヘントッシャン・ウォンツト)と、足した・戻した2行(プーマ・ヴァッハウのあんず)は、別のサブエージェントが照合した(下)。
- 物件名の「〜の工場」は、意味が変わらないものを「〜工場」にした(全地域の26行。例: ペリエの工場→ペリエ工場)。


### 利用者の確認のあとの照合(2026-12-04)

書き換えた・足した7行を、別のサブエージェントが英語版 Wikipedia の本文で照合した。一致3(カンティヨン〈記事 Cantillon (brewery)〉・ヴァッハウのあんず・プーマ)、食い違い3、出典が開けない1。直す案をそのまま反映した。

| 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|
| leuven | ヒューガルデンの酒場 | 「ルーヴェンの東」の記述がない。"The village of Hoegaarden had been known for its witbieren (white beers) since the Middle Ages." | 中世から白ビールで知られるヒューガルデン村の醸造所で造られる、白ビール「ヒューガルデン」を出す酒場。 (記事 Hoegaarden Brewery) |
| bruges | ハルヴ・マーンの酒場 | Brouwerij De Halve Maan は記事がない(404)。記事 De Halve Maan に「旧市街」の記述がない。"The current brewery has been operating since 1856." | 1856年からブルッヘでビールを造る醸造所「ハルヴ・マーン」の、ビールを出す酒場。 (記事 De Halve Maan) |
| glasgow | オーヘントッシャンの店 | "on the outskirts of Clydebank" / "due to its proximity to Glasgow" / "Auchentoshan practices triple distillation." | グラスゴーに近いクライドバンクの郊外の蒸留所で、3回蒸留で造られるウイスキー。 (記事 Auchentoshan distillery) |
| rzeszow | ウォンツトのウォッカの店 | 「ジェシュフの近く」の記述がない。"is a town in south-eastern Poland" / "At the end of the 18th century, Duchess Izabela Lubomirska established a distillery" | ポーランド南東部の町ウォンツトで、18世紀の終わりにルボミルスカ公爵夫人が開いた蒸留所に始まるウォッカ。 (記事 Łańcut) |
