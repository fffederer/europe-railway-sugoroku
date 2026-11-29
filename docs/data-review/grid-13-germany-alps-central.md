# 照合の結果: 格子の盤面 13 ドイツ・アルプス・中欧の新しい駅の解説

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。課題は `.scratch/europe-map-grid/issues/13-info-germany-alps-central.md`。

- 対象: 課題07で足した77駅の解説231項目(人口・一言の解説・歴史上の出来事。`src/board/station-info.ts`)。国名は駅の国コードから出す。クイズは別の作業(`.scratch/quiz-rework/`)で作るので、この77駅は持たない。
- 照合: 下書きとは別の AI(4つのサブエージェントが18〜20駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-29)。人口は、記事の市(自治体)の人口と ±10% 以内かを見た。
- 結果: 一致224件、一致しない7件(食い違い7件、出典が開けない0件)。7件のうち3件(klagenfurt・poprad・bamberg)は、照合のあとのコードレビューで見つかった

一致しなかった7件は、照合した AI(またはレビュー)が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 食い違い(7件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。

| 確認 | 駅 | 項目 | 記事の記述 | 反映した内容 |
|---|---|---|---|---|
| | ulm | 一言の解説 | Ulm Minster: "It is the second-tallest church building in the world, with a steeple measuring 161.53 metres" / "The church's height was surpassed on 30 October 2025 by the Sagrada Família in Barcelona" | 「教会の塔として世界で最も高い」を「高さ約162メートルで、教会の塔として世界で2番目に高い」に直した |
| | friedrichshafen | 歴史上の出来事 | Zeppelin LZ 1: "the first successful experimental rigid airship" … "first flown from a floating hangar on Lake Constance" | 「最初の硬式飛行船」を「初めて飛行に成功した硬式飛行船LZ1」に直した |
| | zilina | 歴史上の出来事 | Žilina: "the autonomy of Slovakia within Czechoslovakia was declared in Žilina"。「ジリナ協定」(Žilina Agreement)という名前は記事になく、その記事もない | 「(ジリナ協定)」を消した |
| | bled | 歴史上の出来事 | Bled: "German King Henry II ceded ownership of the area in 1004 to Albuin, Bishop of Brixen."(皇帝になったのは1014年) | 「神聖ローマ皇帝」を「ドイツ王」に直し、司教の名前アルブインを足した |
| | bamberg | 歴史上の出来事 | ハインリヒ2世が皇帝になったのは1014年(Bled の記事と同じ)。1007年はドイツ王(レビューで指摘) | 「皇帝ハインリヒ2世」を「ドイツ王ハインリヒ2世」に直した |
| | klagenfurt | 歴史上の出来事 | Klagenfurt: 1518年に "ceded Klagenfurt to the Estates"。州都になったのがその年とは書かれていない("the duchy's new capital")(照合では一致としたが、手順では「記事に書かれていない」は食い違い) | 「、州都になった」を消した |
| | poprad | 歴史上の出来事 | Spiš: ジギスムントが担保に出し、1412–1772年。Poprad: "From 1412 to 1770"(記事どうしで終わりの年が違う) | 「1772年まで」を「18世紀の後半まで」に直した |

## 出典が開けない項目

なし。下書きが挙げた記事のうち、Žilina Agreement と Old Vine (Maribor) は記事がなかった。照合した AI はそれぞれ Žilina・Slovak People's Party と Maribor("the world's oldest grapevine")で確かめた(Žilina の食い違いは上の表のとおり)。

## 一致としたが、見ておくとよい項目

照合した AI が一致に数えたもの。直さなくてよいが、気になれば決めてほしい。

- saarbrucken(歴史上の出来事): 1957年に州都になったのは記事のとおり。ただし1947年から "capital of the new Saar state" でもあった。
- graz(歴史上の出来事): 大学の創立を、記事の本文は1585年、別の箇所は1586年とする。
- trier(歴史上の出来事): 歴史の節は "about 16 BC"、基本情報の欄は17 BC。
- gyor(歴史上の出来事): Battle of Raab は勝者を "Franco-Italian" とする。下書きの「ナポレオンの軍」はおおむね合う。
- bled(人口): 8,000 は記事の基本情報の欄(8,171、2014年)。同じ記事の人口推移の表は2021年を5,181とする。
- tokaj(人口): 4,000 は記事の3,649(2025年)と約9.6%の差で、±10% にぎりぎり収まる。
- mainz(歴史上の出来事): 「15世紀の半ば」は Johannes Gutenberg の "By 1450, the press was in operation" で確かめた。

- lausanne(一言の解説): 歴史上の出来事と同じ事実(IOC の本部)を書いていたので、解説を「レマン湖のほとりにある都市」にした(記事は "on the shores of Lake Geneva")。

## 照合に使った記事

| 駅 | 記事 |
|---|---|
| bremen | Bremen; Bremen City Hall |
| hanover | Hanover; George I of Great Britain |
| dusseldorf | Düsseldorf; Heinrich Heine |
| dortmund | Dortmund; Borussia Dortmund |
| bonn | Bonn |
| aachen | Aachen; Charlemagne |
| munster | Münster; Peace of Westphalia |
| bielefeld | Bielefeld; Dr. Oetker |
| leipzig | Leipzig; Monday demonstrations in East Germany |
| nuremberg | Nuremberg; Bavarian Ludwig Railway |
| kiel | Kiel; Kiel mutiny |
| lubeck | Lübeck; Hanseatic League |
| rostock | Rostock; University of Rostock |
| magdeburg | Magdeburg; Sack of Magdeburg |
| lubbenau | Lübbenau; Spreewald; Spreewald gherkins |
| weimar | Weimar; Weimar National Assembly |
| heidelberg | Heidelberg; Heidelberg University |
| karlsruhe | Karlsruhe |
| freiburg | Freiburg im Breisgau; University of Freiburg |
| friedrichshafen | Friedrichshafen; Zeppelin LZ 1 |
| ulm | Ulm; Ulm Minster; Albert Einstein |
| augsburg | Augsburg; Peace of Augsburg |
| regensburg | Regensburg; Perpetual Diet of Regensburg |
| mainz | Mainz; Johannes Gutenberg |
| wurzburg | Würzburg; Wilhelm Röntgen |
| fussen | Füssen; Neuschwanstein Castle |
| ingolstadt | Ingolstadt; University of Ingolstadt; Audi |
| bamberg | Bamberg; Rauchbier; Henry II, Holy Roman Emperor |
| kassel | Kassel; Brothers Grimm; documenta |
| wolfsburg | Wolfsburg |
| saarbrucken | Saarbrücken; Saar Protectorate |
| trier | Trier |
| koblenz | Koblenz |
| basel | Basel; University of Basel |
| lausanne | Lausanne; International Olympic Committee; President of the International Olympic Committee |
| lucerne | Lucerne; Chapel Bridge |
| la-chaux-de-fonds | La Chaux-de-Fonds |
| zermatt | Zermatt; Matterhorn |
| lugano | Lugano; Eurovision Song Contest 1956 |
| st-moritz | St. Moritz |
| graz | Graz; University of Graz |
| linz | Linz; Linzer torte |
| klagenfurt | Klagenfurt |
| hallstatt | Hallstatt; Hallstatt culture |
| bregenz | Bregenz; Bregenz Festival |
| krems | Krems an der Donau; Wachau |
| plzen | Plzeň; Pilsner Urquell |
| karlovy-vary | Karlovy Vary; Karlovy Vary International Film Festival |
| ceske-budejovice | České Budějovice; Budweiser Budvar Brewery |
| ostrava | Ostrava |
| olomouc | Olomouc; Holy Trinity Column in Olomouc |
| mlada-boleslav | Mladá Boleslav; Škoda Auto |
| liberec | Liberec; Ještěd Tower; Liberec Region |
| kosice | Košice |
| zilina | Žilina; Slovak People's Party |
| poprad | Poprad; Spiš |
| wroclaw | Wrocław |
| poznan | Poznań; 1956 Poznań protests |
| lodz | Łódź; Łódź Ghetto |
| szczecin | Szczecin |
| katowice | Katowice; 2018 United Nations Climate Change Conference |
| lublin | Lublin; Union of Lublin |
| torun | Toruń; Nicolaus Copernicus |
| bialystok | Białystok; L. L. Zamenhof |
| zakopane | Zakopane; Kasprowy Wierch |
| bielsko-biala | Bielsko-Biała |
| rzeszow | Rzeszów |
| olsztyn | Olsztyn; Olsztyn Castle |
| debrecen | Debrecen; Hungarian Declaration of Independence |
| szeged | Szeged |
| pecs | Pécs; University of Pécs; Zsolnay |
| gyor | Győr; Battle of Raab |
| kecskemet | Kecskemét; Zoltán Kodály |
| tokaj | Tokaj; Tokaji |
| siofok | Siófok; Emmerich Kálmán |
| maribor | Maribor |
| bled | Bled; Lake Bled |
