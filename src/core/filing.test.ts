import { describe, expect, it } from "vitest";
import {
  archivePath,
  deriveDestinationPath,
  findCategory,
  inboxPath,
  pendingPath,
  sanitizeFileName,
  stagingPath,
} from "./filing";
import type { Category } from "./types";

const CATEGORIES: Category[] = [
  { name: "Character", folder: "World/Characters", templatePath: "Templates/Character.md" },
  { name: "Location", folder: "World/Locations", templatePath: "Templates/Location.md" },
];

describe("sanitizeFileName", () => {
  it("passes clean titles through", () => {
    expect(sanitizeFileName("Mara the Dragon Rider")).toBe("Mara the Dragon Rider");
  });

  it("strips characters illegal in file names or Obsidian links", () => {
    expect(sanitizeFileName('Mara: "the/best" <rider>?')).toBe("Mara the best rider");
    expect(sanitizeFileName("A#B^C[D]E|F*G\\H")).toBe("A B C D E F G H");
  });

  it("collapses whitespace and trims", () => {
    expect(sanitizeFileName("  too   many\tspaces  ")).toBe("too many spaces");
  });

  it("strips leading/trailing dots (Windows-invalid)", () => {
    expect(sanitizeFileName("...hidden.name...")).toBe("hidden.name");
  });

  it("falls back to Untitled when nothing survives", () => {
    expect(sanitizeFileName("")).toBe("Untitled");
    expect(sanitizeFileName("???")).toBe("Untitled");
  });
});

describe("findCategory", () => {
  it("finds a category by exact name", () => {
    expect(findCategory("Character", CATEGORIES)?.folder).toBe("World/Characters");
  });

  it("is forgiving about case and surrounding whitespace (creators hand-edit frontmatter)", () => {
    expect(findCategory(" character ", CATEGORIES)?.name).toBe("Character");
  });

  it("returns undefined for unknown categories", () => {
    expect(findCategory("Spaceship", CATEGORIES)).toBeUndefined();
  });
});

describe("deriveDestinationPath", () => {
  it("joins the category folder with the sanitized title", () => {
    const category = CATEGORIES[0]!;
    expect(deriveDestinationPath(category, "Mara: Dragon Rider")).toBe(
      "World/Characters/Mara Dragon Rider.md",
    );
  });

  it("handles a root-level category folder", () => {
    const category: Category = { name: "Note", folder: "", templatePath: "t.md" };
    expect(deriveDestinationPath(category, "Loose Note")).toBe("Loose Note.md");
  });

  it("normalizes trailing slashes in the folder", () => {
    const category: Category = { name: "Note", folder: "World/Notes/", templatePath: "t.md" };
    expect(deriveDestinationPath(category, "A")).toBe("World/Notes/A.md");
  });
});

describe("stagingPath", () => {
  it("places the proposal in the staging folder", () => {
    expect(stagingPath("Staging", "Mara Dragon Rider")).toBe("Staging/Mara Dragon Rider.md");
  });
});

describe("pendingPath", () => {
  it("keeps the capture's file name under the pending folder", () => {
    expect(pendingPath("Pending", "Inbox/dragon rider idea.md")).toBe(
      "Pending/dragon rider idea.md",
    );
  });
});

describe("inboxPath", () => {
  it("returns a rejected capture to the inbox by file name", () => {
    expect(inboxPath("Inbox", "Pending/dragon rider idea.md")).toBe(
      "Inbox/dragon rider idea.md",
    );
  });
});

describe("archivePath", () => {
  it("keeps the capture's file name under the archive folder", () => {
    expect(archivePath("Archive", "Inbox/dragon rider idea.md")).toBe(
      "Archive/dragon rider idea.md",
    );
  });

  it("handles captures nested inside the inbox", () => {
    expect(archivePath("Archive", "Inbox/deep/nested idea.md")).toBe("Archive/nested idea.md");
  });
});
