#!/usr/bin/env node
// PreToolUse hook. Vraagt eerst toestemming voordat een tool iets naar buiten verstuurt
// (mail, bericht, reactie), zodat jij inhoud en ontvanger kunt nakijken.
//
// LET OP: dit is een vangnet op bekende verzendtools, geen garantie. De hook herkent een
// tool aan zijn naam. Een verzendtool met een naam die hieronder niet matcht, glipt erdoor.
// Zet daarom voor je concrete verzendtools ook `permissions.ask` in .claude/settings.json,
// bijvoorbeeld:
//   "permissions": { "ask": ["mcp__jouw-mailserver__send_email"] }
// Die lijst is de harde route; deze hook vangt wat je vergeet.
//
// Wat telt als verzendtool (hoofdletterongevoelig, op het deel van de toolnaam na de laatste
// "__"): de naam bevat "send", of eindigt op "_reply" of "_forward". Een naam met "draft"
// is een concept en gaat door, behalve "senddraft" of "send_draft": dat verstuurt het
// concept wel degelijk. De ingebouwde SendMessage (praten met een subagent) blijft vrij.
//
// Instellingen in .claude/aios.json (allebei een array met regex-teksten, hoofdletterongevoelig;
// een tekst die geen geldige regex is, wordt als gewone tekst gezocht):
//   uitgaandExtra: extra patronen die ook een vraag oproepen. Worden getoetst aan de volledige
//                  toolnaam, bijvoorbeeld "slack__post" of "^mcp__crm__.*(notify|publish)".
//   uitgaandVrij:  patronen die nooit een vraag oproepen, bijvoorbeeld "^mcp__intern__send_log$".
//                  Vrijstelling wint van alles.
//
// De matcher in settings.json beperkt deze hook tot MCP-tools ("mcp__.*"). Wil je ook een
// andere toolnaam afvangen, pas dan de matcher aan.
//
// Een kapotte hook laat altijd door; enkel de bewuste ask is een onderbreking.

import { readFileSync } from "node:fs";
import { emitAsk, projectDir, readConfig } from "./lib/runtime.mjs";

const REASON = "Dit verstuurt iets naar buiten. Klopt de inhoud en de ontvanger?";

function toRegex(text) {
  try {
    return new RegExp(text, "i");
  } catch {
    return new RegExp(String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  }
}

function patterns(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((v) => typeof v === "string" && v.trim()).map(toRegex);
}

/** Het deel van de toolnaam na de laatste "__" (de naam van de tool zelf, zonder servernaam). */
function toolPart(name) {
  const i = name.lastIndexOf("__");
  return i >= 0 ? name.slice(i + 2) : name;
}

/** Is dit een verzendtool volgens de ingebouwde regels? */
export function isBuiltinOutgoing(name) {
  const part = toolPart(String(name || ""));
  if (part === "SendMessage") return false;
  const lower = part.toLowerCase();
  const sends = lower.includes("send") || lower.endsWith("_reply") || lower.endsWith("_forward");
  if (!sends) return false;
  if (lower.includes("draft") && !/send_?draft/.test(lower)) return false;
  return true;
}

/** Beslist voor een toolnaam en een config of er gevraagd moet worden. */
export function needsAsk(name, config = {}) {
  const full = String(name || "");
  if (!full) return false;
  if (patterns(config.uitgaandVrij).some((re) => re.test(full))) return false;
  if (isBuiltinOutgoing(full)) return true;
  return patterns(config.uitgaandExtra).some((re) => re.test(full));
}

function main() {
  let payload;
  try {
    payload = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  if (!payload || !payload.tool_name) return;
  const config = readConfig(projectDir(payload));
  if (needsAsk(payload.tool_name, config)) emitAsk("PreToolUse", REASON);
}

if (process.argv[1] && /uitgaand-poort\.mjs$/.test(process.argv[1])) {
  try {
    main();
  } catch {
    // Een kapotte hook mag nooit een tool-call tegenhouden.
  }
}
