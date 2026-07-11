/**
 * Renders a schema-validated ProposalDraft into the markdown document that
 * is staged for review: proposal frontmatter, the developed sections, and
 * a Development Questions section for the gaps.
 */
import { serializeProposalNote } from "./frontmatter";
import type { ProposalDraft } from "./types";

export const DEVELOPMENT_QUESTIONS_HEADING = "Development Questions";

/**
 * One-click review affordances embedded in the staged document itself —
 * obsidian:// links act on the file they're clicked in. Removed at
 * approval alongside the workflow frontmatter.
 */
export const REVIEW_ACTIONS_LINE =
  "**Review:** [Approve](obsidian://worldbuilding-assistant?do=approve) · " +
  "[Reject](obsidian://worldbuilding-assistant?do=reject) · " +
  "[Skip](obsidian://worldbuilding-assistant?do=next)";

const REVIEW_ACTIONS_PREFIX = "**Review:** [Approve](obsidian://";

export function renderProposal(draft: ProposalDraft, sourceCapturePath: string): string {
  const parts: string[] = [REVIEW_ACTIONS_LINE];

  for (const section of draft.sections) {
    const content = section.content.trim();
    parts.push(content === "" ? `## ${section.heading}` : `## ${section.heading}\n\n${content}`);
  }

  if (draft.developmentQuestions.length > 0) {
    const bullets = draft.developmentQuestions.map((q) => `- ${q}`).join("\n");
    parts.push(`## ${DEVELOPMENT_QUESTIONS_HEADING}\n\n${bullets}`);
  }

  const body = parts.join("\n\n") + "\n";
  return serializeProposalNote(
    { category: draft.category, source: sourceCapturePath, tags: draft.tags },
    body,
  );
}

/** Removes the review-actions line (and its trailing blank) from an approved Proposal. */
export function stripReviewActions(document: string): string {
  const lines = document.split("\n");
  const index = lines.findIndex((line) => line.startsWith(REVIEW_ACTIONS_PREFIX));
  if (index === -1) return document;
  lines.splice(index, lines[index + 1]?.trim() === "" ? 2 : 1);
  return lines.join("\n");
}
