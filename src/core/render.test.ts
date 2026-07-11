import { describe, expect, it } from "vitest";
import { parseProposalNote } from "./frontmatter";
import { renderProposal, REVIEW_ACTIONS_LINE, stripReviewActions } from "./render";
import type { ProposalDraft } from "./types";

const DRAFT: ProposalDraft = {
  category: "Character",
  title: "Mara the Dragon Rider",
  tags: ["character", "dragons"],
  sections: [
    { heading: "Overview", content: "Mara rides dragons over the northern peaks." },
    { heading: "Appearance", content: "" },
  ],
  developmentQuestions: ["How old is Mara?", "Where was she born?"],
};

const SOURCE = "Inbox/dragon rider idea.md";

describe("renderProposal", () => {
  it("produces a parseable Proposal with the right frontmatter", () => {
    const parsed = parseProposalNote(renderProposal(DRAFT, SOURCE));
    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter).toEqual({
      category: "Character",
      source: SOURCE,
      tags: ["character", "dragons"],
    });
  });

  it("renders each section as an H2 with its content", () => {
    const doc = renderProposal(DRAFT, SOURCE);
    expect(doc).toContain("## Overview\n\nMara rides dragons over the northern peaks.");
    expect(doc).toContain("## Appearance");
  });

  it("renders development questions as a final section of bullets", () => {
    const doc = renderProposal(DRAFT, SOURCE);
    const questionsIndex = doc.indexOf("## Development Questions");
    expect(questionsIndex).toBeGreaterThan(doc.indexOf("## Appearance"));
    expect(doc).toContain("- How old is Mara?");
    expect(doc).toContain("- Where was she born?");
  });

  it("omits the Development Questions section when there are none", () => {
    const doc = renderProposal({ ...DRAFT, developmentQuestions: [] }, SOURCE);
    expect(doc).not.toContain("## Development Questions");
  });

  it("ends with a single trailing newline", () => {
    expect(renderProposal(DRAFT, SOURCE)).toMatch(/[^\n]\n$/);
  });

  it("starts the body with the review-actions line", () => {
    const parsed = parseProposalNote(renderProposal(DRAFT, SOURCE));
    expect(parsed!.body.startsWith(REVIEW_ACTIONS_LINE)).toBe(true);
  });
});

describe("stripReviewActions", () => {
  it("removes the actions line and its trailing blank from a rendered proposal", () => {
    const stripped = stripReviewActions(renderProposal(DRAFT, SOURCE));
    expect(stripped).not.toContain("obsidian://worldbuilding-assistant");
    expect(parseProposalNote(stripped)!.body.startsWith("## Overview")).toBe(true);
  });

  it("leaves documents without an actions line untouched", () => {
    expect(stripReviewActions("## Overview\n\nText.\n")).toBe("## Overview\n\nText.\n");
  });
});
