# GitHub Pages への公開と更新の手順

ゲームは GitHub Pages に置き、公開用の URL を PC とスマホのブラウザで開いて遊ぶ。配置は GitHub Actions(`.github/workflows/deploy-pages.yml`)が行う。`master` に push すると、テスト(`npm test`)とビルド(`npm run build`、型の検査を含む)を通したうえで、`dist/` を Pages に配置する。テストかビルドが失敗したときは配置しない(公開中の版はそのまま残る)。

## 公開する前に知っておくこと

- GitHub Pages(無料のプラン)は**公開リポジトリ**が前提。リポジトリの中身(ソース、`.scratch/` の仕様と課題、`docs/` の調査メモ)と、コミットの履歴(作者名とメールアドレスを含む)は誰でも見られる。
- 公開用の URL を知る人は誰でも遊べる。編集画面(`editor.html`)も同じ場所に置かれる。
- セーブデータは各自のブラウザに保存される。サーバーには送らない。

## 初回の公開(利用者が行う)

0. (任意)コミットの作者のメールアドレスを公開したくないときは、push する前に、GitHub の Settings → Emails にある `…@users.noreply.github.com` のアドレスに作者を切り替える。すでにあるコミットの作者も変えるには、履歴を書き換える必要がある。

1. GitHub に公開リポジトリを作る(例: `europe-railway-sugoroku`)。この時点ではまだ push しない。GitHub CLI なら、このフォルダで次を実行する。

   ```sh
   gh repo create europe-railway-sugoroku --public --source=. --remote=origin
   ```

   Web の画面で作ったときは、`git remote add origin <リポジトリの URL>`。

2. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする。CLI なら、このフォルダで次でもよい。

   ```sh
   gh api -X POST "repos/{owner}/{repo}/pages" -f build_type=workflow
   ```

3. `git push -u origin master` で push し、**Actions** の画面で「Deploy to GitHub Pages」が成功するのを待つ。Pages を有効にする前に push して失敗していたら、その実行を開いて「Re-run jobs」を押す(または「Run workflow」で手動で走らせる)。

4. 公開用の URL は `https://<ユーザー名>.github.io/europe-railway-sugoroku/`。Settings → Pages にも表示される。

## 公開後に確かめること

- PC のブラウザで公開用の URL を開き、新しく始めて数か月進められる。
- スマホで開き、ホーム画面に追加できる(iPhone は Safari の共有メニュー →「ホーム画面に追加」、Android は Chrome のメニュー →「ホーム画面に追加」または「アプリをインストール」)。
- 一度オンラインで開いたあと、機内モードにしてホーム画面から起動し、遊べる。

## 更新を反映する

1. 変更をコミットして `master` に push する(`git push`)。
2. Actions の画面で配置が成功したのを確かめる。失敗したときは、ログでテストかビルドのどこで止まったかを見て直し、もう一度 push する。
3. 遊ぶ側では、次にオンラインで開いたときに新しい版を読み込み、開始画面か設定画面にいるときに画面を読み込み直して切り替わる。ゲームの途中では切り替えず、開始画面に戻ったときに切り替わる。

ブラウザの古い保存(キャッシュ)が残って新しい版にならないときは、ページを開き直す。それでも変わらなければ、ブラウザのサイトデータを消して開き直す(セーブデータも消えるので注意)。
