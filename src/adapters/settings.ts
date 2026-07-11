import { PluginSettingTab, SecretComponent, Setting, type App } from "obsidian";
import type { Category } from "../core/types";
import { DEFAULT_ANTHROPIC_MODEL } from "../providers/anthropic";
import type WorldbuildingAssistantPlugin from "../main";

/** Non-secret config only — the API key lives in Obsidian's secret storage. */
export interface WASettings {
  inboxFolder: string;
  pendingFolder: string;
  stagingFolder: string;
  archiveFolder: string;
  /** ID of the keychain secret holding the API key — the ID is not a secret. */
  apiKeySecretId: string;
  model: string;
  categories: Category[];
}

export const DEFAULT_SETTINGS: WASettings = {
  inboxFolder: "Inbox",
  pendingFolder: "Pending",
  stagingFolder: "Staging",
  archiveFolder: "Archive",
  apiKeySecretId: "",
  model: DEFAULT_ANTHROPIC_MODEL,
  categories: [
    { name: "Character", folder: "World/Characters", templatePath: "Templates/Character.md" },
    { name: "Location", folder: "World/Locations", templatePath: "Templates/Location.md" },
    { name: "Item", folder: "World/Items", templatePath: "Templates/Item.md" },
    { name: "Event", folder: "World/Events", templatePath: "Templates/Event.md" },
    { name: "Faction", folder: "World/Factions", templatePath: "Templates/Faction.md" },
    { name: "Concept", folder: "World/Concepts", templatePath: "Templates/Concept.md" },
  ],
};

export class WASettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private plugin: WorldbuildingAssistantPlugin,
  ) {
    super(app, plugin);
  }

  override display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const settings = this.plugin.settings;

    const folderSetting = (name: string, desc: string, get: () => string, set: (v: string) => void) =>
      new Setting(containerEl).setName(name).setDesc(desc).addText((text) =>
        text.setValue(get()).onChange(async (value) => {
          set(value.trim());
          await this.plugin.saveSettings();
        }),
      );

    folderSetting(
      "Inbox folder",
      "Markdown files here are Captures.",
      () => settings.inboxFolder,
      (v) => (settings.inboxFolder = v),
    );
    folderSetting(
      "Pending folder",
      "Where Captures wait while their Proposals are reviewed.",
      () => settings.pendingFolder,
      (v) => (settings.pendingFolder = v),
    );
    folderSetting(
      "Staging folder",
      "Where Proposals await review.",
      () => settings.stagingFolder,
      (v) => (settings.stagingFolder = v),
    );
    folderSetting(
      "Archive folder",
      "Where Captures go once their Proposal is resolved.",
      () => settings.archiveFolder,
      (v) => (settings.archiveFolder = v),
    );

    new Setting(containerEl)
      .setName("Anthropic API key")
      .setDesc(
        "Pick or create the keychain secret holding your API key. " +
          "The key stays in the system keychain, never in plugin data.",
      )
      .addComponent((el) =>
        new SecretComponent(this.app, el)
          .setValue(settings.apiKeySecretId)
          .onChange(async (secretId) => {
            settings.apiKeySecretId = secretId;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Model")
      .setDesc("Anthropic model used for analysis.")
      .addText((text) =>
        text.setValue(settings.model).onChange(async (value) => {
          settings.model = value.trim();
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl).setName("Categories").setHeading();

    settings.categories.forEach((category, index) => {
      new Setting(containerEl)
        .setName(category.name || "(unnamed)")
        .addText((text) =>
          text
            .setPlaceholder("Name")
            .setValue(category.name)
            .onChange(async (value) => {
              category.name = value.trim();
              await this.plugin.saveSettings();
            }),
        )
        .addText((text) =>
          text
            .setPlaceholder("Destination folder")
            .setValue(category.folder)
            .onChange(async (value) => {
              category.folder = value.trim();
              await this.plugin.saveSettings();
            }),
        )
        .addText((text) =>
          text
            .setPlaceholder("Template path")
            .setValue(category.templatePath)
            .onChange(async (value) => {
              category.templatePath = value.trim();
              await this.plugin.saveSettings();
            }),
        )
        .addExtraButton((button) =>
          button
            .setIcon("trash")
            .setTooltip("Remove category")
            .onClick(async () => {
              settings.categories.splice(index, 1);
              await this.plugin.saveSettings();
              this.display();
            }),
        );
    });

    new Setting(containerEl).addButton((button) =>
      button.setButtonText("Add category").onClick(async () => {
        settings.categories.push({ name: "", folder: "", templatePath: "" });
        await this.plugin.saveSettings();
        this.display();
      }),
    );
  }
}
