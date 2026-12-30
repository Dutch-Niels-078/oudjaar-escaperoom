# De Gestolen Middernacht
Escaperoom voor oudejaarsavond (2 t/m 99 jaar), met meerdere telefoons.

## Aan de slag
1. Het spel gebruikt het Supabase-project van Kermisflipper.
2. SQL Editor: plak `supabase/schema.sql` en druk op Run.
3. GitHub: Settings > Pages > Deploy from branch `main` / root.
4. Open de Pages-link en start een spel. URL en key staan al in `config.js` (project van Kermisflipper).
5. Deel de uitnodiging met de andere telefoons.

Zonder Supabase uitproberen: knop "Oefenen op dit apparaat".

## Versies
- v0.1 MVP: lobby, spelcode, meerdere spelers (ook op één telefoon), eerste kamer met slot.
- v0.2: spelers leveren vooraf zelf input aan; kamer "Het Familiegeheim" (wie zei dat?).
- v0.3: rekenbunker (eigen sommen per speler), nieuwsstudio met nieuws van 2026, finale met doe-opdrachten.
- v1.0: timer van 45 minuten, hints, voorlezen, geluid, QR-uitnodiging, confetti, prijzen en aftellen naar 2027.

- v1.1: betere beveiliging. Tabellen afgeschermd, alleen vier databasefuncties, langere spelcode.

## Beveiliging
- De tabellen zijn niet via de API te lezen of te wijzigen.
- Wie de spelcode heeft, kan het spel zien, meedoen en het verder zetten. Deel de link dus alleen met je gasten.
- Gebruik je een bestaand project, dan geeft de publishable key in de link ook toegang tot wat dat project zelf openzet voor anonieme bezoekers.

## Voor de spelleider
- Start als iedereen is aangemeld; dat mag ook dagen van tevoren (link delen, iedereen vult zijn input in).
- Ukkies spelen op de telefoon van een volwassene: "+ Nog een speler op deze telefoon".
- Houd dezelfde telefoon en browser aan; alleen die heeft de spelleiderknoppen.
- Vastgelopen? "Sla deze kamer over".

## Bronnen van de nieuwsvragen
Nieuws van 2026 uit o.a. NOS, Sporza en NPR (niet letterlijk uit Jeugdjournaal-uitzendingen).
