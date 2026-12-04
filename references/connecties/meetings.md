# Connectie: meetings

## Gangbare opties

- **Fireflies**
- **Leexi**
- **Fathom**
- **Microsoft Teams** (opnames en transcripties)
- **Zoom** (opnames en transcripties)
- Iets anders (een notitie-app of een map met transcripties), of geen

## Wat `/onboard` vraagt

- Waar staan je meetingopnames, transcripties of notities?
- Neemt een tool ze automatisch op, of maak je zelf notities?
- Welke gesprekken mogen je AIOS lezen, en welke niet (bv. gesprekken met gevoelige persoonlijke inhoud)?

## Type koppeling dat doorgaans bestaat

- Fireflies, Leexi en Fathom bieden een API of een connector voor transcripties en samenvattingen. Sommige hebben een MCP-server.
- Teams en Zoom bieden via hun API opnames en transcripties, vaak met beheerrechten of een betaald abonnement.
- Zonder tool: een map met tekstbestanden die je AIOS rechtstreeks leest.

Welke route vandaag het best werkt, zoekt `/onboard` live op.

## Idee voor een veilige leesproef

- Haal de titel, datum en deelnemers van de laatste meeting op en lees de samenvatting.
- Of: zoek in de transcripties naar één bekend woord en bevestig dat het juiste gesprek terugkomt.

Geen opnames verwijderen, delen of bewerken en geen bots laten deelnemen aan meetings.

## Aandachtspunten

- Transcripties bevatten gesprekken met anderen. Werk met samenvattingen en bewaar geen volledige transcripties in `references/`.
- Wat in meetings beslist werd, hoort daarna in `decisions/log.md` of de takenlijst; het transcript is bronmateriaal, geen archief van beslissingen.
