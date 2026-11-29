# 14: 新しい駅の解説: イベリア半島・イタリア・ギリシャと周辺

**Type:** task

**What to build:** 08 で足した、イベリア半島・イタリア・ギリシャと周辺 の新しい駅の解説(国名、人口、一言の解説、歴史上の出来事)を、`docs/data-workflow.md` の手順(下書き → 別の AI が出典と照合 → 食い違いだけ人が確認)で作る。物件とクイズは別の作業(`.scratch/property-rework/`、`.scratch/quiz-rework/`)で作る。

**Blocked by:** 08

**Status:** resolved

- [x] 08 で足した全ての駅に解説がある
- [x] 出典との照合を経ており、食い違った項目の一覧が `docs/data-review/` にあり、利用者に示されている
- [x] `npm test` が通る

仕様は `.scratch/europe-map-grid/spec.md`、用語は `CONTEXT.md` に従う。

## Answer

- 08 で足した69駅の解説(人口・一言の解説・歴史上の出来事)を `src/board/station-info.ts` に足した。国名は駅の国コードから出す。クイズは作り直し(`.scratch/quiz-rework/`)まで持たない。
- 照合は、下書きの文脈を持たない4つのサブエージェントが英語版 Wikipedia で行った。207項目のうち一致178件、食い違い29件(うち2件はコードレビューで見つかった。出典が開けない0件)。29件は直す案をデータに仮に反映し、一覧を [docs/data-review/grid-14-iberia-italy-greece.md](../../../docs/data-review/grid-14-iberia-italy-greece.md) に置いた。人の確認(表の「確認」欄)はそのファイルで行い、まだ済んでいない。
- `src/board/station-info.test.ts` の対象に `iberia-italy-greece` を足した。`npm test` は通る。
