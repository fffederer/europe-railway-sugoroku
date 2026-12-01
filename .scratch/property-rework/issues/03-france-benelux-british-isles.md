# 03: 物件: フランス・ベネルクス・イギリス・アイルランド・アイスランド

**Type:** task

**What to build:** 格子の盤面の フランス・ベネルクス・イギリス・アイルランド・アイスランド の駅(`scripts/board-gen/regions/fr-benelux-british-isles/`)の物件を、`docs/EUsugoroku_property_rules.md` のルールで作る。事実(題材・解説)は `docs/data-workflow.md` の手順(下書き → 別の AI が照合 → 食い違いだけ人が確認)で確かめる。この地域を試作とし、終わったら利用者とルールを振り返る。ルールを直すときは同ファイルの変更履歴に残し、04〜07 に反映する。

**Blocked by:** 01, 09

**Status:** ready-for-agent

- [x] 地域の全駅に、3・5・8件のどれかの物件がある。件数は同一物件を含めた名物の合計数で決めている
- [ ] 8件に決めきれない駅だけ、12件以下の候補表(物件名・種別・価格・収益率・知名度・理由)を `docs/data-review/` に置き、利用者が選んだ8件を反映している
- [x] 全物件に種別・分類タグ・知名度・1文の解説がある。必要になったタグは一覧に足している
- [x] 企業と歴史のある名所は、根拠の指標と値を記録し、09 の換算表で価格を出している
- [x] 価格・収益率がルールの刻み・段・目安に沿っている。集計スクリプトの地域の数字を報告している
- [ ] 照合の結果(食い違いと出典が開けない項目)の一覧が `docs/data-review/` にあり、利用者の確認を反映している
- [x] `npm test` が通る

仕様は `.scratch/property-rework/spec.md`、用語は `CONTEXT.md` に従う。

追加の条件:

- [ ] 試作を終えたあと、利用者とルールの振り返りを行い、直したルールを `docs/EUsugoroku_property_rules.md`(変更履歴つき)と 04〜07 に反映している

## 進み具合(2026-12-02)

- 93駅・492件(365行)を `src/board/properties.tsv` に入れた。下書き(照合に使った記事名つき)は `drafts/03-*.txt`、表への書き込みは `scripts/property-prices/draft.ts`、集計は `scripts/property-prices/summarize.ts fr-benelux-british-isles`。
- タグに「チーズ」「蒸留酒」を足した。
- 利用者を待つもの:
  - パリ・ロンドンの8件の選択(`docs/data-review/property-rework-03-candidates.md`。案の8件を仮に入れてある)
  - 照合の結果の確認(`docs/data-review/property-rework-03-france-benelux-british-isles.md`。食い違い68件・出典が開けない25件の反映した内容)
  - ルールの振り返り(終わったら、ルール文書の変更履歴と 04〜07 に反映する)
