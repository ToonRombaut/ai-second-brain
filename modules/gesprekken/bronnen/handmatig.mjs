#!/usr/bin/env node
// Zet een los transcript (.txt, .vtt of .srt) om naar het genormaliseerde gespreksformaat
// en schrijft het naar inbox/gesprekken/handmatig/.
//
// Gebruik:
//   node modules/gesprekken/bronnen/handmatig.mjs <bestand.txt|.vtt|.srt>
//        [--root <map>] [--klant "Naam"] [--titel "Titel"] [--datum JJJJ-MM-DD]
//        [--deelnemers "Anna, Bram"]
//
// Een .vtt of .srt heeft geen klokdatum, alleen een positie in de opname. De `tijd` van een
// bericht is dan "+UU:MM:SS" (tijd sinds de start). De datum komt uit --datum, uit de
// bestandsnaam (JJJJ-MM-DD of JJJJMMDD) of anders uit de wijzigingsdatum van het bestand.
// Een .txt mag regels als "Naam: tekst" bevatten; zonder tijden is `tijd` leeg (null).
//
// Hetzelfde bestand twee keer importeren levert niets nieuws op (hash van de inhoud).
//
// Exitcodes: 0 gelukt (ook als het al eerder was geimporteerd), 1 verkeerd gebruik of onleesbaar bestand.

import { readFileSync, statSync } from "node:fs";
import { basename, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { bepaalRoot, leesArgs, lokaalIso, schrijfGesprek, sha, slug, vandaag } from "../lib/formaat.mjs";
import { isVerwerkt, leesStaat, markeerVerwerkt, schrijfStaat, zetBronRun } from "../lib/staat.mjs";

const pad2 = (n) => String(n).padStart(2, "0");

// "Naam: tekst" met een korte naam (maximaal 4 woorden) aan de voorkant.
const SPREKER = /^([^:<>]{1,40}?):\s+(\S[\s\S]*)$/;

function bruikbareNaam(naam) {
  return naam.trim().split(/\s+/).length <= 4;
}

function splitSpreker(regel) {
  const v = /^<v\s+([^>]+)>([\s\S]*)$/i.exec(regel);
  if (v) return { afzender: v[1].trim(), tekst: v[2].replace(/<\/v>/gi, "").trim() };
  const m = SPREKER.exec(regel);
  if (m && bruikbareNaam(m[1])) return { afzender: m[1].trim(), tekst: m[2].trim() };
  return { afzender: null, tekst: regel.trim() };
}

function offset(tekst) {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/.exec(tekst.trim());
  if (!m) return null;
  const sec = Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  return `+${pad2(Math.floor(sec / 3600))}:${pad2(Math.floor((sec % 3600) / 60))}:${pad2(sec % 60)}`;
}

function voegSamen(berichten, nieuw) {
  const laatste = berichten[berichten.length - 1];
  if (laatste && laatste.afzender === nieuw.afzender) {
    laatste.tekst = `${laatste.tekst} ${nieuw.tekst}`.trim();
  } else {
    berichten.push(nieuw);
  }
}

/** Leest WebVTT en SRT. Opeenvolgende cues van dezelfde spreker worden samengevoegd. */
export function parseCues(tekst) {
  const berichten = [];
  const blokken = String(tekst).replace(/^﻿/, "").split(/\r?\n\s*\r?\n/);
  for (const blok of blokken) {
    const regels = blok.split(/\r?\n/).map((r) => r.trimEnd());
    const i = regels.findIndex((r) => r.includes("-->"));
    if (i < 0) continue;
    const start = offset(regels[i].split("-->")[0].trim());
    const inhoud = regels
      .slice(i + 1)
      .map((r) => r.replace(/<(?!v\s)[^>]+>/gi, "").trim())
      .filter(Boolean);
    if (!inhoud.length) continue;
    const { afzender, tekst: eerste } = splitSpreker(inhoud[0]);
    const tekstRegels = [eerste, ...inhoud.slice(1).map((r) => r.replace(/<\/?v[^>]*>/gi, ""))].filter(Boolean);
    if (!tekstRegels.length) continue;
    voegSamen(berichten, { tijd: start, afzender, tekst: tekstRegels.join(" ") });
  }
  return berichten;
}

/** Leest platte tekst. "Naam: tekst" begint een nieuw bericht, een lege regel sluit het af. */
export function parseTxt(tekst) {
  const berichten = [];
  let huidig = null;
  for (const regel of String(tekst).replace(/^﻿/, "").split(/\r?\n/)) {
    if (!regel.trim()) {
      huidig = null;
      continue;
    }
    const m = SPREKER.exec(regel.trim());
    if (m && bruikbareNaam(m[1])) {
      huidig = { tijd: null, afzender: m[1].trim(), tekst: m[2].trim() };
      berichten.push(huidig);
    } else if (huidig) {
      huidig.tekst += `\n${regel.trim()}`;
    } else {
      huidig = { tijd: null, afzender: null, tekst: regel.trim() };
      berichten.push(huidig);
    }
  }
  return berichten;
}

function datumUitNaam(naam) {
  let m = /(\d{4})-(\d{2})-(\d{2})/.exec(naam);
  if (!m) m = /(\d{4})(\d{2})(\d{2})/.exec(naam);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/**
 * Zet de tekst van een transcript om en schrijft het naar de inbox.
 * @returns {{geschreven: boolean, bestand?: string, reden?: string}}
 */
export function verwerkHandmatig(tekst, { bestandsnaam = "transcript.txt", root, datum, titel, klant, deelnemers, mtime } = {}) {
  const ext = extname(bestandsnaam).toLowerCase();
  const berichten = ext === ".vtt" || ext === ".srt" ? parseCues(tekst) : parseTxt(tekst);
  if (!berichten.length) return { geschreven: false, reden: "geen tekst gevonden" };

  const staat = leesStaat(root);
  const externId = `handmatig:${sha(tekst)}`;
  if (isVerwerkt(staat, externId)) return { geschreven: false, reden: "al eerder geimporteerd" };

  const basisnaam = basename(bestandsnaam, extname(bestandsnaam));
  const gekozenTitel = titel || basisnaam;
  const gekozenDatum = datum || datumUitNaam(basisnaam) || (mtime ? lokaalIso(mtime).slice(0, 10) : vandaag());
  const lijst = deelnemers
    ? String(deelnemers).split(",").map((d) => d.trim()).filter(Boolean)
    : [...new Set(berichten.map((b) => b.afzender).filter(Boolean))];

  const bestand = schrijfGesprek(root, {
    bron: "handmatig",
    extern_id: externId,
    chat_id: `handmatig-${slug(gekozenTitel) || sha(externId, 8)}`,
    datum: gekozenDatum,
    titel: gekozenTitel,
    deelnemers: lijst,
    klant_hint: klant || null,
    berichten,
  });
  markeerVerwerkt(staat, externId);
  zetBronRun(staat, "handmatig", vandaag());
  schrijfStaat(root, staat);
  return { geschreven: true, bestand };
}

function main() {
  const { opties, los } = leesArgs(process.argv.slice(2));
  const pad = los[0];
  if (!pad) {
    console.error("Gebruik: handmatig.mjs <bestand.txt|.vtt|.srt> [--root <map>] [--klant \"Naam\"] [--titel \"Titel\"] [--datum JJJJ-MM-DD] [--deelnemers \"a, b\"]");
    process.exit(1);
  }
  if (opties.datum !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(opties.datum))) {
    console.error("--datum moet de vorm JJJJ-MM-DD hebben.");
    process.exit(1);
  }
  let tekst;
  let mtime;
  try {
    tekst = readFileSync(pad, "utf8");
    mtime = statSync(pad).mtime;
  } catch (fout) {
    if (fout?.code === "ENOENT") {
      console.error(`Bestand niet gevonden: ${pad}`);
      process.exit(1);
    }
    throw fout;
  }
  const tekstOpt = (v) => (typeof v === "string" ? v : undefined);
  const r = verwerkHandmatig(tekst, {
    bestandsnaam: pad,
    root: bepaalRoot(opties.root),
    datum: tekstOpt(opties.datum),
    titel: tekstOpt(opties.titel),
    klant: tekstOpt(opties.klant),
    deelnemers: tekstOpt(opties.deelnemers),
    mtime,
  });
  if (r.geschreven) console.log(`Naar de inbox: ${r.bestand}`);
  else if (r.reden === "al eerder geimporteerd") console.log("Niets nieuws: dit transcript was al geimporteerd.");
  else {
    console.error(`Niets geschreven: ${r.reden}.`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
