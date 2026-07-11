# Worldbuilding Assistant — guide for coding sessions

Read [CONTEXT.md](CONTEXT.md) and [docs/adr/](docs/adr/) first — they are
authoritative. The domain language (Capture, Proposal, Staging, Category,
Template, Approval) and the two ADRs are settled decisions; use those terms
exactly and do not re-litigate them.

## The hard rule

**No new facts.** Development output may light-touch edit (grammar, clarity,
reorganization), but every fact in a Proposal must be traceable to the
Capture. Gaps become development questions, never answers. This rule lives
verbatim in `NO_NEW_FACTS_RULE` (src/core/prompt.ts) and a test asserts the
system prompt carries it — keep both intact.

## Architecture: core/adapter split

- `src/core/` — pure domain logic. **Never import `obsidian` here.** Prompt
  building, response-schema validation, filing-path derivation, template
  rendering, proposal frontmatter. Fully unit-tested (`*.test.ts` colocated).
- `src/providers/` — Analyzer implementations. Also obsidian-free: HTTP is
  injected (`HttpPost`), API-key access is injected. The AI contract is one
  narrow interface: `Analyzer.analyze(capture, context) → ProposalDraft`
  (ADR-0002) — new providers (OpenAI-compatible, MCP/agent) implement it and
  get wired in `main.ts#buildAnalyzer`.
- `src/adapters/` — Obsidian-facing: vault I/O, settings UI, commands,
  secret storage. Thin; no domain decisions.
- The AI never picks a file path (ADR-0001): it picks a Category from a
  closed enum; `src/core/filing.ts` derives every path deterministically.

## Rules

- API keys go through `app.secretStorage` (src/adapters/secrets.ts) — never
  into settings/data.json. Secret storage is **per-vault**: each vault needs
  its own one-time key entry via the settings picker; secrets created in one
  vault are not visible from another.
- Small files, one concern each. No god files.
- Tests: `npm test` (vitest). Mock the API client; no network in tests.
- Typecheck: `npm run typecheck`. Build: `npm run build`.
- Dev install into the live test vault: `npm run dev:install` (copies
  main.js + manifest.json to `C:\Users\natha\Obsidian\plugin-test\...`).
- Versioning: `npm version patch|minor|major` keeps manifest.json and
  versions.json in sync via scripts/version-bump.mjs.
