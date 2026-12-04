import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ENDPOINT, FirefliesFout, haalOp, leesEnvSleutel, normaliseer, uitvoer } from "../bronnen/fireflies.mjs";
import { lokaalIso, valideer } from "../lib/formaat.mjs";
import { draai, leesInbox, maakTmp, ruimOp } from "./helpers.mjs";

const opruimen = [];
function tmp() {
  const map = maakTmp("ff-");
  opruimen.push(map);
  return map;
}
after(() => opruimen.forEach(ruimOp));

const BEGIN = Date.UTC(2026, 4, 12, 9, 0, 0);

function transcript(id, extra = {}) {
  return {
    id,
    title: `Kennismaking ${id}`,
    date: BEGIN,
    transcript_url: `https://app.fireflies.ai/view/${id}`,
    participants: ["anna@voorbeeld.test, bram@voorbeeld.test"],
    summary: { overview: "Ze bespraken de planning.", short_summary: "Planning." },
    sentences: [
      { speaker_name: "Anna Smets", text: "Welkom.", start_time: 1.5 },
      { speaker_name: "Bram Wouters", text: "Dank je, laten we starten.", start_time: 65 },
    ],
    ...extra,
  };
}

function nepFetch(pagina) {
  const oproepen = [];
  const fn = async (url, init) => {
    oproepen.push({ url, init });
    return pagina(oproepen.length, init);
  };
  fn.oproepen = oproepen;
  return fn;
}

const antwoord = (data, { ok = true, status = 200 } = {}) => ({ ok, status, json: async () => data });

test("normaliseer zet een transcript om naar het genormaliseerde formaat", () => {
  const g = normaliseer(transcript("abc123"));
  assert.deepEqual(valideer(g), []);
  assert.equal(g.bron, "fireflies");
  assert.equal(g.extern_id, "fireflies:abc123");
  assert.equal(g.chat_id, "fireflies-abc123");
  assert.equal(g.datum, lokaalIso(new Date(BEGIN)).slice(0, 10));
  assert.equal(g.samenvatting, "Ze bespraken de planning.");
  assert.equal(g.url, "https://app.fireflies.ai/view/abc123");
  assert.equal(g.klant_hint, null);
  assert.deepEqual(g.deelnemers, ["anna@voorbeeld.test", "bram@voorbeeld.test", "Anna Smets", "Bram Wouters"]);
  assert.equal(g.berichten.length, 2);
  assert.equal(g.berichten[0].tijd, lokaalIso(new Date(BEGIN + 1500)));
  assert.equal(g.berichten[1].tijd, lokaalIso(new Date(BEGIN + 65000)));
  assert.equal(g.berichten[1].afzender, "Bram Wouters");
});

test("normaliseer zonder datum gebruikt de positie in de opname", () => {
  const g = normaliseer(transcript("x", { date: null }));
  assert.equal(g.berichten[1].tijd, "+00:01:05");
});

test("haalOp stuurt de sleutel mee en leest meerdere pagina's", async () => {
  const volle = Array.from({ length: 25 }, (_, i) => transcript(`p${i}`));
  const fetchFn = nepFetch((n) => antwoord({ data: { transcripts: n === 1 ? volle : [transcript("laatste")] } }));
  const lijst = await haalOp({ apiKey: "geheim", sinds: "2026-05-01T00:00:00.000Z", fetchFn });
  assert.equal(lijst.length, 26);
  assert.equal(fetchFn.oproepen.length, 2);
  const eerste = fetchFn.oproepen[0];
  assert.equal(eerste.url, ENDPOINT);
  assert.equal(eerste.init.method, "POST");
  assert.equal(eerste.init.headers.Authorization, "Bearer geheim");
  const body = JSON.parse(eerste.init.body);
  assert.equal(body.variables.fromDate, "2026-05-01T00:00:00.000Z");
  assert.equal(body.variables.skip, 0);
  assert.equal(JSON.parse(fetchFn.oproepen[1].init.body).variables.skip, 25);
});

test("haalOp gooit een FirefliesFout met enkel de statuscode bij een HTTP-fout", async () => {
  const fetchFn = nepFetch(() => antwoord({ detail: "geheim lek" }, { ok: false, status: 401 }));
  await assert.rejects(haalOp({ apiKey: "k", sinds: "x", fetchFn }), (fout) => {
    assert.ok(fout instanceof FirefliesFout);
    assert.equal(fout.status, 401);
    assert.ok(!fout.message.includes("lek"));
    return true;
  });
});

test("uitvoer: zonder sleutel exitcode 1", async () => {
  const root = tmp();
  const meldingen = [];
  const code = await uitvoer(["--root", root], { env: {}, fetchFn: nepFetch(() => assert.fail("geen netwerk")), err: (m) => meldingen.push(m) });
  assert.equal(code, 1);
  assert.match(meldingen.join(" "), /FIREFLIES_API_KEY/);
});

test("CLI: zonder sleutel exitcode 1", () => {
  const root = tmp();
  const env = { FIREFLIES_API_KEY: "" };
  const r = draai("bronnen/fireflies.mjs", ["--root", root], env);
  assert.equal(r.status, 1);
});

test("uitvoer: HTTP-fout geeft exitcode 2 en toont de sleutel niet", async () => {
  const root = tmp();
  const meldingen = [];
  const code = await uitvoer(["--root", root], {
    env: { FIREFLIES_API_KEY: "supergeheim" },
    fetchFn: nepFetch(() => antwoord({}, { ok: false, status: 503 })),
    err: (m) => meldingen.push(m),
    out: (m) => meldingen.push(m),
  });
  assert.equal(code, 2);
  assert.match(meldingen.join(" "), /503/);
  assert.ok(!meldingen.join(" ").includes("supergeheim"));
});

test("uitvoer: schrijft nieuwe transcripten, slaat bekende over en onthoudt de run", async () => {
  const root = tmp();
  const env = { FIREFLIES_API_KEY: "k" };
  const fetchFn = nepFetch(() => antwoord({ data: { transcripts: [transcript("een"), transcript("twee")] } }));
  const uit = [];
  const code = await uitvoer(["--root", root], { env, fetchFn, out: (m) => uit.push(m) });
  assert.equal(code, 0);
  assert.equal(leesInbox(root, "fireflies").length, 2);
  assert.match(uit[0], /2 nieuwe transcripten/);

  const staat = JSON.parse(readFileSync(join(root, "references", "gesprekken", "_state.json"), "utf8"));
  assert.ok(staat.verwerkt.includes("fireflies:een"));
  assert.ok(staat.bronnen.fireflies.last_run);

  const tweede = nepFetch(() => antwoord({ data: { transcripts: [transcript("twee"), transcript("drie")] } }));
  await uitvoer(["--root", root], { env, fetchFn: tweede, out: (m) => uit.push(m) });
  assert.equal(leesInbox(root, "fireflies").length, 3);
  // de tweede run begint bij de laatste run en niet 30 dagen terug
  const sinds = JSON.parse(tweede.oproepen[0].init.body).variables.fromDate;
  assert.equal(sinds, `${staat.bronnen.fireflies.last_run}T00:00:00.000Z`);
});

test("sleutel uit .env wordt gelezen", async () => {
  const root = tmp();
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, ".env"), "ANDERE=1\nFIREFLIES_API_KEY=\"uit-env\"\n");
  assert.equal(leesEnvSleutel(root, "FIREFLIES_API_KEY"), "uit-env");
  const fetchFn = nepFetch(() => antwoord({ data: { transcripts: [] } }));
  const code = await uitvoer(["--root", root], { env: {}, fetchFn, out: () => {} });
  assert.equal(code, 0);
  assert.equal(fetchFn.oproepen[0].init.headers.Authorization, "Bearer uit-env");
});
