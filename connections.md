# Connections

Register van elk systeem dat je AIOS kan bereiken. `/onboard` vult het in uit je antwoorden op vraag 4 tot 7 en zet precies één rij op "gekoppeld, leesproef geslaagd" na een echte lezende proef. Daarna werk je het zelf bij, telkens als je iets koppelt of opnieuw controleert. `/audit` leest dit bestand om te zien welke domeinen bereikbaar zijn en hoe vers dat bewijs is.

| Domein | Tool | Koppeling | Status | Leesproef | Laatst gecontroleerd |
|---|---|---|---|---|---|
| Omzet | _in te vullen door /onboard_ | | gevraagd, niet gekoppeld | | |
| Mail | _in te vullen door /onboard_ | | gevraagd, niet gekoppeld | | |
| Agenda | _in te vullen door /onboard_ | | gevraagd, niet gekoppeld | | |
| Chat | _in te vullen door /onboard_ | | gevraagd, niet gekoppeld | | |
| Taken | _in te vullen door /onboard_ | | gevraagd, niet gekoppeld | | |
| Meetings | _in te vullen door /onboard_ | | gevraagd, niet gekoppeld | | |
| Documenten | _in te vullen door /onboard_ | | gevraagd, niet gekoppeld | | |

## Hoe je dit bestand leest

- **Koppeling**: het type route (MCP-server, connector, API met sleutel in `.env`, export, lokale map).
- **Status**: `gevraagd, niet gekoppeld` of `gekoppeld, leesproef geslaagd`. Een koppeling zonder geslaagde leesproef is niet gekoppeld.
- **Leesproef**: wat je las om het te bewijzen (bv. "afspraken van morgen opgehaald").
- **Laatst gecontroleerd**: de datum van de laatste geslaagde proef. Een datum zonder proef telt niet.
- Een domein dat je niet nodig hebt, krijgt "geen" met een reden in de kolom Koppeling.

Een sleutel staat nooit in dit bestand. Hij staat in `.env`; hier staat hooguit de naam van de variabele.

Zodra een koppeling werkt, bewaar je eindpunten, authenticatie en veelgebruikte vragen in `references/<tool>-api.md` en zet je een rij in `references/INDEX.md`.

## Voor later

Koppelingen die twee keer mislukten of die je bewust uitstelde, met waar het vastliep en wat je kunt proberen.

- _Nog niets._
