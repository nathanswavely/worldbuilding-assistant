/**
 * Proposal frontmatter: the workflow metadata a staged Proposal carries
 * (its Category and source Capture) plus the proposed tags for the final
 * note. Serialization always quotes plugin values; parsing is deliberately
 * forgiving because creators hand-edit staged files during review.
 *
 * Uses a minimal YAML subset on purpose — only what we emit plus common
 * hand-edited variants — instead of a YAML dependency.
 */

export interface ProposalFrontmatter {
  /** Category name; the creator may change it during review. */
  category: string;
  /** Vault path of the source Capture. */
  source: string;
  /** Proposed tags for the final note. */
  tags: string[];
}

const CATEGORY_KEY = "wba-category";
const SOURCE_KEY = "wba-source";

function quote(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/** Renders a complete Proposal markdown document: frontmatter + body. */
export function serializeProposalNote(fm: ProposalFrontmatter, body: string): string {
  const lines = [
    "---",
    `${CATEGORY_KEY}: ${quote(fm.category)}`,
    `${SOURCE_KEY}: ${quote(fm.source)}`,
  ];
  if (fm.tags.length === 0) {
    lines.push("tags: []");
  } else {
    lines.push("tags:");
    for (const tag of fm.tags) {
      lines.push(`  - ${quote(tag)}`);
    }
  }
  lines.push("---", "");
  return lines.join("\n") + body;
}

interface FrontmatterBlock {
  /** Raw lines between the --- fences. */
  lines: string[];
  body: string;
}

function splitFrontmatter(document: string): FrontmatterBlock | null {
  if (!document.startsWith("---\n") && !document.startsWith("---\r\n")) return null;
  const match = document.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return null;
  return {
    lines: match[1]!.split(/\r?\n/),
    body: document.slice(match[0].length),
  };
}

function parseTags(lines: string[], startIndex: number): string[] {
  const line = lines[startIndex]!;
  const inline = line.slice(line.indexOf(":") + 1).trim();
  if (inline !== "") {
    // Inline form: `tags: [a, b]` or a single scalar.
    const listMatch = inline.match(/^\[(.*)\]$/);
    if (listMatch) {
      const inner = listMatch[1]!.trim();
      if (inner === "") return [];
      return inner.split(",").map((t) => unquote(t));
    }
    return [unquote(inline)];
  }
  // Block form: subsequent `- item` lines.
  const tags: string[] = [];
  for (let i = startIndex + 1; i < lines.length; i++) {
    const itemMatch = lines[i]!.match(/^\s+-\s+(.*)$/);
    if (!itemMatch) break;
    tags.push(unquote(itemMatch[1]!));
  }
  return tags;
}

/**
 * Parses a staged Proposal document. Returns null when the document is not
 * a Proposal (no frontmatter, or the workflow keys are missing).
 */
export function parseProposalNote(
  document: string,
): { frontmatter: ProposalFrontmatter; body: string } | null {
  const block = splitFrontmatter(document);
  if (!block) return null;

  let category: string | undefined;
  let source: string | undefined;
  let tags: string[] = [];

  for (let i = 0; i < block.lines.length; i++) {
    const line = block.lines[i]!;
    const keyMatch = line.match(/^([A-Za-z0-9_-]+):/);
    if (!keyMatch) continue;
    const key = keyMatch[1]!;
    const rest = line.slice(key.length + 1);
    if (key === CATEGORY_KEY) category = unquote(rest);
    else if (key === SOURCE_KEY) source = unquote(rest);
    else if (key === "tags") tags = parseTags(block.lines, i);
  }

  if (category === undefined || source === undefined) return null;
  return { frontmatter: { category, source, tags }, body: block.body };
}

/**
 * Removes the workflow keys (wba-*) from an approved Proposal so the filed
 * note carries no staging metadata. Keeps everything else, and drops the
 * frontmatter block entirely if nothing else remains in it.
 */
export function stripProposalKeys(document: string): string {
  const block = splitFrontmatter(document);
  if (!block) return document;

  const kept: string[] = [];
  for (const line of block.lines) {
    if (line.startsWith(`${CATEGORY_KEY}:`) || line.startsWith(`${SOURCE_KEY}:`)) continue;
    kept.push(line);
  }
  if (kept.every((l) => l.trim() === "")) return block.body;
  return ["---", ...kept, "---", ""].join("\n") + block.body;
}
