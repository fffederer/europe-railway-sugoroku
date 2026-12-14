# GitHub Pages への公開と更新の手順

ゲームは GitHub Pages に置き、公開用の URL を PC とスマホのブラウザで開いて遊ぶ。配置は GitHub Actions(`.github/workflows/deploy-pages.yml`)が行う。`master` に push すると、テスト(`npm test`)とビルド(`npm run build`、型の検査を含む)を走らせ、通ったら `dist/` を Pages に配置する。テストかビルドが失敗したときは配置しない(公開中の版はそのまま残る)。

リポジトリは `europe-railway-sugoroku`。完成するまでは **private** にしておき、PC のローカルサーバー(`npm run dev`)で遊ぶ。private のあいだも push のたびにテストとビルドは走るが、配置はしない(無料のプランでは、private のリポジトリで Pages を使えない)。完成したら public に切り替えて公開する。

## 公開する前に知っておくこと

- public にすると、リポジトリの中身(ソース、`.scratch/` の仕様と課題、`docs/` の調査メモ)とコミットの履歴(作者名を含む)は誰でも見られる。コミットの作者のメールアドレスは GitHub の noreply のアドレス(`…@users.noreply.github.com`)にしてある。このリポジトリでは `git config user.email` にそのアドレスを設定済み。
- 公開用の URL を知る人は誰でも遊べる。編集画面(`editor.html`)も同じ場所に置かれる。
- セーブデータは各自のブラウザに保存される。サーバーには送らない。

## 完成したときの公開(利用者が行う)

1. 手元のコミットをすべて GitHub に push する。配置されるのは GitHub にある `master` で、手元にだけあるコミットは公開用の URL に反映されない。

   ```sh
   git status -sb
   git push
   ```

   `git status -sb` の1行目に `[ahead 83]` のように出ていれば、その数だけ push していないコミットがある。push したあとにもう一度実行し、`ahead` が消えていればよい。

2. リポジトリを public にする。Settings → General → Danger Zone → Change visibility で切り替える。CLI なら、このフォルダで次でもよい。

   ```sh
   gh repo edit --visibility public --accept-visibility-change-consequences
   ```

3. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする。CLI なら、このフォルダで次でもよい。

   ```sh
   gh api -X POST "repos/{owner}/{repo}/pages" -f build_type=workflow
   ```

4. **Actions** の画面で「Deploy to GitHub Pages」を開き、「Run workflow」で走らせる(CLI なら `gh workflow run deploy-pages.yml`)。成功するのを待つ。

5. 公開用の URL は `https://<ユーザー名>.github.io/europe-railway-sugoroku/`。Settings → Pages にも表示される。

## 公開後に確かめること

- PC のブラウザで公開用の URL を開き、新しく始めて数か月進められる。
- スマホで開き、ホーム画面に追加できる(iPhone は Safari の共有メニュー →「ホーム画面に追加」、Android は Chrome のメニュー →「ホーム画面に追加」または「アプリをインストール」)。
- 一度オンラインで開いたあと、機内モードにしてホーム画面から起動し、遊べる。

## 更新を反映する

1. 変更をコミットして `master` に push する(`git push`)。
2. Actions の画面で、テストとビルド(public なら配置も)が成功したのを確かめる。失敗したときは、ログでテストかビルドのどこで止まったかを見て直し、もう一度 push する。「Run workflow」は GitHub にある `master` を配置し直すだけなので、push の代わりにはならない。
3. 遊ぶ側では、次にオンラインで開いたときに新しい版を読み込み、開始画面か設定画面にいるときに画面を読み込み直して切り替わる。ゲームの途中では切り替えず、開始画面に戻ったときに切り替わる。

ブラウザの古い保存(キャッシュ)が残って新しい版にならないときは、ページを開き直す。それでも変わらなければ、ブラウザのサイトデータを消して開き直す(セーブデータも消えるので注意)。
