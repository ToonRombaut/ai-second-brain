#!/usr/bin/env node
// Staat van de gesprekkenmodule in references/gesprekken/_state.json.
//
// Vorm:
// {
//   "versie": 1,
//   "last_run": "2026-12-04",                       laatste run van de skill, of null
//   "bronnen": { "fireflies": { "last_run": "..." } },  laatste geslaagde run per bron
//   "verwerkt": ["extern_id", ...],                 alles wat al in de inbox is gezet
//   "whatsapp": { "<chat_id>": { "laatste": "2026-03-14T09:05", "hashes": ["..."] } }
// }
//
// Voor WhatsApp onthouden we per chat het laatste tijdstip (op de minuut) en de hashes van
// de berichten in die minuut. Een herexport bevat de hele geschiedenis, dus alles ouder dan
// dat tijdstip is al gezien.
//
// Gebruik op de opdrachtregel:
//   node modules/gesprekken/lib/staat.mjs log <bron> <aantal> [--root <map>]
//   node modules/gesprekken/lib/staat.mjs status [--root <map>]

import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { bepaalRoot, leesArgs, vandaag } from "./formaat.mjs";

export function kbMap(root) {
  return join(root, "references", "gesprekken");
}

export function leegeStaat() {
  return { versie: 1, last_run: null, bronnen: {}, verwerkt: [], whatsapp: {} };
}

/** Leest de staat. Ontbreekt het bestand of is het kapot, dan krijg je een lege staat. */
export function leesStaat(root) {
  try {
    const ruw = JSON.parse(readFileSync(join(kbMap(root), "_state.json"), "utf8"));
    if (!ruw || typeof ruw !== "object" || Array.isArray(ruw)) return leegeStaat();
    return {
      ...leegeStaat(),
      ...ruw,
      bronnen: ruw.bronnen && typeof ruw.bronnen === "object" ? ruw.bronnen : {},
      verwerkt: Array.isArray(ruw.verwerkt) ? ruw.verwerkt : [],
      whatsapp: ruw.whatsapp && typeof ruw.whatsapp === "object" ? ruw.whatsapp : {},
    };
  } catch {
    return leegeStaat();
  }
}

export function schrijfStaat(root, staat) {
  const map = kbMap(root);
  mkdirSync(map, { recursive: true });
  const pad = join(map, "_state.json");
  const tmp = `${pad}.tmp`;
  writeFileSync(tmp, JSON.stringify(staat, null, 2) + "\n", "utf8");
  renameSync(tmp, pad);
}

export function isVerwerkt(staat, externId) {
  return staat.verwerkt.includes(externId);
}

export function markeerVerwerkt(staat, externId) {
  if (!staat.verwerkt.includes(externId)) staat.verwerkt.push(externId);
}

export function chatStaat(staat, chatId) {
  return staat.whatsapp[chatId] ?? { laatste: null, hashes: [] };
}

/** Zet het laatste tijdstip (minuut) en de hashes van die minuut voor een chat. */
export function zetChatStaat(staat, chatId, laatste, hashes) {
  staat.whatsapp[chatId] = { laatste, hashes: [...hashes] };
}

export function zetBronRun(staat, bron, datum) {
  staat.bronnen[bron] = { ...(staat.bronnen[bron] ?? {}), last_run: datum };
}

/** Schrijft een regel in runs.log en zet last_run. Ook bij nul nieuwe items. */
export function logRun(root, bron, aantal, datum = vandaag()) {
  const map = kbMap(root);
  mkdirSync(map, { recursive: true });
  appendFileSync(join(map, "runs.log"), `${datum} | ${bron} | ${aantal} nieuw\n`, "utf8");
  const staat = leesStaat(root);
  staat.last_run = datum;
  schrijfStaat(root, staat);
}

function main() {
  const { opties, los } = leesArgs(process.argv.slice(2));
  const root = bepaalRoot(opties.root);
  const [commando, bron, aantal] = los;
  if (commando === "log") {
    if (!bron || aantal === undefined || Number.isNaN(Number(aantal))) {
      console.error("Gebruik: staat.mjs log <bron> <aantal> [--root <map>]");
      process.exit(1);
    }
    logRun(root, bron, Number(aantal));
    console.log(`Run gelogd: ${bron}, ${Number(aantal)} nieuw.`);
  } else if (commando === "status") {
    const staat = leesStaat(root);
    console.log(
      JSON.stringify(
        {
          last_run: staat.last_run,
          bronnen: staat.bronnen,
          verwerkt: staat.verwerkt.length,
          whatsapp_chats: Object.keys(staat.whatsapp).length,
          state_bestaat: existsSync(join(kbMap(root), "_state.json")),
        },
        null,
        2,
      ),
    );
  } else {
    console.error("Gebruik: staat.mjs log <bron> <aantal> | status  [--root <map>]");
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
