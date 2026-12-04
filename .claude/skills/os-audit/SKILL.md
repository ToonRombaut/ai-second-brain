---
name: os-audit
description: Gebruik wanneer iemand een OS-audit wil, wil nagaan of de AIOS verouderde of foute gegevens bevat, of routering naar dingen wijst die nog bestaan, dubbele of opgeblazen mappen wil vinden, het project wil opruimen, of vermoedt dat de context faalt (vervuiling, opzwelling, verwarring, tegenspraak). Triggers zoals "os audit", "is mijn setup verouderd", "doe een data-audit", "mijn projectroot is een rommeltje", "mijn agent mist dingen die er wel staan". Alleen-lezen audit van drift, versheid en organisatie van het huidige project.
argument-hint: "[optioneel: een submap om de audit toe te spitsen]"
---

# OS-audit: is je AIOS nog waar?

Je handleiding, indexen en kennisbanken zijn beweringen over wat er bestaat en wat actueel is. Deze audit toetst elke bewering aan de werkelijkheid. Structuurproblemen vallen op; versheidsproblemen niet. Zegt iemand "mijn agent vergeet dingen", dan leest de agent meestal trouw een verouderde index.

**Alleen-lezen.** Herstel, verplaats, hernoem of verwijder niets tijdens de audit. De enige schrijfactie is het rapport aan het eind. Herstellen gebeurt nadat de gebruiker het goedkeurt.

**Werkt op elk Claude Code-project.** Zoek patronen en bedoeling, geen vaste paden. De handleiding kan `CLAUDE.md` zijn, een index kan `INDEX.md` of een catalogussectie heten. Herken dingen op hun rol, niet op hun naam. Neem nooit een bepaalde mapindeling aan.

## Context van vandaag

- Datum: gebruik de echte datum van vandaag in de tijdzone van de gebruiker; alle versheidsrekenwerk hangt eraan.
- Scope: de root van het huidige project, of de submap uit `$ARGUMENTS`.

## De lens: vier faalwijzen, twee soorten context

Elke bevinding is een risico op een van de vier manieren waarop context breekt (het vocabulaire komt uit het veld, via LangChain en Drew Breunig; "opzwelling" benoemt de oorzaak):

- **Vervuiling (poisoning)**: valse informatie staat waar de agent leest, en het model behandelt alles in de context als waar. Een verouderd getal als actueel, een index die "recent actief" claimt over een maand oude lijst, een niet-gelabelde momentopname van gegevens die elders live leven.
- **Opzwelling (bloat)**: er stroomt te veel in en het model verliest de draad. Te grote bestanden die altijd geladen worden, kladwerk in de kennisboom, één megastore waar gescheiden stores horen.
- **Verwarring (confusion)**: iets wat de agent nodig heeft ontbreekt, of iets wat er niet hoort is aanwezig. Mappen zonder route, opgehaalde data die nooit verwerkt werd, off-topic notities in de kennislaag.
- **Tegenspraak (clash)**: twee stukken context spreken elkaar tegen, meestal oud tegen nieuw. Dubbele mappen, hetzelfde feit in twee stores op twee leeftijden, regels die stuk voor stuk zijn toegevoegd zonder aangeduide winnaar.

Anker: vervuiling is fout, opzwelling is te veel, verwarring is verkeerd of ontbrekend, tegenspraak is strijdig. **Label elke bevinding met de faalwijze waaraan ze bijdraagt.** Een bevinding die er geen voedt, is waarschijnlijk cosmetisch; zeg dat en zet ze onderaan.

De tweede lens is *wanneer context geladen wordt*:

- **Expertisecontext**: stabiele kennis die bij elke aanroep nodig is, zoals de handleiding, vaste regels en de memory-index. Vooraf geladen, dus elk woord kost bij elke sessie.
- **Situationele context**: levend, specifiek, enkel in het moment relevant: projectbestanden, kennispagina's, feeds. Opgehaald net op tijd via routering.

Check 6 toetst of feiten aan de juiste kant staan. Een levend getal in een vooraf geladen bestand veroudert gegarandeerd (vervuiling) en belast elke sessie (opzwelling). Een vaste regel die begraven ligt in één projectmap is onzichtbaar wanneer hij nodig is (verwarring).

## Stap 0: vorig rapport en recent bewijs

1. Zoek eerdere rapporten in `audits/os-audit-*.md`. Bestaat er een, lees het nieuwste. Het eindrapport bevat dan een sectie "Sinds de vorige audit": wat hersteld is, wat erger werd, wat nieuw is.
2. Draaide er de laatste week een audit van dit project (deze skill of een andere met bewaarde bevindingen), hergebruik dan het nog geldige bewijs en verifieer enkel opnieuw wat kon veranderen.

## Uitvoering

Voor een groot project (100+ mappen) zet je per check hieronder een agent op het lezen, met de instructies van de check letterlijk en de projectroot, en voeg je hun verslagen samen. Voor een klein project doe je de checks zelf, in volgorde.

**Is er geen handleiding en zijn er geen indexen:** dan is dat de eerste bevinding. Meld Routing en Index als ROOD met "er bestaat geen routeringslaag: je agent navigeert op gok", raad aan eerst een `CLAUDE.md` als router te maken en ga verder met check 3 tot 5 (die hebben geen handleiding nodig).

### Check 1: Routingintegriteit ("bestaat alles waarnaar ze wijst?")

1. Lees de handleiding (`CLAUDE.md`, `CLAUDE.local.md` of gelijkwaardig). Haal elk pad, elke map en elk bestand eruit, ook uit routeringstabellen. Controleer dat elk bestaat. Een regel naar een ontbrekend pad laat de agent zelfverzekerd tegen een muur lopen.
2. Omgekeerd: lijst de mappen op het eerste niveau en leg ze naast de handleiding. Meld echte, actieve mappen die de routering niet noemt. Zonder route is onzichtbaar voor een verse sessie.
3. Misroutes tellen ook: een regel die wijst naar een plek die bestaat maar waar de huidige data niet staan, is erger dan een dood pad, omdat niets een fout geeft.
4. Controleer vaste paden in `.claude/skills/*/SKILL.md` en `.claude/agents/*.md`. Skills falen stil op dode paden.
5. Stuurt het project geplande taken of routines aan (Claude Code-taken, CI, webhooks), dan staan hun prompts vaak buiten de repo en vindt geen grep ze. Lijst ze op en controleer elk pad dat ze noemen. Een verplaatst pad laat de routine werken door het zelf opnieuw te zoeken; meld het als drift, niet als falen, tenzij een run bewijsbaar faalde. Gebruik `git log --all -- <pad>` in plaats van `git ls-files`, zodat je de geschiedenis ziet.
6. Bestaat er een persistent geheugen (een `MEMORY.md`-index of een memory-map), controleer dan of elke indexregel naar een bestand wijst, en meld memory-bestanden die niet in de index staan.

### Check 2: Indexwaarheid ("komen de indexen overeen met de schijf?")

1. Vind elk indexbestand: `INDEX.md`, catalogussecties in een README, samenvattingsbestanden. Leg de regels naast de echte mapinhoud, in beide richtingen: regels zonder map (spoken) en mappen zonder regel (wezen).
2. Controleer aantallen die de index claimt ("55 mappen") tegen de werkelijkheid.
3. Controleer versheidsclaims ("recent actief", "wekelijks bijgewerkt", `updated:` in frontmatter) tegen echte bestandsdata. Een index die "laatste 14 dagen" zegt terwijl zijn nieuwste regel een maand oud is, liegt actief tegen de agent.

### Check 3: Versheid ("zijn de datastromen actueel?")

1. Identificeer elke terugkerende bron: transcriptietrekkers, meetingimports, API-exports, kennisbanken, analytics-dumps, alles met gedateerde bestanden of een ophaalscript. Vind per bron het nieuwste gedateerde artefact en vergelijk met de natuurlijke cadans (wekelijkse meetings horen het bestand van vorige week te hebben, dagelijkse trekkers dat van gisteren).
2. Classificeer elke bron:
   - **VERS**: binnen één cyclus.
   - **DRIFTEND**: één cyclus achter.
   - **BEVROREN**: meer dan één cyclus achter terwijl het systeem doet alsof het actueel is. Schat wat er mist.
   - **STOPGEZET?**: langer dan ongeveer 2 maanden dood. Neem niet aan dat het stuk is; vraag of de gebruiker bewust stopte. Dan is de fix de AIOS aanpassen zodat ze niet meer suggereert dat het actueel is, niet het herstarten.
   - **OP AANVRAAG**: geen natuurlijke cadans (per video, per verzoek). Niet verouderd per definitie; noteer de laatste run.
3. **Controleer beide lagen: opgehaald tegenover verwerkt.** Data kunnen vers zijn in de ruwe laag (bestanden op schijf) en bevroren in de kennislaag (nooit samengevat of geïndexeerd waar de agent kijkt). Meld per bron de ruwe datum én de verwerkte datum. De kloof is niet-bevraagbare kennis.
4. Controleer samenvattings- en cachebestanden die elke sessie laden: staan hun kerngetallen en actieve threads binnen hun beloofde verversingscyclus?
5. **Memory-veroudering:** scan notities op feiten met een houdbaarheid: tellers ("107 over"), momentopnames, statussen ("nog open", "bezig") en toekomstige gebeurtenissen die nu voorbij zijn. Meld de bewijsbaar verouderde.
6. Meld de ene datum die telt: "de kennis van je AIOS eindigt effectief op JJJJ-MM-DD", op basis van de verwerkte laag.

### Check 4: Opzwelling, dubbels en organisatie ("staat iets dubbel, op de verkeerde plek of zonder reden?")

1. Zoek dubbels: dezelfde inhoud of bedoeling op twee plekken (een map in zowel actieve als archieflocatie; twee mappen met beschrijvende namen voor hetzelfde, zoals `ding-v2` en `Ding resultaten v2`). Meld elk paar met een aanbeveling welke canoniek is.
2. Verouderde eenmalige dingen: mappen met één oud bestand, afgerond werk van een voorbij kwartaal, demo's die 60+ dagen ongemoeid liggen. Kandidaten om te archiveren, niet om te verwijderen.
3. Kladvervuiling: tijdelijke bestanden, API-dumps, `_tmp_*`, `__pycache__`, lege stubs of mappen in de kennisboom waar een blinde zoekopdracht ze voor kennis aanziet.
4. Gewicht van wat altijd geladen wordt: tel de woorden van de handleiding, de memory-index en vergelijkbare bestanden. Meld groei; elke extra regel hier belast elke toekomstige sessie.
5. Regelovertredingen: staat er in de handleiding een plaatsingsregel ("alle X in één map per Y"), zoek dan de overtreders.
6. **Roothygiëne.** De root hoort als een inhoudsopgave te lezen: mappen, de handleiding, een README en bijna niets anders. Elk los bestand in de root is een bevinding. Classificeer ze op rol en raad een thuis aan dat al bestaat:
   - tijdelijke output (API-dumps, eenmalige JSON, losse exports) naar `tmp/` of het archief
   - herbruikbare assets naar de assetmap
   - brondocumenten naar de map van hun onderwerp
   Stel enkel een nieuwe map voor als niets bestaands past. Grep voor je een verplaatsing adviseert naar verwijzingen naar het bestand (scripts, skills, documenten): een bestand dat een live codepad gebruikt, noem je "verplaatsen met voorzichtigheid", met de verwijzende paden erbij.
7. **Intuïtiviteitstest.** Kies 3 recente artefacten die de gebruiker plausibel zou vragen en loop de boom af zoals een mens in een bestandsverkenner: vind je ze door naar duidelijk benoemde mappen af te dalen, zonder zoeken? Meld elke map waarvan het doel niet uit de naam volgt, en elk artefact waarvoor je een verkeerde afslag nam. Kan een mens het spoor niet volgen, dan navigeert de agent op geluk.

### Check 5: Hygiëne en stille fouten ("wat is stuk of blootgesteld zonder dat iemand het merkt?")

1. Geheimen en persoonsgegevens:
   - **Is het project een git-repo:** controleer dat `.env` en OAuth- of sleutelbestanden genegeerd én niet gevolgd worden (`git check-ignore`, `git ls-files`). Grep gevolgde bestanden naar geëxporteerde persoonsgegevens (inbox-dumps, privégesprekken) die niet in de geschiedenis horen.
   - **Is het geen git-repo:** scan direct naar bestanden die op sleutels lijken en naar geëxporteerde persoonsgegevens in de kennisboom, meld ze, en noteer als bevinding dat er geen versiebeheer is (geen geschiedenis, geen terugdraaien).
2. Dode capaciteiten: skillmappen waarvan het bestand niet exact `SKILL.md` heet, ontbrekende of lege frontmatter-beschrijvingen, agents die verwijzen naar modellen of paden die niet bestaan. Die laden nooit en geven nooit een fout.
3. Wezen: agent-geheugenmappen zonder bijhorende agent, lege mappen, bestanden van 0 bytes.
4. Cadansrealiteit: bestaan er hooks of geplande taken echt, of is elk "terugkerend" proces handmatig? Enkel handmatige cadans is de hoofdoorzaak van de meeste bevroren bronnen uit check 3; zeg dat uitdrukkelijk als je het vindt.

### Check 6: Contextplaatsing ("staat alles aan de juiste kant van de lijn tussen expertise en situatie?")

1. Inventariseer de expertiselaag: elk bestand dat bij elke sessie geladen wordt (handleiding, regelbestanden, memory-index, samenvattingsbestanden, skillbeschrijvingen). Zoek **situationele feiten die erin gebakken zitten**: levende tellers, ledenaantallen, lopende statussen, toekomstige gebeurtenissen, alles met een houdbaarheid. Elk is een dubbele bevinding: gegarandeerde vervuiling later (het veroudert in een bestand dat de agent altijd vertrouwt) en opzwelling per sessie. De fix is een verwijzing ("huidige getallen leven in X"), geen verser exemplaar.
2. Omgekeerd: **expertise begraven in situationele stores.** Vaste regels, afspraken of voorkeuren die enkel in één projectmap, één oude memory-notitie of één chatexport staan, waar geen verse sessie ze vindt. Verwarringsrisico; de fix is de regel naar de handleiding of een domeinbestand te promoveren.
3. Voorrangsregel: zegt de handleiding welke store wint als twee stores over een feit verschillen? Bestaat er nergens zo'n regel, dan is elk gedupliceerd feit een tegenspraak die op ontploffen staat. Raad één regel aan: "X is de bron van waarheid voor Y; al het andere verwijst ernaar."
4. Gedupliceerde feiten: toets 3 tot 5 belangrijke feiten (kerngetallen, kernstatussen). Leven ze op één plek met verwijzingen, of op meerdere plekken op meerdere leeftijden? Meerdere leeftijden is tegenspraak; meld de oudste kopie als het vervuilingsrisico.

## Uitvoer: het rapport

Druk af in de chat en sla op in `audits/os-audit-JJJJ-MM-DD.md` (maak `audits/` aan als het nodig is; dit is de enige schrijfactie van de skill).

```
# OS-audit: {datum}

**Kennis actueel tot: {de effectieve verouderingsdatum uit check 3, verwerkte laag}**

| Check | Oordeel | Ergste bevinding |
|---|---|---|
| Routingintegriteit | GROEN/GEEL/ROOD | ... |
| Indexwaarheid      | GROEN/GEEL/ROOD | ... |
| Versheid           | GROEN/GEEL/ROOD | ... |
| Opzwelling/dubbels | GROEN/GEEL/ROOD | ... |
| Hygiëne            | GROEN/GEEL/ROOD | ... |
| Contextplaatsing   | GROEN/GEEL/ROOD | ... |

## Blootstelling per faalwijze

| Faalwijze | Blootstelling | Gevoed door |
|---|---|---|
| Vervuiling (fout)         | HOOG/MIDDEL/LAAG | {de bevindingen die ze voeden} |
| Opzwelling (te veel)      | HOOG/MIDDEL/LAAG | ... |
| Verwarring (fout of mist) | HOOG/MIDDEL/LAAG | ... |
| Tegenspraak (strijdig)    | HOOG/MIDDEL/LAAG | ... |

## Sinds de vorige audit
{enkel als er een vorig rapport is: hersteld / erger / nieuw. Laat weg bij de eerste run.}

## Wat je agent vandaag een fout antwoord laat geven
{2 tot 4 bullets: de bevindingen die "het zegt dat het er niet is maar het staat er wel" of zelfverzekerd verouderde antwoorden veroorzaken}

## Bevindingen per check
{beknopte bullets per check; elke bevinding noemt een concreet pad en eindigt met zijn faalwijze-label: [vervuiling] [opzwelling] [verwarring] [tegenspraak]. Neem de versheidstabel op: bron | ruwe datum | verwerkte datum | cadans | oordeel | wat mist.}

## Vragen aan jou
{bronnen die STOPGEZET? zijn ("stopte je hier bewust mee?") en alles wat enkel de eigenaar weet}

## Herstellijst (in batches, wacht op goedkeuring)
- Batch A: veiligheid en dode capaciteiten (eerst)
- Batch B: routering, indexafstemming en verplaatsing van misplaatste bestanden (rootopruiming)
- Batch C: data inhalen (bevroren stromen herstarten, verouderde memory verversen, dode bronnen officieel stopzetten)
- Batch D: duurzaamheid (hooks, geplande taken of rituelen zodat het niet stil kan bevriezen)
```

Regels voor het oordeel: ROOD = minstens één bevinding die vandaag foute antwoorden veroorzaakt (bevroren stroom, liegende index, dode of misgerichte routeringsregel, gevolgd geheim, verouderd feit in een altijd geladen bestand). GEEL = drift die daar gaat komen (mappen zonder index, dubbels, opzwelling, ontbrekende voorrangsregel). GROEN = gecontroleerd en schoon. Bronnen die de gebruiker als stopgezet bevestigt, tellen niet mee voor ROOD zodra de AIOS niet meer doet alsof ze actueel zijn. Wees eerlijk; een eerste run op een echt gebruikte AIOS is zelden helemaal groen.

Regels voor de blootstelling: een faalwijze is HOOG als een ROOD gevonden bevinding ze voedt, MIDDEL als enkel GEEL ze voedt, LAAG als niets ze voedt. De tabel is het leermoment: ze zegt niet alleen wat stuk is maar ook *hoe het gaat bijten*.

## Notities

- Herstel niets tijdens de audit, ook niets triviaals. Rapporteer eerst; de herstellijst is de oplevering.
- Geef de voorkeur aan gedateerde bestandsnamen en datums in de inhoud. Bestandswijzigingsdata zijn het zwakste signaal: bulk-git-handelingen (kloon, checkout, grote commits) en cloudsync-tools (OneDrive, Dropbox, Google Drive) kunnen alle bestanden tegelijk aanraken. Staan veel datums op hetzelfde tijdstip, verifieer dan met inhoud of `git log` voor je iets "actief" noemt.
- Een verouderde lokale momentopname van gegevens waarvan de live bron een extern hulpmiddel is (een takenbord, een CRM) is een labelprobleem, geen versheidsprobleem. De fix is het te markeren als "momentopname, live gegevens leven in X", niet eindeloos synchroniseren.
- Draai de audit opnieuw per kwartaal of na een grote verbouwing. De sectie "Sinds de vorige audit" is de opbrengst van bewaarde rapporten.
- `/audit` is de metgezel: die scoort of de AIOS werkt (Four Cs op bewijs, zoekproeven, bevindingenregister), deze skill toetst of hij nog waar is. Draai beide voor het volledige beeld.
