# 照合の結果: 22 フランス・ベネルクス・イギリス・アイルランドの駅

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。

- 対象: 追加した14駅の物件68件(`src/board/properties.ts`)、解説42件とクイズ42問(`src/board/station-info.ts`)
- 照合: 下書きとは別の AI(2つのサブエージェントが7駅ずつ担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-21)。クイズは、正解が記事で確かめられるか、問題文の事実が記事にあるか、不正解の選択肢が正解にもなりえないか(正解がちょうど1つか)を見た。人口は、記事の市の人口と ±10% 以内かを見た。
- 結果: 一致143件、一致しない9件(食い違い9件、出典が開けない0件)

一致しなかった9件は、照合した AI が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 追加した駅と選んだ理由

この地域の駅は、もとの7駅(パリ、マルセイユ、ロンドン、ダブリン、ブリュッセル、アムステルダム、ルクセンブルク)に14駅を足して21駅になった。

| 駅 | 国 | 選んだ理由 |
|---|---|---|
| リヨン | フランス | 人口がフランスで3番目。絹織物、美食、ローマの植民市ルグドゥヌム、映画の発祥。アルプス越えでミラノへつなぐ |
| リール | フランス | 北部の中心都市。英仏海峡トンネルを通る列車がロンドン・ブリュッセルへ分かれる鉄道の要所。織物工業 |
| ストラスブール | フランス | 欧州議会が置かれる。ドイツとの国境のライン川に面し、ドイツ・スイス方面への入口 |
| ボルドー | フランス | ワインの取引で栄えた港町。戦争のたびにフランスの政府が移った |
| トゥールーズ | フランス | 人口がフランスで4番目。エアバスの拠点(航空宇宙産業)。西ゴート王国の都 |
| ニース | フランス | コート・ダジュールの観光の中心。1860年にフランス領になった。イタリアへの海沿いの路線 |
| アントウェルペン | ベルギー | ベルギーで人口が最も多い市。ヨーロッパで2番目の港、ダイヤモンドの取引、ルーベンス |
| ロッテルダム | オランダ | オランダで2番目の都市で、ヨーロッパ最大の港。1940年の爆撃 |
| マンチェスター | イギリス | 産業革命と綿工業の中心。世界初の都市間鉄道、世界初のプログラム内蔵式コンピューター |
| リバプール | イギリス | アイルランド島へ渡る航路の港。ビートルズ、世界初の都市間鉄道のもう一方の端 |
| エディンバラ | イギリス | スコットランドの首都 |
| カーディフ | イギリス | ウェールズの首都。石炭の積み出し港として発展した |
| ベルファスト | イギリス | 北アイルランドの首都。造船(タイタニック号)、リネン |
| コーク | アイルランド | アイルランドで2番目の都市。タイタニック号が最後に寄港した港がある |

## 路線と航路の変更

- パリ–ロンドンを、リール経由(パリ–リール、リール–ロンドン)に替えた。パリ–ブリュッセルも、リール経由(リール–ブリュッセル)に替えた。
- パリ–マルセイユを、リヨン経由(パリ–リヨン、リヨン–マルセイユ)に替えた。マルセイユ–ミラノは、アルプス越えのリヨン–ミラノと、海沿いのニース–ミラノに替えた。
- ブリュッセル–アムステルダムを、アントウェルペン・ロッテルダム経由に替えた。
- ロンドン–ダブリンの航路を、リバプール–ダブリンとリバプール–ベルファストの航路に替えた。アイルランド島の駅(ダブリン、コーク、ベルファスト)へは航路でだけ渡れる。ロンドンは港でなくなった。
- 新しい路線: パリ–ストラスブール、パリ–ボルドー、ボルドー–トゥールーズ、トゥールーズ–マルセイユ、リヨン–ストラスブール、ストラスブール–フランクフルト、ストラスブール–チューリッヒ、ロンドン–カーディフ、ロンドン–マンチェスター、マンチェスター–リバプール、マンチェスター–エディンバラ、ロンドン–エディンバラ、ベルファスト–ダブリン、ダブリン–コーク。
- 距離の目安(130kmに1マス)は変えていない。駅が増えた分、区間が短くなり、総マス数は258(駅56、プラス91・マイナス71・カード40)。約40駅で約200、約300駅で約800の間を駅の数に比例させた目安(約240)に近い。
- カード売り場をリヨンとマンチェスターに足した(合わせて10駅)。自然地理ラベルにガロンヌ川を足した。

## ★ 人に決めてほしいこと: 承認済みのランダムイベントの変更

ランダムイベント(チケット16で人が承認した一覧)が、なくした区間を参照していたので、次のように直した。承認し直すか、別の区間を選んでほしい。

| 確認 | イベント | 前 | 後 |
|---|---|---|---|
| | アルプスの大雪 | マルセイユ–ミラノ | リヨン–ミラノ(フレジュスのトンネルでアルプスを越える区間) |
| | 北大西洋の冬の嵐 | ロンドン–ダブリン | リバプール–ダブリン、リバプール–ベルファスト(両方が止まると、その月はアイルランド島へ渡れない。前もダブリンへ渡れなかったのと同じ) |
| | 地中海の夏のバカンス | 対象の駅にニースがない | ニースを足した |

## 食い違い(9件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。

| 確認 | 駅 | 項目 | 記事の記述(要旨) | 反映した内容 |
|---|---|---|---|---|
| | lyon | 物件「フルヴィエールの大聖堂」 | 「小バシリカ」であって、大聖堂(cathedral)ではない。リヨンの大聖堂は別のサン・ジャン大聖堂 | 名称を「フルヴィエールの聖堂」、解説を「ノートルダム聖堂(バシリカ)」に直した |
| | lyon | クイズ「フルヴィエールの丘に建つ…」 | 同上 | 問題文の「大聖堂」を「聖堂」に直した |
| | lille | クイズ「リールにある、フランス最大級の美術館は?」 | 不正解のルーヴル・オルセー・ポンピドゥーも「フランス最大級の美術館」に当てはまる | 問題文を「リールにある美術館は?」に直した(不正解はどれもパリの美術館) |
| | strasbourg | 物件「クグロフの菓子店」 | 起源の国はフランス・ドイツ・オーストリア・スイス。本文にアルザスの名前はない(記事に書かれていない) | 「フランス(アルザス)・ドイツ・オーストリア・スイスで親しまれている菓子」に直した |
| | toulouse | 物件「ソーセージの店」 | 「粗びき」の記述がない(記事に書かれていない) | 「粗びき」を消した |
| | toulouse | 物件「航空機の組立工場」とクイズ「エアバス」 | 登記上の本社はオランダのライデン。事業の本社がブラニャック | 物件とクイズの「本社を置く」を「事業の本拠を置く」に直した |
| | nice | 物件「カーニバルの会場」 | 毎年2月、ときに3月初めまで | 「毎年2月から3月初めにかけて開かれる」に直した |
| | cork | 物件「バターの博物館」 | 19世紀に「世界最大のバターの輸出地」だった(「世界最大の市場」ではない) | 「バター取引所が栄えた19世紀、コークは世界最大のバターの輸出地だった」に直した |
| | manchester | 物件「サッカー場」 | マンチェスター・ユナイテッドの本拠地は、隣のトラフォード区にある | 「どちらもマンチェスターの名を持つクラブ」に直した |

## 一致だが、照合の AI の注意を受けてデータを変えたもの

| 確認 | 駅 | 項目 | 照合の AI の注意 | 反映した内容 |
|---|---|---|---|---|
| | antwerp | 人口 | 記事では約56.5万(2024年) | 53万から56万に直した |
| | manchester | 人口 | 記事では約58.8万 | 55万から59万に直した |
| | antwerp | 物件「フリットの店」 | 記事は "very popular in Belgium"。「代表する」は少し強い | 「ベルギーでとても人気のある料理」に直した |
| | manchester | 解説(歴史)とクイズ「1830年の鉄道」 ★ | 記事に "the first inter-city railway in the world" とあるが、「その呼び方は後の時代のもの」という但し書きがある | 解説を「…を結ぶ鉄道が開業した。世界初の都市間鉄道とされる」、クイズを「世界初の都市間鉄道とされる鉄道は、マンチェスターとどの都市を結んだ?」(正解はリバプール)に直した |

## 一致したが、照合の AI が添えた注意(データは変えていない)

- toulouse: サン・セルナン聖堂の「ロマネスク様式の建物で最大」は、Toulouse の記事で確かめた(聖堂の記事には書かれていない)。
- antwerp: 港の「ヨーロッパで2番目」は、Antwerp の記事で確かめた。
- manchester: 「マンチェスター・ベイビー」の「世界初のプログラム内蔵式の電子計算機」は、Manchester Baby の記事の "the first electronic stored-program computer" に合う。

## ★ 人に決めてほしいこと: 距離の目安

仕様には「最終段階で約150kmに1マス」と「段階ごとに距離の目安を細かくする」の2つがある。07 で約40駅・総マス数約200に合わせて130kmにしたので、今の目安は、最終段階の150kmより細かい。この段階では130kmのまま変えていない。総マス数のテストの目安(駅約55、総マス数220〜260)は、仕様にある「約40駅で約200、約300駅で約800」を、駅の数に比例させて間を埋めた値で、仕様に書かれた数ではない。

## 使った記事

- lyon: Lyon / Bouchon / Workers Leaving the Lumière Factory / Basilica of Notre-Dame de Fourvière / Lugdunum / List of World Heritage Sites in France
- lille: Lille / Maroilles cheese / Braderie de Lille / Palais des Beaux-Arts de Lille / Charles de Gaulle
- strasbourg: Strasbourg / Choucroute garnie / Gugelhupf / Kronenbourg Brewery / Strasbourg Cathedral / La Marseillaise / List of World Heritage Sites in France
- bordeaux: Bordeaux / Canelé / Bordeaux wine / La Cité du Vin / Miroir d'eau
- toulouse: Toulouse / Cassoulet / Saucisse de Toulouse / Cité de l'espace / Basilica of Saint-Sernin, Toulouse / Airbus / Visigothic Kingdom
- nice: Nice / Socca (food) / Salade niçoise / Nice Carnival / Henri Matisse / Musée Matisse (Nice) / Treaty of Turin (1860) / Promenade des Anglais
- antwerp: Antwerp / French fries / Rubenshuis / Cathedral of Our Lady (Antwerp) / Port of Antwerp-Bruges / Antwerp diamond district
- rotterdam: Rotterdam / Soused herring / Cube houses / Markthal / Erasmusbrug / Port of Rotterdam / Rotterdam Blitz
- manchester: Manchester / Eccles cake / Cottonopolis / Science and Industry Museum / Manchester Baby / Liverpool and Manchester Railway / Manchester United F.C.
- liverpool: Liverpool / Scouse (food) / Cavern Club / The Beatles / Royal Albert Dock, Liverpool / River Mersey
- edinburgh: Edinburgh / Haggis / Scotch whisky / Edinburgh Festival Fringe / Old and New Towns of Edinburgh / Castle Rock, Edinburgh / Scottish Parliament
- cardiff: Cardiff / Welsh cake / Cardiff Castle / Millennium Stadium
- belfast: Belfast / Ulster fry / Titanic Belfast / Belfast City Hall / Titanic / River Lagan
- cork: Cork (city) / Soda bread / Cork Butter Museum / English Market / Cobh / Blarney Stone / Burning of Cork
