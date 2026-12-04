# タスク2：Agent Gift 試作を EmDash 1.6.0 に上げて再検証する

作業フォルダはこのリポジトリ（~/workspace/emdash-agent-gift）。前回の試作（PLUGIN_TASK.md、RESULT.md）で EmDash 1.3.0 に固定したプラグイン「Agent Gift」と テストサイト（./site）を、最新の EmDash 1.6.0 に更新して、同じ動作確認をやり直す。

## やること

1. 依存の更新
   - ルート package.json の `emdash` と、site/package.json の `emdash`・`@emdash-cms/cloudflare` を 1.6.0（正確な最新版が 1.6.0 であることを npm で確認し、違えば最新の 1.x を使って RESULT に明記）に更新する。
   - `@emdash-cms/plugin-cli` など関連パッケージも、1.6.0 と組み合わせて正しく動く版に合わせる（CLI の要求があれば従う）。
   - astro など周辺の版は、EmDash 1.6.0 の要求に必要な場合だけ動かす。

2. 破壊的変更の確認
   - 1.3.0 → 1.6.0 でプラグイン API（page:metadata フック、storage/settings、管理画面ページ、プラグイン API ルート、sandbox の作法）に変更がないか、新しい emdash パッケージの型定義と `~/workspace/agent-signpost-test/.agents/skills/creating-plugins/`（読み取りのみ）を突き合わせて確認する。
   - 変更があって直した箇所は、RESULT.md に「1.6.0 で直したところ」として箇条書きにする。

3. 再検証（前回と同じ範囲）
   - 単体テスト（npm test）を全部通す。
   - ビルド（npm run build）と型検査を通す。
   - dev server を起動し、curl で再確認する：
     1. 対象記事（/posts/asagiri-blend）の head に JSON-LD（お土産名＋ /_emdash/api/plugins/agent-gift/claim）がある
     2. 対象記事の見える本文にレシピ本文・ボタンが出ていない
     3. 対象外記事（/posts/evening-roast）に JSON-LD がない
     4. 未ログインで claim を開くとレシピ本文が返る
     5. 管理画面で無効にすると JSON-LD が消え、claim が本文を返さなくなる（確認後は有効に戻す）
   - スクリーンショット4枚（01-admin-settings / 02-article-page / 03-article-source / 04-claim）を撮り直して差し替える。管理画面の Welcome ポップアップが重ならない状態で撮ること。

4. RESULT.md の更新
   - 末尾に「## EmDash 1.6.0 での再検証（2026-12-03）」の節を追加し、次を書く：
     - 使った正確なバージョン（emdash / @emdash-cms/cloudflare / plugin-cli）
     - 1.6.0 で直したところ（なければ「なし」と明記）
     - 実際に確認できたこと（証拠つき）
     - まだ試していないこと
   - 前回の 1.3.0 の記録は消さずに残す。

## 範囲外（前回と同じ）

- レジストリ公開、デプロイ、既存サイトへの組み込み、正式な公開者情報の設定（仮データのまま）
- コミットはしない
- `~/workspace/agent-signpost-test` は参照のみで変更しない

## 詰まったら

- 推測で進めず、試したことと分からないことを RESULT.md の 1.6.0 の節に書いて止める。
