import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  emitAsk,
  emitContext,
  emitDeny,
  projectDir,
  readConfig,
  shellCommand,
  writeTargets,
} from "../lib/runtime.mjs";

function withEnv(value, fn) {
  const before = process.env.CLAUDE_PROJECT_DIR;
  try {
    if (value === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = value;
    fn();
  } finally {
    if (before === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = before;
  }
}

test("projectDir() geeft voorrang aan CLAUDE_PROJECT_DIR, dan payload.cwd, dan process.cwd()", () => {
  withEnv(undefined, () => {
    assert.equal(projectDir({ cwd: "/een/map" }), "/een/map");
    assert.equal(projectDir(null), process.cwd());
  });
  withEnv("/claude/map", () => {
    assert.equal(projectDir({ cwd: "/andere/map" }), "/claude/map");
  });
});

test("readConfig() leest .claude/aios.json en valt terug op een leeg object", () => {
  const dir = mkdtempSync(join(tmpdir(), "aios-runtime-"));
  try {
    assert.deepEqual(readConfig(dir), {});
    mkdirSync(join(dir, ".claude"));
    writeFileSync(join(dir, ".claude", "aios.json"), JSON.stringify({ taal: "Engels" }));
    assert.deepEqual(readConfig(dir), { taal: "Engels" });
    writeFileSync(join(dir, ".claude", "aios.json"), "{kapot");
    assert.deepEqual(readConfig(dir), {});
    writeFileSync(join(dir, ".claude", "aios.json"), "[1,2]");
    assert.deepEqual(readConfig(dir), {});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("shellCommand() leest tool_input.command enkel voor shelltools", () => {
  assert.equal(shellCommand({ tool_name: "Bash", tool_input: { command: "echo hi" } }), "echo hi");
  assert.equal(shellCommand({ tool_name: "PowerShell", tool_input: { command: "Get-Date" } }), "Get-Date");
  assert.equal(shellCommand({ tool_name: "Write", tool_input: { command: "echo hi" } }), null);
  assert.equal(shellCommand(null), null);
});

test("writeTargets() geeft het pad van een Write-call en anders niets", () => {
  assert.deepEqual(writeTargets({ tool_name: "Write", tool_input: { file_path: "/x/y.png" } }), [
    { path: "/x/y.png", added: true },
  ]);
  assert.deepEqual(writeTargets({ tool_name: "Edit", tool_input: { file_path: "/x/y.png" } }), []);
  assert.deepEqual(writeTargets({ tool_name: "Write", tool_input: {} }), []);
});

function capture(fn) {
  const origWrite = process.stdout.write;
  let captured = "";
  process.stdout.write = (chunk) => {
    captured += chunk;
    return true;
  };
  try {
    fn();
  } finally {
    process.stdout.write = origWrite;
  }
  return captured;
}

test("emitDeny(), emitAsk() en emitContext() schrijven de hookSpecificOutput-vorm", () => {
  assert.equal(
    capture(() => emitDeny("PreToolUse", "test reden")),
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: "test reden" },
    }),
  );
  assert.equal(
    capture(() => emitAsk("PreToolUse", "vraag")),
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: "vraag" },
    }),
  );
  const ctx = capture(() => emitContext("UserPromptSubmit", "test context"));
  assert.equal(
    ctx,
    JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: "test context" } }),
  );
  assert.ok(!ctx.startsWith('{"additionalContext"'));
});
