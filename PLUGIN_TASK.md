# タスク：EmDash サンドボックス型プラグイン「Agent Gift」ローカル試作

あなたはこのフォルダ（~/workspace/emdash-agent-gift、新規 git リポジトリ）で作業する。
目的は EmDash のサンドボックス型プラグイン「Agent Gift」のローカル試作。今回はローカルでの実装と動作確認まで。レジストリ公開・デプロイは範囲外。

## 最初に読むもの（読み取りのみ、変更禁止）

- `~/workspace/agent-signpost-test/AGENTS.md`
- `~/workspace/agent-signpost-test/.agents/skills/creating-plugins/`（プラグインの作り方の公式スキル。hooks / storage / admin UI / API routes の型と作法はここに従う）
- 必要に応じて `~/workspace/agent-signpost-test/node_modules/emdash` の型定義（emdash 1.3.0 が入っている）
- EmDash のドキュメント MCP（https://docs.emdashcms.com/mcp）が使えるなら API の確認に使う。使えなければ上記スキルと型定義を正とする。

`~/workspace/agent-signpost-test` 自体は一切変更しないこと（参照のみ）。

## 作るもの

### 1. プラグイン本体（このリポジトリ直下をプラグインパッケージとする）

- プラグイン ID は `agent-gift`、表示名は「Agent Gift」。
- 設定は1サイトにつき1件だけ：対象記事のパス、お土産のタイトル、お土産の本文、有効／無効フラグ。プラグインの storage / settings の仕組みで保存する。
- 管理画面：EmDash 管理画面内に設定ページを作り、上記4項目を編集・保存できるようにする。
- フック：`page:metadata` フックで、有効かつ現在のページのパスが対象パスと一致するときだけ、HTML の head に JSON-LD を追加する。JSON-LD に載せるのは「お土産の名前」と「受け取り先 URL（/_emdash/api/plugins/agent-gift/claim）」だけ。記事の見た目（本文・レイアウト）は変えない。お土産の本文そのものは head にも本文にも出さない。
- 受け取りエンドポイント：EmDash 標準のプラグイン API ルート `/_emdash/api/plugins/agent-gift/claim`。公開・読み取り専用 GET。ログインなしでアクセスでき、有効なときはお土産の本文をテキスト（text/plain）で返す。無効なときは本文を返さない（404 でよい）。URL を知っていれば誰でも受け取れる仕様でよい（出し分け・署名・認証は付けない）。

### 2. 範囲外（今回はやらない）

- 署名による出し分け、独自 URL、llms.txt、UCP 対応
- レジストリへの公開、Bluesky 等の正式な公開者情報の設定
- 既存サイト（ReEdge、月窓珈琲店デモ＝agent-signpost-test）への組み込み

### 3. 公開者情報の扱い

- 公式の `emdash-plugin init` は公開者情報を求めるため、対話式 init は使わない。scaffold が必要な場合は手作業で構成する。
- ローカルの manifest / package.json に公開者欄が必要なら、開発用テストデータであることが分かる仮の値を入れ、RESULT.md に「仮の公開者情報を使った」と明記する。

### 4. テストサイト（./site サブフォルダ）

- プラグインをローカル参照で組み込んだ最小の EmDash サイトを `./site` に作る（バージョンは emdash 1.3.0 に揃える。雛形が必要なら agent-signpost-test の構成を参考にしてよいが、コードのコピーではなく新規に最小構成を作ること。少なくとも対象記事1本と比較用の対象外記事1本が表示できること）。
- 対象記事はコーヒー豆「朝霧ブレンド」の記事（パスは /posts/asagiri-blend のような形でよい。設定した対象パスと一致させる）。
- お土産の初期データ：タイトル「朝霧ブレンドのハンドドリップレシピ」、本文は次の1文をそのまま使う：
  「中挽きの豆15 gに、92 ℃のお湯を30 mL注いで30秒蒸らします。数回に分けて合計240 mLまで注ぎ、2分半を目安に抽出します。」

### 5. テスト（自動）

- プラグインのロジックに対する単体テストを用意し、実行して通すこと。最低限：
  - 有効＋対象パス一致 → JSON-LD が追加され、名前と claim URL を含み、本文は含まない
  - 無効 → 何も追加されない／claim は本文を返さない
  - 有効＋対象外パス → 何も追加されない
  - 有効 → claim が本文を返す

### 6. 動作確認（dev server 実機）

- `./site` の dev server（sandbox runner を含む EmDash の通常手順）を起動し、curl で確認して結果を RESULT.md に貼る：
  1. 対象記事の HTML に JSON-LD（お土産名＋claim URL）がある
  2. 対象記事の HTML の見える本文にお土産の本文・ボタンが出ていない
  3. 対象外の記事の HTML に JSON-LD がない
  4. 未ログイン（curl）で claim URL を開くとレシピ本文が返る
  5. 設定を無効にすると、対象記事から JSON-LD が消え、claim から本文が返らなくなる（確認後は有効に戻してよい）
- 管理画面での保存・変更の確認：可能なら管理画面から実際に値を変更して反映を確認する。初回管理者セットアップが必要な場合はローカル専用のテストアカウントを作ってよい（認証情報を RESULT.md に「ローカルテスト用」と明記）。

### 7. スクリーンショット（./screenshots フォルダ）

Playwright（chromium は ~/.cache/ms-playwright にある）で次の4場面を撮る：
- `01-admin-settings.png`：管理画面の Agent Gift 設定ページ
- `02-article-page.png`：対象記事の表示画面
- `03-article-source.png`：対象記事の HTML ソース（view-source 表示で JSON-LD が見える状態）
- `04-claim.png`：claim URL を開いてレシピが表示された画面
撮れなかった場面は無理に作らず、理由を RESULT.md に書く。

## 進め方

- 作業は小さく区切り、テストを通しながら進める。
- 詰まったら、推測で進めず RESULT.md に「試したこと・分からないこと」を書いて止める。
- コミットはしない（git init 済みの状態でよい）。ファイルの作成・編集まででよい。

## 最後に RESULT.md を書く

このリポジトリ直下に RESULT.md を作り、次を含める：
- 作ったものの構成（ファイル一覧と役割）
- 起動・テストの手順（コマンド）
- 実際に確認できたこと（証拠つき：curl の出力要約、テスト結果、スクショの有無）
- まだ試していないこと・分からなかったこと
- 仮の公開者情報を使った場合はその旨
