import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cleanupTmpDir, denied, fwd, makeTmpProjectDir, parseHookStdout, runHook } from "./helpers.mjs";

function setup(config) {
  const dir = makeTmpProjectDir("aios-root-guard-", config);
  return { dir, env: { CLAUDE_PROJECT_DIR: dir } };
}

const write = (dir, env, file) =>
  runHook("root-guard.mjs", { hook_event_name: "PreToolUse", tool_name: "Write", tool_input: { file_path: file }, cwd: dir }, env);

const shell = (dir, env, tool, command) =>
  runHook("root-guard.mjs", { hook_event_name: "PreToolUse", tool_name: tool, tool_input: { command }, cwd: dir }, env);

test("root-guard.mjs: Write van een los bestand in de root -> deny", () => {
  const { dir, env } = setup();
  try {
    const result = write(dir, env, join(dir, "zwerf.png"));
    assert.ok(denied(result));
    assert.match(parseHookStdout(result).hookSpecificOutput.permissionDecisionReason, /zwerf\.png/);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: Write in tmp/ of een andere map -> geen deny", () => {
  const { dir, env } = setup();
  try {
    assert.equal(write(dir, env, join(dir, "tmp", "zwerf.png")).stdout.trim(), "");
    assert.equal(write(dir, env, join(dir, "references", "notities.md")).stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: toegelaten rootbestanden en dotfiles -> geen deny", () => {
  const { dir, env } = setup();
  try {
    for (const name of ["CLAUDE.md", "README.md", "LICENSE", "NOTICE", "GROEIEN.md", "aios-intake.md", "connections.md", "package.json", ".gitignore", ".env", ".env.example", ".editorconfig"]) {
      assert.equal(write(dir, env, join(dir, name)).stdout.trim(), "", name);
    }
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: bestaand los bestand overschrijven -> geen deny", () => {
  const { dir, env } = setup();
  try {
    writeFileSync(join(dir, "oud.txt"), "x");
    assert.equal(write(dir, env, join(dir, "oud.txt")).stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: rootAllow in aios.json laat een extra bestand toe, een kapotte aios.json niet", () => {
  const { dir, env } = setup({ rootAllow: ["Makefile"] });
  try {
    assert.equal(write(dir, env, join(dir, "Makefile")).stdout.trim(), "");
    assert.ok(denied(write(dir, env, join(dir, "ander.txt"))));
    writeFileSync(join(dir, ".claude", "aios.json"), "{kapot");
    const broken = write(dir, env, join(dir, "Makefile"));
    assert.ok(denied(broken));
    assert.equal(broken.status, 0);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: zonder aios.json werkt de standaardlijst", () => {
  const { dir, env } = setup();
  try {
    assert.equal(write(dir, env, join(dir, "README.md")).stdout.trim(), "");
    assert.ok(denied(write(dir, env, join(dir, "x.csv"))));
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: Write .mcp.json.bak in de root -> deny (vóór dotfile-vrijstelling)", () => {
  const { dir, env } = setup();
  try {
    const result = write(dir, env, join(dir, ".mcp.json.bak"));
    assert.ok(denied(result));
    assert.match(parseHookStdout(result).hookSpecificOutput.permissionDecisionReason, /backup/);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: Bash cp .mcp.json .mcp.json.bak-x -> deny", () => {
  const { dir, env } = setup();
  try {
    assert.ok(denied(shell(dir, env, "Bash", "cp .mcp.json .mcp.json.bak-x")));
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: PowerShell Copy-Item naar absoluut .bak-pad in de root -> deny", () => {
  const { dir, env } = setup();
  try {
    assert.ok(denied(shell(dir, env, "PowerShell", `Copy-Item .mcp.json ${fwd(dir)}/.mcp.json.bak`)));
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: Bash cp van een .bak naar tmp/ -> geen deny", () => {
  const { dir, env } = setup();
  try {
    assert.equal(shell(dir, env, "Bash", "cp .mcp.json.bak tmp/x.json").stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: Bash curl -o zonder pad in de root -> deny, met tmp/ ervoor -> geen deny", () => {
  const { dir, env } = setup();
  try {
    const result = shell(dir, env, "Bash", "curl -s https://voorbeeld.nl -o body.html");
    assert.ok(denied(result));
    assert.match(parseHookStdout(result).hookSpecificOutput.permissionDecisionReason, /tmp\/body\.html/);
    assert.equal(shell(dir, env, "Bash", "curl -s https://voorbeeld.nl -o tmp/body.html").stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: Bash omleiding naar een absoluut pad in de root -> deny, naar tmp/ -> geen deny", () => {
  const { dir, env } = setup();
  try {
    assert.ok(denied(shell(dir, env, "Bash", `echo hoi > ${fwd(dir)}/dump.txt`)));
    mkdirSync(join(dir, "tmp"));
    assert.equal(shell(dir, env, "Bash", `echo hoi > ${fwd(dir)}/tmp/dump.txt`).stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: Bash schrijven naar een toegelaten rootbestand -> geen deny", () => {
  const { dir, env } = setup();
  try {
    assert.equal(shell(dir, env, "Bash", "echo hoi > README.md").stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: screenshot-tool zonder map -> deny, met tmp/ -> geen deny", () => {
  const { dir, env } = setup();
  try {
    const bare = runHook(
      "root-guard.mjs",
      { hook_event_name: "PreToolUse", tool_name: "mcp__playwright__browser_take_screenshot", tool_input: { filename: "scherm.png" }, cwd: dir },
      env,
    );
    assert.ok(denied(bare));
    const ok = runHook(
      "root-guard.mjs",
      { hook_event_name: "PreToolUse", tool_name: "mcp__playwright__browser_take_screenshot", tool_input: { filename: "tmp/scherm.png" }, cwd: dir },
      env,
    );
    assert.equal(ok.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-guard.mjs: kapotte of lege stdin en andere tools -> stil doorlaten", () => {
  const { dir, env } = setup();
  try {
    const empty = runHook("root-guard.mjs", undefined, env);
    assert.equal(empty.stdout.trim(), "");
    assert.equal(empty.status, 0);
    const garbage = runHook("root-guard.mjs", "geen-json", env);
    assert.equal(garbage.stdout.trim(), "");
    assert.equal(garbage.status, 0);
    const other = runHook("root-guard.mjs", { tool_name: "Read", tool_input: { file_path: join(dir, "x.png") } }, env);
    assert.equal(other.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});
