# Connectie: mail

## Gangbare opties

- **Gmail** (Google Workspace of een gewone Google-account)
- **Microsoft 365 of Outlook** (werk- of schoolaccount, of outlook.com)
- **IMAP** (elke andere provider: eigen domein bij een hostingbedrijf, Proton via een bridge, enzovoort)
- Iets anders, of geen

## Wat `/onboard` vraagt

- Welke mailprovider gebruik je voor je werk?
- Heb je één werkadres of meerdere (bv. een algemeen adres en een persoonlijk)? Welke telt voor deze AIOS?
- Wat mag er mettertijd bij: enkel lezen, of ook drafts klaarzetten? Verzenden vraagt altijd een ja per mail.

De agenda volgt meestal uit je mail: een Google-account geeft Google Agenda, Microsoft 365 geeft de Outlook-agenda. Zie [agenda.md](agenda.md).

## Type koppeling dat doorgaans bestaat

- Gmail: een officiële API met OAuth, plus connectors en MCP-servers die erop bouwen.
- Microsoft 365: Microsoft Graph met OAuth, plus connectors en MCP-servers.
- IMAP: een gewone protocolkoppeling met een app-wachtwoord of OAuth, afhankelijk van de provider.

Welke route vandaag het best werkt, zoekt `/onboard` live op.

## Idee voor een veilige leesproef

- Zoek de onderwerpen en afzenders van de laatste vijf mails in de inbox en vat ze samen. Geen volledige inhoud van persoonlijke mails laten zien.
- Of: zoek één mail op een bekend onderwerp en bevestig dat hij gevonden wordt.

Geen mail versturen, geen draft maken, geen labels of mappen aanpassen, niets verwijderen.

## Aandachtspunten

- Mail bevat persoonsgegevens van derden. Vraag alleen de rechten die je nodig hebt en print geen bulkinhoud.
- Een mailkoppeling is vaak de eerste die iemand wil. Begin met lezen; drafts komen pas als de leesproef slaagt en de gebruiker erom vraagt.
