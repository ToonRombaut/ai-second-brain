# Four Cs-rubric v2

## Scoreregels

Elke C heeft vijf criteria van elk 5 punten. Gebruik **enkel 0, 1, 3 of 5**: kies het hoogste anker dat het bewijs volledig draagt. **0** betekent afwezig, tegengesproken, of zelfs niet op het niveau van 1 punt bewezen. Een hoger anker houdt de inhoudelijke checks eronder in; numerieke dekkingsbanden (zoals bij N1) zijn alternatieven, geen gelijktijdige eisen. Nooit tussenwaarden, nooit starten op het maximum en aftrekken, nooit punten voor infrastructuur die niet relevant is, nooit optimisme in de plaats van ontbrekend bewijs.

Bij een anker met meerdere delen zijn alle delen vereist. Een afgebakende steekproef kan het criterium voor die steekproef waarmaken, maar bewijst geen dekking van het hele systeem. Noem de steekproef en wat onopgelost blijft. Zijn er geen relevante workflows of connecties te vinden, dan staan de criteria die daarvan afhangen op 0, niet op "vanzelf voldaan". Documentatie kan 1 punt opleveren waar dat staat; het is geen werkend resultaat.

## Context: begrijpt een verse sessie het, en vindt ze het terug? (25)

| ID | Criterium | 1 punt | 3 punten | 5 punten |
|---|---|---|---|---|
| C1 | Persoonlijke context | Identiteit en doel bestaan, geen invulsjabloon | Identiteit, doelgroep of betrokkenen, prioriteiten en samenwerkingsvoorkeuren hebben concrete bruikbare bronnen | Dat alles is consistent over de gesteekproefde actuele bronnen, met betekenisvolle prioriteiten en duidelijke verwachtingen over wanneer iets af is |
| C2 | Routing en vindbaarheid | Een handleiding of iets gelijkwaardigs geeft minstens één concrete bruikbare route | Minstens 3 van de 5 zoekproeven slagen via gedeclareerde routes, en de belangrijke project- en kennisindexen bestaan waar nodig | Alle 5 slagen via gedeclareerde routes; de vergelijking met de mappen op het eerste niveau vindt geen onverklaarde belangrijke weglatingen of kapotte gesteekproefde routes |
| C3 | Versheid | Veranderlijke feiten hebben een bron of peildatum | Gesteekproefde veranderlijke feiten hebben een passende verversingsregel en actueel bewijs, of zijn uitdrukkelijk historisch met een werkende route naar de actuele bron | Alle gesteekproefde actuele feiten zijn binnen hun verwachte interval geverifieerd; optionele caches (zoals de memory-index) zijn consistent, onderhouden en optioneel, of afwezig |
| C4 | Gezag van bronnen | Minstens één canonieke bron is benoemd | Regels onderscheiden stabiele context, actuele status en cijfers, en originele records; gesteekproefde beweringen linken naar hun bron | Alle gesteekproefde gezagsketens lossen op; dubbels hebben een expliciete rol, en er blijven geen materiële tegenspraken tussen bronnen of met de handleiding over |
| C5 | Continuïteit | Er bestaat een echte beslissing of projectstatus op schrift | Het gesteekproefde actieve project heeft een actuele oplevering, de reden achter de beslissingen en een volgende stap, bereikbaar vanaf zijn instappunt | Een tweede relevant project of kennisdraad kan ook hervat worden vanuit duurzame records, met actuele status en bruikbare bronlinks |

Een hot cache, een bepaalde wiki-indeling, een memory-map, een lange handleiding of een groot aantal projecten is niet vereist.

## Connections: bereikt hij de informatie die hij nodig heeft? (25)

Inventariseer eerst de toepasselijke domeinen (de rijen van `connections.md` zijn het vertrekpunt). Markeer een niet-relevant domein met een reden uit de rol of context van de gebruiker. Geen punten voor tools die hij niet nodig heeft.

| ID | Criterium | 1 punt | 3 punten | 5 punten |
|---|---|---|---|---|
| N1 | Toegang per relevant domein | Minstens één relevant domein heeft bewijs van een geslaagde read, maar minder dan de helft | Minstens de helft, maar niet alle toepasselijke domeinen hebben bewijs van een geslaagde read | Elk toepasselijk domein heeft bewijs van een geslaagde read binnen zijn verwachte interval |
| N2 | Bruikbaar ophalen | Een concrete vraag en het verwachte antwoord zijn gedocumenteerd | Eén echte vraag rond een prioriteit geeft het juiste record, de juiste periode en de bron | Twee verschillende vragen rond prioriteiten geven een afdoend resultaat, met paginering en volledigheid, of met gedocumenteerde exportgrenzen, nagekeken |
| N3 | Reproduceerbare routes | Eén connectie heeft een tool- of scriptpad en een doel gedocumenteerd | Alle toepasselijke domeinen hebben een gedocumenteerde route of een expliciete status "niet gekoppeld", en gekoppelde routes hebben veilige auth-instructies en voorbeeldvragen | De gedocumenteerde route van de steekproef is met succes nagedaan zonder verborgen gesprekscontext; alle gekoppelde domeinen hebben een bruikbare gids in `references/` |
| N4 | Gepaste actiegrenzen | Benodigde lees- en schrijfrechten en goedkeuringsgrenzen zijn gedocumenteerd | Voor een nodige schrijfworkflow is een eerdere, toegestane geslaagde schrijfactie of een getrouw sandboxresultaat vastgelegd; of een bewust alleen-lezen-scope is gedocumenteerd en geverifieerd | Gesteekproefde operaties respecteren de bedoelde rechten en hebben geverifieerde vangnetten tegen fouten en dubbels (bv. drafts in plaats van verzenden, een ja voor alles wat naar buiten gaat); voer nooit een live schrijfactie uit om punten te halen |
| N5 | Versheid en zichtbare fouten | Brontijdstempels en versheidsverwachtingen zijn gedocumenteerd | Gesteekproefde reads of exports vallen binnen die verwachtingen, en fouten komen boven in plaats van vervangen te worden door ongelabelde oude data | Elk toepasselijk domein heeft recent bewijs van slagen, plus bewezen afhandeling van verlopen auth of verouderde data voor minstens één representatieve connectie |

N1: is er precies één toepasselijk domein, dan haalt zijn geslaagde read het anker van 5 voor dekking, niet automatisch de andere criteria. Lokale bestanden en exports (bv. een WhatsApp-export) tellen voor een domein als ze de echte bron zijn en vers genoeg. Geen verborgen bonus voor MCP-servers, API-sleutels, aantal providers of schrijfrechten die niet nodig zijn.

## Capabilities: leveren de relevante workflows bruikbaar resultaat? (25)

Gebruik tot drie prioritaire workflows, gekozen voor je hun output bekijkt. Bestaat er maar één, beoordeel die eerlijk. Vraagt een prioriteit een workflow die ontbreekt, dan blijft dat gat in de steekproef.

| ID | Criterium | 1 punt | 3 punten | 5 punten |
|---|---|---|---|---|
| P1 | Passend en aan te roepen | Een workflow heeft een duidelijke trigger die aan een benoemde nood hangt | Eén gesteekproefde workflow heeft een geslaagde aanroep met de bedoelde input | Alle gesteekproefde prioritaire workflows hebben bewijs van een geslaagde aanroep, met duidelijke grenzen tussen overlappende triggers |
| P2 | Kwaliteit van de output | Een voorbeeldoutput en acceptatiecriteria bestaan | Eén echte output is getoetst aan betekenisvolle acceptatiecriteria | Alle gesteekproefde workflows hebben bruikbare output, getoetst aan hun acceptatiecriteria, niet enkel een zelfgerapporteerd "klaar" |
| P3 | Foutafhandeling | Verwachte gevallen van ontbrekende input of fouten, en de neveneffecten, zijn gedocumenteerd | Minstens één relevant geval van ontbrekende input, verouderde bron of falende afhankelijkheid is getest en correct afgehandeld | Elke gesteekproefde workflow heeft een relevant randgeval-resultaat en respecteert de grenzen van toestemming en neveneffecten |
| P4 | Overdraagbaar en vindbaar | Benodigde bestanden, afhankelijkheden en de aanroeproute zijn gedocumenteerd | Gesteekproefde instappunten, verwijzingen en registraties lossen op | Een vastgelegde run in een schone sessie, of iets gelijkwaardig geïsoleerd (bv. een headless run), reproduceert de workflow zonder verborgen gespreksstaat of ongedocumenteerde afhankelijkheden |
| P5 | Herhaald nuttig gebruik | Minstens één gedateerd echt gebruik is bewezen | Eén gesteekproefde workflow heeft twee verschillende geslaagde echte gebruiken met verwijzing naar de output | Alle gesteekproefde workflows hebben herhaald geslaagd echt gebruik; correcties zitten in de huidige workflow en zijn daarna gevalideerd |

Aantal skills of agents en de recentheid van bestanden scoren op zichzelf nul. Een deterministisch script of een eenvoudige prompt kan even hoog scoren als een complexe agent. Een nieuwe skill bewijst geen herhaald echt gebruik door synthetische tests twee keer te draaien.

## Cadence: gebeurt nuttig werk betrouwbaar over de tijd? (25)

Gebruik de echte schema's en hun verwachte tijdstippen. Een ritueel dat je met de hand start is nuttig, maar geen onbewaakte uitvoering. Configuratie alleen bewijst geen geslaagde run.

| ID | Criterium | 1 punt | 3 punten | 5 punten |
|---|---|---|---|---|
| D1 | Echte trigger | Een expliciet menselijk ritueel of een echte schema- of triggerconfiguratie bestaat | Minstens één actieve trigger heeft een geverifieerde host en runtime en een verwachte output | Die trigger heeft bewijsbaar gedraaid in zijn bedoelde onbewaakte omgeving (bv. een geplande taak op een server of op de eigen machine), inclusief wat de runtime nodig heeft |
| D2 | Verwachte runs | Een gedateerde manuele uitvoering of een onvolledige of mislukte automatische poging is vastgelegd | Eén verwachte automatische run is voltooid met zijn verwachte output | Minstens twee verschillende verwachte automatische runs zijn voltooid; geen onverklaarde gemiste runs in de bekeken periode |
| D3 | Zichtbaarheid | Runstatus, logging en foutmelding zijn gedocumenteerd | De bekeken runs hebben duurzame tijdstempels en uitkomsten, en een geverifieerd pad voor foutmeldingen | Een echte of veilig gesimuleerde fout bereikte het bedoelde meldkanaal (bv. een alarm in chat of mail), en herstel is bewezen |
| D4 | Controle en herstel | Stoppen of uitschakelen, eigenaarschap, rechten en herstelinstructies bestaan | De configuratie bevestigt die controles plus bescherming tegen ongepaste dubbele of overlappende acties (bv. een slot tegen gelijktijdige runs) | Een eerdere of veilig geïsoleerde test laat zien stoppen of herstel en het voorkomen van dubbels, zonder onbedoelde neveneffecten |
| D5 | Onderhoudslus | Reviewfrequentie en verantwoordelijkheid voor versheid en opkuis zijn vastgelegd | Eén voltooide review herstelde een echt probleem of stelde met bewijs vast dat er niets moest gebeuren | Twee verschillende geplande reviewcycli zijn vastgelegd, met opvolgende verificatie van de fixes en onderhouden routing en context |

Tijdens een audit start je geen jobs, verander je geen schema's, stuur je geen testalarmen en schakel je geen automatisering uit. Gebruik eerder bewijs of label de test als niet geverifieerd. Een systeem met enkel manuele rituelen haalt **hoogstens 10/25 voor Cadence**, hoe sterk de discipline ook is. Een net aangezette routine moet wachten op bewijs van verwachte runs; twee manuele testruns na elkaar zijn geen twee verwachte uitvoeringen.

## Plafonds en stadia

1. Tel per C de criteriumpunten op. Kunnen de vijf zoekproeven het hoofddoel van de gebruiker of een gezaghebbende bron voor prioriteit of status niet terugvinden, dan is **Context geplafonneerd op 10**. Laat het ruwe subtotaal en het plafond zien.
2. Pas het plafond van 10 voor Cadence toe als er geen actieve automatische trigger geverifieerd is. Dat geldt ook zonder enige trigger; het plafond kent nooit punten toe.
3. Tel de vier resulterende subtotalen op als **ruwe som**.
4. Pas elk relevant totaalplafond toe; het laagste wint:
   - Een C onder 10: totaal hoogstens **49**.
   - Een C onder 15, of minder dan twee geverifieerde geslaagde automatische runs: totaal hoogstens **69**.
   - Een C onder 20, of een materiële onopgeloste tegenspraak in routing of bronnengezag: totaal hoogstens **84**.
5. Eindscore = min(ruwe som, toepasselijke plafonds). Meld elk toegepast plafond en waarom; verander de rekensom nooit stil.

| Eindscore | Stadium |
|---|---|
| 0-24 | Onbewezen |
| 25-49 | Fundament |
| 50-69 | Werkt, met gaten |
| 70-84 | Betrouwbaar binnen de geverifieerde scope |
| 85-100 | Onderhouden en bewezen |

Noem een hoge score nooit universeel autonoom, veilig of volledig. Zeg wat gesteekproefd is. Onbekend bewijs is een verificatiegat, geen bewijs dat iets kapot is. De plafonds verhinderen bewust dat een grote skillbibliotheek ontbrekende connecties of cadans compenseert.

## IJkgevallen

- Vers sjabloon, skills met namen als `daily-*`, API-sleutels en recente bestandsdatums: geen punten voor uitvoering, output of domeintoegang. Een verse kloon blijft Onbewezen, springt niet naar 70+.
- Persoonlijke handleiding, nuttige referenties, 60 skills en 10 agents, maar geen output of runs gezien: aanwezigheid levert geen volle Capabilities of Cadence op.
- Context, Connections en Capabilities elk 25, Cadence enkel manueel op 10: ruwe som 85, eindscore 69. Zonder bewijs van geslaagde automatische runs geldt het plafond van 69.
- Alle C's op 21, twee geslaagde verwachte runs, geen materiële tegenspraak: ruw en eind 84. Op 23 elk onder dezelfde voorwaarden: ruw en eind 92.
- Een verplichte, verouderde cache die een canonieke bron tegenspreekt, drukt versheid en gezag en houdt de score onder 85 tot het opgelost is. Geen cache kost niets.
- Een maandelijkse routine met twee bewezen verwachte runs kan punten voor herhaling krijgen; een net ingestelde dagelijkse job zonder runs niet.
