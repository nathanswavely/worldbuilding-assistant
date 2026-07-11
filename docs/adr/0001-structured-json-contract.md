# AI returns schema-validated JSON; the plugin owns all file paths

v1 had the LLM return markdown prose, scraped with regexes, and let it choose destination folders — formatting drift caused silent filing failures and the AI could invent folders anywhere in the vault. v2's AI contract is structured JSON validated against a schema (provider tool-use/structured output where available, JSON-mode fallback for custom endpoints): the AI selects a Category from a closed enum plus filename slug, tags, and developed sections. The plugin deterministically derives the destination path from a Category → folder mapping. The AI decides meaning; the plugin decides mechanics.

## Considered Options

- Prose + defensive parsing: most tolerant of weak local models, but fundamentally fragile — rejected.
- JSON but AI picks paths: fixes parsing, keeps unbounded folder creation — rejected.
