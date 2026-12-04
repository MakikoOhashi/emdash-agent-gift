# PLUGIN_TASK5: claim URLのハードコード修正（レジストリ版ID対応）

## 問題

`src/plugin.ts` の claimUrl が `/_emdash/api/plugins/agent-gift/claim` とハードコードされている。ローカル開発ではプラグインIDが `agent-gift` のため動くが、レジストリからインストールすると EmDash は発行者とスラッグから導出した別のIDを割り当てるため、JSON-LD が案内する URL が 404 になる（外部検証で確認済み）。

## 公式仕様（EmDash ドキュメント「API Routes」）

- ルートは `/_emdash/api/plugins/<slug>/<route-name>` にマウントされる。
- その ID は実行時に `ctx.plugin.id` として公開される。フックとルートで同じ PluginContext が渡される。

## 実装内容

1. `page:metadata` フックで、claim の URL を `ctx.plugin.id` から組み立てる：`/_emdash/api/plugins/${ctx.plugin.id}/claim`。
   - `ctx.plugin?.id` が取得できない場合は `agent-gift` にフォールバックする。
   - ハードコードされた定数 claimUrl は削除する（他の箇所で使われていないか確認すること）。
2. バージョンを 0.1.2 に上げる（emdash-plugin.jsonc と package.json の両方）。

## テストと確認

- 既存テスト（9件）を壊さない。テスト側の ctx モックには必要に応じて `plugin: { id: "agent-gift" }` を足す。
- テストを追加する：`ctx.plugin.id` が別の値（例 "some-other-id"）のとき、JSON-LD の url がその ID を使って組み立てられること。
- `npm test` と `npm run build` が通ること。EmDash は 1.7.0 のまま。
- 実機確認は不要（単体テストとビルドまで）。

## 記録

- RESULT.md の末尾に「## claim URLのID追随（PLUGIN_TASK5）」の節を追記する。
- コミットはしない（オーナー側で行う）。
