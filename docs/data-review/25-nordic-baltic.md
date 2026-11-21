# 照合の結果: 25 北欧・バルト三国の駅

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。

- 対象: 追加した12駅の物件53件(`src/board/properties.ts`。照合のあとで1件消して52件)、解説・歴史・人口 各12件とクイズ36問(`src/board/station-info.ts`)
- 照合: 下書きとは別の AI(2つのサブエージェントが6駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-21)。クイズは、正解が記事で確かめられるか、問題文の事実が記事にあるか、不正解の選択肢が正解にもなりえないか(正解がちょうど1つか)を見た。人口は、記事の市(または都市部)の人口と ±10% 以内かを見た。
- 結果: 125項目(物件53、人口・解説・歴史36、クイズ36)のうち一致113件、食い違い12件、出典が開けない0件(開けない記事は10あったが、どれも転送先か別の記事で確かめられた。下の表)

食い違った12件は、照合した AI が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 追加した駅と選んだ理由

この地域の駅は、もとの8駅(コペンハーゲン、オスロ、ストックホルム、ヘルシンキ、レイキャビク、タリン、リガ、ビリニュス)に12駅を足して20駅になった。盤面全体は93駅。

| 駅 | 国 | 選んだ理由 |
|---|---|---|
| オーフス | デンマーク | デンマーク第2の都市。ヴァイキングの時代からの町、風力発電機のヴェスタス |
| オーデンセ | デンマーク | デンマーク第3の都市で、フュン島の中心。アンデルセンの生地。ハンブルク–コペンハーゲンの路線の途中 |
| ベルゲン | ノルウェー | ノルウェー第2の都市。ハンザ同盟の商館(ブリッゲン)と干し鱈の交易、フィヨルドへの玄関口 |
| トロンハイム | ノルウェー | ノルウェー第3の都市。ヴァイキングの時代の都、ニーダロス大聖堂 |
| ヨーテボリ | スウェーデン | スウェーデン第2の都市。北欧最大の港、ボルボと SKF の工業 |
| ウプサラ | スウェーデン | スウェーデン第4の都市。北欧最古の大学、リンネ |
| キルナ | スウェーデン | スウェーデン最北の町。北極圏の鉄鉱石の鉱山と、鉱山のために町を移すこと |
| トゥルク | フィンランド | フィンランド最古の都市で、1812年までの首都。ストックホルムからの航路の着く港 |
| タンペレ | フィンランド | フィンランド第3の都市。紡績で栄えた工業の町 |
| ロヴァニエミ | フィンランド | ラップランドの中心で、北極圏の境。ラップランド戦争からの復興 |
| タルトゥ | エストニア | エストニア第2の都市。1632年創立の大学の町 |
| カウナス | リトアニア | リトアニア第2の都市。戦間期の臨時の首都、杉原千畝の領事館 |

足さなかった都市: マルメ(コペンハーゲンから約28kmで、地図の上でコペンハーゲンの駅と重なる。分岐のマスをルンドに置いた)、アイスランドのほかの町(鉄道がない)、ラトビアのほかの町(リガで足りると見た)。

## 路線の変更

- ハンブルク–コペンハーゲンを、分岐のマスのフレゼリシアとオーデンセ経由(ハンブルク–フレゼリシア、フレゼリシア–オーデンセ、オーデンセ–コペンハーゲン)に替え、フレゼリシア–オーフスを足した。
- コペンハーゲン–ストックホルムを、エーレスンド橋を渡ってルンドで分かれる形に替えた(コペンハーゲン–ルンド、ルンド–カトリーネホルム、カトリーネホルム–ストックホルム)。ルンド–ヨーテボリ(西海岸線)、ヨーテボリ–カトリーネホルム(西部本線)、ヨーテボリ–オスロを足した。南部本線と西部本線はカトリーネホルムで合わさる。
- オスロ–ストックホルムを、カールスタード経由でラクソーへ向かい、ハルスベリからエーレブルー・ヴェステロース経由でストックホルムへ向かう形に替えた。西部本線(ヨーテボリ–カトリーネホルム)と同じ線路を通るラクソー–ハルスベリは、分岐のマスのラクソーとハルスベリで分けた(コードレビューの指摘を受けて直した)。
- キルナとロヴァニエミを、ボスニア湾の奥を回る線路で結んだ(人の指示、2026-11-21)。ウプサラ–キルナは分岐のマスのボーデンで、タンペレ–ロヴァニエミは分岐のマスのケミで分かれ、ボーデン–ケミはハパランダとトルニオを通って国境を越える。直通の線路はなく、国境の所は線路の幅が違う(両方の幅の線路でつなぐ)。
- 新しい路線: ストックホルム–ウプサラ、ウプサラ–キルナ、オスロ–ベルゲン、オスロ–トロンハイム、ヘルシンキ–トゥルク、ヘルシンキ–タンペレ、タンペレ–ロヴァニエミ、ストックホルム–トゥルク(航路)。
- リガ–タリンを、タルトゥ経由(リガ–タルトゥ、タルトゥ–タパ、タパ–タリン)に替えた。タリン–サンクトペテルブルクは、分岐のマスのタパで分かれる。
- ワルシャワ–ビリニュスを、ワルシャワ–カウナスに替えた。ビリニュス–リガは、分岐のマスのカイシャドリスで、カウナスへの線路と分かれる。
- コペンハーゲン–オスロの航路に、エーレスンド海峡・カテガット海峡・スカゲラク海峡・オスロフィヨルドを通る経由地を置いた(ヨーテボリ–オスロの陸の路線と交差しないように)。
- 分岐のマスは、駅から約30km以内で分かれる所(ヘルシンキ近くのケラヴァ、オスロ近くのリレストレム)には置かず、駅で分かれるものとした。
- 距離の目安(130kmに1マス)は変えていない。総マス数は385(駅93、分岐のマス11を含むプラス132・マイナス102・カード58)。テストの目安は「駅約93、総マス数約380(360〜400)」にした(下の ★)。
- カード売り場をヨーテボリとリガに足した(合わせて16駅)。自然地理ラベルに、ダウガヴァ川・ネマン川・ボスニア湾・フィンランド湾・リガ湾・カテガット海峡・スカゲラク海峡を足した。

## ★ 人に決めてほしいこと

| 確認 | 項目 | 今の状態 |
|---|---|---|
| ✓ | **総マス数の目安** | 駅93で総マス数380(ボーデン–ケミを足して、いまは385)。「約40駅で約200、約300駅で約800」を駅の数に比例させた約322より多い。キルナ(ウプサラから6マス)とロヴァニエミ(タンペレから5マス)の長い区間が効いている。24 と同じ考え方で、このままにしてある。テストの範囲は360〜400 (人の判断、2026-11-21: このままでよい) |
| ✓ | **ストックホルム–トゥルクの航路と「バルト海の結氷」** | 承認済みのイベント「バルト海の結氷」は、ストックホルム–ヘルシンキとヘルシンキ–タリンを通れなくする。足したストックホルム–トゥルクの航路は対象にしていない(イベントは変えていない)。対象に足すかを決めてほしい (人の判断、2026-11-21: 対象に足す。`src/board/events.ts` に足し、説明の文も直した) |
| | **地図の北の端が広がった** | キルナ(北緯67.9度)が盤面で最も北の駅になり、地図の縮尺が少し小さくなった。画面での見え方はまだ確かめていない |
| | **近い所の分岐** | オスロ–リレストレム、ヘルシンキ–ケラヴァのように駅から約30km以内で線路が分かれる所は、分岐のマスを置かず駅で分けた |
| ✓ | **マルメを足さなかったこと** | スウェーデン第3の都市だが、コペンハーゲンから約28kmで、地図の上で駅の丸が重なる。代わりにウプサラを足し、マルメの近くの分岐はルンドの分岐のマスにした (人の判断、2026-11-21: ウプサラでよい) |
| ✓ | **「北欧の白夜」の対象の駅** | 承認済みのイベント「北欧の白夜」は、説明が北の地方の夏の白夜で、対象の駅は名前の一覧(コペンハーゲン、ストックホルム、ヘルシンキ、タリン、リガ、サンクトペテルブルク、レイキャビク)。今回足した北の駅(トロンハイム、ロヴァニエミ、キルナなど)は入っていない。イベントは変えていない。足すかを決めてほしい (人の判断、2026-11-21: 対象に足す。北緯55度より北の、足した11駅(カウナスを除く)を `src/board/events.ts` に足した) |
| | **ウプサラとストックホルムが近い** | 約65kmで、マスを挟まずに隣り合う(ウィーン–ブラチスラバと同じ扱い) |

## 食い違い(12件)

| 確認 | 駅 | 項目 | 記事の記述(要旨) | 反映した内容 |
|---|---|---|---|---|
| | aarhus | 物件「風力発電機メーカー」 | Vestas: "As of 2026, it is the seventh largest wind turbine company in the world." | 「世界最大級」をやめ、「世界的な風力発電機のメーカー」に直した |
| | bergen | 物件「魚市場」 | Bergen にも Fish market にも、ベルゲンの魚市場の記述がない | 物件を消し、「干し鱈の商社」を「干し鱈の店」(食品、1000万円)に替えて、いちばん安い物件にした |
| | trondheim | 物件「川沿いの倉庫街」 | Bakklandet: "on the east side of the Nidelva river" / "dominated by small, wooden houses and narrow streets"。倉庫の記述はない | 名前を「バックランデット」に、解説を「ニデルヴァ川の東岸にある、小さな木造の家と細い路地が並ぶ地区」に直した |
| | gothenburg | 物件「魚の教会」 | Feskekôrka: "formerly housed an indoor fish market"(Gothenburg の記事はまだ魚市場と書いている) | 「教会のような形の建物で、かつて魚市場があった」に直した |
| | kiruna | 物件「アイスホテル」 | Icehotel: "After its first opening in 1990"。1989年は氷の芸術の展示会 | 1989年を1990年に直した |
| | kiruna | 物件「鉄鉱石の鉱山」 | Kiruna mine に「世界最大」の記述はない。"reaching a depth of up to 2 km" | 「地下約2kmの深さまで掘り進む鉄鉱石の鉱山」に直した |
| | turku | 物件「トゥルク大聖堂」 | "Considered to be the most important religious building in Finland"。「国の聖堂」の記述はない | 「フィンランドで最も重要な宗教建築とされる」に直した |
| | tampere | 歴史 | "founded as a market town in 1775 by Gustav III … on 1 October 1779, Tampere was granted full town rights"、"known as the 'Manchester of the North'" | 「1775年、グスタフ3世が市場町として築き、1779年に町の権利を与えた。…『北のマンチェスター』と呼ばれた」に直した |
| | tampere | クイズ(町を築いた王) | 同上 | 問題文の1779年を1775年に直した |
| | tampere | クイズ(マンチェスター) | 同上 | 「『北のマンチェスター』と呼ばれたフィンランドの町は?」に直した |
| | kaunas | 物件「冷たいビーツのスープの店」 | Cold beet soup に色の記述はない | 「ピンク色の」をやめ、「リトアニアの冷たいスープ」に直した |
| | kaunas | 物件「カウナス城」 | Kaunas Castle に "oldest" の記述はない。築いた年は記事どうしで違う(13世紀の終わり / 14世紀半ば) | 年と「最も古い」をやめ、「ネマン川とネリス川の合流点の近くに立つ、ゴシック様式の城」に直した |

## 一致だが、照合の AI の注意を受けてデータを変えたもの

| 確認 | 駅 | 項目 | 照合の AI の注意 | 反映した内容 |
|---|---|---|---|---|
| | aarhus | 人口 | 市は261,570、都市部は305,227。29万は市と比べると +10.9% | 都市部に合わせて30万に直した |
| | aarhus | 物件「ライ麦パンの店」 | 記事の色は "brown" | 「黒っぽい」を「茶色の」に直した |
| | odense | 物件「エーブレスキーバの店」 | "traditionally eaten during the Christmas season" | 「クリスマスの前の時期」を「クリスマスの時期」に直した |
| | odense | 物件「アンデルセンの博物館」 | 生家は "thought his birthplace (not conclusively confirmed)" | 「生家とされる家を含む博物館がある」に直した |
| | uppsala | 物件「シナモンロールの店」 | 記事は "October 4 has been promoted as Cinnamon Roll Day" | 「10月4日は『シナモンロールの日』として広められている」に直した |
| | uppsala | 物件「ガムラ・ウプサラの墳丘」 | 墳丘は "5th and 6th centuries"。王の墓は推測 | 「5〜6世紀の大きな墳丘が並ぶ。王の墓とも考えられている」に直した |
| | kiruna | 物件「クラウドベリーの店」 | 記事は "amber-colored fruit" | 「オレンジ色」を「こはく色」に直した |
| | rovaniemi | 物件「ラッピア・ホール」 | 記事は "a performing arts venue and conference centre" | 「劇場とコンサートホール」を「劇場と会議場」に直した |

## 一致したが、照合の AI が添えた注意(データは変えていない)

- trondheim: 997年の建設は、Trondheim の記事では断定、Olaf Tryggvason の記事では "is said to have" と伝承扱い。人口は市(218,460)と比べて一致、都市部(186,364)とは -11%。NTNU が最大なのは学生数で。
- bergen: 干し鱈の交易は Stockfish の記事ではなく Bergen の記事("Stockfish was the main reason …")で確かめた。ブリッゲンが木造なのは、Bryggen の記事の間接的な記述だけ。
- gothenburg: カテガットは記事では "a sea"。日本語の通称の「カテガット海峡」とした。町を築いたのは Gothenburg の記事("founded Gothenburg by royal charter in 1621")で確かめた。
- uppsala: 北欧最古の大学は Uppsala University の記事("oldest university in Sweden and the Nordic countries")で確かめた。
- turku: 正式に首都だったのは1809〜1812年。記事は "the country's first capital"。コーヒーの消費量は Finnish cuisine が言い切り、Coffee culture は "typically occupying the top spot"。世界最大級のクルーズ客船は Icon of the Seas の記事で確かめた。
- tampere: 人口は市として第3、都市部としては第2。
- rovaniemi: サンタクロース村の白線は1865年の北極圏の位置。ロヴァニエミが焼かれたことは Lapland War ではなく Rovaniemi の記事で確かめた。
- tartu: 「キスする学生たち」は Kissing Students の記事で確かめた。
- kaunas: ビリニュスは1920〜22年が中部リトアニア共和国、1922〜39年がポーランド領。杉原千畝は英語版では "vice-consul"。世界遺産の登録日は記事により9月18日と23日(年は2023年で一致)。ネマン川はクルシュー潟を経てバルト海に出る。

## 開けなかった記事と、代わりに使った記事

| 駅 | 指定した記事 | 状態 | 代わりに使った記事 |
|---|---|---|---|
| odense | H. C. Andersen's House | 記事がない | Hans Christian Andersen Museum |
| trondheim | Olaf II of Norway | 転送 | Olaf Haraldsson |
| uppsala | Linnaeus Garden | 転送 | Linnaean Garden |
| bergen | Fish market(Bergen の記事の中) | 記述がない | なし(物件を消した。上の食い違い) |
| turku | Aura River | 曖昧さ回避のページ | Turku |
| turku | Coffee in Finland | 記事がない | Finnish cuisine、Coffee culture |
| tampere | Pyhäjärvi (Pirkanmaa) | 記事がない | Pyhäjärvi (Tampere region) |
| tampere | James Finlayson | 曖昧さ回避のページ | Finlayson (company)、Tampere |
| kaunas | Sugihara House | 記事がない | Kaunas、Chiune Sugihara |
| kaunas | Modernist Kaunas (UNESCO) | 記事がない | Modern architecture of Kaunas |

ほかに、Cloudberry は Rubus chamaemorus へ、Kiruna Mine は Kiruna mine へ、Šaltibarščiai は Cold beet soup へ転送され、転送先で確かめた。

## 使った記事

- aarhus: Aarhus / Rugbrød / Den Gamle By / ARoS Aarhus Kunstmuseum / Aarhus University / Vestas / Jutland
- odense: Odense / Æbleskiver / Universal Robots / Hans Christian Andersen / Hans Christian Andersen Museum / St. Canute's Cathedral / Canute IV of Denmark / Funen
- bergen: Bergen / Fish market / Stockfish / Fløibanen / Edvard Grieg / Troldhaugen / Bryggen / Hanseatic League / Fjord
- trondheim: Trondheim / Sodd / Bakklandet / Norwegian University of Science and Technology / Nidaros Cathedral / Olaf Tryggvason / Olaf Haraldsson
- gothenburg: Gothenburg / Feskekôrka / Liseberg / SKF / Port of Gothenburg / Volvo Cars / Gustavus Adolphus / Kattegat
- uppsala: Uppsala / Cinnamon roll / Linnaean Garden / Gamla Uppsala / Uppsala Cathedral / Uppsala University / Carl Linnaeus
- kiruna: Kiruna / Rubus chamaemorus / Icehotel (Jukkasjärvi) / Esrange / Kiruna mine / LKAB / Arctic Circle
- turku: Turku / Turku Castle / Turku Cathedral / Meyer Turku / Icon of the Seas / Finnish cuisine / Coffee culture
- tampere: Tampere / Mustamakkara / Pyynikki / Moomin Museum / Finlayson (company) / Näsijärvi / Pyhäjärvi (Tampere region)
- rovaniemi: Rovaniemi / Sautéed reindeer / Arktikum / Lappia Hall / Santa Claus Village / Lapland War / Alvar Aalto / Lapland (Finland)
- tartu: Tartu / Lake Peipus / Kissing Students / University of Tartu / Estonian National Museum / Emajõgi / Swedish Livonia
- kaunas: Kaunas / Cold beet soup / Chiune Sugihara / Kaunas Castle / Žalgiris Arena / Modern architecture of Kaunas / Neman / Neris / Temporary capital of Lithuania
