/**
 * The AI response contract (ADR-0001): a JSON Schema handed to the provider
 * as the tool input schema, and an independent validator applied to whatever
 * comes back. The provider-side schema is advisory; this validator is the
 * actual gate — nothing unvalidated ever reaches rendering or filing.
 */
import type { ProposalDraft } from "./types";

/** JSON Schema for the propose_filing tool input. Category is a closed enum — never a path. */
export function buildProposalInputSchema(categoryNames: string[]): Record<string, unknown> {
  return {
    type: "object",
    properties: {
      category: {
        type: "string",
        enum: categoryNames,
        description: "The single category this note belongs to.",
      },
      title: {
        type: "string",
        description: "Short descriptive title for the note.",
      },
      tags: {
        type: "array",
        items: { type: "string" },
        description: "A few lowercase tags for the note.",
      },
      sections: {
        type: "array",
        description:
          "The note's content restructured into the category template's sections, " +
          "keeping every template heading in order. Empty content for sections the " +
          "capture says nothing about. Wrap every proper name in [[wikilinks]] per " +
          "the linking rules — registry names exactly as listed, capture-coined " +
          "names verbatim.",
        items: {
          type: "object",
          properties: {
            heading: { type: "string" },
            content: { type: "string" },
          },
          required: ["heading", "content"],
          additionalProperties: false,
        },
      },
      developmentQuestions: {
        type: "array",
        items: { type: "string" },
        description:
          "Questions for gaps the capture leaves open. Gaps become questions, never answers.",
      },
    },
    required: ["category", "title", "tags", "sections", "developmentQuestions"],
    // Required for the provider's strict tool-use mode.
    additionalProperties: false,
  };
}

export type ValidationResult =
  | { ok: true; draft: ProposalDraft }
  | { ok: false; errors: string[] };

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** Validates untrusted AI output into a typed ProposalDraft, collecting every error. */
export function validateProposalDraft(value: unknown, categoryNames: string[]): ValidationResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, errors: ["response is not a JSON object"] };
  }
  const obj = value as Record<string, unknown>;
  const errors: string[] = [];

  const category = obj["category"];
  if (typeof category !== "string" || !categoryNames.includes(category)) {
    errors.push(
      `category must be one of [${categoryNames.join(", ")}], got ${JSON.stringify(category)}`,
    );
  }

  const title = obj["title"];
  if (typeof title !== "string" || title.trim() === "") {
    errors.push("title must be a non-empty string");
  }

  if (!isStringArray(obj["tags"])) {
    errors.push("tags must be an array of strings");
  }

  const sections = obj["sections"];
  if (!Array.isArray(sections) || sections.length === 0) {
    errors.push("sections must be a non-empty array");
  } else {
    sections.forEach((section, i) => {
      const s = section as Record<string, unknown> | null;
      if (
        typeof s !== "object" ||
        s === null ||
        typeof s["heading"] !== "string" ||
        typeof s["content"] !== "string"
      ) {
        errors.push(`sections[${i}] must be { heading: string, content: string }`);
      }
    });
  }

  if (!isStringArray(obj["developmentQuestions"])) {
    errors.push("developmentQuestions must be an array of strings");
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    draft: {
      category: category as string,
      title: title as string,
      tags: obj["tags"] as string[],
      sections: sections as ProposalDraft["sections"],
      developmentQuestions: obj["developmentQuestions"] as string[],
    },
  };
}
