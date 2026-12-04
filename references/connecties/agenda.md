# Connectie: agenda

## Gangbare opties

- **Google Agenda** (volgt uit een Google-account)
- **Outlook-agenda** (volgt uit Microsoft 365 of Outlook)
- **Een agenda-link** (een geheime iCal-link die elke agendatool kan exporteren; enkel lezen)
- Iets anders, of geen

## Wat `/onboard` vraagt

De agenda wordt meestal afgeleid uit het mailantwoord: Gmail geeft Google Agenda, Microsoft 365 geeft de Outlook-agenda. Bevestig dat in plaats van het te vragen. Vraag alleen verder als je werk- en privéagenda gescheiden zijn: welke telt?

## Type koppeling dat doorgaans bestaat

- Google Agenda: een officiële API met OAuth, plus connectors en MCP-servers.
- Outlook-agenda: Microsoft Graph met OAuth, plus connectors en MCP-servers.
- iCal-link: een URL die je agenda leest zonder inloggen. Eenvoudig en alleen-lezen, maar de link is een geheim: bewaar hem in `.env`.

Welke route vandaag het best werkt, zoekt `/onboard` live op.

## Idee voor een veilige leesproef

- Haal de afspraken van morgen op (titel, tijd) en vat ze samen.
- Of: tel de afspraken van de komende week en noem de eerste drie.

Geen afspraken aanmaken, wijzigen of verwijderen en geen uitnodigingen versturen.

## Aandachtspunten

- Afspraken bevatten namen en soms gevoelige titels. Laat in de samenvatting weg wat niet nodig is.
- Een agenda is de snelste route naar een goed antwoord op "waar focus ik deze week op?".
