# 照合の結果: 26 東欧・バルカン・ロシア欧州部・イスタンブールの駅

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。

- 対象: 追加した12駅の物件51件(`src/board/properties.ts`)、解説・歴史・人口 各12件とクイズ36問(`src/board/station-info.ts`)
- 照合: 下書きとは別の AI(2つのサブエージェントが6駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-21)。クイズは、正解が記事で確かめられるか、問題文の事実が記事にあるか、不正解の選択肢が正解にもなりえないか(正解がちょうど1つか)を見た。人口は、記事の市(または都市部)の人口と ±10% 以内かを見た。
- 結果: 123項目のうち一致101件、食い違い16件、出典が開けない6件(6件とも転送先か別の記事で確かめられ、内容は合っていた。下の表)

食い違った16件は、照合した AI が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 追加した駅と選んだ理由

この地域(スロベニアから東の旧ユーゴスラビア諸国、アルバニア、ブルガリア、ルーマニア、モルドバ、ウクライナ、ベラルーシ、ロシア欧州部、イスタンブール)の駅は、もとの10駅(ミンスク、キーウ、モスクワ、サンクトペテルブルク、リュブリャナ、ザグレブ、ベオグラード、ソフィア、ブカレスト、イスタンブール)に12駅を足して22駅になった。盤面全体は105駅。

| 駅 | 国 | 選んだ理由 |
|---|---|---|
| サラエボ | ボスニア・ヘルツェゴビナ | 首都。1914年の暗殺事件(第一次世界大戦のきっかけ)、1984年の冬季オリンピック |
| ポドゴリツァ | モンテネグロ | 首都。チトーの名の「ティトグラード」だった時代、バルカン半島最大のスカダル湖 |
| スコピエ | 北マケドニア | 首都。1963年の大地震と丹下健三、マザー・テレサの生地 |
| ティラナ | アルバニア | 首都。英雄スカンデルベグ、共産主義の時代の地下壕 |
| スプリト | クロアチア | クロアチア第2の都市でアドリア海の港。ディオクレティアヌス宮殿から広がった町 |
| プロヴディフ | ブルガリア | ブルガリア第2の都市。古代のフィリッポポリス、ローマ劇場。ソフィア–イスタンブールの路線の途中 |
| ヴァルナ | ブルガリア | ブルガリア第3の都市で、黒海の港。世界最古とされる金の装飾品 |
| クルジュ=ナポカ | ルーマニア | ルーマニア第2の都市で、トランシルヴァニアの中心。大学の町 |
| キシナウ | モルドバ | 首都。ワインの産地(ミレシュティ・ミーチ、クリコヴァ) |
| リヴィウ | ウクライナ | ウクライナ西部の中心。世界遺産の歴史地区。ポーランドからキーウへ向かう路線の途中 |
| オデーサ | ウクライナ | ウクライナ第3の都市で、黒海の港。エカチェリーナ2世が築いた町、ポチョムキンの階段 |
| カザン | ロシア | タタールスタン共和国の首都。ヴォルガ川、イスラムと正教が並ぶカザン・クレムリン、1552年のカザン攻略 |

足さなかった都市: プリシュティナ(コソボ。国として認めるかどうかで立場が分かれる)、ノヴィ・サド(ベオグラードに近い)、ブラショフ・ティミショアラ・ヤシ(ルーマニアはクルジュ=ナポカとブカレストで足りると見た)、ハルキウ・ドニプロ(ウクライナはキーウ・リヴィウ・オデーサで足りると見た)、ニジニ・ノヴゴロド・ヴォルゴグラード・カリーニングラード(ロシアはカザンを選んだ。カリーニングラードは飛び地で、リトアニアを通る)。

## 路線の変更

- ベオグラード–ソフィアを、分岐のマスのニシュで分ける形(ベオグラード–ニシュ、ニシュ–ソフィア)に替え、ニシュ–スコピエ、スコピエ–テッサロニキ(ヴァルダル川沿い)を足した。
- ソフィア–ブカレストを、分岐のマスのゴルナ・オリャホヴィツァで分ける形(ソフィア–ゴルナ・オリャホヴィツァ、ゴルナ・オリャホヴィツァ–ブカレスト。ルセでドナウ川を渡る)に替え、ゴルナ・オリャホヴィツァ–ヴァルナを足した。
- ソフィア–ペフリヴァンキョイ(イスタンブールへの線路)を、プロヴディフ経由(ソフィア–プロヴディフ、プロヴディフ–ペフリヴァンキョイ)に替えた。
- ザグレブ–ベオグラードを、分岐のマスのストリジヴォイナ=ヴルポリェで分ける形に替えた。ザグレブ–サラエボは、ボスニアの中を通って分岐のマスのドボイで分かれ、ドボイからはシャマツを通ってストリジヴォイナ=ヴルポリェでザグレブ–ベオグラードの線路と合わさる。サラエボは行き止まりにならない。
- ブカレスト–キーウ(直通の区間)をやめ、ブカレスト–プロイェシュティ(分岐のマス)–キシナウ–ロズディルナ(分岐のマス)–ジュメリンカ(分岐のマス)–キーウに替えた。ロズディルナ–オデーサ、ジュメリンカ–リヴィウ、クラクフ–リヴィウ、プロイェシュティ–クルジュ=ナポカ(ブラショフ経由)、ブダペスト–クルジュ=ナポカ(オラデア経由)を足した。
- 新しい路線: ザグレブ–スプリト(リカ線)、ベオグラード–ポドゴリツァ(ベオグラード–バール線)、ポドゴリツァ–ティラナ(シュコドラ経由)、モスクワ–カザン(ウラジーミル、ムーロム、アルザマス、カナシュ経由)。
- 分岐のマスは7つ足した(ドボイ、ストリジヴォイナ=ヴルポリェ、ニシュ、ゴルナ・オリャホヴィツァ、プロイェシュティ、ロズディルナ、ジュメリンカ。盤面全体で18)。
- 経由地を少し省いた所がある: ザグレブ–スプリトのオグリン、プロイェシュティ–クルジュ=ナポカのシギショアラとプレデアル、プロイェシュティ–キシナウのパシュカニ、ドボイ–ストリジヴォイナ=ヴルポリェのシャマツ。経由地をすべてたどると、マスを通る道のりに比べてマス数が多くなり、「長い区間ほどマスが少なくなることはない」のテストに合わなくなるため(マス数は経由地をたどった道のりで決まり、テストはマスを結んだ線の長さで比べる)。省いた所も、線は実際の線路の近く(数十km以内)を通る。
- 距離の目安(130kmに1マス)は変えていない。総マス数は434(駅105、分岐のマス18を含むプラス・マイナス・カード)。テストの目安は「駅約105、総マス数約440(420〜460)」にした(下の ★)。
- カード売り場をスコピエとオデーサに足した(合わせて18駅)。自然地理ラベルに、ドニエストル川・ヴァルダル川・アゾフ海を足した。国の一覧に、アルバニア・ボスニア・ヘルツェゴビナ・モルドバ・モンテネグロ・北マケドニアを足した。

## ★ 人に決めてほしいこと

| 確認 | 項目 | 今の状態 |
|---|---|---|
| | **総マス数の目安** | 駅105で総マス数434。「約40駅で約200、約300駅で約800」を駅の数に比例させた約350より多い。モスクワ–カザン(上限の6マス)などの長い区間が効いている。25 と同じ考え方で、距離の目安は変えていない。テストの範囲は420〜460 |
| | **地図の東の端が広がった** | カザン(東経49.1度)が盤面で最も東の駅になり、地図の縮尺が小さくなった。画面での見え方はまだ確かめていない |
| | **「北欧の白夜」とカザン** | 承認済みのイベント「北欧の白夜」の説明は「北緯55度より北の駅」だが、対象は駅の名前の一覧。カザン(北緯55.8度)は入れていない。もとからある北緯55度より北のモスクワ(55.76度)も入っていない。イベントは変えていない。足すかを決めてほしい |
| | **鉄道がない・旅客列車が走っていない区間** | ポドゴリツァ–ティラナは、国境を越える区間が貨物だけの線路(アルバニアの旅客列車もごく少ない)。ザグレブ–サラエボやベオグラード–ポドゴリツァも、旅客列車の運転は時期によって止まっている。線路はあるので、アンドラ・サンマリノと同じく盤面ではつないだ |
| | **ウクライナとロシアの路線** | 戦争の影響で、ウクライナ–ロシア・ベラルーシの間(キーウ–モスクワ、キーウ–ミンスク)などは今は国際列車が走っていない。盤面は線路のつながりで置いた(もとからある区間で、変えていない) |
| | **駅の近くで同じ線路を通る所** | ザグレブ–ドゥゴ・セロ(約20km。ザグレブ–ブダペストと共有)、スタラ・パゾヴァ–ベオグラード(約35km。ブダペスト–ベオグラードと共有)は、25 の「駅から約30km以内で分かれる所」と同じ考え方で、分岐のマスを置かず駅で分けた。もとからあるワルシャワ–キーウ(経由地のない直線)が、キーウの近くでジュメリンカ–キーウと同じ線路を通るかは確かめていない |
| | **経由地を省いた区間** | 上の「路線の変更」のとおり、テストに合わせて小さな経由地を省いた。経由地をすべてたどってテストの比べ方を変えるか、このままにするかを決めてほしい |

## 食い違い(16件)と、出典が開けなかった記事(6件)

| 確認 | 駅 | 項目 | 記事の記述(要旨) | 反映した内容 |
|---|---|---|---|---|
| | sarajevo | 物件「ブレクの店」 | Börek: "in Bosnia and Herzegovina the burek is a meat-filled pastry … The same spiral filled with cottage cheese is called sirnica"。「ひき肉」とは書かれていない | 「肉を入れたものをブレクと呼び、チーズを入れたものは別の名前で呼ぶ」に直した |
| | podgorica | 人口 | "population_urban = 172,139"(2023年)。19万は +10.4% | 17万に直した |
| | podgorica | 物件「スカダル湖の遊覧船」 | "lies on the border of Albania and Montenegro" / "the largest lake in the Balkan Peninsula"。「ポドゴリツァの南」はない | 「モンテネグロとアルバニアの国境にまたがる」に直した |
| | skopje | 物件「オールド・バザール」 | "one of the oldest and largest marketplaces in the Balkans … since at least the 12th century" / "During Ottoman rule … developed rapidly" | 「12世紀から続く市場で、オスマン帝国の時代に大きく発展した。バルカン半島で最も古く大きい市場の1つ」に直した |
| | skopje | 歴史 | "mainly conducted by the Polish architect Adolf Ciborowski" / "partially planned by Japanese Kenzo Tange" | 「再建の計画には、日本の建築家・丹下健三も加わった」に直した |
| | split | 物件「ペカの店」 | Sač: "a large metal or ceramic lid like a shallow bell … over which ashes and live coals are placed"、"Croatia (where it is called "peka")" | 「金属や陶器の釣鐘形のふた」「炭火と灰」「バルカン半島の料理。クロアチアではペカと呼ぶ」に直した |
| | split | 物件「マルヤンの丘」 | Marjan, Split: "a hill on the peninsula of the city of Split … covered in a dense Mediterranean pine forest"。「市街の西」はない | 「スプリトの半島にある、松の森に覆われた丘の公園」に直した |
| | split | 物件「ディオクレティアヌス宮殿」 | "built at the end of the third century AD" | 4世紀の初めを3世紀の終わりに直した |
| | split | 歴史 | "in 293 began the construction" | 4世紀の初めを3世紀の終わりに直した |
| | plovdiv | 物件「旧市街」 | Old Town (Plovdiv): "located on three of Plovdiv's hills"。「色あざやか」はない | 「19世紀の民族復興期の家が並ぶ、3つの丘の上の地区」に直した |
| | plovdiv | 歴史 | Plovdiv: "conquered by Philip II of Macedon … in 342 BC"。名前は "most likely in honor of Philip II … or in honor of Philip V"(Philip II of Macedon の記事は、フィリッポス2世が名付けたと書く。記事どうしで食い違う) | 「紀元前342年、フィリッポス2世がこの町を征服した。のちに『フィリッポスの町』を意味するフィリッポポリスと呼ばれた」に直し、クイズの問題文も「マケドニア王フィリッポスにちなむ」にした |
| | varna | 物件「バニツァの店」 | "layering a mixture of whisked eggs, plain yogurt, and pieces of white brined cheese between filo pastry" | 「溶いた卵とヨーグルト、白いチーズを薄い生地のあいだに重ねて焼く」に直した |
| | chisinau | 物件「プラチンタの店」 | "usually filled with apples or a soft cheese" / "plăcintă cu cartofi is filled with potatoes"。「焼いた」とは書いていない | 「りんごやチーズ、じゃがいもなどを詰めた、モルドバとルーマニアの伝統的な菓子パン」に直した |
| | lviv | 物件「コーヒーの店」 | 喫茶店の文化の記述はない。"Lviv has established a number of city feasts, such as coffee and chocolate feasts" | 「リヴィウでは、コーヒーとチョコレートの祭りが開かれる」に直した |
| | kazan | 物件「チャクチャクの店」 | "a popular fried dough food in Tatarstan, Bashkortostan …" / "deep-fried in oil … drenched with hot honey"。「小麦粉」「タタール人の菓子」とは書いていない | 「生地を小さな玉にして油で揚げ、熱い蜂蜜をかけて固めた、タタールスタンなどで人気の菓子」に直した |
| | kazan | 物件「ヘリコプター工場」 | "Its products include the Mil Mi-8 and Mil Mi-17 helicopters"。「輸送用」とは書いていない | 「ミルの設計したMi-8やMi-17などのヘリコプターを造る」に直した |

出典が開けなかった記事(どれも転送先か別の記事で確かめられ、内容は合っていたので、データは変えていない):

| 駅 | 指定した記事 | 状態 | 代わりに使った記事 |
|---|---|---|---|
| sarajevo | Bosnian coffee | 転送 | Turkish coffee |
| tirana | Dajti Ekspres | 記事がない | Dajti Mountain National Park |
| tirana | Bunk'Art | 記事がない | Tirana |
| plovdiv | Ancient Theatre of Philippopolis | 記事がない | Roman theatre of Philippopolis |
| chisinau | Triumphal Arch (Chișinău) | 記事がない | Triumphal Arch, Chișinău |
| lviv | Historic Centre of Lviv | 転送 | Old Town (Lviv) |

ほかに、Burek は Börek へ、Peka (cookware) は Sač へ、Mount Dajti は Dajti へ、Kenzo Tange は Kenzō Tange へ転送され、転送先で確かめた。Peka (cooking)、Marjan (Split)、Old Plovdiv、Ribnica (Podgorica) は記事がなく、Sač、Marjan, Split、Old Town (Plovdiv)、Podgorica で確かめた。Napoca と Kazanka は曖昧さ回避のページで、Cluj-Napoca と Kazan で確かめた。

## 一致だが、照合の AI の注意を受けてデータを変えたもの

| 確認 | 駅 | 項目 | 照合の AI の注意 | 反映した内容 |
|---|---|---|---|---|
| | sarajevo | 物件「ボスニア・コーヒーの店」 | 「小さな」鍋は書かれていない | 「ジェズヴァという鍋で煮出し、こさずに」に直した |
| | tirana | 物件「タヴェ・コシの店」 | "one of the national dishes of Albania" | 「国民的な料理の1つ」に直した |
| | tirana | 歴史 | Tirana: "proclaimed Tirana as the temporary capital" / "acquired that status permanently on 31 December 1925" | 「臨時の首都に定められ、1925年に正式な首都になった」に直した |
| | tirana | クイズ(首都) | ドゥラスは以前に首都だった | 問題文を「アルバニアの、いまの首都は?」に直した |
| | skopje | 解説 | 「両岸に広がる」は直接は書かれていない | 「ヴァルダル川のほとりにある」に直した |
| | split | 解説 | 「ダルマチア地方の中心」ははっきり書かれていない。"the largest city on the Croatian coast" | 「クロアチアの海岸で最も大きい都市」に直した |
| | plovdiv | 物件「リュテニツァの店」 | 「赤」とは書かれていない。北マケドニア・セルビア・トルコの料理でもある | 「ピーマンとトマトで作る、ブルガリアなどのペースト」に直した |
| | plovdiv | 物件「国際見本市」 | "Bulgaria's largest and oldest international trade fair" | 「ブルガリアで最も古く大きい国際見本市」に直した |
| | cluj-napoca | 歴史 | ナポカはローマより前からの名前 | 「古代ローマの時代の町ナポカ」に直した |
| | cluj-napoca | 物件・クイズ「トゥルダ岩塩坑」 | 記事は "Turda, the second largest city in Cluj County" だけ | 「クルジュ県のトゥルダにある」に直した |
| | odesa | 物件「オペラ・バレエ劇場」 | 1887年は今の建物が開いた年。最初の劇場は1810年 | 「いまの建物は1887年に開いた」に直した |

## コードレビューを受けて直したもの

- lviv の物件「コーヒーの店」を「コーヒー祭りのカフェ」に改めた(照合で解説が祭りの話になったため)。
- split の物件「フェリーの港」に「2017年の時点で」を足した。
- varna の物件「ヴァルナ港」を、記事の "the largest seaport complex in Bulgaria" に合わせ「ブルガリアで最も大きい港湾の施設群をもつ港」にした。
- cluj-napoca のクイズ(ナポカ)を「1974年にクルジュの名前に加えられた『ナポカ』は、どの時代にこの地にあった町の名前?」(正解「古代ローマの時代」)にした。ナポカの名前はローマより前からあるので、「名前の由来」を問わない形にした。

## 一致したが、照合の AI が添えた注意(データは変えていない)

- sarajevo: 人口は 275,524 で一致。バシチャルシヤは1462年にイサ・ベグが町を築いたときに始まった。
- podgorica: ニェグシ・ハムが「村の名を付けた」は直接は書かれていないが、名前の由来として問題ない。ティトグラードは1946年に改名、1992年に元に戻った。
- skopje: 人口は 526,502(2021年)。ストルマ川もエーゲ海に注ぐが、テッサロニキの近くではないので正解は1つ。
- tirana: 人口は自治体で 598,176。スカンデルベグのクイズは「アルバニアの英雄」の条件で正解が1つに決まる(ヴラド3世とフニャディもオスマン帝国と戦った)。
- split: 人口は 160,577(2021年)。「クロアチアで最も旅客の多い港」は2017年の時点。
- plovdiv: 人口は 329,489(2024年)。
- varna: 人口は 334,781(2012年)で、31万は約 -7%。「ブルガリアで最も大きい港」は "the largest seaport complex in Bulgaria"。
- cluj-napoca: 人口は 286,598(2021年)。バベシュ・ボヨイ大学は "the largest Romanian university"。
- chisinau: 人口は市で 567,000 余り(2024年)、自治体全体は 720,128。ギネス記録(2005年、約200万本)、クリコヴァの約120kmの通路は記事にある。
- lviv: 町を築いた年は記事により1250年と1256年(どちらも13世紀の半ば)。ダニーロ王の息子にはロマンもいるが、「名前の由来になった」息子はレフだけ。人口は 723,403(2025年の推計)。
- odesa: 人口は 1,010,537(2021年)。チェブレキの「薄い生地」は "rolled out with a thin rolling pin" から読み取れる程度。
- kazan: 人口は 1,308,660(2021年)。イヴァン4世は Siege of Kazan の記事で確かめた。

## 使った記事

- sarajevo: Sarajevo / Börek / Turkish coffee / Baščaršija / Latin Bridge / 1984 Winter Olympics / Assassination of Archduke Franz Ferdinand / Miljacka
- podgorica: Podgorica / Njeguški pršut / Vranac / Millennium Bridge (Podgorica) / Lake Skadar / Morača
- skopje: Skopje / Tavče gravče / Old Bazaar, Skopje / Stone Bridge (Skopje) / Memorial House of Mother Teresa / Mother Teresa / 1963 Skopje earthquake / Kenzō Tange / Vardar
- tirana: Tirana / Tavë kosi / Dajti / Dajti Mountain National Park / Skanderbeg Square / Skanderbeg / Congress of Lushnjë
- split: Split, Croatia / Sač / Marjan, Split / Port of Split / Diocletian's Palace
- plovdiv: Plovdiv / Lyutenitsa / Old Town (Plovdiv) / Roman theatre of Philippopolis / International Fair Plovdiv / Maritsa / Philip II of Macedon
- varna: Varna, Bulgaria / Banitsa / Varna Archaeological Museum / Varna Necropolis / Golden Sands / Port of Varna
- cluj-napoca: Cluj-Napoca / Mămăligă / Untold Festival / St. Michael's Church, Cluj-Napoca / Salina Turda / Babeș-Bolyai University / Romania
- chisinau: Chișinău / Plăcintă / Triumphal Arch, Chișinău / Cricova (winery) / Mileștii Mici (winery) / Treaty of Bucharest (1812) / Dniester / Moldova
- lviv: Lviv / Varenyky / Lviv Theatre of Opera and Ballet / Old Town (Lviv) / Daniel of Galicia / Leo I of Galicia
- odesa: Odesa / Chebureki / Potemkin Stairs / Historic Centre of Odesa / Odesa Opera and Ballet Theatre / Port of Odesa
- kazan: Kazan / Chak-chak / Kazan Federal University / Kazan Helicopters / Kazan Kremlin / Siege of Kazan / Volga
