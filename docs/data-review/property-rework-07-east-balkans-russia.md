# 照合の結果: 物件の作り直し 07 東欧・バルカン・ロシア欧州部・イスタンブール

手順は [盤面データの作り方と照合の手順](../data-workflow.md) のとおり。ルールは `docs/EUsugoroku_property_rules.md`。

- 対象: 格子の盤面の76駅(クロアチア6・ボスニア・ヘルツェゴビナ3・セルビア5・モンテネグロ1・コソボ1・北マケドニア2・アルバニア3・ブルガリア7・ルーマニア10・モルドバ2・ウクライナ12・ベラルーシ5・ロシア17・トルコ2)の物件 269 行(同一物件をまとめた行。物件は379件。利用者の判断を反映する前は279行・387件)。照合したのは物件の題材と解説(価格・収益率・知名度・根拠の値はゲームの調整値で、照合の対象外)。
- 照合: 下書きとは別の AI(4つのサブエージェントが下書きのファイルごとに担当)が、英語版 Wikipedia の記事の本文を開いて照合した(2026-12-05)。題材を替えた行などは、別のサブエージェントがもう一度照合した(下の「2回目の照合」)。
- 結果: 1回目は282行を照合に出し、一致194、食い違い83、出典が開けない5(どれも別の記事名への転送。ロシアの担当は58行を57行と数え、カルーガの森を一致に数えていなかったので、合計を直した)。照合のあとに8行を消して7行を足し(下の「特に確かめてほしい項目」)、いまは279行。題材を替えた行など16行を2回目に照合し(一致14、食い違い2)、2回目のあとに足したヴィボルグの2行は3回目に照合した(一致2)。
- 下書きの前に記事がないとわかった題材(Ohrid pearl 以外に、Dubrovnik Cable Car・Dajti Ekspres・Polar-alpine Botanical Garden・Nikola-Lenivets・Gomselmash・Santa Bremor・Antoniev Caves・Kristall など)は、記事のある題材に替えるか消してから照合に出した。
- 下書き(記事名つき)は `.scratch/property-rework/drafts/07-*.txt`、言語版の数は `07-editions.tsv`、表への書き込みは `scripts/property-prices/draft.ts`。
- イスタンブール・モスクワ・サンクトペテルブルクは8件に決めきれず、候補を [property-rework-07-candidates.md](property-rework-07-candidates.md) に置いた。2026-12-06 に利用者が8件を選んだ。

食い違いと出典が開けない項目は、照合した AI の直す案を、下書きにもう反映してある。人は下の表の「反映した内容」を確かめ、よければ「確認」に ✓ を付ける。直す・消す場合は、表を直してからこの一覧に書く。

2026-12-06 に利用者が一覧のすべての行を確認した(表の「確認」の ✓。判断が分かれる論点も、いまの扱いのままとした)。英語版の記事の本文で確かめられなかった題材(ストンの牡蠣・ビーフストロガノフ・スモレンスクの亜麻・ヴィボルグのクリンゲル)は、利用者がほかのウェブサイトで確かめて残した。解説は、英語版の記事で確かめられる内容のまま。

## 特に確かめてほしい項目

照合の AI の直す案をそのまま使わず、物件を替えたり消したり、同一物件の件数を変えたりした行。

| 確認 | 駅 | 変えたこと | 理由 |
|---|---|---|---|
| ✓ | dubrovnik | ストンの牡蠣の養殖場 → ストンの貝の養殖場(2件のまま) | 記事 Ston の本文に牡蠣がなく、"the shellfish farm" だけがある。**利用者の判断(2026-12-06): ストンの牡蠣の養殖場(2件)を戻し、ストンの貝の養殖場を消した** |
| ✓ | ohrid | オフリド真珠の工房(3件)→ オフリド湖のマスの漁(3件、記事 Lake Ohrid) | 記事 Ohrid pearl がなく、Ohrid・Lake Ohrid にも真珠の記述がない。Lake Ohrid に固有のマスの禁漁(2004年から7年)と2012年の漁の再開がある |
| ✓ | smederevo | スメデレフカのワイン畑の記事を Dimiat → Smederevo に替えた | 記事 Dimiat にスメデレヴォとの結びつきがない。記事 Smederevo に "The grape variety known as Smederevka is named after the city" がある |
| ✓ | craiova | ホレズの陶器の工房(3件)はそのまま | 解説は一致。ただホレズはヴルチャ県の町で、クラヨーヴァとはオルテニア地方でつながるだけ(課題06のビルンと同じく、地方の名物として駅に置いた) |
| ✓ | dnipro | インターパイプの本社 → インターパイプ工場 | 記事 Interpipe Group では本社はニコポリ。ドニプロには工場(Interpipe NTZ)がある。根拠の値は会社全体の売上高のまま。**利用者の判断: インターパイプ工場を消し、ヒマワリ畑を3件 → 4件にした(駅は5件のまま)** |
| ✓ | chernivtsi | 劇場広場を消し、バノシュの店を2件 → 3件 | 劇場が広場に建つことが記事にない。劇場(文化)は知名度3以下で物件にできない |
| ✓ | uzhhorod | ザカルパッチャのワイン畑(3件)と菩提樹の並木道を消し、ザカルパッチャの木工の工房(4件、記事 Zakarpattia Oblast の "The oblast's main industry includes woodworking")を足した | ワインの産地であることと並木道が、どの記事でも確かめられない |
| ✓ | chernihiv | チェルニーヒウの城壁を消し、ポリーシャの森を3件 → 4件 | 城壁の跡が記事にない。照合の AI の案の救世主変容大聖堂は文化の施設で、知名度3以下のため使わなかった |
| ✓ | kryvyi-rih | アルセロール・ミッタル・クルィヴィー・リフの製鉄所を消し、鉄鉱山を3件 → 4件 | 記事に "an idled Ukrainian steelworks"(操業停止中)とある(課題06の、いまは動いていない工場を消した扱いと同じ)。**利用者の判断: アルセロール・ミッタル・クルィヴィー・リフの製鉄所を戻し、メトロトラムを消した(鉄鉱山は4件のまま)** |
| ✓ | zaporizhzhia | ザポリージスタリ製鉄所を消し、小麦畑を3件 → 4件 | 解説は一致したが、記事に "operations were stopped in 2026 due to the ongoing Russian war" とある |
| ✓ | vitebsk | 亜麻畑(3件)→ ライ麦畑(2件、記事 Belarusian cuisine)とシャガール祭り(記事 Vitebsk の "In January 1991, Vitebsk celebrated the first Marc Chagall Festival") | ベラルーシの亜麻の記述が、Linen・Vitebsk のどちらにもない。**利用者の判断: ヴィーツェプスクの市庁舎とスラヴャンスキー・バザールを消した(駅は3件)** |
| ✓ | hrodna | ライ麦畑の記事を Rye → Belarusian cuisine に替えた | 記事 Rye の主な生産国にベラルーシがない。**利用者の判断: ライ麦畑だけの駅にした(フロドナの旧城・アウグストゥフ運河・フロドナ・アゾト工場を消し、ライ麦畑を2件 → 5件、収益率8% → 15%)。利用者の判断で3件の駅にした(ライ麦畑3件、収益率8%)** |
| ✓ | smolensk | 亜麻畑(4件)→ 小麦畑(4件) | 記事 Smolensk Oblast に亜麻の記述がなく、"exports large amounts of ... wheat, and wood" がある。**利用者の判断: 亜麻畑を戻し、亜麻畑だけの駅にした(小麦畑とスモレンスクの城壁を消し、亜麻畑を5件、収益率15%)。利用者の判断で3件の駅にした(亜麻畑3件、収益率8%)** |
| ✓ | vyborg | ヴィボルグのクリンゲルの店(3件)→ 製紙工場(2件)と造船所(記事 Vyborg の "Vyborg is an important industrial producer of paper" と "It is home to the Vyborg Shipyard") | 記事 Kringle のヴィボルグの記述は写真の説明 "The Vyborg Kringle (Viipurinrinkeli)" だけで、記事 Vyborg にもクリンゲルの記述がない(2回目の照合)。**利用者の判断: ヴィボルグのクリンゲルの店を戻し、クリンゲルの店だけの駅にした(製紙工場・造船所・モンレポ公園・ヴィボルグ城を消し、クリンゲルの店を5件、収益率50%)。利用者の判断で3件の駅にした(クリンゲルの店3件、収益率50%)** |

## 利用者の判断の反映(2026-12-06)

上の表で利用者の判断で戻した題材と、候補から選ばれた・利用者が足した物件の6行を、別の AI が照合した(一致2、食い違い4)。直す案を反映した。駅の件数は、物件を消した駅も5件のまま(ヴィーツェプスクだけ3件)にし、残す物件の件数を増やした。その後、利用者の判断でフロドナ・スモレンスク・ヴィボルグを3件の駅にした。題材と町の結びつきを英語版の記事の本文で確かめられない行が2つあり、利用者の判断で残した。

| 確認 | 駅 | 物件名 | 照合の結果 | いまの解説(記事) |
|---|---|---|---|---|
| ✓ | dubrovnik | ストンの牡蠣の養殖場 | 食い違い: 記事 Ston に牡蠣の養殖がない。記事 Bay of Mali Ston に "The bay hosts the largest oyster cultivation facilities in the Adriatic"(記事 Mali Ston・Oyster festival にもストンの牡蠣の記述がある)。**利用者の確認: ストンを牡蠣の町と紹介するウェブサイトが多い** | ストンの近くのマリ・ストン湾には、アドリア海で最大の牡蠣の養殖の施設がある。(Bay of Mali Ston) |
| ✓ | kryvyi-rih | アルセロール・ミッタル・クルィヴィー・リフの製鉄所 | 一致。ただ記事に "an idled Ukrainian steelworks"(2026年10月から操業を止めている)とある。**利用者の判断で残した** | クルィヴィーイ・リフにある、アルセロール・ミッタルのウクライナの製鉄所。(ArcelorMittal Kryvyi Rih) |
| ✓ | moscow | ロスネフチの本社 | 一致("based in Moscow"、"state-controlled company in Russia")。「国営」を「国の管理下にある」に弱めた。売上高(1000億ユーロ)は推定の概数 | モスクワに本社を置く、ロシアの国の管理下にある石油の会社。(Rosneft) |
| ✓ | saint-petersburg | ビーフストロガノフの店 | 食い違い: 料理は「煮込む」でなく "sautéed pieces of beef in a sauce of mustard and smetana"。町との結びつきは "In 1891, the French chef Charles Brière, who was working in Saint Petersburg, submitted a recipe for beef Stroganoff to a competition" だけ(記事は、それより前からレシピも名前もあったとする)。**利用者の確認: サンクトペテルブルクのストロガノフ伯爵の宮殿で初めて作られたとするウェブの記事が多い** | 1891年に、サンクトペテルブルクで働いていたフランス人の料理人が、料理の競技会にビーフストロガノフのレシピを出した。(Beef Stroganoff) |
| ✓ | smolensk | 亜麻畑 | 食い違い: 記事 Smolensk Oblast に亜麻がない。記事 Rudnyansky District, Smolensk Oblast に "There is also growing of flax." **州全体で亜麻の栽培が盛んだという記述は、どの英語版の記事にもない**。**利用者の確認: スモレンスクで中世から亜麻の栽培が盛んだとするウェブサイトが多い** | スモレンスク州のルドニャ地区では、亜麻も栽培されている。(Rudnyansky District, Smolensk Oblast) |
| ✓ | vyborg | ヴィボルグのクリンゲルの店 | 食い違い: 「8の字」「甘い」「名物」はどの記事にもない。記事 Pretzel の画像の説明 "Viipurinrinkeli, a pretzel from Vyborg, Russia" と、記事 Kringle の画像の説明 "The Vyborg Kringle (Viipurinrinkeli)" だけ。**ヴィボルグの名物であることは、英語版の記事の本文では確かめられない**(記事 Viipurinrinkeli はない)。**利用者の確認: ヴィボルグの名物のプレッツェルの菓子(ヴィボルグ・クレンデル)と紹介するウェブサイトが多い** | ヴィボルグのプレッツェル(ヴィープリンリンケリ)は、北ヨーロッパのパンのクリンゲルの一種。(Pretzel) |

## 食い違い(1回目 83件)と出典が開けない(5件)

「記事に書かれていない」も、手順のとおり食い違いに数えた。町との結びつきや位置(「〜の西」など)の付け足しの違いも含む。

### 西バルカン(77行: 一致53・食い違い20・出典が開けない4)

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | zagreb | INA の本社 | 出典が開けない: INA (company) → INA d.d. へ転送(内容は一致) | ザグレブに本社を置く、クロアチアの石油の会社。(記事 INA d.d.) |
| ✓ | split | ペカの食堂 | "a large metal or ceramic lid like a shallow bell"(鉄のふたではない) | 肉や野菜を鐘の形の金属や陶器のふたで覆い、その上に炭火をのせて焼く、バルカン半島の料理。(記事 Sač) |
| ✓ | split | マルヤンの丘 | "a hill on the peninsula of the city of Split"(「西」は記述なし) | スプリトの半島にある、地中海の松の森に覆われた丘。(記事 Marjan, Split) |
| ✓ | split | ディオクレティアヌス宮殿 | "built at the end of the third century AD"(4世紀の初めではない) | 3世紀の終わりにローマ皇帝ディオクレティアヌスが建てた宮殿で、いまはスプリトの旧市街のおよそ半分を占める。(記事 Diocletian's Palace) |
| ✓ | rijeka | リエカのカーニバル | "between late January and early March" | 毎年1月の終わりから3月の初めに開かれる、クロアチアで最も大きいカーニバル。(記事 Rijeka Carnival) |
| ✓ | rijeka | オパティヤ | "18 km northwest of ... Rijeka" | リエカの北西18kmにある、19世紀からの海辺の保養地。(記事 Opatija) |
| ✓ | rijeka | クルク島 | "near Rijeka in the Bay of Kvarner"(「南東」は記述なし) | リエカの近くにある島で、1980年に開通した橋で本土と結ばれている。(記事 Krk) |
| ✓ | dubrovnik | ストンの牡蠣の養殖場 | 本文に牡蠣の記述なし。"defending the saltworks ... the shellfish farm" | ストンには、塩田と貝の養殖場を守るために築かれた中世の長い城壁がある。(記事 Ston) |
| ✓ | dubrovnik | スルジ山のロープウェイ | "a low mountain just behind the walled city"(「北」「頂上まで」は記述なし) | ドゥブロヴニクの城壁の町のすぐ裏にそびえる、高さ412mの山で、ロープウェイがある。(記事 Srđ) |
| ✓ | dubrovnik | ロヴリイェナツ要塞 | 出典が開けない: Fort Lovrijenac → Lovrijenac へ転送。"outside the western wall ... 37 metres above sea level"(「海に突き出た岩」は記述なし) | ドゥブロヴニクの城壁の西の外の、海面から37mの高さに建つ要塞。(記事 Lovrijenac) |
| ✓ | osijek | コパチキ・リト | "northwest of the confluence of the Drava and the Danube" / "Around 260 various bird species" | ドナウ川とドラヴァ川の合流点の北西にある湿地の自然公園で、約260種の鳥が巣を作る。(記事 Kopački Rit) |
| ✓ | sarajevo | ブレクの店 | "The exact origin of börek is unclear"(オスマン帝国に由来とは書かれていない) | 薄い生地に肉を包んで渦巻きの形に巻いて焼く、ボスニア・ヘルツェゴビナで広く食べられるパイ。(記事 Börek) |
| ✓ | belgrade | プリェスカヴィツァの店 | "spiced minced pork, beef and lamb" / "one of the national dishes of Serbia" | 豚・牛・羊のひき肉を合わせて焼く、セルビアの国の料理の1つ。(記事 Pljeskavica) |
| ✓ | novi-sad | フルシュカ・ゴラのワイン畑 | 出典が開けない: Fruška Gora → Fruška gora へ転送。「ノヴィ・サドの南」は本文に記述なし | ぶどう畑に向いた斜面を持ち、ワイン造りで知られる、セルビアの低い山。(記事 Fruška gora) |
| ✓ | novi-sad | EXIT フェスティバル | 2026年はセルビアで開かれず、2027年にペトロヴァラディン要塞に戻る(「毎年」ではない) | 2000年に始まり、ノヴィ・サドのペトロヴァラディン要塞で開かれてきた、ヨーロッパ有数の音楽の祭り。(記事 Exit (festival)) |
| ✓ | nis | ニシュヴィル | "since 2006 ... at the open-air stages of the Niš Fortress"(「夏」は記述なし) | 1995年に始まり、2006年からはニシュの要塞の野外の舞台で毎年開かれる、ジャズの祭り。(記事 Nišville) |
| ✓ | smederevo | スメデレフカのワイン畑 | 記事 Dimiat にスメデレヴォとの結びつきなし。記事 Smederevo に "The grape variety known as Smederevka is named after the city" があり、記事を Smederevo に替えた | スメデレヴォの名にちなむ、ぶどうの品種。(記事 Smederevo) |
| ✓ | pristina | フリヤの店 | 出典が開けない: Flija → Flia へ転送(内容は一致) | クレープのような生地を何層も重ねて焼く、アルバニア人の料理。(記事 Flia) |
| ✓ | shkoder | シュコドラ湖の漁 | "abundant in fish, especially in carp, bleak and eel"(漁の記述なし) | シュコドラ湖は魚が豊かで、とくにコイ、ブリーク、ウナギが多い。(記事 Lake Skadar) |
| ✓ | ohrid | オフリド真珠の工房 | 記事 Ohrid pearl はなく、Ohrid・Lake Ohrid にも真珠の記述なし | オフリド湖の固有のマスは、2004年から7年間の禁漁のあと、2012年に割り当てつきで漁が再開された。(記事 Lake Ohrid) |
| ✓ | ohrid | サムイル要塞 | "a fortress in the old town of Ohrid" / "During the late 900s, King Samuil ... restored the fortress" | オフリドの旧市街にある、10世紀の終わりにブルガリアのサムイル王が築き直した要塞。(記事 Samuel's Fortress, Ohrid) |
| ✓ | tirana | スカンデルベグ広場 | "The Skanderbeg Monument dominates the square"(騎馬像とは書かれていない) | 英雄スカンデルベグの記念碑が立つ、ティラナの中心の広場。(記事 Skanderbeg Square) |
| ✓ | shkoder | ロザファ城 | "a castle in the city of Shkodër ... on a rocky hill, 130 metres above sea level" | シュコドラの町の、海抜130mの岩山の上に建つ城。(記事 Rozafa Castle) |
| ✓ | gjirokaster | ジロカストラ城 | "situated at a height of 336 metres"(「最も大きい城の1つ」は記述なし) | ジロカストラの町を見下ろす、標高336mに建つ城。(記事 Gjirokastër Fortress) |

### ブルガリア・ルーマニア・モルドバ・トルコ(87行: 一致59・食い違い28・出典が開けない0)

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | sofia | ヴィトシャ山 | "on the outskirts of Sofia" / "the oldest nature park in the Balkans" | ソフィアの郊外にそびえる山で、バルカン半島で最も古い自然公園がある。(記事 Vitosha) |
| ✓ | plovdiv | マヴルドのワイン畑 | "indigenous to the Balkan region"(ブルガリア固有ではない) | ブルガリアのトラキア地方などで育てられる、バルカン半島固有の赤ワインのぶどう。(記事 Mavrud) |
| ✓ | burgas | アタナソフスコ湖の塩田 | "a salt coastal lake north of Burgas" / "salt has been produced in it since 1906" | ブルガスの北にある塩湖で、1906年から塩田で塩が作られている。(記事 Lake Atanasovsko) |
| ✓ | burgas | ネセバルの旧市街 | "located in Burgas Province" / 1983年に世界遺産(「北東」は記述なし) | ブルガス州の半島にある、古い教会が数多く残る町で、1983年に世界遺産に登録された。(記事 Nesebar) |
| ✓ | burgas | ルクオイル・ネフトヒム・ブルガス | "one of the largest oil refineries in the Balkans" | ブルガスにある、バルカン半島で最大級の石油精製所の1つで、ブルガリアで最も大きい工業企業。(記事 Lukoil Neftohim Burgas) |
| ✓ | veliko-tarnovo | アルバナシ | "on a high plateau ... Veliko Tarnovo (four kilometres away)" | ヴェリコ・タルノヴォから4kmの高台にある、17〜18世紀の教会と民族復興期の建物が残る村。(記事 Arbanasi (Veliko Tarnovo)) |
| ✓ | kazanlak | バラ祭り | "The celebrations for the blossom of the roses"(収穫ではなく開花) | 毎年6月の初めに、カザンラクでバラの開花を祝う祭りが開かれる。(記事 Kazanlak) |
| ✓ | ruse | 自由の像 | "1906, 1908, and 1909 have been suggested"(完成の年は不確か) | ルセの中心の自由広場に建つ、20世紀の初めにイタリアの彫刻家ゾッキが造った記念碑。(記事 Monument of Liberty, Ruse) |
| ✓ | ruse | ルセンスキ・ロム | "a protected area in Ivanovo Municipality, Ruse Province"(「南」は記述なし) | ルセ州にある、ルセンスキ・ロム川の峡谷を守る1970年に作られた自然公園。(記事 Rusenski Lom Nature Park) |
| ✓ | ruse | ルセ港 | "the most significant Bulgarian river port"(最も大きいではない) | ルセはドナウ川に面した、ブルガリアで最も重要な川の港の町。(記事 Ruse, Bulgaria) |
| ✓ | cluj-napoca | クルジュの植物園 | "founded in 1872" / 1920年に今の土地を買った | 1872年に始まり、1920年から今の場所に造られた、クルジュ=ナポカの大学の植物園。(記事 Cluj-Napoca Botanical Garden) |
| ✓ | cluj-napoca | アンタイトルド・フェスティバル | "the largest electronic music festival held in Romania" | 2015年から毎年8月にクルジュ=ナポカで開かれる、ルーマニアで最も大きい電子音楽の祭り。(記事 Untold Festival) |
| ✓ | cluj-napoca | トゥルダ岩塩坑 | "first mentioned in 1271" / 1992年から観光地(地下の遊園地・「南東」は記述なし) | クルジュ県のトゥルダにある、1271年の記録が残る古い岩塩坑で、1992年から観光地になっている。(記事 Salina Turda) |
| ✓ | timisoara | レカシュのワイン畑 | "a town in Timiș County" / "best known for the wine"(「東」は記述なし) | ティミシュ県の町で、周りの丘で造られるワインで知られる。(記事 Recaș) |
| ✓ | timisoara | 勝利広場 | "proclaimed on 20 December 1989 the first city free of communism in Romania" | 1989年12月20日に、ルーマニアで最初に共産主義から解放された町と宣言された、ティミショアラの中心の広場。(記事 Victory Square, Timișoara) |
| ✓ | iasi | コトナリのワイン畑 | "famous for the wine variety known as Grasă de Cotnari"(デザートワインは記述なし) | ヤシの北西の村で、グラサ・デ・コトナリというワインで知られる。(記事 Cotnari) |
| ✓ | iasi | コポウ公園 | "the oldest public park in Iași ... started in 1834" / "Eminescu's Linden Tree" | 1834年に造られ始めた、ヤシで最も古い公園で、「エミネスクの菩提樹」がある。(記事 Copou Park) |
| ✓ | brasov | ラシュノフ要塞 | "not far from Brașov" / "built between 1211 and 1225"(「南西」は記述なし) | ブラショフに近いラシュノフの丘の上にある、13世紀の初めに築かれたとされる要塞。(記事 Râșnov Fortress) |
| ✓ | brasov | ポイアナ・ブラショフ | "about 1,020 metres" / "the 12 km route"(「最も有名」は記述なし) | ブラショフの町から12km、標高約1,020mにあるスキー場。(記事 Poiana Brașov) |
| ✓ | sibiu | シビウのサラミの店 | "made with pork meat, pork fat, salt" / 2016年に地理的表示(燻製・かびは記述なし) | 豚肉と豚の脂と塩で作り、2016年にEUの地理的表示に登録された、ルーマニアのサラミ。(記事 Sibiu Salami) |
| ✓ | sibiu | シビウ国際演劇祭 | "Founded in 1993"(1994年ではない) | 1993年に始まり、毎年6月にシビウで10日間開かれる演劇の祭り。(記事 Sibiu International Theatre Festival) |
| ✓ | constanta | ムルファトラルのワイン畑 | "a town in Constanța County" / "The Murfatlar Vineyard ... nearby" | コンスタンツァ県の町で、近くにムルファトラルのぶどう園がある。(記事 Murfatlar) |
| ✓ | pitesti | チューリップ祭り | "Each year during springtime"(4月ではない) | ピテシュティでは毎年春に、「チューリップの交響曲」という祭りが開かれる。(記事 Pitești) |
| ✓ | craiova | ホレズの陶器の工房 | 解説は一致。"around the town of Horezu in northern Oltenia (Vâlcea County)"。クラヨーヴァとの結びつきはオルテニア地方だけ(「特に確かめてほしい項目」) | オルテニア地方のホレズの町で作られる、世界無形文化遺産の陶器。(記事 Horezu ceramics) |
| ✓ | suceava | ヴォロネツ修道院 | "constructed by Stephen the Great in 1488" / "Voroneț blue"(「最後の審判」は記述なし) | 1488年にシュテファン大公が建てた修道院で、外壁のフレスコ画と「ヴォロネツの青」で知られる。(記事 Voroneț Monastery) |
| ✓ | istanbul | ロクムの店 | "Hacı Bekir ... is often credited with its invention"(店が今も続くことは記述なし) | 1776年にイスタンブールに来た菓子職人ハジ・ベキルが、ロクムを考え出したとよく言われる。(記事 Turkish delight) |
| ✓ | edirne | メリチ橋 | "completed in 1843" | 1843年に完成した、エディルネのメリチ川にかかるオスマン帝国時代の橋。(記事 Meriç Bridge) |
| ✓ | edirne | クルクプナル | "since 1360" | 1360年から続くとされる、エディルネの近くで毎年6月に開かれるオイルレスリングの大会。(記事 Kırkpınar) |

### ウクライナ・ベラルーシ(60行: 一致39・食い違い20・出典が開けない1)

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | kyiv | キーウ・ペチェールシク大修道院 | "founded: in 1051, or in 1074"(創建の年は2説) | 11世紀に洞窟の修道院として始まった、東方正教会の大修道院。(記事 Kyiv Pechersk Lavra) |
| ✓ | lviv | リヴィウのコーヒー店 | "by the 1840s ... the popularity of Austrian coffeehouses"(「コーヒー店の多い町」は記述なし) | 1840年代には、リヴィウでオーストリア風のコーヒーハウスが人気になっていた。(記事 Lviv) |
| ✓ | odesa | オデーサのカタコンベ | 出典が開けない: Odesa Catacombs → Odesa catacombs へ転送(内容は一致) | オデーサの地下に広がる、石を切り出した跡のトンネル。(記事 Odesa catacombs) |
| ✓ | kharkiv | ハルキウの中央公園 | "opened in 1907" / "130 hectares"(「中心の北」は記述なし) | 1907年に開かれた、広さ130ヘクタールのハルキウの公園。(記事 Central Park (Kharkiv)) |
| ✓ | dnipro | ヒマワリ畑 | "Russia (30%) and Ukraine (23%)"(世界最大ではない) | ウクライナは、ロシアに次ぐヒマワリ油の生産国で、世界の生産量の約4分の1を占める。(記事 Sunflower oil) |
| ✓ | dnipro | インターパイプの本社 | "Interpipe headquarters ... are located in Nikopol" / "Interpipe NTZ — is located in Dnipro" | ドニプロに工場を置く、鋼管と鉄道の車輪のメーカー。(記事 Interpipe Group) |
| ✓ | poltava | ハルシュキの店 | "Large halushky made from soft dough ... a stereotypical dish of Poltava region" | 柔らかい生地で作る大きな団子で、ポルタヴァ地方の名物とされる。(記事 Halušky) |
| ✓ | poltava | ポルタヴァの戦いの古戦場 | "A Russian army under ... Peter I defeated a Swedish army commanded by Carl Gustaf Rehnskiöld" | 1709年、ピョートル1世が率いるロシア軍がスウェーデン軍を破った、大北方戦争で最も大きい決戦の場。(記事 Battle of Poltava) |
| ✓ | chernivtsi | 劇場広場 | 劇場が広場に建つことは記述なし | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | uzhhorod | ザカルパッチャのワイン畑 | "Most vineyards were uprooted ... 1985–87"(ワインの産地とは書かれていない) | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | uzhhorod | 菩提樹の並木道 | 記述なし | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | uzhhorod | ウージュホロド城 | "a citadel on a hill ... between the 13th and 18th centuries"(川・博物館は記述なし) | 13〜18世紀に築かれた、ウージュホロドの丘の上の城塞。(記事 Uzhhorod Castle) |
| ✓ | chernihiv | チェルニーヒウの城壁 | 城壁の跡は記述なし | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | kryvyi-rih | アルセロール・ミッタル・クルィヴィー・リフの製鉄所 | 「ウクライナで最も大きい」は記述なし。"is an idled Ukrainian steelworks" | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | minsk | トロイツカエ・プラドミェスツェ | "a historical district ... on the left bank of the Svislach river"(再建は記述なし) | ミンスクの歴史的中心の北東、スヴィスラチ川の左岸にある歴史地区。(記事 Trinity Suburb) |
| ✓ | minsk | 独立大通り | "crosses Minsk radially from its centre towards the northeast ... about 15 kilometres" | ミンスクの中心から北東へ延びる、長さ約15kmの町の目抜き通り。(記事 Independence Avenue (Minsk)) |
| ✓ | brest-by | じゃがいも畑 | "various dishes made of grated potatoes"(「最も多く使われる」は記述なし) | ベラルーシでは、すりおろしたじゃがいもで作るさまざまな料理が広まった。(記事 Belarusian cuisine) |
| ✓ | vitebsk | 亜麻畑 | ベラルーシの亜麻の記述なし | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | gomel | じゃがいも畑 | brest-by の行と同じ | ベラルーシでは、すりおろしたじゃがいもで作るさまざまな料理が広まった。(記事 Belarusian cuisine) |
| ✓ | hrodna | ライ麦畑 | 記事 Rye にベラルーシの記述なし。記事 Belarusian cuisine の "Belarusians were always fond of somewhat sour rye bread" に替えた | 寒く湿った気候で小麦が育ちにくいため、ベラルーシでは酸味のあるライ麦パンが好まれてきた。(記事 Belarusian cuisine) |
| ✓ | hrodna | フロドナの旧城 | "built in the 11th century at the confluence of the Neman and the Gorodnichanka" / "rebuilt ... in stone ... 1391–98" | 11世紀にネマン川とガラドニチャンカ川の合流点に築かれ、14世紀の終わりに石造りに建て直された城。(記事 Old Grodno Castle) |

### ロシア欧州部(58行: 一致43・食い違い15・出典が開けない0)

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容(いまの解説) |
|---|---|---|---|---|
| ✓ | moscow | マトリョーシカの店 | "carved in 1890s at the Children's Education Workshop" ... "workshop in Moscow" | 1890年代にモスクワの工房で最初に作られた、入れ子の木の人形。(記事 Matryoshka doll) |
| ✓ | apatity | ヒビヌイ山地 | "the highest mountains of the Kola Peninsula"(スキー場は記述なし) | コラ半島で最も高い、北極圏の中の山地。(記事 Khibiny Mountains) |
| ✓ | apatity | フォスアグロの鉱山 | キロフスクの記述なし。"Apatit ... based in the Murmansk Region" | ムルマンスク州で燐灰石を採る子会社アパチートを持つ、ロシアの肥料の会社。(記事 PhosAgro) |
| ✓ | murmansk | テリベルカ | "in Kolsky District of Murmansk Oblast ... on the Barents Sea coast" | ムルマンスク州コラ地区の、バレンツ海の岸にある村。(記事 Teriberka) |
| ✓ | petrozavodsk | キヴァチの滝 | "on the Suna River" / "a major sight in Karelia"(最大級は記述なし) | スナ川にかかる、カレリアの主な見どころの滝。(記事 Kivach Falls) |
| ✓ | petrozavodsk | キジ島 | "two large wooden churches" / 1990年に世界遺産(野外博物館は本文に記述なし) | オネガ湖の島に18世紀の2つの大きな木造の教会が建つ、世界遺産の教会群。(記事 Kizhi Pogost) |
| ✓ | vyborg | ヴィボルグのクリンゲルの店 | ヴィボルグは写真の説明 "The Vyborg Kringle" だけ | 物件を消した(「特に確かめてほしい項目」) |
| ✓ | vyborg | モンレポ公園 | "along the shoreline of the Zashchitnaya inlet of Vyborg Bay" / "noted for its rocks" | ヴィボルグ湾の入り江に面した、岩の多い英国式の風景庭園。(記事 Monrepos Park) |
| ✓ | veliky-novgorod | イリメニ湖の漁 | "six kilometres below the lake's sole outflow" / "There is a fishery in the lake" | ヴォルホフ川の流れ出す湖で、下流にヴェリーキー・ノヴゴロドがあり、漁が行われる。(記事 Lake Ilmen) |
| ✓ | veliky-novgorod | ヤロスラフの宮廷 | "the area around the Trade Side" / St. Nicholas Cathedral(1113–1136) | ノヴゴロドの公の宮廷の跡で、12世紀の聖ニコライ大聖堂が残る。(記事 Yaroslav's Court) |
| ✓ | pskov | ペイプシ湖の漁 | "used for fishing and recreation" / "perch, pike-perch, bream" | エストニアとロシアの国境の湖で、スズキの仲間やブリームなどの漁に使われる。(記事 Lake Peipus) |
| ✓ | tver | セリゲル湖 | "in the northwest of the Valdai Hills" / "has many small islands" | ヴァルダイ丘陵の北西にある、トヴェリ州を中心とした、小さな島の多い湖。(記事 Lake Seliger) |
| ✓ | smolensk | 亜麻畑 | 亜麻の記述なし。"exports large amounts of ... wheat, and wood" | スモレンスク州は、小麦や木材を多く輸出する。(記事 Smolensk Oblast) |
| ✓ | bryansk | ブリャンスクの森 | "About a quarter of the total area ... is covered by forests" | ブリャンスク州の土地の約4分の1は森に覆われ、州の紋章にもトウヒが描かれている。(記事 Bryansk Oblast) |
| ✓ | belgorod | チェルノーゼムの小麦畑 | "commonly found throughout the steppes of Russia and Ukraine"(中央黒土地域は記述なし) | ロシアやウクライナのステップに広がる、腐植の多い肥えた黒い土。(記事 Chernozem) |

### 一致としたが、表現を弱めた行

照合の AI が「ゆるく一致」とした行。記事の記述に合わせて弱めた。

| 駅 | 物件名 | 記事の記述 | いまの解説 |
|---|---|---|---|
| istanbul | アヤソフィア | 博物館の期間は "1935–2020" | 1935年から博物館(1934年から直した) |
| saint-petersburg | バルチカの醸造所 | "the leader of the Russian beer market with over 38% market share" | ロシアのビールの市場の38%を超えるシェアを持つ会社 |
| smolensk | スモレンスクの城壁 | "built between 1595 and 1602" / "enclosing the center of the city" | 町の中心を囲む城壁 |
| dnipro | ドニプロの河岸通り | "built mainly upon both banks of the Dnieper" | おもにドニプロ川の両岸に築かれている |
| vitebsk | スラヴャンスキー・バザール | "opened on 18 July 1992" / "annual" | 1992年7月に始まり、毎年開かれる |
| zaporizhzhia | 小麦畑 | 2020年の小麦の輸出で上位10か国 | 2020年の小麦の輸出量で世界の上位10か国に入った |

## 2回目の照合

1回目のあとに直した行のうち、題材を替えた行と、表現を弱めた行の16行を、別のサブエージェントがもう一度照合した(2026-12-05)。一致14、食い違い2。

| 確認 | 駅 | 物件名 | 記事の記述(要旨) | 反映した内容 |
|---|---|---|---|---|
| ✓ | vyborg | ヴィボルグのクリンゲルの店 | 記事 Kringle に Vyborg・Finland・Russia の語がない | 物件を消し、製紙工場(2件)と造船所を足した。2つの解説(記事 Vyborg)は、別のサブエージェントが3回目に照合して一致した |
| ✓ | smederevo | スメデレフカのワイン畑 | 記事 Smederevo は "The grape variety known as Smederevka is named after the city" だけで、「白ワイン」の語がない | スメデレヴォの名にちなむ、ぶどうの品種。(記事 Smederevo) |

## コードレビューで直したこと

| 駅 | 物件名 | 直したこと | 理由 |
|---|---|---|---|
| veliky-novgorod・minsk・dnipro・hrodna | アクロン工場・MAZ 工場・インターパイプ工場・フロドナ・アゾト工場 | 「〜の工場」を「〜工場」に | ルールの「物件名」 |
| kryvyi-rih | 鉄鉱山(4件) | 収益率 15% → 10% | 15〜50%にしてよいのは畑・農場、漁・市場だけ。2億〜10億の産地の同一物件の目安(8〜10%)にした |
| kaliningrad・uzhhorod | 琥珀の工房・ザカルパッチャの木工の工房(4件) | 収益率 15% → 10% | 3000万〜1億の帯で15%以上は当たり物件だけ |
| kaliningrad | 琥珀の工房 | 解説を、会社(カリーニングラード琥珀コンビナート)の説明から「カリーニングラード州には、世界で採掘できる琥珀の90%が埋まっている。」に | 物件は産地の工房で、会社ではないため(記事 Kaliningrad Amber Combine の "The region ... holds 90% of the world's extractable amber"。1回目の照合の AI が引用した記述) |
| vyborg | ヴィボルグ造船所 → 造船所 | 会社の名前をやめ、課題03のグラスゴーの「造船所」と同じ事業の形の物件(3億)にした | 会社の名前の物件は売上高で換算表に通すが、売上高がわからない |
| brest-by・veliky-novgorod | ブレスト要塞・ノヴゴロドのクレムリン | 根拠の指標を「来訪者数」→「無料の来訪者数」に(値も無料の来訪者数の概数にした) | 記念の場所・城塞の中は無料で入れる |

### 判断が分かれるので、そのままにした指摘

- キーウ・ペチェールシク大修道院・アヤソフィアは「来訪者数」のまま(大修道院は一部が有料、アヤソフィアは2024年から外国人は有料)。
- プスコフのクレムリンは C(1億)、ノヴゴロドのクレムリンは換算表(90億)で、似た題材で決め方が分かれている(ノヴゴロドは言語版が19と多く、来訪者数の概数がある)。
- プロヴディフのローマ劇場・ブコヴィナ府主教の邸宅・イヴァノヴォの岩窟教会群・ティラナのピラミッドは、文化の施設とも言えるが、遺跡・建物の名所として観光にした(知名度3以下なので、文化にすると物件にできない)。
- 製紙工場(2件)は製造を重ねている。産地の同一物件(8%)として扱った。
- 解説が物件そのものでなく題材(ぶどうの品種・海峡・車・料理など)を説明している行がある(ヴラナツの酒場・ボスポラス海峡の遊覧船・フォード・プーマ工場・ブコヴィナの森・じゃがいも畑・ライ麦畑)。
- 地名のない「小麦畑」「ヒマワリ畑」「じゃがいも畑」「ライ麦畑」が駅ごとに別の行になっている(同じ解説の行もある)。
- ユークシノグラード(観光)にタグ「ワイン」を付けた(ワインの醸造所があるため。ワインのイベントの対象になる)。
