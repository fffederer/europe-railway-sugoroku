# 20: GitHub Pages への公開

**What to build:** ゲームを GitHub Pages に公開し、公開用 URL で PC とスマホから遊べるようにする。GitHub のリポジトリ作成、公開範囲の決定、Pages の設定は利用者本人の操作と判断が必要。公開リポジトリが前提で、URL を知る人は誰でも遊べる状態になる。

**Blocked by:** 19

**Status:** ready-for-human

- [ ] 利用者が公開することと公開範囲を確認している
- [ ] リポジトリが作成され、ビルド結果が GitHub Pages に配置される
- [ ] 公開用 URL で PC のブラウザから遊べる
- [ ] 公開用 URL からスマホのホーム画面に追加でき、オフラインで起動する
- [x] 更新を反映する手順が文書になっている

仕様の詳細は `.scratch/europe-railway-sugoroku/spec.md`、用語は `CONTEXT.md` に従う。

## Comments

- 2026-11-21: エージェントの側で用意できるものを用意した。`master` への push で、テストとビルドを通して `dist/` を Pages に配置する GitHub Actions(`.github/workflows/deploy-pages.yml`)と、初回の公開と更新の手順(`docs/publishing.md`)。コミット済みの状態をまっさらに取り出して、CI と同じ手順(`npm ci` → `npm test` → `npm run build`)が通ることを確かめた。残りは利用者の判断と操作: 公開してよいかと公開範囲の確認(リポジトリの中身とコミットの作者のメールアドレスが公開される)、リポジトリの作成、Pages の Source を GitHub Actions にすること、push、公開後の PC とスマホ実機での確認。
- 2026-11-21: 利用者の判断で、完成するまではリポジトリを private にし、PC のローカルサーバーで遊ぶ。完成したら public に切り替えて Pages で公開し、スマホの実機で確かめる。private のあいだは push のたびにテストとビルドだけを走らせ、配置はしない。コミットの作者のメールアドレスは、履歴を書き換えて GitHub の noreply のアドレスにした。private のリポジトリ `europe-railway-sugoroku` を作成して push した。
- 2026-12-16 利用者の判断: クイズの作り直し(`.scratch/quiz-rework/`)と図鑑(27)は、公開して PC・スマホの実機で確かめたあとの更新にする。公開はこの2つを待たない。
