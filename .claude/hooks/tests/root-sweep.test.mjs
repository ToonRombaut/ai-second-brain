import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { HOOKS_DIR, cleanupTmpDir, makeTmpProjectDir } from "./helpers.mjs";

function runRootSweep(cwd, env) {
  const scriptPath = join(HOOKS_DIR, "root-sweep.mjs");
  return spawnSync(process.execPath, [scriptPath], { cwd, encoding: "utf8", env });
}

function cleanEnv(extra = {}) {
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  return { ...env, ...extra };
}

test("root-sweep.mjs: projectroot via CLAUDE_PROJECT_DIR, een los bestand -> melding", () => {
  const dir = makeTmpProjectDir("aios-root-sweep-env-");
  try {
    writeFileSync(join(dir, "zwerf.png"), "x");
    const result = runRootSweep(process.cwd(), cleanEnv({ CLAUDE_PROJECT_DIR: dir }));
    assert.match(result.stdout, /zwerf\.png/);
    assert.match(result.stdout, /rootAllow/);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-sweep.mjs: projectroot via process.cwd() zonder CLAUDE_PROJECT_DIR -> melding", () => {
  const dir = makeTmpProjectDir("aios-root-sweep-cwd-");
  try {
    writeFileSync(join(dir, "zwerf.png"), "x");
    const result = runRootSweep(dir, cleanEnv());
    assert.match(result.stdout, /zwerf\.png/);
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-sweep.mjs: toegelaten bestanden, dotfiles en mappen -> stil", () => {
  const dir = makeTmpProjectDir("aios-root-sweep-ok-");
  try {
    for (const name of ["CLAUDE.md", "README.md", "LICENSE", "NOTICE", "GROEIEN.md", "aios-intake.md", "connections.md", "package.json", ".gitignore", ".env", ".env.example"]) {
      writeFileSync(join(dir, name), "x");
    }
    mkdirSync(join(dir, "tmp"));
    mkdirSync(join(dir, "zomaarmap"));
    const result = runRootSweep(dir, cleanEnv({ CLAUDE_PROJECT_DIR: dir }));
    assert.equal(result.stdout.trim(), "");
  } finally {
    cleanupTmpDir(dir);
  }
});

test("root-sweep.mjs: bestand uit rootAllow in aios.json -> stil, kapotte aios.json -> standaardlijst", () => {
  const dir = makeTmpProjectDir("aios-root-sweep-allow-", { rootAllow: ["Makefile"] });
  try {
    writeFileSync(join(dir, "Makefile"), "x");
    const ok = runRootSweep(dir, cleanEnv({ CLAUDE_PROJECT_DIR: dir }));
    assert.equal(ok.stdout.trim(), "");
    writeFileSync(join(dir, ".claude", "aios.json"), "{kapot");
    const broken = runRootSweep(dir, cleanEnv({ CLAUDE_PROJECT_DIR: dir }));
    assert.match(broken.stdout, /Makefile/);
    assert.equal(broken.status, 0);
  } finally {
    cleanupTmpDir(dir);
  }
});
