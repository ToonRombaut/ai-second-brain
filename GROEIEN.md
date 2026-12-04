# GROEIEN: wat je toevoegt naarmate je AIOS groeit

De kit is met opzet sober. Een handvol skills, een paar mappen en één denkkader. Naarmate je hem gebruikt, groei je eruit. Dit bestand zegt wat je dan toevoegt, wanneer en waarom.

Je AIOS hoort eruit te zien als een klein, goed gerund bedrijf. Niet als een zolder vol dozen.

---

## Wat in de kit zit (haal het niet weg)

| Map of bestand | Doel |
|---|---|
| `CLAUDE.md` | De handleiding in de root. Het bovenste deel vult `/onboard` in; "Werkwijze" is vast. |
| `aios-intake.md` | Bron van waarheid voor `/onboard`. Pas aan en draai opnieuw wanneer je wilt. |
| `connections.md` | Register van elk systeem dat je AIOS kan bereiken, met status en leesproef. |
| `decisions/log.md` | Beslissingen met hun reden, waar je enkel aan toevoegt. |
| `references/` | Router, stemsjabloon, werkregels, koppelingscatalogus en het denkkader. |
| `.claude/skills/` | `/onboard`, `/audit`, `/level-up`, `/os-audit`, `/link`, `/grill-me` en `humanizer`. Nieuwe skills komen via `/level-up`. |
| `.claude/agents/` | Hulpagents met een vaste taak. |
| `.claude/hooks/` | Hooks die kleine misstappen opvangen. |
| `tmp/` | Wegwerpmap voor screenshots, dumps en testscripts. Niets hier is bedoeld om te bewaren. |
| `modules/` | Optionele uitbreidingen, elk met een eigen README. |

`/onboard` maakt zelf `context/` en `archives/` aan; `/audit` en `/os-audit` maken `audits/` aan bij de eerste run.

---

## Wat je kunt toevoegen

| Map of bestand | Voeg toe wanneer | Waarom |
|---|---|---|
| `projects/` | Je 2 of meer lopende projecten hebt met een eigen context | Een project heeft eigen context nodig, los van de blijvende bestanden in `context/` |
| `templates/` | Je merkt dat je steeds dezelfde prompts of documentstructuren plakt | Herbruikbare startpunten, minder drift |
| `brand-assets/` | Je visuele inhoud maakt (slides, afbeeldingen, posts) | Logo's, kleuren en lettertypes op één plek, zodat de AIOS ze niet hoeft te raden |
| `references/sops/` | Je beschrijft hoe een terugkerend proces verloopt | Werkinstructies die de AIOS leest om consistent te werken |
| `references/<tool>-api.md` | Je een nieuwe API of MCP-server koppelt en doorgrondt | Eén keer uitzoeken, voor altijd bewaard. `/audit` beloont het en toekomstige skills hoeven niet opnieuw te zoeken. |
| `scripts/` | Je een Python- of Bash-script schrijft voor een API zonder koppeling | Vaak is je tweede koppeling een script, geen MCP-server |
| Nieuwe agents in `.claude/agents/` | Je een hulpkracht wilt voor herhaalbaar, meerstaps onderzoek of schrijfwerk | Agents draaien op goedkopere modellen in hun eigen context, zodat je hoofdsessie slank blijft |
| Een sub-OS (bv. `webshop-os/`) | Een onderdeel eigen gegevens, sheets, transcripties en scripts heeft | Isolatie: dat onderdeel krijgt een eigen handleiding en skills |

---

## Voorgestelde ritmes

- `decisions/log.md`: bij elke betekenisvolle beslissing. `/level-up` schrijft er de afgebakende automatisaties in.
- `archives/`: elk kwartaal opruimen. Verplaats oude projecten, verouderde skills en oude intake-versies.
- `references/sops/`: schrijf een SOP zodra iemand anders een proces moet herhalen.
- `connections.md` en `references/<tool>-api.md`: telkens een tool gekoppeld wordt, tegelijk bijwerken.
- `CLAUDE.md`: elk kwartaal nalopen. Herschrijf de prioriteiten via `/onboard` of `context/priorities.md`.
- `/audit`: op dag 7, daarna maandelijks. `/os-audit`: per kwartaal of na een grote verbouwing.
- `tmp/`: leeg haar wanneer ze vol raakt. Wat blijvend is, verhuist naar de juiste map.

---

## Wat je beter niet toevoegt

Dit lijkt handig maar laat de structuur rotten:

- **Geen ruwe mail- of chatarchieven in `references/`.** De kennisbank is geen stortplaats: enkel geïnterpreteerde feiten.
- **Geen mappen-in-mappen voor de sier.** Plat met goede namen wint van diep genest. Heb je een hiërarchie nodig om iets terug te vinden, dan heb je een zoekprobleem, geen ordeningsprobleem.
- **Geen `notes/` of `misc/`**, en geen losse `inbox/` in de root. Het zijn rommelhoeken. Is iets oud, zet het in `archives/`; is iets nieuw, schrijf een echt bestand op de juiste plek. Een module mag een eigen invoermap hebben. `tmp/` bestaat wel, maar enkel voor wegwerpbestanden.
- **Geen mappen die je nog niet nodig hebt.** Lege mappen zijn ruis. De AIOS laat het weten wanneer het tijd is.
- **Geen dubbel `decisions.md` naast `decisions/log.md`.** Kies er één. De kit levert `decisions/log.md`.
- **Geen tweede handleiding.** Eén `CLAUDE.md` in de root. Een sub-OS mag een eigen handleiding hebben, maar die in de root is de baas.

---

## Hoe je weet dat het tijd is voor een nieuwe map

Stel drie vragen:

1. **Is het echt nieuw?** Of past het in iets wat er al is?
2. **Raak je dit de komende maand 3 keer of vaker aan?** Zo niet, dan is het te vroeg.
3. **Kan `/level-up` er later vanzelf een skill in laten landen?** Zo ja, dan gebruikt de AIOS de map. Zo nee, dan orden je voor jezelf, niet voor het systeem.

Twee keer ja: toevoegen. Eén keer ja: wachten.

---

> *Je AIOS hoort eruit te zien als een klein, goed gerund bedrijf, niet als een zolder vol dozen. Kun je iets niet terugvinden, dan is dat een signaal om samen te voegen, niet om nog een map toe te voegen.*
>
> *Gebaseerd op EXPANSIONS.md van AIS-OS, © 2026 Nate Herk (MIT).*
