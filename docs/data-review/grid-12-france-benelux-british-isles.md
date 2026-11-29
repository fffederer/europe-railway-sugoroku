# 照合の結果: 格子の盤面 12 フランス・ベネルクス・イギリス・アイルランド・アイスランドの新しい駅の解説

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。課題は `.scratch/europe-map-grid/issues/12-info-france-benelux-british-isles.md`。

- 対象: 課題06で足した71駅の解説213項目(人口・一言の解説・歴史上の出来事。`src/board/station-info.ts`)。国名は駅の国コードから出す。クイズは別の作業(`.scratch/quiz-rework/`)で作るので、この71駅は持たない。
- 照合: 下書きとは別の AI(4つのサブエージェントが17〜18駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-29)。人口は、記事の市(コミューン・自治体)の人口と ±10% 以内かを見た。
- 結果: 一致205件、一致しない8件(食い違い8件、出典が開けない0件)

一致しなかった8件は、照合した AI が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 食い違い(8件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。

| 確認 | 駅 | 項目 | 記事の記述 | 反映した内容 |
|---|---|---|---|---|
| | nantes | 歴史上の出来事 | Edict of Nantes: "granted certain religious tolerance to the Protestant Huguenots"(公の礼拝は決められた場所に限られた) | 「プロテスタントに信仰の自由を認めた」を「一定の信仰の自由」に直した |
| | rennes | 歴史上の出来事 | Rennes: "destroyed most of the timber-framed houses in the northern part of the city" | 「町の中心の大部分」を「町の北部に並んでいた木組みの家の大部分」に直した |
| | reims | 一言の解説 | Reims: "lies on the northern edge of the Champagne wine region" / "one of the centres of champagne production"(地方の中心の都市という記述はない) | 「シャンパーニュ地方の北の端にある都市。シャンパン作りの中心地の1つ。」に直した |
| | bastia | 歴史上の出来事 | Bastia: "originated on the rock where a tower was built (a bastiglia, hence its name)"。注に "The foundation of Bastia is generally fixed on the year 1378"。1380年と「総督」は記事にない | 年と築いた人を消し、「ジェノヴァの人々が岩の上に築いた塔(バスティーリア)が、町の名前の由来になった。」に直した |
| | sheffield | 歴史上の出来事 | Sheffield: "Stainless steel was invented by Harry Brearley in 1912." / Harry Brearley: "produced by Brearley in an electric furnace on 13 August 1913"(記事どうしで年が違う) | 年を「20世紀の初め」に直した |
| | dover | 人口 | Dover: "In 2024 it had an estimated population of 44,209." | 32,000 を 44,000 に直した |
| | aberdeen | 人口 | Aberdeen: "For Aberdeen City council area, the population estimate is 230,180 (2025)."(市街地だけなら 198,590) | 200,000 を自治体の 230,000 に直した |
| | carlisle | 一言の解説 | Carlisle: "founded as a Roman settlement called Luguvalium to serve forts along Hadrian's Wall"(「西の端に近い」とは書かれていない) | 「ハドリアヌスの長城の西の端に近い」を「長城の沿いにある」に直した |

## 一致としたが、見ておくとよい項目

照合した AI が一致に数えたもの。直さなくてよいが、気になれば決めてほしい。

- holyhead(歴史上の出来事): Caer Gybi (fort) は "believed to have been built between the late 3rd-century or early 4th-century"。「4世紀ごろ」はおおむね合うとして一致に数えた。
- nottingham(歴史上の出来事): 下書きが挙げた Nottingham・First English Civil War の記事には書かれておらず、English Civil War の記事の "raising the royal standard there on 22 August 1642" で確かめた。
- carlisle(歴史上の出来事): Carlisle Castle は "first built during the reign of William II in 1092"、Carlisle は "construction of Carlisle Castle began in 1093"(記事どうしで1年違う)。1092年のまま。
- besancon(歴史上の出来事): 城塞を築いた年が記事によって違う(1678年から/1668〜1683年)。「17世紀の末」のまま。
- groningen(歴史上の出来事): Groningen gas field は "the largest methane field in Europe"(注でロシア沖の Shtokman ガス田を除く)。「ヨーロッパ最大の天然ガス田」のまま。
- liege(歴史上の出来事): Liège は "from 985 till 1794"、Prince-Bishopric of Liège は980年〜1795年。後者に合わせた「980年から1795年まで」のまま。
- birmingham(歴史上の出来事): ボールトン・アンド・ワットの工場の1つ(Soho Foundry)は市の外の Smethwick にある。Birmingham の記事が蒸気機関の開発をこの町の功績としているので、そのまま。
- leeds(人口): 810,000 は City of Leeds 地区の人口(市街地だけなら 536,280)。

## 照合に使った記事

| 駅 | 記事 |
|---|---|
| nantes | Nantes; Edict of Nantes |
| rennes | Rennes |
| brest | Brest, France |
| le-havre | Le Havre |
| rouen | Rouen; Joan of Arc |
| caen | Caen |
| calais | Calais; Siege of Calais (1346–1347) |
| amiens | Amiens; Amiens Cathedral; Treaty of Amiens |
| reims | Reims |
| metz | Metz |
| nancy | Nancy, France; Place Stanislas |
| dijon | Dijon; Duchy of Burgundy |
| besancon | Besançon; Fortifications of Vauban |
| grenoble | Grenoble |
| clermont-ferrand | Clermont-Ferrand; Council of Clermont |
| limoges | Limoges; Limoges porcelain |
| tours | Tours; Battle of Tours |
| orleans | Orléans |
| le-mans | Le Mans |
| la-rochelle | La Rochelle |
| bayonne | Bayonne |
| lourdes | Lourdes |
| carcassonne | Carcassonne |
| perpignan | Perpignan |
| montpellier | Montpellier; University of Montpellier |
| nimes | Nîmes; Maison Carrée |
| avignon | Avignon |
| toulon | Toulon; Siege of Toulon |
| ajaccio | Ajaccio |
| bastia | Bastia |
| chamonix | Chamonix |
| cognac | Cognac, Charente |
| ghent | Ghent |
| bruges | Bruges |
| liege | Liège; Prince-Bishopric of Liège |
| namur | Namur; Siege of Namur (1692) |
| charleroi | Charleroi |
| leuven | Leuven |
| the-hague | The Hague; Hague Conventions of 1899 and 1907 |
| utrecht | Utrecht |
| eindhoven | Eindhoven; Philips |
| groningen | Groningen; Groningen gas field |
| maastricht | Maastricht |
| arnhem | Arnhem |
| monaco | Monaco |
| birmingham | Birmingham; Boulton & Watt |
| glasgow | Glasgow |
| leeds | Leeds; Marks & Spencer |
| newcastle | Newcastle upon Tyne |
| york | York |
| sheffield | Sheffield; Harry Brearley |
| nottingham | Nottingham; First English Civil War; English Civil War |
| bristol | Bristol; John Cabot |
| oxford | Oxford; University of Oxford |
| cambridge | Cambridge |
| southampton | Southampton; Titanic |
| dover | Dover; Dover Castle |
| plymouth | Plymouth; Mayflower |
| penzance | Penzance; Raid on Mount's Bay |
| aberdeen | Aberdeen |
| inverness | Inverness; Battle of Culloden |
| swansea | Swansea |
| holyhead | Holyhead; Caer Gybi (fort) |
| norwich | Norwich |
| carlisle | Carlisle; Carlisle Castle |
| derry | Derry |
| stoke | Stoke-on-Trent; Wedgwood |
| galway | Galway |
| limerick | Limerick; Treaty of Limerick |
| waterford | Waterford |
| seydisfjordur | Seyðisfjörður |
