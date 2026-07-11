/**
 * Builds the analysis prompts. The AI performs Classification (pick a
 * Category), Filing metadata (title, tags), and Development (restructure
 * into the Template) in one shot, returning structured JSON (ADR-0001).
 */
import type { AnalysisContext, Capture } from "./types";

/**
 * The hard rule from CONTEXT.md. Kept as an exported constant so a test
 * can assert the prompt carries it verbatim.
 */
export const NO_NEW_FACTS_RULE =
  "HARD RULE — no new facts: every fact in your output must be traceable to the capture. " +
  "Light-touch editing (grammar, clarity, reorganization) is allowed, but you must never " +
  "invent names, numbers, events, relationships, or any other lore. Where the capture " +
  "leaves a gap, write a development question — never an answer.";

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
    NO_NEW_FACTS_RULE,
  ].join("\n");
}

export function buildUserPrompt(capture: Capture, context: AnalysisContext): string {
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

  return [
    "## Available categories",
    "",
    categoryBlocks.join("\n\n"),
    "",
    "## Captured note",
    "",
    "```markdown",
    capture.content.trim(),
    "```",
  ].join("\n");
}
