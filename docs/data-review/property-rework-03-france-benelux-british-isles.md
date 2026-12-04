# 照合の結果: 物件の作り直し 03 フランス・ベネルクス・イギリス・アイルランド・アイスランド

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。ルールは `docs/EUsugoroku_property_rules.md`。

- 対象: 格子の盤面の93駅の物件 365 行(同一物件をまとめた行。物件は492件)。照合したのは物件の題材と解説(価格・収益率・知名度・根拠の値はゲームの調整値で、照合の対象外)。
- 照合: 下書きとは別の AI(4つのサブエージェントが約90行ずつ担当)が、英語版 Wikipedia の記事の本文(wikitext)を開いて照合した(2026-12-02)。直した行のうち、記事か題材を替えた28行は、別のサブエージェントがもう一度照合した。
- 結果: 1回目は366行(照合のあとに2行を消して1行を足し、いまは365行)のうち一致273、食い違い68、出典が開けない25。2回目(28行)は一致24、食い違い4(直す案を反映した)。
- 下書き(記事名つき)は `.scratch/property-rework/drafts/03-*.txt`、表への書き込みは `scripts/property-prices/draft.ts`。

食い違いと出典が開けない項目は、照合した AI の直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、表を直してからこの一覧に書く。2026-12-04 に、利用者の指示ですべてを確認済みにした(103件)。

## 食い違い(68件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | antwerp | アントウェルペン港の倉庫 | Port of Antwerp-Bruges は港の運営会社の短い記事で、港の大きさの記述なし | アントウェルペン港は、ヨーロッパで2番目に大きい港。 記事を Port of Antwerp に替えて一致 |
| ✓ | ghent | クーベルドンの屋台 | "a soft, raspberry-flavored filling"(赤い液の記述なし) | 円すい形で、中にラズベリー風味の柔らかい詰め物が入ったベルギーの菓子。 |
| ✓ | bruges | チョコレートの店 | 記事に記述なし。"Choco-Story (chocolate museum)" だけ | ブルッヘには、チョコレートの博物館「チョコ・ストーリー」がある。 |
| ✓ | bruges | 運河の遊覧船 | "The Historic Centre of Bruges has been a UNESCO World Heritage Site since 2000"(運河の町としてではない) | ブルッヘの歴史地区は、2000年に世界遺産に登録された。 |
| ✓ | liege | リエージュ・ワッフルの店 | "a dense and heavy brioche, it contains pearl sugar"(甘いの記述なし) | 真珠のような粒状の砂糖を入れた、重く詰まったブリオッシュ生地のワッフル。 |
| ✓ | liege | ジュピラー(ビール)の醸造所 | "in the Jupille-sur-Meuse neighbourhood of Liège"(近くではなく市内の地区) | ジュピラーは、リエージュのジュピユ地区で造られる、ベルギーで最も売れるビール。 |
| ✓ | eindhoven | デザインウィーク | "around the last week of October ... nine-day event"(北ヨーロッパ最大の記述なし) | 毎年10月の終わりごろに、アイントホーフェンで9日間開かれるデザインの催し。 |
| ✓ | groningen | 天然ガス田 | 本文 "would cease by 1 October 2023"、情報欄 "2024" で記事の中で年が合わない | ヨーロッパ最大の天然ガス田で、地震が続いたため生産が打ち切られた。 |
| ✓ | arnhem | 森の国立公園 | "near ... Arnhem" / "one of the largest continuous nature reserves in the Netherlands" | アーネムの近くにある、オランダ最大級のひと続きの自然保護区の1つ。 |
| ✓ | arnhem | オランダ野外博物館 | "antique houses, farms, and factories"(風車の記述なし) | オランダ各地の古い家や農家、工場などを移築した野外博物館。 |
| ✓ | luxembourg | ラジオ局 RTL | "Europe's leading network of television channels and radio stations" | ルクセンブルクに本社を置く、ヨーロッパの有力な放送会社。 |
| ✓ | monaco | モンテカルロのカジノ | 開業 1865年7月、建物の完成 1863年 | 1863年に建物が完成した、モンテカルロのカジノ。 |
| ✓ | london | HSBC の本社 | "Europe's second-largest bank by assets" | ロンドンに本社を置く、資産額でヨーロッパ2番目の銀行。 |
| ✓ | birmingham | バルティの食堂 | "developed in Birmingham ... in the 1970s"(広まったではなく生まれた) | バルティは、1970年代にバーミンガムで生まれたカレー。 |
| ✓ | birmingham | キャドバリー・ワールド | "a visitor attraction in Bournville" / "not a factory tour" | バーミンガムのボーンヴィルにある、キャドバリーのチョコレートの展示施設。 |
| ✓ | newcastle | 炭鉱 | 「イギリス有数」の記述なし。"coalfields are associated with Northumberland and Durham" | ノーサンバーランドやダラムは、イギリスの炭田のある地域の1つだった。 |
| ✓ | york | ヨーク・ミンスター | "the second-largest Gothic cathedral of Northern Europe" | 北ヨーロッパで2番目に大きい、ゴシック様式の大聖堂。 |
| ✓ | sheffield | シェフィールド FC | "World's oldest existing association football club"(現存するが抜けていた) | 1857年に創設された、現存する世界最古のサッカークラブ。 |
| ✓ | bristol | クリフトン吊り橋 | "built to a design by ... Barlow and ... Hawkshaw, based on an earlier design by ... Brunel" | 技師ブルネルの設計をもとに造られた、エイヴォン峡谷に架かる吊り橋。 |
| ✓ | bristol | ロールス・ロイスの航空エンジン工場 | フィルトン・ブリストルの工場の記述なし | ロールス・ロイスは、航空機のエンジンを作るイギリスの会社。 |
| ✓ | oxford | アシュモレアン博物館 | "Britain's first public museum" / 大学の博物館では "world's second" | 1683年に開館した、イギリスで最初の公共の博物館。 |
| ✓ | dover | フェリーの埠頭 | "one of the world's busiest maritime passenger ports" | ドーヴァー港は、世界で最も忙しい旅客港の1つ。 |
| ✓ | aberdeen | 北海油田の基地 | "Aberdeen Airport is the world's busiest"(ヘリコプターの基地として) | アバディーン空港は、北海油田へ向かうヘリコプターの基地として世界で最も忙しい。(物件名を「北海油田のヘリコプター基地」に替えた) |
| ✓ | aberdeen | アバディーン・アンガス牛の牧場 | "naturally polled and solid black or red"(黒だけではない) | 角のない、黒または赤の肉牛の品種で、スコットランド北東部で生まれた。 |
| ✓ | inverness | 鮭の漁 | 「名産地」の記述なし。"Salmon was greatly valued in medieval Scotland" | スコットランドでは、中世からタイセイヨウサケが重んじられてきた。 |
| ✓ | swansea | ザルガイの漁 | Common cockle にペンクレイドの記述なし | スウォンジーの近くのペンクレイドは、ザルガイの漁で知られる村。 記事を Penclawdd に替えて一致 |
| ✓ | norwich | コールマンのマスタード工場 | 1814年に Norwich の南4マイルの Stoke Holy Cross で創業。2019年にノリッジの工場は閉鎖 | コールマンのマスタードは、1814年にノリッジの近くで作り始められ、160年にわたりノリッジで作られた。 |
| ✓ | norwich | ターキーの牧場 | 「ノーフォークは七面鳥で知られる」の記述なし。Bernard Matthews は七面鳥の食品が専門 | ノーフォークの会社バーナード・マシューズは、七面鳥の食品を専門に作る。 |
| ✓ | derry | 城壁 | "built ... between 1613 and 1619"(唯一完全に残るの記述なし) | 1613年から1619年に築かれた、デリーの町を囲む城壁。 |
| ✓ | derry | ハロウィンの祭り | "the first and longest-running Halloween carnival in the whole of Ireland"(ヨーロッパ最大級の記述なし) | デリーのハロウィンの祭りは、アイルランドで最初の、最も長く続くハロウィンのカーニバルとされる。 |
| ✓ | limerick | シャノン空港の免税店 | "became the world's first duty-free airport in 1947" | シャノン空港は、1947年に世界で最初の免税空港になった。 |
| ✓ | waterford | ウォーターフォード・クリスタルの工房 | いまの会社は1947年創業。1783年の会社は1851年に閉鎖 | ウォーターフォードのガラス作りは1783年にさかのぼり、いまの会社は1947年に創業した。 |
| ✓ | reykjavik | ハットルグリムス教会 | "the largest church in Iceland and second tallest building in the country" | 玄武岩の柱を思わせる形の、アイスランド最大の教会。 |
| ✓ | reykjavik | ブルーラグーン | "man-made" / "rich in salts"(海水の記述なし) | 近くの地熱発電所から出る、塩分を含んだ温かい水を使った人工の温泉。 |
| ✓ | belfast | リネンの店 | Irish linen の本文にベルファストの記述なし | アイリッシュ・リネンは、アイルランドと北アイルランドで作られる亜麻の織物。 |
| ✓ | marseille | カランクの遊覧船 | 石灰岩の入り江の記述なし。"between Marseille's southern arrondissements, Cassis and La Ciotat" | マルセイユ南部からカシ、ラ・シオタにかけての海岸に、2012年に設けられた国立公園。 |
| ✓ | lyon | ブションの食堂 | Bouchon (restaurant) は米国のレストランの記事(別の題材) | ブションは、ソーセージや豚肉などのリヨンの郷土料理を出す、リヨン独特の食堂。 記事を Bouchon に替えて一致 |
| ✓ | lyon | リュミエール研究所 | 「邸宅」の記述なし。"honours the contribution to filmmaking by Auguste and Louis Lumière" | 映画を発明したリュミエール兄弟の功績をたたえる、リヨンの映画の博物館。 |
| ✓ | lille | ブラドリーの露店 | "the largest flea market in Europe"(最大級ではなく最大) | 毎年9月の第1日曜日を含む週末に開かれる、ヨーロッパ最大の蚤の市。 |
| ✓ | lille | デカトロンの本社 | "started with a store in Lille"(リール近郊ではない) | デカトロンは、1976年にリールで1号店を開いた、スポーツ用品の小売りの会社。 |
| ✓ | strasbourg | クリスマスマーケットの屋台 | "one of the oldest Christmas markets in Europe"(フランスではなくヨーロッパ) | 1570年に始まった、ヨーロッパで最も古いクリスマスマーケットの1つ。 |
| ✓ | bordeaux | ボルドーワインのシャトー | "the second largest wine-growing area in France"(世界有数の産地の表現なし) | ボルドーは、フランスで2番目に大きなワインの産地で、世界で最も高価で名高いワインのいくつかを生む。 |
| ✓ | bordeaux | ブルス広場の水鏡 | 水を張って建物を映すという説明なし("with the Miroir d'eau" だけ) | ブルス広場の前には「水の鏡(ミロワール・ドー)」がある。 |
| ✓ | toulouse | トゥールーズ・ソーセージの店 | "a fresh sausage ... made from pork"(粗挽きの記述なし) | カスレにも使われる、トゥールーズ生まれの豚肉の生ソーセージ。 |
| ✓ | toulouse | サン・セルナン聖堂 | 「最大」の記述なし。"noted for the quality and quantity of its Romanesque sculpture" | ロマネスク様式の彫刻の質と量で知られる、トゥールーズの大きな聖堂。 |
| ✓ | nice | ソッカの屋台 | Socca はサッカーの一種の記事(別の題材) | ひよこ豆の粉で作る薄焼きの生地で、ニースではソッカと呼ばれる。 記事を Farinata に替えて一致 |
| ✓ | brest | 海軍の工廠 | "the second French naval base after the Toulon arsenal"(大西洋の拠点の記述なし) | ブレストの軍港は、トゥーロンに次ぐフランス第2の海軍基地。 |
| ✓ | le-havre | コンテナ港の埠頭 | "the largest container port"(最大級ではなく最大) | ル・アーヴル港は、フランス最大のコンテナ港。 |
| ✓ | le-havre | ル・アーヴル AC | "Le Havre AC was not founded in 1872" / サッカー部は1894年 | 1884年に創設されたスポーツクラブのサッカー部として、1894年に生まれたクラブ。 |
| ✓ | metz | ミラベルの果樹園 | "80% of global commercial production" | ロレーヌ地方は、黄色い小さなすもも「ミラベル」の、世界の商業生産の約8割を占める産地。 |
| ✓ | metz | メス大聖堂 | "the largest expanse of stained glass in the world"(ヨーロッパ最大級ではなく世界最大) | ステンドグラスの面積が世界最大の大聖堂。 |
| ✓ | nancy | ナンシー派美術館 | 家具・ガラスの記述なし。"works by all the major Art Nouveau artists of Nancy" | アール・ヌーヴォーの「ナンシー派」の芸術家たちの作品を集めた美術館。 |
| ✓ | besancon | 時計の工房 | 「19世紀」の記述なし。"the historical capital of watchmaking in France" | ブザンソンは、フランスの時計作りの歴史的な中心地。 |
| ✓ | grenoble | シュネデール・エレクトリックの工場 | Schneider Electric の記事にグルノーブルの記述なし | グルノーブルには、電気機器のシュネデール・エレクトリックの大きな拠点がある。 記事を Grenoble に替えて一致 |
| ✓ | clermont-ferrand | ミシュランのタイヤ工場 | 1832年創業の Barbier-Daubrée を1889年にミシュラン兄弟が引き継いだ | タイヤのミシュランは、1889年にミシュラン兄弟がクレルモン=フェランの会社を引き継いで始まった。 |
| ✓ | tours | ヴィランドリー城 | "Renaissance gardens"(フランス式の記述なし) | ルネサンス様式の庭園で知られる、ロワール渓谷の城。 |
| ✓ | bayonne | チョコレートの店 | 17世紀・フランスで初めての記述なし。ユダヤ人の共同体がチョコレート作りを伝えた | バイヨンヌは、スペインを追われたユダヤ人がチョコレート作りを伝えた、チョコレートで知られる町。 |
| ✓ | carcassonne | コルビエールのぶどう畑 | カルカソンヌの南東の記述なし。"this region's largest AOC"、赤が約95% | コルビエールは、ラングドック=ルションで最大の AOC で、ほとんどが赤ワイン。 |
| ✓ | perpignan | カタルーニャのアンチョビ | ペルピニャンの近く・塩漬けの記述なし。"famous for its anchovies" | コリウールは、アンチョビで知られる港町。(物件名を「コリウールのアンチョビ漁」に替えた) |
| ✓ | perpignan | バニュルスのぶどう畑 | 地中海沿いの記述なし。"terraces on the slopes of the Catalan Pyrenees" | カタルーニャのピレネー山脈の斜面の段々畑で造られる、甘口のワイン。 |
| ✓ | perpignan | マヨルカ王の宮殿 | "completing it in 1309" | 13世紀の終わりに建て始め、1309年に完成した、マヨルカ王の宮殿。 |
| ✓ | montpellier | ラングドックのぶどう畑 | "the single biggest wine-producing region in the world ... more than a third of France's total" | ラングドックは、フランスのワインの3分の1以上を造る、世界最大のワインの産地。 |
| ✓ | montpellier | モンペリエ大学の医学部 | "the world's oldest medical school still in operation"(1つではなく最古) | モンペリエの医学部は、現在も続く世界で最も古い医学部。 |
| ✓ | nimes | ペリエの工場 | ニームの近くの記述なし。"Vergèze, located in the Gard department" | 炭酸の入ったミネラルウォーター「ペリエ」は、ガール県のヴェルジェーズの泉の水。 |
| ✓ | toulon | ムール貝の養殖 | Mussel の記事にトゥーロンの記述なし | プロヴァンスは、ロゼワインを主に造るワインの産地。(物件名を「プロヴァンスのロゼのぶどう畑」に替えた) 題材をプロヴァンスのロゼ(Provence wine)に替えて一致 |
| ✓ | toulon | ファロン山のロープウェイ | 北にの記述なし。"overlooking the city and roadstead of Toulon ... 584m" | トゥーロンの町と湾を見下ろす、標高584mの山。 |
| ✓ | ajaccio | 栗の林 | 栗の粉の記述なし。"Chestnuts are the main ingredient in ... pulenta castagnina and cakes" | コルシカ島には栗の林が多く、栗はポレンタや菓子の材料になる。 |
| ✓ | chamonix | メール・ド・グラス氷河の登山鉄道 | "the longest and largest glacier in France"(支流を含めて) | 支流の氷河を含めると、フランスで最も長く大きいとされる氷河。 |

## 出典が開けない(25件)

| 確認 | 駅 | 物件名 | 状況 | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | brussels | プラリネのチョコレート店 | Praline (chocolate) の記事がない | 1912年に、ブリュッセルのジャン・ノイハウス2世が、中に詰め物をしたチョコレート「プラリネ」を考えた。 記事を Neuhaus (chocolatier) に替え、ノイハウス2世と直して一致 |
| ✓ | ghent | ゲント祭り | Ghent Festival の記事がない | 毎年7月に10日間開かれる、ヨーロッパ最大級の街の祭り。 記事を Gentse Feesten に替えて一致("one of the biggest ... festivals in Europe") |
| ✓ | charleroi | 写真美術館 | Musée de la Photographie (Charleroi) の記事がない | シャルルロワには、写真の美術館がある。 記事を Charleroi に替え、「写真の美術館がある」として一致 |
| ✓ | leuven | ルーヴェン・カトリック大学 | 曖昧さ回避のページへ転送 | ルーヴェンの大学は、1425年に創立された。 物件名を「ルーヴェン大学」、記事を Old University of Leuven に替え、「1425年に創立」だけにして一致 |
| ✓ | utrecht | ミッフィーの博物館 | Nijntje Museum の記事がない | うさぎのミッフィーは、ユトレヒト生まれの絵本作家ディック・ブルーナが生んだ。 記事を Dick Bruna に替えて一致 |
| ✓ | maastricht | 書店になった教会 | Dominicanen Bookstore の記事がない | マーストリヒトには、13世紀のドミニコ会の教会を使った書店がある。 記事を Maastricht に替えて一致 |
| ✓ | cardiff | 石炭の取引所 | Coal Exchange, Cardiff の記事がない | カーディフの石炭取引所は、石炭の取引のために1888年に建てられた。 記事を Coal Exchange に替え、建てた年を1886年→1888年に直して一致 |
| ✓ | glasgow | 造船所 | Shipbuilding on the River Clyde の記事がない | クライド川の岸は、かつて造船で栄えた。 記事を River Clyde に替え、「世界有数」を消して一致 |
| ✓ | nottingham | ノッティンガム・レースの工場 | Nottingham lace の記事がない | ノッティンガムのレース・マーケットは、かつてレース産業の中心だった地区。 記事を Lace Market に替えて一致 |
| ✓ | oxford | マーマレードの店 | Frank Cooper's Oxford Marmalade の記事がない | オックスフォード・マーマレードは、1874年にフランク・クーパーの妻が作り始めた。 記事を Frank Cooper's に替えて一致 |
| ✓ | plymouth | 国立海洋水族館 | 曖昧さ回避のページ | イギリス最大の水族館。 記事を National Marine Aquarium, Plymouth に替えた("the largest aquarium in the UK" で一致) |
| ✓ | derry | ピース・ブリッジ | Peace Bridge (Derry) の記事がない | 2011年に開通した、フォイル川に架かる歩行者と自転車の橋。 記事を Peace Bridge (Foyle) に替えて一致 |
| ✓ | cork | バターの取引所 | Cork Butter Exchange の記事がない | コークは、バター取引所が栄えた19世紀に、世界最大のバターの輸出地だった。 記事を Cork Butter Museum に替え、「世界最大のバターの輸出地」に直して一致 |
| ✓ | toulouse | スミレの砂糖漬けの店 | Violette de Toulouse の記事がない | (消した) 物件を消し、トゥールーズ FC(記事 Toulouse FC)を足して一致 |
| ✓ | nantes | ブール・ナンテ(バタービスケット)の菓子店 | LU (biscuit) の記事がない | ビスケットの「LU」は、1846年にナントで創業した菓子の会社に始まる。 物件名を「LU のビスケットの店」、記事を LU (biscuits) に替えて一致 |
| ✓ | rennes | リス市場の朝市 | Marché des Lices の記事がない | (消した) 物件を消し、ガレットの店を3件→4件にした |
| ✓ | brest | オセアノポリス | Océanopolis の記事がない | ブレストには、海をテーマにした水族館オセアノポリスがある。 記事を Brest, France に替えて一致 |
| ✓ | calais | レースの工場 | Calais lace の記事がない | カレーは、レースの産業で知られる。 記事を Calais に替えて一致 |
| ✓ | amiens | 浮き庭園の畑 | Hortillonnages の記事がない | アミアンには、運河が縦横に走る湿地の菜園「オルティヨナージュ」がある。 記事を Amiens に替え、物件名を「オルティヨナージュの菜園」、「浮き島」を「運河が縦横に走る湿地」に直して一致 |
| ✓ | nancy | ベルガモットの飴の店 | Bergamote de Nancy の記事がない | ベルガモットの飴は、ナンシーの名物の菓子。 記事を Nancy, France に替えて一致 |
| ✓ | nancy | ガラス工芸の工房 | Daum (company) の記事がない | ガラス工芸のドームは、1878年からナンシーでガラスを作る会社。 記事を Daum (studio) に替えて一致 |
| ✓ | grenoble | クルミの果樹園 | Noix de Grenoble の記事がない | グルノーブルのクルミは、AOC に認められた名産品。 記事を Grenoble に替えて一致 |
| ✓ | la-rochelle | 牡蠣の養殖 | Marennes-Oléron oyster の記事がない | オレロン島は、質の良い牡蠣の産地として知られる。 Marennes-Hiers-Brouage でも確かめられず、物件名を「オレロン島の牡蠣の養殖」、記事を Oléron に替えて一致 |
| ✓ | la-rochelle | ラ・ロシェル水族館 | Aquarium La Rochelle の記事がない | ラ・ロシェルには、大きな水族館がある。 記事を La Rochelle に替えて一致。ただし記事の文 "a very big aquarium" には出典の要求({{cn}})が付いている |
| ✓ | bastia | カップ・コルスの酒蔵 | Cap Corse (apéritif) の記事がない | 「カップ・コルス」は、マテイ社が造るコルシカ島の有名な食前酒。 記事を Corsica に替え、"the famous Cap Corse apéritif produced by Mattei" にそって直した(キナの皮の記述は消した) |

## 照合したあとに直した物件(照合の対象外の変更)

- liverpool「アルバート・ドック」: 来訪者数が複合施設全体の数(約600万)になり価格が高く出たので、名所(観光・換算表)ではなく「アルバート・ドックの倉庫」(商業、5億)にした。解説は照合で一致したまま。換算表から外してよいかは、ルールの振り返りで決める。
- コードのレビュー(仕様の観点)の指摘で、価格・収益率・件数だけを直した(題材と解説は変えていない)。
  - perpignan: 別々の3物件で3件の駅にしていたのを、アンチョビ漁×2・ぶどう畑×2・宮殿の5件にした(3件の駅は同一物件×3のため)。
  - brussels「アトミウム」: 換算表を使っていなかったので、来訪者数(約60万)と言語版の数(52)で出した(20億→250億)。
  - metz「ポンピドゥー・センター・メス」: 近年の施設なので建設費(約7千万ユーロ)に合わせた(30億→110億)。
  - 醸造所・蒸留所・取引所・市場に、店の収益率(60〜80%)を付けていたのを、5章の表(店以外は5%、同一物件は8〜10%、4件以上は15〜50%)にそろえた: シャンパン・コニャック(8000万×4)80%→30%、カルヴァドス(×3)・コンテの熟成庫(×3)・スペイサイドの蒸留所(×2)60%→10%、プリマス・ジン(×2)60%→8%、ブリストルのサイダー(×2)80%→8%、カンティヨン・ジュピラー・ジェムソン・ブルターニュのシードル・コークのバター取引所とイングリッシュ・マーケット→5%。

## 近年の施設の建設費

近年の施設は換算表を使わず、建設費に合わせた(5章)。物件データの表には建設費の列がないので、ここに記録する(1ユーロ約160円、1ポンド約190円で換算し、刻みに切り捨て。概数で、照合の対象外)。

| 駅 | 物件 | 建設費 | 価格 |
|---|---|---|---|
| cardiff | プリンシパリティ・スタジアム | 約1億2100万ポンド | 200億 |
| belfast | タイタニック・ベルファスト | 約7700万ポンド | 140億 |
| metz | ポンピドゥー・センター・メス | 約7千万ユーロ | 110億 |

## 当たり物件と、話題性のある珍しい名物

収益率の目安を超える値を、例外として付けた物件(表の編集画面の警告はこの3件だけ)。

| 駅 | 物件 | 価格 | 収益率 | 理由 |
|---|---|---|---|---|
| monaco | モンテカルロのカジノ | 30億 | 10% | 当たり物件。カジノは儲かる施設の象徴 |
| liverpool | キャヴァーン・クラブ | 2億 | 10% | 当たり物件。ビートルズの聖地として人を集める |
| reykjavik | ハカールの店 | 1000万 | 150% | 話題性のある珍しい名物(発酵させたサメ) |

0%とマイナスの物件は、groningen「天然ガス田」(50億、−10%。地震が続いて生産を打ち切ったガス田)の1件。

## 集計

`npx vite-node scripts/property-prices/summarize.ts fr-benelux-british-isles` の出力(レビューの指摘を直したあと)。

| 項目 | 数字 | 目安 |
|---|---|---|
| 駅・物件 | 93駅・494件(365行) | — |
| 件数 | 3件 5駅(5%)、5件 75駅(81%)、8件 13駅(14%) | 3件は約10%(大きく下回ってよい) |
| 10億以下の物件 | 68% | 約80% |
| 同一物件 | 45% | — |
| 種別 | 食品 136、農林 46、水産 14、製造 68、商業 61、観光 97、文化 72 | — |
| 0%とマイナス | 1件 | 全体で10件以下 |
| 駅ごとの合計額 | 最高 17510億(パリ)、上位25% 473億、中央 150億、下位25% 42億、最低 3000万 | — |

10億以下の物件は目安(約80%)を下回る。企業と歴史のある名所は換算表で出すと、小さな名所(来訪者数10万人、格2〜3)でも20億以上になり、ほぼすべて10億を超えるため。ルールの振り返りで扱う。

## 振り返りのあとの変更(2026-12-04)

ルールの振り返り(`.scratch/property-rework/issues/03-france-benelux-british-isles.md` の「振り返りの結果」)で決まったことを表に当てた。上の「近年の施設の建設費」のポンピドゥー・センター・メスは、文化の施設の知名度4以上のルールで外れた。

- 外した物件: サッカークラブ16件(リバプール FC・マンチェスター・ユナイテッドは残す)、知名度3以下の文化の施設32件、フェリーの埠頭4駅、パリのバゲットのパン屋とロンドンのフィッシュ・アンド・チップスの店・トワイニングの紅茶店・アーセナル(利用者の選択)、アルバート・ドックの倉庫(アンフィールドを入れて5件にするため)。
- 足した物件: 名物の店など43件(パリ・ロンドンの選択の6件とアンフィールドを含む)。下の「振り返りのあとの照合」で照合した。
- 件数だけ変えた物件: 港・遊覧船・ロープウェイ・パント遊びを1件に。駅の件数を保つため、産地の工房・名物の店・畑の件数を増やした(マルセイユ石けん、カヌレ、プロヴァンスのロゼ、シャルルロワのガラス、ゴーダ、干拓地の牧場、ストロープワッフル、エクルズ・ケーキ、ティールーム、シタビラメ、ラーヴァーブレッド、マーマレード)。メッス・モンペリエは3件の駅になった(ミラベル×3、ラングドックのぶどう畑×3)。
- ブランド単位の売上高(推定の概数、億ユーロ。照合の対象外): ルイ・ヴィトン 210、ペリエ 9、ミニ 90、コールマン 1、カーズ 0.5、ヨークのチョコレート工場(ラウントリー) 1。

### 振り返りのあとの照合

足した43件を、下書きとは別の AI が英語版 Wikipedia と照合した: 一致33件、食い違い10件。食い違いは修正案どおり直した(確認の列は利用者が ✓ を付ける)。

| 確認 | 駅 | 物件 | 食い違い | 反映した内容 |
|---|---|---|---|---|
| ✓ | toulouse | パステル(大青)の染物の店 | 栄えたのは「16世紀」でなく中世 | 「中世に〜栄えた」に直した |
| ✓ | le-havre | ホタテ貝の漁 | Pecten maximus にノルマンディーの記述がない | 記事を Normandy に替え「フランスで最大のホタテ貝の輸出地」 |
| ✓ | calais | カレー・レースの店 | Calais に「19世紀・機械編み」の記述がない | 記事を Cité de la Dentelle et de la Mode に替えた(1816年にリバーズ編み機が来た) |
| ✓ | clermont-ferrand | トリュファードの食堂 | トム・チーズでなくトム・フレッシュ。炒め合わせでなく、ガチョウの脂で焼く | 記事どおりに直した |
| ✓ | le-mans | ルエの地鶏の農場 | Loué に鶏の記述がない | 記事を Poularde に替え「ラベル・ルージュの肥育鶏(プラルド)」 |
| ✓ | arnhem | アルネムセ・メイスイェスの菓子店 | 「砂糖をまぶした楕円形」が英語版で確かめられない | 記事を Dutch cuisine に替え「アーネムの郷土の焼き菓子」 |
| ✓ | seydisfjordur | トナカイ肉の店 | Fauna of Iceland にトナカイの記述がない | 記事を Icelandic cuisine に替え「18世紀末に持ち込まれたトナカイが東部の高地にだけ野生ですむ」 |
| ✓ | london | バッキンガム宮殿 | チャールズ3世は住んでいない(クラレンス・ハウス) | 「君主のロンドンでの公邸とされてきた」 |
| ✓ | limerick | アイリッシュ・コーヒーの店 | フォインズは諸説の1つ | 「生まれたとされる」 |
| ✓ | monaco | バルバジュアンの店 | 記事名は Barbajuan。リヴィエラ・リグーリアにもある | 「モナコでは建国記念日(11月19日)に特に食べられる」 |

ほかに、記事名だけ替えたもの: Worstenbroodje → Brabantian worstenbroodje、Zuurvlees → Zoervleis(解説も「もとは馬肉」「アップルバター」に合わせた)。

### 集計(振り返りのあと)

| 項目 | 数字 | 目安 |
|---|---|---|
| 駅・物件 | 93駅・490件(353行) | — |
| 件数 | 3件 7駅(8%)、5件 73駅(78%)、8件 13駅(14%) | 3件は約10%(大きく下回ってよい) |
| 10億以下の物件 | 74%(振り返りの前は68%) | 約80% |
| 同一物件 | 48% | — |
| 種別 | 食品 169、農林 56、水産 16、製造 73、商業 37、観光 97、文化 42 | — |
| 0%とマイナス | 1件 | 全体で10件以下 |
| 駅ごとの合計額 | 最高 18620億(パリ)、上位25% 413億、中央 104億、下位25% 21億、最低 3000万 | — |

## 提案の採用と8件の駅を増やしたあとの変更(2026-12-04)

- パリ: ルイ・ヴィトンの本店・ロレアルの本社を外し、ディズニーランド・パリ(来訪者数 約1040万、ディズニーランド・パーク単独)とヴェルサイユ宮殿(約820万)を入れた。
- 無料の名所(美術館・博物館を除く)20件を「無料の来訪者数」にした(換算表で0.5を掛ける)。例: ノートルダム大聖堂 5000億→3100億、ストラスブール大聖堂 1500億→750億、グラン=プラス 1250億→620億。
- 換算表を使わない観光・文化の物件を A・B・C で決め直した(上の「近年の施設の建設費」は使わなくなった)。
  - A(来訪者数で換算表。概数): モハーの断崖 160万、ブルーラグーン 130万、バーガーズ動物園 150万、タイタニック・ベルファスト 80万、ラ・ロシェル水族館 80万、機械仕掛けの象 60万、キャドバリー・ワールド 50万、オセアノポリス 40万、シテ・ド・レスパス 30万、国立海洋水族館 30万、ビートルズ・ストーリー 25万、ミッフィーの博物館 15万、プリンシパリティ・スタジアム(見学の推定) 10万。英語版の記事がないミッフィーの博物館・オセアノポリス・ラ・ロシェル水族館は格1(解説は前の記事で照合したもの)。
  - B(運営会社の売上高): モンテカルロのカジノ(SBM 約7億ユーロ、70億)、モンブランのロープウェイ(モンブラン社 約1億ユーロの推定、10億。観光の物件なので根拠の列には書かない)。
  - C(知名度に応じた幅): ゲント祭り・デザインウィーク・ピース・ブリッジ 1億、キューブハウス・エンジェル・オブ・ザ・ノース・メイフラワー号の出港の階段 1億、国際司法裁判所・欧州司法裁判所 10億、オックスフォード大学・ケンブリッジ大学 30億。
- 30駅を5件→8件にした。名物の店などを51件足し、既にある安い物件を重ねた。リバプールは、やむなく外したアルバート・ドックの倉庫を戻した。

### 8件の駅を増やしたあとの照合

足した51件を、下書きとは別の AI が英語版 Wikipedia と照合した: 一致48件、出典不足3件。出典不足は修正案どおり直した。

| 確認 | 駅 | 物件 | 食い違い | 反映した内容 |
|---|---|---|---|---|
| ✓ | avignon | ラベンダーの畑 | Lavandula にプロヴァンスの畑の記述がない | 記事を Sault, Vaucluse に替え「アヴィニョンの東のソーは、アルビオン高原に広がるラベンダー畑で知られる」 |
| ✓ | nimes | ブランダードの食堂 | 記事はニームでなくルシヨン・ラングドック・プロヴァンスの名物とする | 「ラングドック地方やプロヴァンス地方の名物料理」 |
| ✓ | the-hague | シェフェニンゲンのニシン漁 | Scheveningen にニシンの記述がない | 記事を The Hague に替え「シェフェニンゲンには、毎年その年の初物のニシンが水揚げされる」 |

ほかに補足を受けて直したもの: マーフィーズのスタウトの記事を Murphy's Brewery に(1856年の創業はこちらにある)、ドリシーンの血を「牛・豚・羊など」に。

### 集計(8件の駅を増やしたあと)

| 項目 | 数字 | 目安 |
|---|---|---|
| 駅・物件 | 93駅・580件(403行) | — |
| 件数 | 3件 7駅(8%)、5件 43駅(46%)、8件 43駅(46%) | 5件と8件は同じくらい |
| 10億以下の物件 | 77% | 約80% |
| 同一物件 | 50% | — |
| 種別 | 食品 230、農林 66、水産 19、製造 77、商業 47、観光 99、文化 42 | — |
| 0%とマイナス | 1件 | 全体で10件以下 |
| 駅ごとの合計額 | 最高 22910億(パリ)、上位25% 503億、中央 113億、下位25% 22億、最低 3000万 | — |

## 照合に使った記事

一致した行も含め、いまの表の全行で、照合に使った英語版 Wikipedia の記事。

| 駅 | 物件名 | 記事 |
|---|---|---|
| brussels | ワッフルの店 | Brussels waffle |
| brussels | プラリネのチョコレート店 | Neuhaus (chocolatier) |
| brussels | グラン=プラス | Grand-Place |
| brussels | アトミウム | Atomium |
| brussels | EU の本部ビル | Berlaymont building |
| brussels | カンティヨン醸造所 | Cantillon Brewery |
| antwerp | フリットの店 | French fries |
| antwerp | ダイヤモンドの研磨工房 | Antwerp diamond district |
| antwerp | ルーベンスの家 | Rubenshuis |
| antwerp | 聖母大聖堂 | Cathedral of Our Lady (Antwerp) |
| antwerp | アントウェルペン中央駅 | Antwerpen-Centraal railway station |
| antwerp | アントウェルペン港の倉庫 | Port of Antwerp |
| ghent | クーベルドンの屋台 | Cuberdon |
| ghent | ゲントの鐘楼 | Belfry of Ghent |
| ghent | 聖バーフ大聖堂 | St Bavo's Cathedral, Ghent |
| ghent | フランドル伯の城 | Gravensteen |
| ghent | ゲント祭り | Gentse Feesten |
| bruges | レース編みの店 | Bobbin lace |
| bruges | チョコレートの店 | Bruges |
| bruges | ブルッヘの鐘楼 | Belfry of Bruges |
| bruges | 運河の遊覧船 | Bruges |
| liege | リエージュ・ワッフルの店 | Liège waffle |
| liege | ジュピラー(ビール)の醸造所 | Jupiler |
| liege | FN ハースタルの工場 | FN Herstal |
| namur | ナミュールの城塞 | Citadel of Namur |
| namur | ムーズ川の観光船 | Meuse |
| namur | フェリシアン・ロップス美術館 | Félicien Rops |
| namur | ワロン政府の公邸 | Élysette |
| charleroi | 炭鉱 | Bois du Cazier |
| charleroi | ガラス工場 | Charleroi |
| charleroi | 写真美術館 | Charleroi |
| leuven | ステラ・アルトワの酒場 | Stella Artois |
| leuven | アンハイザー・ブッシュ・インベブの本社 | AB InBev |
| leuven | ルーヴェン市庁舎 | Leuven Town Hall |
| leuven | ルーヴェン大学 | Old University of Leuven |
| amsterdam | ゴーダ・チーズの店 | Gouda cheese |
| amsterdam | 運河の花市場 | Bloemenmarkt |
| amsterdam | ハイネケンの醸造所 | Heineken N.V. |
| amsterdam | アムステルダム国立美術館 | Rijksmuseum |
| amsterdam | ゴッホ美術館 | Van Gogh Museum |
| amsterdam | アンネ・フランクの家 | Anne Frank House |
| amsterdam | アヤックス | AFC Ajax |
| amsterdam | 運河の家並み | Canals of Amsterdam |
| rotterdam | ハーリングの屋台 | Soused herring |
| rotterdam | マルクトハル | Markthal |
| rotterdam | キューブハウス | Cube houses |
| rotterdam | ロッテルダム港の埠頭 | Port of Rotterdam |
| rotterdam | フェイエノールト | Feyenoord |
| rotterdam | キンデルダイクの風車 | Kinderdijk |
| the-hague | チューリップの球根畑 | Tulip mania |
| the-hague | マウリッツハイス美術館 | Mauritshuis |
| the-hague | 国際司法裁判所 | Peace Palace |
| the-hague | シェフェニンゲンの浜 | Scheveningen |
| utrecht | ミッフィーの博物館 | Dick Bruna |
| utrecht | ドム塔 | Dom Tower of Utrecht |
| utrecht | 鉄道博物館 | Spoorwegmuseum |
| utrecht | ストロープワッフルの店 | Stroopwafel |
| eindhoven | フィリップスの工場 | Philips |
| eindhoven | ASML の工場 | ASML Holding |
| eindhoven | PSV アイントホーフェン | PSV Eindhoven |
| eindhoven | デザインウィーク | Dutch Design Week |
| eindhoven | アイントホーフェン工科大学 | Eindhoven University of Technology |
| groningen | マルティニ塔 | Martinitoren |
| groningen | 天然ガス田 | Groningen gas field |
| groningen | フローニンゲン美術館 | Groninger Museum |
| groningen | 干拓地の牧場 | Groningen (province) |
| maastricht | ヴラーイ(果物のタルト)の菓子店 | Vlaai |
| maastricht | マーストリヒト条約の議場 | Maastricht Treaty |
| maastricht | 聖セルファース聖堂 | Basilica of Saint Servatius |
| maastricht | 書店になった教会 | Maastricht |
| arnhem | 森の国立公園 | Hoge Veluwe National Park |
| arnhem | クレラー・ミュラー美術館 | Kröller-Müller Museum |
| arnhem | ジョン・フロスト橋 | John Frost Bridge |
| arnhem | バーガーズ動物園 | Burgers' Zoo |
| arnhem | オランダ野外博物館 | Netherlands Open Air Museum |
| luxembourg | ジュッド・マット・ガーデボウネンの食堂 | Judd mat Gaardebounen |
| luxembourg | モーゼルのぶどう畑 | Moselle wine |
| luxembourg | 旧市街と要塞 | Fortifications of Luxembourg |
| luxembourg | アルセロール・ミタルの本社 | ArcelorMittal |
| luxembourg | 欧州司法裁判所 | European Court of Justice |
| luxembourg | ラジオ局 RTL | RTL Group |
| monaco | モンテカルロのカジノ | Monte Carlo Casino |
| monaco | F1 モナコ・グランプリの観客席 | Monaco Grand Prix |
| monaco | 大公宮殿 | Prince's Palace of Monaco |
| monaco | 海洋博物館 | Oceanographic Museum |
| monaco | AS モナコ | AS Monaco FC |
| london | フィッシュ・アンド・チップスの店 | Fish and chips |
| london | トワイニングの紅茶店 | Twinings |
| london | ロンドン塔 | Tower of London |
| london | 大英博物館 | British Museum |
| london | ウェストミンスター寺院 | Westminster Abbey |
| london | ハロッズ | Harrods |
| london | アーセナル | Arsenal F.C. |
| london | HSBC の本社 | HSBC |
| cardiff | ウェルシュケーキの店 | Welsh cakes |
| cardiff | 石炭の取引所 | Coal Exchange |
| cardiff | カーディフ城 | Cardiff Castle |
| cardiff | プリンシパリティ・スタジアム | Millennium Stadium |
| manchester | エクルズ・ケーキの店 | Eccles cake |
| manchester | 綿織物の工場 | Cottonopolis |
| manchester | 科学産業博物館 | Science and Industry Museum |
| manchester | マンチェスター・ユナイテッド | Manchester United F.C. |
| manchester | マンチェスター・シティ | Manchester City F.C. |
| liverpool | スカウスの食堂 | Scouse (food) |
| liverpool | キャヴァーン・クラブ | The Cavern Club |
| liverpool | ビートルズ・ストーリー | The Beatles Story |
| liverpool | アルバート・ドックの倉庫 | Royal Albert Dock, Liverpool |
| liverpool | リバプール FC | Liverpool F.C. |
| edinburgh | ハギスの食堂 | Haggis |
| edinburgh | スコッチ・ウイスキーの店 | Scotch whisky |
| edinburgh | フリンジの劇場 | Edinburgh Festival Fringe |
| edinburgh | エディンバラ城 | Edinburgh Castle |
| edinburgh | ホリールードハウス宮殿 | Holyrood Palace |
| birmingham | バルティの食堂 | Balti (food) |
| birmingham | キャドバリー・ワールド | Cadbury World |
| birmingham | ジュエリー・クォーター | Jewellery Quarter |
| birmingham | ジャガー・ランドローバーの工場 | Jaguar Land Rover |
| glasgow | ティールームの店 | Willow Tearooms |
| glasgow | 造船所 | River Clyde |
| glasgow | ケルヴィングローヴ美術館 | Kelvingrove Art Gallery and Museum |
| glasgow | セルティック | Celtic F.C. |
| glasgow | レンジャーズ | Rangers F.C. |
| leeds | ヨークシャー・ティーの店 | Yorkshire Tea |
| leeds | 羊毛の工場 | Armley Mills |
| leeds | ロイヤル・アーマリーズ博物館 | Royal Armouries Museum |
| leeds | カークストール修道院 | Kirkstall Abbey |
| newcastle | ブラウン・エールの酒場 | Newcastle Brown Ale |
| newcastle | 炭鉱 | Coal mining in the United Kingdom |
| newcastle | ハドリアヌスの長城 | Hadrian's Wall |
| newcastle | エンジェル・オブ・ザ・ノース | Angel of the North |
| york | ヨークシャー・プディングの店 | Yorkshire pudding |
| york | ヨーク・ミンスター | York Minster |
| york | 国立鉄道博物館 | National Railway Museum |
| york | チョコレート工場 | Rowntree's |
| sheffield | ステンレス鋼の工場 | Harry Brearley |
| sheffield | ナイフとフォークの工房 | Sheffield |
| sheffield | シェフィールド FC | Sheffield F.C. |
| nottingham | ノッティンガム・レースの工場 | Lace Market |
| nottingham | ノッティンガム城 | Nottingham Castle |
| nottingham | ブーツの本社 | Boots (company) |
| bristol | サイダーの醸造所 | Cider in the United Kingdom |
| bristol | クリフトン吊り橋 | Clifton Suspension Bridge |
| bristol | SS グレート・ブリテン | SS Great Britain |
| bristol | ロールス・ロイスの航空エンジン工場 | Rolls-Royce Holdings |
| oxford | マーマレードの店 | Frank Cooper's |
| oxford | オックスフォード大学 | University of Oxford |
| oxford | ボドリアン図書館 | Bodleian Library |
| oxford | アシュモレアン博物館 | Ashmolean Museum |
| oxford | ミニの自動車工場 | Plant Oxford |
| cambridge | ケンブリッジ大学 | University of Cambridge |
| cambridge | キングス・カレッジ礼拝堂 | King's College Chapel, Cambridge |
| cambridge | Arm の本社 | Arm Holdings |
| cambridge | パント遊び | Punt (boat) |
| southampton | コンテナ港の埠頭 | Port of Southampton |
| southampton | シー・シティ博物館 | SeaCity Museum |
| southampton | サウサンプトン FC | Southampton F.C. |
| southampton | タイタニック号の出港の岸壁 | RMS Titanic |
| dover | ドーヴァー城 | Dover Castle |
| dover | フェリーの埠頭 | Port of Dover |
| dover | ドーヴァーのシタビラメの店 | Common sole |
| plymouth | ジンの蒸留所 | Plymouth Gin |
| plymouth | 海軍の造船所 | HMNB Devonport |
| plymouth | メイフラワー号の出港の階段 | Mayflower Steps |
| plymouth | 国立海洋水族館 | National Marine Aquarium, Plymouth |
| penzance | コーニッシュ・パスティの店 | Pasty |
| penzance | セント・マイケルズ・マウント | St Michael's Mount |
| penzance | 錫の鉱山 | Geevor Tin Mine |
| aberdeen | 北海油田のヘリコプター基地 | North Sea oil |
| aberdeen | アバディーン・アンガス牛の牧場 | Aberdeen Angus |
| aberdeen | スコッチ・ウイスキーの蒸留所 | Speyside single malts |
| inverness | ネス湖の遊覧船 | Loch Ness |
| inverness | カロデンの戦場跡 | Culloden Battlefield |
| inverness | 鮭の漁 | Atlantic salmon |
| swansea | ラーヴァーブレッドの店 | Laverbread |
| swansea | ザルガイの漁 | Penclawdd |
| swansea | ディラン・トマス・センター | Dylan Thomas |
| swansea | ガウアー半島の浜 | Gower Peninsula |
| holyhead | フェリーの埠頭 | Holyhead |
| norwich | コールマンのマスタード工場 | Colman's |
| norwich | ノリッジ大聖堂 | Norwich Cathedral |
| norwich | ノーフォーク・ブローズの遊覧船 | The Broads |
| norwich | ターキーの牧場 | Bernard Matthews Farms |
| carlisle | カーライル城 | Carlisle Castle |
| carlisle | カーズのビスケット工場 | Carr's |
| carlisle | カンバーランド・ソーセージの店 | Cumberland sausage |
| derry | 城壁 | Walls of Derry |
| derry | シャツの工場 | Derry |
| derry | ピース・ブリッジ | Peace Bridge (Foyle) |
| derry | ハロウィンの祭り | Derry |
| stoke | 陶磁器の窯 | The Potteries |
| stoke | ウェッジウッドの工場 | Wedgwood |
| dublin | アイリッシュシチューの店 | Irish stew |
| dublin | ジェムソンの蒸留所 | Jameson Irish Whiskey |
| dublin | ギネスの醸造所 | Guinness Brewery |
| dublin | トリニティ・カレッジ図書館 | Library of Trinity College Dublin |
| dublin | 聖パトリック大聖堂 | St Patrick's Cathedral, Dublin |
| cork | ソーダブレッドのパン屋 | Soda bread |
| cork | バターの取引所 | Cork Butter Museum |
| cork | イングリッシュ・マーケット | English Market |
| cork | ブラーニー城 | Blarney Castle |
| cork | コーヴの港 | Cobh |
| galway | 牡蠣の漁 | Galway International Oyster Festival |
| galway | アラン・セーターの工房 | Aran jumper |
| galway | モハーの断崖 | Cliffs of Moher |
| limerick | リムリック城 | King John's Castle (Limerick) |
| limerick | ハムの燻製所 | Limerick |
| limerick | シャノン空港の免税店 | Shannon Airport |
| limerick | ハント美術館 | Hunt Museum |
| waterford | ウォーターフォード・クリスタルの工房 | Waterford Crystal |
| waterford | ブラーの店 | Blaa |
| reykjavik | ハカールの店 | Hákarl |
| reykjavik | スキールの店 | Skyr |
| reykjavik | ハットルグリムス教会 | Hallgrímskirkja |
| reykjavik | ブルーラグーン | Blue Lagoon (geothermal spa) |
| reykjavik | 地熱発電所 | Hellisheiði Power Station |
| seydisfjordur | フェリーの埠頭 | Seyðisfjörður |
| belfast | アルスター・フライの食堂 | Ulster fry |
| belfast | リネンの店 | Irish linen |
| belfast | タイタニック・ベルファスト | Titanic Belfast |
| belfast | ベルファスト市庁舎 | Belfast City Hall |
| belfast | ハーランド・アンド・ウルフの造船所 | Harland & Wolff |
| nottingham | ノッティンガム・フォレスト | Nottingham Forest F.C. |
| paris | バゲットのパン屋 | Baguette |
| paris | エッフェル塔 | Eiffel Tower |
| paris | ルーヴル美術館 | Louvre |
| paris | オルセー美術館 | Musée d'Orsay |
| paris | ノートルダム大聖堂 | Notre-Dame de Paris |
| paris | ルイ・ヴィトンの本店 | Louis Vuitton |
| paris | パリ・サンジェルマン | Paris Saint-Germain F.C. |
| marseille | ブイヤベースの食堂 | Bouillabaisse |
| marseille | パスティスの酒場 | Pastis |
| marseille | マルセイユ石けんの工房 | Marseille soap |
| marseille | カランクの遊覧船 | Calanques National Park |
| marseille | ノートルダム・ド・ラ・ガルド聖堂 | Notre-Dame de la Garde |
| marseille | オリンピック・マルセイユ | Olympique de Marseille |
| marseille | CMA CGM の本社 | CMA CGM |
| lyon | ブションの食堂 | Bouchon |
| lyon | 絹織物の工房 | Silk industry in Lyon |
| lyon | 光の祭典の会場 | Festival of Lights (Lyon) |
| lyon | リュミエール研究所 | Institut Lumière |
| lyon | フルヴィエールの古代劇場 | Ancient Theatre of Fourvière |
| lyon | フルヴィエールの聖堂 | Basilica of Notre-Dame de Fourvière |
| lyon | オリンピック・リヨン | Olympique Lyonnais |
| lille | マロワール・チーズの店 | Maroilles cheese |
| lille | ブラドリーの露店 | Braderie de Lille |
| lille | リール宮殿美術館 | Palais des Beaux-Arts de Lille |
| lille | デカトロンの本社 | Decathlon (retailer) |
| strasbourg | シュークルートの食堂 | Choucroute garnie |
| strasbourg | クグロフの菓子店 | Kouglof |
| strasbourg | クリスマスマーケットの屋台 | Strasbourg Christmas market |
| strasbourg | 欧州議会の議場 | Louise Weiss building |
| strasbourg | ストラスブール大聖堂 | Strasbourg Cathedral |
| strasbourg | クローネンブルグの醸造所 | Kronenbourg Brewery |
| bordeaux | カヌレの菓子店 | Canelé |
| bordeaux | ボルドーワインのシャトー | Bordeaux wine |
| bordeaux | ワインの博物館 | La Cité du Vin |
| bordeaux | 月の港の街並み | Port of the Moon |
| bordeaux | ブルス広場の水鏡 | Place de la Bourse |
| toulouse | カスレの食堂 | Cassoulet |
| toulouse | トゥールーズ・ソーセージの店 | Toulouse sausage |
| toulouse | シテ・ド・レスパス | Cité de l'espace |
| toulouse | サン・セルナン聖堂 | Basilica of Saint-Sernin, Toulouse |
| toulouse | エアバスの組立工場 | Airbus |
| nice | ソッカの屋台 | Farinata |
| nice | サラダ・ニソワーズの食堂 | Salade niçoise |
| nice | カーニバルの会場 | Nice Carnival |
| nice | 海辺の遊歩道のホテル | Promenade des Anglais |
| nice | マティス美術館 | Musée Matisse (Nice) |
| nantes | LU のビスケットの店 | LU (biscuits) |
| nantes | ミュスカデのぶどう畑 | Muscadet |
| nantes | 機械仕掛けの象 | Machines of the Isle of Nantes |
| nantes | ブルターニュ公爵城 | Château des ducs de Bretagne |
| rennes | ガレットの店 | Galette |
| rennes | シードルの醸造所 | Cider |
| brest | オマールえびの漁 | European lobster |
| brest | オセアノポリス | Brest, France |
| brest | 海軍の工廠 | Brest Arsenal |
| le-havre | コンテナ港の埠頭 | Port of Le Havre |
| le-havre | 再建された市街 | Le Havre |
| le-havre | アンドレ・マルロー美術館 | Musée d'Art Moderne André Malraux |
| le-havre | ル・アーヴル AC | Le Havre AC |
| rouen | カルヴァドスの蒸留所 | Calvados (spirit) |
| rouen | ルーアン大聖堂 | Rouen Cathedral |
| rouen | 大時計 | Gros Horloge |
| caen | カマンベールの店 | Camembert |
| caen | カーンの城 | Château de Caen |
| caen | 平和記念館 | Mémorial de Caen |
| calais | レースの工場 | Calais |
| calais | 英仏海峡トンネルの会社 | Getlink |
| calais | フェリーの埠頭 | Port of Calais |
| calais | カレー市庁舎 | Calais City Hall |
| amiens | マカロン・ダミアンの店 | Amiens |
| amiens | アミアン大聖堂 | Amiens Cathedral |
| amiens | オルティヨナージュの菜園 | Amiens |
| reims | シャンパンの醸造所 | Champagne (wine) |
| reims | ランス大聖堂 | Reims Cathedral |
| metz | ミラベルの果樹園 | Mirabelle plum |
| metz | ポンピドゥー・センター・メス | Centre Pompidou-Metz |
| metz | メス大聖堂 | Metz Cathedral |
| nancy | ベルガモットの飴の店 | Nancy, France |
| nancy | ガラス工芸の工房 | Daum (studio) |
| nancy | スタニスラス広場 | Place Stanislas |
| nancy | ナンシー派美術館 | Musée de l'École de Nancy |
| dijon | マスタードの店 | Dijon mustard |
| dijon | ブルゴーニュのぶどう畑 | Burgundy wine |
| dijon | ブルゴーニュ公宮殿 | Palace of the Dukes of Burgundy |
| besancon | コンテ・チーズの熟成庫 | Comté cheese |
| besancon | 時計の工房 | Besançon |
| besancon | ブザンソンの城塞 | Citadel of Besançon |
| grenoble | クルミの果樹園 | Grenoble |
| grenoble | ロープウェイ | Grenoble-Bastille cable car |
| grenoble | シュネデール・エレクトリックの工場 | Grenoble |
| clermont-ferrand | サン・ネクテール・チーズの店 | Saint-nectaire |
| clermont-ferrand | ミシュランのタイヤ工場 | Michelin |
| clermont-ferrand | ピュイ・ド・ドーム | Puy de Dôme |
| clermont-ferrand | クレルモン大聖堂 | Clermont-Ferrand Cathedral |
| limoges | リモージュ焼きの窯 | Limoges porcelain |
| limoges | リムーザン牛の牧場 | Limousin cattle |
| tours | リエットの店 | Rillettes |
| tours | ヴーヴレのぶどう畑 | Vouvray AOC |
| tours | ヴィランドリー城 | Château de Villandry |
| tours | シュノンソー城 | Château de Chenonceau |
| orleans | ワインビネガーの工房 | Vinegar |
| le-mans | リエットの店 | Rillettes |
| le-mans | サルト・サーキット | Circuit de la Sarthe |
| le-mans | ル・マン大聖堂 | Le Mans Cathedral |
| la-rochelle | オレロン島の牡蠣の養殖 | Oléron |
| la-rochelle | サン・ニコラの塔 | Saint-Nicolas Tower |
| la-rochelle | ラ・ロシェル水族館 | La Rochelle |
| bayonne | バイヨンヌ・ハムの店 | Bayonne ham |
| bayonne | チョコレートの店 | Bayonne |
| bayonne | バイヨンヌの祭り | Fêtes de Bayonne |
| lourdes | 聖水と巡礼の土産店 | Lourdes |
| carcassonne | カスレの食堂 | Cassoulet |
| carcassonne | 城塞都市シテ | Cité de Carcassonne |
| carcassonne | コルビエールのぶどう畑 | Corbières AOC |
| perpignan | コリウールのアンチョビ漁 | Collioure |
| perpignan | バニュルスのぶどう畑 | Banyuls AOC |
| perpignan | マヨルカ王の宮殿 | Palace of the Kings of Majorca |
| montpellier | ラングドックのぶどう畑 | Languedoc wine |
| montpellier | モンペリエ大学の医学部 | University of Montpellier |
| montpellier | ファーブル美術館 | Musée Fabre |
| nimes | デニム生地の工房 | Denim |
| nimes | ニームの円形闘技場 | Arena of Nîmes |
| nimes | メゾン・カレ | Maison Carrée |
| nimes | ポン・デュ・ガール | Pont du Gard |
| nimes | ペリエの工場 | Perrier |
| avignon | シャトーヌフ・デュ・パプのぶどう畑 | Châteauneuf-du-Pape AOC |
| avignon | 演劇祭の劇場 | Festival d'Avignon |
| avignon | 教皇庁宮殿 | Palais des Papes |
| avignon | サン・ベネゼ橋 | Pont Saint-Bénezet |
| toulon | 軍港 | Toulon |
| toulon | プロヴァンスのロゼのぶどう畑 | Provence wine |
| toulon | ファロン山のロープウェイ | Mont Faron |
| ajaccio | ナポレオンの生家 | Maison Bonaparte |
| ajaccio | コルシカの生ハムの店 | Corsican cuisine |
| ajaccio | 栗の林 | Corsica |
| bastia | カップ・コルスの酒蔵 | Corsica |
| chamonix | モンブランのロープウェイ | Aiguille du Midi |
| chamonix | ルブロション・チーズの店 | Reblochon |
| chamonix | スキー場 | Chamonix |
| chamonix | メール・ド・グラス氷河の登山鉄道 | Mer de Glace |
| cognac | コニャックの蒸留所 | Cognac |
| cognac | ヘネシーの本社 | Hennessy |
| toulouse | トゥールーズ FC | Toulouse FC |
