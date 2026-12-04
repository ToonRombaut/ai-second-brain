#!/usr/bin/env node
// UserPromptSubmit hook. Meldt bij elke prompt welke losse bestanden in de projectroot staan
// die er niet horen, zodat ze dezelfde beurt nog naar tmp/ of hun echte map verhuizen.
//
// Waarom naast root-guard: de guard is een deurwachter op tool-calls en mist alles wat
// langs een andere weg binnenkomt (een subagent op een ander pad, een script dat zelf
// schrijft, een tool die nog niet in de matcher staat). Een net bij de prompt vangt wat
// de deur miste.
//
// Kijkt ook naar gitignored bestanden (*.png, *.log): die zijn onzichtbaar voor git status
// maar staan wel in de map. Kost één readdir per prompt, geen git-call. Extra toegelaten
// rootbestanden staan in `.claude/aios.json` onder `rootAllow`.

import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { allowFor } from "./root-guard.mjs";
import { projectDir } from "./lib/runtime.mjs";

function main() {
  // Dit hook krijgt geen stdin met een cwd, dus de root komt uit CLAUDE_PROJECT_DIR of process.cwd().
  const root = projectDir(null);
  const allow = allowFor(root);
  const stray = [];
  for (const name of readdirSync(root)) {
    if (name.startsWith(".")) continue;
    if (allow.has(name)) continue;
    let st;
    try {
      st = statSync(join(root, name));
    } catch {
      continue;
    }
    if (!st.isFile()) continue;
    stray.push(name);
  }
  if (!stray.length) return;
  process.stdout.write(
    `Zwerfbestanden in de projectroot: ${stray.join(", ")}. Verhuis ze deze beurt naar tmp/ ` +
      `(tijdelijk) of naar hun projectmap (blijvend), en zeg de gebruiker wat je deed. ` +
      `Hoort een bestand blijvend in de root, laat de gebruiker de naam toevoegen aan rootAllow in .claude/aios.json.\n`,
  );
}

try {
  main();
} catch {
  // Nooit een prompt blokkeren.
}
