# 12: 新しい駅の解説: フランス・ベネルクス・イギリス・アイルランド・アイスランド

**Type:** task

**What to build:** 06 で足した、フランス・ベネルクス・イギリス・アイルランド・アイスランド の新しい駅の解説(国名、人口、一言の解説、歴史上の出来事)を、`docs/data-workflow.md` の手順(下書き → 別の AI が出典と照合 → 食い違いだけ人が確認)で作る。物件とクイズは別の作業(`.scratch/property-rework/`、`.scratch/quiz-rework/`)で作る。

**Blocked by:** 06

**Status:** resolved

- [x] 06 で足した全ての駅に解説がある
- [x] 出典との照合を経ており、食い違った項目の一覧が `docs/data-review/` にあり、利用者に示されている
- [x] `npm test` が通る

仕様は `.scratch/europe-map-grid/spec.md`、用語は `CONTEXT.md` に従う。

## Answer

- 06 で足した71駅の解説(人口・一言の解説・歴史上の出来事)を `src/board/station-info.ts` に足した。国名は駅の国コードから出す。クイズは作り直し(`.scratch/quiz-rework/`)まで持たない(`InfoDef.quizzes` を省けるようにし、`bundledInfoOf` はクイズのない駅で `quizzes` を返さない)。
- 照合は、下書きの文脈を持たない4つのサブエージェントが英語版 Wikipedia で行った。213項目のうち一致205件、食い違い8件(出典が開けない0件)。8件は直す案をデータに仮に反映し、一覧を [docs/data-review/grid-12-france-benelux-british-isles.md](../../../docs/data-review/grid-12-france-benelux-british-isles.md) に置いた。人の確認(表の「確認」欄)はそのファイルで行う。
- `src/board/station-info.test.ts` が、この地域の作業用の盤面の全駅に解説があることと、新しい駅がクイズを持たないことを確かめる。13〜16 では、`describe.each` に地域のフォルダ名を足す。`npm test` は通る。
