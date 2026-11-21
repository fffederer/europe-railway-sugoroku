# 照合の結果: 24 イベリア半島・イタリア・ギリシャ・マルタ・キプロスと周辺の小国の駅

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。

- 対象: 追加した13駅の物件60件(`src/board/properties.ts`)、解説・歴史・人口 各13件とクイズ39問(`src/board/station-info.ts`)
- 照合: 下書きとは別の AI(2つのサブエージェントが6駅と7駅を担当)が、英語版 Wikipedia の記事を開いて照合した(2026-11-21)。クイズは、正解が記事で確かめられるか、問題文の事実が記事にあるか、不正解の選択肢が正解にもなりえないか(正解がちょうど1つか)を見た。人口は、記事の市の人口と ±10% 以内かを見た。
- 結果: 138項目のうち一致122件、一致しない16件(食い違い16件、出典が開けない0件)

一致しなかった16件は、照合した AI が出した直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、データを直してからこの表に書く。

## 追加した駅と選んだ理由

この地域の駅は、もとの8駅(マドリード、バルセロナ、リスボン、ミラノ、ローマ、ナポリ、バレッタ、アテネ)に13駅を足して21駅になった。盤面全体は81駅。アンドラ・サンマリノ・キプロスは国の一覧(`src/board/countries.ts`)にも足した。

| 駅 | 国 | 選んだ理由 |
|---|---|---|
| セビリア | スペイン | アンダルシアの州都で、人口はスペインで4番目。新大陸との交易の港(通商院)、大聖堂とコロンブスの墓、フラメンコ |
| バレンシア | スペイン | 人口がスペインで3番目。地中海の大きな港、パエリアの発祥の地、火祭り |
| ビルバオ | スペイン | バスク州最大の都市。19世紀の鉄鉱石・製鉄・造船、グッゲンハイム美術館。フランス(ボルドー)からイベリア半島への大西洋側の入口 |
| ポルト | ポルトガル | ポルトガル第2の都市。ポートワイン、国名の由来(ポルトゥス・カレ) |
| アンドラ・ラ・ベリャ | アンドラ | アンドラの首都(周辺の小国)。ヨーロッパで最も高い所にある首都。ピレネー山脈を越える路線の途中 |
| トリノ | イタリア | イタリア王国の最初の首都、フィアットの自動車産業。リヨンからアルプスを越える路線の入口 |
| ヴェネツィア | イタリア | ヴェネツィア共和国の都、運河とガラス工芸。ミラノ–リュブリャナの路線の途中 |
| ボローニャ | イタリア | 世界最古の大学。イタリアの南北を結ぶ鉄道の要所(ミラノ–ローマの途中) |
| フィレンツェ | イタリア | ルネサンスとメディチ家の町。ミラノ–ローマの路線の途中 |
| サンマリノ | サンマリノ | サンマリノの首都(周辺の小国)。現存する最古の共和国とされる |
| パレルモ | イタリア | シチリア島の州都。地中海で最も大きい島。マルタへの航路の途中 |
| テッサロニキ | ギリシャ | ギリシャ第2の都市、アタテュルクの生地。ソフィア–アテネの路線の途中、イスタンブールへの分かれ道 |
| ニコシア | キプロス | キプロスの首都(この地域の国のうち、駅がなかった国) |

足さなかった小国: バチカン(ローマから約3.5kmで、地図の上でローマの駅と重なる)、モナコ(ニースから約13kmで、同じく重なる。フランスの地域で扱う)。

## 路線の変更

- ミラノ–ローマを、ボローニャ・フィレンツェ経由(ミラノ–ボローニャ、ボローニャ–フィレンツェ、フィレンツェ–ローマ)に替えた。
- リヨン–ミラノを、トリノ経由(リヨン–トリノ、トリノ–ミラノ)に替えた。リヨン–トリノは、フレジュスのトンネルでアルプスを越える区間。
- ミラノ–リュブリャナを、ヴェネツィア経由(ミラノ–ヴェネツィア、ヴェネツィア–リュブリャナ)に替えた。
- ソフィア–アテネを、テッサロニキ経由(ソフィア–テッサロニキ、テッサロニキ–アテネ)に替えた。
- ナポリ–バレッタの航路を、パレルモ経由(ナポリ–パレルモ、パレルモ–バレッタ、どちらも航路)に替えた。シチリア島へは航路でだけ渡る。
- 新しい路線: リスボン–ポルト、リスボン–セビリア、マドリード–セビリア、マドリード–バレンシア、バレンシア–バルセロナ、マドリード–ビルバオ、ビルバオ–ボルドー、バルセロナ–アンドラ・ラ・ベリャ、アンドラ・ラ・ベリャ–トゥールーズ、ヴェネツィア–ボローニャ、ボローニャ–サンマリノ、テッサロニキ–イスタンブール、アテネ–ニコシア(航路)。
- アテネを港のある駅にした(ピレウス港)。路線どうしは交差しない。
- 陸の路線のマスが海の上に来ないよう、区間に経由地を持たせ、実際の主要な鉄道に沿ってマスを置くようにした(人の指示、2026-11-21)。マスの数は経由地をたどった道のりで決める。海の上のマスは、グレートベルトの橋(ハンブルク–コペンハーゲン)の1つだけ。経由地を置いた区間: トゥールーズ–マルセイユ、バルセロナ–マルセイユ、バレンシア–バルセロナ、ビルバオ–ボルドー、ベルファスト–ダブリン、ハンブルク–コペンハーゲン、コペンハーゲン–ストックホルム、タリン–サンクトペテルブルク、サンクトペテルブルク–ヘルシンキ、テッサロニキ–アテネ、テッサロニキ–イスタンブール、ソフィア–イスタンブール。
- 実際に同じ線路を通る路線は、駅以外の分岐のマスで分けた。トゥールーズ–マルセイユとバルセロナ–マルセイユはナルボンヌで、ソフィア–イスタンブールとテッサロニキ–イスタンブールはペフリヴァンキョイで合わさる。
- 距離の目安(130kmに1マス)は変えていない。総マス数は331(駅81、プラス113・マイナス87・カード50)。テストの目安は「駅約81、総マス数約320(300〜340)」にした(下の ★)。
- カード売り場をセビリアとアテネに足した(合わせて14駅)。自然地理ラベルにドウロ川・グアダルキビル川・アルノ川を足した。

## ★ 人に決めてほしいこと

| 確認 | 項目 | 今の状態 |
|---|---|---|
| | **総マス数の目安** | 駅81で総マス数331。「約40駅で約200、約300駅で約800」を駅の数に比例させた約279より多い。23 で「駅68で283」をよしとしたのと同じ考え方で、このままにしてある。テストの範囲は300〜340 |
| | **アルプスの大雪の対象の付け替え** | 承認済みのイベント「アルプスの大雪」が参照していたリヨン–ミラノがなくなったので、同じアルプス越え(フレジュス)のリヨン–トリノに付け替えた(`src/board/events.ts`、説明の文も直した)。承認待ち |
| | **ニコシアを港のある駅にしたこと** | ニコシアは内陸の町だが、キプロスへ渡る航路の発着駅として港のある駅にした。港のある実際の都市(リマソール、ラルナカ)にする案もある |
| | **鉄道のない区間** | アンドラとサンマリノには鉄道がない。ピレネー山脈を越える道としてバルセロナ–アンドラ・ラ・ベリャ–トゥールーズを、リミニ経由の道としてボローニャ–サンマリノを路線にした。リスボン–セビリアも直通の鉄道はないが、路線にした |
| | **定期の旅客航路のない区間** | パレルモ–バレッタとアテネ–ニコシアは、定期の旅客航路ではない(マルタへの実際の航路はシチリア島のポッツァッロなどから、キプロスの港はリマソール)。島へ渡る航路として置いた |
| | **バチカンとモナコ** | 地図の上で隣の駅と重なるので、駅にしなかった |

## 食い違い(16件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。照合の AI が「一致だが注意」とした項目のうち、記事と合わない・記事に書かれていない・記事どうしで食い違うものは、食い違いに数え直した(7件、表の ※)。

| 確認 | 駅 | 項目 | 記事の記述(要旨) | 反映した内容 |
|---|---|---|---|---|
| | bilbao | 解説 | Bilbao: ネルビオン川などが "form an estuary … 'estuary of Bilbao'"。市は海から約16km内陸。河口にあるのはビスカヤ橋のほう | 「ネルビオン川がつくる入り江(ビルバオ河口)に沿って広がる」に直した |
| | porto | 人口 | Porto: "an estimated population of 273,476" | 23万を27万に直した |
| | porto | 物件「書店レロ」 | Livraria Lello: ネオゴシックは外観。"In 1906, the Livraria Lello was inaugurated" | 「1906年に開いた書店で、二手に分かれる大階段のある、華やかな内装で知られる」に直した |
| | turin | 物件「ヴェルモットの酒造」 | Vermouth: "Carpano introduced the first sweet vermouth in 1786 in Turin"。香草のワインはそれより前からある | 「1786年、トリノで最初の甘口ヴェルモットが作られた」に直した |
| | bologna | 物件「モルタデッラの店」 | Mortadella: "The best-known version of mortadella is mortadella Bologna PGI"。ボローニャ発祥とは書いていない | 「豚肉で作る太いソーセージ。ボローニャのものが最もよく知られる」に直した |
| | bologna | クイズ(モルタデッラ) | 同上 | 問題文を「ボローニャのものが最もよく知られる、豚肉で作る太いソーセージは?」に直した |
| | thessaloniki | 物件「テッサロニキ港」 | Port of Thessaloniki: "the second largest container port in the country"、"the country's largest export port"。ピレウスとの比較はない | 「ギリシャで2番目に大きいコンテナ港で、ギリシャ最大の輸出港」に直した |
| | nicosia | 人口 | Nicosia: 南側の市の人口は 2021年に111,797 | 5.5万を11万に直した |
| | nicosia | 解説 | 島の中央・平野とは書いていない。Cyprus: "The capital and largest city of Cyprus is Nicosia" | 「キプロスの首都で、キプロスで最も大きい都市」に直した |
| | venice | 解説 ※ | Venice: 冒頭は "126 islands"、地理の節は 118。記事の中で食い違う | 「100あまりの小島」に直した |
| | florence | 物件「ビステッカの食堂」 ※ | Bistecca alla fiorentina: 発祥地は Tuscany。名前は「フィレンツェ風」の意味 | 「トスカーナ地方の料理。名前は『フィレンツェ風のステーキ』の意味」に直した |
| | thessaloniki | 歴史 ※ | Cassander: 王を名乗ったのは紀元前305年。Thessaloniki: "around 315 BC" | 「紀元前315年ごろ、のちにマケドニアの王となるカッサンドロスが築き」に直した |
| | thessaloniki | 物件「国際見本市」 ※ | "The 2020 fair was cancelled due to the COVID-19 pandemic" | 「1926年から毎年9月の初めに開かれている(中止された年もある)」に直した |
| | thessaloniki | 物件「ブガツァの店」 ※ | Bougatsa: "sweet or savoury"、"Its modern version originated in Northern Greece" | 「朝食の料理で、甘いものも塩味のものもある。いまの形はギリシャ北部で生まれた」に直した |
| | nicosia | 歴史 ※ | グリーンラインは線で、緩衝地帯とは別のもの。Nicosia: "the last divided capital in Europe" | 「町の中を国連の緩衝地帯が通り、町は南北に分かれている。ヨーロッパで最後の、分断された首都とされる」に直した |
| | andorra-la-vella | 物件「カサ・デ・ラ・バイ」 ※ | Casa de la Vall: 1580年は要石に刻まれた年で、慣例で建てた年とされる。Andorra la Vella の記事は "early sixteenth century" | 「1580年に建てられたとされる館」に直した |

## 一致だが、照合の AI の注意を受けてデータを変えたもの

| 確認 | 駅 | 項目 | 照合の AI の注意 | 反映した内容 |
|---|---|---|---|---|
| | andorra-la-vella | 人口 | 記事は24,042(±10%以内) | 2.2万を2.4万に直した |
| | porto | クイズ(首都) | 不正解のコインブラは1131〜1255年に首都だった | 問題文を「いまのポルトガルの首都は?」に直した |

## 一致したが、照合の AI が添えた注意(データは変えていない)

- seville: コロンブスの墓は Seville Cathedral の "houses the tomb of Christopher Columbus" で確かめた。遺骨の場所にはほかの説もある。
- seville: 大聖堂は記事では "the largest Gothic cathedral"。データは控えめに「世界最大級」とした。
- valencia: バレンシア港は2021年に地中海で2番目(タンジェ・メッド港に次ぐ)。データは「最も多い港の1つ」。
- bilbao: 19世紀の鉄鉱石と製鉄・造船は Basque Country (autonomous community) の記事で確かめた。BBVA は "headquartered in Bilbao, with operative offices in Madrid"。
- porto: 国名の由来は Portugal の "derives from Latin Portus Cale" で確かめた。
- andorra-la-vella: エスクデーリャは Andorra の記事の料理の部分で確かめた。
- turin: 「トリノの象徴」とフィアットの創業地は Turin の記事で確かめた。
- san-marino: 記事は "claims … the oldest extant sovereign state, and the oldest constitutional republic"。データは「とされる」とした。聖マリヌスが石工だったことと301年は伝承で、データも「伝説では」と書いた。
- thessaloniki: アタテュルクの生年は Atatürk の記事では "c. 1881"、Thessaloniki の記事では1881年。
- nicosia: ヴェネツィアの城壁は、本文は "a circular shape"、infobox と Nicosia の記事は星形("the shape of a star with eleven bastions")。

## 使った記事

- seville: Seville / Gazpacho / Bitter orange / Flamenco / Alcázar of Seville / Seville Cathedral / Giralda / Casa de Contratación / Guadalquivir / Christopher Columbus
- valencia: Valencia / Horchata / Cyperus esculentus / Paella / Falles / Port of Valencia / City of Arts and Sciences / James I of Aragon / Spain
- bilbao: Bilbao / Pintxo / Vizcaya Bridge / BBVA / Guggenheim Museum Bilbao / Basque Country (autonomous community)
- porto: Porto / Francesinha / Azulejo / São Bento railway station / Livraria Lello / Port wine / Vila Nova de Gaia / Douro / Portugal / Coimbra
- andorra-la-vella: Andorra la Vella / Andorra / Escudella i carn d'olla / Casa de la Vall / Co-princes of Andorra
- turin: Turin / Gianduja (chocolate) / Vermouth / Museo Egizio / Mole Antonelliana / Fiat
- venice: Venice / Bacaro / Murano glass / Gondola / Venice Biennale / St Mark's Basilica / Rialto Bridge / Marco Polo
- bologna: Bologna / Bolognese sauce / Mortadella / Two Towers, Bologna / University of Bologna / Porticoes of Bologna
- florence: Florence / Bistecca alla fiorentina / Gucci / Ponte Vecchio / Uffizi / Florence Cathedral / House of Medici / Arno
- san-marino: City of San Marino / San Marino / Torta Tre Monti / Postage stamps and postal history of San Marino / Three Towers of San Marino / Monte Titano / Saint Marinus
- palermo: Palermo / Arancini / Cannoli / Teatro Massimo / Arab-Norman Palermo and the Cathedral Churches of Cefalù and Monreale / Kingdom of Sicily / Sicily
- thessaloniki: Thessaloniki / Bougatsa / Thessaloniki International Fair / White Tower of Thessaloniki / Port of Thessaloniki / Paleochristian and Byzantine monuments of Thessaloniki / Mustafa Kemal Atatürk / Cassander
- nicosia: Nicosia / Halloumi / Commandaria / Cyprus Museum / Venetian walls of Nicosia / Cyprus / British Cyprus
