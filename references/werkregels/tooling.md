# Werkregels: tooling, shell en encoding

Het waarom en de valkuilen achter de toolingregels uit `CLAUDE.md`. Vuurt een van deze triggers, lees dit bestand dan volledig. De hook `shell-guard` verwijst hiernaar als hij een heredoc weigert.

| Trigger | Sectie |
|---|---|
| Een bestand aanmaken of wegschrijven | Bestand aanmaken met de Write-tool |
| Een proces stoppen | Processen stoppen op PID |
| Een git worktree opruimen | Git worktree opruimen |
| Tekst met accenten inspecteren of JSON uit een commando lezen op Windows | Accenten en encoding op Windows |

## Bestand aanmaken met de Write-tool

**Gebruik de Write-tool, nooit een bash-heredoc.** Een heredoc laat de shell los op je inhoud: `$`, backticks, quotes en backslashes worden geïnterpreteerd of stil weggeknipt, en je merkt het pas als het bestand niet werkt. Schrijf je een SVG-pad, een base64-blok of een andere lange string weg, controleer daarna de bytelengte van het bestand tegen de bron. Klopt die niet, is er onderweg iets gesneuveld.

Dit geldt ook voor JSON-invoer voor een commandoregeltool: schrijf het bestand met de Write-tool en geef het mee als bestandsargument. Controleer bij twijfel eerst de JSON zelf (`node -e "JSON.parse(require('fs').readFileSync('f.json','utf8'))"`) voor je de tool de schuld geeft.

## Processen stoppen op PID

**Stop enkel een proces dat je zelf startte, op zijn PID, nooit op naam of patroon.** Dus `taskkill //PID <pid> //F` of `kill <pid>`, en niet `taskkill //IM python.exe`, `pkill node` of `Stop-Process -Name`. Op een machine waar parallelle agents, MCP-servers (Python en Node) en lokale tools onder dezelfde naam draaien, gaan die allemaal mee onderuit.

- Noteer de PID op het moment dat je het proces start.
- Zoek je de PID van iets wat een poort bezet, gebruik dan de poort: `netstat -ano | findstr :<poort>`.
- Stop nooit een proces dat mogelijk bij een lopende test van de gebruiker hoort. Kijk eerst welke het zijn.
- Langlopende processen (dev-servers) start je losgekoppeld, niet in een toolaanroep met timeout, en je verifieert met `curl` dat ze luisteren voor je zegt dat de gebruiker kan beginnen.

## Git worktree opruimen

**Draai `git status --ignored` in de worktree voor je `git worktree remove --force` doet.** `--force` gooit ook genegeerde bestanden weg, en precies daar staan seedscripts, `.env`-bestanden en lokale testdata. Kopieer wat je nog nodig hebt naar de hoofdmap en verwijder de worktree pas dan.

## Accenten en encoding op Windows

**Stuur nooit uitvoer van een commando via stdin naar Python, zoals `curl ... | python -c "import json,sys; json.load(sys.stdin)"`.** Python leest stdin in de console-codepagina (cp1252), dus UTF-8 komt er als mojibake uit: `Café` wordt `CafÃ©`. Gebruik `node` met `fetch`, of schrijf de uitvoer naar een bestand en lees dat in Python met een expliciete `encoding="utf-8"`.

**Diagnosticeer nooit een encodingfout met een instrument dat zelf de encoding verknoeit.** Anders schrijf je een reparatie voor een bug die niet bestond. Controleer de bytes van het bestand zelf, of lees het met een tool die UTF-8 expliciet vraagt.
