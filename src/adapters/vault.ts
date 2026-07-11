/**
 * All vault I/O for the workflow. Core decides every path; this adapter
 * only executes reads, writes, and moves. Moves use fileManager.renameFile
 * so links stay intact.
 */
import { normalizePath, TFile, TFolder, type App } from "obsidian";
import type { Capture, Category, Registry } from "../core/types";

export function isInFolder(filePath: string, folder: string): boolean {
  const normalized = normalizePath(folder);
  return normalized === "" || filePath.startsWith(`${normalized}/`);
}

/** Markdown files in a workflow folder, oldest first (capture/analysis order). */
export function markdownFilesIn(app: App, folder: string): TFile[] {
  return app.vault
    .getMarkdownFiles()
    .filter((file) => isInFolder(file.path, folder))
    .sort((a, b) => a.stat.ctime - b.stat.ctime);
}

/**
 * The Registry (ADR-0004): names only, never content. Established = every
 * markdown file under each Category's folder (recursively — location is
 * identity, however the note got there). Proposed = Staging basenames.
 * Sorted for a stable prompt prefix.
 */
export function buildRegistry(app: App, categories: Category[], stagingFolder: string): Registry {
  const established: Record<string, string[]> = {};
  for (const category of categories) {
    const names = markdownFilesIn(app, category.folder)
      .map((file) => file.basename)
      .sort();
    if (names.length > 0) established[category.name] = names;
  }
  const proposed = markdownFilesIn(app, stagingFolder)
    .map((file) => file.basename)
    .sort();
  return { established, proposed };
}

async function ensureFolder(app: App, folderPath: string): Promise<void> {
  const normalized = normalizePath(folderPath);
  if (normalized === "" || normalized === "/") return;
  const existing = app.vault.getAbstractFileByPath(normalized);
  if (existing instanceof TFolder) return;
  if (existing !== null) throw new Error(`"${normalized}" exists but is not a folder`);
  await app.vault.createFolder(normalized);
}

/** First free variant of a path, adding a numeric suffix on collision. */
export function uniqueVaultPath(app: App, path: string): string {
  const normalized = normalizePath(path);
  let candidate = normalized;
  for (let n = 2; app.vault.getAbstractFileByPath(candidate) !== null; n++) {
    candidate = normalized.replace(/\.md$/, ` ${n}.md`);
  }
  return candidate;
}

export async function readCapture(app: App, file: TFile): Promise<Capture> {
  return { path: file.path, content: await app.vault.read(file) };
}

/** Loads each Category's Template content, keyed by Category name. */
export async function loadTemplates(
  app: App,
  categories: Category[],
): Promise<Record<string, string>> {
  const templates: Record<string, string> = {};
  for (const category of categories) {
    const file = app.vault.getAbstractFileByPath(normalizePath(category.templatePath));
    if (!(file instanceof TFile)) {
      throw new Error(
        `Template for category "${category.name}" not found at "${category.templatePath}"`,
      );
    }
    templates[category.name] = await app.vault.read(file);
  }
  return templates;
}

/** Writes a rendered Proposal into Staging at an exact, pre-computed path. */
export async function writeProposal(app: App, path: string, content: string): Promise<TFile> {
  const normalized = normalizePath(path);
  await ensureFolder(app, parentFolder(normalized));
  return app.vault.create(normalized, content);
}

/** Moves an approved Proposal to its destination. Fails if the destination is taken. */
export async function fileProposal(
  app: App,
  proposal: TFile,
  destinationPath: string,
): Promise<void> {
  const normalized = normalizePath(destinationPath);
  if (app.vault.getAbstractFileByPath(normalized) !== null) {
    throw new Error(`A note already exists at "${normalized}"`);
  }
  await ensureFolder(app, parentFolder(normalized));
  await app.fileManager.renameFile(proposal, normalized);
}

/**
 * Moves a Capture between workflow folders (Inbox → Pending → Archive or
 * back), resolving name collisions with a numeric suffix. Returns the
 * path it landed at, or null if the capture no longer exists.
 */
export async function moveCapture(
  app: App,
  capturePath: string,
  destinationPath: string,
): Promise<string | null> {
  const capture = app.vault.getAbstractFileByPath(normalizePath(capturePath));
  if (!(capture instanceof TFile)) return null;
  if (capture.path === normalizePath(destinationPath)) return capture.path;
  const destination = uniqueVaultPath(app, destinationPath);
  await ensureFolder(app, parentFolder(destination));
  await app.fileManager.renameFile(capture, destination);
  return destination;
}

/** Rejection: the Proposal is deleted (user's trash preference). */
export async function deleteProposal(app: App, proposal: TFile): Promise<void> {
  await app.fileManager.trashFile(proposal);
}

function parentFolder(path: string): string {
  const index = path.lastIndexOf("/");
  return index === -1 ? "" : path.slice(0, index);
}
