import { describe, expect, it } from "vitest";
import { buildProposalInputSchema, validateProposalDraft } from "./schema";

const CATEGORY_NAMES = ["Character", "Location"];

const VALID = {
  category: "Character",
  title: "Mara the Dragon Rider",
  tags: ["character"],
  sections: [{ heading: "Overview", content: "Mara rides dragons." }],
  developmentQuestions: ["How old is Mara?"],
};

describe("buildProposalInputSchema", () => {
  it("declares category as a closed enum of the configured names", () => {
    const schema = buildProposalInputSchema(CATEGORY_NAMES) as {
      properties: { category: { enum: string[] } };
      required: string[];
    };
    expect(schema.properties.category.enum).toEqual(CATEGORY_NAMES);
    expect(schema.required).toEqual(
      expect.arrayContaining(["category", "title", "tags", "sections", "developmentQuestions"]),
    );
  });

  it("exposes no path or folder fields anywhere", () => {
    const text = JSON.stringify(buildProposalInputSchema(CATEGORY_NAMES)).toLowerCase();
    expect(text).not.toContain("path");
    expect(text).not.toContain("folder");
  });
});

describe("validateProposalDraft", () => {
  it("accepts a valid draft and returns it typed", () => {
    const result = validateProposalDraft(VALID, CATEGORY_NAMES);
    expect(result).toEqual({ ok: true, draft: VALID });
  });

  it("rejects a category outside the enum", () => {
    const result = validateProposalDraft({ ...VALID, category: "Spaceship" }, CATEGORY_NAMES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join()).toContain("category");
  });

  it("rejects non-object values", () => {
    expect(validateProposalDraft(null, CATEGORY_NAMES).ok).toBe(false);
    expect(validateProposalDraft("json string", CATEGORY_NAMES).ok).toBe(false);
    expect(validateProposalDraft(42, CATEGORY_NAMES).ok).toBe(false);
  });

  it("rejects a missing required field", () => {
    const { title: _title, ...missingTitle } = VALID;
    const result = validateProposalDraft(missingTitle, CATEGORY_NAMES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join()).toContain("title");
  });

  it("rejects an empty title", () => {
    expect(validateProposalDraft({ ...VALID, title: "  " }, CATEGORY_NAMES).ok).toBe(false);
  });

  it("rejects wrongly-typed fields", () => {
    expect(validateProposalDraft({ ...VALID, tags: "character" }, CATEGORY_NAMES).ok).toBe(false);
    expect(validateProposalDraft({ ...VALID, tags: [1, 2] }, CATEGORY_NAMES).ok).toBe(false);
    expect(
      validateProposalDraft({ ...VALID, developmentQuestions: [null] }, CATEGORY_NAMES).ok,
    ).toBe(false);
  });

  it("rejects malformed section items", () => {
    const noHeading = { ...VALID, sections: [{ content: "x" }] };
    const badContent = { ...VALID, sections: [{ heading: "Overview", content: 7 }] };
    expect(validateProposalDraft(noHeading, CATEGORY_NAMES).ok).toBe(false);
    expect(validateProposalDraft(badContent, CATEGORY_NAMES).ok).toBe(false);
  });

  it("rejects an empty sections list", () => {
    expect(validateProposalDraft({ ...VALID, sections: [] }, CATEGORY_NAMES).ok).toBe(false);
  });

  it("collects multiple errors at once", () => {
    const result = validateProposalDraft({ category: "Nope", tags: 3 }, CATEGORY_NAMES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.length).toBeGreaterThan(2);
  });
});
