# Connectie: chat

## Gangbare opties

- **WhatsApp**, via een geëxporteerd gesprek (.txt) als basis
- **Slack**
- **Microsoft Teams**
- Iets anders (Signal, Telegram, Discord), of geen

## Wat `/onboard` vraagt

- Waar praat je dagelijks met klanten, je team en de buitenwereld buiten de mail?
- Welke gesprekken zijn belangrijk genoeg om je AIOS ze te laten lezen: een teamkanaal, een klantgroep, één gesprek?

## Type koppeling dat doorgaans bestaat

- **WhatsApp:** de betrouwbare, toegestane basis is een export. Je exporteert een gesprek in WhatsApp zelf naar een .txt-bestand en zet het in de module `modules/gesprekken/`, die het naar leesbare bestanden omzet. Je AIOS leest dus een momentopname, geen live feed. Een onofficiële live koppeling via WhatsApp Web valt buiten de voorwaarden van WhatsApp en geeft risico op blokkering van het nummer. Stel ze niet voor en bouw ze niet.
- **Slack:** een Slack-app met OAuth en leesrechten voor de kanalen die je kiest; connectors en MCP-servers bouwen daarop.
- **Microsoft Teams:** Microsoft Graph met OAuth; connectors en MCP-servers bouwen daarop. Voor werk- en schoolaccounts vraagt dit vaak toestemming van een beheerder.

Welke route vandaag het best werkt, zoekt `/onboard` live op.

## Idee voor een veilige leesproef

- WhatsApp: lees de laatste twintig berichten van één geëxporteerd gesprek en vat het onderwerp samen.
- Slack of Teams: lijst de kanalen op waartoe de koppeling toegang heeft, en lees de laatste vijf berichten van één kanaal dat de gebruiker aanwijst.

Geen berichten versturen, geen reacties, geen kanalen aanmaken.

## Aandachtspunten

- Chatgesprekken bevatten persoonsgegevens van derden. Laat enkel een samenvatting zien en bewaar geen volledige exports in `references/`.
- Een export veroudert. Noteer in `connections.md` wanneer hij gemaakt is en wanneer hij ververst moet worden.
