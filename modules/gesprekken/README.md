# Module: gesprekkengeheugen

Wat je met klanten bespreekt, zit verspreid over WhatsApp, meetingtools en losse transcripten. Deze module distilleert dat per gesprek en per klant tot een kennisbank die Claude kan doorzoeken:

- wat er besproken en beslist is
- actiepunten, bedragen en toezeggingen
- opvallende dingen: bezwaren, onbeantwoorde vragen, prijsvragen zonder opvolging
- de woorden van de klant zelf

Daarmee beantwoord je vragen als "wat heb ik Jansen beloofd?" of "waar waren we gebleven met Maes?" zonder zelf door chats te scrollen. Het is ook de grondstof voor wie zijn gesprekken wil gebruiken om gemiste kansen te zien.

De module is niet gebonden aan een sector of een tool. WhatsApp-exports, Fireflies en losse transcripten werken uit de doos. Een andere bron voeg je toe door hetzelfde JSON-formaat te leveren. Dat formaat staat in de [formaatbeschrijving](./bronnen/README.md).

## Hoe het werkt

```
WhatsApp-export / transcript / Fireflies
        |  bronscript in bronnen/
        v
inbox/gesprekken/<bron>/*.json     ruw, nooit in git
        |  skill "gesprekken", Claude distilleert
        v
references/gesprekken/
    INDEX.md                       één rij per gesprek met inhoud
    items/<datum>-<slug>.md        wat besproken en beslist is
    klanten/<slug>.md              laatste stand, open beloftes, tijdlijn
    klanten.json                   welke namen bij welke klant horen
```

Een hook meldt bij elk bericht dat een klantnaam bevat welke gesprekken er over die klant bestaan.

## Installatie in 4 stappen

Je werkt in de map van je starterkit. Je hebt Node.js 18 of nieuwer nodig. Met `node --version` zie je wat je hebt.

**1. Kopieer de skill.** Kopieer de map `modules/gesprekken/skills/gesprekken` naar `.claude/skills/gesprekken`, zodat het bestand `.claude/skills/gesprekken/SKILL.md` bestaat.

**2. Kopieer de hook en activeer hem.** Kopieer `modules/gesprekken/hooks/gesprekken-hint.mjs` naar `.claude/hooks/gesprekken-hint.mjs`. Open daarna `.claude/settings.json`, en maak het bestand aan als het nog niet bestaat. Plak dit blok erin. Heb je al een sectie `hooks` met een lijst `UserPromptSubmit`, voeg dan alleen het object binnen die lijst toe.

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/gesprekken-hint.mjs\"",
            "timeout": 5,
            "statusMessage": "Gesprekken per klant nakijken"
          }
        ]
      }
    ]
  }
}
```

**3. Controleer `.gitignore`.** De map `inbox/` staat al in `.gitignore`, dus ruwe exports en transcripten komen nooit in git. Check het één keer met `git check-ignore inbox/gesprekken/test.json`. Komt het pad terug, dan klopt het.

**4. Optioneel: Fireflies.** Gebruik je Fireflies, zet dan je sleutel in `.env` in de projectroot:

```
FIREFLIES_API_KEY=jouw-sleutel
```

`.env` staat in `.gitignore`. De sleutel vind je in Fireflies onder Settings en dan Developer Settings. Controleer bij het eerste gebruik de query in `bronnen/fireflies.mjs` tegen de actuele Fireflies-documentatie.

## Gebruik

Zet exports en transcripten in `inbox/gesprekken/_export/` en vraag Claude:

- `/gesprekken bijwerken` haalt Fireflies binnen, importeert alles in `_export/` en distilleert wat nieuw is.
- `/gesprekken import <pad>` verwerkt één export of één transcript.
- `/gesprekken over <klant>` leest de klantpagina en geeft de stand, met wat er nog open staat.

De eerste keer vraagt Claude hoe jij zelf in de chats staat, bijvoorbeeld je WhatsApp-naam. Elke nieuwe klant legt hij eerst aan jou voor voor hij iets aanmaakt.

Een herexport van dezelfde chat is geen probleem. Een export bevat de hele geschiedenis, maar de module onthoudt wat ze al zag en verwerkt alleen de nieuwe berichten.

## Een WhatsApp-chat exporteren zonder media

Kies altijd "Zonder media". Foto's en video's heb je niet nodig, en met media kan WhatsApp veel minder berichten meenemen.

**Android**

1. Open de chat.
2. Tik rechtsboven op de drie puntjes, dan op **Meer**, dan op **Chat exporteren**.
3. Kies **Zonder media**.
4. Kies hoe je het bestand deelt: mail het naar jezelf, sla het op in Drive of op je telefoon. Je krijgt een `.txt` of een `.zip`.
5. Zet het bestand op je computer in `inbox/gesprekken/_export/`.

**iPhone**

1. Open de chat en tik bovenaan op de naam van de persoon of groep.
2. Scrol naar beneden en tik op **Chat exporteren**.
3. Kies **Zonder media**.
4. Deel het bestand met jezelf via AirDrop, Mail of **Bewaar in Bestanden**. Je krijgt een `.zip`.
5. Zet het bestand op je computer in `inbox/gesprekken/_export/`.

Goed om te weten:

- WhatsApp exporteert zonder media maximaal ongeveer 40.000 berichten. Een langere chat is dus nooit volledig. Exporteer dan af en toe opnieuw.
- Een `.zip` mag je laten staan, de module pakt de `.txt` zelf uit. Lukt dat niet, dan zegt Claude het en pak je de zip zelf uit.
- Staat er een datum als `03/04/2026` in je export en is die niet uit de rest van het bestand af te leiden, dan vraagt Claude of het dag/maand of maand/dag is. Er wordt niets weggeschreven tot jij antwoordt.

## Wat er in je repo komt

| Map of bestand | In git? |
|---|---|
| `inbox/gesprekken/**`, de ruwe exports en JSON | nee, `inbox/` staat in `.gitignore` |
| `references/gesprekken/**`, de kennisbank | ja, tenzij je het zelf negeert |

De kennisbank bevat samenvattingen en namen van klanten. Je verwerkt gesprekken van andere mensen, dus hou de repo privé en zet `references/gesprekken/` in `.gitignore` als je repo ooit gedeeld wordt. Persoonlijke gesprekken slaat de skill over.

## Inhoud van de module

| Pad | Wat |
|---|---|
| `skills/gesprekken/SKILL.md` | De skill met de drie handelingen en de regels voor het distilleren |
| `hooks/gesprekken-hint.mjs` | Hook die per bericht meldt welke gesprekken er over een genoemde klant zijn |
| `bronnen/` | Bronscripts en de beschrijving van het formaat |
| `lib/staat.mjs` | Wat al binnen is, per bron en per WhatsApp-chat, plus `runs.log` |
| `lib/formaat.mjs` | Gedeelde hulpfuncties en de controle van het formaat |
| `tests/` | Tests met verzonnen fixtures |

## Tests draaien

Vanuit de projectroot:

```
node --test "modules/gesprekken/tests/*.test.mjs"
```

De tests gebruiken alleen verzonnen namen en schrijven alleen naar tijdelijke mappen.
