/**
 * Analysis flows: one Capture (drip) or the whole Inbox (batch triage).
 */
import { Notice, type TFile } from "obsidian";
import { pendingPath, stagingPath } from "../core/filing";
import { renderProposal } from "../core/render";
import type WorldbuildingAssistantPlugin from "../main";
import { showError } from "./notices";
import {
  buildRegistry,
  deleteProposal,
  loadTemplates,
  markdownFilesIn,
  moveCapture,
  readCapture,
  uniqueVaultPath,
  writeProposal,
} from "./vault";

/**
 * Analyze one Capture: stage a Proposal, then move the Capture to Pending
 * (ADR-0003). The move is the last step so that a failure at any earlier
 * point leaves the Capture in the Inbox — nothing moves until success.
 */
export async function analyzeCapture(
  plugin: WorldbuildingAssistantPlugin,
  file: TFile,
  openProposal: boolean,
): Promise<TFile> {
  const { app, settings } = plugin;
  const capture = await readCapture(app, file);
  const templates = await loadTemplates(app, settings.categories);
  // Built fresh per capture: the proposed section grows as a batch stages.
  const registry = buildRegistry(app, settings.categories, settings.stagingFolder);
  const draft = await plugin
    .buildAnalyzer()
    .analyze(capture, { categories: settings.categories, templates, registry });

  // wba-source records where the Capture will live during review.
  const pendingDestination = uniqueVaultPath(
    app,
    pendingPath(settings.pendingFolder, capture.path),
  );
  const proposal = await writeProposal(
    app,
    uniqueVaultPath(app, stagingPath(settings.stagingFolder, draft.title)),
    renderProposal(draft, pendingDestination),
  );

  try {
    await moveCapture(app, capture.path, pendingDestination);
  } catch (error) {
    // Don't leave a Proposal behind whose Capture never made it to Pending.
    await deleteProposal(app, proposal);
    throw error;
  }

  if (openProposal) await app.workspace.getLeaf().openFile(proposal);
  return proposal;
}

/** The drip-mode command body: one capture, with its own notices. */
export async function analyzeSingle(
  plugin: WorldbuildingAssistantPlugin,
  file: TFile,
): Promise<void> {
  const progress = new Notice("Analyzing capture…", 0);
  try {
    const proposal = await analyzeCapture(plugin, file, true);
    new Notice(`Proposal staged: ${proposal.path}`);
  } catch (error) {
    showError("Analyze failed", error);
  } finally {
    progress.hide();
  }
}

/**
 * Batch triage entry point: analyze every Capture in the Inbox, oldest
 * first. Opens the first staged Proposal to start the review; the rest
 * stage silently. Failed Captures simply stay in the Inbox — re-running
 * the command retries only them.
 */
export async function analyzeInbox(plugin: WorldbuildingAssistantPlugin): Promise<void> {
  const { app, settings } = plugin;
  const captures = markdownFilesIn(app, settings.inboxFolder);
  if (captures.length === 0) {
    new Notice("The Inbox is empty — nothing to analyze.");
    return;
  }

  const progress = new Notice(`Analyzing capture 1 of ${captures.length}…`, 0);
  const failures: string[] = [];
  let staged = 0;
  try {
    for (const [index, file] of captures.entries()) {
      progress.setMessage(`Analyzing capture ${index + 1} of ${captures.length}…`);
      try {
        await analyzeCapture(plugin, file, staged === 0);
        staged++;
      } catch (error) {
        console.error(`[worldbuilding-assistant] Analyze failed for ${file.path}:`, error);
        failures.push(`${file.basename}: ${error instanceof Error ? error.message : error}`);
      }
    }
  } finally {
    progress.hide();
  }

  const lines = [`${staged} Proposal${staged === 1 ? "" : "s"} staged.`];
  if (failures.length > 0) {
    lines.push(`${failures.length} Capture${failures.length === 1 ? "" : "s"} left in the Inbox:`);
    lines.push(...failures);
  }
  new Notice(lines.join("\n"), failures.length > 0 ? 15000 : 5000);
}
