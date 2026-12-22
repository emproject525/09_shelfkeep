<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project docs (SSOT)

`docs/` is the single source of truth for this project. Read `docs/README.md` first, then the doc that owns the topic you are changing.

- Behavior changes must update the owning doc in the same commit (`docs/README.md` → 갱신 규칙).
- Do not add content-collection features (crawling, automated capture, DRM/protection bypass). See `docs/product.md` and `docs/decisions.md` ADR-001.
- Before committing: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (hooks enforce the first three).
