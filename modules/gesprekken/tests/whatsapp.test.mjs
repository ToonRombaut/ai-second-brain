import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  klantHintUitBestand,
  leesZip,
  parseer,
  schoon,
  segmenteer,
  verwerkExport,
} from "../bronnen/whatsapp-export.mjs";
import { valideer } from "../lib/formaat.mjs";
import { draai, fixture, leesInbox, maakTmp, maakZip, ruimOp } from "./helpers.mjs";

const opruimen = [];
function tmp() {
  const map = maakTmp("wa-");
  opruimen.push(map);
  return map;
}
after(() => opruimen.forEach(ruimOp));

const zonderIntern = (berichten) => berichten.map(({ _ms, ...rest }) => rest);

test("Android NL: berichten, systeemregel, media en meerregelig bericht", () => {
  const r = parseer(fixture("android-nl.txt"));
  assert.equal(r.volgorde, "dmy");
  assert.equal(r.ambigu, false);
  assert.deepEqual(
    r.berichten.map((b) => b.soort),
    ["systeem", "bericht", "bericht", "bericht", "media", "bericht", "bericht", "bericht"],
  );
  assert.equal(r.berichten[0].afzender, null);
  assert.match(r.berichten[0].tekst, /^\[systeem\] /);
  assert.equal(r.berichten[3].tijd, "2026-03-14T09:08:00");
  assert.equal(
    r.berichten[3].tekst,
    "Het budget mag niet boven 12.500 euro uitkomen.\nAnders moeten we iets schrappen.\nZeker niet de kasten.",
  );
  assert.equal(r.berichten[4].tekst, "[media weggelaten]");
  assert.equal(r.berichten[4].afzender, "Sander Dewit");
  // een dubbele punt in de tekst maakt de eerste ": " niet tot een andere afzender
  assert.equal(r.berichten[7].afzender, "Karel Vermeulen");
  assert.equal(r.berichten[7].tekst, "Nog een vraag: kunnen jullie ook de vloer doen?");
});

test("iOS NL: seconden, versleutelingsmelding als systeemregel, media en vervolgregel", () => {
  const r = parseer(fixture("ios-nl.txt"));
  assert.equal(r.berichten.length, 5);
  assert.equal(r.berichten[0].soort, "systeem");
  assert.equal(r.berichten[1].tijd, "2026-03-14T09:05:41");
  assert.equal(r.berichten[3].soort, "media");
  assert.equal(r.berichten[3].tekst, "[media weggelaten]");
  assert.equal(r.berichten[4].tekst, "Tot vrijdag.\nGroeten");
});

test("iOS met U+200E en andere richtingstekens geeft hetzelfde resultaat", () => {
  const schoonTekst = fixture("ios-nl.txt");
  const vuil = schoonTekst
    .split("\n")
    .map((regel) => (regel ? `‎${regel.replace("] ", "] ‎").replace(": ", ": ‎")}‏` : regel))
    .join("\n");
  assert.ok(vuil.includes("‎"));
  assert.deepEqual(parseer(vuil).berichten, parseer(schoonTekst).berichten);
  assert.equal(schoon("a‎b‪c"), "abc");
});

test("Engels met AM/PM: 12 uur 's middags en middernacht, maand/dag", () => {
  const r = parseer(fixture("ampm-en.txt"));
  assert.equal(r.volgorde, "mdy");
  assert.equal(r.ambigu, false);
  assert.equal(r.berichten[1].tijd, "2026-03-14T09:05:00");
  assert.equal(r.berichten[2].tijd, "2026-03-14T12:30:00");
  assert.equal(r.berichten[4].tijd, "2026-03-15T00:05:00");
  assert.equal(r.berichten[5].tijd, "2026-03-15T19:45:00");
  assert.equal(r.berichten[0].soort, "systeem");
  assert.equal(r.berichten[3].soort, "media");
});

test("Engels met een smalle niet-brekende spatie voor AM/PM", () => {
  const normaal = fixture("ampm-en.txt");
  const smal = normaal.replace(/ (AM|PM)/g, " $1");
  assert.ok(smal.includes(" "));
  assert.deepEqual(parseer(smal).berichten, parseer(normaal).berichten);
});

test("datumvarianten: streepjes, punten, twee cijfers jaar en jaar eerst", () => {
  const tekst = [
    "14-03-26, 09:05 - Anna: een",
    "14.03.2026 09:06 - Anna: twee",
    "2026-03-14 09:07 - Anna: drie",
  ].join("\n");
  const r = parseer(tekst);
  assert.deepEqual(
    r.berichten.map((b) => b.tijd),
    ["2026-03-14T09:05:00", "2026-03-14T09:06:00", "2026-03-14T09:07:00"],
  );
});

test("dubbelzinnige datums: de chronologie beslist als die dat kan", () => {
  const tekst = "10/11/2026, 09:00 - A: een\n05/12/2026, 09:00 - B: twee";
  const r = parseer(tekst);
  assert.equal(r.volgorde, "dmy");
  assert.equal(r.ambigu, false);
  const omgekeerd = "11/10/2026, 09:00 - A: een\n12/05/2026, 09:00 - B: twee";
  assert.equal(parseer(omgekeerd).volgorde, "mdy");
});

test("ambigue dd/mm: niets geschreven zonder argument, met argument wel", () => {
  const root = tmp();
  const eerste = verwerkExport(fixture("ambigu.txt"), { bestandsnaam: "WhatsApp-chat met Joris Claes.txt", root });
  assert.equal(eerste.geschreven, false);
  assert.equal(eerste.ambigu, true);
  assert.deepEqual(leesInbox(root, "whatsapp"), []);

  const dmy = verwerkExport(fixture("ambigu.txt"), { bestandsnaam: "WhatsApp-chat met Joris Claes.txt", root, volgorde: "dmy" });
  assert.equal(dmy.geschreven, true);
  assert.equal(leesInbox(root, "whatsapp")[0].datum, "2026-04-03");

  const root2 = tmp();
  verwerkExport(fixture("ambigu.txt"), { bestandsnaam: "WhatsApp-chat met Joris Claes.txt", root: root2, volgorde: "mdy" });
  assert.equal(leesInbox(root2, "whatsapp")[0].datum, "2026-03-04");
});

test("klanthint uit de bestandsnaam", () => {
  assert.equal(klantHintUitBestand("WhatsApp-chat met Karel Vermeulen.txt"), "Karel Vermeulen");
  assert.equal(klantHintUitBestand("/pad/naar/WhatsApp Chat with Emma Clark.txt"), "Emma Clark");
  assert.equal(klantHintUitBestand("WhatsApp-chat met Nina Jacobs (1).zip"), "Nina Jacobs");
  assert.equal(klantHintUitBestand("WhatsApp Chat - Werkgroep Noord.txt"), "Werkgroep Noord");
  assert.equal(klantHintUitBestand("_chat.txt"), null);
});

test("segmenteren op stilte van 8 uur, instelbaar", () => {
  const { berichten } = parseer(fixture("android-nl.txt"));
  assert.equal(segmenteer(berichten).length, 3);
  assert.equal(segmenteer(berichten, 24).length, 1);
  assert.equal(segmenteer(berichten, 1).length, 3);
});

test("verwerkExport schrijft geldige JSON in het genormaliseerde formaat", () => {
  const root = tmp();
  const r = verwerkExport(fixture("android-nl.txt"), { bestandsnaam: "WhatsApp-chat met Karel Vermeulen.txt", root });
  assert.equal(r.geschreven, true);
  assert.equal(r.bestanden.length, 3);
  const gesprekken = leesInbox(root, "whatsapp");
  assert.equal(gesprekken.length, 3);
  for (const g of gesprekken) assert.deepEqual(valideer(g), []);
  const eerste = gesprekken[0];
  assert.equal(eerste.bron, "whatsapp");
  assert.equal(eerste.chat_id, "whatsapp-karel-vermeulen");
  assert.equal(eerste.klant_hint, "Karel Vermeulen");
  assert.equal(eerste.datum, "2026-03-14");
  assert.deepEqual(eerste.deelnemers.sort(), ["Karel Vermeulen", "Sander Dewit"]);
  assert.ok(eerste.berichten.some((b) => b.soort === "systeem"));
  assert.ok(eerste.berichten.some((b) => b.soort === "media"));
  assert.equal(new Set(gesprekken.map((g) => g.extern_id)).size, 3);
});

test("herexport met overlap geeft geen dubbele berichten", () => {
  const root = tmp();
  const naam = "WhatsApp-chat met Nina Jacobs.txt";
  const een = verwerkExport(fixture("herexport-1.txt"), { bestandsnaam: naam, root });
  assert.equal(een.nieuweBerichten, 3);
  assert.equal(een.bestanden.length, 1);

  const twee = verwerkExport(fixture("herexport-2.txt"), { bestandsnaam: naam, root });
  // het extra bericht in dezelfde minuut als het laatste bericht van de eerste export telt als nieuw
  assert.equal(twee.nieuweBerichten, 3);
  assert.equal(twee.bestanden.length, 2);

  const alles = leesInbox(root, "whatsapp").flatMap((g) => g.berichten);
  assert.equal(alles.length, 6);
  const sleutels = alles.map((b) => `${b.tijd}|${b.afzender}|${b.tekst}`);
  assert.equal(new Set(sleutels).size, 6);

  const drie = verwerkExport(fixture("herexport-2.txt"), { bestandsnaam: naam, root });
  assert.equal(drie.nieuweBerichten, 0);
  assert.equal(drie.bestanden.length, 0);
  assert.equal(leesInbox(root, "whatsapp").length, 3);
});

test("staat onthoudt laatste minuut en hashes per chat", () => {
  const root = tmp();
  verwerkExport(fixture("herexport-1.txt"), { bestandsnaam: "WhatsApp-chat met Nina Jacobs.txt", root });
  const staat = JSON.parse(readFileSync(join(root, "references", "gesprekken", "_state.json"), "utf8"));
  const chat = staat.whatsapp["whatsapp-nina-jacobs"];
  assert.equal(chat.laatste, "2026-02-20T10:05");
  assert.equal(chat.hashes.length, 1);
  assert.equal(staat.verwerkt.length, 1);
});

test("een segment met enkel media of systeemregels wordt overgeslagen", () => {
  const root = tmp();
  const tekst = [
    "14/03/2026, 09:05 - Anna: hallo",
    "15/03/2026, 09:05 - Anna: <Media weggelaten>",
    "15/03/2026, 09:06 - Anna: <Media weggelaten>",
  ].join("\n");
  const r = verwerkExport(tekst, { bestandsnaam: "WhatsApp-chat met Anna.txt", root });
  assert.equal(r.bestanden.length, 1);
  assert.equal(r.overgeslagenSegmenten, 1);
});

test("zip: .txt uit een gecomprimeerde en een opgeslagen zip", () => {
  const inhoud = fixture("android-nl.txt");
  for (const deflate of [true, false]) {
    const zip = maakZip("WhatsApp-chat met Karel Vermeulen.txt", inhoud, { deflate });
    const { naam, tekst } = leesZip(zip);
    assert.equal(naam, "WhatsApp-chat met Karel Vermeulen.txt");
    assert.equal(tekst, inhoud);
  }
  assert.throws(() => leesZip(Buffer.from("geen zip")), /geen geldig zipbestand/);
  assert.throws(() => leesZip(maakZip("plaatje.jpg", "x")), /geen \.txt/);
});

test("CLI: .zip importeren, tweede keer niets nieuws, kapotte zip vraagt om uitpakken", () => {
  const root = tmp();
  const bron = tmp();
  const zipPad = join(bron, "WhatsApp-chat met Karel Vermeulen.zip");
  writeFileSync(zipPad, maakZip("_chat.txt", fixture("android-nl.txt")));

  const een = draai("bronnen/whatsapp-export.mjs", [zipPad, "--root", root]);
  assert.equal(een.status, 0, een.stderr);
  assert.equal(leesInbox(root, "whatsapp").length, 3);

  const twee = draai("bronnen/whatsapp-export.mjs", [zipPad, "--root", root]);
  assert.equal(twee.status, 0, twee.stderr);
  assert.match(twee.stdout, /0 nieuwe berichten/);
  assert.equal(leesInbox(root, "whatsapp").length, 3);

  const kapot = join(bron, "kapot.zip");
  mkdirSync(bron, { recursive: true });
  writeFileSync(kapot, "dit is geen zip");
  const fout = draai("bronnen/whatsapp-export.mjs", [kapot, "--root", root]);
  assert.equal(fout.status, 1);
  assert.match(fout.stderr, /Pak het bestand zelf uit/);
});

test("CLI: ambigu bestand geeft exitcode 3 en schrijft niets", () => {
  const root = tmp();
  const bron = tmp();
  const pad = join(bron, "WhatsApp-chat met Joris Claes.txt");
  writeFileSync(pad, fixture("ambigu.txt"));
  const r = draai("bronnen/whatsapp-export.mjs", [pad, "--root", root]);
  assert.equal(r.status, 3);
  assert.match(r.stderr, /--volgorde/);
  assert.deepEqual(leesInbox(root, "whatsapp"), []);
  const goed = draai("bronnen/whatsapp-export.mjs", [pad, "--root", root, "--volgorde", "dmy"]);
  assert.equal(goed.status, 0, goed.stderr);
  assert.equal(leesInbox(root, "whatsapp").length, 2);
});

test("CLI: ontbrekend bestand en ontbrekend argument geven exitcode 1", () => {
  assert.equal(draai("bronnen/whatsapp-export.mjs", []).status, 1);
  assert.equal(draai("bronnen/whatsapp-export.mjs", [join(tmp(), "bestaat-niet.txt")]).status, 1);
});
