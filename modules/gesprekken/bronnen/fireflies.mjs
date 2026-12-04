#!/usr/bin/env node
// Haalt meetingtranscripten op via de Fireflies GraphQL-API en schrijft ze naar
// inbox/gesprekken/fireflies/ in het formaat uit README.md (zelfde map).
//
// LET OP: de GraphQL-query hieronder is geschreven zonder live toegang tot Fireflies.
// Controleer bij het eerste gebruik de veldnamen en argumenten tegen de actuele
// Fireflies-documentatie (https://docs.fireflies.ai) en pas QUERY aan waar nodig.
//
// Gebruik:
//   node modules/gesprekken/bronnen/fireflies.mjs [--root <map>] [--sinds JJJJ-MM-DD]
//
// De sleutel komt uit FIREFLIES_API_KEY in de omgeving of in <root>/.env. Hij wordt nooit geprint.
// Zonder --sinds halen we op vanaf de laatste run van deze bron, en anders 30 dagen terug.
//
// Exitcodes: 0 gelukt (ook bij nul nieuwe transcripten), 1 geen sleutel of verkeerd gebruik,
// 2 Fireflies gaf een fout (bij een HTTP-fout wordt enkel de statuscode getoond).

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { bepaalRoot, leesArgs, lokaalIso, schrijfGesprek, vandaag } from "../lib/formaat.mjs";
import { isVerwerkt, leesStaat, markeerVerwerkt, schrijfStaat, zetBronRun } from "../lib/staat.mjs";

export const ENDPOINT = "https://api.fireflies.ai/graphql";
const PAGINA = 25;

export const QUERY = `
query Transcripten($fromDate: DateTime, $limit: Int, $skip: Int) {
  transcripts(fromDate: $fromDate, limit: $limit, skip: $skip) {
    id
    title
    date
    transcript_url
    participants
    summary {
      overview
      short_summary
    }
    sentences {
      speaker_name
      text
      start_time
    }
  }
}`;

export class FirefliesFout extends Error {
  constructor(status, bericht) {
    super(bericht);
    this.status = status;
  }
}

/** Leest een sleutel uit een .env-bestand (KEY=waarde, optioneel met aanhalingstekens). */
export function leesEnvSleutel(root, naam) {
  const pad = join(root, ".env");
  if (!existsSync(pad)) return null;
  for (const regel of readFileSync(pad, "utf8").split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(regel);
    if (m && m[1] === naam) return m[2].replace(/^(['"])(.*)\1$/, "$2") || null;
  }
  return null;
}

/** Haalt alle transcripten vanaf `sinds` (ISO-tekst) op, pagina voor pagina. */
export async function haalOp({ apiKey, sinds, fetchFn = globalThis.fetch }) {
  const alle = [];
  for (let skip = 0; ; skip += PAGINA) {
    let antwoord;
    try {
      antwoord = await fetchFn(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ query: QUERY, variables: { fromDate: sinds, limit: PAGINA, skip } }),
      });
    } catch {
      throw new FirefliesFout(0, "netwerkfout");
    }
    if (!antwoord.ok) throw new FirefliesFout(antwoord.status, `HTTP ${antwoord.status}`);
    const json = await antwoord.json();
    if (json.errors?.length) throw new FirefliesFout(200, "graphql-fout");
    const pagina = json.data?.transcripts ?? [];
    alle.push(...pagina);
    if (pagina.length < PAGINA) break;
  }
  return alle;
}

const pad2 = (n) => String(n).padStart(2, "0");

function positie(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  return `+${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
}

/** Zet een Fireflies-transcript om naar het genormaliseerde formaat. */
export function normaliseer(t) {
  const begin = Number.isFinite(Number(t.date)) && t.date !== null ? Number(t.date) : null;
  const berichten = (t.sentences ?? []).map((s) => ({
    tijd: begin === null ? positie(s.start_time) : lokaalIso(new Date(begin + (Number(s.start_time) || 0) * 1000)),
    afzender: s.speaker_name ?? null,
    tekst: String(s.text ?? "").trim(),
  }));
  const sprekers = berichten.map((b) => b.afzender).filter(Boolean);
  const deelnemers = [
    ...new Set([...(t.participants ?? []).flatMap((p) => String(p).split(",")).map((p) => p.trim()), ...sprekers].filter(Boolean)),
  ];
  const gesprek = {
    bron: "fireflies",
    extern_id: `fireflies:${t.id}`,
    chat_id: `fireflies-${t.id}`,
    datum: begin === null ? vandaag() : lokaalIso(new Date(begin)).slice(0, 10),
    titel: t.title || "Meeting",
    deelnemers,
    klant_hint: null,
    berichten,
  };
  const samenvatting = t.summary?.overview || t.summary?.short_summary;
  if (samenvatting) gesprek.samenvatting = String(samenvatting).trim();
  if (t.transcript_url) gesprek.url = t.transcript_url;
  return gesprek;
}

/**
 * Hele run, met injecteerbare omgeving zodat de tests geen netwerk nodig hebben.
 * @returns {Promise<number>} exitcode
 */
export async function uitvoer(argv, { env = process.env, fetchFn = globalThis.fetch, out = console.log, err = console.error } = {}) {
  const { opties } = leesArgs(argv);
  const root = bepaalRoot(opties.root, env);
  const apiKey = env.FIREFLIES_API_KEY || leesEnvSleutel(root, "FIREFLIES_API_KEY");
  if (!apiKey) {
    err("Geen FIREFLIES_API_KEY gevonden. Zet hem in .env of in je omgeving.");
    return 1;
  }
  if (opties.sinds !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(opties.sinds))) {
    err("--sinds moet de vorm JJJJ-MM-DD hebben.");
    return 1;
  }

  const staat = leesStaat(root);
  const dertigDagen = lokaalIso(new Date(Date.now() - 30 * 24 * 3600 * 1000)).slice(0, 10);
  const vanaf = opties.sinds || staat.bronnen.fireflies?.last_run || staat.last_run || dertigDagen;

  let transcripten;
  try {
    transcripten = await haalOp({ apiKey, sinds: `${vanaf}T00:00:00.000Z`, fetchFn });
  } catch (fout) {
    if (fout instanceof FirefliesFout) {
      err(fout.status >= 100 && fout.status !== 200 ? `Fireflies gaf een HTTP-fout: ${fout.status}.` : `Fireflies gaf een fout (${fout.message}). Controleer de query tegen de actuele documentatie.`);
      return 2;
    }
    throw fout;
  }

  let nieuw = 0;
  for (const t of transcripten) {
    const gesprek = normaliseer(t);
    if (isVerwerkt(staat, gesprek.extern_id)) continue;
    schrijfGesprek(root, gesprek);
    markeerVerwerkt(staat, gesprek.extern_id);
    nieuw++;
  }
  zetBronRun(staat, "fireflies", vandaag());
  schrijfStaat(root, staat);
  out(`Fireflies: ${nieuw === 1 ? "1 nieuw transcript" : `${nieuw} nieuwe transcripten`} naar de inbox (vanaf ${vanaf}).`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  uitvoer(process.argv.slice(2)).then((code) => process.exit(code));
}
