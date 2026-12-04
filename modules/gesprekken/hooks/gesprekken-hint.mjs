#!/usr/bin/env node
// UserPromptSubmit-hook. Herkent welke klanten je in je bericht noemt (volgens
// references/gesprekken/klanten.json) en meldt per klant welke gesprekken er in
// references/gesprekken/INDEX.md staan. Zo weet Claude dat er gesprekken bestaan, zonder dat
// hij ze bij elke beurt hoeft te doorzoeken. Geen klant genoemd of geen items: geen uitvoer.
//
// Installatie: kopieer dit bestand naar .claude/hooks/gesprekken-hint.mjs en zet het
// hookblok uit modules/gesprekken/README.md in .claude/settings.json.
//
// Faalt open: dit script blokkeert of vertraagt een bericht nooit. Alles zit in try/catch en
// het proces sluit altijd met exit 0. Het script heeft geen andere bestanden nodig.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Algemene woorden die als eerste woord van een klantnaam nooit mogen matchen.
const STOPWOORDEN = new Set([
  "the", "and", "van", "der", "den", "de", "het", "een", "en", "of", "voor", "met",
  "group", "groep", "bureau", "design", "events", "event", "company", "site", "website",
  "studio", "shop", "service", "services", "consulting", "solutions", "media", "agency",
  "agentschap", "bedrijf", "firma", "familie", "mevrouw", "meneer", "dhr", "mevr",
]);

const RECHTSVORMEN = new Set(["bv", "bvba", "nv", "commv", "vzw", "srl", "sa", "cvba", "gcv", "vof", "llc", "ltd", "gmbh", "inc"]);

// Waarden in de Klant-kolom die geen klant zijn.
const GEEN_KLANT = new Set(["geen", "meerdere", "intern", "-", ""]);

const MAX_KLANTEN = 3;
const MAX_ITEMS = 5;

export function normaliseer(tekst) {
  return String(tekst)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function zonderHaakjes(naam) {
  return String(naam).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
}

/** Genormaliseerde naam zonder haakjes, leestekens en rechtsvormen. */
export function kernNaam(naam) {
  return normaliseer(zonderHaakjes(naam))
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !RECHTSVORMEN.has(w))
    .join(" ");
}

// Een telefoonnummer of mailadres is een alias voor de aliasmap, geen zoekterm voor een prompt.
const isContactgegeven = (alias) => /@/.test(alias) || /^\+?[\d\s().\-/]{7,}$/.test(alias);

/**
 * Bouwt per klant de zoektermen uit klanten.json.
 * @returns {Array<{slug:string,naam:string,kernen:Set<string>,termen:string[]}>}
 */
export function bouwKlanten(klantenJson) {
  const lijst = [];
  const klanten = klantenJson && typeof klantenJson === "object" ? klantenJson.klanten : null;
  if (!klanten || typeof klanten !== "object") return lijst;
  for (const [slug, k] of Object.entries(klanten)) {
    if (!k || typeof k !== "object") continue;
    const naam = String(k.naam ?? slug);
    const aliassen = (Array.isArray(k.aliassen) ? k.aliassen : []).map(String);
    const termen = new Set();
    const kernen = new Set([normaliseer(slug)]);

    const kern = kernNaam(naam);
    if (kern && !STOPWOORDEN.has(kern)) termen.add(kern);
    if (kern) kernen.add(kern);
    const zonderStreepjes = kern.replace(/[-.]/g, "");
    if (zonderStreepjes !== kern && zonderStreepjes.length >= 3) termen.add(zonderStreepjes);
    const woorden = kern.split(" ").filter(Boolean);
    // Het eerste woord alleen bij een naam van meerdere woorden en als het geen algemeen woord is.
    if (woorden.length > 1 && woorden[0].length >= 4 && !STOPWOORDEN.has(woorden[0])) termen.add(woorden[0]);

    for (const alias of aliassen) {
      const aliasKern = kernNaam(alias);
      if (aliasKern) kernen.add(aliasKern);
      if (isContactgegeven(alias)) continue;
      if (aliasKern.length >= 3 && !STOPWOORDEN.has(aliasKern)) termen.add(aliasKern);
    }
    lijst.push({ slug, naam, kernen, termen: [...termen] });
  }
  return lijst;
}

function splitRij(regel) {
  const cellen = regel.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
  if (cellen[0] === "") cellen.shift();
  if (cellen.length && cellen[cellen.length - 1] === "") cellen.pop();
  return cellen;
}

/** Leest INDEX.md: een tabelrij heeft een datum vooraan, de klant(en) in de voorlaatste cel en een link achteraan. */
export function parseIndex(tekst) {
  const rijen = [];
  for (const regel of String(tekst).split(/\r?\n/)) {
    if (!regel.trim().startsWith("|")) continue;
    const cellen = splitRij(regel);
    if (cellen.length < 4) continue;
    const datum = cellen[0];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) continue;
    const link = /\]\(([^)]+)\)/.exec(cellen[cellen.length - 1]);
    if (!link) continue;
    const klanten = cellen[cellen.length - 2]
      .split(",")
      .map((k) => k.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim())
      .filter((k) => !GEEN_KLANT.has(normaliseer(k)));
    if (!klanten.length) continue;
    rijen.push({ datum, klanten, pad: link[1] });
  }
  return rijen;
}

function termMatcht(prompt, term) {
  const patroon = term.split(/\s+/).map(escapeRegex).join("\\s+");
  return new RegExp(`(?<![a-z0-9])${patroon}(?![a-z0-9])`).test(prompt);
}

/**
 * Bouwt de contextregels voor een prompt. Lege string = geen match.
 * @param {string} promptTekst
 * @param {object} klantenJson inhoud van klanten.json
 * @param {string} indexTekst inhoud van INDEX.md
 * @param {(slug:string)=>boolean} [heeftKlantpagina]
 */
export function bouwHint(promptTekst, klantenJson, indexTekst, heeftKlantpagina = () => false) {
  const prompt = normaliseer(promptTekst);
  if (!prompt.trim()) return "";
  const rijen = parseIndex(indexTekst);
  const regels = [];
  for (const klant of bouwKlanten(klantenJson)) {
    if (regels.length >= MAX_KLANTEN) break;
    if (!klant.termen.some((t) => termMatcht(prompt, t))) continue;
    const items = rijen
      .filter((r) => r.klanten.some((k) => klant.kernen.has(kernNaam(k)) || klant.kernen.has(normaliseer(k))))
      .sort((a, b) => (a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0))
      .slice(0, MAX_ITEMS);
    if (!items.length) continue;
    const lijst = items.map((r) => `${r.datum} (references/gesprekken/${r.pad})`).join(", ");
    const pagina = heeftKlantpagina(klant.slug) ? ` Klantpagina: references/gesprekken/klanten/${klant.slug}.md.` : "";
    regels.push(`Gesprekken over ${klant.naam} in references/gesprekken: ${lijst}.${pagina} Lees ze enkel als de vraag erom vraagt.`);
  }
  return regels.join("\n");
}

function main() {
  const payload = JSON.parse(readFileSync(0, "utf8"));
  const prompt = String(payload?.prompt ?? "");
  if (!prompt) return;
  const root = process.env.CLAUDE_PROJECT_DIR || payload?.cwd || process.cwd();
  const kb = join(root, "references", "gesprekken");
  const klanten = JSON.parse(readFileSync(join(kb, "klanten.json"), "utf8"));
  const index = readFileSync(join(kb, "INDEX.md"), "utf8");
  const hint = bouwHint(prompt, klanten, index, (slug) => existsSync(join(kb, "klanten", `${slug}.md`)));
  if (hint) {
    process.stdout.write(
      JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: hint } }),
    );
  }
}

function draaitAlsScript() {
  try {
    return process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (draaitAlsScript()) {
  try {
    main();
  } catch {
    // faalt open
  }
  process.exitCode = 0;
}
