# 盤面データの作り方と照合の手順

物件・解説・クイズ・ランダムイベントなどの、事実を含むデータを作るときの手順。学習用のゲームなので、事実の正確さを機能の一部として扱い、出典(英語版 Wikipedia)と照合していない項目は同梱しない。

出典はデータに持たず、画面にも出さない。どの記事で確かめたかは、照合の結果の一覧(`docs/data-review/`)に残す。

手順は3段階: **下書き → 別の AI が出典と照合 → 食い違った項目だけを人が確認**。データは国(または地域)の単位で追加する。

## 1. 下書き(作る AI)

- 駅は `src/board/bundled.ts`、物件は `src/board/properties.ts`、駅の解説とクイズは `src/board/station-info.ts`、ランダムイベントは `src/board/events.ts` に書く。
- クイズは、正解がちょうど1つになるよう、不正解の選択肢に「見方によっては正しい」ものを入れない。
- 1つの項目には、確かめられる事実だけを書く。解説は1〜2文で、年・数値・固有名詞を含めてよいが、出典に書いてあることに限る。
- 書く事実は、英語版 Wikipedia の記事で確かめられるものに限る。日本語・英語の表記ゆれは、英語版の記事の内容で確かめる。
- 項目ごとに、確かめた記事名を照合する AI に渡す(データには書かない)。
- 「世界一」「最古」などの最上級の表現は、出典にそう書いてあるときだけ使う。出典が「最大級の1つ」なら、そのとおりに書く。
- 物件の価格・収益率はゲームの調整値で、事実ではない(照合の対象外)。
- 企業と歴史のある名所の、価格の根拠の値(物件データの表の「根拠の指標」「根拠の値」「言語版の数」の列。来訪者数・直近3年の平均売上高・Wikipedia の言語版の数)も照合の対象外。言語版の数は `scripts/property-prices/editions.ts` で数えた値を書く。価格の換算表(`src/board/price-scale.ts`)で価格の段を決めるための目安で、概数でよい。画面には出さないので、解説には書かない(解説に数値を書くときは、ほかの事実と同じく出典で確かめる)。
- 下書きを終えたら、整合性の検証(`npm test`)を通す。件数(1駅3〜8件)、参照切れ、到達可能性などはテストが確かめる。

## 2. 照合(別の AI)

下書きを書いた AI とは別の AI(別のサブエージェントなど、下書きの会話の文脈を持たないもの)が行う。

- 項目ごとに、下書きの AI が挙げた記事(なければ自分で探した英語版 Wikipedia の記事)を開き、解説の各文(年、数値、固有名詞、最上級の表現)が記事の内容と合っているかを確かめる。
- 結果は項目ごとに次のどれかにする。
  - **一致**: 記事の内容と合っている。一覧には載せない。
  - **食い違い**: 記事と合わない、または記事に書かれていない。記事の該当する記述(英語のまま引用)と、直す案を添える。
  - **出典が開けない**: 記事がない、別の記事へ転送される。転送先の記事名を添える。
- 照合する AI はデータを直さない。結果の一覧だけを返す。

## 3. 人の確認

- 照合に使った記事名と、食い違いと出典が開けない項目の一覧を `docs/data-review/` に Markdown で置く(1回の追加ごとに1ファイル)。
- 下書きの AI は、照合の AI が出した直す案をデータに仮に反映してよい。そのときは、反映した内容を一覧に書く。出典で確かめられない年や数値は、推測で残さずに消す。
- 人は一覧の項目だけを確かめ、直す・消す・そのままにするを決める。決めた内容を一覧のファイルに書き込み、データを直す。
- 一致した項目は人が確認しなくてよい。

## 照合の結果

07・08 は出典をデータに持っていたときの照合で、使った記事名は 2026-11-18 の変更より前の版の `properties.ts`・`station-info.ts` にある。

- [07: 約40駅の物件](data-review/07-properties.md)
- [08: 約40駅の解説とクイズ](data-review/08-station-info-and-quiz.md)
- [17: ランダムイベント](data-review/17-random-events.md)
- [22: フランス・ベネルクス・イギリス・アイルランドの駅](data-review/22-france-benelux-british-isles.md)
- [23: ドイツ・スイス・オーストリア・リヒテンシュタイン・中欧の駅](data-review/23-germany-alps-central.md)
- [24: イベリア半島・イタリア・ギリシャ・マルタ・キプロスと周辺の小国の駅](data-review/24-iberia-italy-greece.md)
- [25: 北欧・バルト三国の駅](data-review/25-nordic-baltic.md)
- [26: 東欧・バルカン・ロシア欧州部・イスタンブールの駅](data-review/26-east-balkans-russia.md)
- [格子の盤面 12: フランス・ベネルクス・イギリス・アイルランド・アイスランドの新しい駅の解説](data-review/grid-12-france-benelux-british-isles.md)
- [格子の盤面 13: ドイツ・アルプス・中欧の新しい駅の解説](data-review/grid-13-germany-alps-central.md)
- [格子の盤面 14: イベリア半島・イタリア・ギリシャと周辺の新しい駅の解説](data-review/grid-14-iberia-italy-greece.md)
- [格子の盤面 15: 北欧・バルト三国の新しい駅の解説](data-review/grid-15-nordic-baltic.md)
- [格子の盤面 16: 東欧・バルカン・ロシア欧州部・イスタンブールの新しい駅の解説](data-review/grid-16-east-balkans-russia.md)
- [物件の作り直し 03: フランス・ベネルクス・イギリス・アイルランド・アイスランドの物件](data-review/property-rework-03-france-benelux-british-isles.md)
- [物件の作り直し 04: ドイツ・スイス・オーストリア・リヒテンシュタイン・中欧の物件](data-review/property-rework-04-germany-alps-central.md)
- [物件の作り直し 05: イベリア半島・イタリア・ギリシャ・マルタ・キプロスと周辺の小国の物件](data-review/property-rework-05-iberia-italy-greece.md)
- [物件の作り直し 06: 北欧・バルト三国の物件](data-review/property-rework-06-nordic-baltic.md)
- [物件の作り直し 07: 東欧・バルカン・ロシア欧州部・イスタンブールの物件](data-review/property-rework-07-east-balkans-russia.md)

照合ではなく、利用者が確かめる一覧:

- [物件の作り直し 09: 企業・歴史のある名所の価格の換算表](data-review/property-rework-09-price-scale.md)
- [物件の作り直し 08: 物件の全体の集計と調整(8件にする駅の案・カード売り場の候補)](data-review/property-rework-08-totals.md)
- [物件の作り直し 03: 8件に決めきれない駅の候補](data-review/property-rework-03-candidates.md)
- [物件の作り直し 04: 8件に決めきれない駅の候補(ミュンヘン)](data-review/property-rework-04-candidates.md)
- [物件の作り直し 05: 8件に決めきれない駅の候補(バルセロナ・ミラノ・ローマ)](data-review/property-rework-05-candidates.md)
- [物件の作り直し 06: 8件に決めきれない駅の候補(コペンハーゲン・ストックホルム)](data-review/property-rework-06-candidates.md)
- [物件の作り直し 07: 8件に決めきれない駅の候補(イスタンブール・モスクワ・サンクトペテルブルク)](data-review/property-rework-07-candidates.md)
