# Connectie: documenten

## Gangbare opties

- **Google Drive** (Docs, Sheets, bestanden)
- **OneDrive of SharePoint** (Word, Excel, bestanden)
- **Lokale map** op je eigen computer
- Iets anders (Dropbox, Notion), of geen

## Wat `/onboard` vraagt

- Waar staan je belangrijke documenten: offertes, contracten, handleidingen, werkdocumenten?
- Is er één hoofdmap of verspreid over meerdere plekken?
- Welke mappen mogen je AIOS lezen, en welke zeker niet (bv. personeelsdossiers, boekhouding)?

## Type koppeling dat doorgaans bestaat

- Google Drive: een officiële API met OAuth, plus connectors en MCP-servers.
- OneDrive en SharePoint: Microsoft Graph met OAuth, plus connectors en MCP-servers. Voor werkaccounts vraagt dit soms toestemming van een beheerder.
- Lokale map: geen koppeling nodig. Je AIOS leest bestanden rechtstreeks, en dat is vaak de meest betrouwbare start.

Welke route vandaag het best werkt, zoekt `/onboard` live op.

## Idee voor een veilige leesproef

- Lijst de bestandsnamen en wijzigingsdatums van één map op die de gebruiker aanwijst.
- Of: open één document dat de gebruiker kent en geef de eerste alinea terug.

Geen bestanden aanmaken, bewerken, verplaatsen, delen of verwijderen.

## Aandachtspunten

- Beperk de toegang tot de mappen die nodig zijn in plaats van de hele opslag.
- Een document is een bron, geen kopie: laat het staan waar het staat en verwijs ernaar vanuit `references/INDEX.md`.
