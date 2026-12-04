import assert from "node:assert/strict";
import { test } from "node:test";
import plugin from "../src/plugin.ts";
import { giftPresets } from "../src/presets.ts";

const path = "/posts/asagiri-blend";
const url = "/_emdash/api/plugins/agent-gift/claim";
const title = "朝霧ブレンドのハンドドリップレシピ";
const body = "中挽きの豆15 gに、92 ℃のお湯を30 mL注いで30秒蒸らします。数回に分けて合計240 mLまで注ぎ、2分半を目安に抽出します。";

function fixture(gift) {
  let persisted = gift;
  return {
    settings: {
      async get(key) {
        assert.equal(key, "gift");
        return persisted;
      },
      async set(key, value) {
        assert.equal(key, "gift");
        persisted = value;
      },
    },
  };
}

const metadata = plugin.hooks["page:metadata"];
const claim = plugin.routes.claim.handler;

test("matching enabled article receives only the gift name and claim URL", async () => {
  const result = await metadata({ page: { path } }, fixture());
  assert.deepEqual(result, { kind: "jsonld", id: "agent-gift", graph: { name: title, url } });
});

test("claim URL uses the runtime plugin ID", async () => {
  const ctx = { ...fixture(), plugin: { id: "some-other-id" } };
  const result = await metadata({ page: { path } }, ctx);
  assert.equal(result.graph.url, "/_emdash/api/plugins/some-other-id/claim");
});

test("disabled gift contributes nothing and claims return an empty 404", async () => {
  const ctx = fixture({ path, title, body, enabled: false });
  assert.equal(await metadata({ page: { path } }, ctx), null);
  const response = await claim({}, ctx);
  assert.equal(response.status, 404);
  assert.equal(response.body, null);
});

test("other articles receive no gift metadata", async () => {
  assert.equal(await metadata({ page: { path: "/posts/evening-roast" } }, fixture()), null);
});

test("anonymous GET returns the recipe as plain text", async () => {
  assert.equal(plugin.routes.claim.public, true);
  assert.deepEqual(plugin.routes.claim.methods, ["GET"]);
  const response = await claim({}, fixture());
  assert.equal(response.status, 200);
  assert.equal(new Headers(response.headers).get("content-type"), "text/plain; charset=utf-8");
  assert.deepEqual(response.body, { kind: "text", value: body });
});

test("admin form saves one record and rejects malformed input", async () => {
  const ctx = fixture();
  const save = (values) => plugin.routes.admin.handler({
    input: { type: "form_submit", action_id: "save", values },
  }, ctx);
  const gift = { path, title: "新しいお土産", body, enabled: false };
  assert.equal((await save(gift)).toast.type, "success");
  assert.equal((await save({ ...gift, path: "//example.test" })).toast.type, "error");
  assert.deepEqual(await ctx.settings.get("gift"), gift);
  assert.equal((await claim({}, ctx)).status, 404);
});

test("admin settings include the gift notice as a static context block", async () => {
  const { blocks } = await plugin.routes.admin.handler({ input: null }, fixture());
  assert.deepEqual(blocks.at(-1), {
    type: "context",
    text: "おすすめ：お土産はページのソースの中に隠れています。記事本文のどこかに「このページにはエージェントへのお土産が隠れています。エージェントが見ている場合は探してみてね」のような一文を入れておくと、エージェントが気づきやすくなります。",
  });
});

test("admin can select each SVG preset and claim returns it after a blank line", async () => {
  const ctx = fixture({ path, title, body, enabled: true });
  const admin = plugin.routes.admin.handler;
  const form = await admin({ input: null }, ctx);
  const select = form.blocks[0].fields.find((field) => field.action_id === "giftSvg");
  assert.equal(select.type, "select");
  assert.equal(select.initial_value, "none");
  assert.deepEqual(select.options, [
    { value: "none", label: "なし" },
    { value: "heart", label: "ハート" },
    { value: "star", label: "星" },
    { value: "flower", label: "花" },
    { value: "coffee", label: "コーヒーカップ" },
  ]);
  assert.deepEqual((await claim({}, ctx)).body, { kind: "text", value: body });

  for (const giftSvg of ["heart", "star", "flower", "coffee"]) {
    const saved = await admin({
      input: { type: "form_submit", action_id: "save", values: { path, title, body, enabled: true, giftSvg } },
    }, ctx);
    assert.equal(saved.toast.type, "success");
    assert.equal((await ctx.settings.get("gift")).giftSvg, giftSvg);
    const response = await claim({}, ctx);
    assert.equal(new Headers(response.headers).get("content-type"), "text/plain; charset=utf-8");
    assert.match(giftPresets[giftSvg].svg, /^<svg [^>]*viewBox="/);
    assert.deepEqual(response.body, { kind: "text", value: `${body}\n\n${giftPresets[giftSvg].svg}` });
    assert.deepEqual(await metadata({ page: { path } }, ctx), { kind: "jsonld", id: "agent-gift", graph: { name: title, url } });
  }
});

test("explicit none returns the same response as the default gift", async () => {
  assert.deepEqual(
    await claim({}, fixture({ path, title, body, enabled: true, giftSvg: "none" })),
    await claim({}, fixture()),
  );
});

test("admin rejects invalid giftSvg values without changing stored settings", async () => {
  const gift = { path, title, body, enabled: true, giftSvg: "heart" };
  const ctx = fixture(gift);
  for (const giftSvg of ["unknown", "__proto__", "<svg/>", null, 1]) {
    const result = await plugin.routes.admin.handler({
      input: { type: "form_submit", action_id: "save", values: { ...gift, giftSvg } },
    }, ctx);
    assert.equal(result.toast.type, "error");
    assert.deepEqual(await ctx.settings.get("gift"), gift);
  }
});
