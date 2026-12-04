import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bouwHint, parseIndex } from "../hooks/gesprekken-hint.mjs";
import { MODULE_DIR, maakTmp, ruimOp } from "./helpers.mjs";

const HOOK = join(MODULE_DIR, "hooks", "gesprekken-hint.mjs");

const KLANTEN = {
  klanten: {
    "dakwerken-jansen": { naam: "Jansen Dakwerken BV", aliassen: ["Peter Jansen", "+32 470 12 34 56", "peter@jansen.example"] },
    "maison-lotte": { naam: "Maison Lotte", aliassen: [] },
    "tuinen-maes": { naam: "Tuinen Maes", aliassen: ["Maes"] },
    "studio-vos": { naam: "Studio Vos", aliassen: [] },
    "kerstmarkt-noord": { naam: "Kerstmarkt Noord", aliassen: [] },
    "ddv-verhuur": { naam: "DDV Verhuur", aliassen: [] },
  },
};

const INDEX = `# Gesprekken

| Datum | Bron | Gesprek | Klant | Item |
|---|---|---|---|---|
| 2026-11-12 | fireflies | Planning dakwerken | Jansen Dakwerken | [item](items/2026-11-12-jansen-planning.md) |
| 2026-09-07 | whatsapp | Offerte dak | Jansen Dakwerken BV | [item](items/2026-09-07-jansen-offerte.md) |
| 2026-11-09 | whatsapp | Vraag over \\| tarieven | Maison Lotte | [item](items/2026-11-09-lotte-tarieven.md) |
| 2026-11-04 | handmatig | Interne sync | geen | [item](items/2026-11-04-intern.md) |
| 2026-10-26 | fireflies | Opzet campagne | Kerstmarkt Noord, DDV Verhuur | [item](items/2026-10-26-campagne.md) |
| 2026-08-14 | fireflies | Review | Tuinen Maes (prospect) | [item](items/2026-08-14-maes-review.md) |
| 2026-07-13 | handmatig | Maandupdate | meerdere | [item](items/2026-07-13-update.md) |
`;

let root;
let env;

before(() => {
  root = maakTmp("hint-");
  const kb = join(root, "references", "gesprekken");
  mkdirSync(join(kb, "klanten"), { recursive: true });
  writeFileSync(join(kb, "INDEX.md"), INDEX);
  writeFileSync(join(kb, "klanten.json"), JSON.stringify(KLANTEN));
  writeFileSync(join(kb, "klanten", "dakwerken-jansen.md"), "# Jansen Dakwerken\n");
  env = { CLAUDE_PROJECT_DIR: root };
});

after(() => ruimOp(root));

function draaiHook(payload, extraEnv = env) {
  const e = { ...process.env, ...extraEnv };
  if (!extraEnv.CLAUDE_PROJECT_DIR) delete e.CLAUDE_PROJECT_DIR;
  return spawnSync(process.execPath, [HOOK], {
    input: payload === undefined ? "" : typeof payload === "string" ? payload : JSON.stringify(payload),
    encoding: "utf8",
    env: e,
  });
}

function context(prompt) {
  const r = draaiHook({ prompt });
  assert.equal(r.status, 0);
  if (!r.stdout.trim()) return "";
  return JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
}

test("hint: match op naam, nieuwste eerst, beide varianten van de naam samengevoegd, klantpagina erbij", () => {
  const ctx = context("wat zei Jansen Dakwerken vorige keer?");
  assert.match(
    ctx,
    /Gesprekken over Jansen Dakwerken BV in references\/gesprekken: 2026-11-12 \(references\/gesprekken\/items\/2026-11-12-jansen-planning\.md\), 2026-09-07 \(references\/gesprekken\/items\/2026-09-07-jansen-offerte\.md\)\./,
  );
  assert.match(ctx, /Klantpagina: references\/gesprekken\/klanten\/dakwerken-jansen\.md/);
});

test("hint: match op alias, niet op een telefoonnummer", () => {
  assert.match(context("bel Peter Jansen terug"), /Gesprekken over Jansen Dakwerken BV/);
  assert.equal(context("bel 0470 12 34 56 terug"), "");
});

test("hint: eerste woord van een naam met meerdere woorden vindt de klant", () => {
  assert.match(context("hoe staat het met maison?"), /Gesprekken over Maison Lotte/);
});

test("hint: accent- en hoofdletterongevoelig", () => {
  assert.match(context("MAISON LOTTÉ site"), /Gesprekken over Maison Lotte/);
});

test("hint: meerdere klanten in een cel zijn elk apart vindbaar", () => {
  assert.match(context("iets voor kerstmarkt noord"), /Gesprekken over Kerstmarkt Noord/);
  assert.match(context("iets voor DDV Verhuur"), /Gesprekken over DDV Verhuur/);
});

test("hint: haakjes in de indexcel worden genegeerd", () => {
  const ctx = context("heeft Maes al gereageerd?");
  assert.match(ctx, /Gesprekken over Tuinen Maes in references/);
  assert.doesNotMatch(ctx, /prospect/);
});

test("hint: geen, meerdere en intern worden overgeslagen", () => {
  assert.equal(parseIndex(INDEX).some((r) => r.klanten.includes("geen") || r.klanten.includes("meerdere")), false);
  assert.equal(context("geen meerdere intern"), "");
});

test("hint: geen valse match op algemene woorden of deelwoorden", () => {
  assert.equal(context("bouw een studio voor een bureau, group en media bedrijf"), "");
  assert.equal(context("lottery en lottes"), "");
});

test("hint: klant zonder items geeft geen uitvoer", () => {
  assert.equal(context("wat doet studio vos?"), "");
});

test("hint: geen match geeft geen uitvoer en exit 0", () => {
  const r = draaiHook({ prompt: "wat is de weersvoorspelling?" });
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), "");
});

test("hint: maximaal 3 klanten per bericht", () => {
  const ctx = context("jansen dakwerken, maison lotte, kerstmarkt noord, ddv verhuur en tuinen maes");
  assert.equal(ctx.split("\n").length, 3);
});

test("hint: kapotte stdin, kapotte klanten.json en ontbrekende bestanden falen open", () => {
  assert.equal(draaiHook(undefined).status, 0);
  const kapot = draaiHook("geen json {");
  assert.equal(kapot.status, 0);
  assert.equal(kapot.stdout.trim(), "");

  const leeg = maakTmp("hint-leeg-");
  try {
    const r = draaiHook({ prompt: "jansen dakwerken" }, { CLAUDE_PROJECT_DIR: leeg });
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), "");
    const kb = join(leeg, "references", "gesprekken");
    mkdirSync(kb, { recursive: true });
    writeFileSync(join(kb, "klanten.json"), "{kapot");
    writeFileSync(join(kb, "INDEX.md"), INDEX);
    const k = draaiHook({ prompt: "jansen dakwerken" }, { CLAUDE_PROJECT_DIR: leeg });
    assert.equal(k.status, 0);
    assert.equal(k.stdout.trim(), "");
  } finally {
    ruimOp(leeg);
  }
});

test("bouwHint zonder klantpagina noemt die niet", () => {
  const tekst = bouwHint("jansen dakwerken", KLANTEN, INDEX, () => false);
  assert.doesNotMatch(tekst, /Klantpagina/);
});
