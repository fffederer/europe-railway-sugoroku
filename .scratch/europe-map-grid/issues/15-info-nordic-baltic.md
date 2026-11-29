# 15: 新しい駅の解説: 北欧・バルト三国

**Type:** task

**What to build:** 09 で足した、北欧・バルト三国 の新しい駅の解説(国名、人口、一言の解説、歴史上の出来事)を、`docs/data-workflow.md` の手順(下書き → 別の AI が出典と照合 → 食い違いだけ人が確認)で作る。物件とクイズは別の作業(`.scratch/property-rework/`、`.scratch/quiz-rework/`)で作る。

**Blocked by:** 09

**Status:** resolved

- [x] 09 で足した全ての駅に解説がある
- [x] 出典との照合を経ており、食い違った項目の一覧が `docs/data-review/` にあり、利用者に示されている
- [x] `npm test` が通る

仕様は `.scratch/europe-map-grid/spec.md`、用語は `CONTEXT.md` に従う。

## Answer

- 09 で足した31駅の解説(人口・一言の解説・歴史上の出来事)を `src/board/station-info.ts` に足した。国名は駅の国コードから出す。クイズは作り直し(`.scratch/quiz-rework/`)まで持たない。
- 照合は、下書きの文脈を持たない3つのサブエージェントが英語版 Wikipedia で行った。93項目のうち一致65件、食い違い28件(うち2件はコードレビューで見つかった。出典が開けない0件)。28件は直す案をデータに仮に反映し、一覧を [docs/data-review/grid-15-nordic-baltic.md](../../../docs/data-review/grid-15-nordic-baltic.md) に置いた。人が28件とも確認した(2026-11-29)。
- `src/board/station-info.test.ts` の対象に `nordic-baltic` を足した。`npm test` は通る。
- 追加(2026-11-29): 課題11で盤面全体に足したトースハウン(フェロー諸島、デンマークの自治領)が、地域の課題のどれにも入っていなかったので、この課題で解説を作った。照合で食い違い1件(歴史上の出来事)を直す案のとおり仮に反映し、一覧の「追加: トースハウン」に置いた。人が確認した(2026-11-29)。`station-info.test.ts` の対象に盤面全体(`europe`)を足し、地域の課題に入らない駅も解説の抜けを見つけられるようにした。
