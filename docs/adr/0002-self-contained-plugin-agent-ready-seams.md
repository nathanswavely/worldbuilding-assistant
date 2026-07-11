# Self-contained plugin with agent-ready seams

By 2026 Obsidian gained an official CLI, a plugin Keychain (secret storage), Bases with a plugin view API, and a large community MCP ecosystem — making "plugin as thin workflow layer, external agent as brain" a viable architecture. We chose to keep v2 a self-contained plugin that calls LLM providers directly (API keys in the official Keychain, never plaintext data.json), because it works for any Obsidian user without an agent, on mobile, and preserves custom/local-LLM support. The mitigation: per ADR-0001 the AI sits behind a single narrow interface (analyze Capture → structured Proposal), so an MCP/agent-backed analyzer can be added later as just another provider. We deliberately do not build a custom review UI; review happens on staged markdown files, optionally surfaced through a Bases view.

## Considered Options

- Plugin = workflow manager, external MCP agent = brain: zero API-client maintenance, smarter analysis, but excludes non-agent users — rejected as the default, kept open as a future provider.
- No plugin at all (skill driving the official Obsidian CLI): fastest, but no in-app UX — rejected.
