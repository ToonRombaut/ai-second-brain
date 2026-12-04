import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanupTmpDir, denied, makeTmpProjectDir, parseHookStdout, runHook } from "./helpers.mjs";

function lastLogLine(projectDir) {
  const raw = readFileSync(join(projectDir, ".claude", "state", "delegation.jsonl"), "utf8");
  const lines = raw.trim().split("\n");
  return JSON.parse(lines[lines.length - 1]);
}

function agentCall(dir, input, cwd = dir) {
  return runHook(
    "log-delegation.mjs",
    { hook_event_name: "PreToolUse", tool_name: "Agent", tool_input: input, session_id: "sess-1", cwd },
    { CLAUDE_PROJECT_DIR: dir },
  );
}

test("log-delegation.mjs: Agent-call logt subagent_type, description en sessie", () => {
  const dir = makeTmpProjectDir("aios-log-delegation-");
  try {
    const result = agentCall(dir, { subagent_type: "worker-standard", description: "Script schrijven", model: null });
    assert.equal(result.status, 0);
    assert.equal(result.stdout.trim(), "");
    const row = lastLogLine(dir);
    assert.equal(row.subagent_type, "worker-standard");
    assert.equal(row.description, "Script schrijven");
    assert.equal(row.session_id, "sess-1");
    assert.ok(row.ts);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("log-delegation.mjs: cwd in een submap logt toch in de projectroot", () => {
  const dir = makeTmpProjectDir("aios-log-delegation-subdir-");
  try {
    agentCall(dir, { subagent_type: "worker-light", description: "Zoeken" }, join(dir, "tmp", "diep"));
    assert.equal(lastLogLine(dir).description, "Zoeken");
    assert.ok(existsSync(join(dir, ".claude", "state", "delegation.jsonl")));
  } finally {
    cleanupTmpDir(dir);
  }
});

test("log-delegation.mjs: zonder subagent_type wordt (default) gelogd", () => {
  const dir = makeTmpProjectDir("aios-log-delegation-default-");
  try {
    agentCall(dir, { description: "iets" });
    assert.equal(lastLogLine(dir).subagent_type, "(default)");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("log-delegation.mjs: general-purpose geeft een waarschuwing met de workers uit .claude/agents/", () => {
  const dir = makeTmpProjectDir("aios-log-delegation-gp-");
  try {
    mkdirSync(join(dir, ".claude", "agents"), { recursive: true });
    for (const f of ["planner.md", "worker-light.md", "worker-standard.md", "worker-heavy.md"]) {
      writeFileSync(join(dir, ".claude", "agents", f), "---\nname: x\n---\n");
    }
    const result = agentCall(dir, { subagent_type: "general-purpose", description: "web" });
    const message = parseHookStdout(result)?.systemMessage || "";
    assert.match(message, /general-purpose/);
    assert.match(message, /worker-heavy, worker-light, worker-standard/);
    assert.ok(!message.includes("planner"));
    assert.equal(lastLogLine(dir).subagent_type, "general-purpose");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("log-delegation.mjs: general-purpose zonder agents-map geeft nog steeds een waarschuwing", () => {
  const dir = makeTmpProjectDir("aios-log-delegation-gp2-");
  try {
    const result = agentCall(dir, { subagent_type: "general-purpose", description: "web" });
    assert.match(parseHookStdout(result)?.systemMessage || "", /general-purpose/);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("log-delegation.mjs: general-purpose met model opus -> deny, met sonnet -> geen deny", () => {
  const dir = makeTmpProjectDir("aios-log-delegation-opus-");
  try {
    const opus = agentCall(dir, { subagent_type: "general-purpose", description: "x", model: "opus" });
    assert.ok(denied(opus));
    assert.match(parseHookStdout(opus).hookSpecificOutput.permissionDecisionReason, /worker-heavy/);
    const sonnet = agentCall(dir, { subagent_type: "general-purpose", description: "x", model: "sonnet" });
    assert.ok(!denied(sonnet));
  } finally {
    cleanupTmpDir(dir);
  }
});

test("log-delegation.mjs: kapotte stdin -> stil doorlaten", () => {
  const dir = makeTmpProjectDir("aios-log-delegation-broken-");
  try {
    const result = runHook("log-delegation.mjs", "geen-json", { CLAUDE_PROJECT_DIR: dir });
    assert.equal(result.status, 0);
    assert.equal(result.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});
