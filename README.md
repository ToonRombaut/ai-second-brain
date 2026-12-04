# AIOS-starterkit: je persoonlijke AI-besturingssysteem in Claude Code

Een gratis, open startskelet dat Claude Code omzet in een persoonlijk **AI-besturingssysteem (AIOS)**: een assistent die weet wie je bent, waaraan je werkt, hoe je klinkt en waar je gegevens staan. Je hoeft er niet technisch voor te zijn. Je beantwoordt zeven vragen, koppelt één echte tool en stelt daarna dagelijks vragen aan een assistent die je context kent.

De kit is geschreven in het Nederlands, met Vlaamse KMO's als eerste doelgroep, maar werkt voor elke ondernemer, zaakvoerder of zelfstandige: bouw, diensten, handel, advies, noem maar op. Hij is niet gebonden aan één sector.

**Herkomst.** Deze kit bouwt op **AIS-OS** van Nate Herk (MIT-licentie, © 2026 Nate Herk): het idee, de Four Cs, de Three Ms en de basis van `/onboard`, `/audit` en `/level-up`. Wat hier bij is gekomen, staat in [NOTICE](NOTICE). Gebruik wat je wilt, maar herverpak het niet als je eigen werk.

## Voor wie

- Voor eigenaars en zaakvoerders die Claude Code willen gebruiken als vaste denkpartner, niet als zoekmachine.
- Voor mensen die elke dag dezelfde context opnieuw moeten uitleggen en dat beu zijn.
- Niet voor wie een kant-en-klare automatisatie voor één proces zoekt. De kit leert je zelf bouwen, één automatisatie per week.

## Installatie

1. **Installeer Claude Code** volgens de officiële documentatie van Anthropic. Voor de hooks in de kit heb je ook Node.js nodig.
2. **Download de kit**: kies op GitHub voor "Download ZIP" en pak uit in een map naar keuze, of kloon de repository met `git clone`. Er is geen update-mechanisme: je kopie is van jou.
3. **Open Claude Code in die map.**
4. **Typ `/onboard`.** Je beantwoordt zeven vragen (ongeveer 15 minuten), `/onboard` bouwt je eerste bestanden en je koppelt één tool aan, standaard je mail.
5. **Vraag: "waar focus ik deze week op?"** Je krijgt een antwoord uit je eigen agenda, mail of taken.

Daarna gebruik je het elke dag. Op dag 7 draai je `/audit`, op dag 14 je eerste `/level-up`, en vanaf dan elke week.

## Wat erbij zit

| Onderdeel | Wat het doet |
|---|---|
| `CLAUDE.md` | De handleiding van je AIOS. `/onboard` vult het bovenste deel in; het deel "Werkwijze" bevat de vaste spelregels. |
| `/onboard` | Interview van zeven vragen, scaffold van je eerste bestanden en één echte koppeling met leesproef. |
| `/audit` | Scoort je AIOS op de Four Cs, op bewijs, met een lijst van de belangrijkste gaten. |
| `/level-up` | Wekelijks interview dat één automatisatie oplevert (Mindset, Method, Machine). |
| `/os-audit` | Controleert of routing, indexen en data nog kloppen. |
| `/link` | Laat je AIOS iets de volgende keer zelf terugvinden. |
| `/grill-me` | Ondervraagt je over een plan tot niets meer stilzwijgend wordt aangenomen. |
| `humanizer` | Haalt AI-patronen uit tekst die een ander mens leest. |
| `.claude/agents/` | Hulpagents met een vaste taak: plannen, mechanisch werk, uitvoering, zwaar denkwerk. |
| `.claude/hooks/` | Hooks die kleine misstappen opvangen, zoals losse bestanden in de projectroot. |
| `references/` | Router, stemsjabloon, werkregels en een catalogus van koppelingen per domein. |
| `connections.md` | Register van elk systeem dat je AIOS bereikt, met status en leesproef. |
| `decisions/log.md` | Beslissingen met hun reden. |
| `GROEIEN.md` | Wat je toevoegt naarmate je AIOS groeit, en wat je beter laat. |

### Modules

Optionele uitbreidingen leven in `modules/`, elk met een eigen README. Ze zijn niet nodig om te starten. De eerste module, `gesprekken`, zet een geëxporteerd WhatsApp-gesprek om naar leesbare bestanden die je AIOS kan doorzoeken.

## Het kader in het kort

### The Four Cs: wat je bouwt

| Laag | Eén zin | Test |
|---|---|---|
| **Context** | Kent jouw bedrijf | Een verse sessie weet wat je doet en voor wie, zonder iets op te zoeken |
| **Connections** | Bereikt jouw gegevens | "Wat staat er morgen in mijn agenda?" geeft een echt antwoord, zonder plakwerk |
| **Capabilities** | Weet hoe het werk gedaan wordt | Een korte zin zet een stappenplan in gang dat iets oplevert |
| **Cadence** | Draait zonder dat je het vraagt | Je laptop is dicht en er komt toch een overzicht binnen |

Context is niet over te slaan. Connections en Capabilities bouw je naast elkaar. Cadence komt als laatste: automatiseer niets wat handmatig nog niet werkt.

### The Three Ms: hoe je denkt

| M | Eén zin |
|---|---|
| **Mindset** | Default Shift: in hoeverre kan AI dit overnemen? |
| **Method** | Vind het knelpunt, kies tussen elimineren, automatiseren en delegeren, breng het proces in kaart, kies een autonomieniveau, koppel aan een getal. |
| **Machine** | Kleine stappen, test elke stap, rol uit in fasen. Saai is mooi; een vaste werkwijze verslaat een agent. |

De volledige uitleg staat in `references/3ms-framework.md`, het Engelse origineel van Nate Herk.

> *The Three Ms of AI™ en The Four Cs of an AIOS™ zijn handelsmerken van Nate Herk. © 2026 Nate Herk.*

## Veilig gebruiken

- Sleutels en wachtwoorden komen nooit in de chat, enkel in `.env`. Dat bestand staat in `.gitignore` en gaat nooit mee naar GitHub.
- Wat naar buiten gaat (mail, bericht, post) maakt je AIOS eerst als draft. Niets gaat weg zonder jouw ja.
- Elke koppeling start alleen-lezen. Schrijfrechten voeg je later toe, met een ja per actie.

## Licentie

MIT-licentie, zie [LICENSE](LICENSE) en [NOTICE](NOTICE). De namen The Three Ms of AI™ en The Four Cs of an AIOS™ zijn handelsmerken van Nate Herk.
