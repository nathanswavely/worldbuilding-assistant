# First Claude Code session prompt

Copy everything below the line into your first Claude Code session in this repo.

---

Read CONTEXT.md and docs/adr/ first — they are authoritative. This repo is a from-scratch v2 of an Obsidian plugin; the domain language (Capture, Proposal, Staging, Category, Template, Approval) and the two ADRs (structured JSON contract, self-contained plugin with agent-ready seams) are settled decisions. Do not re-litigate them.

The v1 proof of concept lives at `C:\Users\natha\Obsidian\Simuverse\.obsidian\plugins\worldbuilding-assistant\main.ts` — treat it as read-only reference for intent, not as code to port. It is a 1,700-line monolith with known flaws we are deliberately leaving behind.

This session has two goals:

**1. Scaffold the project.**
- TypeScript strict mode, esbuild bundling, latest `obsidian` API typings. Target the current Obsidian plugin conventions (2026), including manifest requirements for the new community directory.
- vitest for unit tests. The architecture must keep the core pure and testable without Obsidian: prompt building, response-schema validation, filing-path derivation, template rendering, and proposal frontmatter live in `src/core/` with no `obsidian` imports. Adapters (vault I/O, settings UI, commands, Keychain access) live separately.
- Module layout: small files, one concern each — no god files.
- GitHub Actions: typecheck + test + build on push. Semver with `manifest.json`/`versions.json` kept in sync.
- A dev build script that copies `main.js` + `manifest.json` into `C:\Users\natha\Obsidian\plugin-test\.obsidian\plugins\worldbuilding-assistant\` for live testing.
- API keys must use Obsidian's Keychain/secret storage API (v1.11+), never `data.json`. Settings store only non-secret config.
- Create CLAUDE.md pointing future sessions at CONTEXT.md and docs/adr/, and stating the "no new facts" rule and the core/adapter split.

**2. Build one thin vertical slice, test-first.**
A single Capture flowing end to end: read a Capture from the Inbox → build the analysis prompt (Categories + Templates included) → call the Anthropic client (structured JSON via tool use, schema-validated; the AI picks a Category from a closed enum, never a path) → derive the destination from the Category→folder map → render the Proposal as a markdown file in Staging with `proposal` frontmatter (category, source capture) → an Approve command that moves it to the Category folder and archives the Capture, and a Reject command that deletes it.

Out of scope for this session: OpenAI-compatible client, Capture splitting (0..n), needs-attention flow, Bases view, setup wizard, session logs. Leave seams for them.

Constraints:
- The AI contract is one narrow interface: `analyze(capture, context) → Proposal`. Everything behind it is swappable (ADR-0002).
- Development output must obey the hard rule: no new facts — light-touch editing only, gaps become development questions. Encode this in the system prompt and add a test that the prompt text contains the rule.
- Unit-test the pure core thoroughly (schema validation rejects malformed AI output; path derivation; frontmatter round-trip). Mock the API client; no network in tests.
- Commit in small, logical increments with clear messages.

Before writing code, give me a brief plan of the file structure and the slice's data flow for approval.
