# 照合の結果: 格子の盤面 14 イベリア半島・イタリア・ギリシャと周辺の新しい駅の解説

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。課題は `.scratch/europe-map-grid/issues/14-info-iberia-italy-greece.md`。

- 対象: 課題08で足した69駅の解説207項目(人口・一言の解説・歴史上の出来事。`src/board/station-info.ts`)。国名は駅の国コードから出す。クイズは別の作業(`.scratch/quiz-rework/`)で作るので、この69駅は持たない。
- 照合: 下書きとは別の AI(4つのサブエージェントが16〜18駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-29)。人口は、記事の市(自治体)の人口と ±10% 以内かを見た。課題13の反省から、文の一部でも記事にないもの、その年の称号、記事どうしで年が食い違うものも食い違いに数えるよう、厳しめに頼んだ。
- 結果: 一致178件、一致しない29件(食い違い29件、出典が開けない0件)。29件のうち2件(granada・castellon)は、照合のあとのコードレビューで見つかった

一致しなかった29件は、照合した AI(またはレビュー)が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 食い違い(29件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。

| 確認 | 駅 | 項目 | 記事の記述 | 反映した内容 |
|---|---|---|---|---|
| | granada | 歴史上の出来事 | Fall of Granada: "considered in traditional Spanish historiography as the final war of the Reconquista"(下書きは「レコンキスタが終わった」と言い切っていた。照合では一致、レビューで指摘) | 「攻め落とした。この戦いは、レコンキスタの最後の戦いとされる」に直した |
| | castellon | 一言の解説 | タイル産業は Castellón de la Plana の記事になく、県の記事(Province of Castellón)にだけある(照合では一致、レビューで指摘) | 「陶磁器のタイル産業が盛ん」を消した |
| | jerez | 歴史上の出来事 | Jerez de la Frontera: "Jerez was conquered by the Crown of Castile in 1261"。1264年はイスラム教徒の反乱を抑えた年(見どころの一覧には "Alfonso X's conquest of the city in 1264" ともあり、記事の中で年が割れる) | 「1264年に攻め落とした」を「1261年に攻め落とし、1264年にはイスラム教徒の反乱を抑えた」に直した |
| | salamanca | 歴史上の出来事 | University of Salamanca: "the oldest university in the Hispanic world"(「スペインで最も古い」とは書かれていない) | 「スペインで最も古い」を「スペイン語圏で最も古い」に直した |
| | valladolid | 一言の解説 | "roughly in the centre of the northern half of the Iberian Peninsula's Meseta Central"(「北西部」は記事にない) | 「スペイン北西部」を「スペイン北部の内陸」に直した |
| | oviedo | 歴史上の出来事 | Kingdom of Asturias: "Alfonso II chose his birthplace of Oviedo as the capital of the kingdom (circa 789)." | 「9世紀」を「8世紀の末、アルフォンソ2世が…都とした」に直した |
| | pamplona | 歴史上の出来事 | The Sun Also Rises: "helped to popularize the annual running of the bulls"(「世界に知られた」とまでは書かれていない) | 「世界に知られた」を「広く知られるようになった」に直した |
| | castellon | 歴史上の出来事 | James I granted a privilege in 1251 … "Tradition claims that the move was completed by the third Sunday of Lent, 1252." | 「1251年に許しを受け、1252年に…移ったと伝えられる」に直した |
| | coimbra | 人口 | "The population of the municipality at the 2021 census was 140,796." | 105,000 を 140,000 に直した |
| | faro | 人口 | 本文の冒頭は "as of 2024, had 80,316 inhabitants"、基本情報の欄は 70,347(記事の中で数が割れる) | 65,000 を、本文の数の 80,000 に直した |
| | aveiro | 歴史上の出来事 | "It was the opening of the artificial canals, completed in 1808, that allowed Aveiro to expand economically"(海への水路や港がよみがえったことは書かれていない) | 「1808年、人工の運河が完成し、町は経済的に発展し始めた」に直した |
| | santander | 一言の解説 | Banco Santander: "founded in 1857 as Banco de Santander"(銀行の名前が町に由来するとは書かれていない) | 「サンタンデール銀行の名前の由来」を「サンタンデール銀行が生まれた町」に直した |
| | setubal | 一言の解説 | "located on the northern bank of the Sado River estuary"、リスボンの南(「ポルトガル西部」は記事にない) | 「ポルトガル、リスボンの南、サド川の河口にある港町」に直した |
| | albacete | 歴史上の出来事 | "Albacete was the main headquarters of the International Brigades during the Spanish Civil War."(本部が置かれた年は書かれていない) | 「1936年、スペイン内戦で」を「スペイン内戦(1936〜1939年)で」に直した |
| | siena | 歴史上の出来事 | "before the Black Death in 1348, the city was home to 50,000 people" / Republic of Siena: "Siena was devastated by the Black Death of 1348"(人口が減ったとは書かれていない) | 「人口が大きく減った」を「町は大きな打撃を受けた」に直した |
| | catania | 歴史上の出来事 | "The city itself was largely saved by its walls that diverted most of the lava" / "in 1693 the city was nearly completely destroyed by a heavy 1693 Sicily earthquake" | 1669年の噴火を消し、「1693年の地震で町のほとんどが壊れ、バロック様式の町に建て直された」に直した |
| | bari | 歴史上の出来事 | Basilica of Saint Nicholas: "was built between 1087 and 1197"、基本情報の欄は着工1089(記事の中で年が割れる) | 「1087年に遺骸が運ばれ、のちにそれを納める聖堂が建てられた」に直した |
| | lecce | 歴史上の出来事 | "near Sant'Oronzo Square"(「町の中心」とは書かれていない) | 「町の中心の広場」を「サントロンツォ広場」に直した |
| | olbia | 歴史上の出来事 | Costa Smeralda: "Development of the area started in 1961" | 1962年を1961年に直した |
| | patras | 人口 | "a population of 215,922"(市、2021年。都市部は 173,600) | 170,000 を 216,000 に直した |
| | patras | 一言の解説 | "in the northern Peloponnese"(「北西岸」は記事にない) | 「北西岸」を「北部」に直した |
| | patras | 歴史上の出来事 | Rio–Antirrio Bridge: "It crosses the Rion Strait between the Gulf of Corinth and Gulf of Patras." | 「湾の入口に」を「コリンティアコス湾とパトラ湾の間の海峡に」に直した |
| | corinth | 一言の解説 | 町は "in the Peloponnese"。町が地峡の上にあるとは書かれていない | 「ペロポネソス半島の、コリントス地峡の近くにある町」に直した |
| | xanthi | 歴史上の出来事 | Xanthi: "on 4 October 1919 the Greek army … entered the city" / Western Thrace: "In late April 1920 … was given to Greece"(記事どうしで年が違う) | 「第一次世界大戦のあと、1919〜1920年にギリシャの領土になった」に直した |
| | rhodes | 人口 | "has a population of approximately 56,000" | 50,000 を 56,000 に直した |
| | rhodes | 一言の解説 | "is situated in the north-east tip of the island" | 「北の端」を「北東の端」に直した |
| | rhodes | 歴史上の出来事 | Knights Hospitaller: "Rhodes (1310–1522)" / Rhodes (city): "Pope Clement V confirmed their possession in 1309"(記事どうしで年が違う) | 「14世紀の初めから1522年のオスマン帝国による包囲まで」に直した |
| | corfu | 人口 | 町は "a population of 23,541 residents"、municipal unit は 40,047 | 32,000 を町の 24,000 に直した |
| | limassol | 人口 | 市は "with a population of 108,105"(都市部は 198,558) | 195,000 を市の 108,000 に直した |

## 出典が開けない項目

なし。下書きが挙げた記事名のうち、次は記事がない・曖昧さ回避のページだったが、照合した AI が正しい記事で確かめた(下の「照合に使った記事」は正しい記事名にしてある)。

- santander: Cabo Machichaco → SS Cabo Machichaco
- evora: Roman temple of Évora → Roman Temple of Évora
- verona: Verona Arena Festival → Arena di Verona Festival(転送)
- bergamo: Venetian Works of Defence between the 16th and 17th Centuries → 正式な長い記事名。中身は検索結果の要約と Bergamo の記事("a UNESCO World Heritage Site since 9 July 2017")で確かめた
- marsala: Marsala(曖昧さ回避)→ Marsala, Sicily。「酒精強化ワイン」は Marsala wine で確かめた
- corinth: Corinth(曖昧さ回避)→ Corinth (modern city)

## 一致としたが、見ておくとよい項目

照合した AI が一致に数えたもの。直さなくてよいが、気になれば決めてほしい。

- a-coruna(一言の解説): インディテックスの本社は隣の自治体アルテイショにある(「近くにある」としている)。
- litochoro(歴史上の出来事): Litochoro の記事は1913年の登頂者としてギリシャ人のカカロスだけを挙げる。スイス人2人を含む初登頂は Mount Olympus・Christos Kakkalos の記事で確かめた。
- braga(人口): 195,000 は記事の 212,635 と約8%の差。

## 照合に使った記事

| 駅 | 記事 |
|---|---|
| zaragoza | Zaragoza |
| malaga | Málaga; Pablo Picasso |
| granada | Granada; Fall of Granada |
| cordoba | Córdoba, Spain; Caliphate of Córdoba |
| jerez | Jerez de la Frontera |
| toledo | Toledo, Spain; Alfonso VI of León and Castile |
| salamanca | Salamanca; University of Salamanca |
| valladolid | Valladolid; Christopher Columbus |
| burgos | Burgos; Burgos Cathedral |
| santiago-de-compostela | Santiago de Compostela; Camino de Santiago |
| a-coruna | A Coruña; Tower of Hercules; Inditex |
| vigo | Vigo; Battle of Vigo Bay |
| oviedo | Oviedo; Kingdom of Asturias |
| san-sebastian | San Sebastián; Siege of San Sebastián |
| pamplona | Pamplona; The Sun Also Rises |
| logrono | Logroño; Basque witch trials |
| murcia | Murcia; Caliphate of Córdoba |
| castellon | Castellón de la Plana; Province of Castellón |
| palma | Palma de Mallorca; James I of Aragon |
| merida | Mérida, Spain |
| santander | Santander, Spain; Banco Santander; SS Cabo Machichaco |
| tarragona | Tarragona; Tarraco |
| albacete | Albacete; International Brigades |
| coimbra | Coimbra; University of Coimbra |
| braga | Braga; Bom Jesus do Monte |
| aveiro | Aveiro, Portugal; Ria de Aveiro |
| faro | Faro, Portugal |
| evora | Évora; Roman Temple of Évora |
| setubal | Setúbal |
| covilha | Covilhã |
| genoa | Genoa; Christopher Columbus |
| verona | Verona; Verona Arena; Arena di Verona Festival |
| trieste | Trieste; Free Territory of Trieste |
| trento | Trento; Trentino-Alto Adige/Südtirol; Council of Trent |
| bolzano | Bolzano; Ötzi; South Tyrol Museum of Archaeology |
| bergamo | Bergamo; Venetian Works of Defence between the 16th and 17th centuries: Stato da Terra – Western Stato da Mar |
| brescia | Brescia; Ten Days of Brescia; Beretta |
| parma | Parma; Duchy of Parma |
| modena | Modena; Luciano Pavarotti |
| pisa | Pisa; Galileo Galilei |
| siena | Siena; Republic of Siena |
| perugia | Perugia; University of Perugia |
| ancona | Ancona |
| pescara | Pescara; Gabriele D'Annunzio |
| bari | Bari; Basilica of Saint Nicholas, Bari |
| lecce | Lecce |
| taranto | Taranto; Battle of Taranto |
| matera | Matera; Sassi di Matera |
| reggio-calabria | Reggio Calabria; 1908 Messina earthquake |
| catania | Catania |
| siracusa | Syracuse, Sicily; Archimedes; Siege of Syracuse (213–212 BC) |
| agrigento | Agrigento; Valle dei Templi |
| marsala | Marsala, Sicily; Marsala wine; Expedition of the Thousand |
| cagliari | Cagliari |
| olbia | Olbia; Costa Smeralda; Gallura |
| alba | Alba, Piedmont; Ferrero SpA |
| cremona | Cremona; Antonio Stradivari |
| la-spezia | La Spezia |
| vatican | Vatican City; Lateran Treaty |
| patras | Patras; Rio–Antirrio Bridge |
| litochoro | Litochoro; Mount Olympus; Christos Kakkalos |
| volos | Volos; Iolcus |
| kalambaka | Kalabaka; Meteora |
| corinth | Corinth (modern city); Corinth Canal |
| xanthi | Xanthi; Western Thrace |
| heraklion | Heraklion; Siege of Candia; Crete |
| rhodes | Rhodes (city); Knights Hospitaller |
| corfu | Corfu (city); Corfu |
| limassol | Limassol; Berengaria of Navarre |
