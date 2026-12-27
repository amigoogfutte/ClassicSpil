// Røvhul: regler og computerspillere. Ingen skærm her, så filen kan testes for sig selv.
// Kort er tal 0-51: farve*13 + værdi, hvor farve er 0 klør, 1 ruder, 2 hjerter, 3 spar og værdi 0=toer ... 8=tier ... 12=es.
// Rækkefølgen er 3 4 5 6 7 8 9 B D K A 2 10. Brug rang(c), når to kort skal sammenlignes.
(function (rod) {
'use strict';
const RAEKKE = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 0, 8], RANG = []; RAEKKE.forEach((v, i) => { RANG[v] = i; });
const TOER = 11, TIER = 12, START = 1; // START er klør 3
const rang = c => RANG[c % 13];
const TITLER = { p: 'Præsident', vp: 'Vicepræsident', b: 'Borger', vr: 'Vicerøvhul', r: 'Røvhul' };
const titel = (n, i) => i === 0 ? 'p' : i === n - 1 ? 'r' : i === 1 ? 'vp' : i === n - 2 ? 'vr' : 'b';
function bland(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
const FARVEORDEN = [3, 2, 0, 1];
const sorter = h => h.sort((a, b) => rang(a) - rang(b) || FARVEORDEN.indexOf(a / 13 | 0) - FARVEORDEN.indexOf(b / 13 | 0));

// lige: må man lægge samme værdi oven på hinanden?  byt: afleverer røvhullerne kort mellem runderne?
function nytSpil(n, opt) {
  opt = opt || {};
  return { n, lige: opt.lige !== false, byt: !!opt.byt, runde: -1, hist: [], plads: null, hand: [], bord: [], fase: 'pause' };
}
function rydBord(s) { s.bord = []; s.k = 0; s.top = -1; s.ens = 0; s.pas = Array(s.n).fill(false); }
// plads[i] er den spiller, der blev nummer i i sidste runde.
function giv(s, r) {
  r = r || Math.random; s.runde++;
  const k = bland(Array.from({ length: 52 }, (_, i) => i), r), n = s.n;
  const orden = s.plads || (() => { const a = r() * n | 0; return Array.from({ length: n }, (_, i) => (a + i) % n); })();
  s.hand = Array.from({ length: n }, () => []); k.forEach((c, i) => s.hand[orden[i % n]].push(c)); s.hand.forEach(sorter);
  s.lagt = []; s.ude = []; s.sidst = -1; s.bytte = null; s.kendt = Array.from({ length: n }, () => []); rydBord(s);
  if (!s.plads) { s.fase = 'spil'; s.tur = s.hand.findIndex(h => h.includes(START)); }
  else { s.fase = s.byt ? 'byt' : 'spil'; s.tur = s.plads[n - 1]; }
  return s;
}
function flyt(s, fra, til, kort) {
  for (const c of kort) { s.hand[fra].splice(s.hand[fra].indexOf(c), 1); s.hand[til].push(c); s.kendt[fra].push([c, til]); }
  sorter(s.hand[til]);
}
// Bytning, del 1: røvhul og vicerøvhul afleverer deres bedste kort.
function afleverBedste(s) {
  const n = s.n, P = s.plads;
  s.bytte = [{ op: P[0], ned: P[n - 1], antal: 2 }, { op: P[1], ned: P[n - 2], antal: 1 }].map(b => {
    const kort = s.hand[b.ned].slice(-b.antal); return Object.assign(b, { kort, retur: null });
  });
  for (const b of s.bytte) flyt(s, b.ned, b.op, b.kort);
  return s.bytte;
}
// Bytning, del 2: præsident og vicepræsident giver valgfrie kort tilbage.
function givRetur(s, p, kort) {
  const b = s.bytte.find(x => x.op === p && !x.retur); b.retur = kort.slice(); flyt(s, p, b.ned, kort);
  if (s.bytte.every(x => x.retur)) s.fase = 'spil';
  return b;
}
// Hvad må spilleren lægge? Liste af [rang, antal]. Er bordet tomt, må man lægge fra ét til alle af samme slags.
// Én 10'er er altid nok, også på et par eller tre ens.
function antalAf(h) { const a = Array(13).fill(0); for (const c of h) a[rang(c)]++; return a; }
function lovlige(s, p) {
  const a = antalAf(s.hand[p]), ud = [];
  for (let v = 0; v < 13; v++) { if (!a[v]) continue;
    if (!s.k || v === TIER) for (let i = 1; i <= a[v]; i++) ud.push([v, i]);
    else if (a[v] >= s.k && (v > s.top || (s.lige && v === s.top))) ud.push([v, s.k]); }
  return ud;
}
const aktive = s => s.hand.reduce((a, h) => a + (h.length ? 1 : 0), 0);
function naesteMed(s, fra) { for (let i = 1; i <= s.n; i++) { const t = (fra + i) % s.n; if (s.hand[t].length) return t; } return -1; }
function videre(s, ev) { // næste, der stadig er med om bordet. Er der ingen, ryddes det.
  for (let i = 1; i < s.n; i++) { const t = (s.tur + i) % s.n; if (s.hand[t].length && !s.pas[t] && t !== s.sidst) { s.tur = t; return ev; } }
  ev.ryd = 'pas'; rydBord(s); s.tur = s.hand[s.sidst].length ? s.sidst : naesteMed(s, s.sidst); return ev;
}
function laeg(s, p, kort) {
  const h = s.hand[p], v = rang(kort[0]), ev = { p, kort: kort.slice(), v };
  for (const c of kort) h.splice(h.indexOf(c), 1);
  s.lagt.push(...kort); s.bord.push({ p, kort: kort.slice() }); s.ens = v === s.top ? s.ens + kort.length : kort.length; s.k = kort.length; s.top = v; s.sidst = p;
  if (!h.length) { s.ude.push(p); ev.ude = s.ude.length - 1; }
  if (v === TIER) ev.ryd = 'tier'; else if (s.ens === 4) ev.ryd = 'fire';
  if (aktive(s) < 2) { const t = naesteMed(s, p); if (t >= 0) s.ude.push(t); s.plads = s.ude.slice(); s.hist.push(s.ude.slice()); s.fase = 'slut'; ev.slut = true; return ev; }
  if (ev.ryd) { rydBord(s); s.tur = h.length ? p : naesteMed(s, p); return ev; }
  return videre(s, ev);
}
function pas(s, p) { s.pas[p] = true; return videre(s, { p, pas: true }); }
// De kort, der bruges, når man lægger [rang, antal]
const udvalg = (s, p, v, antal) => s.hand[p].filter(c => rang(c) === v).slice(0, antal);

// ---------- computerspillere ----------
// I hovedet regner computeren kun med antal af hver værdi, for farver er ligegyldige i Røvhul.
function simFra(s, haender) {
  return { n: s.n, lige: s.lige, h: haender, tot: s.hand.map(h => h.length), k: s.k, top: s.top, ens: s.ens, sidst: s.sidst, tur: s.tur, pas: s.pas.slice(), ude: s.ude.slice() };
}
function simLaeg(m, v, k) {
  const p = m.tur, h = m.h[p]; h[v] -= k; m.tot[p] -= k; m.ens = v === m.top ? m.ens + k : k; m.top = v; m.k = k; m.sidst = p;
  if (!m.tot[p]) m.ude.push(p);
  if (m.ude.length >= m.n - 1) return true;
  if (v === TIER || m.ens === 4) { m.k = 0; m.top = -1; m.ens = 0; m.pas.fill(false); if (!m.tot[p]) { let t = p; do t = (t + 1) % m.n; while (!m.tot[t]); m.tur = t; } return false; }
  simVidere(m); return false;
}
function simVidere(m) {
  const n = m.n; for (let i = 1; i < n; i++) { const t = (m.tur + i) % n; if (m.tot[t] && !m.pas[t] && t !== m.sidst) { m.tur = t; return; } }
  m.k = 0; m.top = -1; m.ens = 0; m.pas.fill(false); let t = m.sidst; while (!m.tot[t]) t = (t + 1) % n; m.tur = t;
}
// Tommelfingerregler: af med de små, hold sammen på par, og gem 2'ere og 10'ere, til de gør nytte. -1 betyder pas, ellers rang*8+antal.
function regel(m, r) {
  const p = m.tur, h = m.h[p], tot = m.tot[p]; let fjende = 99; for (let q = 0; q < m.n; q++) if (q !== p && m.tot[q] && m.tot[q] < fjende) fjende = m.tot[q];
  if (!m.k) {
    let g = 0, sidste = 0; for (let v = 0; v < 13; v++) if (h[v]) { g++; sidste = v; }
    if (g === 1) return sidste * 8 + h[sidste];
    if (g === 2 && h[TIER]) return TIER * 8 + h[TIER];
    let b = -1, bs = 1e9; for (let v = 0; v < 13; v++) { if (!h[v]) continue;
      let u = v - (h[v] - 1) * (fjende < 3 ? 3 : 1.3) + r() * 1.5; if (h[v] === 4) u -= 6; if (v === TOER) u += 5; if (v === TIER) u += 7; if (fjende === 1 && h[v] === 1) u += 4 - v * 1.6;
      if (u < bs) { bs = u; b = v; } }
    return b * 8 + (b === TIER ? 1 : h[b]);
  }
  const k = m.k; let b = -1, bs = 1e9;
  if (h[TIER] && tot === h[TIER]) return TIER * 8 + tot;
  for (let v = m.lige ? m.top : m.top + 1; v < 13; v++) { if (h[v] < (v === TIER ? 1 : k)) continue; if (tot === k && h[v] === k) return v * 8 + k;
    let u = v === TIER ? 14 : v + (h[v] - k) * 2.6; if (v === TOER) u += 2.5; if (v === m.top && m.ens + k === 4) u -= 8; if (u < bs) { bs = u; b = v; } }
  if (b < 0) return -1;
  const graense = 9.5 + r() * 5 + (fjende < 4 ? 5 : 0) + (tot < 6 ? 3 : 0);
  return bs < graense ? b * 8 + (b === TIER ? 1 : k) : -1;
}
function spilUd(m, r, p) { // spil færdig, og sig hvilken plads p fik
  for (let i = 0; i < 400; i++) {
    const at = m.ude.indexOf(p); if (at >= 0) return at;
    const x = regel(m, r); if (x < 0) { m.pas[m.tur] = true; simVidere(m); } else if (simLaeg(m, x >> 3, x & 7)) { const e = m.ude.indexOf(p); return e < 0 ? m.n - 1 : e; }
  }
  return m.n - 1;
}
// Gæt på de andres kort. Kort, som spilleren selv har givet fra sig i bytningen, husker den.
function gaet(s, p, r) {
  const kendt = new Set(s.lagt.concat(s.hand[p])), nye = s.hand.map(() => new Int8Array(13)), plads = s.hand.map((h, q) => q === p ? 0 : h.length);
  for (const c of s.hand[p]) nye[p][rang(c)]++;
  for (const [c, q] of s.kendt[p]) if (!kendt.has(c)) { kendt.add(c); nye[q][rang(c)]++; plads[q]--; }
  const rest = []; for (let c = 0; c < 52; c++) if (!kendt.has(c)) rest.push(c); bland(rest, r);
  let i = 0; for (let q = 0; q < s.n; q++) for (let j = 0; j < plads[q]; j++) nye[q][rang(rest[i++])]++;
  return nye;
}
// niveau 0 let, 1 mellem, 2 svær. Computeren kigger aldrig i de andres kort. Svar: [rang, antal] eller null for pas.
function vaelg(s, p, niveau, r, maxMs) {
  r = r || Math.random; let L = lovlige(s, p); if (!L.length) return null;
  if (L.length === 1 && s.hand[p].length === L[0][1]) return L[0];
  const egen = s.hand.map(() => new Int8Array(13)); for (const c of s.hand[p]) egen[p][rang(c)]++;
  const efterRegel = () => { const x = regel(simFra(s, egen), r); return x < 0 ? null : [x >> 3, x & 7]; };
  if (niveau === 0) { if (r() < .3 && L[0][0] < TOER) { const smaa = L.filter(x => x[0] < TOER); return smaa[r() * Math.min(smaa.length, 4) | 0]; } return efterRegel(); }
  if (niveau === 1 && r() < .15) return efterRegel();
  if (!s.k) { const a = antalAf(s.hand[p]); L = L.filter(([v, i]) => i === a[v] || v >= TOER || (i === a[v] - 1 && v > 6)); } else L.push(null);
  if (L.length < 2) return L[0];
  const antal = niveau === 1 ? 10 : 400, sum = L.map(() => 0), t0 = performance.now(); let g = 0;
  for (; g < antal; g++) {
    if (g > 5 && performance.now() - t0 > (maxMs || 120)) break;
    const v = gaet(s, p, r);
    for (let i = 0; i < L.length; i++) {
      const m = simFra(s, v.map(x => x.slice())); let e;
      if (!L[i]) { m.pas[p] = true; simVidere(m); e = spilUd(m, r, p); } else if (simLaeg(m, L[i][0], L[i][1])) { e = m.ude.indexOf(p); if (e < 0) e = m.n - 1; } else e = spilUd(m, r, p);
      sum[i] += e + (e === 0 ? -.4 : e === m.n - 1 ? .4 : 0);
    }
  }
  let b = 0; for (let i = 1; i < L.length; i++) if (sum[i] < sum[b] - 1e-9) b = i; return L[b];
}
// Hvilke kort giver præsidenten tilbage? De små enkeltkort, så parrene bliver hele.
function vaelgRetur(s, p, antal, niveau, r) {
  r = r || Math.random; const h = s.hand[p].slice(), ud = [];
  while (ud.length < antal) { const a = antalAf(h); let b = 0, bs = 1e9; h.forEach((c, i) => { const u = rang(c) + (a[rang(c)] - 1) * 3 + (niveau ? 0 : r() * 4); if (u < bs) { bs = u; b = i; } }); ud.push(h.splice(b, 1)[0]); }
  return ud;
}
const RH = { TOER, TIER, START, RAEKKE, TITLER, rang, titel, sorter, nytSpil, giv, afleverBedste, givRetur, lovlige, laeg, pas, udvalg, vaelg, vaelgRetur, aktive, antalAf };
if (typeof module !== 'undefined' && module.exports) module.exports = RH; else rod.RH = RH;
})(typeof globalThis !== 'undefined' ? globalThis : this);
