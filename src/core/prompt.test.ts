import { describe, expect, it } from "vitest";
import { buildSystemPrompt, buildUserPrompt, NO_NEW_FACTS_RULE } from "./prompt";
import type { AnalysisContext, Capture } from "./types";

const CAPTURE: Capture = {
  path: "Inbox/dragon rider idea.md",
  content: "A woman named Mara rides dragons over the northern peaks.",
};

const CONTEXT: AnalysisContext = {
  categories: [
    { name: "Character", folder: "World/Characters", templatePath: "Templates/Character.md" },
    { name: "Location", folder: "World/Locations", templatePath: "Templates/Location.md" },
  ],
  templates: {
    Character: "## Overview\n\n## Appearance\n",
    Location: "## Overview\n\n## Geography\n",
  },
};

describe("buildSystemPrompt", () => {
  it("contains the hard no-new-facts rule verbatim", () => {
    expect(buildSystemPrompt()).toContain(NO_NEW_FACTS_RULE);
  });

  it("states that gaps become questions, never answers", () => {
    expect(NO_NEW_FACTS_RULE.toLowerCase()).toContain("no new facts");
    expect(NO_NEW_FACTS_RULE.toLowerCase()).toContain("never");
  });

  it("instructs the AI to pick only from the provided categories", () => {
    expect(buildSystemPrompt().toLowerCase()).toContain("categor");
  });
});

describe("buildUserPrompt", () => {
  const prompt = buildUserPrompt(CAPTURE, CONTEXT);

  it("embeds the capture content", () => {
    expect(prompt).toContain(CAPTURE.content);
  });

  it("lists every category by name", () => {
    expect(prompt).toContain("Character");
    expect(prompt).toContain("Location");
  });

  it("embeds each category's template", () => {
    expect(prompt).toContain("## Appearance");
    expect(prompt).toContain("## Geography");
  });

  it("never mentions destination folders (the AI must not see paths)", () => {
    expect(prompt).not.toContain("World/Characters");
    expect(prompt).not.toContain("World/Locations");
  });
});
