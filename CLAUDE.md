# Spil

Samling af egne spil i én app, der virker offline og henter opdateringer selv.

Spil på: https://amigoogfutte.github.io/ClassicSpil/

## Sådan tilføjes et nyt spil
1. Læg spillet i `games/<id>/index.html` og et ikon i `games/<id>/icon.png` (512×512).
2. Tilføj spillet i `games.json`.
3. Spillet skal have et tilbage-link til `../../` og registrere `../../sw.js` med scope `../../`.
4. Kør `python3 build.py` (laver ny `sw.js` og `version.json`) og push.
