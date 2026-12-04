#!/usr/bin/env node
// UserPromptSubmit hook. Injecteert bij elke prompt een korte herinnering aan de
// werkafspraken en de routing naar workers.
//
// Waarom hier en niet enkel in CLAUDE.md: een bestand wordt één keer gelezen en verdunt in
// een groeiend gesprek. Wat met de gebruikersbeurt meekomt, staat er elke keer opnieuw.
// Een regel die aan een gevoel hangt ("delegeer als je onzeker bent") vuurt bijna nooit;
// daarom staan de planner-triggers hier als waarneembare handelingen.
//
// Houd dit kort, onder 160 woorden: elke regel wordt bij elke prompt betaald. De volledige
// uitleg staat in CLAUDE.md en in de beschrijving van elke agent in .claude/agents/.
//
// De antwoordtaal komt uit `.claude/aios.json` (sleutel `taal`, standaard Nederlands).
// Faalt altijd open: bij een leesfout geen blokkade, de standaardtekst blijft gelijk.

import { readFileSync } from "node:fs";
import { emitContext, projectDir, readConfig } from "./lib/runtime.mjs";

const DEFAULT_TAAL = "Nederlands";

export function buildContext(taal) {
  return [
    `Antwoordtaal: ${taal}.`,
    "Resultaat eerst, zonder samenvatting van wat je deed. Loopt iets vast: hoogstens twee pogingen op dezelfde route, dan stoppen en melden wat faalde, met opties. Wacht er iets op de gebruiker, eindig dan met een blok 'Open voor jou': elke open vraag of keuze, genummerd, tot de gebruiker antwoordt of het laat vallen. Niets open, geen blok.",
    "Routing: de hoofdloop plant, beslist en reviewt; workers voeren uit. Mechanisch werk (zoeken, lezen, hernoemen) naar worker-light. Code en uitvoering naar worker-standard. Zwaar, afgebakend denkwerk naar worker-heavy. Een spec met bouwplan, of een plan van meer dan vijf stappen, gaat eerst naar planner. Delegeer met een complete brief, parallel in één bericht waar het kan.",
  ].join("\n");
}

function main() {
  let payload = null;
  try {
    payload = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    // Geen of kapotte stdin: ga door met de standaardinstellingen.
  }
  const taal = readConfig(projectDir(payload)).taal;
  emitContext("UserPromptSubmit", buildContext(typeof taal === "string" && taal.trim() ? taal.trim() : DEFAULT_TAAL));
}

if (process.argv[1] && /routing-nudge\.mjs$/.test(process.argv[1])) {
  try {
    main();
  } catch {
    // Een kapotte hook mag nooit een prompt tegenhouden.
  }
}
