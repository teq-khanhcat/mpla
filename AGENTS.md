# AGENTS.md

A group outing planner. Next.js (App Router), TypeScript, Postgres, Gemini API, Leaflet.

## Read before working
- `docs/spec.md`: scope and rules
- `docs/user-flow.md`: flows and error cases
- `docs/architecture.md`: data model, API, split between code and model

## Commands
(Update after the project is initialized.)
- Run: `npm run dev`
- Test: `npm test`
- Check: `npm run lint` and `npx tsc --noEmit`

## How to work
1. Propose a short plan and wait for approval before changing code.
2. Do one small task at a time, and don't edit files outside its scope.
3. Write tests for filtering, cost calculation, opening hours and permissions.
4. Run tests and checks before reporting done. Report failures clearly, never hide them.
5. If a request is ambiguous or conflicts with the docs, ask.

## Code conventions
- TypeScript strict, no `any`.
- Validate API input and model output with Zod.
- Business logic lives in `src/lib/`, not in components.
- Call the model only through one module: `src/lib/model.ts`.
- Read places only through `src/lib/places.ts`.

## Never
- Put API keys, tokens or passwords in code or logs.
- Return another member's budget to the client.
- Send member names or individual budgets in a prompt.
- Add places yourself or make up place data.
- Edit a test just to make it pass.
- Add libraries or change the schema without approval.
- Use paid services.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
