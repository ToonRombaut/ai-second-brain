// Gedeelde helpers voor de bronscripts: het genormaliseerde gespreksformaat,
// slugs, hashes en het wegschrijven naar inbox/gesprekken/<bron>/.
// Alleen Node-stdlib. Beschrijving van het formaat: ../bronnen/README.md

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";

export const BRONNEN = ["whatsapp", "fireflies", "handmatig"];

/** Kleine letters, geen accenten, woorden met een streepje ertussen. */
export function slug(tekst, max = 60) {
  return String(tekst ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

export function sha(tekst, lengte = 16) {
  return createHash("sha1").update(String(tekst)).digest("hex").slice(0, lengte);
}

const twee = (n) => String(n).padStart(2, "0");

/** Lokale tijd als JJJJ-MM-DDTUU:MM:SS (zonder tijdzone). */
export function lokaalIso(datum) {
  const d = datum instanceof Date ? datum : new Date(datum);
  return (
    `${d.getFullYear()}-${twee(d.getMonth() + 1)}-${twee(d.getDate())}` +
    `T${twee(d.getHours())}:${twee(d.getMinutes())}:${twee(d.getSeconds())}`
  );
}

export function vandaag() {
  return lokaalIso(new Date()).slice(0, 10);
}

/** Projectmap: --root, dan AIOS_ROOT, dan de huidige map. */
export function bepaalRoot(argsRoot, env = process.env) {
  return resolve(argsRoot || env.AIOS_ROOT || process.cwd());
}

/** Eenvoudige argumentparser: --sleutel waarde, --vlag, en losse argumenten. */
export function leesArgs(argv) {
  const opties = {};
  const los = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const naam = a.slice(2);
      const volgende = argv[i + 1];
      if (volgende === undefined || volgende.startsWith("--")) {
        opties[naam] = true;
      } else {
        opties[naam] = volgende;
        i++;
      }
    } else {
      los.push(a);
    }
  }
  return { opties, los };
}

/**
 * Controleert een gesprek tegen het genormaliseerde formaat.
 * @returns {string[]} lijst met fouten, leeg als alles klopt
 */
export function valideer(g) {
  const fouten = [];
  if (!g || typeof g !== "object") return ["geen object"];
  if (!BRONNEN.includes(g.bron)) fouten.push("bron onbekend");
  for (const veld of ["extern_id", "chat_id", "titel"]) {
    if (typeof g[veld] !== "string" || !g[veld]) fouten.push(`${veld} ontbreekt`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g.datum ?? "")) fouten.push("datum ongeldig");
  if (!Array.isArray(g.deelnemers)) fouten.push("deelnemers ontbreekt");
  if (!("klant_hint" in g)) fouten.push("klant_hint ontbreekt");
  if (!Array.isArray(g.berichten)) {
    fouten.push("berichten ontbreekt");
  } else {
    g.berichten.forEach((b, i) => {
      if (!b || typeof b.tekst !== "string") fouten.push(`bericht ${i}: tekst ontbreekt`);
      if (!("tijd" in b) || !("afzender" in b)) fouten.push(`bericht ${i}: tijd of afzender ontbreekt`);
    });
  }
  return fouten;
}

/**
 * Schrijft een gesprek naar <root>/inbox/gesprekken/<bron>/<datum>-<slug>-<hash>.json.
 * Schrijft eerst een tijdelijk bestand en hernoemt dat, zodat er nooit een half bestand staat.
 * @returns {string} het pad van het bestand
 */
export function schrijfGesprek(root, gesprek) {
  const fouten = valideer(gesprek);
  if (fouten.length) throw new Error(`Gesprek ongeldig: ${fouten.join(", ")}`);
  const map = join(root, "inbox", "gesprekken", gesprek.bron);
  mkdirSync(map, { recursive: true });
  const naam = `${gesprek.datum}-${slug(gesprek.chat_id, 40)}-${sha(gesprek.extern_id, 8)}.json`;
  const pad = join(map, naam);
  const tmp = `${pad}.tmp`;
  writeFileSync(tmp, JSON.stringify(gesprek, null, 2) + "\n", "utf8");
  renameSync(tmp, pad);
  return pad;
}
