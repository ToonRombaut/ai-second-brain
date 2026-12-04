#!/usr/bin/env node
// Leest een WhatsApp-export (.txt of .zip) en schrijft per gesprek een JSON-bestand naar
// inbox/gesprekken/whatsapp/ in het formaat uit README.md (zelfde map).
//
// Gebruik:
//   node modules/gesprekken/bronnen/whatsapp-export.mjs <export.txt|export.zip>
//        [--root <map>]            projectmap (standaard: huidige map)
//        [--volgorde dmy|mdy]      dag/maand of maand/dag, enkel nodig als het bestand dubbelzinnig is
//        [--stilte-uren 8]         een stilte langer dan dit begint een nieuw gesprek
//        [--klant "Naam"]          klanthint, anders uit de bestandsnaam
//
// Een herexport bevat de hele geschiedenis. Daarom onthouden we per chat het laatste tijdstip
// plus de hashes van die minuut (lib/staat.mjs) en schrijven we alleen wat nieuw is.
//
// Exitcodes: 0 gelukt (ook als er niets nieuw was), 1 verkeerd gebruik of onleesbaar bestand,
// 3 datumvolgorde dubbelzinnig en niet opgegeven (er is niets geschreven).

import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { inflateRawSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import { bepaalRoot, leesArgs, schrijfGesprek, sha, slug, vandaag } from "../lib/formaat.mjs";
import {
  chatStaat,
  leesStaat,
  markeerVerwerkt,
  schrijfStaat,
  zetBronRun,
  zetChatStaat,
} from "../lib/staat.mjs";

// Richtingstekens en andere onzichtbare tekens die WhatsApp tussen de regels zet.
const ONZICHTBAAR = /[​-‏‪-‮⁠-⁩﻿]/g;

export function schoon(tekst) {
  return String(tekst).replace(ONZICHTBAAR, "").replace(/[  ]/g, " ");
}

// 14/03/2026, 09:05 - Naam: tekst      (Android)
// [14/03/2026, 09:05:10] Naam: tekst   (iOS)
// Varianten: - of . in de datum, 2-cijferig jaar, AM/PM, jaar eerst (2026-03-14).
const KOP =
  /^\[?(\d{1,4})[/.\-](\d{1,2})[/.\-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\]?\s*(?:-\s*)?(.*)$/;

const MEDIA = [
  /^<?\s*(media|afbeelding|video|audio|sticker|gif|document|image|contact(kaart| card)?|locatie|location)\s+(weggelaten|omitted)\s*>?$/i,
  /^<\s*(attached|bijgevoegd):[^>]*>$/i,
  /^\S+\.(jpe?g|png|webp|mp4|mov|opus|m4a|pdf|vcf|docx?|xlsx?)\s*\((bestand bijgevoegd|file attached)\)$/i,
];

const SYSTEEM_TEKST = [
  /end-to-end (versleuteld|encrypted)/i,
  /beveiligingscode|security code/i,
];

const pad2 = (n) => String(n).padStart(2, "0");

function ruweEntries(tekst) {
  const entries = [];
  let huidig = null;
  const regels = schoon(tekst).replace(/^﻿/, "").split(/\r?\n/);
  for (const regel of regels) {
    const m = KOP.exec(regel);
    if (m) {
      huidig = {
        a: Number(m[1]),
        aLang: m[1].length === 4,
        b: Number(m[2]),
        c: Number(m[3]),
        uur: Number(m[4]),
        min: Number(m[5]),
        sec: m[6] === undefined ? 0 : Number(m[6]),
        ampm: m[7] ? m[7].replace(/[.\s]/g, "").toLowerCase() : null,
        rest: m[8],
      };
      entries.push(huidig);
    } else if (huidig) {
      huidig.rest += `\n${regel}`;
    }
  }
  for (const e of entries) e.rest = e.rest.replace(/\n+$/, "");
  return entries;
}

function bouwDatum(e, volgorde) {
  let jaar;
  let maand;
  let dag;
  if (e.aLang) {
    jaar = e.a;
    maand = e.b;
    dag = e.c;
  } else {
    jaar = e.c < 100 ? 2000 + e.c : e.c;
    if (volgorde === "mdy") {
      maand = e.a;
      dag = e.b;
    } else {
      dag = e.a;
      maand = e.b;
    }
  }
  let uur = e.uur;
  if (e.ampm) uur = (uur % 12) + (e.ampm.startsWith("p") ? 12 : 0);
  return { jaar, maand, dag, uur, min: e.min, sec: e.sec };
}

const naarMs = (d) => Date.UTC(d.jaar, d.maand - 1, d.dag, d.uur, d.min, d.sec);
const geldig = (d) => d.maand >= 1 && d.maand <= 12 && d.dag >= 1 && d.dag <= 31 && d.uur <= 23;

function schendingen(entries, volgorde) {
  let aantal = 0;
  let vorige = null;
  for (const e of entries) {
    const d = bouwDatum(e, volgorde);
    if (!geldig(d)) return Infinity;
    const ms = naarMs(d);
    if (vorige !== null && ms < vorige) aantal++;
    vorige = ms;
  }
  return aantal;
}

/**
 * Bepaalt of de datums dag/maand of maand/dag zijn.
 * @returns {{volgorde: "dmy"|"mdy", ambigu: boolean}}
 */
export function bepaalVolgorde(entries, opgegeven) {
  if (opgegeven === "dmy" || opgegeven === "mdy") return { volgorde: opgegeven, ambigu: false };
  const kandidaten = entries.filter((e) => !e.aLang);
  if (!kandidaten.length) return { volgorde: "dmy", ambigu: false };
  const dmy = schendingen(kandidaten, "dmy");
  const mdy = schendingen(kandidaten, "mdy");
  if (dmy === Infinity && mdy === Infinity) return { volgorde: "dmy", ambigu: true };
  if (dmy === Infinity) return { volgorde: "mdy", ambigu: false };
  if (mdy === Infinity) return { volgorde: "dmy", ambigu: false };
  if (dmy < mdy) return { volgorde: "dmy", ambigu: false };
  if (mdy < dmy) return { volgorde: "mdy", ambigu: false };
  return { volgorde: "dmy", ambigu: true };
}

function bouwBericht(e, volgorde) {
  const d = bouwDatum(e, volgorde);
  const tijd = `${d.jaar}-${pad2(d.maand)}-${pad2(d.dag)}T${pad2(d.uur)}:${pad2(d.min)}:${pad2(d.sec)}`;
  const idx = e.rest.indexOf(": ");
  const heeftAfzender = idx > 0 && idx <= 80 && !e.rest.slice(0, idx).includes("\n");
  const afzender = heeftAfzender ? e.rest.slice(0, idx).trim() : null;
  const tekst = (heeftAfzender ? e.rest.slice(idx + 2) : e.rest).trim();
  if (!afzender || SYSTEEM_TEKST.some((p) => p.test(tekst))) {
    return { tijd, afzender: null, tekst: `[systeem] ${(afzender ? e.rest : tekst).trim()}`, soort: "systeem", _ms: naarMs(d) };
  }
  if (MEDIA.some((p) => p.test(tekst))) {
    return { tijd, afzender, tekst: "[media weggelaten]", soort: "media", _ms: naarMs(d) };
  }
  return { tijd, afzender, tekst, soort: "bericht", _ms: naarMs(d) };
}

/**
 * Parser voor de tekst van een WhatsApp-export.
 * @returns {{berichten: Array, volgorde: string, ambigu: boolean}}
 */
export function parseer(tekst, { volgorde } = {}) {
  const entries = ruweEntries(tekst);
  const bepaald = bepaalVolgorde(entries, volgorde);
  return {
    berichten: entries.map((e) => bouwBericht(e, bepaald.volgorde)),
    volgorde: bepaald.volgorde,
    ambigu: bepaald.ambigu,
  };
}

/** Hash van tijd (op de minuut) + afzender + tekst. Zelfde bericht in een herexport, zelfde hash. */
export function berichtHash(b) {
  return sha(`${b.tijd.slice(0, 16)}|${b.afzender ?? ""}|${b.tekst}`, 16);
}

/** Splitst op stiltes langer dan `stilteUren`. Berichten moeten chronologisch staan. */
export function segmenteer(berichten, stilteUren = 8) {
  const grens = stilteUren * 3600 * 1000;
  const segmenten = [];
  let huidig = [];
  for (const b of berichten) {
    if (huidig.length && b._ms - huidig[huidig.length - 1]._ms > grens) {
      segmenten.push(huidig);
      huidig = [];
    }
    huidig.push(b);
  }
  if (huidig.length) segmenten.push(huidig);
  return segmenten;
}

/** "WhatsApp-chat met Jan Peeters.txt" geeft "Jan Peeters". */
export function klantHintUitBestand(bestandsnaam) {
  const naam = basename(bestandsnaam);
  const m = /^whatsapp[\s\-_]*(?:chat|gesprek)?[\s\-_]*(?:met|with|avec|mit|-)?[\s\-_]*(.+?)(?:\s*\(\d+\))?\.(?:txt|zip)$/i.exec(naam);
  const hint = m ? m[1].trim() : "";
  return hint && !/^chat$/i.test(hint) ? hint : null;
}

/**
 * Haalt de eerste .txt uit een zipbestand met enkel de Node-stdlib.
 * Gooit een Error met een Nederlandse melding als dat niet lukt (zip64, wachtwoord, onbekende compressie).
 * @returns {{naam: string, tekst: string}}
 */
export function leesZip(buf) {
  const einde = Math.max(0, buf.length - 22 - 65535);
  let eocd = -1;
  for (let i = buf.length - 22; i >= einde; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("dit is geen geldig zipbestand");
  const aantal = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (aantal === 0xffff || cdOffset === 0xffffffff) throw new Error("dit zipbestand is te groot (zip64)");

  let beste = null;
  let p = cdOffset;
  for (let n = 0; n < aantal; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("het zipbestand is beschadigd");
    const vlaggen = buf.readUInt16LE(p + 8);
    const methode = buf.readUInt16LE(p + 10);
    const gecomprimeerd = buf.readUInt32LE(p + 20);
    const lengteNaam = buf.readUInt16LE(p + 28);
    const lengteExtra = buf.readUInt16LE(p + 30);
    const lengteCommentaar = buf.readUInt16LE(p + 32);
    const lokaal = buf.readUInt32LE(p + 42);
    const naam = buf.toString("utf8", p + 46, p + 46 + lengteNaam);
    p += 46 + lengteNaam + lengteExtra + lengteCommentaar;
    if (!/\.txt$/i.test(naam) || naam.startsWith("__MACOSX")) continue;
    if (!beste || gecomprimeerd > beste.gecomprimeerd) {
      beste = { naam, vlaggen, methode, gecomprimeerd, lokaal };
    }
  }
  if (!beste) throw new Error("er zit geen .txt-bestand in de zip");
  if (beste.vlaggen & 1) throw new Error("de zip is met een wachtwoord beveiligd");
  if (buf.readUInt32LE(beste.lokaal) !== 0x04034b50) throw new Error("het zipbestand is beschadigd");
  const start = beste.lokaal + 30 + buf.readUInt16LE(beste.lokaal + 26) + buf.readUInt16LE(beste.lokaal + 28);
  const data = buf.subarray(start, start + beste.gecomprimeerd);
  let inhoud;
  if (beste.methode === 0) inhoud = data;
  else if (beste.methode === 8) inhoud = inflateRawSync(data);
  else throw new Error(`compressiemethode ${beste.methode} wordt niet ondersteund`);
  return { naam: beste.naam, tekst: inhoud.toString("utf8") };
}

/**
 * Verwerkt de tekst van een export: parseren, dedupen tegen de staat, segmenteren en wegschrijven.
 * Bij een dubbelzinnige datumvolgorde zonder `volgorde` wordt er niets geschreven.
 */
export function verwerkExport(tekst, { bestandsnaam = "", root, volgorde, stilteUren = 8, klant } = {}) {
  const { berichten, volgorde: gekozen, ambigu } = parseer(tekst, { volgorde });
  if (!berichten.length) {
    return { geschreven: false, reden: "geen berichten gevonden", bestanden: [], nieuweBerichten: 0 };
  }
  if (ambigu && !volgorde) {
    const eerste = berichten[0].tijd.slice(0, 10);
    return { geschreven: false, ambigu: true, voorbeeld: eerste, reden: "datumvolgorde dubbelzinnig", bestanden: [], nieuweBerichten: 0 };
  }

  const hint = klant || klantHintUitBestand(bestandsnaam);
  const echt = berichten.filter((b) => b.soort !== "systeem");
  const afzenders = [...new Set(echt.map((b) => b.afzender))].sort();
  const chatId = `whatsapp-${slug(hint || afzenders.join("-") || "onbekend")}`;

  const staat = leesStaat(root);
  const cs = chatStaat(staat, chatId);
  const hashes = berichten.map(berichtHash);
  const nieuw = berichten.filter((b, i) => {
    const minuut = b.tijd.slice(0, 16);
    if (cs.laatste === null || minuut > cs.laatste) return true;
    return minuut === cs.laatste && !cs.hashes.includes(hashes[i]);
  });

  const bestanden = [];
  let overgeslagen = 0;
  for (const seg of segmenteer(nieuw, stilteUren)) {
    if (!seg.some((b) => b.soort === "bericht")) {
      overgeslagen++;
      continue;
    }
    const deelnemers = [...new Set(seg.filter((b) => b.afzender).map((b) => b.afzender))];
    const extern = `${chatId}:${seg[0].tijd}`;
    const datum = seg[0].tijd.slice(0, 10);
    const gesprek = {
      bron: "whatsapp",
      extern_id: extern,
      chat_id: chatId,
      datum,
      titel: hint ? `WhatsApp met ${hint} (${datum})` : `WhatsApp-gesprek (${datum})`,
      deelnemers,
      klant_hint: hint,
      berichten: seg.map(({ tijd, afzender, tekst: t, soort }) => ({ tijd, afzender, tekst: t, soort })),
    };
    bestanden.push(schrijfGesprek(root, gesprek));
    markeerVerwerkt(staat, extern);
  }

  const maxMinuut = berichten.reduce((m, b) => (b.tijd.slice(0, 16) > m ? b.tijd.slice(0, 16) : m), "");
  const inMax = hashes.filter((_, i) => berichten[i].tijd.slice(0, 16) === maxMinuut);
  if (cs.laatste === null || maxMinuut > cs.laatste) {
    zetChatStaat(staat, chatId, maxMinuut, inMax);
  } else if (maxMinuut === cs.laatste) {
    zetChatStaat(staat, chatId, cs.laatste, [...new Set([...cs.hashes, ...inMax])]);
  }
  zetBronRun(staat, "whatsapp", vandaag());
  schrijfStaat(root, staat);

  return {
    geschreven: true,
    chatId,
    volgorde: gekozen,
    bestanden,
    nieuweBerichten: nieuw.length,
    overgeslagenSegmenten: overgeslagen,
  };
}

function main() {
  const { opties, los } = leesArgs(process.argv.slice(2));
  const pad = los[0];
  if (!pad) {
    console.error("Gebruik: whatsapp-export.mjs <export.txt|export.zip> [--root <map>] [--volgorde dmy|mdy] [--stilte-uren 8] [--klant \"Naam\"]");
    process.exit(1);
  }
  if (opties.volgorde && !["dmy", "mdy"].includes(opties.volgorde)) {
    console.error("--volgorde moet dmy of mdy zijn.");
    process.exit(1);
  }
  let tekst;
  try {
    const buf = readFileSync(pad);
    if (/\.zip$/i.test(pad)) {
      try {
        tekst = leesZip(buf).tekst;
      } catch (fout) {
        console.error(`Ik kan deze zip niet uitpakken (${fout.message}). Pak het bestand zelf uit en geef me de .txt.`);
        process.exit(1);
      }
    } else {
      tekst = buf.toString("utf8");
    }
  } catch (fout) {
    if (fout?.code === "ENOENT") {
      console.error(`Bestand niet gevonden: ${pad}`);
      process.exit(1);
    }
    throw fout;
  }

  const stilte = opties["stilte-uren"] === undefined ? 8 : Number(opties["stilte-uren"]);
  if (!(stilte > 0)) {
    console.error("--stilte-uren moet een getal groter dan 0 zijn.");
    process.exit(1);
  }
  const resultaat = verwerkExport(tekst, {
    bestandsnaam: pad,
    root: bepaalRoot(opties.root),
    volgorde: opties.volgorde,
    stilteUren: stilte,
    klant: typeof opties.klant === "string" ? opties.klant : undefined,
  });

  if (resultaat.ambigu) {
    console.error(
      `De datums zijn dubbelzinnig (bijvoorbeeld ${resultaat.voorbeeld} kan dag/maand of maand/dag zijn). ` +
        "Er is niets geschreven. Draai opnieuw met --volgorde dmy (dag/maand) of --volgorde mdy (maand/dag).",
    );
    process.exit(3);
  }
  if (!resultaat.geschreven) {
    console.error(`Niets geschreven: ${resultaat.reden}.`);
    process.exit(1);
  }
  console.log(
    `${resultaat.chatId}: ${resultaat.nieuweBerichten} nieuwe berichten, ${resultaat.bestanden.length} gesprek(ken) naar de inbox.`,
  );
  for (const b of resultaat.bestanden) console.log(`  ${b}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
