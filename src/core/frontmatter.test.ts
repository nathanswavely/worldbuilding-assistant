import { describe, expect, it } from "vitest";
import {
  parseProposalNote,
  serializeProposalNote,
  stripProposalKeys,
  type ProposalFrontmatter,
} from "./frontmatter";

const FM: ProposalFrontmatter = {
  category: "Character",
  source: "Inbox/dragon rider idea.md",
  tags: ["character", "dragons"],
};

const BODY = "## Overview\nMara rides dragons.\n\n## Development Questions\n- What is her age?\n";

describe("serializeProposalNote / parseProposalNote round-trip", () => {
  it("survives a full round-trip unchanged", () => {
    const doc = serializeProposalNote(FM, BODY);
    const parsed = parseProposalNote(doc);
    expect(parsed).not.toBeNull();
    expect(parsed!.frontmatter).toEqual(FM);
    expect(parsed!.body).toBe(BODY);
  });

  it("round-trips values containing YAML-hostile characters", () => {
    const fm: ProposalFrontmatter = {
      category: "Character",
      source: 'Inbox/idea: the "best" one.md',
      tags: [],
    };
    const parsed = parseProposalNote(serializeProposalNote(fm, ""));
    expect(parsed!.frontmatter.source).toBe('Inbox/idea: the "best" one.md');
  });

  it("round-trips an empty tag list", () => {
    const parsed = parseProposalNote(serializeProposalNote({ ...FM, tags: [] }, BODY));
    expect(parsed!.frontmatter.tags).toEqual([]);
  });
});

describe("parseProposalNote forgiveness (creators hand-edit staged files)", () => {
  it("accepts unquoted values", () => {
    const doc = `---
wba-category: Location
wba-source: Inbox/idea.md
tags:
  - place
---
Body here.
`;
    const parsed = parseProposalNote(doc);
    expect(parsed!.frontmatter.category).toBe("Location");
    expect(parsed!.frontmatter.source).toBe("Inbox/idea.md");
    expect(parsed!.frontmatter.tags).toEqual(["place"]);
  });

  it("accepts an inline tag list", () => {
    const doc = `---
wba-category: Location
wba-source: Inbox/idea.md
tags: [place, mountains]
---
`;
    expect(parseProposalNote(doc)!.frontmatter.tags).toEqual(["place", "mountains"]);
  });

  it("accepts single-quoted values", () => {
    const doc = `---
wba-category: 'Location'
wba-source: 'Inbox/idea.md'
tags: []
---
`;
    expect(parseProposalNote(doc)!.frontmatter.category).toBe("Location");
  });

  it("treats a missing tags key as an empty list", () => {
    const doc = `---
wba-category: Location
wba-source: Inbox/idea.md
---
`;
    expect(parseProposalNote(doc)!.frontmatter.tags).toEqual([]);
  });
});

describe("parseProposalNote rejection", () => {
  it("returns null for a document without frontmatter", () => {
    expect(parseProposalNote("Just a note.\n")).toBeNull();
  });

  it("returns null when wba-category is missing", () => {
    expect(parseProposalNote("---\nwba-source: Inbox/x.md\n---\n")).toBeNull();
  });

  it("returns null when wba-source is missing", () => {
    expect(parseProposalNote("---\nwba-category: Character\n---\n")).toBeNull();
  });
});

describe("stripProposalKeys", () => {
  it("removes wba-* keys but keeps the rest of the frontmatter and body", () => {
    const doc = serializeProposalNote(FM, BODY);
    const stripped = stripProposalKeys(doc);
    expect(stripped).not.toContain("wba-category");
    expect(stripped).not.toContain("wba-source");
    expect(stripped).toContain("tags:");
    expect(stripped).toContain("## Overview");
  });

  it("drops the frontmatter block entirely if nothing else is in it", () => {
    const doc = "---\nwba-category: Character\nwba-source: Inbox/x.md\n---\nBody.\n";
    expect(stripProposalKeys(doc)).toBe("Body.\n");
  });

  it("leaves a document without frontmatter untouched", () => {
    expect(stripProposalKeys("Plain body.\n")).toBe("Plain body.\n");
  });
});
