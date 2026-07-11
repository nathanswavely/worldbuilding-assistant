import { describe, expect, it } from "vitest";
import {
  buildCapturePrompt,
  buildContextPrompt,
  buildSystemPrompt,
  LINKING_RULES,
  NO_NEW_FACTS_RULE,
} from "./prompt";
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
  registry: {
    established: {
      Character: ["Torvald the Blacksmith"],
      Location: ["Chocolate Mountain Realm"],
    },
    proposed: ["Emberwing"],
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

  it("contains the linking rules verbatim", () => {
    expect(buildSystemPrompt()).toContain(LINKING_RULES);
  });

  it("requires placeholders for capture-coined names and full coverage", () => {
    expect(LINKING_RULES).toContain("matches no registry entry");
    expect(LINKING_RULES).toContain("never left bare");
  });

  it("forbids treating registry names as knowledge and uncertain links", () => {
    expect(LINKING_RULES).toContain("never the contents");
    expect(LINKING_RULES.toLowerCase()).toContain("do not link");
  });

  it("instructs the AI to pick only from the provided categories", () => {
    expect(buildSystemPrompt().toLowerCase()).toContain("categor");
  });
});

describe("buildContextPrompt", () => {
  const prompt = buildContextPrompt(CONTEXT);

  it("lists every category by name with its template", () => {
    expect(prompt).toContain("### Character");
    expect(prompt).toContain("### Location");
    expect(prompt).toContain("## Appearance");
    expect(prompt).toContain("## Geography");
  });

  it("lists established registry names as wikilinks under their category", () => {
    expect(prompt).toContain("- [[Torvald the Blacksmith]]");
    expect(prompt).toContain("- [[Chocolate Mountain Realm]]");
  });

  it("omits the registry section when nothing is established", () => {
    const empty = buildContextPrompt({
      ...CONTEXT,
      registry: { established: {}, proposed: [] },
    });
    expect(empty).not.toContain("Registry");
  });

  it("never mentions destination folders (the AI must not see paths)", () => {
    expect(prompt).not.toContain("World/Characters");
    expect(prompt).not.toContain("World/Locations");
  });
});

describe("buildCapturePrompt", () => {
  it("embeds the capture content", () => {
    expect(buildCapturePrompt(CAPTURE, CONTEXT)).toContain(CAPTURE.content);
  });

  it("lists proposed names as provisional", () => {
    const prompt = buildCapturePrompt(CAPTURE, CONTEXT);
    expect(prompt).toContain("- [[Emberwing]]");
    expect(prompt.toLowerCase()).toContain("provisional");
  });

  it("omits the proposed section when staging is empty", () => {
    const prompt = buildCapturePrompt(CAPTURE, {
      ...CONTEXT,
      registry: { ...CONTEXT.registry, proposed: [] },
    });
    expect(prompt).not.toContain("proposed");
  });
});
