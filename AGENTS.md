<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Git & Production Deployment Workflow

- **"Deploy" means full release to Production:** When the user asks to **deploy**, execute all of the following steps in order:
  1. Run full verification (`npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm test }; if ($LASTEXITCODE -eq 0) { npm run build }`) and wait for all checks to pass before pushing.
  2. If `src/lib/db/schema.ts` has Postgres table/column DDL changes, push the Drizzle schema to Neon (`npm run db:push`) before pushing code (never blindly passing `--force`).
  3. Commit any uncommitted changes to `dev` (with a clear Conventional Commit message) and push `dev` to `origin/dev`.
  4. Fast-forward merge `dev` into `main`, push `main` to `origin/main` (which triggers Vercel Production deployment to `https://timescape.gideonsoftware.com`), and switch back to `dev`.
  5. Confirm the Vercel Production deployment completes cleanly (`READY`).
- **Respond before blocking on final verification:** After completing code edits on normal development turns (not deploying to Production), start the final verification command (`npm run typecheck; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm test }; if ($LASTEXITCODE -eq 0) { npm run build }`) as a background task and **immediately deliver the response to the user** so they aren't waiting. Post a brief confirmation when the background task finishes (or fix any issue it surfaces). *Exception:* When deploying or pushing to `main`, always wait for verification to pass before pushing.

## Response & Preview Conventions

- **Answer questions first:** When the user asks questions alongside change requests, answer their questions *before* summarizing code changes.
- **Clean preview links:** Format local preview links as clickable Markdown titles (e.g., `[Timescape studio](http://localhost:3001/)`) rather than displaying bare URLs.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
