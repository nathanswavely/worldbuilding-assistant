// Builds the plugin and copies it into the live test vault for manual testing.
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const TEST_VAULT_PLUGIN_DIR = String.raw`C:\Users\natha\Obsidian\plugin-test\.obsidian\plugins\worldbuilding-assistant`;

execSync("node esbuild.config.mjs production", { stdio: "inherit" });

mkdirSync(TEST_VAULT_PLUGIN_DIR, { recursive: true });
for (const file of ["main.js", "manifest.json", "styles.css"]) {
  if (existsSync(file)) {
    copyFileSync(file, join(TEST_VAULT_PLUGIN_DIR, file));
    console.log(`Copied ${file}`);
  }
}
console.log(`Installed into ${TEST_VAULT_PLUGIN_DIR}`);
