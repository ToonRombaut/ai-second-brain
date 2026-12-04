#!/usr/bin/env node
// Gedeelde helpers voor de hooks: projectmap, instellingen uit .claude/aios.json,
// het shellcommando uit een payload en de drie uitvoervormen van een hook.
//
// Alle hooks falen open: gaat hier iets mis (kapotte JSON, ontbrekend bestand), dan
// geeft een helper een neutrale waarde terug en blokkeert er niets.

import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Projectmap: CLAUDE_PROJECT_DIR als die gezet is, anders de cwd uit de payload, anders process.cwd(). */
export function projectDir(payload) {
  return process.env.CLAUDE_PROJECT_DIR || (payload && payload.cwd) || process.cwd();
}

/**
 * Instellingen uit `.claude/aios.json` in de projectmap. Ontbreekt het bestand of is het
 * geen geldige JSON, dan is het resultaat een leeg object.
 */
export function readConfig(root) {
  try {
    const parsed = JSON.parse(readFileSync(join(root, ".claude", "aios.json"), "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

const SHELL_TOOLS = new Set(["Bash", "PowerShell"]);

/** Shell-commando uit de payload, of null als dit geen shell-call is. */
export function shellCommand(payload) {
  const tool = payload && payload.tool_name;
  if (!SHELL_TOOLS.has(tool)) return null;
  return (payload && payload.tool_input && payload.tool_input.command) || null;
}

/** Schrijfdoelen uit de payload: voor de Write-tool één item met het bestandspad, anders niets. */
export function writeTargets(payload) {
  const input = (payload && payload.tool_input) || {};
  if (payload && payload.tool_name === "Write" && input.file_path) {
    return [{ path: input.file_path, added: true }];
  }
  return [];
}

function emitDecision(event, decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: event,
        permissionDecision: decision,
        permissionDecisionReason: reason,
      },
    }),
  );
}

/** PreToolUse-deny: de tool-call wordt geweigerd en Claude krijgt de reden terug. */
export function emitDeny(event, reason) {
  emitDecision(event, "deny", reason);
}

/** PreToolUse-ask: de gebruiker moet de tool-call eerst goedkeuren. */
export function emitAsk(event, reason) {
  emitDecision(event, "ask", reason);
}

/** Context-injectie voor het volgende model-antwoord. */
export function emitContext(event, text) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: event,
        additionalContext: text,
      },
    }),
  );
}
