import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanupTmpDir, makeTmpProjectDir, parseHookStdout, runHook } from "./helpers.mjs";

const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

// Fixture-config in de tijdelijke projectmap: budget 100 woorden.
function setup(currentWords, config = { claudeMdBudget: 100 }) {
  const dir = makeTmpProjectDir("claude-md-budget-", config);
  mkdirSync(join(dir, "sub"));
  writeFileSync(join(dir, "CLAUDE.md"), words(currentWords) + "\n");
  writeFileSync(join(dir, "sub", "CLAUDE.md"), words(currentWords) + "\n");
  return dir;
}

function run(dir, tool_name, tool_input) {
  const result = runHook(
    "claude-md-budget.mjs",
    { hook_event_name: "PreToolUse", tool_name, tool_input, cwd: dir },
    { CLAUDE_PROJECT_DIR: dir },
  );
  return { result, out: parseHookStdout(result) };
}

test("Write boven budget en groter -> deny met telling en verwijzing naar werkregels", () => {
  const dir = setup(90);
  try {
    const { out } = run(dir, "Write", { file_path: join(dir, "CLAUDE.md"), content: words(120) });
    assert.equal(out?.hookSpecificOutput?.permissionDecision, "deny");
    const reason = out.hookSpecificOutput.permissionDecisionReason;
    assert.match(reason, /90/);
    assert.match(reason, /120/);
    assert.match(reason, /budget is 100/);
    assert.match(reason, /references\/werkregels\//);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("Edit boven budget en groter -> deny (Windows-backslashes, andere hoofdletters)", () => {
  const dir = setup(100);
  try {
    const { out } = run(dir, "Edit", {
      file_path: join(dir, "claude.md").replace(/\//g, "\\"),
      old_string: "w0",
      new_string: "w0 " + words(5),
    });
    assert.equal(out?.hookSpecificOutput?.permissionDecision, "deny");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("MultiEdit telt alle edits mee -> deny", () => {
  const dir = setup(95);
  try {
    const { out } = run(dir, "MultiEdit", {
      file_path: join(dir, "CLAUDE.md"),
      edits: [
        { old_string: "w0", new_string: "w0 a b c" },
        { old_string: "w1", new_string: "w1 d e f" },
      ],
    });
    assert.equal(out?.hookSpecificOutput?.permissionDecision, "deny");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("Edit die inkort boven budget -> allow", () => {
  const dir = setup(150);
  try {
    const { result } = run(dir, "Edit", {
      file_path: join(dir, "CLAUDE.md"),
      old_string: "w10 w11 w12 w13 w14",
      new_string: "w10",
    });
    assert.equal(result.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("Edit onder budget -> allow", () => {
  const dir = setup(50);
  try {
    const { result } = run(dir, "Edit", {
      file_path: join(dir, "CLAUDE.md"),
      old_string: "w0",
      new_string: "w0 extra woorden erbij",
    });
    assert.equal(result.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("Edit met replace_all telt elke vervanging mee -> deny", () => {
  const dir = setup(90);
  try {
    writeFileSync(join(dir, "CLAUDE.md"), "x ".repeat(90));
    const { out } = run(dir, "Edit", {
      file_path: join(dir, "CLAUDE.md"),
      old_string: "x",
      new_string: "x y",
      replace_all: true,
    });
    assert.equal(out?.hookSpecificOutput?.permissionDecision, "deny");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("ander bestand en CLAUDE.md in submap -> allow", () => {
  const dir = setup(50);
  try {
    const a = run(dir, "Write", { file_path: join(dir, "README.md"), content: words(500) });
    const b = run(dir, "Write", { file_path: join(dir, "sub", "CLAUDE.md"), content: words(500) });
    assert.equal(a.result.stdout.trim(), "");
    assert.equal(b.result.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("zonder aios.json geldt het standaardbudget van 4000 woorden", () => {
  const dir = setup(90, null);
  try {
    const under = run(dir, "Write", { file_path: join(dir, "CLAUDE.md"), content: words(3900) });
    assert.equal(under.result.stdout.trim(), "");
    const over = run(dir, "Write", { file_path: join(dir, "CLAUDE.md"), content: words(4100) });
    assert.equal(over.out?.hookSpecificOutput?.permissionDecision, "deny");
    assert.match(over.out.hookSpecificOutput.permissionDecisionReason, /budget is 4000/);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("kapotte aios.json of ongeldig budget -> standaardbudget, niet blokkeren", () => {
  const dir = setup(90, "{kapot");
  try {
    const broken = run(dir, "Write", { file_path: join(dir, "CLAUDE.md"), content: words(500) });
    assert.equal(broken.result.stdout.trim(), "");
    assert.equal(broken.result.status, 0);
    writeFileSync(join(dir, ".claude", "aios.json"), JSON.stringify({ claudeMdBudget: "veel" }));
    const invalid = run(dir, "Write", { file_path: join(dir, "CLAUDE.md"), content: words(500) });
    assert.equal(invalid.result.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("kapotte input en onleesbaar bestand -> allow", () => {
  const dir = setup(50);
  try {
    const broken = runHook("claude-md-budget.mjs", undefined, { CLAUDE_PROJECT_DIR: dir });
    assert.equal(broken.stdout.trim(), "");
    assert.equal(broken.status, 0);
    const garbage = runHook("claude-md-budget.mjs", "niet-json", { CLAUDE_PROJECT_DIR: dir });
    assert.equal(garbage.status, 0);
    const missing = run(dir, "Edit", { file_path: join(dir, "CLAUDE.md"), old_string: "bestaatniet", new_string: words(500) });
    assert.equal(missing.result.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});
