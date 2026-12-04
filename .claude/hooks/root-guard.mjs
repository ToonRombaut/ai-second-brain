#!/usr/bin/env node
// PreToolUse hook. Houdt de projectroot schoon: nieuwe losse bestanden in de root worden
// geweigerd. Screenshots, gedownloade HTML, dumps, logs en testscripts horen in tmp/.
//
// Toegelaten in de root: de bestanden in ALLOW hieronder, elk bestand dat met een punt
// begint (.env, .gitignore) en alles wat de gebruiker zelf toevoegt in `.claude/aios.json`
// onder de sleutel `rootAllow` (array met bestandsnamen). Mappen in de root zijn altijd
// toegelaten (context, references, decisions, projects, archives, audits, tmp, modules,
// scripts, .claude, .git): de guard kijkt enkel naar bestanden.
//
// Wat de guard doet:
//   Write:             nieuw bestand rechtstreeks in de root, niet toegelaten -> deny.
//   Bash / PowerShell: een schrijvend commando (-o, >, tee, cp, mv, Copy-Item, Move-Item,
//                      Out-File, Set-Content, Add-Content, Tee-Object, Export-*) naar een
//                      bestandsnaam zonder pad (cwd = root) of met een pad dat in de root
//                      landt -> deny. Een "cd" schakelt enkel de kale-naam-check uit, niet
//                      de absolute-pad-check.
//   .bak:              elk nieuw bestand met .bak in de naam in de root -> deny, vóór de
//                      dotfile-vrijstelling (backups van configbestanden bevatten vaak
//                      sleutels).
//   Screenshot-tools:  filename/path zonder map of met een pad in de root -> deny.
//
// Een deny is geen crash: de call komt terug met de reden en gaat opnieuw met tmp/ ervoor.
// Wat de guard toch mist, vangt root-sweep.mjs bij de volgende prompt. Een kapotte hook
// laat altijd door.

import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, isAbsolute, resolve } from "node:path";
import { emitDeny, projectDir as libProjectDir, readConfig } from "./lib/runtime.mjs";

export const ALLOW = new Set([
  "CLAUDE.md",
  "README.md",
  "LICENSE",
  "NOTICE",
  "GROEIEN.md",
  "aios-intake.md",
  "connections.md",
  "package.json",
  ".gitignore",
  ".env",
  ".env.example",
]);

/** De standaardlijst plus `rootAllow` uit `.claude/aios.json` (foutbestendig). */
export function allowFor(root) {
  const set = new Set(ALLOW);
  const extra = readConfig(root).rootAllow;
  if (Array.isArray(extra)) {
    for (const name of extra) if (typeof name === "string" && name) set.add(name);
  }
  return set;
}

const EXT = "html?|png|jpe?g|webp|gif|svg|json|js|mjs|cjs|ts|py|ps1|sh|php|txt|csv|xml|zip|pdf|log|css|md|liquid|yml|yaml";

// Kale bestandsnaam (geen slash) achter een schrijvende vlag of operator.
const BARE_TARGET = new RegExp(
  `(?:^|[\\s=|;&])(?:-o|-O|--output|>>?|tee(?:\\s+-a)?|` +
    `Out-File(?:\\s+-FilePath)?|Set-Content(?:\\s+-Path)?|Add-Content(?:\\s+-Path)?|Tee-Object(?:\\s+-FilePath)?|Export-\\w+(?:\\s+-Path)?)` +
    `\\s*["']?(?:\\.[\\\\/])?(?<![A-Za-z0-9_.\\\\/-])([A-Za-z0-9_][A-Za-z0-9_.-]*\\.(?:${EXT}))\\b(?![\\\\/])`,
  "i",
);

// Elk pad met een map erin dat op een bestandsextensie eindigt: kandidaat voor de root-check.
const ANY_PATH = new RegExp(`["']?((?:[A-Za-z]:)?[\\\\/][^\\s"'|;&<>]+\\.(?:${EXT}))\\b`, "gi");

// Backups van configbestanden (.mcp.json.bak, x.bak-1, x.bak.1): nooit in de root, ook niet
// als dotfile. Gaat vóór de dotfile-vrijstelling.
const BAK_NAME = /\.bak(?:$|[.\-_])/i;
const BAK_REASON =
  "Backups van configbestanden horen niet in de projectroot: ze bevatten vaak sleutels en belanden zo in git. " +
  "Zet ze in een map buiten de repo of in tmp/.";

const WRITE_BEFORE_BAK =
  /(?:^|\s)(?:-o|-O|--output|>>?|tee(?:\s+-a)?|Out-File(?:\s+-FilePath)?|Set-Content(?:\s+-Path)?|Add-Content(?:\s+-Path)?|Tee-Object(?:\s+-FilePath)?|Export-\w+(?:\s+-Path)?)\s*$/i;

const SCREENSHOT_TOOLS = /take_screenshot$/;

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return null;
  }
}

function norm(p) {
  // Git Bash geeft /c/pad, Windows geeft C:\pad: allebei naar c:/pad.
  const unix = /^\/([a-zA-Z])\//.exec(p);
  if (unix) p = `${unix[1]}:/${p.slice(3)}`;
  return resolve(p).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
}

function landsInRoot(p, root) {
  if (!isAbsolute(p) && !/^\/[a-zA-Z]\//.test(p)) return false;
  return norm(dirname(p)) === root;
}

const HINT =
  "Tijdelijke bestanden (screenshots, gedownloade HTML of JS, dumps, testscripts, logs) horen in tmp/. " +
  "Hoort dit blijvend in de root, vraag de gebruiker dan om de naam toe te laten via `rootAllow` in .claude/aios.json in plaats van het stil te plaatsen.";

// Zoekt in een shellcommando een schrijfdoel waarvan de naam .bak bevat en dat in de root landt
// (absoluut pad, of kale naam terwijl de cwd de root is). Geeft de bestandsnaam of null.
function bakTarget(cmd, root, cwdIsRoot, changesDir) {
  const inRoot = (tok) => {
    const t = tok.replace(/^["']|["']$/g, "");
    if (!BAK_NAME.test(basename(t))) return null;
    if (/[\\/]/.test(t)) return landsInRoot(t, root) ? basename(t) : null;
    return cwdIsRoot && !changesDir ? t : null;
  };
  for (const seg of cmd.split(/&&|\|\||;|\n/)) {
    const toks = seg.trim().replace(/^git\s+/, "").split(/\s+/);
    if (/^(?:cp|mv|Copy-Item|Move-Item)$/i.test(toks[0] || "")) {
      const di = toks.findIndex((t) => /^-Destination$/i.test(t));
      const dest = di >= 0 ? toks[di + 1] : toks.filter((t) => !t.startsWith("-")).at(-1);
      const hit = dest && toks.length > 2 ? inRoot(dest) : null;
      if (hit) return hit;
    }
    // Schrijfvlaggen en omleidingen: het token direct erachter.
    const parts = seg.split(/(\s+)/);
    let acc = "";
    for (let i = 0; i < parts.length; i++) {
      if (/^\s*$/.test(parts[i])) { acc += parts[i]; continue; }
      const m = /^(>>?)(.+)$/.exec(parts[i]);
      if (m) { const hit = inRoot(m[2]); if (hit) return hit; }
      else if (WRITE_BEFORE_BAK.test(acc)) { const hit = inRoot(parts[i]); if (hit) return hit; }
      acc += parts[i];
    }
  }
  return null;
}

function main() {
  const payload = readStdin();
  if (!payload) return;

  const projectDir = libProjectDir(payload);
  const root = norm(projectDir);
  const allow = allowFor(projectDir);
  const input = payload.tool_input || {};
  const tool = payload.tool_name || "";

  if (tool === "Write") {
    const filePath = input.file_path;
    if (!filePath) return;
    const name = basename(filePath);
    if (norm(dirname(filePath)) !== root) return;
    if (BAK_NAME.test(name)) {
      emitDeny("PreToolUse", `Projectroot: "${name}" is een backup. ${BAK_REASON}`);
      return;
    }
    if (allow.has(name) || name.startsWith(".")) return;
    if (existsSync(filePath)) return;
    emitDeny("PreToolUse", `Projectroot: "${name}" is een nieuw los bestand in de projectroot. ${HINT}`);
    return;
  }

  if (SCREENSHOT_TOOLS.test(tool)) {
    const target = input.filename || input.filePath || input.path;
    if (!target) return;
    const hasDir = /[\\/]/.test(target);
    if (!hasDir || landsInRoot(target, root)) {
      emitDeny("PreToolUse", `Projectroot: screenshot "${basename(target)}" zou in de projectroot landen. Geef tmp/${basename(target)} als bestandsnaam.`);
    }
    return;
  }

  if (tool === "Bash" || tool === "PowerShell") {
    const cmd = input.command || "";
    const cwdIsRoot = norm(payload.cwd || projectDir) === root;
    const changesDir = /\b(?:cd|Set-Location|pushd)\s+\S+/i.test(cmd);

    // Backups (.bak) in de root: vóór alle vrijstellingen.
    const bak = bakTarget(cmd, root, cwdIsRoot, changesDir);
    if (bak) {
      emitDeny("PreToolUse", `Projectroot: dit commando schrijft de backup "${bak}" in de projectroot. ${BAK_REASON}`);
      return;
    }

    // Absolute paden die in de root landen: geldt altijd, ook na een cd.
    for (const m of cmd.matchAll(ANY_PATH)) {
      const p = m[1];
      const name = basename(p);
      if (allow.has(name) || name.startsWith(".")) continue;
      if (!landsInRoot(p, root)) continue;
      // Enkel schrijvend gebruik: het pad staat achter een schrijfvlag of -commando.
      const before = cmd.slice(0, m.index);
      if (!/(?:-o|-O|--output|>>?|\btee\b|\bcp\b|\bmv\b|Copy-Item|Move-Item|Out-File|Set-Content|Add-Content|Tee-Object|Export-\w+|-Destination|-FilePath|-Path)\s*(?:-\S+\s+)*[^\n]{0,120}$/i.test(before)) continue;
      emitDeny("PreToolUse", `Projectroot: dit commando schrijft "${name}" in de projectroot. Zet het in tmp/ (tmp/${name}). ${HINT}`);
      return;
    }

    if (!cwdIsRoot || changesDir) return;

    // cp / mv / Copy-Item / Move-Item: bron en doel houdt een regex niet uit elkaar (vlaggen,
    // "git mv -k a tmp/"), dus per segment het laatste argument, of wat achter -Destination staat.
    for (const seg of cmd.split(/&&|\|\||;|\n/)) {
      const toks = seg.trim().replace(/^git\s+/, "").split(/\s+/);
      if (!/^(?:cp|mv|Copy-Item|Move-Item)$/i.test(toks[0] || "")) continue;
      const di = toks.findIndex((t) => /^-Destination$/i.test(t));
      const dest = di >= 0 ? toks[di + 1] : toks.filter((t) => !t.startsWith("-")).at(-1);
      if (!dest || /[\\/]/.test(dest)) continue;
      const name = dest.replace(/^["']|["']$/g, "");
      if (allow.has(name) || !new RegExp(`\\.(?:${EXT})$`, "i").test(name)) continue;
      emitDeny("PreToolUse", `Projectroot: dit commando kopieert of verplaatst "${name}" naar de projectroot. Zet er tmp/ voor (tmp/${name}) of kies de projectmap waar het hoort.`);
      return;
    }

    const m = BARE_TARGET.exec(cmd);
    if (!m) return;
    const name = m[1];
    if (allow.has(name)) return;
    emitDeny("PreToolUse", `Projectroot: dit commando schrijft "${name}" zonder pad in de projectroot. Zet er tmp/ voor (tmp/${name}). Die map is gitignored en mag op elk moment leeg.`);
  }
}

if (process.argv[1] && /root-guard\.mjs$/.test(process.argv[1])) {
  try {
    main();
  } catch {
    // Een kapotte hook mag nooit een tool-call tegenhouden.
  }
}
