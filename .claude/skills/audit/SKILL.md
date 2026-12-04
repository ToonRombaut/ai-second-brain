---
name: audit
description: Gebruik wanneer iemand de AIOS wil laten doorlichten op de Four Cs, of zegt "audit", "doe een audit", "werkt mijn AIOS", "hoe betrouwbaar is mijn AIOS", "scoor mijn setup", "vindt mijn AIOS wat hij moet vinden", "waar lekt mijn AIOS". Scoort Context, Connections, Capabilities en Cadence op bewijs (rubric v2, 0/1/3/5 per criterium, plafonds), draait vijf zoekproeven, houdt een bevindingenregister bij met stabiele ID's over de runs heen en bewaart elk rapport in audits/.
---

# AIOS-audit (rubric v2)

Kijk na of deze AIOS de juiste informatie vindt en betrouwbaar nuttig werk levert, en welke wijziging de gebruiker het meeste werk bespaart. Je scoort **Context, Connections, Capabilities en Cadence elk op 25** met [rubric.md](rubric.md). Noem het getal **geverifieerde operationele betrouwbaarheid**, niet "hoe goed de AIOS is" en niet "welk deel van het werk hij kan". Een map, een geïnstalleerde skill, een API-sleutel of een stellige bewering is geen bewijs dat iets werkt.

**Grens met de andere skills.** `/audit` = werkt het systeem (Four Cs plus zoekproeven). `/os-audit` = drift, versheid en opkuis. `/level-up` = één nieuwe automatisatie bouwen. `/link` = één route herstellen. Audit eerst; herstellen gebeurt pas daarna. Blaas een score nooit op en druk ze nooit kunstmatig om een volgende run uit te lokken. Vooruitgang komt van beter bewijs en beter gedrag.

**Wie wat doet.** Mechanisch lezen en inventariseren (mappen oplijsten, frontmatter tellen, een index naast de schijf leggen) mag naar `worker-light`. Geef zo'n agent enkel leesopdrachten, nooit schrijf- of verzendacties. Het oordeel, de scores, het register en het rapport blijven bij jou. Het rapport is een intern document: geen humanizer-doorloop nodig.

**Elke audit bewaart zijn rapport in `audits/`.** Lees [history.md](history.md) voor de keuze van het vorige rapport, de statusovergangen van bevindingen, de vergelijkingsregels en het veilig wegschrijven. Maak `audits/` aan bij de eerste run. De map staat in `.gitignore`, dus rapporten blijven lokaal tenzij de gebruiker dat aanpast. Opslaan hoort bij de skill en vraagt geen aparte goedkeuring; zegt de gebruiker uitdrukkelijk dat het niet moet, dan niet. Het doorgelichte systeem zelf blijft ongewijzigd.

## 1. Scope en bewijs vastleggen

- **Tijd.** Haal datum en tijd op in de tijdzone uit `CLAUDE.md`, met Python (`zoneinfo`) of PowerShell. Git Bash op Windows kent sommige tijdzones niet en geeft stil UTC terug, dus controleer de offset.
  `python -c "from zoneinfo import ZoneInfo;import datetime,secrets;n=datetime.datetime.now(ZoneInfo('Europe/Brussels'));print(n.isoformat(timespec='seconds'), n.strftime('%Y-%m-%d-%H%M%S')+'-'+secrets.token_hex(2))"`
  Vervang de tijdzone door die van de gebruiker. De tweede waarde is de run-ID en het stuk achter `audit-` in de bestandsnaam.
- **Handleiding.** Lees `CLAUDE.md` in de root volgens zijn eigen regels, plus `CLAUDE.local.md` en de memory-index als die bestaan.
- **Vorig rapport.** Laad het vorige rapport en zijn bevindingenregister volgens [history.md](history.md), voor je de zoekproeven kiest. Hercheck belangrijke oude bevindingen naast de huidige prioriteiten; neem niet aan dat ze nog kloppen.
- **Bewijs verzamelen.** Je hebt geen script nodig. Gebruik Glob en Read voor mappen en frontmatter, `git log` voor activiteit, de logbestanden die de gebruiker heeft voor geplande taken, en `.claude/settings.json` voor hooks. Schrijf tussenresultaten desnoods naar `tmp/`.
- **Kaart.** Leg de routes vast via de routeringsregels van `CLAUDE.md`: [references/INDEX.md](../../../references/INDEX.md), [connections.md](../../../connections.md), de tabel "Bron van waarheid". Sla afhankelijkheden, caches, `archives/` en `tmp/` over, tenzij een route ernaar wijst.
- **Wie en wat.** Rol, doel, huidige prioriteiten en tot drie belangrijke workflows haal je uit [context/](../../../context/), niet uit geheugen.
- **Labels.** Elke vaststelling is **geverifieerd**, **gedocumenteerd maar niet geverifieerd**, **ontbreekt**, **verouderd** of **tegenstrijdig**, met een bestand en regel, een bron-URL of een gedateerde run. Een wijzigingsdatum of een "Laatst gecontroleerd"-kolom alleen bewijst geen geslaagde verversing of run.
- **Eerlijk over dekking.** Begin met gerichte reads. Kun je iets niet verifiëren binnen tijd of toegang, markeer het als niet geverifieerd en zeg wat je wel dekte. Nooit volle punten omdat er geen tijd was om te kijken. Een steekproef is geen volledige audit.

## 2. Routing en context: de vijf zoekproeven

Maak een compacte kaart: **nood, handleiding of index, concrete bron, versheidsregel**. Leg ze naast de mappen op het eerste niveau en zoek belangrijke projecten zonder route, kapotte paden, verouderde tellingen, dubbele bronnen van waarheid en gearchiveerd materiaal dat als actief staat. Onderscheid een bevestigd gat van een map waarvan je de relevantie niet kent.

Volg de gedeclareerde routes voor deze vijf vragen, telkens met een echt voorbeeld dat je kiest **voor** je gaat zoeken:

1. Wat doet de gebruiker, voor wie, en wat telt nu? (verwacht: `CLAUDE.md` naar `context/`)
2. Waar staat de gezaghebbende prioriteit, taakstatus of stand, en hoe verifieer je die? (bv. `context/priorities.md` en de tool uit "Bron van waarheid")
3. Waar staat de laatste oplevering en de volgende stap van een actief project of lopend werk?
4. Waar staat een eerdere beslissing of een stuk vakkennis, met zijn bron? (bv. `decisions/log.md`, een document via `references/INDEX.md`)
5. Waar staat een extern record of origineel document, en hoe raak je eraan? (bv. een factuur, een meetingopname, een document in de documentenopslag)

Laat per proef de vraag, de gevolgde route, de bron en het resultaat zien, en of het **direct** gevonden werd, **enkel via zoeken** of **niet**. Een brede zoektocht kan een antwoord redden, maar bewijst niet dat de route werkt. Externe toegang die je niet aanraakte, is niet geverifieerd.

**Versheid en gezag.** De tabel "Bron van waarheid" in `CLAUDE.md` bepaalt wat wint. Controleer bij de proeven of de bron die je vindt ook de winnaar is, en of een kopie (memory, een oud projectbestand) een levend getal of een verlopen status als actueel laat zien. De memory-index telt als cache: geen punten voor het bestaan, wel een bevinding als hij een levend feit draagt dat elders anders staat. Het volledige drift- en opkuiswerk laat je aan `/os-audit`.

## 3. De andere drie C's verifiëren

**Connections.** De domeintabel komt uit [connections.md](../../../connections.md): elke rij met een tool is een toepasselijk domein. De standaarddomeinen zijn omzet, mail, agenda, chat, taken, meetings en documenten. Een domein met "geen" telt niet mee als de reden klopt bij de rol van de gebruiker. Leg per domein vast: relevantie, mechanisme, concrete route (de rij in `connections.md` plus een gids in `references/`), bewijs van een geslaagde read, datum en beperking. Het idee voor een veilige leesproef staat in het bestand van het domein in `references/connecties/`.

Enkel veilige leesacties: geen mail versturen, geen draft, geen schrijf-tool, geen betaalde call. Een MCP-server in de configuratie of een sleutel in `.env` bewijst geen authenticatie. Geen interval gedocumenteerd, dan geldt 30 dagen. Print nooit geheimen en dump nooit bulk privédata. Voeg een domein toe als de proeven er een blootleggen; sluit er een uit met een reden, nooit omdat het losgekoppeld is.

**Capabilities.** Kies tot drie workflows die aan de prioriteiten hangen, **voor** je hun output bekijkt. Denk aan een skill die de gebruiker zelf bouwde, een terugkerende prompt of een script. Bekijk trigger, input, bestemming van de output, echte bruikbare output, verificatie, foutafhandeling en herhaald gebruik. Een ontbrekende workflow voor een prioriteit blijft een gat. Aantal skills, agents of hun complexiteit levert niets op. Start geen betaald of verzendend werk om iets te testen.

**Cadence.** Bewijs komt uit echte schema's en hun runs, niet uit skillnamen. Schema's zoek je bij wat de gebruiker heeft: geplande taken van Claude Code, een geplande taak of cron op zijn eigen machine of een server, hooks in `.claude/settings.json`, en terugkerende rituelen die in `connections.md` of `decisions/log.md` staan. Runbewijs is een logregel met een uitkomst, een commit van een geplande taak, een gedateerd rapport in `audits/` of een bijgewerkt bestand dat de taak hoort te schrijven. Per schema: waar het draait, trigger, verwachte output, laatste verwachte run, bewijs van slagen of falen en hoe je het stopt. Een skill die `morning-planner` heet of een recent bewerkt bestand bewijst geen cadans. Beoordeel wekelijkse en maandelijkse routines op hun echte vervaldatum.

## 4. Scoren en rangschikken

Lees [rubric.md](rubric.md) volledig. Ken alle twintig criteria een score toe, pas dan de plafonds toe. Laat de vier subtotalen, de ruwe som, elk plafond met reden, de eindscore en het stadium zien. Ontbrekend bewijs levert geen geverifieerde punten op, maar houd **niet geverifieerd** en **bewijsbaar kapot** uit elkaar.

Rangschik gaten naar hun effect op het werk van de gebruiker: een fout of verouderd antwoord en een onbereikbare bron gaan voor cosmetica. Geef tot drie concrete acties, elk met de getroffen route of workflow, het bewijs en een duidelijke check die bewijst dat het klaar is. Verzin geen drie fouten in een gezond systeem.

Deel bevindingen in als **bevestigd defect**, **verificatiegat** of **verbeterkans**, en zet bewuste verschillen apart. Ernst en zekerheid zijn twee velden. Elk onderliggend probleem krijgt één stabiel ID dat je in elke sectie hergebruikt. Eén kapotte route telt niet als drie defecten. Geen vijfde score, geen migratiescore.

## 5. Het rapport

Gebruik [templates/report.md](templates/report.md). Secties, in deze volgorde:

1. **AIOS-audit: datum, project, rubric v2.** Scope, verificatiegrenzen en een conclusie in gewone taal. Begin met wat werkt en de zwaarste mismatch.
2. **Bevindingen over CLAUDE.md.** Altijd aanwezig, ook zonder bevindingen. Welke handleiding en welke lokale overrides je las (gecontroleerd, ontbreekt, niet gecontroleerd), en een tabel:

   | Bestand en regel | Regel of ontbrekende route | Bevinding en praktisch effect | Voorgestelde wijziging |
   |---|---|---|---|

   Scheid problemen **in** de handleiding van problemen in bestanden waar ze naartoe routeert. Eén zin over wat de handleiding goed doet. Geen bevindingen, zeg dan "Geen bevindingen over de handleiding binnen de gecontroleerde scope." Sluit af met "Er is geen handleiding gewijzigd."
3. **Zoekproeven.** De vijf proeven met bron en direct, via zoeken of niet gevonden.
4. **Wat werkt.** Tot drie sterktes, met bewijs.
5. **Geverifieerde operationele betrouwbaarheid.** Vier rijen op 25, met criterium-ID's en punten, ruwe som, plafonds, eindscore op 100 en stadium. Leg apart uit hoe defecten en ontbrekend bewijs de score drukten.
6. **Sinds de vorige audit.** Link de basis, laat de overgangen zien volgens [history.md](history.md). Scheid echte herstellingen, nieuw geverifieerd bewijs, regressies en veranderde scope of rubric. Geen vergelijkbaar vorig rapport, dan is dit de eerste basismeting.
7. **Bevindingenregister.** Alle huidige plus alle meegedragen bevindingen, volgens [history.md](history.md).
8. **Top-acties en volgende run.** Tot drie acties, elk gelabeld als herstel, verifiëren of optioneel, met bewijs, volgende stap, verwacht effect en afvinkcheck. Sluit af met een kant-en-klare `/level-up`-prompt voor het gat met de meeste hefboom. Is het enkel een routefix, geef dan een `/link`-prompt met doel en reden. Beveel een skill enkel aan als ze in `.claude/skills/` staat. `/grill-me` enkel voor context die echt nergens staat.

Schrijf het volledige rapport weg, lees het terug en link het echte pad in je antwoord. De chat mag kort zijn; het bewaarde rapport houdt de scoreberekening, het bewijs en het register. Zeg nooit "bewaard" zonder het teruggelezen te hebben.

Stel voor om `/audit` opnieuw te draaien na de gekozen fix, en verder maandelijks of na een grote verbouwing. Vergelijk scores enkel bij gelijke scope en rubric. Een score kan zakken als bewijs veroudert. Beloof nooit een hogere score van een nieuwe run alleen.

## Grenzen

De audit leest enkel: geen herstellingen, geen verplaatsingen, geen installaties, geen wijzigingen aan schema's, geen berichten, niets naar buiten. De enige standaard-schrijfacties zijn het nieuwe rapport in `audits/` en eventueel tussenbestanden in `tmp/`. Laat eerdere rapporten ongemoeid, redigeer geheimen en overbodige privédata, en werk geen memory, `decisions/log.md`, `CLAUDE.md` of andere bron van waarheid bij op basis van wat de audit zag. Stopt de run vroeg, bewaar dan een duidelijk gemarkeerd gedeeltelijk rapport zonder verzonnen score. Lukt opslaan niet, zeg dat en geef het rapport in de chat.

> *Gebaseerd op de audit-skill van AIS-OS en The Four Cs of an AIOS™, © 2026 Nate Herk (MIT). De Four Cs zijn een handelsmerk van Nate Herk.*
