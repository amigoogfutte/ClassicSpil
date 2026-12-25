// Tegner kort og ryttere som SVG.
(function (rod) {
'use strict';
const FORM = [
  'M10 1a4.3 4.3 0 0 1 3.4 6.9a4.4 4.4 0 1 1-2.5 6.3C11 16.5 11.8 18 13.3 19H6.7C8.2 18 9 16.5 9.1 14.2a4.4 4.4 0 1 1-2.5-6.3A4.3 4.3 0 0 1 10 1Z',
  'M10 .8C12 4.5 14.5 7.5 17.3 10C14.5 12.5 12 15.5 10 19.2C8 15.5 5.5 12.5 2.7 10C5.5 7.5 8 4.5 10 .8Z',
  'M10 18.6C3 12.4 1 9 1 6C1 3.2 3 1.5 5.4 1.5C7.5 1.5 9.2 2.8 10 4.6C10.8 2.8 12.5 1.5 14.6 1.5C17 1.5 19 3.2 19 6C19 9 17 12.4 10 18.6Z',
  'M10 1C11.5 4.5 18.8 8 18.8 12.4C18.8 14.9 17 16.2 15 16.2C13.2 16.2 11.8 15.2 11 14C11.1 16.3 11.8 17.9 13.2 19H6.8C8.2 17.9 8.9 16.3 9 14C8.2 15.2 6.8 16.2 5 16.2C3 16.2 1.2 14.9 1.2 12.4C1.2 8 8.5 4.5 10 1Z'];
const FNAVN = ['klør', 'ruder', 'hjerter', 'spar'], VNAVN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'knægt', 'dame', 'konge', 'es'], TEGN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K', 'A'];
const navn = c => FNAVN[c / 13 | 0] + ' ' + VNAVN[c % 13];
const sym = (f, x, y, s, vend) => `<path d="${FORM[f]}" fill="currentColor" transform="translate(${x} ${y})${vend ? ' rotate(180)' : ''} scale(${s / 20}) translate(-10 -10)"/>`;
const V = 26.5, M = 35, H = 43.5;
const PRIK = { 0: [[M, 18], [M, 82]], 1: [[M, 18], [M, 50], [M, 82]], 2: [[V, 18], [H, 18], [V, 82], [H, 82]], 3: [[V, 18], [H, 18], [M, 50], [V, 82], [H, 82]], 4: [[V, 18], [H, 18], [V, 50], [H, 50], [V, 82], [H, 82]],
  5: [[V, 18], [H, 18], [M, 34], [V, 50], [H, 50], [V, 82], [H, 82]], 6: [[V, 18], [H, 18], [M, 34], [V, 50], [H, 50], [M, 66], [V, 82], [H, 82]],
  7: [[V, 18], [H, 18], [V, 39.3], [H, 39.3], [M, 50], [V, 60.7], [H, 60.7], [V, 82], [H, 82]], 8: [[V, 18], [H, 18], [M, 28.6], [V, 39.3], [H, 39.3], [V, 60.7], [H, 60.7], [M, 71.4], [V, 82], [H, 82]] };
// Billedkortene er cykelfolk: kongen med laurbærkrans, damen med blomster, knægten med kasket.
function figur(v, f) {
  const roed = f === 1 || f === 2, A = roed ? '#c4231b' : '#1d3346', B = roed ? '#1d3346' : '#3e86c6', G = '#f0b91c', S = '#f1c9a2', S2 = '#d9a27a';
  const krop = `<path d="M19 50V43Q20 36 29 34L35 38L41 34Q50 36 51 43V50Z" fill="${A}"/><path d="M19 44.5H51V48H19Z" fill="${G}"/><path d="M31.5 28H38.5V35L35 38.5L31.5 35Z" fill="${S2}"/>`;
  const hoved = `<ellipse cx="35" cy="24.5" rx="6.6" ry="7.6" fill="${S}"/><circle cx="32.4" cy="24" r=".95" fill="#16222c"/><circle cx="37.6" cy="24" r=".95" fill="#16222c"/>`;
  if (v === 11) return krop + hoved + `<path d="M28.3 25Q28.5 36.5 35 36.5Q41.500 36.500 41.700 25Q40.500 28.600 37.500 28.200Q35 27.200 32.500 28.200Q29.500 28.600 28.300 25Z" fill="#6b4a2c"/><path d="M33.2 30.400Q35 31.600 36.800 30.400" stroke="${S}" stroke-width="1.100" fill="none" stroke-linecap="round"/><path d="M27.500 19.500L26.300 11.500L31 15.200L35 10.200L39 15.200L43.700 11.500L42.500 19.500Z" fill="${G}" stroke="#8a6400" stroke-width=".7" stroke-linejoin="round"/><circle cx="35" cy="17" r="1.300" fill="${A}"/>`;
  if (v === 10) return `<path d="M26.500 24Q25.500 13 35 13Q44.500 13 43.500 24Q43 33 47 36H23Q27 33 26.500 24Z" fill="${roed ? '#d99a2b' : '#4a2f22'}"/>` + krop + hoved + `<path d="M28.300 23Q29 16.500 35 17Q41 16.500 41.700 23Q42 14.500 35 14.500Q28 14.500 28.300 23Z" fill="${roed ? '#d99a2b' : '#4a2f22'}"/><path d="M33 28.900Q35 30.400 37 28.900" stroke="#b3271e" stroke-width="1.400" fill="none" stroke-linecap="round"/><path d="M29.500 15.800Q35 10.500 40.500 15.800L39.700 17.300Q35 13.800 30.300 17.300Z" fill="${G}"/><g transform="translate(45.500 39)"><path d="M0 0L-1.500 7" stroke="#2f7a4d" stroke-width="1.300"/><circle r="3.300" fill="#fff"/><circle r="1.300" fill="${G}"/><circle cx="-4" cy="2.500" r="2.300" fill="${B}"/></g>`;
  return krop + `<path d="M27.800 24Q27 31 30 32L29.500 22ZM42.200 24Q43 31 40 32L40.500 22Z" fill="#7a4a22"/>` + hoved + `<path d="M31.500 28.300Q33.500 26.900 35 28.200Q36.500 26.900 38.500 28.300Q36.500 29.700 35 28.900Q33.500 29.700 31.500 28.300Z" fill="#7a4a22"/><path d="M27.600 20.500Q27.300 12.500 35 12.300Q42.700 12.500 42.400 20.500Q35 17.600 27.600 20.500Z" fill="${B}"/><path d="M33.600 12.400H36.400V18.700H33.600Z" fill="${G}"/><path d="M28.600 20.200Q35 15.600 41.400 20.200Q35 18.400 28.600 20.200Z" fill="#fff"/>`;
}
function kort(c) {
  const f = c / 13 | 0, v = c % 13; let m = '';
  const hj = `<text x="9.500" y="21.500" text-anchor="middle" font-size="24" font-weight="800" ${v === 8 ? 'textLength="17" lengthAdjust="spacingAndGlyphs"' : ''} fill="currentColor">${TEGN[v]}</text>${sym(f, 9.5, 32, 13.5)}`;
  if (v === 12) m = sym(f, 35, 50, 36);
  else if (v > 8) m = `<rect x="19" y="8" width="32" height="84" rx="2" fill="#f4ead3"/><g>${figur(v, f)}</g><g transform="rotate(180 35 50)">${figur(v, f)}</g><rect x="19" y="8" width="32" height="84" rx="2" fill="none" stroke="currentColor" stroke-width=".8"/>`;
  else m = PRIK[v].map(([x, y]) => sym(f, x, y, 11, y > 50.5)).join('');
  return `<svg viewBox="0 0 70 100" font-family="Rytter,Arial Narrow,sans-serif">${m}${hj}<g transform="rotate(180 35 50)">${hj}</g></svg>`;
}
const BAG = `<svg viewBox="0 0 70 100"><g fill="none" stroke="#e2b87e"><rect x="12" y="14" width="46" height="72" rx="23" stroke-width="7"/><rect x="21" y="23" width="28" height="54" rx="14" stroke="#7fb2de" stroke-width="2"/></g></svg>`;
function rytter(col) {
  const m = '#22303a';
  return `<svg class="cyk" viewBox="0 -3 60 46" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="32" r="9.500" stroke="${m}" stroke-width="2.200" fill="#f4f1e8"/><circle class="eg" cx="13" cy="32" r="5" stroke="${col}" stroke-width="3" stroke-dasharray="5.200 5.270"/><circle cx="47" cy="32" r="9.500" stroke="${m}" stroke-width="2.200" fill="rgba(244,241,232,.55)"/><circle class="eg" cx="47" cy="32" r="5" stroke="#8b979e" stroke-width="1.200" stroke-dasharray="2.600 2.640"/><path d="M13 32L27 32L42 18L23 17ZM23 17L27 32M42 17L47 32M20.500 14.500H26" stroke="${m}" stroke-width="2.200"/><path d="M22 13L33 21L28 34" stroke="${m}" stroke-width="4.200"/><path d="M22 11.500L37 7.500" stroke="${col}" stroke-width="9"/><path d="M38 8L43 15L48 17.500" stroke="#f1c9a2" stroke-width="3"/><path d="M42 17.500L48 17.500Q51 19 49 22" stroke="${m}" stroke-width="2"/><circle cx="45" cy="4" r="4" fill="#f1c9a2"/><path d="M39 4.500Q39.500 -1.800 45.500 -1.800Q50 -1.500 50 2.500L46 3L39 6Z" fill="${col}" stroke="#fff" stroke-width=".8"/></svg>`;
}
rod.TEGN = { kort, BAG, rytter, navn, FNAVN, FORM };
})(globalThis);
