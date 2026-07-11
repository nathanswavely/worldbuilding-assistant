import { Plugin, requestUrl } from "obsidian";
import type { Analyzer } from "./core/analyzer";
import { analyzeInbox } from "./adapters/analyze";
import { registerCommands } from "./adapters/commands";
import { registerProtocolHandler } from "./adapters/protocol";
import { getAnthropicApiKey } from "./adapters/secrets";
import { DEFAULT_SETTINGS, WASettingTab, type WASettings } from "./adapters/settings";
import { AnthropicAnalyzer, type HttpPost } from "./providers/anthropic";

export default class WorldbuildingAssistantPlugin extends Plugin {
  override settings: WASettings = DEFAULT_SETTINGS;

  override async onload(): Promise<void> {
    await this.loadSettings();
    this.addSettingTab(new WASettingTab(this.app, this));
    registerCommands(this);
    registerProtocolHandler(this);
    // The ribbon click is "start triage": analyze the whole Inbox.
    this.addRibbonIcon("inbox", "Analyze inbox", () => void analyzeInbox(this));
  }

  /**
   * The provider seam (ADR-0002): everything behind the Analyzer interface
   * is swappable — an OpenAI-compatible or MCP/agent provider slots in here
   * based on future settings.
   */
  buildAnalyzer(): Analyzer {
    return new AnthropicAnalyzer({
      getApiKey: async () => {
        const key = getAnthropicApiKey(this.app, this.settings.apiKeySecretId);
        if (!key) {
          throw new Error(
            "No Anthropic API key configured — pick or create one in the plugin settings.",
          );
        }
        return key;
      },
      model: this.settings.model,
      httpPost: this.httpPost,
    });
  }

  /** Obsidian's requestUrl avoids CORS and works on mobile. */
  private httpPost: HttpPost = async (url, headers, body) => {
    const response = await requestUrl({
      url,
      method: "POST",
      headers,
      body: JSON.stringify(body),
      throw: false,
    });
    let parsed: unknown;
    try {
      parsed = response.json;
    } catch {
      parsed = { error: { message: response.text } };
    }
    return { status: response.status, body: parsed };
  };

  async loadSettings(): Promise<void> {
    const stored = (await this.loadData()) as Partial<WASettings> | null;
    this.settings = { ...DEFAULT_SETTINGS, ...stored };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}
