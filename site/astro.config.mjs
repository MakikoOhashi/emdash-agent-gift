import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { d1, sandbox } from "@emdash-cms/cloudflare";
import agentGift from "agent-gift";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";

export default defineConfig({
  output: "server",
  adapter: cloudflare({ inspectorPort: false }),
  integrations: [
    react(),
    emdash({
      database: d1({ binding: "DB" }),
      sandboxed: [agentGift],
      sandboxRunner: sandbox(),
    }),
  ],
  devToolbar: { enabled: false },
});
