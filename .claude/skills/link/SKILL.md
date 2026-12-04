---
name: link
description: Herstel de routering zodat de AIOS iets de volgende keer zelf terugvindt, met de kleinst mogelijke ingreep. Gebruik bij "link dit", "zorg dat je dit terugvindt", "fix de routing", "waarom vond je dit niet", of na een terugval waarbij bleek dat een bestand of feit wel bestond maar niet gevonden werd.
---

# Link

## Waarom deze skill bestaat

`CLAUDE.md` heeft de regel: mis je iets wat er wel staat, dan reconstrueer je eerst hardop waar je zocht, waarom je het miste en wat je had moeten doen, en fix je daarna niet alleen het gevraagde maar ook de routing of index die je liet mislopen. Die laatste stap is deze skill. Zonder haar blijft de reconstructie bij "ik zal beter opletten", en dat is geen fix.

`/link` maakt geen nieuwe kennis aan en herschrijft geen inhoud. Het voegt precies de regel toe die nodig is om van het bestaande routerbestand naar het doel te komen, en verder niets.

## Wat je doet

1. **Bepaal het doel.** Wat moet vindbaar worden: een bestand, een map, een project, een werkregel, een vaststaand feit? Is het onduidelijk wat het doel is of waarvoor het dient, stel dan één korte vraag en wacht. Verzin niets.

2. **Bepaal waarom het gemist werd.** Kwam dit uit een terugval (de gebruiker zei "dat had je moeten vinden")? Reconstrueer dan eerst hardop waar je zocht, welke index of welk domeinbestand je raadpleegde of net niet, en waarom het spoor daar doodliep. Die reconstructie hoort in je antwoord, niet alleen in je hoofd.

3. **Zoek de kleinste ingreep, in deze volgorde:**
   - **Eerste keuze: een bestaande domein-index.** `references/INDEX.md`, het juiste bestand onder `references/werkregels/`, of een andere index die het project al heeft. Voeg daar één rij of één regel toe: **wanneer gebruiken, exact pad, eventueel het instappunt** (bv. welke sectie of welke trigger). Dit is de standaardroute, want `CLAUDE.md` groeit liever niet.
   - **Tweede keuze: `CLAUDE.md` zelf**, enkel als het om een regel gaat die over alle domeinen heen geldt en er geen domeinbestand is dat hem kan dragen. Voeg dan toe aan de tabel "Werkregels per trigger" of de sectie "Waar alles staat", nooit een losse alinea ergens tussenin.
   - **Nooit memory.** Een staande regel hoort in `CLAUDE.md` of het domeinbestand. Vind je een regel die enkel in memory staat, promoveer ze dan hierheen in plaats van ze te herhalen.

4. **Respecteer de schrijfregels van het doelbestand.**
   - In `connections.md` komt enkel de connectie zelf: tool, koppeling, status, leesproef en datum. Geen sessieverloop en geen verificatielog.
   - Zet nooit een levend getal (omzet, aantallen, projectstatus) in `CLAUDE.md` of memory. Zet een verwijzing naar waar het getal wel leeft.
   - Herhaal de regel niet twee keer. Staat de volledige tekst al in het domeinbestand, dan wijst `CLAUDE.md` er enkel naar; kopieer niet.

5. **Verifieer de keten echt.** Volg zelf het pad **`CLAUDE.md`, index, doel** zoals een volgende sessie dat zou doen: open `CLAUDE.md`, volg de trigger of de tabelrij naar de index, open die index, volg de rij naar het doelbestand en lees het doelbestand na. Klopt een stap niet (verkeerd pad, ontbrekende rij, dode link), fix dat voor je klaar meldt. Een link die je niet zelf doorliep, is niet geverifieerd.

6. **Rapporteer kort.** Welk bestand kreeg welke regel, en het resultaat van de ketenverificatie uit stap 5. Geen uitgebreide samenvatting van het onderliggende onderwerp, enkel de routing-ingreep.

## Wat je niet doet

- Geen inhoud herschrijven of verrijken buiten de ene regel die de vindbaarheid regelt.
- Geen nieuwe map of nieuw indexbestand aanmaken als er al een domein-index bestaat die het doel kan dragen.
- Geen tweede plek toevoegen "voor de zekerheid". Eén route, op de juiste laag.
- Geen aangrenzende regels of secties aanpassen om je eigen toevoeging kloppend te maken.
