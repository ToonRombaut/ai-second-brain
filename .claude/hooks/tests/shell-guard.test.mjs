import { after, test } from "node:test";
import assert from "node:assert/strict";
import { cleanupTmpDir, makeTmpProjectDir, parseHookStdout, runHook } from "./helpers.mjs";
import { analyse } from "../shell-guard.mjs";

const PROJECT = makeTmpProjectDir("aios-shell-guard-");
const ENV = { CLAUDE_PROJECT_DIR: PROJECT };
const denied = (result) => parseHookStdout(result)?.hookSpecificOutput?.permissionDecision === "deny";
const reasonOf = (result) => parseHookStdout(result).hookSpecificOutput.permissionDecisionReason;

function shell(tool_name, command, env = ENV) {
  return runHook("shell-guard.mjs", { hook_event_name: "PreToolUse", tool_name, tool_input: { command } }, env);
}

// --- Via het echte hookproces (stdin/stdout), zoals Claude Code ---

test("shell-guard.mjs: Bash taskkill //IM -> deny met PID-alternatief uit tooling.md", () => {
  const result = shell("Bash", "taskkill //IM python.exe //F");
  assert.ok(denied(result));
  assert.match(reasonOf(result), /taskkill \/\/PID <pid> \/\/F/);
  assert.match(reasonOf(result), /netstat -ano/);
  assert.match(reasonOf(result), /tooling\.md/);
});

test("shell-guard.mjs: PowerShell Stop-Process -Name node -> deny", () => {
  assert.ok(denied(shell("PowerShell", "Stop-Process -Name node -Force")));
});

test("shell-guard.mjs: Bash git worktree remove --force -> deny met git status --ignored", () => {
  const result = shell("Bash", "git worktree remove --force ../wt");
  assert.ok(denied(result));
  assert.match(reasonOf(result), /git status --ignored/);
});

test("shell-guard.mjs: Bash cat > x <<EOF -> deny met de Write tool", () => {
  const result = shell("Bash", "cat > tmp/x.txt <<'EOF'\nhallo $HOME\nEOF");
  assert.ok(denied(result));
  assert.match(reasonOf(result), /Write tool/);
});

test("shell-guard.mjs: Bash python json.load(sys.stdin) -> deny met node of encoding utf-8", () => {
  const result = shell("Bash", `curl -s https://voorbeeld.nl/api | python -c "import json,sys; print(json.load(sys.stdin))"`);
  assert.ok(denied(result));
  assert.match(reasonOf(result), /encoding/);
});

test("shell-guard.mjs: werkt ook zonder CLAUDE_PROJECT_DIR", () => {
  assert.ok(denied(shell("Bash", "pkill -f node", {})));
});

test("shell-guard.mjs: andere tools en kapotte stdin -> stil doorlaten", () => {
  const other = runHook("shell-guard.mjs", { tool_name: "Write", tool_input: { command: "pkill node" } }, ENV);
  assert.equal(other.stdout.trim(), "");
  const empty = runHook("shell-guard.mjs", undefined, ENV);
  assert.equal(empty.stdout.trim(), "");
  assert.equal(empty.status, 0);
});

// --- Patronen, positief (moet geweigerd worden) ---

const DENY_NAME = [
  "taskkill /IM node.exe /F",
  "taskkill /F /IM node.exe",
  "taskkill //IM python.exe //F",
  "taskkill.exe /im workerd.exe",
  "cmd /c taskkill /IM node.exe",
  `taskkill /F /FI "IMAGENAME eq node.exe"`,
  "pkill node",
  "pkill -f vite",
  "killall python3",
  "sudo pkill -9 node",
  "Stop-Process -Name node",
  "Stop-Process -Name node,python -Force",
  "stop-process -name:node",
  "Get-Process node | Stop-Process -Force",
  "Get-Process -Name python | Stop-Process",
  "Stop-Process -Id (Get-Process node).Id",
  "kill $(pgrep node)",
  "pgrep -f vite | xargs kill",
  `bash -c "pkill -f vite"`,
  `powershell -NoProfile -Command "Stop-Process -Name node -Force"`,
  "npm run build && taskkill //IM node.exe //F",
  "cd x; pkill node",
];

for (const cmd of DENY_NAME) {
  test(`shell-guard analyse: naam-kill geweigerd: ${cmd}`, () => {
    assert.equal(analyse(cmd), "name");
  });
}

const DENY_WORKTREE = [
  "git worktree remove --force ../wt",
  "git worktree remove -f ../wt",
  "git worktree remove ../wt --force",
  "git -C /repo worktree remove -ff ../wt",
];

for (const cmd of DENY_WORKTREE) {
  test(`shell-guard analyse: worktree-force geweigerd: ${cmd}`, () => {
    assert.equal(analyse(cmd), "worktree");
  });
}

const DENY_HEREDOC = [
  "cat > x.txt <<EOF\nhallo\nEOF",
  "cat >> x.txt << 'EOF'\nhallo\nEOF",
  "cat <<'EOF' > x.txt\nhallo\nEOF",
  "cat <<EOF>x.txt\nhallo\nEOF",
  "tee x.txt <<EOF\nhallo\nEOF",
  "cat <<EOF | tee x.txt\nhallo\nEOF",
  "cat <<-EOF > /tmp/x.sh\n\thallo\n\tEOF",
  "@'\nhallo\n'@ | Set-Content x.txt",
  "@\"\nhallo $x\n\"@ | Out-File -FilePath x.txt",
  "Set-Content -Path x.txt -Value @'\nhallo\n'@",
];

for (const cmd of DENY_HEREDOC) {
  test(`shell-guard analyse: heredoc-naar-bestand geweigerd: ${JSON.stringify(cmd)}`, () => {
    assert.equal(analyse(cmd), "heredoc");
  });
}

const DENY_PY = [
  `curl -s https://x | python -c "import json,sys; print(json.load(sys.stdin))"`,
  `curl -s https://x | python3 -c 'import sys,json; d=json.loads(sys.stdin.read())'`,
  `cat f.json | python - <<'EOF'\nimport json, sys\nprint(json.load(sys.stdin))\nEOF`,
  `curl -s https://x | bash -c "python -c 'import json,sys;json.load(sys.stdin)'"`,
];

for (const cmd of DENY_PY) {
  test(`shell-guard analyse: python-stdin geweigerd: ${JSON.stringify(cmd)}`, () => {
    assert.equal(analyse(cmd), "pystdin");
  });
}

// --- Patronen, negatief (moet doorgelaten worden) ---

const ALLOW = [
  // Stoppen op PID
  "taskkill //PID 1234 //F",
  "taskkill /PID 1234 /F",
  "kill 1234",
  "kill -9 1234",
  "Stop-Process -Id 1234 -Force",
  "Get-Process -Id 1234 | Stop-Process",
  "Get-Process node",
  "Get-Process | Select-Object Name, Id",
  "pgrep -f vite",
  "netstat -ano | findstr :3000",
  // Zoeken naar de tekst zelf
  `grep -rn "taskkill /IM" .claude/`,
  `grep "pkill" README.md | head`,
  `rg 'Stop-Process -Name' references/`,
  `echo "gebruik nooit taskkill /IM"`,
  `git commit -m "doc: taskkill /IM en pkill verboden"`,
  `grep -rn "git worktree remove --force" references/werkregels/`,
  `grep -rn "json.load(sys.stdin)" references/`,
  `grep -n 'cat > x <<EOF' references/werkregels/tooling.md`,
  `echo "cat > x <<EOF" >> tmp/notes.txt`,
  // Worktree zonder force
  "git worktree remove ../wt",
  "git worktree list",
  "git worktree add ../wt -b nieuw",
  "git status --ignored",
  // Heredoc als invoer, niet als bestand
  "git commit -F - <<'EOF'\ntitel\n\ntaskkill /IM node staat hier alleen in de commit-tekst\nEOF",
  "cat <<EOF\nhallo\nEOF",
  "cat <<'EOF' | python -c \"import sys; print(sys.stdin.read())\"\nhallo\nEOF",
  "python - <<'EOF'\nprint('hallo')\nEOF",
  "cat bestand.txt > tmp/kopie.txt",
  "echo hallo > tmp/x.txt",
  "cat <<EOF | tee /dev/null\nhallo\nEOF",
  "cat <<EOF 2>&1\nhallo\nEOF",
  "git commit -m @'\ntitel\n'@",
  // Python met expliciete encoding of zonder stdin
  `python -c "import json; print(json.load(open('f.json', encoding='utf-8')))"`,
  `curl -s https://x | PYTHONIOENCODING=utf-8 python -c "import json,sys; json.load(sys.stdin)"`,
  `curl -s https://x | python -c "import sys,json; sys.stdin.reconfigure(encoding='utf-8'); json.load(sys.stdin)"`,
  `python -m json.tool f.json`,
  `node -e "fetch('https://x').then(r=>r.json()).then(console.log)"`,
];

for (const cmd of ALLOW) {
  test(`shell-guard analyse: doorgelaten: ${JSON.stringify(cmd)}`, () => {
    assert.equal(analyse(cmd), null);
  });
}

after(() => cleanupTmpDir(PROJECT));
