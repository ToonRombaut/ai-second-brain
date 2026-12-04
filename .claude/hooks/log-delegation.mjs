#!/usr/bin/env node
// PreToolUse hook op Agent. Doet twee dingen:
//   1. Logt elke delegatie naar .claude/state/delegation.jsonl (tijd, subagent_type, model,
//      sessie, description), zodat je kunt nagaan of het delegeren in de praktijk gebeurt
//      zonder transcripts te moeten doorzoeken.
//   2. Waarschuwt wanneer general-purpose gekozen wordt. Die heeft de gedragsinstructies van
//      de eigen workers niet; de geldige workers volgen uit de bestandsnamen in
//      .claude/agents/. Wordt general-purpose met model opus of fable gevraagd (het duurste
//      pad), dan weigert de hook en gaat zwaar denkwerk naar worker-heavy.
//
// Een deny is geen crash: de hoofdloop krijgt de reden terug en herhaalt de call. Loggen en
// waarschuwen falen open: een kapotte hook laat altijd door.

import { appendFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { emitDeny, projectDir as rootDir } from "./lib/runtime.mjs";

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return null;
  }
}

/** Geldige workers: de bestandsnamen (zonder .md) in .claude/agents/ die met "worker-" beginnen. */
export function workerNames(projectDir) {
  try {
    return readdirSync(join(projectDir, ".claude", "agents"))
      .filter((f) => f.endsWith(".md") && f.startsWith("worker-"))
      .map((f) => f.slice(0, -3))
      .sort();
  } catch {
    return [];
  }
}

function main() {
  const payload = readStdin();
  if (!payload) return;

  const input = payload.tool_input || {};
  const type = input.subagent_type || "(default)";
  // CLAUDE_PROJECT_DIR eerst, niet payload.cwd: die volgt een cd naar een submap.
  const projectDir = rootDir(payload);

  // Loggen mag nooit de tool-call breken.
  try {
    const logPath = join(projectDir, ".claude", "state", "delegation.jsonl");
    mkdirSync(dirname(logPath), { recursive: true });
    appendFileSync(
      logPath,
      JSON.stringify({
        ts: new Date().toISOString(),
        subagent_type: type,
        model: input.model || null,
        session_id: payload.session_id || null,
        description: input.description || null,
      }) + "\n",
      "utf8",
    );
  } catch {
    // stil doorgaan
  }

  if (type === "general-purpose" && ["fable", "opus"].includes(String(input.model || "").toLowerCase())) {
    emitDeny(
      "PreToolUse",
      "Routing: general-purpose op " + input.model + " is het duurste pad. Zwaar denkwerk gaat naar worker-heavy; " +
        "laat het model weg als general-purpose echt nodig is.",
    );
    return;
  }

  if (type === "general-purpose") {
    const workers = workerNames(projectDir);
    process.stdout.write(
      JSON.stringify({
        systemMessage:
          "Routing: general-purpose mist de gedragsinstructies van de workers. Controleer dat de subtaak echt " +
          "tools nodig had die de workers niet hebben (bijvoorbeeld WebSearch of WebFetch)" +
          (workers.length ? "; anders " + workers.join(", ") + "." : "."),
      }),
    );
  }
}

try {
  main();
} catch {
  // Een kapotte hook mag nooit een tool-call tegenhouden.
}
