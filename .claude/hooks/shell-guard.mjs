#!/usr/bin/env node
// PreToolUse hook op Bash en PowerShell. Weigert vier shell-valkuilen die ondanks een
// tekstregel in references/werkregels/tooling.md blijven terugkomen:
//   1. Processen stoppen op naam: taskkill met /IM (of //IM, of /FI "IMAGENAME ..."), pkill,
//      killall, Stop-Process -Name, Get-Process ... | Stop-Process, kill $(pgrep ...).
//      Alternatief: enkel op PID.
//   2. git worktree remove met --force of -f.
//   3. Een heredoc die een bestand schrijft: cat > x <<EOF, cat <<EOF > x, tee x <<EOF,
//      cat <<EOF | tee x, en de PowerShell-variant (here-string naar Set-Content, Out-File,
//      Add-Content of Tee-Object). Alternatief: de Write tool.
//   4. python die JSON van stdin leest (json.load(sys.stdin)): stdin komt in cp1252 binnen
//      op Windows.
//
// Hoe hij zoekt: het commando wordt quote-bewust in pijplijnen en stages gesplitst, en alleen
// het commandowoord van een stage telt (na wrappers als sudo, env, xargs). Zo blokkeert
// `grep "taskkill /IM" bestand` niet, want daar is grep het commando. Heredoc-bodies worden
// eerst weggehaald (ze zijn data, geen commando), behalve voor een python-stage die er zelf
// een leest. Wrappers als `bash -c "..."`, `cmd /c ...` en `powershell -Command ...` worden
// uitgepakt en opnieuw gecontroleerd (maximaal drie niveaus diep).
//
// Bewust NIET afgedekt: taskkill via Start-Process of ssh/wsl, WMI/CIM-terminate op naam,
// `ps | grep | xargs kill`, een heredoc waarvan de uitvoer (niet de inhoud) naar een bestand
// gaat (`python - <<EOF > out`), python die stdin via een scriptbestand leest, en een
// worktree-force via een alias of git-config. Ook een commandowoord dat in een quote-string
// met een `;` of `|` zit en met een los apostrof-teken de quote-telling verstoort, kan
// onopgemerkt blijven (fail-open). Dit is een vangnet, geen garantie.
//
// Geen Windows-specifieke paden: werkt ook op macOS en Linux. Een kapotte hook laat altijd door.

import { readFileSync } from "node:fs";
import { emitDeny, shellCommand } from "./lib/runtime.mjs";

const MAX_DEPTH = 3;
const WRAPPERS = new Set(["sudo", "nohup", "time", "command", "exec", "env", "call", "start", "xargs", "nice"]);

const REASONS = {
  name:
    "Shell-guard: processen stoppen op naam is geweigerd (taskkill /IM, pkill, killall, Stop-Process -Name, " +
    "Get-Process | Stop-Process). Op deze machine draaien parallelle workers, MCP-servers en andere tools " +
    "onder dezelfde naam en die gaan mee onderuit. Stop enkel een proces dat je zelf startte, op zijn PID: " +
    "`taskkill //PID <pid> //F`, `kill <pid>` of `Stop-Process -Id <pid>`. Noteer de PID bij het starten, of zoek " +
    "hem via de poort: `netstat -ano | findstr :<poort>` (Windows) of `lsof -i :<poort>` (macOS, Linux). " +
    "Zie references/werkregels/tooling.md.",
  worktree:
    "Shell-guard: `git worktree remove --force` is geweigerd. --force gooit ook gitignored bestanden weg " +
    "(seedscripts, .dev.vars, lokale testdata). Draai eerst `git status --ignored` in de worktree, kopieer " +
    "wat je nog nodig hebt naar de hoofd-tree en verwijder de worktree dan zonder --force. Weigert git dat " +
    "omdat hij niet schoon is, los dat dan op (committen of verplaatsen) in plaats van te forceren. " +
    "Zie references/werkregels/tooling.md.",
  heredoc:
    "Shell-guard: een heredoc die naar een bestand schrijft is geweigerd. De shell interpreteert `$`, backticks, " +
    "quotes en backslashes in je inhoud en knipt ze stil weg. Gebruik de Write tool, en controleer bij een lange " +
    "string daarna de bytelengte van het bestand tegen de bron. Een heredoc als invoer voor een programma " +
    "(git commit -F -, python -) mag wel. Zie references/werkregels/tooling.md.",
  pystdin:
    "Shell-guard: python die JSON van stdin leest (json.load(sys.stdin)) is geweigerd. Python leest stdin in de " +
    "console-codepagina (cp1252), dus UTF-8 komt er als mojibake uit (Cafe met accent wordt CafÃ©). Gebruik node met " +
    "fetch, of Python met een expliciete encoding op het bestand: json.load(open(pad, encoding='utf-8')). " +
    "Wil je toch stdin, zet dan sys.stdin.reconfigure(encoding='utf-8') of PYTHONIOENCODING=utf-8 in dezelfde " +
    "call. Zie references/werkregels/tooling.md.",
};

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return null;
  }
}

// --- Parsing -------------------------------------------------------------------------------

/** Haalt heredoc-bodies uit het commando. Markers binnen quotes tellen niet mee. */
function stripHeredocs(cmd) {
  let out = "";
  const bodies = [];
  let q = null;
  let pending = [];
  let i = 0;
  while (i < cmd.length) {
    const c = cmd[i];
    if (q) {
      out += c;
      if (c === "\\" && q === '"' && i + 1 < cmd.length) {
        out += cmd[i + 1];
        i += 2;
        continue;
      }
      if (c === q) q = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      out += c;
      i++;
      continue;
    }
    if (c === "<" && cmd[i + 1] === "<" && cmd[i + 2] !== "<" && cmd[i - 1] !== "<") {
      const m = /^<<-?[ \t]*(['"]?)([A-Za-z_]\w*)\1/.exec(cmd.slice(i));
      if (m) {
        pending.push(m[2]);
        out += m[0];
        i += m[0].length;
        continue;
      }
    }
    if (c === "\n") {
      out += c;
      i++;
      for (const delim of pending) {
        let body = "";
        while (i < cmd.length) {
          let e = cmd.indexOf("\n", i);
          if (e < 0) e = cmd.length;
          const line = cmd.slice(i, e);
          i = Math.min(e + 1, cmd.length);
          if (line.replace(/\r$/, "").trim() === delim) break;
          body += line + "\n";
        }
        bodies.push(body);
      }
      pending = [];
      continue;
    }
    out += c;
    i++;
  }
  return { text: out, bodies };
}

/** Splitst op ; && || & en newline (nieuwe pijplijn) en op | (volgende stage), buiten quotes. */
function splitPipelines(text) {
  const pipelines = [];
  let stages = [];
  let buf = "";
  let q = null;
  const endStage = () => {
    stages.push(buf);
    buf = "";
  };
  const endPipe = () => {
    endStage();
    pipelines.push(stages);
    stages = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const n = text[i + 1];
    const p = text[i - 1];
    if (q) {
      buf += c;
      if (c === "\\" && q === '"' && n !== undefined) {
        buf += n;
        i++;
      } else if (c === q) q = null;
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      buf += c;
      continue;
    }
    if (c === "\\" && n !== undefined && n !== "\n" && n !== "\r") {
      buf += c + n;
      i++;
      continue;
    }
    if (c === "&" && n === "&") { endPipe(); i++; continue; }
    if (c === "|" && n === "|") { endPipe(); i++; continue; }
    if (c === "|") { endStage(); continue; }
    if (c === ";" || c === "\n") { endPipe(); continue; }
    if (c === "&" && p !== ">" && p !== "<" && p !== "&" && n !== ">" && n !== "&") { endPipe(); continue; }
    buf += c;
  }
  endPipe();
  return pipelines;
}

function tokenize(s) {
  const tokens = [];
  let buf = "";
  let has = false;
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = null;
      else if (c === "\\" && q === '"' && i + 1 < s.length) buf += s[++i];
      else buf += c;
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      has = true;
      continue;
    }
    if (/\s/.test(c)) {
      if (has || buf) tokens.push(buf);
      buf = "";
      has = false;
      continue;
    }
    buf += c;
    has = true;
  }
  if (has || buf) tokens.push(buf);
  return tokens;
}

const base = (t) =>
  String(t).split(/[\\/]/).pop().toLowerCase().replace(/\.(exe|cmd|bat|ps1|com)$/, "");

function commandIndex(tokens) {
  let i = 0;
  let wrapped = false;
  while (i < tokens.length) {
    const t = tokens[i];
    if (WRAPPERS.has(base(t))) {
      wrapped = true;
      i++;
    } else if (t === "&" || t === "." || /^[A-Za-z_]\w*=/.test(t) || /^\d*<<(?!<)/.test(t) || t === "#") {
      if (t === "#") return tokens.length;
      i++;
    } else if (wrapped && /^-/.test(t)) i++;
    else break;
  }
  return i;
}

function toStage(raw) {
  // `<<EOF>x` is een heredoc-token met een omleiding eraan geplakt: splits ze.
  const tokens = tokenize(raw).flatMap((t) => {
    const m = /^(\d*<<-?[A-Za-z_]\w*)(>>?.+)$/.exec(t);
    return m ? [m[1], m[2]] : [t];
  });
  const ci = commandIndex(tokens);
  return { raw, tokens, cmd: ci < tokens.length ? base(tokens[ci]) : "", args: tokens.slice(ci + 1) };
}

// --- Checks --------------------------------------------------------------------------------

function fileRedirects(tokens) {
  const targets = [];
  for (let j = 0; j < tokens.length; j++) {
    const m = /^(?:\d*|&)>>?(.*)$/.exec(tokens[j]);
    if (!m) continue;
    const target = m[1] === "" ? tokens[j + 1] || "" : m[1];
    if (!target || target.startsWith("&") || target === "-") continue;
    if (/^(?:\/dev\/(?:null|stdout|stderr)|nul)$/i.test(target)) continue;
    targets.push(target);
  }
  return targets;
}

const teeTargets = (args) =>
  args.filter((a) => !a.startsWith("-") && !/^(?:\/dev\/(?:null|stdout|stderr)|nul)$/i.test(a));

const PY_CMD = /^py(?:thon(?:w)?(?:\d+(?:\.\d+)*)?)?$/;
const PY_STDIN = /json\.loads?\s*\(\s*sys\.stdin/;
const PY_ENCODED = /reconfigure\s*\(|TextIOWrapper|stdin\.buffer|PYTHONIOENCODING|PYTHONUTF8|-X\s*utf8/i;
const PS_STOP = new Set(["stop-process", "spps"]);

function nameKill(st) {
  const { cmd, args } = st;
  const joined = args.join(" ");
  if (cmd === "taskkill") {
    if (args.some((a) => /^(?:\/{1,2}|-)im$/i.test(a))) return true;
    const fi = args.findIndex((a) => /^(?:\/{1,2}|-)fi$/i.test(a));
    if (fi >= 0 && /imagename/i.test(args[fi + 1] || "")) return true;
    return false;
  }
  if (cmd === "pkill" || cmd === "killall") return true;
  if (PS_STOP.has(cmd) || cmd === "kill") {
    if (args.some((a) => /^-na(?:m(?:e)?)?(?::|$)/i.test(a))) return true;
    if (/\(\s*(?:get-process|gps)\b/i.test(joined)) return true;
    if (cmd === "kill" && /\$\(\s*(?:pgrep|pidof)\b|`\s*(?:pgrep|pidof)\b/.test(joined)) return true;
  }
  return false;
}

function worktreeForce(st) {
  if (st.cmd !== "git") return false;
  const w = st.args.indexOf("worktree");
  if (w < 0) return false;
  const rest = st.args.slice(w + 1);
  const r = rest.findIndex((a) => !a.startsWith("-"));
  if (r < 0 || rest[r] !== "remove") return false;
  return rest.slice(r + 1).some((a) => a === "--force" || /^-[a-eg-z]*f[a-z]*$/i.test(a) && !a.startsWith("--"));
}

function pythonStdin(st, ctx) {
  if (!PY_CMD.test(st.cmd)) return false;
  const text = st.raw + (st.tokens.some((t) => /^\d*<<(?!<)/.test(t)) ? "\n" + ctx.bodies.join("\n") : "");
  if (!PY_STDIN.test(text)) return false;
  return !PY_ENCODED.test(ctx.full + "\n" + text);
}

function heredocWrite(pipeline) {
  for (const hs of pipeline) {
    if (!hs.tokens.some((t) => /^\d*<<(?!<)/.test(t))) continue;
    const writer = hs.cmd === "cat" || hs.cmd === "tee" || hs.cmd === ":" || hs.cmd === "true" || hs.cmd === "" || hs.cmd.startsWith(">");
    if (!writer) continue;
    if (fileRedirects(hs.tokens).length) return true;
    if (hs.cmd === "tee" && teeTargets(hs.args).length) return true;
    if (pipeline.some((s) => s !== hs && s.cmd === "tee" && teeTargets(s.args).length)) return true;
  }
  return false;
}

const PS_HERE_PIPE = /@(['"])[ \t]*\r?\n[\s\S]*?\r?\n\1@\s*(?:\|\s*(?:Set-Content|Add-Content|Out-File|Tee-Object)\b|>>?\s*[^\s&])/i;
const PS_HERE_VALUE = /\b(?:Set-Content|Add-Content|Out-File)\b[^\n]*@(['"])[ \t]*\r?\n/i;

function unwrap(st) {
  const { cmd, args } = st;
  if (["bash", "sh", "zsh", "dash"].includes(cmd)) {
    const i = args.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
    return i >= 0 && args[i + 1] ? args[i + 1] : null;
  }
  if (cmd === "cmd") {
    const i = args.findIndex((a) => /^\/{1,2}[ck]$/i.test(a));
    return i >= 0 ? args.slice(i + 1).join(" ") : null;
  }
  if (cmd === "powershell" || cmd === "pwsh") {
    const i = args.findIndex((a) => /^-c(?:o(?:m(?:m(?:a(?:n(?:d)?)?)?)?)?)?$/i.test(a));
    return i >= 0 ? args.slice(i + 1).join(" ") : null;
  }
  return null;
}

/** Geeft de sleutel van de weigerreden, of null. */
export function analyse(command, depth = 0) {
  if (!command || depth > MAX_DEPTH) return null;
  if (PS_HERE_PIPE.test(command) || PS_HERE_VALUE.test(command)) return "heredoc";

  const { text, bodies } = stripHeredocs(command);
  const ctx = { bodies, full: command };

  for (const stagesRaw of splitPipelines(text)) {
    const pipeline = stagesRaw.map(toStage).filter((s) => s.tokens.length);
    for (const st of pipeline) {
      if (nameKill(st)) return "name";
      if (worktreeForce(st)) return "worktree";
      if (pythonStdin(st, ctx)) return "pystdin";
      const inner = unwrap(st);
      if (inner) {
        const hit = analyse(inner, depth + 1);
        if (hit) return hit;
      }
    }
    // Pijplijn-niveau: Get-Process zonder -Id naar Stop-Process, pgrep naar xargs kill.
    const gp = pipeline.findIndex((s) => (s.cmd === "get-process" || s.cmd === "gps") && !s.args.some((a) => /^-id$/i.test(a)));
    if (gp >= 0 && pipeline.slice(gp + 1).some((s) => PS_STOP.has(s.cmd))) return "name";
    const pg = pipeline.findIndex((s) => s.cmd === "pgrep" || s.cmd === "pidof");
    if (pg >= 0 && stagesRaw.slice(pg + 1).some((r) => /^\s*xargs\s+(?:-\S+\s+)*(?:kill|pkill)\b/i.test(r))) return "name";
    if (heredocWrite(pipeline)) return "heredoc";
  }
  return null;
}

function main() {
  const payload = readStdin();
  if (!payload) return;
  const command = shellCommand(payload);
  if (!command) return;
  const hit = analyse(String(command));
  if (hit) emitDeny("PreToolUse", REASONS[hit]);
}

if (process.argv[1] && /shell-guard\.mjs$/.test(process.argv[1])) {
  try {
    main();
  } catch {
    // Een kapotte hook mag nooit een tool-call tegenhouden.
  }
}
