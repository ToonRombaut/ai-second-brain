# Connecties: catalogus per domein

Elk domein waarmee je AIOS informatie kan ophalen heeft hier één bestand. Het bestand is een keuzelijst en een geheugensteun, geen installatiehandleiding.

| Domein | Bestand | Gangbare opties |
|---|---|---|
| Omzet en facturen | [omzet.md](omzet.md) | Billit, Teamleader, Exact Online, Yuki, Odoo, Stripe, export |
| Mail | [mail.md](mail.md) | Gmail, Microsoft 365 of Outlook, IMAP |
| Agenda | [agenda.md](agenda.md) | volgt uit de mail, of een agenda-link |
| Chat | [chat.md](chat.md) | WhatsApp via export, Slack, Teams |
| Taken | [taken.md](taken.md) | Asana, Trello, Notion, Todoist, Planner, geen |
| Meetings | [meetings.md](meetings.md) | Fireflies, Leexi, Fathom, Teams, Zoom |
| Documenten | [documenten.md](documenten.md) | Google Drive, OneDrive of SharePoint, lokale map |

## Wat in elk bestand staat

- **De gangbare opties** voor dat domein.
- **Wat `/onboard` vraagt**: welke tool de gebruiker gebruikt, en wat je nog moet weten.
- **Het type koppeling** dat doorgaans bestaat (officiële API, connector, MCP-server, export). Welke exact beschikbaar is, verandert vaak.
- **Een idee voor een veilige leesproef**: een lezende actie die bewijst dat de koppeling werkt, zonder iets te sturen, te wijzigen of te verwijderen.

## Wat er bewust niet in staat

Geen vaste setupstappen. Die veranderen te snel om in een bestand te blijven kloppen. `/onboard` zoekt de actuele, officiële route live op (de documentatie van de leverancier en die van Claude Code), begeleidt je er stap voor stap doorheen en noteert de bron.

## Regels die voor elke koppeling gelden

- **Niets vooraf geïnstalleerd.** Je kiest wat je koppelt; er zit geen MCP-server in de kit.
- **Eerst lezen.** Een koppeling telt pas als gekoppeld na een geslaagde, lezende proef. Zet de status in [connections.md](../../connections.md) pas dan op "gekoppeld, leesproef geslaagd".
- **Sleutels nooit in de chat.** Alleen in `.env` (staat in `.gitignore`). Inloggen via je browser doe je zelf.
- **Zo weinig rechten als kan.** Vraag waar mogelijk een alleen-lezen toegang. Schrijfrechten (mails versturen, taken aanmaken) komen later en met een ja per actie.
- **Twee mislukte pogingen op dezelfde route: stoppen**, noteren onder "Voor later" in `connections.md` en verdergaan met iets anders.
- **Eén gids per gekoppelde tool.** Zodra een koppeling werkt, bewaar je eindpunten, authenticatie en veelgebruikte vragen in `references/<tool>-api.md` en zet je een rij in [INDEX.md](../INDEX.md). Dan hoeft niemand het opnieuw uit te zoeken.
