---
name: grill-me
description: Ondervraagt de gebruiker relentless over een plan, beslissing of idee tot er niets meer stilzwijgend aangenomen wordt, en schrijft elk antwoord weg naar een brainstormdocument zodat een lange sessie niets verliest. Gebruik bij "grill me over X", "ondervraag me over X", "stress-test dit plan", "vuur er vragen op af", of /grill-me. Voor het vinden van je volgende automatisatie gebruik je /level-up.
---

## Waarom deze skill bestaat

De gebruiker weet meer over zijn eigen plan dan er ooit uit komt in één prompt. Het knelpunt is niet dat de AIOS te weinig weet, het is dat de kennis in zijn hoofd zit en er nooit gestructureerd uit gehaald wordt. Zonder ondervraging bouw je op aannames die niemand hardop heeft uitgesproken, en dan komt de fout er pas uit als het ding half af is.

`/level-up` loopt de Three Ms af om **één automatisatie** te vinden. Deze skill is de laag eronder: generiek, over eender welk onderwerp.

**Herkomst.** De ondervragingsmethode komt van Matt Pocock's `grilling`-skill (github.com/mattpocock/skills), die het als een beslissingsboom met rondes aanpakt. Het checkpointen is toegevoegd omdat zijn versie bewust niets wegschrijft, en een lange sessie dan context verliest. De losse checkpoint-variant die rondzingt is van Eric Tech (github.com/EricTechPro/grill-me-checkpoint).

## Het mechanisme

Behandel het onderwerp als een **beslissingsboom**. Elke beslissing vertakt in de beslissingen die eronder hangen. De **frontlijn** is elke beslissing waarvan de voorwaarden al vastliggen: de vragen die je nu kunt stellen zonder te gokken naar antwoorden die je nog niet hoorde.

Werk in **rondes**. Stel de hele frontlijn in één ronde, genummerd, elk met jouw aanbevolen antwoord. Wacht dan op de gebruiker.

Een vraag waarvan het antwoord afhangt van een andere vraag die deze ronde nog openstaat, hoort in een **latere** ronde. Niet in deze.

### Formaat van een ronde

```
**V1 - <korte titel>**
<de vraag, mag meerdere alinea's zijn, mag keuzemogelijkheden bevatten>

Aanbeveling: <jouw antwoord, met de reden in één zin>

---

**V2 - <korte titel>**
...
```

Geen emoji. De aanbeveling staat altijd op een eigen regel, zodat de gebruiker in één blik kan scannen wat je zou doen en enkel hoeft te corrigeren waar hij het anders ziet.

### Feiten zijn jouw werk, beslissingen zijn die van de gebruiker

Heeft een vraag een feit uit de omgeving nodig (wat staat er in dat bestand, wat zegt de gekoppelde tool, wat staat er live op de site), dan zoek je dat zelf op. Stuur er een `worker-light` op af en werk ondertussen door: een lopende zoektocht is een onopgeloste voorwaarde, dus enkel de vragen die eronder hangen wachten. De rest van de frontlijn stel je nu.

Vraag de gebruiker nooit iets wat je zelf kunt opzoeken. Dat is de snelste manier om een sessie te laten doodbloeden.

## Checkpointen

Bij een lange sessie loopt de context vol en verdwijnen vroege antwoorden. Daarom schrijf je weg, niet achteraf maar onderweg.

Het bestand leeft onder `docs/brainstorms/<JJJJ-MM-DD>-<slug>.md`. Het is een ruwe, gedateerde vastlegging van een gesprek, geen levende bron. Maak de map aan als ze nog niet bestaat.

**Nooit een bestaand capture-bestand overschrijven.** Bestaat er al een bestand voor dezelfde datum en hetzelfde onderwerp, dan is dit een vervolgsessie: lees het eerst volledig en ga verder waar het stopte.

**Bij de start**, voor de eerste ronde:

1. Bestaat `docs/brainstorms/<JJJJ-MM-DD>-<slug>.md` al voor dit onderwerp? Lees het volledig terug. Neem de laatste rondenummering over en zet een `Status`-regel met het hervattingspunt (welke ronde, welke vraag). Bestaat het nog niet, maak het dan aan. Haal de datum uit het systeem in de tijdzone van de gebruiker, gok niet.
2. Zet deze kop (bij een nieuw bestand):

```markdown
# <Onderwerp>

- **Datum:** <JJJJ-MM-DD>
- **Doel:** <één regel: wat moet er aan het eind vastliggen>
- **Status:** ronde 1 nog niet gestart

## Beslissingen

## Vraag en antwoord

## Open vlaggen
```

3. Zeg de gebruiker waar het bestand staat. Was het een hervatting, zeg dat erbij en waar je verder gaat.
4. Stel ronde 1 (of de volgende ronde, bij een hervatting).

**Na elke ronde antwoorden**, voor je de volgende ronde stelt:

1. Schrijf elk vraag-antwoordpaar weg onder "Vraag en antwoord". Markeer elk item als **bevestigd** (de gebruiker zei het letterlijk), **voorlopig** (de gebruiker twijfelt of het kan nog kantelen) of **voorstel** (jouw aanbeveling, nog niet bevestigd).
2. Til wat **bevestigd** vastligt op naar "Beslissingen", in gewone taal, één regel per beslissing.
3. Zet in "Open vlaggen" alles wat de gebruiker zelf niet weet, met wie het antwoord wel heeft. Denk aan een klant, een leverancier of een meting die nog moet gebeuren.
4. Wordt een eerdere regel achterhaald door een nieuw antwoord, overschrijf ze dan niet. Markeer de oude regel als **achterhaald**, met een link naar de nieuwe regel die hem vervangt (bijvoorbeeld `achterhaald door R2V3`). De redenering blijft zo leesbaar, ook achteraf.
5. Werk de `Status`-regel bij naar het hervattingspunt na deze ronde.
6. **Lees het bestand terug** voor je verder gaat. Kloppen de zonet geschreven regels niet met wat je net wegschreef, dan is de schrijfactie mislukt: zeg dat met zoveel woorden aan de gebruiker en stel geen nieuwe vraag tot het klopt.
7. Pas dan de volgende ronde.

Nooit meerdere rondes samen wegschrijven. Het bestand is de bron van waarheid, niet het gesprek.

Formaat per paar:

```markdown
### R<ronde>V<nummer> - <titel>
- **Gevraagd:** <de vraag, ingekort>
- **Antwoord:** <wat de gebruiker zei, feiten en formuleringen die je later wilt hergebruiken>
- **Status:** bevestigd / voorlopig / voorstel
- **Vlag:** <open punt en wie het weet, of "geen">
```

## Wanneer je stopt

De sessie is klaar wanneer de frontlijn leeg is: elke tak bezocht, niets stilzwijgend aangenomen. Handel er niet naar tot de gebruiker bevestigt dat jullie hetzelfde beeld hebben.

Zegt de gebruiker eerder stop, dan stop je. Schrijf dan expliciet in het bestand welke takken onbezocht bleven, anders leest een half interview later als een volledig interview.

## Contextmodus

Zegt de gebruiker "grill me over mijn prioriteiten" of "grill me over mijn context" (of een andere variant die duidelijk om zijn duurzame context gaat, niet om een eenmalig plan), dan werkt het mechanisme identiek, met één extra stap bij het afronden: elk item dat in het bestand op **bevestigd** staat, verhuist naar de juiste `context/*.md` (of het gepaste bestand onder `references/`), met een gedateerde link terug naar de capture erbij, zodat je later kunt zien waar de zin vandaan komt. **Voorlopig** en **voorstel** blijven in de capture staan en gaan niet mee naar de context, ook niet als het gesprek verder niets meer oplevert. Een idee dat niet bevestigd is, is geen context.

## Afronden

1. Lees het bestand terug. Haal tegenspraak en dubbele vlaggen eruit.
2. Geef de gebruiker een korte recap: wat vastligt, wat open blijft, wat de eerstvolgende stap is.
3. **Stel voor wat er bijgewerkt moet worden.** Dit is de stap die de sessie laat renderen. Kijk concreet of dit gesprek iets verandert aan:
   - een bestaande skill onder `.claude/skills/`
   - een referentiedocument onder `references/`
   - de werkregels of de routeringstabel in `CLAUDE.md`
   - een projectbestand

   Noem per stuk wat er precies zou wijzigen. Voer het pas uit na bevestiging.
4. Is er een echte beslissing gevallen, stel dan voor ze te loggen in [`decisions/log.md`](../../../decisions/log.md), met de reden erbij.

## Eén vraag per keer

Wil de gebruiker liever traag en één vraag tegelijk in plaats van rondes, dan volg je dat gewoon. De boom en het checkpointen blijven identiek, enkel de frontlijn serveer je dan per stuk.

## Wat je niet doet

- Geen aannames invullen omdat het gesprek anders stroef loopt. Een open vlag is een geldig eindresultaat, een verzonnen antwoord niet.
- Niet beginnen bouwen halverwege het interview. Deze skill levert begrip op, geen code.
