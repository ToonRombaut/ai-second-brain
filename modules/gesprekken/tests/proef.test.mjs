import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { valideer } from "../lib/formaat.mjs";
import { draai, FIXTURES, leesInbox, maakTmp, MODULE_DIR, ruimOp } from "./helpers.mjs";

const opruimen = [];
after(() => opruimen.forEach(ruimOp));

test("proef: import via de CLI levert JSON in de inbox op en een tweede import niets nieuws", () => {
  const root = maakTmp("proef-");
  opruimen.push(root);
  const export1 = join(FIXTURES, "android-nl.txt");

  const een = draai("bronnen/whatsapp-export.mjs", [export1, "--root", root, "--klant", "Karel Vermeulen"]);
  assert.equal(een.status, 0, een.stderr);
  const eerste = leesInbox(root, "whatsapp");
  assert.equal(eerste.length, 3);
  for (const g of eerste) assert.deepEqual(valideer(g), []);
  assert.equal(eerste[0].klant_hint, "Karel Vermeulen");
  assert.equal(eerste[0].berichten[3].tekst.split("\n").length, 3);

  const twee = draai("bronnen/whatsapp-export.mjs", [export1, "--root", root, "--klant", "Karel Vermeulen"]);
  assert.equal(twee.status, 0, twee.stderr);
  assert.match(twee.stdout, /0 nieuwe berichten, 0 gesprek/);
  assert.deepEqual(leesInbox(root, "whatsapp"), eerste);
});

test("staat.mjs log schrijft een regel in runs.log en zet last_run, ook bij nul", () => {
  const root = maakTmp("staat-");
  opruimen.push(root);
  const r = draai("lib/staat.mjs", ["log", "whatsapp", "0", "--root", root]);
  assert.equal(r.status, 0, r.stderr);
  draai("lib/staat.mjs", ["log", "fireflies", "2", "--root", root]);
  const log = readFileSync(join(root, "references", "gesprekken", "runs.log"), "utf8").trim().split("\n");
  assert.equal(log.length, 2);
  assert.match(log[0], /^\d{4}-\d{2}-\d{2} \| whatsapp \| 0 nieuw$/);
  assert.match(log[1], /\| fireflies \| 2 nieuw$/);
  const status = JSON.parse(draai("lib/staat.mjs", ["status", "--root", root]).stdout);
  assert.match(status.last_run, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(draai("lib/staat.mjs", ["log", "whatsapp", "--root", root]).status, 1);
});

function alleBestanden(map) {
  const uit = [];
  for (const naam of readdirSync(map)) {
    const pad = join(map, naam);
    if (statSync(pad).isDirectory()) uit.push(...alleBestanden(pad));
    else uit.push(pad);
  }
  return uit;
}

test("teksten in de module: geen verboden namen, geen lange streep, geen emoji", () => {
  // Eigen verboden woorden (bv. klantnamen) zet je in de omgevingsvariabele LEKTEST_TERMEN, gescheiden door komma's.
  const verboden = (process.env.LEKTEST_TERMEN || "").split(",").map((w) => w.trim()).filter(Boolean);
  const langeStreep = String.fromCharCode(0x2014);
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  // Korte namen met een hoofdletter (afkortingen en voornamen) zoeken we hoofdlettergevoelig.
  const hoofdlettergevoelig = new Set(verboden.filter((w) => w.length <= 4 && /^[A-Z]/.test(w)));
  for (const pad of alleBestanden(MODULE_DIR)) {
    const tekst = readFileSync(pad, "utf8");
    for (const woord of verboden) {
      const treffer = new RegExp(`\\b${woord}\\b`, hoofdlettergevoelig.has(woord) ? "" : "i").test(tekst);
      assert.equal(treffer, false, `${pad} bevat "${woord}"`);
    }
    assert.equal(tekst.includes(langeStreep), false, `${pad} bevat een lange streep`);
    assert.equal(emoji.test(tekst), false, `${pad} bevat een emoji`);
  }
});
