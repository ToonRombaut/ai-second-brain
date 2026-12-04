# Auditgeschiedenis

Lees dit bij het begin van elke AIOS-audit. De gedateerde rapporten zijn de duurzame geschiedenis; elk nieuw rapport draagt het bevindingenregister verder. Houd geen aparte, bewerkbare scoredatabase bij en steun niet op dit gesprek. Een rapport wegschrijven plant geen volgende audit en herstelt niets.

## 1. Vorig bewijs kiezen

1. `audits/` kan meer bevatten dan AIOS-audits, bijvoorbeeld `os-audit-*.md` van `/os-audit` of losse rapporten. Die zijn geen AIOS-basis. Kijk eerst naar bestandsnamen en frontmatter, niet naar de volledige inhoud van elk rapport.
2. Een AIOS-rapport van deze skill heeft frontmatter met `audit_kind: aios` en `rubric_version: 2`. Rapporten zonder die frontmatter (bijvoorbeeld van een eerdere versie van deze skill) zijn **legacy**: benoem ze zo, lees hun kop en scope als je ze nodig hebt, en verzin nooit scores, ID's of datums uit geheugen. Pas historische bestanden nooit aan het nieuwe formaat aan.
3. Lees het register van het laatste toepasselijke rapport, plus het laatste volledige vergelijkbare rapport als dat een ander is. Hoogstens twee volledige rapporten om te beginnen. Ga enkel verder terug voor een onopgeloste identiteit of bewijsvraag. Sluit voorbeeld- en testrapporten uit. Liepen er runs parallel, bekijk ze allebei, zodat de open bevindingen van één tak niet verdwijnen.
4. Vergelijk scores enkel bij hetzelfde project, dezelfde rubric en een materieel gelijke scope: domeinen, workflows en zoekproeven. Andere ankers, een smallere of bredere steekproef en gedeeltelijke rapporten geven geen eenvoudige scoredelta. Vergelijken op bevindingniveau kan wel waar doel en check overeenkomen.
5. Noteer de link naar het vorige rapport en apart de scorebasis, als die er is. Geen bruikbaar bewaard rapport betekent **eerste vastgelegde basismeting**. Een audit die nooit bewaard werd, telt niet als vers bewijs.

## 2. Identiteit en status van bevindingen

Elke nieuwe onderliggende bevinding krijgt een stabiel ID, `AIOS-<run-id>-01`, `-02`, enzovoort. Op latere runs behoud je het oorspronkelijke ID; je koppelt op getroffen route of workflow, omgeving en faalwijze. Een geverifieerde hernoeming of verhuizing noteer je, je maakt er geen nieuwe bevinding van. Is de identiteit twijfelachtig, leg dat uit voor je samenvoegt. Klasse (defect, verificatiegat, verbeterkans, bewust verschil), zekerheid van het bewijs en status zijn drie aparte velden.

Draag het **volledige** register van het vorige rapport mee, ook onopgeloste bevindingen buiten de steekproef van vandaag, en compacte regels voor wat eerder gesloten werd. Behoud de oorspronkelijke datum "eerst gezien" en "laatst geverifieerd". Een bevinding die niet bij de drie top-acties staat, is daarmee niet gesloten. Statussen:

| Status | Vereist bewijs |
|---|---|
| nieuw | Voor het eerst gezien in deze geschiedenis. Zeg "nieuw vastgesteld", niet "nieuw ontstaan", tenzij eerder bewijs dat laatste bewijst. |
| nog open | Opnieuw gecontroleerd en het defect of verificatiegat blijft, of een verbeterkans staat bewijsbaar nog open. |
| opgelost | De oorspronkelijke afvinkcheck slaagt met actueel bewijs. Een voorgestelde wijziging, een nieuwe datum, een geïnstalleerde kopie of een zelfgerapporteerd succes volstaat niet. |
| heropend | Eerder opgelost; dezelfde fout is opnieuw bewezen. Behoud het ID en verwijs naar de eerdere sluiting. |
| niet opnieuw gecontroleerd | Niet gedekt, niet bereikbaar of onvoldoende bewijs vandaag. Behoud de laatst geverifieerde staat; suggereer nooit dat het opgelost of opnieuw kapot is. |
| vervallen | Bewijsbaar veranderde eisen, een opgeheven workflow of een andere scopewijziging. Leg uit waarom; dit is geen herstelling. |

Een eerder opgeloste bevinding die je vandaag niet controleerde, is `niet opnieuw gecontroleerd` met laatste staat `opgelost`, geen heropend defect. Blijkt een vermoed defect onterecht of bewust, noteer de correctie en het bewijs in het nieuwe rapport; noem het geen herstelling en wis de oude vaststelling niet.

Per bevinding: ID, klasse, getroffen doel en omgeving, eerst gezien, vorige status, huidige status, laatst geverifieerd (datum en staat), bewijs, afvinkcheck. De huidige staat geldt voor deze run, niet gegarandeerd tussen twee audits.

## 3. Vooruitgang eerlijk uitleggen

Gebruik een compacte overgangstabel en een kort verhaal:

| ID | Vorige staat | Deze run | Bewijs of praktisch verschil | Volgende check |
|---|---|---|---|---|
| Bestaand stabiel ID | Vorige vastgelegde staat | Eén status hierboven | Actueel bewijs, of waarom niet opnieuw gecontroleerd | De oorspronkelijke afvinkcheck of een verantwoorde bijstelling |

- Scheid **echte herstellingen**, **nieuw geverifieerd bewijs**, **regressies** en **veranderde scope of rubric**. Meer logs kunnen meer punten rechtvaardigen zonder dat het systeem beter werd; een nieuw ontdekt defect kan de score drukken zonder recente regressie.
- Bij een geldige scorevergelijking: laat vorige en huidige vier subtotalen, ruwe sommen, plafonds en eindscores zien, en welk criteriumbewijs veranderde. Anders zeg je **scores niet rechtstreeks vergelijkbaar** en waarom; geen misleidende delta of trend.
- Tel unieke bevindingen per status, met hoeveel opnieuw gecontroleerd en hoeveel enkel meegedragen. `vervallen` en gecorrigeerde classificaties staan apart van echte herstellingen. Claim geen verbetering enkel omdat de score steeg of het aantal open bevindingen daalde.
- Prioriteer de volgende checks op impact voor de gebruiker, inclusief belangrijke onopgeloste oude bevindingen. Draai geen betaalde workflows, stuur geen alarmen en herstel niets om een `opgelost` te verdienen.

## 4. Elke run veilig wegschrijven

1. Gebruik [templates/report.md](templates/report.md). Neem de tijd en de run-ID zoals in stap 1 van `SKILL.md`. Bestandsnaam: `audits/audit-YYYY-MM-DD-HHMMSS-<suffix>.md`, in de tijdzone van de gebruiker. Tijdstempels in de frontmatter als ISO-8601 met offset (bv. `2026-09-27T16:11:36+02:00`), plus het exacte doorgelichte rootpad.
2. Vul elke verplichte sectie met echt bewijs, of met een expliciete uitleg "niet gecontroleerd" of "gedeeltelijk". Houd de volledige scoreberekening, het register, de links naar vorige rapporten, de vergelijkingsgrenzen en de afvinkchecks. Geen sjabloontekst of verzonnen resultaten laten staan.
3. Maak het bestand zonder iets te overschrijven: controleer eerst met Glob dat het pad niet bestaat, en kies anders een nieuwe suffix. Vervang nooit stil een eerdere run van dezelfde dag. Herschrijf geen historisch rapport als een latere run iets oplost; het latere rapport documenteert de overgang.
4. Lees het bewaarde rapport terug. Controleer frontmatter, links naar vorige rapporten, de rekensom, ID's en statussen, redactie van geheimen, en dat de inhoud overeenkomt met wat je rapporteert. Relatieve links lossen op vanuit `audits/`. Link het absolute pad in de chat, met een korte samenvatting van de vooruitgang.
5. Stopt de audit vroeg, bewaar dan het geziene bewijs met `report_status: partial`, onbeschikbare scores op `null`, de redenen, en de niet-gecontroleerde bevindingen meegedragen. Een gedeeltelijke run is geen basis voor een volledige score.
6. Kan er niet geschreven worden, zeg dan **rapport niet bewaard**, geef het rapport in de chat en benoem de blokkade. Geen logdump met geheimen, niet stil ergens anders opslaan, niet beweren dat de geschiedenis bijgewerkt is. Zei de gebruiker uitdrukkelijk dat het niet moet, zeg **niet bewaard op jouw vraag**.

De werkruimte blijft ongewijzigd buiten het nieuwe rapport (en eventuele tussenbestanden in `tmp/`). Geen auditregel in memory, geen entry in `decisions/log.md` per audit, geen automatische aanpassing van `CLAUDE.md`. Bestaande rapporten zijn bewijs op een moment, nooit de actuele waarheid.

## IJkgevallen

- Eerste run: één echt rapport bewaard; geen verzonnen basis, scoredelta of opgeloste bevinding.
- Tweede run: het eerste rapport blijft ongewijzigd; ID's lopen door; `opgelost` enkel met slagend bewijs.
- Runs in dezelfde seconde of parallel: verschillende bestandsnamen; geen van beide vervangt de andere.
- Kleinere scope: weggelaten oude bevindingen blijven zichtbaar als `niet opnieuw gecontroleerd`; niets sluit vanzelf.
- Scope- of rubricwijziging: overgangen per bevinding mogen, een verbetering van de totaalscore claim je niet.
- Een opgeloste bevinding faalt opnieuw: `heropend` met het oorspronkelijke ID en actueel bewijs.
- Schrijffout of uitdrukkelijk niet bewaren: geen valse bevestiging.
- Gedeeltelijk rapport of testrapport: nooit een basis voor een volledige score.
