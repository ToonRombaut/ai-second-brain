# Werkregels

Een werkregel is een staande afspraak over hoe je werkt in een bepaald domein, met het waarom en de valkuilen erbij. De regels die over alle domeinen heen gelden, staan in `CLAUDE.md` onder "Werkwijze". Alles wat enkel in één domein telt (mail, een bepaald systeem, een type document) krijgt een eigen bestand in deze map.

## Hoe het werkt

1. Elk domeinbestand heet naar zijn onderwerp, bv. `tooling.md` of `mail.md`.
2. In `CLAUDE.md` staat in de tabel "Werkregels per trigger" één rij per domein: de **trigger** (wanneer de regel telt) en de **regel** (een verwijzing naar het bestand). De tabel is eerst leeg.
3. Vuurt een trigger, dan lees je het bijhorende bestand volledig voor je handelt. Een koppenlijst via `grep` is navigatie, geen lezen.
4. `CLAUDE.md` houdt per regel hoogstens twee zinnen. Achtergrond, voorbeelden en wat er misging horen in het domeinbestand.

## Een regel toevoegen

- **Geldt de regel enkel in dit domein?** Zet ze in het domeinbestand en voeg, als het bestand nieuw is, één rij toe aan de tabel in `CLAUDE.md`.
- **Geldt ze over alle domeinen heen?** Zet ze in de sectie "Werkwijze" van `CLAUDE.md`, in hoogstens twee zinnen.
- **Staat ze enkel in memory?** Promoveer ze naar een van beide plekken en haal de kopie uit memory. Een staande regel hoort niet in memory.
- Gebruik `/link` als je een bestaand domeinbestand wilt laten vinden zonder `CLAUDE.md` te laten groeien.

## Een regel schrijven

- Begin met de regel zelf, vet of als eerste zin, en daarna het waarom.
- Noem de datum en wat er misging als de regel uit een fout komt. Dat maakt hem geloofwaardig en laat je later zien of hij nog nodig is.
- Schrijf geen levend getal in een regel (aantallen, bedragen, status). Verwijs naar waar het leeft.
- Botst een geschreven plan met een werkregel, dan wint de werkregel.

## Wat er nu staat

| Bestand | Wanneer lezen |
|---|---|
| [tooling.md](tooling.md) | Bestanden wegschrijven, processen stoppen, een worktree opruimen, encoding op Windows |
