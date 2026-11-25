# SnowDesktop

A Snow Leopard inspired desktop, durable visual editor, protected frontend code workspace and operational tools. No LLM request is needed to view or manually edit the site.

~~~sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm run validate
pnpm dev
~~~

Requires Node 24 or newer. Authentication is not enabled by default in the local preview.
For local UI QA only, use node scripts/dev.mjs --editor-fixture. Never expose this fixture server publicly.

The live Sites project remains public. Editing requires the creator's verified identity or one of three individually approved team members. Operations, source exports and team management are owner-only.

See [editor documentation](docs/editor.md), [deployment and portability](docs/hosting-and-portability.md), and [maintenance procedure](docs/maintenance-runbook.md).
