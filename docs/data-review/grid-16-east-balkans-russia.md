# 照合の結果: 格子の盤面 16 東欧・バルカン・ロシア欧州部・イスタンブールの新しい駅の解説

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。課題は `.scratch/europe-map-grid/issues/16-info-east-balkans-russia.md`。

- 対象: 課題10で足した56駅の解説168項目(人口・一言の解説・歴史上の出来事。`src/board/station-info.ts`)。国名は駅の国コードから出す。クイズは別の作業(`.scratch/quiz-rework/`)で作るので、この56駅は持たない。
- 照合: 下書きとは別の AI(4つのサブエージェントが13〜15駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-29)。人口は、記事の市(自治体)の人口と ±10% 以内かを見た。課題14・15と同じく、文の一部でも記事にないもの、その年の称号、記事どうしで年が食い違うもの、記事が含みを持たせているのに言い切っているもの、方角や位置の言い方も食い違いに数えるよう頼んだ。
- 下書きの方針: 紛争や戦争が続いている地域は、もう定まった歴史上の出来事だけを書いた。
- 結果: 一致122件、一致しない46件(食い違い46件、出典が開けない0件)。46件のうち7件(petrozavodsk・apatity・pitesti の人口、kem・pristina・banja-luka)は、照合のあとのコードレビューで見つかった

一致しなかった46件は、照合した AI(またはレビュー)が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 食い違い(46件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。46件のうち21件は、「北西部」「ロシア西部」などの方角や位置の言い方が町の記事と違うもの(多くは「モスクワの南西」など、記事の言い方に合わせた)。pristina の行は、一言の解説と歴史上の出来事の2件をまとめている。

| 確認 | 駅 | 項目 | 記事の記述 | 反映した内容 |
|---|---|---|---|---|
| | zadar | 一言の解説 | "is the oldest continuously inhabited city in Croatia."(「クロアチア西部」とは書かれていない) | 「クロアチアで最も古くから人が住み続けている町。アドリア海に面した港町」に直した |
| | mostar | 一言の解説 | "the administrative centre of Herzegovina-Neretva Canton" / "situated on the Neretva River"(「南部」は書かれていない) | 「ボスニア・ヘルツェゴビナ南部」を「ヘルツェゴビナ地方の中心の町」に直した |
| | banja-luka | 一言の解説 | "de facto capital" of Republika Srpska(照合では一致、レビューで指摘) | 「スルプスカ共和国の中心」を「スルプスカ共和国の事実上の首都」に直した |
| | smederevo | 歴史上の出来事 | "built between 1427 and 1430 on the order of Despot Đurađ Branković"(「大きな」とは書かれていない。城壁は約1.5km) | 「大きな要塞」を「長さ約1.5kmの城壁に囲まれた要塞」に直した |
| | pristina | 人口 | 自治体: "2024: 227,466"(2011年は 198,897) | 200,000 を 227,000 に直した |
| | pristina | 一言の解説・歴史上の出来事 | 2008 Kosovo declaration of independence: 独立を承認していない国もある(照合では一致。レビューで、片寄らない書き方にするよう指摘) | 解説を「コソボで最も大きい都市で、政府が置かれている」に、歴史を「2008年、コソボ議会が…独立を宣言した。独立を認めていない国もある」に直した |
| | ohrid | 歴史上の出来事 | Ohrid: "In 1979 and in 1980, respectively, Ohrid and Lake Ohrid were accepted as Cultural and Natural World Heritage Sites" / Lake Ohrid: "declared a World Heritage Site by UNESCO in 1979"(記事どうしで自然・文化の順が違う) | 「1979年に世界遺産になり、1980年に登録の範囲が広げられた」に直した |
| | shkoder | 人口 | 基礎自治体: "2011: 77,075"、"2023: 61,633" | 77,000 を2023年の 62,000 に直した |
| | shkoder | 歴史上の出来事 | Siege of Shkodra: "took place from May 1478 to April 1479"、講和条約で "ceded Shkodra to the Ottoman Empire"(「長い」とは書かれていない) | 「1478年から1479年にかけて包囲され、1479年の講和条約でオスマン帝国のものになった」に直した |
| | burgas | 一言の解説 | Burgas: "the second largest city on the Bulgarian Black Sea Coast"(「東部」はない)/ Lukoil Neftochim Burgas: "based in Burgas"(「近く」かは書かれていない) | 「ブルガリアの黒海沿岸、ブルガス湾に面した港町。大きな石油精製所がある」に直した |
| | burgas | 歴史上の出来事 | Eastern Rumelia: "created as an autonomous province within the Ottoman Empire by the Treaty of Berlin in 1878" | 「ロシア・トルコ戦争のあと」を「ベルリン条約で」に直した |
| | brasov | 歴史上の出来事 | "In 1211, the Teutonic Knights founded a fortified town on the site of an existing village, which they named Kronstadt"(町を築いたのはザクセン人ではない) | 「1211年にドイツ騎士団が要塞の町を築き…ザクセン人が町を発展させた」に直した |
| | constanta | 一言の解説 | Constanța: "became Romania's main seaport" / Port of Constanța: "is the largest on the Black Sea"(「国で最も大きい港町」「東部」とは書かれていない) | 「国の主要な港町。港は黒海で最も大きい」に直した |
| | pitesti | 一言の解説 | "located on the river Argeș" / "historical region of Muntenia"(「南部」はない) | 「ムンテニア地方、アルジェシュ川沿いの工業都市」に直した |
| | pitesti | 人口 | 市の 141,275(2021年)。155,000 は +9.7% でぎりぎり(照合では一致、レビューで指摘) | 155,000 を2021年の 141,000 に直した |
| | craiova | 人口 | "234,140 inhabitants live within the city limits"(2021年) | 270,000 を 235,000 に直した |
| | suceava | 一言の解説 | Painted churches: "Suceava County"。多くは周りの村にあり、記事の呼び方は "churches"(Suceava の記事にはない) | 「近くに…修道院が並ぶ」を「スチャヴァ県には…教会が点在する」に直した |
| | suceava | 歴史上の出来事 | Suceava の冒頭は "between 1388 and 1564"、歴史の節は1565年にヤシへ移ったとする(記事の中で年が割れる) | 「1565年まで」を「16世紀の半ばまで」に直した |
| | balti | 一言の解説 | 基本情報の欄は "Second-largest city in Moldova"、本文は "the third-largest city … after Chișinău and Tiraspol"(記事の中で割れる) | 「第2の都市」を消し、「モルドバ北部の、工業・商業・交通の中心の都市」に直した |
| | balti | 歴史上の出来事 | 基本情報の欄は "Founded 1620"。出典の題名は "1421 is not the date of the first mention of Bălți"(1421年説は否定されている) | 1421年を消し、基本情報の欄の "City rights 1803" から「1803年、町としての権利を得た」に替えた |
| | kharkiv | 一言の解説 | "located in the northeast of the country" | 「東部」を「北東部」に直した |
| | dnipro | 一言の解説 | "It is located in the eastern part of Ukraine" | 「中東部」を「東部」に直した |
| | poltava | 歴史上の出来事 | "A Russian army under the command of Tsar Peter I defeated a Swedish army commanded by Carl Gustaf Rehnskiöld."(カール12世はけがのため指揮を任せていた) | 「ピョートル1世が…カール12世を破った」を「ピョートル1世の軍がカール12世のスウェーデン軍を破った」に直した |
| | chernivtsi | 一言の解説 | "is a city in southwestern Ukraine on the upper course of the Prut River." / "Formerly the capital of the historic region of Bukovina" | 「ウクライナ南西部の都市。かつてはブコヴィナ地方の中心だった」に直した |
| | kryvyi-rih | 一言の解説 | "a city in central Ukraine"(「中南部」はない) | 「中南部」を「中部」に直した |
| | kryvyi-rih | 歴史上の出来事 | "was born … on 25 January 1978 in Kryvyi Rih"、"Assumed office 20 May 2019"(1978年の称号が合わない) | 「ウクライナの大統領」を「のちのウクライナ大統領」に直した |
| | vitebsk | 歴史上の出来事 | "born … in Liozno, near the city of Vitebsk ... or in Vitebsk."(生まれた場所は決まっていない) | 「近くで」を「この町かその近くで」に直した |
| | murmansk | 歴史上の出来事 | "Murmansk was the last city founded in the Russian Empire." 鉄道の終点の集落から始まり、港はあとからできた | 「港町として築いた」を「鉄道の終点の集落が町になった。ロシア帝国で最後に築かれた町だった」に直した |
| | apatity | 一言の解説 | "is a town in Murmansk Oblast, Russia"(「北西部」はない) | 「ロシア北西部」を「ロシアのムルマンスク州」に直した |
| | apatity | 人口 | 2021年の国勢調査 49,647、2010年 59,672、2025年の推計 48,410(記事の中で数が割れる。照合では一致、レビューで指摘) | 54,000 を、2021年・2025年のどちらとも ±10% に入る 49,000 に直した |
| | kem | 人口 | "a population of 13,051 as of 2010" / 2023年の推計 9,712 | 11,000 を2023年の推計の 9,700 に直した |
| | kem | 一言の解説 | 1926–1939年に "a transit camp and departure place for boats headed to Solovetsky Islands carrying political prisoners"(今の船の便は書かれていない) | 「ロシアのカレリア共和国、白海に面した町」に直した(囚人の船の話は、レビューのあと歴史上の出来事に移した) |
| | kem | 歴史上の出来事 | "Town status was granted to Kem in 1785." に "citation needed" の印がある(照合では一致、レビューで指摘) | 1785年を消し、解説にあった「1920〜30年代、ソロヴェツキー諸島の収容所へ囚人を運ぶ船がこの町から出た」を歴史上の出来事に移した |
| | petrozavodsk | 一言の解説 | "the capital and largest city of the Republic of Karelia, Russia, which stretches along the western shore of Lake Onega" | 「オネガ湖の西岸に沿って広がる都市。ロシアのカレリア共和国の首都」に直した |
| | petrozavodsk | 人口 | 本文は "280,890 as of 2022"、2025年の推計は 234,577(記事の中で数が割れる。照合では一致、レビューで指摘) | 280,000 を最新の推計の 235,000 に直した |
| | vyborg | 一言の解説 | "near the head of Vyborg Bay" / "38 km (24 miles) south of Russia's border with Finland"(港や「北西部」は書かれていない) | 「ロシアのカレリア地峡、ヴィボルグ湾の奥にある町。フィンランドとの国境から約38km」に直した |
| | veliky-novgorod | 一言の解説 | "The city lies along the Volkhov River" / "one of the oldest cities in Russia"(「北西部」はない) | 「ヴォルホフ川に面した、ロシアで最も古い町の1つ」に直した |
| | tver | 一言の解説 | "at the confluence of the Volga and Tvertsa rivers" / "180 kilometres (110 mi) northwest of Moscow"(「モスクワとサンクトペテルブルクの間」「西部」は書かれていない) | 「ヴォルガ川とトヴェルツァ川が合わさる所の都市。モスクワの北西約180kmにある」に直した |
| | smolensk | 一言の解説 | "located on the Dnieper River, 360 kilometers (220 mi) west-southwest of Moscow" | 「ロシア西部」を「モスクワの西南西」に直した |
| | bryansk | 一言の解説 | "situated on the Desna River" / "379 kilometers (235 mi) southwest of Moscow" | 「ロシア西部」を「モスクワの南西」に直した |
| | belgorod | 一言の解説 | "approximately 40 kilometers (25 mi) north of the border with Ukraine" | 「ロシア南西部、…国境に近い」を「ロシアの、ウクライナとの国境の北約40kmにある」に直した |
| | tula | 一言の解説 | "located 193 kilometers (120 mi) south of Moscow" | 「ロシア西部」を「モスクワの南」に直した |
| | kaluga | 一言の解説 | "It stands on the Oka River 150 kilometers (93 mi) southwest of Moscow." | 「ロシア西部」を「モスクワの南西」に直した |
| | edirne | 一言の解説 | "Situated 7 km (4.3 mi) from the Greek and 20 km (12 mi) from the Bulgarian borders"(北西にあるのは県の中での位置) | 「トルコの東トラキアにある町。ギリシャとの国境から約7km、ブルガリアとの国境から約20km」に直した |
| | edirne | 歴史上の出来事 | "the second capital city of the Ottoman Empire from the 1360s to 1453" / "The exact date of the Ottoman conquest of Adrianople is disputed" | 「1365年ごろから」を「1360年代から」に直した |

## 出典が開けない項目

なし。下書きが挙げた記事名のうち、次は曖昧さ回避のページや記事がないものだったが、照合した AI が正しい記事で確かめた(下の「照合に使った記事」は正しい記事名にしてある)。

- osijek: Siege of Osijek(曖昧さ回避)→ Battle of Osijek
- ohrid: Natural and Cultural Heritage of the Ohrid region(記事がない)→ Lake Ohrid・List of World Heritage Sites in North Macedonia
- shkoder: Siege of Shkodra (1478–1479)(記事がない)→ Siege of Shkodra

## 一致としたが、見ておくとよい項目

照合した AI が一致に数えたもの。直さなくてよいが、気になれば決めてほしい。

- burgas(人口): 210,000 は記事の "210,382 inhabitants"(市域)と一致。2021年の国勢調査の 189,741 とは約11%の差。
- ruse(人口): 140,000 は自治体の 137,159 と一致。市域の 121,168 とは約16%の差。
- kharkiv(人口): 1,400,000 は記事の 1,421,125(2022年、全面侵攻の前)と一致。今の人口は違う可能性がある。
- kazanlak(一言の解説): 「ブルガリア中部」は Kazanlak の記事になく、Thracian Tomb of Kazanlak・Rose Valley の記事で確かめた。

## 照合に使った記事

| 駅 | 記事 |
|---|---|
| rijeka | Rijeka; Free State of Fiume |
| dubrovnik | Dubrovnik; Republic of Ragusa |
| osijek | Osijek; Battle of Osijek |
| zadar | Zadar; Sea organ |
| mostar | Mostar; Stari Most |
| banja-luka | Banja Luka; 1969 Banja Luka earthquake |
| novi-sad | Novi Sad |
| nis | Niš; Constantine the Great |
| kragujevac | Kragujevac |
| smederevo | Smederevo; Smederevo Fortress |
| pristina | Pristina; 2008 Kosovo declaration of independence |
| ohrid | Ohrid; Lake Ohrid; List of World Heritage Sites in North Macedonia |
| shkoder | Shkodër; Siege of Shkodra |
| gjirokaster | Gjirokastër; Enver Hoxha |
| burgas | Burgas; Eastern Rumelia; Lukoil Neftochim Burgas |
| veliko-tarnovo | Veliko Tarnovo; Second Bulgarian Empire |
| kazanlak | Kazanlak; Thracian Tomb of Kazanlak; Rose Valley, Bulgaria |
| ruse | Ruse, Bulgaria; Giurgiu–Ruse Friendship Bridge |
| timisoara | Timișoara; Romanian revolution |
| iasi | Iași |
| brasov | Brașov |
| sibiu | Sibiu |
| constanta | Constanța; Ovid; Port of Constanța |
| pitesti | Pitești; Automobile Dacia |
| craiova | Craiova; Treaty of Craiova |
| suceava | Suceava; Painted churches of northern Moldavia; Iași |
| balti | Bălți |
| kharkiv | Kharkiv |
| dnipro | Dnipro |
| zaporizhzhia | Zaporizhzhia; Dnieper Hydroelectric Station |
| poltava | Poltava; Battle of Poltava |
| vinnytsia | Vinnytsia |
| chernivtsi | Chernivtsi; Residence of Bukovinian and Dalmatian Metropolitans |
| uzhhorod | Uzhhorod |
| chernihiv | Chernihiv; Principality of Chernigov |
| kryvyi-rih | Kryvyi Rih; Volodymyr Zelenskyy |
| brest-by | Brest, Belarus; Treaty of Brest-Litovsk |
| vitebsk | Vitebsk; Marc Chagall |
| gomel | Gomel |
| hrodna | Grodno; Grodno Sejm |
| kaliningrad | Kaliningrad |
| murmansk | Murmansk |
| apatity | Apatity |
| kem | Kem, Russia |
| petrozavodsk | Petrozavodsk |
| vyborg | Vyborg |
| veliky-novgorod | Veliky Novgorod; Novgorod Republic |
| pskov | Pskov |
| tver | Tver |
| smolensk | Smolensk; Battle of Smolensk (1812) |
| bryansk | Bryansk |
| kursk | Kursk; Battle of Kursk |
| belgorod | Belgorod |
| tula | Tula, Russia; Tula Arms Plant |
| kaluga | Kaluga; Konstantin Tsiolkovsky |
| edirne | Edirne |
