# 照合の結果: 物件の作り直し 05 イベリア半島・イタリア・ギリシャ・マルタ・キプロスと周辺の小国

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。ルールは `docs/EUsugoroku_property_rules.md`。

- 対象: 格子の盤面の90駅の物件 339 行(同一物件をまとめた行。物件は497件)。利用者の判断を入れたあとは342行・503件(下の「利用者の判断で直したこと」)。照合したのは物件の題材と解説(価格・収益率・知名度・根拠の値はゲームの調整値で、照合の対象外)。
- 照合: 下書きとは別の AI(4つのサブエージェントが約85行ずつ担当)が、英語版 Wikipedia の記事の本文(wikitext)を開いて照合した(2026-12-04)。直した行のうち92行(記事・解説・題材を替えた行)は、別のサブエージェントがもう一度照合した。
- 結果: 1回目は340行のうち一致254、食い違い60、出典が開けない26。2回目(92行)は一致86、食い違い6。照合のあとに2行を消し、2行を足して、いまは339行。
- 下書き(記事名つき)は `.scratch/property-rework/drafts/05-*.txt`、言語版の数は `05-editions.tsv`、表への書き込みは `scripts/property-prices/draft.ts`。
- バルセロナ・ミラノ・ローマは8件に決めきれず、候補を [property-rework-05-candidates.md](property-rework-05-candidates.md) に置いた。2026-12-04 に利用者が8件を選んだ。

2026-12-04 に利用者が一覧のすべての行を確認した(表の「確認」の ✓。判断が分かれる論点も、いまの扱いのままとした)。

食い違いと出典が開けない項目は、照合した AI の直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、表を直してからこの一覧に書く。

## 特に確かめてほしい項目

照合の AI の直す案をそのまま使わず、物件を替えたり消したりした行。

| 確認 | 駅 | 変えたこと | 理由 |
|---|---|---|---|
| ✓ | santander | アンチョビの店 → ソバオの菓子店(記事 Sobao) | 記事 Santoña にアンチョビの記述がなく、アンチョビの記事にもサントーニャがない。カンタブリアを代表する菓子に替えた。→ 利用者の判断で戻した(下の「利用者の判断で直したこと」) |
| ✓ | vigo | ムール貝の養殖いかだ → リアス・バイシャスのぶどう畑(記事 Rías Baixas DO) | 記事 Galician cuisine にムール貝もビーゴもない。ビーゴのあるポンテベドラ県のワインの産地に替えた(記事にビーゴの名はない)。→ 利用者の判断で戻した(下の「利用者の判断で直したこと」) |
| ✓ | burgos | ブルゴス・チーズの店を消し、モルシージャの店を1件→3件(記事 Blood sausage) | 「Burgos cheese」の英語版の記事がない。記事 Blood sausage のスペインの節に、米を入れたブルゴスのモルシージャがある |
| ✓ | zaragoza | オペル・サラゴサ工場 → オペル・コルサ工場(根拠の値 150→40) | 記事 Figueruelas は「オペルの工場」ではなく「GM が開き、いまはステランティスの工場で、オペル・コルサを5世代造ってきた」と書いている。ブランドを表す物件名にし、根拠はコルサの売上高の推定にした。→ 利用者の判断で工場を消した(下の「利用者の判断で直したこと」) |
| ✓ | castellon | オレンジ畑 → 柑橘の畑 | 記事 Province of Castellón は「柑橘類」と書き、オレンジとは書いていない |
| ✓ | perugia | ペルジーナの本社 → ペルジーナ工場、アッシジの聖フランチェスコ大聖堂 → 〜聖堂 | 本社は1988年からミラノ(工場がペルージャ)。アッシジの建物は cathedral ではなく basilica。記事にペルージャの名はない(アッシジはペルージャ県の町) |
| ✓ | taranto | ターラントの製鉄所の記事を Acciaierie d'Italia → Ilva (company) に替えた | 記事 Acciaierie d'Italia は Ilva へ転送され、本文に新しい会社名がない。製鉄所は1995年にイルヴァの手を離れている(記事)ので、解説は過去のこととして書いた。根拠の値はいまの運営会社の売上高の推定(30) |
| ✓ | agrigento | アーモンド畑(3件)を消し、カッサータの菓子店(2件)と硫黄鉱山の跡(1件)を足した | 記事 Agrigento にアーモンドも花の祭りもない。カッサータはシチリア全体の菓子で、記事にアグリジェントの名はない |
| ✓ | marsala | スタニョーネの塩田を消し、フローリオの醸造所(1件)を足し、マルサーラ・ワインの酒場を3件→4件 | 「Stagnone」の記事がなく、記事 Stagnone Lagoon にも塩田・風車がない。記事 Florio family に「1832年にマルサーラで創業した醸造所」がある。→ 利用者の判断で戻した(下の「利用者の判断で直したこと」) |
| ✓ | olbia | ムール貝の養殖 → ヴェルメンティーノ・ディ・ガッルーラのぶどう畑 | 記事 Olbia にムール貝の記述がない。ヴェルメンティーノ・ディ・ガッルーラの産地の町にオルビアがある |
| ✓ | kalambaka | イコンの店を消し、フェタ・チーズの店を2件→4件 | 記事 Meteora にイコン・店の記述がない |
| ✓ | valletta | うさぎ料理(フェンカタ)の食堂 → うさぎの煮込みの食堂(記事 Maltese cuisine) | 「Fenkata」の記事がない。うさぎの煮込みはマルタの国民食とされる |
| ✓ | andorra-la-vella | カルデアのタグ「温泉」を外した | 記事は spa resort とだけ書き、温泉(thermal / hot spring)の記述がない。→ 利用者の判断でタグを付け直した(下の「利用者の判断で直したこと」) |
| ✓ | verona | ジュリエットの家を消し、パンドーロの菓子店を1件→2件 | 下書きの段階で英語版の記事がないことがわかった(照合の前)。→ 利用者の判断で戻した(下の「利用者の判断で直したこと」) |

## 利用者の判断で直したこと(2026-12-04)

「特に確かめてほしい項目」と候補の表への、利用者の判断を反映した。足した行と解説を替えた行(11行)は、下書きとは別の AI が英語版 Wikipedia と照合し、11行すべて一致した。

| 駅 | 直したこと | 照合した記事 | 町とのつながり |
|---|---|---|---|
| santander | アンチョビの店(3件)を戻し、ソバオの菓子店を3件→2件、ラバスの店(1件)を足した | Cantabrian cuisine("Processed anchovies from the town of Santoña are appreciated worldwide")、Squid as food | 弱い(カンタブリアまで。サンタンデールの名はない) |
| vigo | ムール貝の養殖いかだ(2件)を戻し、カキ料理の店(2件)を足し、ペスカノバの本社を消した | Mussel("Spain remained the industry leader")、Ria de Vigo("good for fishing and shell fishing") | ムール貝はない(記事にビーゴもガリシアもない。スペイン語版の記事 Vigo には入り江のいかだでムール貝を育てる記述がある)。カキは記事にない(入り江の貝の漁まで) |
| zaragoza | オペル・コルサ工場を消し、テルナスコ・デ・アラゴンの食堂(1件)を足した | Aragonese cuisine | 弱い(アラゴンまで) |
| castellon | タイルの工房 → タイル工房(2件→3件)、ポルセラノサの本社を消した | (解説は変えていない) | — |
| marsala | スタニョーネの塩田(2件)を戻し、フローリオの醸造所を消し、マルサーラ・ワインの酒場を4件→3件 | Marsala, Sicily("the Stagnone Lagoon Natural Reserve – a marine area with salt ponds") | あり |
| andorra-la-vella | カルデアにタグ「温泉」を付け直した | (解説は変えていない) | — |
| verona | ジュリエットの家(1件、知名度4で5億)を戻し、パンドーロの菓子店を2件→1件 | Verona("the Casa di Giulietta, a medieval house associated with the Cappello family ... converted into a museum in the 1930s") | あり。ジュリエットの家の英語版の記事はないので、言語版の数を数えられず、換算表を使わず知名度で価格を決めた。記事のこの段落の出典は信頼の低いウェブページ |
| barcelona | セアトの本社 → ピカソ美術館 | Museu Picasso | あり |
| milan | ピレッリの本社 → コトレッタ・アッラ・ミラネーゼの食堂。ガッレリアのブティック → ブティック街(価格は店の売上高の合計の推定 7億ユーロから70億) | Cotoletta、Galleria Vittorio Emanuele II | あり |
| rome | エニの本社 → ジェラートの店 | Gelato | ない(イタリア生まれまで) |

## 食い違い(1回目 60件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。最上級・方角・町の名の付け足しの違いも含む。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | barcelona | カサ・ミラ | "built between 1906 and 1912" / "completed in December 1910"(完成の年が記事の中で分かれる) | アントニ・ガウディが設計し、1906年から1912年にかけて建てられた集合住宅。(記事 La Pedrera, Barcelona) |
| ✓ | barcelona | サグラダ・ファミリア | "construction of Sagrada Família began under the architect Francisco de Paula del Villar. In 1883, when Villar resigned, Gaudí took over" | 1882年に建設が始まり、翌年からアントニ・ガウディが設計を引き継いだ、いまも建設中の教会。 |
| ✓ | valencia | オレンジ畑 | "Its name refers to the orange-growing region of Valencia, Spain, although the variety was introduced to California from England" | バレンシア・オレンジは、スペインのオレンジの産地バレンシアにちなんで名付けられた、遅く熟す甘いオレンジの品種。 |
| ✓ | zaragoza | ミガスの食堂 | "In Teruel, Aragon, migas includes chorizo and bacon"(サラゴサの名はない) | ミガスは、残ったパンを使うスペインとポルトガルの料理で、アラゴン地方にも独自の作り方がある。 |
| ✓ | zaragoza | オペル・サラゴサ工場 | "The town is home to car factory, opened in 1982 by General Motors and later sold to the PSA Group and currently Stellantis. It has built five generations of the Opel Corsa" | サラゴサ県のフィゲルエラスには、1982年に開かれ、オペル・コルサを造ってきた自動車工場がある。(物件名を「オペル・コルサ工場」に替えた) |
| ✓ | granada | シエラ・ネバダのスキー場 | "the most southerly ski resort in Europe"(「〜の1つ」ではない) | グラナダ県のシエラ・ネバダ山脈にある、ヨーロッパで最も南にあるスキー場。 |
| ✓ | jerez | ゴンサレス・ビアスの醸造所 | "founded by Manuel María González Angel" in 1835(ヘレスは写真の説明だけ) | シェリー「ティオ・ペペ」で知られる、1835年に創業したスペインのシェリーの醸造所。 |
| ✓ | a-coruna | エンパナーダの店 | "one of the most popular dishes of Galician cuisine" / "its current characteristic round shape"(「大きな」「切り分ける」はない) | ガリシアのエンパナーダは、魚介や肉を詰めて丸い形に焼く、ガリシアで人気の料理。 |
| ✓ | a-coruna | ヘラクレスの塔 | "It is the only fully preserved Roman lighthouse still used for maritime signalling."(「最も古い」はない) | ローマ時代に建てられ、完全な形で残っていまも使われている、ただ1つのローマの灯台。 |
| ✓ | a-coruna | インディテックスの本社 | "headquartered in Arteixo, Galicia, Spain" | ガリシアのアルテイショに本社を置く、ザラなどのブランドを持つ衣料品の会社。 |
| ✓ | vigo | ムール貝の養殖いかだ | 記事 Galician cuisine に mussel の語がない | 物件を替えた(「特に確かめてほしい項目」) |
| ✓ | vigo | ビーゴの漁港 | "Vigo is the base for the big fishing companies ... Fish is sent all over Spain and abroad"(「世界で最も大きな漁港の1つ」はない) | ビーゴ港は、大きな漁業会社の拠点で、魚をスペイン国内や外国へ送り出している港。 |
| ✓ | vigo | ペスカノバの本社 | (Nueva Pescanova へ転送)"based in Redondela, Galicia" / "founded in 1960 ... in Vigo" | 1960年にビーゴで創業し、いまはガリシアのレドンデラに本社を置く、スペインの魚介類の会社。 |
| ✓ | pamplona | チストラの店 | "a type of fast-cure sausage from Navarre"(短い期間で熟成させる) | ナバラ地方の、短い期間で熟成させる細い腸詰め。 |
| ✓ | pamplona | ピキージョ・ピーマンの畑 | "traditionally grown in Northern Spain near the town of Lodosa" / "sweet taste with little to no heat"(ナバラ州・赤いはない) | スペイン北部のロドサの町の近くで昔から育てられてきた、辛みのほとんどない甘いピーマン。 |
| ✓ | logrono | リオハのぶどう畑 | (Rioja DOCa へ転送)"grapes grown in ... La Rioja and Navarre, and the Basque province of Álava" / "Spain's first denominación de origen calificada"(「スペインを代表する」はない) | リオハは、ラ・リオハ州やナバラ州などに広がるワインの産地で、1991年にスペインで最初の最上級の原産地呼称を得た。 |
| ✓ | murcia | ムルシアの野菜畑 | "The region is among Europe's largest producers of fruits, vegetables, and flowers"(「ヨーロッパの果樹園」の呼び名はない) | ムルシア州は、ヨーロッパでも有数の、果物や野菜、花の産地。 |
| ✓ | castellon | タイルの工房 | 記事 Castellón de la Plana にタイルの記述がない。Province of Castellón: "Since the 17th century, Castellón has developed an important ceramic and ceramic tile industry" | カステリョン県では17世紀から、カステリョン・デ・ラ・プラナなどで陶磁器とタイルの産業が育ってきた。(記事 Province of Castellón) |
| ✓ | castellon | オレンジ畑 | Province of Castellón: "the economy of Castellón has been focused on the production of citrus and vegetables" | カステリョン県では昔から、柑橘類や野菜の生産が盛んだった。(物件名を「柑橘の畑」に替えた) |
| ✓ | castellon | ポルセラノサの本社 | 情報欄 "hq_location_city = Villarreal"(カステリョンの記述はない) | スペインのビラ・レアル(ビジャレアル)に本社を置く、陶磁器のタイルを造って売る会社。(2回目で直した) |
| ✓ | palma | エンサイマダの菓子店 | "a bread product from Mallorca" / "made with strong flour, water, sugar, eggs, mother dough and ... pork lard"(渦巻きの形はない) | 小麦粉や砂糖、卵、豚の脂などで作る、マヨルカ島のパン菓子。 |
| ✓ | santander | アンチョビの店 | 記事 Santoña にアンチョビの記述がない | 物件を替えた(「特に確かめてほしい項目」) |
| ✓ | coimbra | バイラーダのぶどう畑 | "located in the Beira Litoral Province" / "includes ... some parishes in the municipalities of Vagos and Coimbra" | バイラーダは、コインブラ市の一部も含む、ベイラ・リトラル地方のワインの産地。 |
| ✓ | braga | ヴィーニョ・ヴェルデのぶどう畑 | "a young Portuguese wine from the ... region in the far north of Portugal, which includes the original 1908 Minho Province" | ヴィーニョ・ヴェルデは、ポルトガルの北の端のミーニョ地方などで造られる若いワイン。 |
| ✓ | setubal | アウトヨーロッパ工場 | (Volkswagen Autoeuropa へ転送)"located in the city of Palmela, near Lisbon" | リスボン近くのパルメラにある、フォルクスワーゲンの自動車工場。 |
| ✓ | andorra-la-vella | カルデア | "Caldea is a spa resort in Escaldes-Engordany, Andorra." / "one of Europe's largest spas" | アンドラのエスカルデス=エンゴルダニーにある、ヨーロッパ最大級のスパの施設。(タグ「温泉」を外した) |
| ✓ | turin | ジャンドゥイオットの菓子店 | "Gianduiotti are shaped like ingots" / "The official "birth" of gianduiotti was in 1852 in Turin" | ヘーゼルナッツのペーストを混ぜた、1852年にトリノで生まれた、延べ棒の形のチョコレート。 |
| ✓ | turin | モーレ・アントネッリアーナ | "a major landmark building in Turin" | トリノの主な名所の建物で、中に国立映画博物館がある。 |
| ✓ | bologna | ボロネーゼ(ラグー)の食堂 | "typical of the city of Bologna" / "The earliest documented recipe ... in Imola, near Bologna" | ひき肉などをゆっくり煮込んだ、ボローニャの名物のパスタのソース。 |
| ✓ | bologna | トルテッリーニの店 | "typical of ... Bologna and Modena" / "He is inspired to create a pasta in this shape"(へその形の伝説) | 肉などを詰めた、ボローニャやモデナの名物のパスタで、形は「ヴィーナスのへそ」にたとえられる。 |
| ✓ | bologna | モルタデッラの店 | "The best-known version of mortadella is mortadella Bologna PGI." / "The origin of the name mortadella is debated." | 豚肉に脂の角切りを混ぜて作る大きなソーセージで、最も知られているのはボローニャのモルタデッラ。 |
| ✓ | bologna | ボローニャ大学 | "Teaching began around 1088" / "The date of the University of Bologna's founding is uncertain." | 1088年ごろに教育が始まったとされる、いまも続く世界最古の大学。 |
| ✓ | bologna | ランボルギーニの本社 | "based in Sant'Agata Bolognese"(ボローニャ県の記述はない) | エミリア=ロマーニャ州のサンタガタ・ボロニェーゼに本社を置く、スポーツカーのメーカー。 |
| ✓ | florence | ビステッカ・アッラ・フィオレンティーナの食堂 | "one of the most famous dishes in Tuscan cuisine" | 厚く切った牛のTボーンステーキを焼いた、トスカーナ料理を代表する料理。 |
| ✓ | rome | カルボナーラの食堂 | "It is typical of the Lazio region of Italy." | 卵とチーズ、塩漬けの豚肉、黒こしょうで作る、ローマのあるラツィオ州のパスタ料理。 |
| ✓ | rome | トレヴィの泉 | "it is the largest Baroque fountain in the world" | 1762年に完成した、世界で最も大きなバロック様式の噴水。 |
| ✓ | naples | ピッツァ・ナポレターナの店 | "the art of making it ... is included on UNESCO's list of intangible cultural heritage"(2017年はない) | ナポリ生まれのピッツァで、ナポリのピッツァ職人の技はユネスコの無形文化遺産に登録されている。 |
| ✓ | naples | ナポリ港 | "situated in the centre of Naples" / "one of the busiest cargo ports in Italy" | ナポリの中心部にある、イタリアで11番目に大きい港。(2回目で直した) |
| ✓ | genoa | ジェノヴァ水族館 | "first welcomed the public on October 12, 1993" / "built for Genoa Expo '92" | 1992年のジェノヴァ博覧会のために建てられた、イタリアで最大の水族館。 |
| ✓ | verona | ヴァルポリチェッラのぶどう畑 | "a viticultural zone of the province of Verona, Italy, east of Lake Garda" | ヴェローナ県のガルダ湖の東に広がる、アマローネなどの赤ワインの産地。 |
| ✓ | modena | フェラーリの本社 | "based in Maranello, Italy"(モデナ県の記述はない) | エンツォ・フェラーリが創業した、マラネッロに本社を置くスポーツカーのメーカー。 |
| ✓ | pisa | チェーチナの店 | "a type of thin, unleavened pancake or crêpe made from chickpea flour" / "in Tuscany, where it is called cecina" | ひよこ豆の粉で作る薄い焼き物「ファリナータ」は、カッラーラとマッサを除くトスカーナでは「チェーチナ」と呼ばれる。(2回目で直した) |
| ✓ | perugia | ペルジーナの本社 | "Perugina's registered office has been in Milan since 1988, but the production plants and the Chocolate School are located in Perugia." | 物件名を「ペルジーナ工場」に替えた(解説はそのまま) |
| ✓ | perugia | アッシジの聖フランチェスコ大聖堂 | "the mother church ... in Assisi, a town in the Umbria region" / "a crypt, where the remains of the saint are interred" | 聖フランチェスコの遺骨が納められた、ウンブリア州アッシジの聖堂。(物件名を「〜聖堂」に替えた) |
| ✓ | matera | マテーラのパン屋 | ""Pane di Matera", a type of bread recognizable for its intense flavour and conical shape" | マテーラは、強い風味と円すいの形で知られるパン「パーネ・ディ・マテーラ」で知られる。 |
| ✓ | catania | エトナ山 | "Europe's most active volcano"(「〜の1つ」ではない) | シチリア島の東の海岸にある、ヨーロッパで最も活発な火山。 |
| ✓ | siracusa | ネロ・ダーヴォラのぶどう畑 | "It is named after Avola in the far south of Sicily"(シラクーザ県の記述はない) | シチリア島の南の端の町アーヴォラの名を持つ、シチリアで最も重要な赤ワインのぶどうで、シラクーザ県南部のノートやパキーノのものは質が高いとされる。(2回目で直した) |
| ✓ | agrigento | アーモンド畑 | 記事 Agrigento にアーモンド・花の祭りの記述がない | 物件を替えた(「特に確かめてほしい項目」) |
| ✓ | cagliari | ポエット浜 | "Poetto is the main beach of Cagliari ... It stretches for about 8 km" | カリャリの主な浜で、セッラ・デル・ディアーヴォロからクアルトゥ・サンテーレナまで約8km続く。 |
| ✓ | olbia | ムール貝の養殖 | 記事 Olbia に mussel の記述がない | 物件を替えた(「特に確かめてほしい項目」) |
| ✓ | olbia | コスタ・ズメラルダ | "a coastal area and tourist destination in northern Sardinia" / "one of the most expensive locations in Europe" | サルデーニャ島北部の海岸で、ヨーロッパで最も値の高い土地の1つとされる高級リゾート地。 |
| ✓ | la-spezia | ポルトヴェーネレ | "forming the western tip of the Gulf of La Spezia" / "about 3.2 kilometres (2 mi) south of La Spezia"(色とりどりの家はない) | ラ・スペツィア湾の西の端にある、ラ・スペツィアの南約3.2kmの海辺の町。 |
| ✓ | la-spezia | チンクエ・テッレ | "It lies in the west of La Spezia Province, and comprises five villages" | ラ・スペツィア県の西部の海岸に並ぶ5つの村で、1997年に世界遺産に登録された。 |
| ✓ | vatican | サン・ピエトロ大聖堂 | "is the largest church in the world by interior measure" | 聖ペテロの墓の上に建てられたとされる、内部の大きさで世界最大の教会。 |
| ✓ | san-marino | トルタ・トレ・モンティの菓子店 | "made of layers of thin waffled wafers ... representative of the Three Towers of San Marino"(ティターノ山はない) | サンマリノの3つの塔を表す、薄いウエハースを重ねたサンマリノの菓子。 |
| ✓ | volos | ピリオ山の村 | "a mountain at the southeastern part of Thessaly" / "Modern Pelion's twenty-four villages retain traditional Pelian architecture" | テッサリア地方の南東部にある山で、斜面に伝統的な建築の村が点在する。 |
| ✓ | kalambaka | イコンの店 | 記事 Meteora にイコン・店の記述がない | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | rhodes | 騎士団長の宮殿 | "originally built in the late 7th century as a Byzantine citadel ... they converted the fortress into ... the palace of their Grand Master" | 7世紀末にビザンツの城塞として建てられ、のちに聖ヨハネ騎士団が団長の宮殿にした、ロドスの城。 |
| ✓ | corfu | キンカンのリキュールの店 | 記事 Kumquat にケルキラ島がない。Corfu: "the kumquat and bergamot orange, which are extensively used in making spoon sweets and liqueurs" | ケルキラ島では、キンカンが育てられ、甘い煮物(スプーン・スイーツ)やリキュールに使われる。(記事 Corfu) |
| ✓ | limassol | コマンダリアの酒場 | "located on the south-facing slopes of the Troödos Mountains ... within the Limassol District" | リマソール地区のトロードス山脈の南斜面の村々で造られる甘口のワインで、いまも造られる中で最も古い名前を持つワインとされる。 |

## 出典が開けない(1回目 26件)

| 確認 | 駅 | 物件名 | 開けなかった記事 → 使った記事 | 反映した内容 |
|---|---|---|---|---|
| ✓ | malaga | いわしの串焼き(エスペト)の屋台 | Espeto(曖昧さ回避)→ Espeto (food) | 解説はそのまま(記事と一致) |
| ✓ | malaga | マラガワインの店 | Málaga (wine)(記事なし)→ Malaga (wine) | マラガ県で造られる、甘口の酒精強化ワイン。 |
| ✓ | cordoba | パティオ祭りの会場 | Patios Festival(記事なし)→ Courtyards Festival of Córdoba | 毎年5月にコルドバで開かれ、家々が飾った中庭(パティオ)を公開する祭り。 |
| ✓ | burgos | ブルゴス・チーズの店 | Burgos cheese(記事なし。Queso de Burgos もなし) | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | oviedo | シードルの酒場(シドレリア) | Asturian cider(記事なし)→ Asturian cuisine | 解説はそのまま(記事と一致) |
| ✓ | san-sebastian | コンチャ湾の浜 | La Concha (beach)(記事なし)→ Beach of La Concha | サン・セバスティアンのコンチャ湾にある、三日月形の町なかの浜。 |
| ✓ | pamplona | サン・フェルミン祭の会場 | San Fermín(曖昧さ回避)→ Festival of San Fermín | 毎年7月6日から14日までパンプローナで開かれる、牛追いで知られる祭り。 |
| ✓ | pamplona | フォルクスワーゲン・ナバラ工場 | Volkswagen Navarra(一覧の記事へ転送)→ List of Volkswagen Group factories | 解説はそのまま(一覧の記事と一致) |
| ✓ | murcia | パステル・デ・カルネの店 | Pastel de carne(記事なし)→ Murcian meat pie | ひき肉やチョリソ、ゆで卵などをパイ生地で包んだ、ムルシアのミートパイ。(物件名を「ムルシアのミートパイの店」に替えた) |
| ✓ | lisbon | 28番の路面電車 | Lisbon tramway network(記事なし)→ Trams in Lisbon | 1873年から走るリスボンの路面電車で、車両の多くは古い型の「レモデラード」。(物件名を「リスボンの路面電車」に替えた) |
| ✓ | aveiro | モリセイロの遊覧船 | Moliceiro(水草の記事 Moliço へ転送)→ Moliço | アヴェイロの潟で、昔は肥料にする水草を集めるのに使われた、伝統的な絵付けをした舟。 |
| ✓ | aveiro | ヴィスタ・アレグレの磁器工房 | Vista Alegre(曖昧さ回避)→ Vista Alegre (company) | 1824年に創業した、アヴェイロ県のイリャヴォにある、ポルトガルの磁器のメーカー。 |
| ✓ | andorra-la-vella | グランバリラのスキー場 | Grandvalira(記事なし)→ Soldeu | アンドラのソルデウなどに広がる、ピレネー山脈で最大のスキー場。 |
| ✓ | trieste | ヨータの食堂 | Jota (soup)(記事なし)→ Jota (food) | 解説はそのまま(記事と一致) |
| ✓ | trento | フェッラーリの醸造所 | Ferrari (wine)(記事なし)→ Ferrari Trento | 1902年に創業した、トレントに本社を置く発泡ワインの醸造所。 |
| ✓ | bergamo | チッタ・アルタ | Città Alta(記事なし)→ Bergamo | 解説はそのまま(記事と一致) |
| ✓ | parma | バリラの本社 | Barilla(植物の記事)→ Barilla (company) | 1877年にパルマのパン屋として創業した、世界最大のパスタのメーカー。 |
| ✓ | modena | ザンポーネの店 | Zampone(Cotechino Modena へ転送)→ Cotechino Modena | くりぬいた豚の足に詰め物をした、モデナのコテキーノに近い食べ物。 |
| ✓ | lecce | レッチェ石の工房 | Lecce stone(記事なし)→ Lecce | 柔らかく彫刻しやすい、レッチェの主な輸出品の石灰岩。 |
| ✓ | taranto | ターラントの製鉄所 | Acciaierie d'Italia(Ilva (company) へ転送)→ Ilva (company) | 20世紀の大半でイタリア最大の鉄鋼メーカーだったイルヴァの主な資産には、ヨーロッパ最大のターラントの製鉄所があった。(2回目・3回目で直した。物件名は「ターラントの製鉄所」のまま) |
| ✓ | marsala | スタニョーネの塩田 | Stagnone(記事なし)。Stagnone Lagoon にも塩田・風車の記述がない | 物件を替えた(「特に確かめてほしい項目」) |
| ✓ | olbia | ミルトの酒場 | Mirto(曖昧さ回避)→ Mirto (liqueur) | 解説はそのまま(記事と一致) |
| ✓ | valletta | うさぎ料理(フェンカタ)の食堂 | Fenkata(記事なし)→ Maltese cuisine | 物件を替えた(「特に確かめてほしい項目」) |
| ✓ | rhodes | メレクーニの菓子店 | Melekouni(記事なし)→ Sesame seed candy | ロドス島のメレクーニは、ギリシャやキプロスでパステリと呼ばれる、ふつうはちみつで作るごまの菓子に似た菓子。(2回目・3回目で直した) |
| ✓ | corfu | ケルキラ旧市街 | Old Town of Corfu(市の記事へ転送)→ Corfu (city) | 解説はそのまま(記事と一致) |
| ✓ | nicosia | ヴェネツィアの城壁 | Venetian Walls of Nicosia(記事なし)→ Walls of Nicosia | 16世紀半ばにヴェネツィア共和国が築き直した、11の稜堡を持つニコシアの円形の城壁。(記事は「星形」でなく「円形」。物件名を「ニコシアの城壁」に替えた) |

同じ対象の記事へ転送されただけの行(一致に数えた)は、記事名を転送先に直した: Bernabéu (stadium)、La Pedrera, Barcelona、Plaza de España, Seville、Fallas、Rueda DO、Ribera del Duero、Blood sausage、Polbo á feira、Rioja DOCa、Nueva Pescanova、Basilica of Saint Francis of Assisi。

## 2回目の照合

直した92行を、別のサブエージェントがもう一度照合した(2026-12-04)。結果は一致86、食い違い6、出典が開けない0。食い違いは直す案を反映した。自分で言い換えた2行(ターラント・ロドス)は、さらに別のサブエージェントが3回目の照合をし、その直す案を反映した。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | castellon | ポルセラノサの本社 | 記事に Castellón の語がない。本社は情報欄 "hq_location_city = Villarreal" と写真の説明だけ | スペインのビラ・レアル(ビジャレアル)に本社を置く、陶磁器のタイルを造って売る会社。(カステリョンとのつながりは記事 Province of Castellón の "ceramic tile industry (... Vila-real)") |
| ✓ | naples | ナポリ港 | "the 11th largest seaport in Italy" | ナポリの中心部にある、イタリアで11番目に大きい港。 |
| ✓ | pisa | チェーチナの店 | "in Carrara and in Massa it is called calda calda ..., in the rest of Tuscany cecina or torta di ceci" | ひよこ豆の粉で作る薄い焼き物「ファリナータ」は、カッラーラとマッサを除くトスカーナでは「チェーチナ」と呼ばれる。 |
| ✓ | taranto | ターラントの製鉄所 | "ILVA main assets, including giant Taranto steelworks, Europe's largest, were acquired by Gruppo Riva" / "for much of the 20th century was Italy's largest steel producer" | 20世紀の大半でイタリア最大の鉄鋼メーカーだったイルヴァの主な資産には、ヨーロッパ最大のターラントの製鉄所があった。 |
| ✓ | siracusa | ネロ・ダーヴォラのぶどう畑 | "It is named after Avola in the far south of Sicily" / "Noto ... and Pachino in the south of the province of Siracusa" | シチリア島の南の端の町アーヴォラの名を持つ、シチリアで最も重要な赤ワインのぶどうで、シラクーザ県南部のノートやパキーノのものは質が高いとされる。 |
| ✓ | rhodes | メレクーニの菓子店 | 2回目の AI は「記事にロドス島もメレクーニもない」としたが、記事の取得に失敗していた。下書きの AI が記事を開き直し、"On Rhodes, a similar candy is called melekouni" を確かめた。3回目の照合で、材料ははちみつのパステリの説明として書くよう直した | ロドス島のメレクーニは、ギリシャやキプロスでパステリと呼ばれる、ふつうはちみつで作るごまの菓子に似た菓子。 |

2回目の AI が「一致だが駅の町とのつながりが弱い」とした行(直していない。利用者の判断に任せる):

- pamplona ピキージョ・ピーマンの畑: 記事にロドサはあるが、ナバラ・パンプローナの名はない。
- setubal アウトヨーロッパ工場: 記事はパルメラ(リスボン近く)で、セトゥーバルの名はない(パルメラはセトゥーバル県の町)。
- olbia コスタ・ズメラルダ: 本文は「サルデーニャ島北部」で、オルビアは地図の説明と参考文献の題名だけ。
- 1回目で一致とした行のうち、記事に駅の町の名がないもの: perugia アッシジの聖フランチェスコ聖堂(アッシジはペルージャ県の町)、vigo リアス・バイシャスのぶどう畑(ポンテベドラ県)、agrigento カッサータの菓子店(シチリア全体の菓子)。

## レビューで出た判断の問題

コードレビュー(2026-12-04)で出た指摘。規則に明らかに反するものは直した。判断が分かれるものは直さず、ここに残す(08 で全体を見て決めてもよい)。

直したもの:

- 「〜の工場」を「〜工場」にした: オペル・コルサ工場(zaragoza)・アウトヨーロッパ工場(setubal)・ペルジーナ工場(perugia)。
- 「ファドの酒場」(観光)は、「〜の酒場」が食品の店の名前なので「ファドを聴かせる店」にした。
- 港の収益率: ナポリ港・ジェノヴァ港(3億)・ピレウス港(10億)を3%→5%にした(5章の表で、2億〜10億の3%は観光だけ)。
- 「ペーストの店」を「ペスト・ジェノヴェーゼの店」にした(名前から題材がわかるように)。
- スカラ座(20億)は、候補表で「C: 知名度5」としていたが、運営する財団がある事業なので B(財団の売上高 約1.3億ユーロの推定を換算表に通すと20億で同じ)と書き直した。

判断が分かれるもの(直していない):

| 確認 | 指摘 | いまの扱い |
|---|---|---|
| ✓ | 観光の物件を重ねている: オリンポス山の山小屋×4(litochoro)、洞窟住居のホテル×2(matera) | 山小屋・ホテルは B 事業の店(1000万〜3000万)として、6章の「同じ型の店が並ぶところ」の例外で重ねた |
| ✓ | 歴史のある名所なのに換算表を使わず C: ニコシアの城壁・コロッシ城・グアイタの塔・ブオンコンシーリオ城・エヴォラのローマ神殿・ボン・ジェズス・ド・モンテ・2つの塔(bologna)・マヨール広場(salamanca)・サン・ピエトロ広場・コンチャ湾の浜・ドン・ルイス1世橋・バレッタの城塞都市・プラカ地区など | 来訪者数(無料の来訪者数)の目安が見つからなかったため C にした(04 のシュパーレンブルク城などと同じ)。広場・浜・街並みは C の例に挙がっている |
| ✓ | B 事業を C の幅の価格にしている: シエラ・ネバダのスキー場・グランバリラのスキー場(3億)・リスボンの路面電車(10億) | スキー場は運営会社の売上高がわからず、事業の形の目安(ロープウェイ2〜5億)にした。路面電車は運営会社カリスの売上高(約0.9億ユーロの推定)を換算表に通した値 |
| ✓ | 芸術科学都市(valencia)は A(来訪者数で換算表)ではないか | 中に博物館・水族館・劇場などがある複合施設なので、全体の来訪者数を使わず C(知名度4)にした |
| ✓ | サン・マルコ寺院は来訪者数300をそのまま使っている(無料なら0.5を掛ける) | 入場料がある前提で「来訪者数」にした。無料とみるなら無料の来訪者数にして価格は約半分になる |
| ✓ | フェレロのアルバ工場がフェレロ・グループ全体の売上高(165) | 物件名がブランド(ヌテラなど)でなく会社の工場なので、会社全体の売上高を使った(5章「ブランドを表さない工場しかない駅は会社全体」) |
| ✓ | ポルトアベントゥーラ・ワールドは B(運営会社の売上高)ではないか | テーマパークは A(来訪者数で換算表)の例に挙がっているので A にした(約1520億) |
| ✓ | 美食倶楽部(チョコ)は会員制の会で、店(食品)の形に合わない | サン・セバスティアンの食の名物として1000万の店にした。替えるなら別のピンチョスの店など |
| ✓ | 修道院・礼拝堂の種別の揺れ: ジェロニモス修道院・骨の礼拝堂は観光、パラティーナ礼拝堂・サン・ニコラ聖堂は文化 | 既存の地域にも揺れがある。08 でそろえるなら |
| ✓ | 照合の一覧に、一致した行の記事名がない | 一致した行の記事名は下書き(`.scratch/property-rework/drafts/05-*.txt`)にある。04 と同じ形 |
