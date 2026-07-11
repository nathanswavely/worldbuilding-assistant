/**
 * Domain types. See CONTEXT.md for the authoritative language.
 * Nothing in src/core/ may import from "obsidian".
 */

/** A raw note from the Inbox. Location is identity — any markdown file in the Inbox is a Capture. */
export interface Capture {
  /** Vault-relative path, e.g. "Inbox/dragon rider idea.md". */
  path: string;
  content: string;
}

/** A creator-defined kind of worldbuilding entity. Exactly one Template, exactly one destination folder. */
export interface Category {
  name: string;
  /** Vault-relative folder approved notes of this Category are filed into. */
  folder: string;
  /** Vault-relative path of this Category's Template file. */
  templatePath: string;
}

/**
 * The names the AI may link during analysis — names only, never content
 * (ADR-0004). The Registry tells the AI what exists or is proposed; only
 * the Capture tells it what's true.
 */
export interface Registry {
  /** Established note names, keyed by Category name. */
  established: Record<string, string[]>;
  /** Names of Proposals awaiting review — provisional. */
  proposed: string[];
}

/** Everything the AI needs besides the Capture itself. */
export interface AnalysisContext {
  categories: Category[];
  /** Template file content keyed by Category name. */
  templates: Record<string, string>;
  registry: Registry;
}

/** One developed body section of a Proposal, following the Category's Template. */
export interface ProposalSection {
  heading: string;
  content: string;
}

/**
 * The AI's schema-validated output for one Capture (ADR-0001).
 * The AI decides meaning (category, title, tags, sections); the plugin
 * decides mechanics (all file paths are derived from the Category → folder map).
 */
export interface ProposalDraft {
  /** Must be one of the configured Category names — a closed enum, never a path. */
  category: string;
  /** Suggested note title; the plugin sanitizes it and owns the final filename. */
  title: string;
  tags: string[];
  sections: ProposalSection[];
  /** Questions for gaps in the Capture. Gaps become questions, never answers. */
  developmentQuestions: string[];
}
