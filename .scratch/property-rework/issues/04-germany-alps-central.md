# 04: 物件: ドイツ・アルプス・中欧

**Type:** task

**What to build:** 格子の盤面の ドイツ・アルプス・中欧 の駅(`scripts/board-gen/regions/germany-alps-central/`)の物件を、`docs/EUsugoroku_property_rules.md` のルールで作る。事実(題材・解説)は `docs/data-workflow.md` の手順(下書き → 別の AI が照合 → 食い違いだけ人が確認)で確かめる。

**Blocked by:** 01, 03, 09

**Status:** ready-for-agent

- [ ] 地域の全駅に、3・5・8件のどれかの物件がある。件数は同一物件を含めた名物の合計数で決めている
- [ ] 8件に決めきれない駅だけ、12件以下の候補表(物件名・種別・価格・収益率・知名度・理由)を `docs/data-review/` に置き、利用者が選んだ8件を反映している
- [ ] 全物件に種別・分類タグ・知名度・1文の解説がある。必要になったタグは一覧に足している
- [ ] 企業と歴史のある名所は、根拠の指標と値を記録し、09 の換算表で価格を出している
- [ ] 価格・収益率がルールの刻み・段・目安に沿っている。集計スクリプトの地域の数字を報告している
- [ ] 照合の結果(食い違いと出典が開けない項目)の一覧が `docs/data-review/` にあり、利用者の確認を反映している
- [ ] `npm test` が通る

仕様は `.scratch/property-rework/spec.md`、用語は `CONTEXT.md` に従う。
