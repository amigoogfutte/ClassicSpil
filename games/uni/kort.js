/* Uni – kort og fugle, tegnet som SVG. Kortet er 100 × 143. */
(function (G) {
'use strict';
const { farve, vaerdi } = UniRegler;
const BLAEK = '#1f2a33', HVID = '#fffdf6';
const F = [
  { navn: 'rød', fugl: 'Rødhals', bund: '#d8322c', moerk: '#a51f1d', lys: '#ffd9cf' },
  { navn: 'gul', fugl: 'Gulspurv', bund: '#f7bd0a', moerk: '#c68a00', lys: '#fff3c4' },
  { navn: 'grøn', fugl: 'Grønspætte', bund: '#2c9148', moerk: '#1b6a31', lys: '#d9f2cf' },
  { navn: 'blå', fugl: 'Blåmejse', bund: '#1f74c8', moerk: '#124f93', lys: '#d3e8fb' }
];
const NAT = '#3b2a57', NAT2 = '#57407c';
const KROP = 'M50 33C70 33 82 49 84 72C86 97 72 112 50 112C28 112 14 97 16 72C18 49 30 33 50 33Z';
const oje = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 4}" fill="${BLAEK}"/><circle cx="${x + 1.3}" cy="${y - 1.400}" r="${(r || 4) * .34}" fill="#fff"/>`;
const ben = c => `<path d="M41 110V121M35 123L41 119L47 123M59 110V121M53 123L59 119L65 123" fill="none" stroke="${c}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>`;
const naeb = (c, l) => `<path d="M44.500 62Q50 58.500 55.500 62L50 ${l || 71}Z" fill="${c}"/>`;
/* de fire fugle forfra: runde og pjuskede, som de sidder i frost */
const FUGL = [
  // rødhals: brun ryg, orange ansigt og bryst
  () => ben('#5a2a1a') + `<path d="${KROP}" fill="#8a5a38"/><path d="M50 42C64 42 72 52 72 65C73 80 64 88 50 88C36 88 27 80 28 65C28 52 36 42 50 42Z" fill="#ff7d3c"/><path d="M23 70C18 84 22 99 31 105C30 92 29 80 23 70ZM77 70C82 84 78 99 69 105C70 92 71 80 77 70Z" fill="#6e4528"/><ellipse cx="50" cy="91" rx="24" ry="20" fill="${HVID}"/>${oje(38, 56)}${oje(62, 56)}${naeb('#3c2a22', 69)}`,
  // gulspurv: gult hoved med brune striber
  () => ben('#8a5a1a') + `<path d="${KROP}" fill="#fff07c"/><path d="M23 68C16 84 21 101 32 107C31 93 30 79 23 68ZM77 68C84 84 79 101 68 107C69 93 70 79 77 68Z" fill="#96581f"/><path d="M37 37C33 42 31 47 30 53L36 50C37 45 39 41 43 37ZM63 37C67 42 69 47 70 53L64 50C63 45 61 41 57 37ZM27 62C29 67 33 70 38 71L33 74C29 72 26 68 27 62ZM73 62C71 67 67 70 62 71L67 74C71 72 74 68 73 62Z" fill="#96581f"/><ellipse cx="50" cy="91" rx="24" ry="20" fill="${HVID}"/>${oje(38, 57)}${oje(62, 57)}${naeb('#6f7f8c', 69)}`,
  // grønspætte: rød isse, sort maske, langt næb
  () => ben('#4b5a3a') + `<path d="${KROP}" fill="#a5d36a"/><path d="M24 66C17 83 21 101 32 107C31 93 30 78 24 66ZM76 66C83 83 79 101 68 107C69 93 70 78 76 66Z" fill="#57913a"/><path d="M50 30C63 30 72 38 76 50C68 46 60 46 50 47C40 46 32 46 24 50C28 38 37 30 50 30Z" fill="#dd2f2c"/><path d="M27 55Q38 49 46 57Q46 66 37 66Q29 65 27 55ZM73 55Q62 49 54 57Q54 66 63 66Q71 65 73 55Z" fill="${BLAEK}"/><ellipse cx="50" cy="92" rx="24" ry="19.500" fill="${HVID}"/><circle cx="38" cy="58" r="4" fill="#fff"/><circle cx="62" cy="58" r="4" fill="#fff"/><circle cx="38.600" cy="58.200" r="2.100" fill="${BLAEK}"/><circle cx="61.400" cy="58.200" r="2.100" fill="${BLAEK}"/><path d="M45 61Q50 58 55 61L50 79Z" fill="#56626b"/>`,
  // blåmejse: blå kalot, hvide kinder, mørk øjenstribe
  () => ben('#3a4a63') + `<path d="${KROP}" fill="#ffe98a"/><path d="M24 64C17 82 21 101 32 107C31 93 30 78 24 64ZM76 64C83 82 79 101 68 107C69 93 70 78 76 64Z" fill="#8fc6f2"/><path d="M50 33C66 33 76 43 79 60C77 74 65 78 50 78C35 78 23 74 21 60C24 43 34 33 50 33Z" fill="${HVID}"/><path d="M50 33C62 33 71 39 75 48C67 44 60 44 50 44C40 44 33 44 25 48C29 39 38 33 50 33Z" fill="#7cc0f7"/><path d="M22 59Q36 53 50 58Q64 53 78 59Q64 62 50 62Q36 62 22 59Z" fill="#17355c"/><ellipse cx="50" cy="92" rx="24" ry="19.500" fill="${HVID}"/>${oje(37, 57.500)}${oje(63, 57.500)}<path d="M45 62Q50 59 55 62L50 69Z" fill="#26303a"/><path d="M42 71Q50 79 58 71L55 69.500L50 72L45 69.500Z" fill="#17355c"/>`
];
// små mærker, så farverne også kan kendes på formen: bær, sol, blad, dråbe
const MAERKE = ['<path d="M0-9Q1-4-5 1M0-9Q0-3 5 1" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="-5" cy="4" r="4.600" fill="currentColor"/><circle cx="5" cy="4" r="4.600" fill="currentColor"/>',
  '<circle r="4.600" fill="currentColor"/><path d="M0-9V-7M0 9V7M-9 0H-7M9 0H7M-6.400-6.400L-5-5M6.400 6.400L5 5M-6.400 6.400L-5 5M6.400-6.400L5-5" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  '<path d="M7-8C-4-9-10-2-6 6C2 9 9 2 7-8Z" fill="currentColor"/><path d="M-8 9L1-2" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  '<path d="M0-9C5-2 7 1 7 4A7 6.500 0 0 1-7 4C-7 1-5-2 0-9Z" fill="currentColor"/>'];
const tal = (t, x, y, s, c, ekstra) => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="middle" font-weight="800" ${ekstra || ''}>${t}</text>`;
// hjørnetegnene er de kendte: forbudt, vend, +2 og +4
const IKON = {
  10: '<circle r="10.500" fill="none" stroke="currentColor" stroke-width="5"/><path d="M-7 7L7-7" stroke="currentColor" stroke-width="5"/>',
  11: '<path d="M-9 1V-2Q-9-6.500-4-6.500H5M9-1V2Q9 6.500 4 6.500H-5" fill="none" stroke="currentColor" stroke-width="4.600"/><path d="M3-13L12-6.500L3 0ZM-3 13L-12 6.500L-3 0Z" fill="currentColor"/>',
  13: [0, 1, 2, 3].map(i => `<circle cx="${[-5.800, 5.800, 5.800, -5.800][i]}" cy="${[-5.800, -5.800, 5.800, 5.800][i]}" r="5.600" fill="${F[i].bund}" stroke="${HVID}" stroke-width="1.400"/>`).join('')
};
function hjoerne(c, blaek) {
  const v = vaerdi(c), f = farve(c);
  if (v < 10) return tal(v, 20, 35, 40, blaek) + (v === 6 || v === 9 ? `<path d="M11 40.500H29" stroke="${blaek}" stroke-width="3.800" stroke-linecap="round"/>` : '') + `<g transform="translate(18 ${v === 6 || v === 9 ? 54 : 51}) scale(.8)" color="${blaek}">${MAERKE[f]}</g>`;
  if (v === 12 || v === 14) return tal('+' + (v === 12 ? 2 : 4), 26, 32, 33, blaek, 'letter-spacing="-1.500"') + (f < 4 ? `<g transform="translate(18 48) scale(.8)" color="${blaek}">${MAERKE[f]}</g>` : '');
  return `<g transform="translate(22 22) scale(${v === 11 ? 1.05 : 1.12})" color="${blaek}">${IKON[v]}</g>` + (f < 4 ? `<g transform="translate(18 50) scale(.8)" color="${blaek}">${MAERKE[f]}</g>` : '');
}
const aeg = (x, y, r, c, p, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s || 1})"><path d="M0-17C8-17 13-5 13 3C13 11 7 15.500 0 15.500C-7 15.500-13 11-13 3C-13-5-8-17 0-17Z" fill="${c}"/><g fill="${p}"><circle cx="-5" cy="-3" r="1.700"/><circle cx="3" cy="-9" r="1.400"/><circle cx="6" cy="1" r="2"/><circle cx="-1" cy="4" r="1.500"/><circle cx="-8" cy="6" r="1.300"/><circle cx="4" cy="9" r="1.500"/></g></g>`;
const rede = y => `<path d="M17 ${y}Q50 ${y + 13} 83 ${y}Q83 ${y + 27} 50 ${y + 29}Q17 ${y + 27} 17 ${y}Z" fill="#8b5e34"/><path d="M13 ${y + 2}L30 ${y + 10}M87 ${y + 1}L68 ${y + 10}M20 ${y + 12}Q48 ${y + 24} 80 ${y + 10}M24 ${y + 20}Q52 ${y + 29} 76 ${y + 17}M30 ${y + 7}Q52 ${y + 16} 74 ${y + 6}M36 ${y + 27}L62 ${y + 22}" fill="none" stroke="#5f3c1d" stroke-width="2.200" stroke-linecap="round"/><path d="M26 ${y + 14}Q50 ${y + 21} 70 ${y + 15}M40 ${y + 25}L72 ${y + 21}" fill="none" stroke="#c59255" stroke-width="2" stroke-linecap="round"/>`;
function kat(f) { // katten kigger op over kortets kant
  return `<path d="M24 143C22 120 21 108 22 92C20 80 19 64 23 52C31 55 37 61 41 66Q50 63.500 59 66C63 61 69 55 77 52C81 64 80 80 78 92C79 108 78 120 76 143Z" fill="${BLAEK}"/><path d="M26.500 60C31 62 34 65 36 69L28 75ZM73.500 60C69 62 66 65 64 69L72 75Z" fill="#e58f8f"/><path d="M29 84Q38 76 46 86Q38 93 29 84ZM71 84Q62 76 54 86Q62 93 71 84Z" fill="#f4e04d"/><ellipse cx="38.500" cy="84.500" rx="1.900" ry="5" fill="${BLAEK}"/><ellipse cx="61.500" cy="84.500" rx="1.900" ry="5" fill="${BLAEK}"/><path d="M46.500 95H53.500L50 99Z" fill="#e58f8f"/><path d="M50 99V102M50 102Q46 106 42 103M50 102Q54 106 58 103" fill="none" stroke="${F[f].lys}" stroke-width="1.800" stroke-linecap="round"/><path d="M33 98L16 94M33 102L15 104M67 98L84 94M67 102L85 104" stroke="${HVID}" stroke-width="1.500" stroke-linecap="round"/><path d="M30 124Q30 117 37 117Q44 117 44 124V143H30ZM56 124Q56 117 63 117Q70 117 70 124V143H56Z" fill="#34434e"/><path d="M35 138V133M39.500 138V133M61 138V133M65.500 138V133" stroke="${BLAEK}" stroke-width="2" stroke-linecap="round"/>`;
}
function vejrhane(f) { // hanen på pilen, der vender med vinden
  const k = F[f];
  return `<path d="M50 134V82" stroke="${BLAEK}" stroke-width="5" stroke-linecap="round"/><path d="M36 134H64" stroke="${BLAEK}" stroke-width="5" stroke-linecap="round"/><path d="M20 86H72" stroke="${BLAEK}" stroke-width="5"/><path d="M69 76L88 86L69 96ZM12 76L24 86L12 96L20 86Z" fill="${BLAEK}" stroke="${BLAEK}" stroke-width="2" stroke-linejoin="round"/><path d="M33 80C27 70 27 55 33 46C34 54 38 59 45 60C53 60 55 53 56 46C57 39 62 36 67 37C72 38 74 42 73 46C72 62 66 78 51 82H40Z" fill="${BLAEK}"/><path d="M33 46C22 44 16 54 19 65C21 60 25 58 29 59ZM31 58C22 60 19 68 23 76C25 71 28 69 32 69Z" fill="${BLAEK}"/><path d="M59 38C57 32 61 29 63 33C64 27 69 27 69 32C73 30 75 34 72 39Z" fill="${k.lys}"/><path d="M73 42L82 45L73 48Z" fill="${k.lys}"/><circle cx="67" cy="43" r="1.800" fill="${k.lys}"/><path d="M42 100H29Q20 100 20 109M58 120H71Q80 120 80 111" fill="none" stroke="${k.moerk}" stroke-width="5" stroke-linecap="round"/><path d="M10 107H30L20 120ZM70 113H90L80 100Z" fill="${k.moerk}"/>`;
}
function paafugl() { // fire vifter, én i hver farve
  let s = ''; const ud = [];
  for (let i = 0; i < 12; i++) { const a = -82 + i * 164 / 11, f = i / 3 | 0; ud.push(`<g transform="rotate(${a.toFixed(1)} 50 104)"><path d="M50 104C41 78 38 56 42 42C44 34 56 34 58 42C62 56 59 78 50 104Z" fill="${F[f].bund}" stroke="${NAT}" stroke-width="1.400"/><ellipse cx="50" cy="48" rx="5.600" ry="7" fill="${HVID}"/><ellipse cx="50" cy="49.500" rx="3" ry="4" fill="${NAT}"/></g>`); }
  s += ud.join('');
  return s + `<path d="M50 62C57 62 60 67 59 73C58 80 61 84 64 92C69 106 62 121 50 121C38 121 31 106 36 92C39 84 42 80 41 73C40 67 43 62 50 62Z" fill="#e9e2f5"/><path d="M50 62V55M46 62L42 56M54 62L58 56" stroke="#e9e2f5" stroke-width="1.800" stroke-linecap="round"/><circle cx="50" cy="53" r="2.400" fill="${F[0].bund}"/><circle cx="41" cy="55" r="2.400" fill="${F[1].bund}"/><circle cx="59" cy="55" r="2.400" fill="${F[3].bund}"/>${oje(46, 69, 2.300)}${oje(54, 69, 2.300)}<path d="M47.500 72.500H52.500L50 77.500Z" fill="${F[1].bund}"/><path d="M42 96Q50 102 58 96M40 104Q50 111 60 104" fill="none" stroke="#b9aad6" stroke-width="2.200" stroke-linecap="round"/>`;
}
function goeg() { // gøgen lægger sine æg i en andens rede
  return `<path d="M50 30C64 30 72 41 72 55C73 74 78 82 78 98H22C22 82 27 74 28 55C28 41 36 30 50 30Z" fill="#8c98a8"/><path d="M50 62C61 62 66 72 68 98H32C34 72 39 62 50 62Z" fill="#eef1f4"/><path d="M39 73Q50 78 61 73M36 81Q50 87 64 81M35 89Q50 95 65 89" fill="none" stroke="#6d7887" stroke-width="2.600" stroke-linecap="round"/><circle cx="40" cy="48" r="6" fill="${F[1].bund}"/><circle cx="60" cy="48" r="6" fill="${F[1].bund}"/>${oje(40.500, 48, 3.700)}${oje(59.500, 48, 3.700)}<path d="M45 53Q50 50 55 53L50 62Z" fill="#3a434e"/>` +
    [0, 1, 2, 3].map(i => aeg(26 + i * 16, 103 + (i % 3 ? -2 : 1), [-14, -4, 5, 14][i], F[i].bund, 'rgba(255,255,255,.75)', .82)).join('') + rede(107);
}
let nr = 0, saet = 'fugle';
/* De enkle kort: ingen dyr, kun farven og en stor firkant med tallet eller tegnet. */
const TRYK = ['#b3211f', '#8f6200', '#1b6a31', '#124f93'];
const flise = (x, y, s, f) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * .2}" fill="${F[f].bund}"/><g transform="translate(${x + s / 2} ${y + s / 2}) scale(${s / 30})" color="${f === 1 ? BLAEK : HVID}">${MAERKE[f]}</g>`;
function enkel(c) {
  const f = farve(c), v = vaerdi(c), k = F[f], blaek = f === 1 ? BLAEK : HVID, t = f < 4 ? TRYK[f] : NAT, streg = v === 6 || v === 9; let hj, ind;
  if (v < 10) { hj = tal(v, 22, 39, 40, blaek); ind = tal(v, 50, streg ? 112 : 118, 76, t) + (streg ? `<path d="M33 121.500H67" stroke="${t}" stroke-width="5.500" stroke-linecap="round"/>` : ''); }
  else if (v === 10) { hj = `<g transform="translate(23 25) scale(1.12)" color="${blaek}">${IKON[10]}</g>`; ind = `<circle cx="50" cy="91" r="24" fill="none" stroke="${t}" stroke-width="10.500"/><path d="M34 107L66 75" stroke="${t}" stroke-width="10.500"/>`; }
  else if (v === 11) { hj = `<g transform="translate(23 25) scale(1.05)" color="${blaek}">${IKON[11]}</g>`; ind = `<g transform="translate(50 91) scale(2.450)" color="${t}">${IKON[11]}</g>`; }
  else if (v === 12) { hj = tal('+2', 28, 37, 34, blaek, 'letter-spacing="-1.500"'); ind = tal('+2', 49, 110, 56, t, 'letter-spacing="-2.500"'); }
  else if (v === 13) { hj = `<g transform="translate(23 25) scale(1.12)">${IKON[13]}</g>`; ind = flise(19, 60, 29, 0) + flise(52, 60, 29, 1) + flise(19, 93, 29, 2) + flise(52, 93, 29, 3); }
  else { hj = tal('+4', 28, 37, 34, blaek, 'letter-spacing="-1.500"'); ind = tal('+4', 49, 100, 52, t, 'letter-spacing="-2.500"') + [0, 1, 2, 3].map(i => flise(18.500 + i * 16.300, 108, 14, i)).join(''); }
  return `<svg viewBox="0 0 100 143" aria-hidden="true"><rect width="100" height="143" rx="11" fill="${HVID}"/><rect x="3.500" y="3.500" width="93" height="136" rx="8" fill="${f < 4 ? k.bund : NAT}"/><rect x="11" y="55" width="78" height="78" rx="13" fill="${f < 4 ? k.moerk : '#1f1433'}"/><rect x="11" y="52" width="78" height="78" rx="13" fill="${HVID}"/>${hj}${f < 4 ? `<g transform="translate(${v === 12 ? 61 : v > 9 ? 53 : 48} 26) scale(.9)" color="${blaek}">${MAERKE[f]}</g>` : ''}${ind}</svg>`;
}
function forside(c) {
  if (saet === 'enkle') return enkel(c);
  const id = 'kk' + (++nr);
  const f = farve(c), v = vaerdi(c), k = F[f], blaek = f === 1 ? BLAEK : HVID;
  const bund = f < 4 ? k.bund : NAT, kant = f < 4 ? k.moerk : '#1f1433'; let inde;
  // firkanten er den samme på alle kort: tallet står i den, og dyrene kigger op over kanten
  const firkant = `<rect x="24" y="65" width="60" height="60" rx="11" fill="${kant}"/><rect x="24" y="62" width="60" height="60" rx="11" fill="${HVID}"/>`;
  if (v < 10) inde = `<g transform="translate(14 2.500) scale(.8)">${FUGL[f]()}</g>${firkant}<path d="M38 66V60.500M41.500 67V60M45 66V60.500M63 66V60.500M66.500 67V60M70 66V60.500" stroke="${['#5a2a1a', '#8a5a1a', '#4b5a3a', '#3a4a63'][f]}" stroke-width="3" stroke-linecap="round"/>${tal(v, 54, v === 6 || v === 9 ? 108 : 110.500, 50, BLAEK)}${v === 6 || v === 9 ? `<path d="M42 114H66" stroke="${BLAEK}" stroke-width="4" stroke-linecap="round"/>` : ''}`;
  else {
    const [x, y, s, t] = v === 10 ? [11, -.8, .86, kat(f)] : v === 11 ? [18, 20, .72, vejrhane(f)] : v === 12 ? [17, 28, .74, aeg(35, 69, -12, k.moerk, HVID, 1.700) + aeg(66, 77, 12, k.bund, HVID, 1.600) + rede(93)] : v === 13 ? [14, 20, .8, paafugl()] : [18, 21, .72, goeg()];
    inde = `${firkant}<clipPath id="${id}b"><path d="M0 0H100V62H84V111A11 11 0 0 1 73 122H35A11 11 0 0 1 24 111V62H0Z"/></clipPath><g clip-path="url(#${id}b)"><g transform="translate(${x} ${y}) scale(${s})">${t}</g></g>`;
  }
  return `<svg viewBox="0 0 100 143" aria-hidden="true"><rect width="100" height="143" rx="11" fill="${HVID}"/><rect x="3.500" y="3.500" width="93" height="136" rx="8" fill="${bund}"/><clipPath id="${id}"><rect x="3.500" y="3.500" width="93" height="136" rx="8"/></clipPath><g clip-path="url(#${id})">${inde}</g>${hjoerne(c, blaek)}</svg>`;
}
/* Uni-firkanten: mærket på bagsiden af kortene */
const FIRKANT = (x, y, s, kant) => `<rect x="${x}" y="${y + s * .05}" width="${s}" height="${s}" rx="${s * .18}" fill="${kant}"/><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * .18}" fill="${HVID}"/><text x="${x + s * .49}" y="${y + s * .655}" font-size="${s * .5}" fill="${BLAEK}" text-anchor="middle" font-weight="800" letter-spacing="${-s * .018}">Uni</text>`;
const spor = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 7V-7M0 1L-6-5M0 1L6-5" />`;
const BAG = `<svg viewBox="0 0 100 143" aria-hidden="true"><rect width="100" height="143" rx="11" fill="${HVID}"/><rect x="3.500" y="3.500" width="93" height="136" rx="8" fill="#6a4a33"/><g fill="none" stroke="#e9cfa8" stroke-width="2.800" stroke-linecap="round">${[[18, 32, 34], [36, 21, 58], [57, 26, 96], [79, 22, 60], [82, 117, 214], [63, 125, 244], [43, 117, 276], [21, 122, 240]].map(a => spor(...a)).join('')}</g>${FIRKANT(20, 41.500, 60, '#3f2a1a')}</svg>`;

/* modspillerne: gråspurve på ledningen med hver sin vinterhue */
const HUER = [
  { f: '#e0457b', h: c => `<path d="M22 27C22 12 36 6 50 6C64 6 78 12 78 27Z" fill="${c}"/><rect x="18" y="24" width="64" height="10" rx="5" fill="#ffc4d8"/><circle cx="50" cy="5" r="8" fill="#ffc4d8"/>` },
  { f: '#5d4ba8', h: c => `<rect x="30" y="-8" width="40" height="34" rx="3" fill="${c}"/><rect x="18" y="23" width="64" height="7" rx="3.500" fill="${c}"/><rect x="30" y="14" width="40" height="7" fill="#fff"/>` },
  { f: '#d97a16', h: c => `<path d="M24 28C24 14 36 8 50 8C64 8 76 14 76 28Z" fill="${c}"/><path d="M48 28H92Q92 20 76 20H48Z" fill="#8a4604"/><circle cx="50" cy="9" r="3.500" fill="#8a4604"/>` },
  { f: '#0f8f8c', h: c => `<path d="M20 30C20 14 34 5 50 5C66 5 80 14 80 30Z" fill="${c}"/><path d="M14 28Q22 25 25 32V50Q18 54 13 47ZM86 28Q78 25 75 32V50Q82 54 87 47Z" fill="${c}"/><rect x="22" y="22" width="56" height="10" rx="4" fill="#e6d3b3"/>` },
  { f: '#9c2f4f', h: c => `<path d="M18 24C22 8 44 2 62 6C82 10 88 22 80 27C62 31 36 31 22 29Z" fill="${c}"/><path d="M50 5Q50-2 55-4" stroke="${c}" stroke-width="4" stroke-linecap="round" fill="none"/>` },
  { f: '#3c4a55', h: c => `<path d="M28 26C28 8 38 4 50 4C62 4 72 8 72 26Z" fill="${c}"/><path d="M14 25Q50 36 86 25Q84 33 50 34Q16 33 14 25Z" fill="${c}"/><path d="M28 21Q50 27 72 21V26Q50 32 28 26Z" fill="#c9a227"/>` },
  { f: '#6b8e23', h: c => `<path d="M24 28C24 12 38 9 56-4C52 6 76 12 76 28Z" fill="${c}"/><path d="M22 23Q50 32 78 23V30Q50 39 22 30Z" fill="#f2efe4"/>` },
  { f: '#e6b91e', h: c => `<path d="M26 25C26 10 38 4 50 4C62 4 74 10 74 25Z" fill="${c}"/><path d="M12 32Q50 14 88 32Q80 37 50 30Q20 37 12 32Z" fill="#c2950c"/><path d="M50 5V22" stroke="#c2950c" stroke-width="3"/>` }
];
const spurv = i => { const h = HUER[i % HUER.length]; return `<svg class="sp" viewBox="0 -12 100 124" aria-hidden="true"><path d="M50 24C70 24 84 41 85 64C87 91 72 106 50 106C28 106 13 91 15 64C16 41 30 24 50 24Z" fill="#a58a72"/><path d="M50 26C64 26 74 34 78 46C70 42 60 42 50 42C40 42 30 42 22 46C26 34 36 26 50 26Z" fill="#7d8790"/><path d="M50 44C70 44 78 54 77 66C74 78 62 82 50 82C38 82 26 78 23 66C22 54 30 44 50 44Z" fill="#efe6d8"/><path d="M22 62C14 78 18 96 30 102C30 88 28 74 22 62ZM78 62C86 78 82 96 70 102C70 88 72 74 78 62Z" fill="#7b5334"/><path d="M50 62C58 62 62 68 60 76C57 86 43 86 40 76C38 68 42 62 50 62Z" fill="#2c2622"/><ellipse cx="50" cy="92" rx="20" ry="12" fill="#efe6d8"/>${oje(36, 54, 4.600)}${oje(64, 54, 4.600)}<path class="nb" d="M43 59Q50 54 57 59L50 69Z" fill="#e2a33a"/><path d="M40 105V111M60 105V111" stroke="#6d4a2c" stroke-width="4" stroke-linecap="round"/><g transform="translate(0 4)">${h.h(h.f)}</g></svg>`; };
/* Teksterne følger de kort, man har valgt, så der ikke står "katten", når der ikke er en kat på kortet.
   du er "du" eller et navn, dig er "dig" eller et navn. */
const ORD = {
  fugle: {
    navn: (f, v) => { const af = ['røde', 'gule', 'grønne', 'blå'][f]; return v === 13 ? 'påfuglen' : v === 14 ? 'gøgen' : v === 12 ? `to ${af} æg` : `den ${af} ${v === 10 ? 'kat' : 'vejrhane'}`; },
    et: { 10: 'en kat', 11: 'en vejrhane', 12: 'to æg' }, flere: { 10: 'katte', 11: 'vejrhaner', 12: 'par æg', 13: 'påfugle', 14: 'gøge' }, kun: v => v === 12 ? 'to æg eller en gøg' : 'en gøg', oven: () => 'æg', vendlige: 'Vinden vender og vender tilbage igen', ens: 'så to par æg giver 4 kort', plus4: 'Gøgen',
    spring: (du, dig) => `Katten skræmmer ${dig}, og turen går videre`, vend2: 'Vinden vender, og turen går bare videre', vend: 'Vinden vender. Nu går turen den anden vej',
    regler: [['Katten', 'Den næste bliver skræmt væk og springes over.'], ['Vejrhanen', 'Vinden vender, og turen går den anden vej. Er I kun to, går turen bare videre til den anden.'], ['To æg', 'Den næste trækker 2 kort og springes over.'], ['Påfuglen', 'Kan lægges på alt. Du vælger farven.'], ['Gøgen', 'Du vælger farven, og den næste trækker 4 kort og springes over.']],
    point: 'katten, vejrhanen og to æg tæller 20, og påfuglen og gøgen tæller 50', stabl: ['Læg æg ovenpå', 'To æg kan lægges på to æg, og en gøg kan lægges på både æg og gøg. To æg må ikke lægges på en gøg. Den, der ikke kan lægge mere på, trækker det hele.'], frit: 'Gøgen må altid lægges'
  },
  enkle: {
    navn: (f, v) => v === 13 ? 'et farvekort' : v === 14 ? 'en +4' : v === 12 ? `en ${F[f].navn} +2` : `et ${['rødt', 'gult', 'grønt', 'blåt'][f]} ${v === 10 ? 'stopkort' : 'vendekort'}`,
    et: { 10: 'et stopkort', 11: 'et vendekort', 12: 'en +2' }, flere: { 10: 'stopkort', 11: 'vendekort', 12: '+2', 13: 'farvekort', 14: '+4' }, kun: v => v === 12 ? 'en +2 eller en +4' : 'en +4', oven: v => v === 12 ? 'en +2 eller +4' : 'en +4', vendlige: 'Turen vender og vender tilbage igen', ens: 'så to +2 giver 4 kort', plus4: '+4',
    spring: du => `Stop! ${du[0].toUpperCase() + du.slice(1)} springes over`, vend2: 'Med to spillere går turen bare videre', vend: 'Nu går turen den anden vej',
    regler: [['Stopkortet', 'Den næste springes over.'], ['Vendekortet', 'Turen går den anden vej. Er I kun to, går turen bare videre til den anden.'], ['+2', 'Den næste trækker 2 kort og springes over.'], ['Farvekortet', 'Kan lægges på alt. Du vælger farven.'], ['+4', 'Du vælger farven, og den næste trækker 4 kort og springes over.']],
    point: 'stopkort, vendekort og +2 tæller 20, og farvekort og +4 tæller 50', stabl: ['Læg +2 og +4 ovenpå', 'En +2 kan lægges på en +2, og en +4 kan lægges på både +2 og +4. En +2 må ikke lægges på en +4. Den, der ikke kan lægge mere på, trækker det hele.'], frit: '+4 må altid lægges'
  }
};
const navn = c => { const f = farve(c), v = vaerdi(c); return v < 10 ? F[f].navn + ' ' + v : ORD[saet].navn(f, v); };
const flertal = v => v === 0 ? 'nuller' : v < 10 ? v + "'ere" : ORD[saet].flere[v];
const navne = cs => cs.length < 2 ? navn(cs[0]) : (['', '', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte'][cs.length] || cs.length) + ' ' + flertal(vaerdi(cs[0]));
const medSaet = (s, g) => { const f = saet; saet = s; try { return g(); } finally { saet = f; } };
G.UniKort = { F, FUGL, MAERKE, BLAEK, HVID, NAT, forside, BAG, spurv, HUER, navn, navne, flertal, aeg, rede, FIRKANT, medSaet, get ord() { return ORD[saet]; }, get saet() { return saet; }, set saet(s) { saet = ORD[s] ? s : 'fugle'; } };
})(typeof window === 'undefined' ? globalThis : window);
