/**
 * Review flows: Approve, Reject, and the triage cadence between them —
 * auto-advance to the next Proposal, and the done state when Staging
 * empties ("done" is a fact about folders, not sessions).
 */
import { Notice, type TFile } from "obsidian";
import { archivePath, deriveDestinationPath, findCategory, inboxPath } from "../core/filing";
import { parseProposalNote, stripProposalKeys } from "../core/frontmatter";
import { stripReviewActions } from "../core/render";
import type WorldbuildingAssistantPlugin from "../main";
import { deleteProposal, fileProposal, markdownFilesIn, moveCapture } from "./vault";

export async function approveProposal(
  plugin: WorldbuildingAssistantPlugin,
  file: TFile,
): Promise<void> {
  const { app, settings } = plugin;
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
  const resolvedCtime = file.stat.ctime;
  const destination = deriveDestinationPath(category, file.basename);
  await app.vault.modify(file, stripProposalKeys(stripReviewActions(content)));
  await fileProposal(app, file, destination);

  const archived = await moveCapture(
    app,
    parsed.frontmatter.source,
    archivePath(settings.archiveFolder, parsed.frontmatter.source),
  );
  if (archived === null) {
    new Notice(`Source capture "${parsed.frontmatter.source}" was not found; nothing archived.`);
  }
  new Notice(`Approved: filed to ${destination}`);
  await advanceOrFinish(plugin, resolvedCtime);
}

export async function rejectProposal(
  plugin: WorldbuildingAssistantPlugin,
  file: TFile,
): Promise<void> {
  const { app, settings } = plugin;
  const parsed = parseProposalNote(await app.vault.read(file));
  if (!parsed) {
    new Notice("This file is not a Proposal (missing proposal frontmatter).");
    return;
  }

  // Return the Capture first: a stranded Capture in Pending is worse than
  // a stale Proposal if we fail halfway.
  const resolvedCtime = file.stat.ctime;
  const returned = await moveCapture(
    app,
    parsed.frontmatter.source,
    inboxPath(settings.inboxFolder, parsed.frontmatter.source),
  );
  await deleteProposal(app, file);
  new Notice(
    returned !== null
      ? "Proposal rejected — Capture returned to the Inbox."
      : "Proposal rejected. (Its Capture was not found in Pending.)",
  );
  await advanceOrFinish(plugin, resolvedCtime);
}

/** The skip affordance: open the next Proposal in Staging after the active one. */
export async function openNextProposal(plugin: WorldbuildingAssistantPlugin): Promise<void> {
  const proposals = markdownFilesIn(plugin.app, plugin.settings.stagingFolder);
  if (proposals.length === 0) {
    new Notice("Staging is empty — no Proposals to review.");
    return;
  }
  const active = plugin.app.workspace.getActiveFile();
  const activeIndex = active ? proposals.findIndex((p) => p.path === active.path) : -1;
  const next = proposals[(activeIndex + 1) % proposals.length]!;
  await plugin.app.workspace.getLeaf().openFile(next);
}

/**
 * After a Proposal is resolved: open the next-oldest Proposal (wrapping to
 * the oldest, so skipped ones come back around), or report the done state.
 */
async function advanceOrFinish(
  plugin: WorldbuildingAssistantPlugin,
  resolvedCtime: number,
): Promise<void> {
  const { app, settings } = plugin;
  const proposals = markdownFilesIn(app, settings.stagingFolder);
  const next = proposals.find((p) => p.stat.ctime > resolvedCtime) ?? proposals[0];
  if (next) {
    await app.workspace.getLeaf().openFile(next);
    return;
  }

  const remaining = markdownFilesIn(app, settings.inboxFolder).length;
  new Notice(
    remaining === 0
      ? "Triage complete — Staging and the Inbox are both clear."
      : `Staging is clear — ${remaining} Capture${remaining === 1 ? "" : "s"} remain in the ` +
        "Inbox (failed or never analyzed).",
    8000,
  );
}
