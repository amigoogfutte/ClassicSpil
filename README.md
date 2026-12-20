# Spil

Samling af egne spil i én app, der virker offline og henter opdateringer selv.

Spil på: https://amigoogfutte.github.io/ClassicSpil/

## Sådan tilføjes et nyt spil
1. Læg spillet i `games/<id>/index.html` og et ikon i `games/<id>/icon.png` (512×512).
2. Tilføj spillet i `games.json`.
3. Spillet skal have et tilbage-link til `../../` og registrere `../../sw.js` med scope `../../`.
4. Kør `python3 build.py` (laver ny `sw.js` og `version.json`) og push.

## Statistik i Home Assistant – hvem spiller, og hvor mange gange

I Spil vælger man på forsiden, hvem der spiller. Hver telefon tæller, hvor mange gange hvert spil startes.
Med integrationen **Spil** i Home Assistant samles tallene fra alle telefoner og tablets ét sted.

1. HACS → ⋮ → **Brugerdefinerede repositories** → tilføj `https://github.com/amigoogfutte/ClassicSpil` som type **Integration**.
2. Installer **Spil** og genstart Home Assistant.
3. Indstillinger → Enheder og tjenester → **Tilføj integration** → *Spil*.
4. Åbn **Spil** i sidemenuen. Send linket derfra til alle, der spiller (eller koden, hvis de allerede har Spil på hjemmeskærmen: ⚙️ → indsæt kode → Forbind).

Tallene ligger i `/config/spil/enheder.json`. Samme navn på flere telefoner tælles som samme spiller.
