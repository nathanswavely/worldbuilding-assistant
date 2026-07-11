/**
 * API-key access via Obsidian's secret storage (system keychain, v1.11.4+).
 * The creator picks or creates a keychain secret through SecretComponent in
 * the settings UI; settings store only that secret's ID. The key value
 * itself never touches data.json.
 */
import type { App } from "obsidian";

export function getAnthropicApiKey(app: App, secretId: string): string | null {
  if (secretId === "") return null;
  return app.secretStorage.getSecret(secretId);
}
