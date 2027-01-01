// 6-dagesløb: regler og computerspillere. Ingen skærm her, så filen kan testes for sig selv.
// Kort er tal 0-51: farve*13 + værdi, hvor farve er 0 klør, 1 ruder, 2 hjerter, 3 spar og værdi 0=toer ... 11=konge, 12=es.
// Esset er altid lavest. Brug rang(c), når to kort skal sammenlignes.
(function (rod) {
'use strict';
const KLOER = 0, RUDER = 1, HJERTER = 2, SPAR = 3;
const farve = c => c / 13 | 0, vaerdi = c => c % 13;
const DAME = 10, KONGE = 11, ES = 12, SYV = 5;
const PASPOINT = 5;
const rang = c => c % 13 === ES ? -1 : c % 13;
// Reglerne har faste numre (0 stik, 1 klør, 2 damer, 3 sorte konger, 4 sidste stik, 5 kabalen). RAEK siger, hvilken regel hver omgang har.
const DAGE = [
  { navn: 'Ingen stik', kort: 'Stik', tekst: '2 point pr. stik' },
  { navn: 'Ingen klør', kort: 'Klør', tekst: '2 point pr. klør' },
  { navn: 'Ingen damer', kort: 'Damer', tekst: '5 point pr. dame' },
  { navn: 'Ingen sorte konger', kort: 'Konger', tekst: '10 point pr. konge' },
  { navn: 'Sidste stik', kort: 'Sidste', tekst: '20 point for stikket' },
  { navn: 'Syvkabalen', kort: 'Kabale', tekst: '5 point pr. pas' }
];
const RAEK = [0, 2, 3, 1, 4, 5];
const RAEK_FOER = [0, 1, 2, 3, 4, 5]; // før 1.1.2027 lå klør i 2. omgang
const raek = s => s.raek || RAEK_FOER; // et gemt løb uden rækkefølge er fra før ændringen og køres færdigt i den gamle
const regelNr = s => raek(s)[s.dag];
// Kort der tages ud, så alle får lige mange: altid de lavest mulige, og aldrig kort der giver point (klør, damer, sorte konger).
// Esset er lavest, så ruder, hjerter og spar es ryger først. Med 6 spillere skal der et fjerde kort ud, og det er ruder 2.
const UD = { 3: [25], 4: [], 5: [25, 38], 6: [25, 38, 51, 13], 7: [25, 38, 51] };
const UD_FOER = { 3: [13], 4: [], 5: [13, 26], 6: [13, 26, 39, 0], 7: [13, 26, 39] }; // før 25.12.2026 var det toerne
function kortsaet(ud) { const k = []; for (let c = 0; c < 52; c++) if (!ud.includes(c)) k.push(c); return k; }
// Kabalens rækkefølge i en farve: op fra 8 til konge, ned fra 6 til es (es er lavest).
function raekker(ud) {
  const op = [], ned = [], ind = c => !ud.includes(c);
  for (let f = 0; f < 4; f++) { op.push([6, 7, 8, 9, 10, 11].map(v => f * 13 + v).filter(ind)); ned.push([4, 3, 2, 1, 0, 12].map(v => f * 13 + v).filter(ind)); }
  return { op, ned };
}
function saetUd(s, ud) { s.ud = ud; s.rk = raekker(ud); }
// Et løb gemt af en ældre udgave: gør den igangværende omgang færdig med de kort, der er givet.
function genoptag(s) { if (!s.raek) s.raek = RAEK_FOER.slice(); if (!s.ud) saetUd(s, UD_FOER[s.n]); s.hand.forEach(sorter); return s; }
function bland(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
const ORDEN = [SPAR, HJERTER, KLOER, RUDER];
function sorter(h) {
  return h.sort((a, b) => ORDEN.indexOf(farve(a)) - ORDEN.indexOf(farve(b)) || rang(a) - rang(b));
}
function nytSpil(n, opt) {
  opt = opt || {};
  return { n, raek: RAEK.slice(), syvere: opt.syvere || 'spil', dag: -1, giver: opt.giver === undefined ? n - 1 : opt.giver, tavle: [], hand: [], bord: [], tur: 0, point: [], fase: 'pause' };
}
function giv(s, r) {
  r = r || Math.random;
  s.dag++; if (s.dag > 0) s.giver = (s.giver + 1) % s.n;
  saetUd(s, UD[s.n]); const k = bland(kortsaet(s.ud), r), pr = k.length / s.n;
  s.hand = []; for (let p = 0; p < s.n; p++) s.hand.push(sorter(k.slice(p * pr, p * pr + pr)));
  s.point = Array(s.n).fill(0); s.stik = Array(s.n).fill(0); s.bord = []; s.set = []; s.stikNr = 0; s.taget = 0; s.fase = 'spil';
  s.ikke = Array.from({ length: s.n }, () => []); // kort som de andre ved, at spilleren ikke har
  s.tur = (s.giver + 1) % s.n; s.foerst = s.tur;
  if (s.dag === 5) {
    s.kab = [0, 1, 2, 3].map(() => ({ i: false, op: 0, ned: 0 })); s.pas = Array(s.n).fill(0);
    if (s.syvere === 'klar') { for (let f = 0; f < 4; f++) { const c = f * 13 + SYV; for (const h of s.hand) { const i = h.indexOf(c); if (i >= 0) h.splice(i, 1); } s.kab[f].i = true; s.set.push(c); } while (!s.hand[s.tur].length) s.tur = (s.tur + 1) % s.n; }
    else s.tur = s.hand.findIndex(h => h.includes(KLOER * 13 + SYV));
    s.foerst = s.tur;
  }
  return s;
}
function kabKan(s, c) {
  const f = farve(c), v = vaerdi(c), k = s.kab[f];
  if (v === SYV) return !k.i; if (!k.i) return false;
  const R = s.rk; return R.op[f][k.op] === c || R.ned[f][k.ned] === c;
}
function lovlige(s, p) {
  const h = s.hand[p];
  if (s.dag === 5) {
    if (s.syvere === 'spil' && s.set.length === 0) return h.filter(c => c === KLOER * 13 + SYV);
    return h.filter(c => kabKan(s, c));
  }
  if (!s.bord.length) return h.slice();
  const f = farve(s.bord[0].c), m = h.filter(c => farve(c) === f);
  return m.length ? m : h.slice();
}
function stikPoint(dag, kort, sidste) {
  switch (dag) {
    case 0: return 2;
    case 1: return 2 * kort.filter(c => farve(c) === KLOER).length;
    case 2: return 5 * kort.filter(c => vaerdi(c) === DAME).length;
    case 3: return 10 * kort.filter(c => c === KLOER * 13 + KONGE || c === SPAR * 13 + KONGE).length;
    case 4: return sidste ? 20 : 0;
  }
  return 0;
}
const alt = s => [0, 2 * kortsaet(s.ud).filter(c => farve(c) === KLOER).length, 20, 20, 0, 0][regelNr(s)]; // så mange point er der i alt den dag
function vinderAf(bord) { let b = bord[0]; for (const x of bord) if (farve(x.c) === farve(b.c) && rang(x.c) > rang(b.c)) b = x; return b.p; }
function slut(s) { s.fase = 'dagslut'; s.tavle.push(s.point.slice()); }
function naeste(s) { let t = s.tur; for (let i = 0; i < s.n; i++) { t = (t + 1) % s.n; if (s.hand[t].length) return t; } return -1; }
function spil(s, p, c) {
  const h = s.hand[p], i = h.indexOf(c), ev = { p, c };
  h.splice(i, 1); s.set.push(c);
  if (s.dag === 5) {
    const f = farve(c), k = s.kab[f];
    if (vaerdi(c) === SYV) k.i = true; else if (s.rk.op[f][k.op] === c) k.op++; else k.ned++;
    if (!h.length) ev.faerdig = true;
    s.tur = naeste(s); if (s.tur < 0) { slut(s); ev.dagslut = true; }
    return ev;
  }
  if (s.bord.length && farve(s.bord[0].c) !== farve(c)) { const f = farve(s.bord[0].c); if (!s.ikke[p].includes(f * 13)) for (let v = 0; v < 13; v++) s.ikke[p].push(f * 13 + v); }
  s.bord.push({ p, c });
  if (s.bord.length < s.n) { s.tur = (s.tur + 1) % s.n; return ev; }
  const w = vinderAf(s.bord), kort = s.bord.map(x => x.c), sidste = !h.length, pt = stikPoint(regelNr(s), kort, sidste);
  s.point[w] += pt; s.stik[w]++; s.taget += pt; s.stikNr++; s.bord = []; s.tur = w;
  ev.stik = { vinder: w, point: pt, kort, sidste };
  if (sidste || (alt(s) && s.taget >= alt(s))) { ev.dagslut = true; ev.foer = !sidste; slut(s); }
  return ev;
}
function pas(s, p) {
  for (let f = 0; f < 4; f++) { const k = s.kab[f], R = s.rk; for (const c of k.i ? [R.op[f][k.op], R.ned[f][k.ned]] : [f * 13 + SYV]) if (c !== undefined && !s.ikke[p].includes(c)) s.ikke[p].push(c); }
  s.point[p] += PASPOINT; s.pas[p]++; s.tur = naeste(s); return { p, pas: true };
}
const total = (s, p) => s.tavle.reduce((a, r) => a + r[p], 0);
const totaler = s => Array.from({ length: s.n }, (_, p) => total(s, p));

// ---------- computerspillere ----------
const hoej = a => a.reduce((x, c) => rang(c) > rang(x) ? c : x), lav = a => a.reduce((x, c) => rang(c) < rang(x) ? c : x);
const farlig = (dag, c) => (dag === 1 && farve(c) === KLOER) || (dag === 2 && vaerdi(c) === DAME) || (dag === 3 && vaerdi(c) === KONGE && (farve(c) === KLOER || farve(c) === SPAR));
// Tommelfingerregler: hurtige og fornuftige, bruges også til at spille resten af runden igennem i hovedet.
function regel(s, p, r) {
  const L = lovlige(s, p); if (L.length < 2) return L[0];
  const d = regelNr(s), h = s.hand[p];
  if (d === 5) {
    let best = L[0], bs = -1e9; const R = s.rk;
    for (const c of L) {
      const f = farve(c), k = s.kab[f]; let u = r() * .6;
      const se = (rk, i) => { let egne = 0; for (let j = i; j < rk.length; j++) if (h.includes(rk[j])) egne += 1 + (rk.length - i) * .15; if (rk[i] !== undefined && !h.includes(rk[i])) egne -= 1.4; return egne; };
      if (vaerdi(c) === SYV) u += se(R.op[f], 0) + se(R.ned[f], 0); else if (R.op[f][k.op] === c) u += se(R.op[f], k.op + 1); else u += se(R.ned[f], k.ned + 1);
      if (u > bs) { bs = u; best = c; }
    }
    return best;
  }
  if (!s.bord.length) { // udspil
    if (d === 4) { return h.length > 2 ? hoej(L) : r() < .5 ? hoej(L) : lav(L); }
    let best = L[0], bs = 1e9;
    for (const c of L) { const f = farve(c); let u = rang(c) + h.filter(x => farve(x) === f).length * .7 + r();
      if (farlig(d, c)) u += d === 1 ? 1 : 12;
      if (d === 3 && (f === KLOER || f === SPAR)) { if (rang(c) > DAME) u += 14; else if (h.includes(f * 13 + KONGE)) u += 5; else u -= 3; }
      if (d === 3 && (f === RUDER || f === HJERTER)) u -= rang(c) * .6;
      if (d === 2 && rang(c) > DAME) u += 5;
      if (u < bs) { bs = u; best = c; } }
    return best;
  }
  const f = farve(s.bord[0].c), foelger = farve(L[0]) === f;
  if (!foelger) { // smid det værste af
    const g = L.filter(c => farlig(d, c)); if (g.length && d !== 1) return hoej(g); if (d === 1 && g.length && r() < .75) return hoej(g);
    if (d === 4) return hoej(L);
    let best = L[0], bs = -1e9; for (const c of L) { let u = rang(c) - h.filter(x => farve(x) === farve(c)).length * .8 + r(); if (d === 2 && rang(c) > DAME) u += 3; if (u > bs) { bs = u; best = c; } } return best;
  }
  let top = s.bord[0].c; for (const x of s.bord) if (farve(x.c) === f && rang(x.c) > rang(top)) top = x.c;
  const under = L.filter(c => rang(c) < rang(top)), over = L.filter(c => rang(c) > rang(top)), sidst = s.bord.length === s.n - 1;
  const iStik = stikPoint(d, s.bord.map(x => x.c), h.length === 1);
  if (d === 4) return h.length > 2 ? hoej(L) : under.length ? hoej(under) : lav(L);
  const gu = under.filter(c => farlig(d, c)); if (gu.length) return hoej(gu);
  const pas0 = a => { const b = a.filter(c => !farlig(d, c)); return b.length ? b : a; };
  if (sidst && over.length && iStik === 0 && d !== 0) return hoej(pas0(over));
  if (under.length) return hoej(under);
  return sidst ? hoej(pas0(over)) : lav(pas0(over));
}
function kopi(s) {
  return { n: s.n, raek: s.raek, ud: s.ud, rk: s.rk, syvere: s.syvere, dag: s.dag, hand: s.hand.map(h => h.slice()), bord: s.bord.slice(), set: s.set.slice(), stikNr: s.stikNr, taget: s.taget, tur: s.tur,
    point: s.point.slice(), stik: s.stik.slice(), ikke: Array.from({ length: s.n }, () => []), kab: s.kab && s.kab.map(k => ({ i: k.i, op: k.op, ned: k.ned })), pas: s.pas && s.pas.slice(), tavle: [], fase: 'spil' };
}
// Gæt på en fordeling af de kort, spilleren ikke kan se, som passer med det, der er sket.
function gaet(s, p, r) {
  const k = kopi(s), kendt = new Set(s.set.concat(s.hand[p])), rest = kortsaet(s.ud).filter(c => !kendt.has(c));
  const nej = s.ikke.map(a => new Set(a));
  for (let fors = 0; fors < 12; fors++) {
    const plads = s.hand.map((h, q) => q === p ? 0 : h.length), nye = s.hand.map((h, q) => q === p ? h.slice() : []);
    const o = bland(rest.slice(), r).map(c => ({ c, m: plads.reduce((a, x, q) => a + (q !== p && x && !nej[q].has(c) ? 1 : 0), 0) })).sort((a, b) => a.m - b.m);
    let ok = true;
    for (const { c } of o) {
      let sum = 0; for (let q = 0; q < s.n; q++) if (plads[q] && (fors > 9 || !nej[q].has(c))) sum += plads[q];
      if (!sum) { ok = false; break; }
      let x = r() * sum; for (let q = 0; q < s.n; q++) if (plads[q] && (fors > 9 || !nej[q].has(c))) { x -= plads[q]; if (x < 0) { plads[q]--; nye[q].push(c); break; } }
    }
    if (ok) { k.hand = nye; return k; }
  }
  return null;
}
function spilUd(k, r) { while (k.fase === 'spil') { const c = regel(k, k.tur, r); if (c === undefined) pas(k, k.tur); else spil(k, k.tur, c); } return k.point; }
// niveau 0 let, 1 mellem, 2 svær. Computeren kigger aldrig i de andres kort.
function vaelg(s, p, niveau, r, maxMs) {
  r = r || Math.random; const L = lovlige(s, p); if (L.length < 2) return L[0];
  if (niveau === 0) return r() < .35 ? L[r() * L.length | 0] : regel(s, p, r);
  if (niveau === 1 && r() < .12) return regel(s, p, r);
  const antal = niveau === 1 ? 6 : 60, sum = L.map(() => 0), t0 = Date.now(); let g = 0;
  for (; g < antal; g++) {
    if (g > 3 && Date.now() - t0 > (maxMs || 160)) break;
    const v = gaet(s, p, r); if (!v) continue;
    for (let i = 0; i < L.length; i++) {
      const k = kopi(v); k.hand = v.hand.map(h => h.slice()); spil(k, p, L[i]);
      const e = spilUd(k, r); let a = 0; for (let q = 0; q < s.n; q++) if (q !== p) a += e[q]; sum[i] += e[p] - .25 * a / (s.n - 1);
    }
  }
  if (!g) return regel(s, p, r);
  let b = 0; for (let i = 1; i < L.length; i++) if (sum[i] < sum[b] - 1e-9) b = i; return L[b];
}
const SD = { DAGE, RAEK, raek, regelNr, UD, KLOER, RUDER, HJERTER, SPAR, SYV, ES, PASPOINT, farve, vaerdi, rang, kortsaet, genoptag, nytSpil, giv, lovlige, spil, pas, total, totaler, vaelg, regel, sorter, alt };
if (typeof module !== 'undefined' && module.exports) module.exports = SD; else rod.SD = SD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
