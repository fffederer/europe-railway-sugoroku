# 16: 新しい駅の解説: 東欧・バルカン・ロシア欧州部・イスタンブール

**Type:** task

**What to build:** 10 で足した、東欧・バルカン・ロシア欧州部・イスタンブール の新しい駅の解説(国名、人口、一言の解説、歴史上の出来事)を、`docs/data-workflow.md` の手順(下書き → 別の AI が出典と照合 → 食い違いだけ人が確認)で作る。物件とクイズは別の作業(`.scratch/property-rework/`、`.scratch/quiz-rework/`)で作る。

**Blocked by:** 10

**Status:** resolved

- [x] 10 で足した全ての駅に解説がある
- [x] 出典との照合を経ており、食い違った項目の一覧が `docs/data-review/` にあり、利用者に示されている
- [x] `npm test` が通る

仕様は `.scratch/europe-map-grid/spec.md`、用語は `CONTEXT.md` に従う。

## Answer

- 10 で足した56駅の解説(人口・一言の解説・歴史上の出来事)を `src/board/station-info.ts` に足した。国名は駅の国コードから出す。クイズは作り直し(`.scratch/quiz-rework/`)まで持たない。紛争や戦争が続いている地域は、もう定まった歴史上の出来事だけを書いた。
- 照合は、下書きの文脈を持たない4つのサブエージェントが英語版 Wikipedia で行った。168項目のうち一致122件、食い違い46件(うち7件はコードレビューで見つかった。出典が開けない0件)。46件は直す案をデータに仮に反映し、一覧を [docs/data-review/grid-16-east-balkans-russia.md](../../../docs/data-review/grid-16-east-balkans-russia.md) に置いた。人の確認(表の「確認」欄)はそのファイルで行い、まだ済んでいない。
- `src/board/station-info.test.ts` の対象に `east-balkans-russia` を足した。これで5つの地域すべての駅に解説がある。`npm test` は通る。
