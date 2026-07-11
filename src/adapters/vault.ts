/**
 * All vault I/O for the workflow. Core decides every path; this adapter
 * only executes reads, writes, and moves. Moves use fileManager.renameFile
 * so links stay intact.
 */
import { normalizePath, TFile, TFolder, type App } from "obsidian";
import type { Capture, Category } from "../core/types";

export function isInFolder(filePath: string, folder: string): boolean {
  const normalized = normalizePath(folder);
  return normalized === "" || filePath.startsWith(`${normalized}/`);
}

async function ensureFolder(app: App, folderPath: string): Promise<void> {
  const normalized = normalizePath(folderPath);
  if (normalized === "" || normalized === "/") return;
  const existing = app.vault.getAbstractFileByPath(normalized);
  if (existing instanceof TFolder) return;
  if (existing !== null) throw new Error(`"${normalized}" exists but is not a folder`);
  await app.vault.createFolder(normalized);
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

/**
 * Writes a rendered Proposal into Staging. If the path is taken, appends a
 * numeric suffix — Staging is plugin-managed, so collisions are resolved
 * rather than surfaced.
 */
export async function writeProposal(app: App, path: string, content: string): Promise<TFile> {
  const normalized = normalizePath(path);
  await ensureFolder(app, parentFolder(normalized));
  let candidate = normalized;
  for (let n = 2; app.vault.getAbstractFileByPath(candidate) !== null; n++) {
    candidate = normalized.replace(/\.md$/, ` ${n}.md`);
  }
  return app.vault.create(candidate, content);
}

/** Moves an approved Proposal to its destination. Fails if the destination is taken. */
export async function fileProposal(app: App, proposal: TFile, destinationPath: string): Promise<void> {
  const normalized = normalizePath(destinationPath);
  if (app.vault.getAbstractFileByPath(normalized) !== null) {
    throw new Error(`A note already exists at "${normalized}"`);
  }
  await ensureFolder(app, parentFolder(normalized));
  await app.fileManager.renameFile(proposal, normalized);
}

/** Moves a resolved Capture out of the Inbox. Returns false if it no longer exists. */
export async function archiveCapture(
  app: App,
  capturePath: string,
  archivePath: string,
): Promise<boolean> {
  const capture = app.vault.getAbstractFileByPath(normalizePath(capturePath));
  if (!(capture instanceof TFile)) return false;
  const normalized = normalizePath(archivePath);
  if (app.vault.getAbstractFileByPath(normalized) !== null) {
    throw new Error(`A note already exists at "${normalized}"`);
  }
  await ensureFolder(app, parentFolder(normalized));
  await app.fileManager.renameFile(capture, normalized);
  return true;
}

/** Rejection: the Proposal is deleted (user's trash preference); the Capture stays put. */
export async function deleteProposal(app: App, proposal: TFile): Promise<void> {
  await app.fileManager.trashFile(proposal);
}

function parentFolder(path: string): string {
  const index = path.lastIndexOf("/");
  return index === -1 ? "" : path.slice(0, index);
}
