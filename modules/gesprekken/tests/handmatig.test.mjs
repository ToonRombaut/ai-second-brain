import { test, after } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { parseCues, parseTxt, verwerkHandmatig } from "../bronnen/handmatig.mjs";
import { valideer } from "../lib/formaat.mjs";
import { draai, fixture, leesInbox, maakTmp, ruimOp, FIXTURES } from "./helpers.mjs";

const opruimen = [];
function tmp() {
  const map = maakTmp("hand-");
  opruimen.push(map);
  return map;
}
after(() => opruimen.forEach(ruimOp));

test("vtt: sprekers, positie in de opname en samenvoegen van opeenvolgende cues", () => {
  const berichten = parseCues(fixture("gesprek.vtt"));
  assert.equal(berichten.length, 3);
  assert.deepEqual(berichten[0], {
    tijd: "+00:00:01",
    afzender: "Anna Smets",
    tekst: "Welkom, bedankt dat je tijd had. We willen het over de planning hebben.",
  });
  assert.equal(berichten[1].afzender, "Bram Wouters");
  assert.equal(berichten[2].tijd, "+01:02:03");
  assert.equal(berichten[2].afzender, "Anna Smets");
  assert.equal(berichten[2].tekst, "Dan spreken we dat af.");
});

test("srt met komma in de tijd en zonder sprekers", () => {
  const srt = "1\n00:00:01,000 --> 00:00:03,000\nGoeiemorgen allemaal.\n\n2\n00:00:04,000 --> 00:00:06,000\nWe beginnen met de agenda.\n";
  const berichten = parseCues(srt);
  assert.equal(berichten.length, 1);
  assert.equal(berichten[0].afzender, null);
  assert.equal(berichten[0].tekst, "Goeiemorgen allemaal. We beginnen met de agenda.");
});

test("txt: Naam: tekst, vervolgregels en lege regels", () => {
  const berichten = parseTxt("Anna: Hallo allemaal.\nTweede regel.\n\nBram: Dag Anna.\n\nLos stukje tekst.");
  assert.equal(berichten.length, 3);
  assert.equal(berichten[0].tekst, "Hallo allemaal.\nTweede regel.");
  assert.equal(berichten[1].afzender, "Bram");
  assert.equal(berichten[2].afzender, null);
  assert.equal(berichten[0].tijd, null);
});

test("verwerkHandmatig schrijft het formaat en negeert een tweede import", () => {
  const root = tmp();
  const opties = { bestandsnaam: "kennismaking-2026-05-12.vtt", root, klant: "Anna Smets" };
  const r = verwerkHandmatig(fixture("gesprek.vtt"), opties);
  assert.equal(r.geschreven, true);
  const [g] = leesInbox(root, "handmatig");
  assert.deepEqual(valideer(g), []);
  assert.equal(g.bron, "handmatig");
  assert.equal(g.datum, "2026-05-12");
  assert.equal(g.titel, "kennismaking-2026-05-12");
  assert.equal(g.klant_hint, "Anna Smets");
  assert.deepEqual(g.deelnemers, ["Anna Smets", "Bram Wouters"]);

  const nog = verwerkHandmatig(fixture("gesprek.vtt"), opties);
  assert.equal(nog.geschreven, false);
  assert.equal(nog.reden, "al eerder geimporteerd");
  assert.equal(leesInbox(root, "handmatig").length, 1);
});

test("verwerkHandmatig: datum en titel uit opties winnen", () => {
  const root = tmp();
  verwerkHandmatig("Anna: hallo", { bestandsnaam: "notitie.txt", root, datum: "2026-01-31", titel: "Intake Anna" });
  const [g] = leesInbox(root, "handmatig");
  assert.equal(g.datum, "2026-01-31");
  assert.equal(g.titel, "Intake Anna");
  assert.equal(g.chat_id, "handmatig-intake-anna");
});

test("CLI: .vtt importeren en leeg bestand geeft exitcode 1", () => {
  const root = tmp();
  const r = draai("bronnen/handmatig.mjs", [join(FIXTURES, "gesprek.vtt"), "--root", root, "--datum", "2026-05-12"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(leesInbox(root, "handmatig").length, 1);
  const nog = draai("bronnen/handmatig.mjs", [join(FIXTURES, "gesprek.vtt"), "--root", root, "--datum", "2026-05-12"]);
  assert.equal(nog.status, 0);
  assert.match(nog.stdout, /al geimporteerd/);

  const leeg = join(tmp(), "leeg.txt");
  writeFileSync(leeg, "\n\n");
  assert.equal(draai("bronnen/handmatig.mjs", [leeg, "--root", root]).status, 1);
  assert.equal(draai("bronnen/handmatig.mjs", [join(FIXTURES, "gesprek.vtt"), "--datum", "gisteren"]).status, 1);
});
