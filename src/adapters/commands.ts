/**
 * The three workflow commands: Analyze (Capture → staged Proposal),
 * Approve (Proposal → Category folder, Capture → Archive), Reject
 * (Proposal deleted, Capture stays).
 */
import { Notice, TFile, type App } from "obsidian";
import { parseProposalNote, stripProposalKeys } from "../core/frontmatter";
import { archivePath, deriveDestinationPath, findCategory, stagingPath } from "../core/filing";
import { renderProposal } from "../core/render";
import type WorldbuildingAssistantPlugin from "../main";
import {
  archiveCapture,
  deleteProposal,
  fileProposal,
  isInFolder,
  loadTemplates,
  readCapture,
  writeProposal,
} from "./vault";

export function registerCommands(plugin: WorldbuildingAssistantPlugin): void {
  const inInbox = (file: TFile | null): file is TFile =>
    file !== null && file.extension === "md" && isInFolder(file.path, plugin.settings.inboxFolder);
  const inStaging = (file: TFile | null): file is TFile =>
    file !== null && file.extension === "md" && isInFolder(file.path, plugin.settings.stagingFolder);

  plugin.addCommand({
    id: "analyze-capture",
    name: "Analyze capture",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!inInbox(file)) return false;
      if (!checking) void analyzeCapture(plugin, file);
      return true;
    },
  });

  plugin.addCommand({
    id: "approve-proposal",
    name: "Approve proposal",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!inStaging(file)) return false;
      if (!checking) void approveProposal(plugin, file);
      return true;
    },
  });

  plugin.addCommand({
    id: "reject-proposal",
    name: "Reject proposal",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!inStaging(file)) return false;
      if (!checking) void rejectProposal(plugin, file);
      return true;
    },
  });
}

async function analyzeCapture(plugin: WorldbuildingAssistantPlugin, file: TFile): Promise<void> {
  const { app, settings } = plugin;
  try {
    const capture = await readCapture(app, file);
    const templates = await loadTemplates(app, settings.categories);
    const analyzer = plugin.buildAnalyzer();

    const notice = new Notice("Analyzing capture…", 0);
    let draft;
    try {
      draft = await analyzer.analyze(capture, { categories: settings.categories, templates });
    } finally {
      notice.hide();
    }

    const content = renderProposal(draft, capture.path);
    const proposal = await writeProposal(
      app,
      stagingPath(settings.stagingFolder, draft.title),
      content,
    );
    await app.workspace.getLeaf().openFile(proposal);
    new Notice(`Proposal staged: ${proposal.path}`);
  } catch (error) {
    showError("Analyze failed", error);
  }
}

async function approveProposal(plugin: WorldbuildingAssistantPlugin, file: TFile): Promise<void> {
  const { app, settings } = plugin;
  try {
    const content = await app.vault.read(file);
    const parsed = parseProposalNote(content);
    if (!parsed) {
      new Notice("This file is not a Proposal (missing proposal frontmatter).");
      return;
    }

    const category = findCategory(parsed.frontmatter.category, settings.categories);
    if (!category) {
      new Notice(
        `Unknown category "${parsed.frontmatter.category}" — edit the wba-category ` +
          "frontmatter to one of your configured categories.",
      );
      return;
    }

    // The staged file's name is the note title — renaming it during review
    // changes where it's filed.
    const destination = deriveDestinationPath(category, file.basename);
    await app.vault.modify(file, stripProposalKeys(content));
    await fileProposal(app, file, destination);

    const archived = await archiveCapture(
      app,
      parsed.frontmatter.source,
      archivePath(settings.archiveFolder, parsed.frontmatter.source),
    );
    if (!archived) {
      new Notice(`Source capture "${parsed.frontmatter.source}" was not found; nothing archived.`);
    }
    new Notice(`Approved: filed to ${destination}`);
  } catch (error) {
    showError("Approve failed", error);
  }
}

async function rejectProposal(plugin: WorldbuildingAssistantPlugin, file: TFile): Promise<void> {
  try {
    const parsed = parseProposalNote(await plugin.app.vault.read(file));
    if (!parsed) {
      new Notice("This file is not a Proposal (missing proposal frontmatter).");
      return;
    }
    await deleteProposal(plugin.app, file);
    new Notice("Proposal rejected. The Capture remains in the Inbox.");
  } catch (error) {
    showError("Reject failed", error);
  }
}

function showError(prefix: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[worldbuilding-assistant] ${prefix}:`, error);
  new Notice(`${prefix}: ${message}`, 10000);
}
