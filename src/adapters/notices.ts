import { Notice } from "obsidian";

export function showError(prefix: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[worldbuilding-assistant] ${prefix}:`, error);
  new Notice(`${prefix}: ${message}`, 10000);
}
