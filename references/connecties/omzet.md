# Connectie: omzet en facturen

## Gangbare opties

- **Billit** (facturatie en boekhouding, ook Peppol)
- **Teamleader**
- **Exact Online**
- **Yuki**
- **Odoo**
- **Stripe** (betalingen en abonnementen)
- **Export**: een CSV of Excel uit je boekhouding of facturatiepakket, periodiek ververst
- Iets anders (bv. een spreadsheet), of geen

## Wat `/onboard` vraagt

- Waar komt je omzet binnen (facturen, betalingen, abonnementen) en waar houd je dat bij?
- Zijn er meerdere plekken, bv. facturen in het ene pakket en online betalingen in een ander? Welke is de bron van waarheid voor omzet?
- Welke cijfers wil je kunnen opvragen: openstaande facturen, omzet per maand, terugkerende omzet?

## Type koppeling dat doorgaans bestaat

- De meeste pakketten hebben een officiële API met een sleutel of OAuth. Voor sommige bestaan connectors of MCP-servers.
- Stripe heeft een uitgebreide API met beperkte sleutels (alleen-lezen is mogelijk).
- Een **export** is een volwaardige koppeling als hij vers genoeg is: een periodieke dump die je AIOS leest. Noteer dan in `connections.md` wanneer hij ververst moet worden.

Welke route vandaag het best werkt, zoekt `/onboard` live op.

## Idee voor een veilige leesproef

- Vraag de datum en het bedrag-totaal van de laatste uitgaande factuur op, zonder klantnamen te dumpen.
- Of: tel de openstaande facturen en noem de oudste vervaldatum.
- Of: lees de kop en de laatste rij van de export en controleer dat de datum recent is.

Geen facturen aanmaken, versturen, boeken of betalen.

## Aandachtspunten

- Gebruik een sleutel met alleen-leesrechten als het pakket dat toelaat.
- Omzet en cashstand zijn levende getallen: ze horen niet in `CLAUDE.md` of memory, maar als verwijzing naar de bron.
- Facturen bevatten klantgegevens. Vat samen, dump niet.
