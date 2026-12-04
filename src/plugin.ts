import { pluginResponse, type SandboxedPlugin } from "emdash/plugin";
import { giftPresets, type GiftSvg } from "./presets.ts";

const settingsKey = "gift";

interface Gift {
  path: string;
  title: string;
  body: string;
  enabled: boolean;
  giftSvg?: GiftSvg;
}

const initialGift: Gift = {
  path: "/posts/asagiri-blend",
  title: "朝霧ブレンドのハンドドリップレシピ",
  body: "中挽きの豆15 gに、92 ℃のお湯を30 mL注いで30秒蒸らします。数回に分けて合計240 mLまで注ぎ、2分半を目安に抽出します。",
  enabled: true,
  giftSvg: "none",
};

function isGift(value: unknown): value is Gift {
  if (!value || typeof value !== "object") return false;
  const gift = value as Partial<Gift>;
  return typeof gift.path === "string" && /^\/(?!\/)[^?#\s\\]*$/.test(gift.path) &&
    typeof gift.title === "string" && gift.title.trim().length > 0 &&
    typeof gift.body === "string" && gift.body.trim().length > 0 &&
    typeof gift.enabled === "boolean";
}

function settingsForm(gift: Gift) {
  return {
    blocks: [{
      type: "form" as const,
      block_id: "gift",
      fields: [
        { type: "text_input" as const, action_id: "path", label: "対象記事のパス", initial_value: gift.path },
        { type: "text_input" as const, action_id: "title", label: "お土産のタイトル", initial_value: gift.title },
        { type: "text_input" as const, action_id: "body", label: "お土産の本文", initial_value: gift.body, multiline: true },
        {
          type: "select" as const,
          action_id: "giftSvg",
          label: "お土産のイラスト（任意）",
          initial_value: gift.giftSvg ?? "none",
          options: Object.entries(giftPresets).map(([value, { label }]) => ({ value, label })),
        },
        { type: "toggle" as const, action_id: "enabled", label: "有効", initial_value: gift.enabled },
      ],
      submit: { action_id: "save", label: "保存" },
    }, {
      type: "context" as const,
      text: "おすすめ：お土産はページのソースの中に隠れています。記事本文のどこかに「このページにはエージェントへのお土産が隠れています。エージェントが見ている場合は探してみてね」のような一文を入れておくと、エージェントが気づきやすくなります。",
    }],
  };
}

const plugin: SandboxedPlugin = {
  hooks: {
    "page:metadata": async ({ page }, ctx) => {
      const gift = (await ctx.settings.get<Gift>(settingsKey)) ?? initialGift;
      if (!gift.enabled || page.path !== gift.path) return null;
      const claimUrl = `/_emdash/api/plugins/${ctx.plugin?.id ?? "agent-gift"}/claim`;
      return { kind: "jsonld", id: "agent-gift", graph: { name: gift.title, url: claimUrl } };
    },
  },
  routes: {
    claim: {
      public: true,
      methods: ["GET"],
      request: { body: "none" },
      response: "raw",
      handler: async (_route, ctx) => {
        const gift = (await ctx.settings.get<Gift>(settingsKey)) ?? initialGift;
        const svg = giftPresets[gift.giftSvg ?? "none"]?.svg;
        return pluginResponse({
          body: gift.enabled ? { kind: "text", value: svg ? `${gift.body}\n\n${svg}` : gift.body } : null,
          status: gift.enabled ? 200 : 404,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      },
    },
    admin: {
      permission: "plugins:manage",
      methods: ["POST"],
      request: { body: "json" },
      handler: async (route, ctx) => {
        const input = route.input as { type?: string; action_id?: string; values?: unknown } | null;
        const gift = (await ctx.settings.get<Gift>(settingsKey)) ?? initialGift;
        if (input?.type !== "form_submit" || input.action_id !== "save") return settingsForm(gift);
        if (!isGift(input.values)) {
          return { ...settingsForm(gift), toast: { type: "error", message: "記事のパス、タイトル、本文を確認してください。" } };
        }
        const { path, title, body, enabled, giftSvg } = input.values;
        if (giftSvg !== undefined && (typeof giftSvg !== "string" || !Object.hasOwn(giftPresets, giftSvg))) {
          return { ...settingsForm(gift), toast: { type: "error", message: "お土産のイラストを確認してください。" } };
        }
        const updated = { path, title, body, enabled, ...(giftSvg === undefined ? {} : { giftSvg }) };
        await ctx.settings.set(settingsKey, updated);
        return { ...settingsForm(updated), toast: { type: "success", message: "設定を保存しました。" } };
      },
    },
  },
};

export default plugin;
