/**
 * obsidian://worldbuilding-assistant?do=<action> — the handler behind the
 * review links rendered into each staged Proposal. Actions apply to the
 * active file (the file the link was clicked in), with the same gates as
 * the palette commands.
 */
import { Notice } from "obsidian";
import type WorldbuildingAssistantPlugin from "../main";
import { showError } from "./notices";
import { approveProposal, openNextProposal, rejectProposal } from "./review";
import { isInFolder } from "./vault";

export function registerProtocolHandler(plugin: WorldbuildingAssistantPlugin): void {
  plugin.registerObsidianProtocolHandler("worldbuilding-assistant", (params) => {
    void handleReviewAction(plugin, params["do"] ?? "");
  });
}

async function handleReviewAction(
  plugin: WorldbuildingAssistantPlugin,
  action: string,
): Promise<void> {
  try {
    if (action === "next") {
      await openNextProposal(plugin);
      return;
    }
    const file = plugin.app.workspace.getActiveFile();
    if (
      file === null ||
      file.extension !== "md" ||
      !isInFolder(file.path, plugin.settings.stagingFolder)
    ) {
      new Notice("This action only works from a staged Proposal.");
      return;
    }
    if (action === "approve") await approveProposal(plugin, file);
    else if (action === "reject") await rejectProposal(plugin, file);
    else new Notice(`Unknown review action "${action}".`);
  } catch (error) {
    showError("Review action failed", error);
  }
}
