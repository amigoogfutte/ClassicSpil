# Spil

Samling af egne spil i én app, der virker offline og henter opdateringer selv.

Spil på: https://amigoogfutte.github.io/ClassicSpil/

## Sådan tilføjes et nyt spil
1. Læg spillet i `games/<id>/index.html` og et ikon i `games/<id>/icon.png` (512×512).
2. Tilføj spillet i `games.json`.
3. Spillet skal have et tilbage-link til `../../` (`<a id="home" href="../../">`) og registrere `../../sw.js` med scope `../../`.
4. Kør `python3 build.py` (sætter luk-knappen ind, laver ny `sw.js` og `version.json`) og push.

## Luk-knappen
Alle spil skal have en luk-knap, der spørger "Er du sikker?". Den ligger ét sted, i `luk.js`, og `build.py` sætter den selv ind i alle spil.
- Det gamle tilbage-link bliver usynligt og holder pladsen. Ligger `#home` frit (`position:fixed`), kommer knappen øverst til højre (76 px bred), ellers øverst til venstre (40 px). Læg ikke andet de steder.
- Mens der spørges, holder spillet pause: `requestAnimationFrame`, `performance.now()`, `setTimeout`, `setInterval` og lyd står stille. Brug derfor `performance.now()` og ikke `Date.now()` til tid i spillet.
- Et spil kan sætte `window.LUK={pause:()=>false, tekst:()=>'…', foer:()=>{…}}`, fx når man spiller sammen over nettet (se `games/falskhoene/spil.js`).

## Statistik i Home Assistant – hvem spiller, og hvor mange gange

I Spil vælger man på forsiden, hvem der spiller. Hver telefon tæller, hvor mange gange hvert spil startes.
Med integrationen **Spil** i Home Assistant samles tallene fra alle telefoner og tablets ét sted.

1. HACS → ⋮ → **Brugerdefinerede repositories** → tilføj `https://github.com/amigoogfutte/ClassicSpil` som type **Integration**.
2. Installer **Spil** og genstart Home Assistant.
3. Indstillinger → Enheder og tjenester → **Tilføj integration** → *Spil*.
4. Åbn **Spil** i sidemenuen. Send linket derfra til alle, der spiller (eller koden, hvis de allerede har Spil på hjemmeskærmen: ⚙️ → indsæt kode → Forbind).

Tallene ligger i `/config/spil/enheder.json`. Samme navn på flere telefoner tælles som samme spiller.

## Spil sammen med kode

Integrationen **Spil** har også et relæ, så telefoner kan spille mod hinanden (`custom_components/spil/rum.py`, WebSocket på `/api/spil/rum/<nøgle>`).
Den, der opretter et spil, får en kode på 5 bogstaver og er vært: hans telefon regner spillet ud, og relæet sender kun beskeder videre. Intet gemmes.
Relæet er ikke bundet til ét spil – et nyt spil sender blot sit eget `spil`-navn, når det opretter et rum. Falsk Høne (`games/falskhoene/net.js`) er det første, der bruger det.
