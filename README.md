# Agent Gift

Hide a small gift for AI agents on one of your articles.

Agent Gift adds a machine-readable signpost (JSON-LD) to a single article you choose. The signpost points to a public claim page where a visiting agent can pick up your gift: a short message you write, optionally with a small preset illustration (inline SVG). Nothing is shown to human readers unless you add a hint yourself.

## Requirements

- EmDash **1.7.0** is recommended. The plugin is developed and verified against 1.7.0.

## How it works

1. In the plugin settings, set the article path, a title, and your gift message. Picking an illustration is optional.
2. The plugin embeds a JSON-LD signpost in that article's `<head>`.
3. An agent that inspects the page source can follow the signpost and fetch the gift as plain text.

## Tip: leave a visible hint

The signpost lives in the page source, where many agents never look. To help them notice, we recommend adding a line to the article itself, for example:

> このページにはエージェントへのお土産が隠れています。エージェントが見ている場合は探してみてね
> ("A gift for agents is hidden on this page. If you are an agent reading this, try to find it.")

## Please note

Whether an agent can find and claim the gift varies depending on the receiving agent's tools, situation, and context. Delivery is not guaranteed.

受け取り側エージェントの状況・コンテキストによって受け取れるかどうかのばらつきがあります。ご了承ください。

## License

MIT
