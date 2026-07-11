/**
 * Filing: deterministic derivation of every file path the plugin touches.
 * The AI never picks a path (ADR-0001) — it picks a Category name and a
 * title; everything else is derived here from the Category → folder map.
 */
import type { Category } from "./types";

/**
 * Makes a title safe as a file name across OSes and inside Obsidian links.
 * Removes \ / : * ? " < > | (file systems) and # ^ [ ] (wiki-link syntax),
 * strips control characters, collapses whitespace, and trims dots.
 */
export function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|#^[\]]/g, " ")
    .replace(/[\p{Cc}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "");
  return cleaned === "" ? "Untitled" : cleaned;
}

/**
 * Looks up a Category by name, forgiving case and whitespace because
 * creators hand-edit the category in staged Proposal frontmatter.
 */
export function findCategory(name: string, categories: Category[]): Category | undefined {
  const wanted = name.trim().toLowerCase();
  return categories.find((c) => c.name.trim().toLowerCase() === wanted);
}

function joinPath(folder: string, fileName: string): string {
  const normalized = folder.replace(/\/+$/, "");
  return normalized === "" ? fileName : `${normalized}/${fileName}`;
}

/** Where an approved Proposal is filed: the Category's folder + sanitized title. */
export function deriveDestinationPath(category: Category, title: string): string {
  return joinPath(category.folder, `${sanitizeFileName(title)}.md`);
}

/** Where a rendered Proposal awaits review. */
export function stagingPath(stagingFolder: string, title: string): string {
  return joinPath(stagingFolder, `${sanitizeFileName(title)}.md`);
}

/** Where a Capture goes once its Proposal is resolved. */
export function archivePath(archiveFolder: string, capturePath: string): string {
  const baseName = capturePath.slice(capturePath.lastIndexOf("/") + 1);
  return joinPath(archiveFolder, baseName);
}
