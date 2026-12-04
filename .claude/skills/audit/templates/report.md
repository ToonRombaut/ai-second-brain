---
audit_kind: aios
history_schema: 1
run_id: "<YYYY-MM-DD-HHMMSS-suffix, tijdzone van de gebruiker>"
started_at: "<ISO-8601 met offset>"
completed_at: "<ISO-8601 met offset>"
project_root: "<absoluut doorgelicht pad, met forward slashes>"
project_identity: "<geverifieerde projectidentiteit, zonder credentials>"
report_status: complete
rubric_version: 2
previous_reports: []
score_baseline: null
scores_comparable: false
scores:
  context: null
  connections: null
  capabilities: null
  cadence: null
  raw_total: null
  final: null
---

# AIOS-audit: <project en datum>

## Conclusie en scope
<Wat werkt, de zwaarste mismatch, welke domeinen, workflows en zoekproeven bekeken zijn, aantallen, uitsluitingen en verificatiegrenzen. Markeer een gedeeltelijke run expliciet.>

## Bevindingen over CLAUDE.md
<Welke handleiding en lokale overrides gelezen (gecontroleerd, ontbreekt, niet gecontroleerd), bevindingen-ID's met bestand en regel, scope, en de zin "Er is geen handleiding gewijzigd.">

## Zoekproeven
<Vijf gekozen vragen, gevolgde routes, bronnen, en direct, via zoeken of niet gevonden.>

## Wat werkt
<Tot drie sterktes met bewijs.>

## Geverifieerde operationele betrouwbaarheid
<Alle twintig criterium-ID's met punten, vier subtotalen, ruwe som, plafonds met reden, eindscore en stadium. Houd defecten en ontbrekend bewijs uit elkaar. Dit meet geverifieerde operationele betrouwbaarheid, niet het algemene nut. Gedeeltelijke of niet gescoorde velden blijven null.>

## Sinds de vorige audit
<Klikbare links naar vorige rapporten en de scorebasis, of "eerste vastgelegde basismeting". Overgangen, echte herstellingen tegenover enkel meer bewijs, regressies, en scope- of rubricwijzigingen. Een scorevergelijking enkel waar ze verantwoord is.>

## Bevindingenregister
| ID | Klasse | Doel / omgeving | Eerst gezien | Vorige status | Huidige status | Laatst geverifieerd (datum / staat) | Bewijs | Afvinkcheck |
|---|---|---|---|---|---|---|---|---|

<Huidige bevindingen plus alle meegedragen bevindingen, ook niet opnieuw gecontroleerde en compacte regels voor eerder gesloten items. Geen bevindingen is geldig als de gecontroleerde scope dat draagt.>

## Top-acties en volgende run
<Tot drie acties (herstel, verifiëren of optioneel) met effect, bevindingen-ID's en afvinkcheck. Een kant-en-klare `/level-up`-prompt en de open verificatiegrenzen.>
