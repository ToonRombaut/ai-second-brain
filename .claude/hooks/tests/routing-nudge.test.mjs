import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanupTmpDir, makeTmpProjectDir, parseHookStdout, runHook } from "./helpers.mjs";

const contextOf = (result) => parseHookStdout(result)?.hookSpecificOutput?.additionalContext || "";

function run(dir) {
  return runHook("routing-nudge.mjs", { hook_event_name: "UserPromptSubmit", prompt: "hallo", cwd: dir }, { CLAUDE_PROJECT_DIR: dir });
}

test("routing-nudge.mjs: standaard Nederlands, routing, Open voor jou en maximaal twee pogingen", () => {
  const dir = makeTmpProjectDir("aios-routing-nudge-");
  try {
    const result = run(dir);
    assert.equal(parseHookStdout(result)?.hookSpecificOutput?.hookEventName, "UserPromptSubmit");
    const context = contextOf(result);
    assert.match(context, /Antwoordtaal: Nederlands/);
    assert.match(context, /Resultaat eerst/);
    assert.match(context, /hoogstens twee pogingen/);
    assert.match(context, /Open voor jou/);
    for (const naam of ["worker-light", "worker-standard", "worker-heavy", "planner"]) {
      assert.ok(context.includes(naam), naam);
    }
    assert.ok(!context.includes("worker-design"));
    assert.ok(!context.includes("worker-tekst"));
  } finally {
    cleanupTmpDir(dir);
  }
});

test("routing-nudge.mjs: de tekst blijft onder 160 woorden", () => {
  const dir = makeTmpProjectDir("aios-routing-nudge-");
  try {
    const woorden = contextOf(run(dir)).split(/\s+/).filter(Boolean).length;
    assert.ok(woorden < 160, `${woorden} woorden`);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("routing-nudge.mjs: taal uit aios.json", () => {
  const dir = makeTmpProjectDir("aios-routing-nudge-", { taal: "Engels" });
  try {
    assert.match(contextOf(run(dir)), /Antwoordtaal: Engels/);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("routing-nudge.mjs: kapotte aios.json of lege taal -> standaard Nederlands", () => {
  const dir = makeTmpProjectDir("aios-routing-nudge-", "{kapot");
  try {
    assert.match(contextOf(run(dir)), /Antwoordtaal: Nederlands/);
  } finally {
    cleanupTmpDir(dir);
  }
  const leeg = makeTmpProjectDir("aios-routing-nudge-", { taal: "  " });
  try {
    assert.match(contextOf(run(leeg)), /Antwoordtaal: Nederlands/);
  } finally {
    cleanupTmpDir(leeg);
  }
});

test("routing-nudge.mjs: geen stdin -> toch de standaardtekst", () => {
  const result = runHook("routing-nudge.mjs", undefined, {});
  assert.equal(result.status, 0);
  assert.match(contextOf(result), /Antwoordtaal: Nederlands/);
});
