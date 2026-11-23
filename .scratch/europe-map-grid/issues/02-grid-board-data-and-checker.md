# 02: 盤面データを格子座標にし、設計ルールの数値を計算する検査スクリプトを作る

**Type:** task

**What to build:** マスが格子座標(列・行の整数)を持つ盤面データの形と、その整合性の検証を作る。駅は実際の緯度経度も持つ。あわせて、盤面から設計ルール(`docs/EUmap_design_rule.md`)の数値を計算し、目標値から外れた項目を報告する検査スクリプトを作る。

**Blocked by:** なし

**Status:** resolved

- [x] マスが格子座標を持ち、検証が「つながったマスどうしは同じ列か同じ行にある(斜めがない)」「2つのマスが同じ格子点にない」「接続の線が、ほかのマスの上を通らない」を確かめる
- [x] 検証が「駅は実際の位置から最大1格子以内」「陸の路線のマスは陸の格子点にある(海峡を鉄道のトンネルや橋で渡る所を除く)」を確かめる。陸かどうかは、表示に使う海岸線のデータで判定し、小さな島の例外を扱える
- [x] 検査スクリプトが、設計ルールの1・3・4・5・6・7章の数値(マス種別の割合、区間の長さ、色の割合・遷移・区間と駅間ルートの中の色の数、接続の本数、ループの数と大きさ、分岐点の数と間隔、関節点、止まる確率など)を計算し、目標値との比較を表にして出す。`../momotetsu-map-analysis/scripts/stats_v2.py`・`extra_metrics.py` の計算と同じ定義で、桃鉄2の盤面(`board_east.json`)を読ませたときに分析の値と一致することを確かめている
- [x] 今の同梱の盤面と作業用の盤面を、どちらも読み込める(同梱の盤面は切り替えまで今の形のまま動く)
- [x] `npm test` が通る

仕様は `.scratch/europe-map-grid/spec.md`、用語は `CONTEXT.md` に従う。

## Answer

- 格子: [src/board/grid.ts](../../../src/board/grid.ts)。地図と同じ正角円錐図法で1格子=40km、原点はヨーロッパ全体が0以上の約100格子四方に入る位置。マスは `gridPoint`(col・row)を持ち、駅は実際の緯度経度も持つ。例外は `island`(小さな島の駅)と `crossing`(海峡を鉄道のトンネル・橋で渡るマス)。航路だけでつながるマスは海にあってよい。
- 検証 `validateGridBoard`: 格子点がない・同じ格子点・斜め・線がほかのマスの上を通る・縦横の線の交差(03 の「ほかのマスや接続と重ならない」に合わせて足した)・駅が実際の位置から1格子より遠い・陸にない。「1格子以内」は縦・横それぞれ1格子以内と解釈した(斜めには最大√2格子)。陸の判定は表示と同じ `world-atlas/countries-50m.json` の land([src/board/land.ts](../../../src/board/land.ts))。
- 作業用の盤面: [src/board/working.ts](../../../src/board/working.ts) の `WorkingBoardData` を `loadWorkingBoard` でゲームの盤面にする。同梱の盤面は今の形のまま。
- 検査スクリプト: `npx vite-node scripts/board-check/check.ts <作業用の盤面.json> | --bundled | --momotetsu east|west`。計算は [src/board/design-metrics.ts](../../../src/board/design-metrics.ts)、目標値との比較は [src/board/design-check.ts](../../../src/board/design-check.ts)。桃鉄2の東日本編・西日本編で、stats_v2.py・extra_metrics.py・analyze.py の値と一致することをテストで確かめている(試行で求めている「選べない確率」は、正確な確率を計算して試行の誤差の範囲で一致)。
- 「約」の付く目標値の幅(割合なら±3〜5ポイントなど)と、7章の危ない駅・安全な駅の「5%以上」は、この検査での解釈。駅の数・総マス数は盤面全体の目安なので表示だけで判定しない。
