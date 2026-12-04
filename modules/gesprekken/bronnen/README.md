# Bronnen en het genormaliseerde formaat

Elk bronscript haalt gesprekken op uit een bron (een WhatsApp-export, een transcript, een API) en schrijft ze als JSON-bestand naar:

```
inbox/gesprekken/<bron>/<datum>-<chat>-<hash>.json
```

`inbox/` staat in `.gitignore`: ruwe gesprekken komen nooit in git. De skill `gesprekken` leest die bestanden, distilleert ze naar `references/gesprekken/` en verplaatst ze daarna naar `inbox/gesprekken/_verwerkt/<bron>/`.

Een nieuwe bron (bijvoorbeeld een live WhatsApp-koppeling) hoeft dus alleen hetzelfde formaat te leveren. De rest van de module verandert niet.

## Velden

| Veld | Type | Betekenis |
|---|---|---|
| `bron` | tekst | `whatsapp`, `fireflies` of `handmatig` |
| `extern_id` | tekst | Stabiele id van dit gesprek in de bron. Zo herkent het script wat er al binnen is. |
| `chat_id` | tekst | Id van de chat of reeks waar dit gesprek bij hoort. Meerdere gesprekken kunnen dezelfde `chat_id` delen. |
| `datum` | tekst | `JJJJ-MM-DD`, de dag waarop het gesprek begon |
| `titel` | tekst | Leesbare titel |
| `deelnemers` | lijst | Namen (of mailadressen) van wie meedeed |
| `klant_hint` | tekst of `null` | Beste gok naar welke klant dit is, bijvoorbeeld uit de bestandsnaam. De skill zoekt de echte klant in `klanten.json`. |
| `samenvatting` | tekst, optioneel | Samenvatting van de bron zelf, als die er is |
| `berichten` | lijst | Zie hieronder |
| `url` | tekst, optioneel | Link naar het origineel |

Een bericht in `berichten`:

| Veld | Type | Betekenis |
|---|---|---|
| `tijd` | tekst of `null` | Lokale tijd als `JJJJ-MM-DDTUU:MM:SS`, zonder tijdzone. Kent de bron alleen een positie in de opname, dan staat er `+UU:MM:SS` (tijd sinds de start). Zonder tijden is het `null`. |
| `afzender` | tekst of `null` | Wie het zei. `null` bij een systeemregel of een tekst zonder sprekers. |
| `tekst` | tekst | De inhoud. Een bericht over meerdere regels blijft een bericht, met `\n` ertussen. |
| `soort` | tekst, optioneel | `bericht` (standaard), `media` of `systeem`. Een weggelaten bijlage heeft de tekst `[media weggelaten]`, een systeemregel begint met `[systeem]`. |

Voorbeeld:

```json
{
  "bron": "whatsapp",
  "extern_id": "whatsapp-karel-vermeulen:2026-03-14T09:05:00",
  "chat_id": "whatsapp-karel-vermeulen",
  "datum": "2026-03-14",
  "titel": "WhatsApp met Karel Vermeulen (2026-03-14)",
  "deelnemers": ["Sander Dewit", "Karel Vermeulen"],
  "klant_hint": "Karel Vermeulen",
  "berichten": [
    { "tijd": "2026-03-14T09:05:00", "afzender": null, "tekst": "[systeem] Berichten en oproepen zijn end-to-end versleuteld.", "soort": "systeem" },
    { "tijd": "2026-03-14T09:07:00", "afzender": "Karel Vermeulen", "tekst": "Merci! Ik kijk het vanavond na.", "soort": "bericht" }
  ]
}
```

`lib/formaat.mjs` bevat `valideer()`, die een gesprek tegen dit formaat controleert.

## De scripts

Alle scripts nemen `--root <map>` (standaard de huidige map) en werken met Node 18 of nieuwer, zonder extra pakketten.

### whatsapp-export.mjs

```
node modules/gesprekken/bronnen/whatsapp-export.mjs <export.txt|export.zip> [--volgorde dmy|mdy] [--stilte-uren 8] [--klant "Naam"]
```

- Leest Android (`14/03/2026, 09:05 - Naam: tekst`) en iPhone (`[14/03/2026, 09:05:10] Naam: tekst`), met `/`, `-` of `.` in de datum, een jaar van twee of vier cijfers en AM/PM.
- Een `.zip` wordt zonder extra pakketten uitgepakt. Lukt dat niet (wachtwoord, zeer grote zip), dan krijg je de melding om de `.txt` zelf uit te pakken.
- Dag/maand of maand/dag wordt uit de data afgeleid (een dag boven de 12, of de volgorde in de tijd). Is een bestand echt dubbelzinnig, bijvoorbeeld alleen `03/04/2026`, dan schrijft het script niets, stopt met exitcode 3 en vraagt om `--volgorde`.
- De klanthint komt uit de bestandsnaam ("WhatsApp-chat met Karel Vermeulen.txt"), of uit `--klant`.
- Een herexport bevat de hele geschiedenis. Het script onthoudt per chat het laatste tijdstip plus de hashes van die minuut in `references/gesprekken/_state.json` en schrijft alleen wat nieuw is.
- Een stilte langer dan `--stilte-uren` (standaard 8) begint een nieuw gesprek. Een gesprek met alleen media of systeemregels wordt overgeslagen.

### handmatig.mjs

```
node modules/gesprekken/bronnen/handmatig.mjs <bestand.txt|.vtt|.srt> [--klant "Naam"] [--titel "Titel"] [--datum JJJJ-MM-DD] [--deelnemers "Anna, Bram"]
```

Voor een los transcript uit welke tool dan ook. De datum komt uit `--datum`, uit de bestandsnaam of uit de wijzigingsdatum van het bestand. Hetzelfde bestand twee keer importeren levert niets nieuws op.

### fireflies.mjs

```
node modules/gesprekken/bronnen/fireflies.mjs [--sinds JJJJ-MM-DD]
```

Haalt transcripten op via de Fireflies GraphQL-API, vanaf de laatste run. `FIREFLIES_API_KEY` komt uit `.env` of uit je omgeving en wordt nooit geprint. Exitcode 1 zonder sleutel, exitcode 2 bij een fout van Fireflies (bij een HTTP-fout alleen de statuscode).

De query is geschreven zonder live toegang tot Fireflies. Controleer hem bij het eerste gebruik tegen de actuele Fireflies-documentatie.

## Een eigen bron toevoegen

1. Schrijf een script `bronnen/<naam>.mjs` dat per gesprek een object in het formaat hierboven maakt.
2. Schrijf het met `schrijfGesprek(root, gesprek)` uit `lib/formaat.mjs`. Die controleert het formaat en schrijft het bestand veilig weg.
3. Houd bij welke `extern_id`'s je al hebt met `markeerVerwerkt()` en `isVerwerkt()` uit `lib/staat.mjs`.
4. Voeg de bronnaam toe aan `BRONNEN` in `lib/formaat.mjs` en noem het script in `skills/gesprekken/SKILL.md` onder `bijwerken`.
