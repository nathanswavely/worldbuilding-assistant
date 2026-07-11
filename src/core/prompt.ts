/**
 * Builds the analysis prompts. The AI performs Classification (pick a
 * Category), Filing metadata (title, tags), and Development (restructure
 * into the Template) in one shot, returning structured JSON (ADR-0001).
 *
 * The prompt is split into a context part (categories, templates,
 * established Registry — stable across a batch run, cacheable) and a
 * capture part (proposed Registry names + the Capture — changes every
 * request). Providers send them as separate blocks so the stable prefix
 * can carry a prompt-cache breakpoint.
 */
import type { AnalysisContext, Capture, Registry } from "./types";

/**
 * The hard rule from CONTEXT.md. Kept as an exported constant so a test
 * can assert the prompt carries it verbatim.
 */
export const NO_NEW_FACTS_RULE =
  "HARD RULE — no new facts: every fact in your output must be traceable to the capture. " +
  "Light-touch editing (grammar, clarity, reorganization) is allowed, but you must never " +
  "invent names, numbers, events, relationships, or any other lore. Where the capture " +
  "leaves a gap, write a development question — never an answer.";

/**
 * The linking rules from ADR-0004: Registry names may be linked, never
 * treated as knowledge; capture-named entities become Placeholders;
 * uncertain identity becomes a question.
 */
export const LINKING_RULES = [
  "LINKING RULES — apply these to every proper name in the capture:",
  "1. If the name matches an established or proposed registry entry, write it as a " +
    "wikilink using the registry's exact name: [[Name]].",
  "2. If the capture coins a proper name that matches no registry entry — a person, " +
    "place, thing, group, or event the creator has named — link it anyway, verbatim: " +
    "[[Name]]. These unresolved links are wanted; they mark notes that should exist " +
    "someday.",
  "3. Generic descriptions ('the valley towns', 'an old battle') are not names — " +
    "leave them unlinked.",
  "4. If you cannot tell whether a mention is the same entity as a registry entry, " +
    "do not link it; raise the identity as a development question instead.",
  "5. You know only the registry's names, never the contents of those notes — do not " +
    "state anything about them beyond what the capture says.",
  "Every proper name the capture introduces must end up wikilinked or raised as a " +
    "development question — never left bare.",
].join("\n");

export function buildSystemPrompt(): string {
  return [
    "You are a filing assistant for a fiction writer's worldbuilding vault. " +
      "You organize raw notes; you are not a co-author.",
    "",
    "Given one captured note, you will:",
    "1. Classify it into exactly one of the provided categories. " +
      "Choose only from that list; there are no other categories.",
    "2. Propose a short descriptive title and a few tags.",
    "3. Restructure the note's content into the category's template sections. " +
      "Keep every section heading from the template, in order. Leave a section's " +
      "content empty if the capture says nothing about it.",
    "4. List development questions for the gaps the capture leaves open.",
    "",
    LINKING_RULES,
    "",
    NO_NEW_FACTS_RULE,
  ].join("\n");
}

/**
 * The stable part of the user prompt: categories, templates, and the
 * established Registry. Identical across a batch run — cacheable.
 */
export function buildContextPrompt(context: AnalysisContext): string {
  const categoryBlocks = context.categories.map((category) => {
    const template = context.templates[category.name] ?? "";
    return [
      `### ${category.name}`,
      "Template:",
      "```markdown",
      template.trim(),
      "```",
    ].join("\n");
  });

  const parts = ["## Available categories", "", categoryBlocks.join("\n\n")];

  const established = renderEstablished(context.registry);
  if (established !== "") {
    parts.push("", "## Registry — established notes", "", established);
  }

  return parts.join("\n");
}

/**
 * The volatile part of the user prompt: proposed Registry names (they
 * grow as a batch stages Proposals) and the Capture itself.
 */
export function buildCapturePrompt(capture: Capture, context: AnalysisContext): string {
  const parts: string[] = [];

  if (context.registry.proposed.length > 0) {
    parts.push(
      "## Registry — proposed notes (awaiting review, provisional)",
      "",
      context.registry.proposed.map((name) => `- [[${name}]]`).join("\n"),
      "",
    );
  }

  parts.push(
    "## Captured note",
    "",
    "```markdown",
    capture.content.trim(),
    "```",
    "",
    "Apply the linking rules to every proper name in the capture above.",
  );
  return parts.join("\n");
}

function renderEstablished(registry: Registry): string {
  const sections: string[] = [];
  for (const [categoryName, names] of Object.entries(registry.established)) {
    if (names.length === 0) continue;
    sections.push(`### ${categoryName}\n${names.map((name) => `- [[${name}]]`).join("\n")}`);
  }
  return sections.join("\n\n");
}
