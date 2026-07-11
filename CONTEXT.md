# Worldbuilding Assistant

An Obsidian plugin that uses an LLM to non-creatively organize worldbuilding notes: it classifies raw ideas, proposes where they should be filed, and restructures them into templates with development questions — without inventing lore.

## Language

**Capture**:
A raw, unstructured note written by the creator containing one or more worldbuilding ideas. Any markdown file in the Inbox or Pending is a Capture — location is identity, no marker required, and its content is never modified by the plugin. Lives in the Inbox until analyzed, waits in Pending while its Proposals are in Staging, and moves to the Archive once every Proposal is resolved. A Capture yields zero or more Proposals: the AI may split a multi-idea Capture, or decline to classify it (the Capture stays in the Inbox marked needs-attention with the AI's reason).
_Avoid_: Quick note, unprocessed note, input note

**Classification**:
The stage that determines which Category a Capture belongs to.

**Filing**:
The stage that determines a Capture's destination folder, filename, and tags.

**Development**:
The stage that restructures a Capture's content into its Category's Template and adds development questions for gaps. Hard rule: no new facts — light-touch editing (grammar, clarity, reorganization) is allowed, but every fact in a Proposal must be traceable to the Capture. Gaps become questions, never answers.

**Inbox**:
The vault folder where the creator drops Captures. Frictionless by design: dropping a markdown file here is the only act of capture. The Inbox is the to-do list — a file here means "not yet analyzed."

**Pending**:
The vault folder where Captures wait, unmodified, while their Proposals are in Staging. Rejection returns a Capture from Pending to the Inbox; approval of its last unresolved Proposal archives it. A Proposal reflects its Capture as it was at analysis time — editing a Pending Capture makes the Proposal stale, and re-analysis is the remedy.
_Avoid_: Processing, in review, analyzed

**Archive**:
The vault folder (outside the Inbox) where Captures move once all their Proposals are resolved.
_Avoid_: Processed folder

**Proposal**:
The AI's suggested outcome for a Capture — a real markdown file in the Staging folder containing the fully-rendered candidate note plus frontmatter recording its Category and source Capture. Reviewed and edited in the Obsidian editor. Nothing reaches its final destination, and the Capture is never archived, until the Proposal is approved.

**Approval**:
The creator's act of accepting a Proposal: the Proposal moves to its Category's folder and the source Capture is archived. Rejection deletes the Proposal and returns the Capture from Pending to the Inbox.

**Staging**:
The vault folder where Proposals await review. The only folder the plugin writes to without creator action.

**Category**:
A creator-defined kind of worldbuilding entity (e.g. Character, Location, Item, Event, Faction, Concept). Each Category has exactly one Template and exactly one destination folder; the AI may only classify into existing Categories.

**Template**:
A markdown file defining the section structure for one Category. Owned by the creator; the plugin ships defaults but never overwrites edits.

**Registry**:
The names the AI may link during analysis: established notes grouped by Category, plus the names of Proposals awaiting review (marked provisional). Names only, never content — the Registry tells the AI what exists or is proposed; only the Capture tells it what's true.
_Avoid_: Dictionary, index, memory, roster

**Placeholder**:
A wikilink in a Proposal to an entity that has no note yet — Obsidian's unresolved link, marking worldbuilding that should exist someday. The AI may create one only for an entity the Capture itself names, using the Capture's own name for it. Gaps become questions; named references become Placeholders; uncertain identity becomes a question, never a link.
_Avoid_: Dangling link, broken link

## Flagged ambiguities

- "Process" in v1 meant the entire end-to-end pipeline including the write. In v2 the pipeline pauses at the Proposal; prefer naming the specific stage (Classification, Filing, Development) or "review" for the human step.
- A Capture that is *about* an existing entity (new facts for a note that already exists) has no designed flow yet: analysis proposes a new note and may link the existing one, and the overlap is caught at review. Merging or updating existing notes is deliberately undesigned — do not improvise it.

## Example dialogue

> **Dev:** So when a Capture is processed, the file gets moved?
> **Expert:** Analysis moves it to Pending — content untouched, just relocated so the Inbox stays a clean to-do list. Nothing reaches its final destination until the creator approves the Proposal; approval files the organized note and archives the Capture, while rejection deletes the Proposal and puts the Capture back in the Inbox.
> **Dev:** And if the AI thinks a Capture is a Character but the creator disagrees?
> **Expert:** The Proposal is editable at review — the creator can change the Category, which re-runs Development against the right Template.
> **Dev:** What if a capture mentions a character who already has a note?
> **Expert:** The Registry lets analysis link the mention by name — but the AI never sees the existing note's content, so no facts can leak across notes. If the capture names something with no note at all, the link becomes a Placeholder; if the AI can't tell whether two names are the same entity, that's a development question, not a link.
