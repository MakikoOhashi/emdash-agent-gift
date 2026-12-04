# Agent Gift ローカル試作

EmDash 1.3.0 のサンドボックス型プラグインです。管理画面から対象パス、タイトル、本文、有効状態を編集できます。初回は朝霧ブレンドのサンプル設定を表示し、保存後はサイトごとに1件の設定レコードを使います。

## ファイル構成

| ファイル | 役割 |
| --- | --- |
| `emdash-plugin.jsonc` | プラグイン ID、表示名、管理画面の設定ページの宣言 |
| `src/plugin.ts` | 設定の保存、対象パスの判定、JSON-LD の生成、公開 GET の応答 |
| `package.json`、`package-lock.json`、`.npmrc` | ビルド・テストのコマンド、依存バージョンの固定、npm の依存解決設定 |
| `tests/plugin.test.mjs` | メタデータ、公開 GET、設定保存の単体テスト |
| `site/package.json`、`site/astro.config.mjs` | ローカルパッケージ参照と EmDash のサンドボックス登録 |
| `site/wrangler.jsonc`、`site/src/worker.ts` | ローカル D1、Worker Loader、PluginBridge の構成 |
| `site/src/live.config.ts`、`site/src/pages/posts/[slug].astro` | CMS の記事取得と標準の `EmDashHead` によるメタデータ描画 |
| `site/seed/seed.json` | 朝霧ブレンドと比較用の夕凪ローストの記事 |
| `dist/` | ビルド時に生成するサンドボックス用コード、マニフェスト、ディスクリプター |
| `screenshots/` | Playwright で撮影した確認画像 |

## 起動とテスト

リポジトリ直下で実行します。検証時は Node.js 24.22.1、npm 10.9.4 を使用しました。

```sh
npm ci
npm test
npm run build
npm run dev --workspace site
```

初回はブラウザーで [ローカル開発用セットアップ](http://localhost:4321/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin/plugins/agent-gift/settings) を開きます。サンプル記事を読み込み、EmDash 標準のローカルテスト用管理者 `dev@emdash.local` でセッションを作成します。この開発用ログインはパスワード不要です。セットアップ済みの場合は [ローカル開発用ログイン](http://localhost:4321/_emdash/api/auth/dev-bypass?redirect=/_emdash/admin/plugins/agent-gift/settings) から入り直せます。

- [Agent Gift の設定画面](http://localhost:4321/_emdash/admin/plugins/agent-gift/settings)
- [対象記事](http://localhost:4321/posts/asagiri-blend)
- [比較用記事](http://localhost:4321/posts/evening-roast)
- [公開 claim URL](http://localhost:4321/_emdash/api/plugins/agent-gift/claim)

この作業環境では、npm のキャッシュ、Wrangler のログ、開発用レジストリに書き込み可能なパスを指定しました。Astro をフォアグラウンドで起動して、検証中のサーバーを維持しました。

```sh
npm ci --cache "$PWD/../.tmp/agent-gift-npm" --no-audit
mkdir -p site/.wrangler/config site/.wrangler/logs
env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY \
  -u http_proxy -u https_proxy -u all_proxy \
  ASTRO_DEV_BACKGROUND=1 ASTRO_TELEMETRY_DISABLED=1 \
  XDG_CONFIG_HOME="$PWD/site/.wrangler/config" \
  WRANGLER_LOG_PATH="$PWD/site/.wrangler/logs" WRANGLER_SEND_METRICS=false \
  npm run dev --workspace site -- --ignore-lock
```

## 検証結果

`npm test` は5件成功、失敗0件。対象パスの一致と不一致、無効化、公開 GET の本文と Content-Type、設定の保存と入力検証を確認しました。`npm run build` は成功し、EmDash 1.3.0 の型定義を使った TypeScript の静的検査とシードの検証も通りました。

### 開発サーバーでの HTTP 確認

EmDash のログに `Loaded sandboxed plugin agent-gift:0.1.0 with capabilities: []` が出た状態で、認証 Cookie やトークンを送らずに `curl` を実行しました。HTML は head の JSON-LD と body を分けて確認しました。

```sh
curl -sS http://localhost:4321/posts/asagiri-blend
curl -sS http://localhost:4321/posts/evening-roast
curl -si http://localhost:4321/_emdash/api/plugins/agent-gift/claim
```

有効時の出力要約です。

```text
200 /posts/asagiri-blend
200 /posts/evening-roast
HTTP/1.1 200 OK
content-type: text/plain; charset=utf-8
asagiri-blend head Agent Gift JSON-LD: [{"name": "朝霧ブレンドのハンドドリップレシピ", "url": "/_emdash/api/plugins/agent-gift/claim"}]
asagiri-blend HTML recipe: absent; body claim URL/button: absent
evening-roast head Agent Gift JSON-LD: []
evening-roast HTML recipe: absent; body claim URL/button: absent
中挽きの豆15 gに、92 ℃のお湯を30 mL注いで30秒蒸らします。数回に分けて合計240 mLまで注ぎ、2分半を目安に抽出します。
```

比較用記事の `application/ld+json` スクリプトは0件でした。claim への `POST` は HTTP 405 でした。

### 管理画面での保存と無効化

Playwright でタイトルを「ローカル保存検証」に変更し、「有効」をオフにして保存しました。保存リクエストは HTTP 200 で成功通知を返し、管理画面を再読み込みしても両方の変更が保持されました。無効時の `curl` の出力要約です。

```text
200 /posts/asagiri-blend
200 /posts/evening-roast
HTTP/1.1 404 Not Found
content-type: text/plain; charset=utf-8
asagiri-blend head Agent Gift JSON-LD: []
asagiri-blend HTML recipe: absent; body claim URL/button: absent
evening-roast head Agent Gift JSON-LD: []
evening-roast HTML recipe: absent; body claim URL/button: absent
claim response body: 0 bytes
```

確認後、管理画面から元のタイトルと有効状態に戻し、JSON-LD と HTTP 200 のレシピ応答が復帰することを再確認しました。

### スクリーンショット

| ファイル | 内容 |
| --- | --- |
| [01-admin-settings.png](screenshots/01-admin-settings.png) | 管理画面の Agent Gift 設定 |
| [02-article-page.png](screenshots/02-article-page.png) | 朝霧ブレンドの記事 |
| [03-article-source.png](screenshots/03-article-source.png) | Chromium の `view-source:` 表示。head に名前と claim URL がある |
| [04-claim.png](screenshots/04-claim.png) | 未ログインのブラウザーで開いたレシピのテキスト応答 |


## 検証中に起きたことと未検証の範囲

- 参照サイトにインストールされていた EmDash は 1.5.0 でした。公式スキルを読み、実装・型検査・動作確認にはこのリポジトリに固定した 1.3.0 を使用しました。EmDash のドキュメント MCP は初期化リクエストがタイムアウトしました。
- この環境では通常の開発サーバー起動時にインスペクターの WebSocket が `ECONNRESET` になり、Wrangler のホームディレクトリへの書き込みも失敗しました。インスペクターを無効にし、ログと開発用レジストリの書き込み先を変更して起動しました。初回のサンドボックス呼び出しでは、短いタイムアウトのリクエストが重なった後に `The execution context responding to this call was canceled.` が出ました。再起動後、最初の応答を待ってから各検証を完了しました。キャンセルの根本原因は未特定です。
- 設定の保存時に EmDash 管理 UI の Base UI がフォーム初期値に関する警告を出しました。保存、再読み込み後の値、記事と claim への反映は確認できました。
- レジストリ公開、デプロイ、既存サイトへの組み込み、パスキーを使った管理者登録は未検証です。

## 仮の公開者情報

CLI のビルドに必要な公開者情報として、`agent-gift-local.invalid`、`Agent Gift Local Test`、`security@agent-gift-local.invalid` を使用しました。いずれもローカル試作専用の仮データです。

## EmDash 1.6.0 での再検証（2026-12-03）

`npm view emdash dist-tags --json` で `latest` が **1.7.0** と確認できたため、`PLUGIN_TASK2.md` の指定に従って最新の 1.x を採用しました。

| パッケージ | 実行に使用したバージョン |
| --- | --- |
| `emdash`（ルート、テストサイト） | 1.7.0 |
| `@emdash-cms/cloudflare`（テストサイト） | 1.7.0 |
| `@emdash-cms/plugin-cli` | 0.13.8 |
| `astro` | 7.3.2 |

### 1.6.0 で直したところ

- 実装の修正はなし。ルートとテストサイトの依存指定およびルートのロックファイルを更新しました。
- npm 配布物の 1.3.0、1.6.0、1.7.0 の型定義を、参照サイトの `creating-plugins` スキルと照合しました。今回の構成で使う `page:metadata` の JSON-LD 返却、`ctx.settings.get/set`、Block Kit 管理ページの `admin` ルート、公開 GET と `pluginResponse()`、Cloudflare Worker Loader の `sandbox()` と `PluginBridge` に修正を要する変更はありませんでした。宣言型ストレージの `StorageCollection` も比較しました。

### 実際に確認したこと

- `npm test` は成功5件、失敗0件。`npm run build` は `page:metadata` フックと `claim`、`admin` ルートを検出し、`dist/plugin.mjs`、`dist/index.mjs`、`dist/manifest.json` を生成しました。
- `node node_modules/typescript/bin/tsc --noEmit --strict --skipLibCheck --module nodenext --target es2023 src/plugin.ts` は終了コード0。シードの `validateSeed()` は `valid: true`、エラーと警告は各0件でした。
- 開発サーバーの起動ログに `Loaded sandboxed plugin agent-gift:0.1.0 with capabilities: []` が出ました。以下の HTTP 確認には認証 Cookie を付けずに `curl` を使用しました。

| 確認箇所 | 有効時 | 管理画面で無効化した後 | 有効に戻した後 |
| --- | --- | --- | --- |
| `/posts/asagiri-blend` の head | HTTP 200、JSON-LD あり | HTTP 200、Agent Gift の JSON-LD なし | HTTP 200、JSON-LD 復帰 |
| `/posts/asagiri-blend` の本文 | レシピ本文・claim URL・ボタンなし | 同左 | 同左 |
| `/posts/evening-roast` | HTTP 200、head の JSON-LD 0件 | HTTP 200、Agent Gift の JSON-LD なし | HTTP 200、head の JSON-LD 0件 |
| `GET /_emdash/api/plugins/agent-gift/claim` | HTTP 200、レシピ全文 | HTTP 404、本文0バイト | HTTP 200、レシピ全文 |

対象記事の head から抽出した JSON-LD と、未ログインで取得した claim 応答です。

```text
{"name":"朝霧ブレンドのハンドドリップレシピ","url":"/_emdash/api/plugins/agent-gift/claim"}

HTTP/1.1 200 OK
content-type: text/plain; charset=utf-8

中挽きの豆15 gに、92 ℃のお湯を30 mL注いで30秒蒸らします。数回に分けて合計240 mLまで注ぎ、2分半を目安に抽出します。
```

claim の `POST` は HTTP 405 でした。管理画面でタイトルを「ローカル保存検証」に変えて「有効」をオフにすると、保存 API は HTTP 200 と成功通知を返し、再読み込み後も両方の変更が保持されました。確認後は元のタイトルに戻し、「有効」をオンにして保存しました。

次の4枚を同じファイル名で差し替えました。

- [01-admin-settings.png](screenshots/01-admin-settings.png) — Welcome ポップアップが表示されていない設定画面。左下に EmDash v1.7.0 が表示されています。
- [02-article-page.png](screenshots/02-article-page.png) — 対象記事の表示。
- [03-article-source.png](screenshots/03-article-source.png) — Chromium の `view-source:` で確認した head 内の JSON-LD。
- [04-claim.png](screenshots/04-claim.png) — 認証 Cookie を持たないブラウザーで表示した claim のレシピ本文。

### 検証中に起きたことと未検証の範囲

- 起動直後の最初の記事リクエストでは `page:metadata` が5秒でタイムアウトし、JSON-LD が欠落しました。同じサーバーで再試行すると出力され、以後の有効・無効・再有効の確認を完了できました。タイムアウトの根本原因は未特定です。
- 起動時に Google Fonts のメタデータ取得が失敗し、Noto Sans の警告が出ました。設定画面と記事の表示および撮影は完了しました。
- 1.6.0 は型定義の照合まで行いました。ビルドと実行検証は採用した 1.7.0 で行いました。宣言型ストレージの実行検証、レジストリ公開、デプロイ、既存サイトへの組み込み、正式な公開者情報の設定、パスキーによる管理者登録は未検証です。

## SVGプリセット添付（PLUGIN_TASK3）

- Block Kit の管理画面に `giftSvg` の選択欄を追加しました。「なし」が既定で、ハート・星・花・コーヒーカップを選べます。不正な値は保存時に拒否し、既存設定でフィールドが省略されている場合は「なし」として扱います。
- 公開 claim GET は `text/plain` の本文末尾に、空行を挟んで選択したインライン SVG を追加します。「なし」の応答と `page:metadata` の JSON-LD 形式は従来どおりです。
- `npm test` は既存5件と追加3件の計8件が成功しました。
- `npm run build` は EmDash 1.7.0 で成功し、`dist/plugin.mjs`、`dist/index.mjs`、`dist/manifest.json` を生成しました。型宣言生成の処理時間に関する警告が1件ありました。

## レジストリ公開（2026-12-04）

- 発行者として Bluesky アカウント @makikoohashi.bsky.social を作成し、マニフェストの publisher をその DID（did:plc:2w644lzngj4j7zfg7qxujfen）に差し替えた。ライセンスは MIT、セキュリティ連絡先は ohashinaomaki@gmail.com。
- **公開手続きは全て CLI で行った**（`emdash-plugin login` と `emdash-plugin publish`）。Web の手続き画面は存在しないため、その画面のスクリーンショットはない。唯一の Web 画面は Bluesky の OAuth 同意画面のみ。
- バンドル上限（256KB）のため、スクリーンショット4枚を圧縮してから公開した。
- 公開結果：@makikoohashi.bsky.social/agent-gift v0.1.0。パッケージ詳細は承認済み、リスティングの自動チェックも通過（listing-passed）。
- 公開ページ：https://plugins.emdashcms.com/plugins/@makikoohashi.bsky.social/agent-gift （掲載直後のキャプチャを screenshots/05-registry-page.png に保存）

## 設定画面への注記（PLUGIN_TASK4）

- 管理画面の設定フォーム直後に、指定文言の静的な `context` ブロックを追加しました。EmDash 1.7.0 の Block Kit ではフォーム内に `context` を配置できないため、注記は保存ボタンの下に表示されます。保存時の入力検証は従来どおりです。
- プラグインのバージョンを 0.1.1 に更新しました。EmDash は 1.7.0 のままです。
- `npm test` は既存8件と注記を検証する追加1件の計9件が成功しました。
- `npm run build` は成功し、`dist/index.mjs`、`dist/plugin.mjs`、`dist/manifest.json` を生成しました。型宣言生成の処理時間に関する警告が1件ありました。

## claim URLのID追随（PLUGIN_TASK5）

- `page:metadata` が JSON-LD に載せる claim URL を `ctx.plugin.id` から組み立てるように変更しました。ID を取得できない場合は `agent-gift` にフォールバックします。
- プラグインを 0.1.2 に更新し、ロックファイルにも反映しました。EmDash は 1.7.0 です。
- `npm test` は既存9件と、実行時 ID が `some-other-id` の場合に URL へ反映されることを確認する追加1件の計10件が成功しました。
- `npm run build` は成功し、`dist/index.mjs`、`dist/plugin.mjs`、`dist/manifest.json` を生成しました。型宣言生成の処理時間に関する警告が1件ありました。
