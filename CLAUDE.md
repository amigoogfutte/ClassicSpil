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
