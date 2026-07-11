/**
 * API-key access via Obsidian's secret storage (system keychain, v1.11.4+).
 * The key must never touch data.json.
 */
import type { App } from "obsidian";

const ANTHROPIC_KEY_SECRET_ID = "worldbuilding-assistant-anthropic-key";

export function getAnthropicApiKey(app: App): string | null {
  return app.secretStorage.getSecret(ANTHROPIC_KEY_SECRET_ID);
}

export function setAnthropicApiKey(app: App, value: string): void {
  app.secretStorage.setSecret(ANTHROPIC_KEY_SECRET_ID, value);
}
