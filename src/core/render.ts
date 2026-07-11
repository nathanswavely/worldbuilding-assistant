/**
 * Renders a schema-validated ProposalDraft into the markdown document that
 * is staged for review: proposal frontmatter, the developed sections, and
 * a Development Questions section for the gaps.
 */
import { serializeProposalNote } from "./frontmatter";
import type { ProposalDraft } from "./types";

export const DEVELOPMENT_QUESTIONS_HEADING = "Development Questions";

export function renderProposal(draft: ProposalDraft, sourceCapturePath: string): string {
  const parts: string[] = [];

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
