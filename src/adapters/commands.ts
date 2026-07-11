/**
 * Command registration. Gates are location-based (location is identity):
 * analyze needs an Inbox file, approve/reject need a Staging file.
 */
import type { TFile } from "obsidian";
import type WorldbuildingAssistantPlugin from "../main";
import { analyzeInbox, analyzeSingle } from "./analyze";
import { showError } from "./notices";
import { approveProposal, openNextProposal, rejectProposal } from "./review";
import { isInFolder, markdownFilesIn } from "./vault";

export function registerCommands(plugin: WorldbuildingAssistantPlugin): void {
  const inFolder = (file: TFile | null, folder: string): file is TFile =>
    file !== null && file.extension === "md" && isInFolder(file.path, folder);

  plugin.addCommand({
    id: "analyze-capture",
    name: "Analyze capture",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!inFolder(file, plugin.settings.inboxFolder)) return false;
      if (!checking) void analyzeSingle(plugin, file);
      return true;
    },
  });

  plugin.addCommand({
    id: "analyze-inbox",
    name: "Analyze inbox",
    checkCallback: (checking) => {
      if (markdownFilesIn(plugin.app, plugin.settings.inboxFolder).length === 0) return false;
      if (!checking) void analyzeInbox(plugin);
      return true;
    },
  });

  plugin.addCommand({
    id: "approve-proposal",
    name: "Approve proposal",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!inFolder(file, plugin.settings.stagingFolder)) return false;
      if (!checking) void approveProposal(plugin, file).catch((e) => showError("Approve failed", e));
      return true;
    },
  });

  plugin.addCommand({
    id: "reject-proposal",
    name: "Reject proposal",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!inFolder(file, plugin.settings.stagingFolder)) return false;
      if (!checking) void rejectProposal(plugin, file).catch((e) => showError("Reject failed", e));
      return true;
    },
  });

  plugin.addCommand({
    id: "next-proposal",
    name: "Next proposal",
    checkCallback: (checking) => {
      if (markdownFilesIn(plugin.app, plugin.settings.stagingFolder).length === 0) return false;
      if (!checking) void openNextProposal(plugin).catch((e) => showError("Navigation failed", e));
      return true;
    },
  });
}
