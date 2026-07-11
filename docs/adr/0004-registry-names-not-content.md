# Analysis sees the names of existing notes, never their content

To let Proposals link existing worldbuilding, every analysis includes a
Registry: the names of established notes grouped by Category, plus the
names of Proposals awaiting review (marked provisional, so same-batch
Captures can link each other's entities). Names only — the AI never
reads another note's content, because the no-new-facts rule requires
every fact in a Proposal to be traceable to its Capture, and content
retrieval would let facts leak untraceably between notes. Mentions
resolve in precedence order: established note → proposed note →
Placeholder (an unresolved wikilink, allowed only for entities the
Capture itself names, using the Capture's own name) → when identity is
uncertain, no link and a development question. The vault needs no index
infrastructure: the Category folders are the Registry's source of
truth, and Obsidian treats unresolved links as placeholders, not
errors, so links to rejected or not-yet-created notes are markers of
future work rather than breakage.

## Considered Options

- Content retrieval (RAG) over existing notes: breaks no-new-facts
  traceability — rejected. Consistency-checking against existing notes
  would need its own output channel and is a separate future feature.
- Embedding/search index: redundant (the folder structure is already an
  exact, always-current index) and adds maintenance — rejected.
- No awareness (status quo ante): references to existing entities went
  unlinked and same-batch entities couldn't cross-link — rejected.
