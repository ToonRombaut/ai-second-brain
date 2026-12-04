#!/usr/bin/env node
// PreToolUse hook. Houdt de CLAUDE.md in de projectroot onder een woordbudget.
//
// Waarom: CLAUDE.md groeit per incident met een regel plus achtergrond, voorbeeld en datum.
// Proza hield dat niet tegen, dus dit is de harde grens. De router moet kort blijven; de regel
// zelf staat in CLAUDE.md, de achtergrond in het domeinbestand in references/werkregels/.
//
// Wat de hook doet (Write, Edit en MultiEdit op de CLAUDE.md in de projectroot):
//   1. Rekent de woordtelling uit van het bestand NA de wijziging.
//   2. Ligt die boven het budget en hoger dan de huidige telling: deny met een melding.
//   3. Al het andere gaat door. Een wijziging die inkort wordt nooit geblokkeerd, ook niet als
//      het bestand nog boven budget zit. Bij elke fout in de hook zelf: doorlaten.
//
// Telmethode: split op witruimte, gelijk aan `wc -w`.
//
// Budget: standaard 4000 woorden, overschrijfbaar met `claudeMdBudget` in .claude/aios.json
// (positief geheel getal).

import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { emitDeny, projectDir, readConfig } from "./lib/runtime.mjs";

const DEFAULT_BUDGET = 4000;

export function countWords(text) {
  return String(text).split(/\s+/).filter(Boolean).length;
}

function norm(p) {
  // Git Bash geeft /c/pad, Windows geeft C:\pad: allebei naar c:/pad.
  const unix = /^\/([a-zA-Z])\//.exec(p);
  if (unix) p = `${unix[1]}:/${p.slice(3)}`;
  return resolve(p).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
}

function isRootClaudeMd(filePath, root) {
  if (!filePath) return false;
  if (basename(filePath).toLowerCase() !== "claude.md") return false;
  return norm(dirname(resolve(filePath))) === root;
}

function readCurrent(filePath) {
  try {
    return readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function applyEdit(text, oldString, newString, replaceAll) {
  if (typeof oldString !== "string" || typeof newString !== "string" || oldString === "") return null;
  if (!text.includes(oldString)) return null;
  // split/join in plaats van replace, zodat $& en $1 in new_string niet geïnterpreteerd worden.
  if (replaceAll) return text.split(oldString).join(newString);
  const i = text.indexOf(oldString);
  return text.slice(0, i) + newString + text.slice(i + oldString.length);
}

function budget(root) {
  const value = Number(readConfig(root).claudeMdBudget);
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_BUDGET;
}

function main() {
  let payload;
  try {
    payload = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  if (!payload) return;

  const tool = payload.tool_name || "";
  if (tool !== "Write" && tool !== "Edit" && tool !== "MultiEdit") return;

  const input = payload.tool_input || {};
  const filePath = input.file_path;
  const rootDir = projectDir(payload);
  const root = norm(rootDir);
  if (!isRootClaudeMd(filePath, root)) return;

  const current = readCurrent(filePath);
  let next;
  if (tool === "Write") {
    if (typeof input.content !== "string") return;
    next = input.content;
  } else {
    if (current === null) return;
    next = current;
    const edits = tool === "MultiEdit" ? input.edits : [input];
    if (!Array.isArray(edits)) return;
    for (const e of edits) {
      next = applyEdit(next, e.old_string, e.new_string, Boolean(e.replace_all));
      if (next === null) return; // Edit faalt zelf wel; niet onze zaak.
    }
  }

  const before = current === null ? 0 : countWords(current);
  const after = countWords(next);
  const limit = budget(rootDir);
  if (after <= limit || after <= before) return;

  emitDeny(
    "PreToolUse",
    `CLAUDE.md-budget: deze wijziging brengt CLAUDE.md van ${before} naar ${after} woorden, budget is ${limit}. ` +
      "Hou in CLAUDE.md enkel de regel zelf in hoogstens twee zinnen; verhuis achtergrond, incident en voorbeeld " +
      "naar het domeinbestand in references/werkregels/. Inkorten wordt nooit geblokkeerd.",
  );
}

if (process.argv[1] && /claude-md-budget\.mjs$/.test(process.argv[1])) {
  try {
    main();
  } catch {
    // Een kapotte hook mag nooit een tool-call tegenhouden.
  }
}
