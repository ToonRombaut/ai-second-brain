// Gedeelde test-helpers voor de hook-tests. Draait elke hook als een echt kindproces via
// stdin/stdout, zoals Claude Code dat ook doet, in plaats van de scripts als module te
// importeren (de meeste voeren main() meteen uit bij import, en dat zou de env/stdin-simulatie
// doorkruisen).

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const HOOKS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Draait een hookscript (.mjs) als kindproces met de payload als JSON op stdin.
 * `CLAUDE_PROJECT_DIR` wordt standaard verwijderd tenzij expliciet meegegeven in `envOverrides`.
 */
export function runHook(scriptName, payload, envOverrides = {}) {
  const scriptPath = join(HOOKS_DIR, scriptName);
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  Object.assign(env, envOverrides);
  return spawnSync(process.execPath, [scriptPath], {
    input: payload === undefined ? "" : typeof payload === "string" ? payload : JSON.stringify(payload),
    encoding: "utf8",
    env,
  });
}

export function parseHookStdout(result) {
  if (!result.stdout || !result.stdout.trim()) return null;
  try {
    return JSON.parse(result.stdout);
  } catch {
    return null;
  }
}

/** Maakt een tijdelijke projectmap, optioneel met een fixture voor .claude/aios.json. */
export function makeTmpProjectDir(prefix, config) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  if (config !== undefined && config !== null) writeAiosJson(dir, config);
  return dir;
}

/** Schrijft .claude/aios.json in de projectmap; een string wordt letterlijk weggeschreven. */
export function writeAiosJson(dir, config) {
  mkdirSync(join(dir, ".claude"), { recursive: true });
  writeFileSync(join(dir, ".claude", "aios.json"), typeof config === "string" ? config : JSON.stringify(config));
}

export function cleanupTmpDir(dir) {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // best effort
  }
}

/** Pad met voorwaartse slashes, zodat het in een shellcommando past op elk platform. */
export const fwd = (p) => String(p).replace(/\\/g, "/");

export const denied = (result) => parseHookStdout(result)?.hookSpecificOutput?.permissionDecision === "deny";
export const asked = (result) => parseHookStdout(result)?.hookSpecificOutput?.permissionDecision === "ask";
