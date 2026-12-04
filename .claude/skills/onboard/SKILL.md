---
name: onboard
description: Gebruik op dag 1 van deze AIOS, of wanneer iemand zegt "onboard me", "zet me op", "laten we beginnen", "vul mijn AIOS in", "ik heb net de kit gedownload", of de intake wil bijwerken. Combineert het interview van 7 vragen met de scaffold van de eerste bestanden, één echte koppeling met leesproef en een eerste bruikbaar antwoord. Herhaalbaar na het aanpassen van aios-intake.md.
---

## Wat deze skill doet

Eén wizard in vier delen. Hij leest of schrijft `aios-intake.md` (de bron van waarheid voor je antwoorden), voert het interview van 7 vragen, bouwt daarna de eerste bestanden, legt één koppeling met een echt systeem en sluit af met een eerste echt antwoord.

**Het wow-moment:** op het einde vraag je "waar focus ik deze week op?" en krijg je een antwoord met echte items uit je eigen agenda, mail of taken, of uit je eigen context als er nog geen koppeling is. Er is geen aparte `/today`-skill: de vraag zelf plant de Default Shift uit het denkkader.

## Wanneer je dit niet draait

- Wil de gebruiker enkel een extra tool aansluiten na de eerste keer? Dat is geen onboarding: zet de rij in `connections.md` en volg stap 4 hieronder voor die ene koppeling.
- Wil de gebruiker iets nieuws bouwen? Dat is `/level-up`.

## Uitvoering

### Stap 0: back-up bij herdraaien

Bestaat er al een `context/`-map, een `references/voice.md` met inhoud of een ingevuld eigen deel in `CLAUDE.md`, maak dan eerst een back-up in `archives/intake-<JJJJ-MM-DD-UUMM>/` van `aios-intake.md`, `context/`, `references/voice.md`, `connections.md` en `CLAUDE.md`. Maak `archives/` aan als ze nog niet bestaat. Haal de tijd in de tijdzone van de gebruiker op met Python (`zoneinfo`), niet met `date`: op Windows kent Git Bash sommige tijdzones niet en geeft stil UTC.

### Stap 1: lees de intake

Lees `aios-intake.md`. Kijk welke van de zeven vragen een antwoord hebben en welke nog de plaatshouder dragen.

- **Alles ingevuld:** sla stap 2 over en ga naar stap 3.
- **Deels ingevuld:** vraag "Vraag 1, 3 en 4 zijn beantwoord. Wil je de rest nu invullen, of bouw ik met wat er staat?" De gebruiker kiest.
- **Niets ingevuld:** voer stap 2 uit.

### Stap 2: het interview (7 vragen, harde grens)

Eén vraag per keer. Schrijf elk antwoord meteen in `aios-intake.md`, zodat een onderbroken sessie hervat kan worden. De vragen 4 tot 6 gaan per domein over de tool die de gebruiker gebruikt; laat telkens de opties zien uit `references/connecties/<domein>.md` als keuzelijst, met "iets anders" en "geen" als geldige antwoorden. De domeinen zijn omzet, mail, agenda, chat, taken, meetings en documenten.

**Vraag 1: wie ben je, wat verkoop of doe je, voor wie?**
Identiteit, aanbod, doelgroep. Een alinea per onderdeel volstaat. Vraag er ook bij in welk land en welke tijdzone de gebruiker werkt; je schrijft die in `CLAUDE.md`.

**Vraag 2: geef 1 of 2 dingen die je recent schreef.**
Een mail, een bericht, een post, een document. Vraag ze als bestand (een pad dat je zelf leest) of geplakt in de chat, wat de gebruiker het makkelijkst vindt. Probeer niet te detecteren of de tekst vers getypt is: neem aan dat het is wat de gebruiker zegt dat het is. Vraag wel om ze ongewijzigd te laten, want een opgepoetste tekst leert je een register dat de gebruiker niet gebruikt. Schrijf de tekst letterlijk in de intake, met bij een bestand de bestandsnaam erbij.

**Vraag 3: wat zijn je 2 of 3 grootste prioriteiten voor de komende 90 dagen?**
Duw terug op "mijn bedrijf laten groeien": laat de gebruiker een getal, een deadline of een oplevering noemen.

**Vraag 4: waar komt je omzet binnen en waar wordt ze bijgehouden?**
Domein omzet. Meerdere antwoorden mogen. Lees `references/connecties/omzet.md` en laat de opties zien.

**Vraag 5: waar praat je dagelijks met klanten, je team en de buitenwereld, en wat mag nooit zonder jouw ja naar buiten?**
Domeinen mail, agenda en chat. Vraag per domein de tool, met de keuzelijst uit `references/connecties/mail.md`, `agenda.md` en `chat.md`. De agenda volgt meestal uit de mail (Google-account geeft Google Agenda, Microsoft 365 geeft Outlook-agenda); bevestig dat in plaats van het te vragen. Vraag daarna wat nooit zonder een ja van de gebruiker naar buiten mag (offertes, prijzen, berichten aan bepaalde mensen, publicaties). Dat is geen achtste vraag maar het tweede deel van deze vraag. Schrijf het onder "Nooit zonder ja" in de intake.

**Vraag 6: waar staan je meetingopnames, notities en belangrijke documenten?**
Domeinen meetings en documenten. Keuzelijsten uit `meetings.md` en `documenten.md`.

**Vraag 7: welke ene taak vreet je week op, en waar houd je je werk bij?**
Leg de grootste tijdvreter vast (die gebruikt `/level-up` later) en de tool voor taken, met de keuzelijst uit `taken.md`.

Na vraag 7 vul je de domeintabel onderaan `aios-intake.md` in met per domein de gekozen tool, of "geen". Voeg geen vraag 8 toe.

### Stap 3: bouw de eerste bestanden

Is het interview klaar, schrijf dan deze bestanden in één keer. Maak de mappen `context/` en `archives/` zelf aan als ze nog niet bestaan; de kit levert ze niet vooraf.

1. **`context/about-me.md`**: uit vraag 1 (identiteit, rol) en vraag 7 (grootste tijdvreter). Een korte alinea per onderdeel.
2. **`context/about-business.md`**: uit vraag 1 (aanbod, doelgroep) en vraag 4 (hoe omzet binnenkomt). Een alinea.
3. **`context/priorities.md`**: uit vraag 3. Genummerde lijst, één regel per prioriteit, met getal of deadline. Hier staan de prioriteiten; `CLAUDE.md` krijgt enkel een verwijzing.
4. **`references/voice.md`**: uit vraag 2. Plak de voorbeelden letterlijk, met een korte kop die zegt hoe ze gebruikt worden ("Pas dit register toe bij het schrijven; schrijf niet in mijn stem op extern materiaal zonder eerst een draft"), en een korte beschrijving van het register in je eigen woorden (zinslengte, aanspreekvorm, wat opvalt).
5. **`connections.md`**: zet voor elk van de zeven domeinen een rij met de gekozen tool. Standaardstatus: **gevraagd, niet gekoppeld**, de overige kolommen leeg tot er iets geverifieerd is. Een domein zonder tool krijgt "geen" met een reden.
6. **`CLAUDE.md`**: vul het deel tussen `<!-- ONBOARD:EIGEN-START -->` en `<!-- ONBOARD:EIGEN-END -->` in: naam, wie, wat, de verwijzing naar `context/priorities.md`, de verwijzing naar `references/voice.md` en de tijdzone. Vul in de tabel "Bron van waarheid" de rijen voor omzet, mail en agenda, taken, meetings en documenten in met de gekozen tool (of de lokale map als er geen tool is). Vervang elke `{{naam}}` door de naam van de gebruiker. Raak "Werkwijze" en de lege tabel "Werkregels per trigger" niet aan. Zet geen prioriteiten in `CLAUDE.md`.
7. **`aios-intake.md`**: controleer dat de antwoorden, de domeintabel en "Nooit zonder ja" erin staan.

Bij herdraaien werk je enkel bij wat uit de gewijzigde antwoorden volgt. Behoud rijen in "Bron van waarheid" en `connections.md` die de gebruiker zelf toevoegde.

### Stap 4: één koppeling nu

Zeg: "Laten we nu één koppeling echt maken, zodat je AIOS iets uit je eigen werk kan lezen. Welke wil je? Standaard is dat je mail." De gebruiker kiest één domein; zonder voorkeur neem je mail.

1. Lees het bestand van het domein in `references/connecties/` voor het type koppeling dat doorgaans bestaat en voor het idee van de leesproef.
2. **Zoek de actuele officiële setuproute LIVE op** met WebSearch en WebFetch: de documentatie van Claude Code over MCP-servers en connectors, en de officiële documentatie van de leverancier. Stappen veranderen vaak, dus gebruik nooit een route uit je geheugen of uit dit bestand. Geef de gebruiker de bron.
3. Begeleid de gebruiker stap voor stap. Een sleutel, token of wachtwoord komt **nooit in de chat**. Het komt enkel in `.env` in de projectmap. Controleer eerst met `git check-ignore .env` dat `.env` genegeerd wordt (zoniet, zet `.env` in `.gitignore`), schrijf een lege regel met de naam van de variabele en laat de gebruiker de waarde zelf in het bestand zetten. Plakt de gebruiker toch een sleutel in de chat, zeg dan dat hij beter vernieuwd wordt, omdat hij nu in het gesprek staat, en ga verder met de nieuwe in `.env`. Inloggen met een eigen account (OAuth in de browser) doet de gebruiker zelf.
4. **Doe een veilige leesproef**: één lezende actie uit het domeinbestand, zoals de agenda van morgen, de onderwerpen van de laatste vijf mails of de taken van deze week. Geen verzend-, schrijf- of verwijderactie en geen betaalde call. Vat het resultaat samen zonder privédata te dumpen.
5. Slaagt de proef, zet dan in `connections.md` de rij op **gekoppeld, leesproef geslaagd**, met de proef in de kolom Leesproef en de datum in "Laatst gecontroleerd". De andere rijen blijven op **gevraagd, niet gekoppeld**. Een koppeling zonder geslaagde proef is niet gekoppeld.
6. **Twee mislukte pogingen op dezelfde route: stop.** Zet de rij op "gevraagd, niet gekoppeld", noteer in de sectie "Voor later" van `connections.md` waar het vastliep en wat de gebruiker kan proberen, en ga verder met stap 5. Bouw geen omweg.

Bij WhatsApp is de basisroute een export (.txt) via `modules/gesprekken/`. Een onofficiële live koppeling via WhatsApp Web valt buiten de voorwaarden van WhatsApp en geeft risico op blokkering van het nummer; stel ze niet voor en bouw ze niet.

### Stap 5: het eerste echte antwoord

Print één kort slotscherm van maximaal drie regels, zonder opsommingstekens met symbolen:

```
Dag 1 klaar. Je AIOS weet wie je bent, wat je doet, wat dit kwartaal telt en hoe je klinkt.
Nu: vraag me "waar focus ik deze week op?"
Dag 7: draai /audit om je score te zien. Daarna elke week /level-up.
```

Stelt de gebruiker de vraag, antwoord dan met:

- Een lijst van 3 punten in het register uit vraag 2.
- Echte items uit de gekoppelde bron (de agenda van deze week, mails die een antwoord vragen, open taken). Is er geen koppeling gelukt, haal de punten dan uit `context/priorities.md` en `context/about-me.md` en zeg dat erbij.
- Elk punt hangt aan een prioriteit uit vraag 3.
- Een slotregel: "Als ik er één voor maandag moest kiezen, is het [X], omdat [reden uit de prioriteiten]. Zal ik de eerste stap voorbereiden? En waar speelt de Default Shift hier: in hoeverre kan AI deze taak overnemen?"

## Harde regels

1. **De grens van 7 vragen blijft.** Vraag 5 heeft een tweede deel, maar er komt geen vraag 8.
2. **Eén vraag per keer, antwoord meteen opgeslagen.**
3. **Sleutels nooit in de chat.** Enkel in `.env`, dat in `.gitignore` staat.
4. **Een koppeling geldt pas na een geslaagde, lezende proef.** Nooit een schrijf- of verzendactie om te testen.
5. **Actuele setuproute altijd live opzoeken**, met bron. Geen stappen uit het geheugen.
6. **Twee mislukte pogingen: stoppen** en voor later zetten.
7. **Eén bundel schrijven na het interview.** Geen bevestiging per bestand. De gebruiker bewerkt `aios-intake.md` en draait de skill opnieuw.
8. **Idempotent.** Herdraaien maakt eerst een back-up in `archives/intake-<tijd>/` en slaat beantwoorde vragen over tenzij de gebruiker ze wil herzien.
9. **Geen extra skills genereren.** De kit levert zijn eigen skills; nieuwe komen via `/level-up`.
10. **`references/3ms-framework.md` blijft ongewijzigd.**

## Controle voor wie de skill aanpast

- Koude test: nieuwe kopie van de kit, `/onboard`, 7 antwoorden, scaffold, wow-vraag. Het antwoord moet vraag 1, 3 en 7 specifiek citeren. Generiek is een fout.
- Herdraaien met één gewijzigde prioriteit: enkel `context/priorities.md` verandert, de back-up bestaat.
- Een sleutel in de chat: de skill laat hem niet in een bestand of commando belanden en stuurt de gebruiker naar `.env`.
- Twee mislukte koppelpogingen: rij blijft "gevraagd, niet gekoppeld", "Voor later" is ingevuld.

> *Gebaseerd op de onboard-skill van AIS-OS, © 2026 Nate Herk (MIT). De Mindset-taal komt uit `references/3ms-framework.md`. The Three Ms of AI™ is een handelsmerk van Nate Herk.*
