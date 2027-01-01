/* Uni – reglerne. Ren logik uden skærm, så den kan køre hos værten og testes alene.
   Kort er tal 0-107. farve: 0 rød, 1 gul, 2 grøn, 3 blå, 4 uden farve.
   værdi: 0-9 tal, 10 katten (spring over), 11 vejrhanen (vend), 12 to æg (+2), 13 påfuglen (vælg farve), 14 gøgen (+4 og vælg farve) */
(function (G) {
'use strict';
const farve = c => c >= 100 ? 4 : c / 25 | 0;
const vaerdi = c => c >= 104 ? 14 : c >= 100 ? 13 : (c % 25) > 12 ? c % 25 - 12 : c % 25;
const point = c => { const v = vaerdi(c); return v > 12 ? 50 : v > 9 ? 20 : v; };
const STANDARD = { ens: false, stabl: false, til: false, byt: false, frit: false, maal: 0 };
const START = 7;

function bland(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = rng() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function nytSpil(n, regler, rng) {
  return { n, regler: Object.assign({}, STANDARD, regler), hand: [], bunke: [], smid: [], farve: 0, retning: 1, tur: 0, giver: (rng || Math.random)() * n | 0, fase: 'slut', trukket: null, straf: 0, strafV: 0, uni: [], saarbar: -1, point: Array(n).fill(0), sejre: Array(n).fill(0), mangler: [], runde: 0, vinder: -1 };
}
function giv(S, rng) {
  rng = rng || Math.random; const n = S.n;
  S.runde++; S.giver = (S.giver + 1) % n; S.retning = 1; S.straf = 0; S.strafV = 0; S.trukket = null; S.saarbar = -1; S.vinder = -1; S.fase = 'tur';
  S.uni = Array(n).fill(false); S.mangler = Array.from({ length: n }, () => [0, 0, 0, 0]);
  S.bunke = bland(Array.from({ length: 108 }, (_, i) => i), rng); S.hand = Array.from({ length: n }, () => S.bunke.splice(-START));
  let i = S.bunke.length - 1; while (vaerdi(S.bunke[i]) > 9) i--; // første kort er altid et tal
  S.smid = S.bunke.splice(i, 1); S.farve = farve(S.smid[0]); S.tur = (S.giver + 1) % n;
}
const top = S => S.smid[S.smid.length - 1];
const naeste = (S, p, k) => (((p + S.retning * (k === undefined ? 1 : k)) % S.n) + S.n) % S.n;

/* hvorfor kortet ikke må lægges – eller null, hvis det må */
function nej(S, p, c) {
  const f = farve(c), v = vaerdi(c), t = top(S);
  if (S.fase === 'trukket' && c !== S.trukket) return 'trukket';
  if (S.straf) return v === S.strafV || (v === 14 && S.strafV === 12) ? null : 'straf'; // +4 må lægges på +2, men ikke omvendt
  if (f === 4) return v === 14 && !S.regler.frit && S.hand[p].some(k => farve(k) === S.farve) ? 'goeg' : null;
  return f === S.farve || (farve(t) < 4 && v === vaerdi(t)) ? null : 'passer';
}
const lovlige = (S, p) => S.hand[p].filter(c => !nej(S, p, c));

function tag(S, p, k, rng) { // flyt k kort fra bunken til hånden; blander de lagte kort, når bunken er tom
  const ids = []; let blandet = false;
  while (ids.length < k) {
    if (!S.bunke.length) { if (S.smid.length < 2) break; const t = S.smid.pop(); S.bunke = bland(S.smid, rng || Math.random); S.smid = [t]; blandet = true; }
    ids.push(S.bunke.pop());
  }
  S.hand[p].push(...ids); if (S.hand[p].length !== 1) S.uni[p] = false;
  return { ids, blandet };
}
function traekEv(S, ev, p, k, hvorfor, rng) { const r = tag(S, p, k, rng); if (r.blandet) ev.push({ e: 'bland' }); ev.push({ e: 'traek', p, k: r.ids.length, ids: r.ids, hvorfor }); return r.ids; }
function videre(S, k) { S.fase = 'tur'; S.trukket = null; S.tur = naeste(S, S.tur, k === undefined ? 1 : k); }
function slut(S, p, ev) {
  S.vinder = p; S.fase = 'slut'; S.sejre[p]++; S.saarbar = -1; S.trukket = null;
  const sum = S.hand.reduce((a, h) => a + h.reduce((b, c) => b + point(c), 0), 0); S.point[p] += sum; ev.push({ e: 'slut', p, sum });
}

/* Én handling fra den, der har tur. Giver en liste med hændelser, eller null, hvis det ikke må gøres. */
function goer(S, p, a, rng) {
  if (!a || S.fase === 'slut' || S.tur !== p) return null;
  const ev = [], n = S.n, R = S.regler;
  if (a.a === 'traek') {
    if (S.fase !== 'tur') return null; S.saarbar = -1;
    if (S.straf) { const k = S.straf; S.straf = 0; traekEv(S, ev, p, k, 'straf', rng); videre(S); return ev; }
    const f = S.farve, kunne = lovlige(S, p).length; if (!kunne) S.mangler[p][f]++;
    let sidst = null; const alle = []; let blandet = false;
    for (let i = 0; i < (R.til ? 60 : 1); i++) { const r = tag(S, p, 1, rng); blandet = blandet || r.blandet; if (!r.ids.length) break; sidst = r.ids[0]; alle.push(sidst); if (!nej(S, p, sidst)) break; }
    if (blandet) ev.push({ e: 'bland' });
    ev.push({ e: 'traek', p, k: alle.length, ids: alle, hvorfor: 'selv' });
    if (sidst !== null && !nej(S, p, sidst)) { S.fase = 'trukket'; S.trukket = sidst; } else videre(S);
    return ev;
  }
  if (a.a === 'behold') { if (S.fase !== 'trukket') return null; S.saarbar = -1; ev.push({ e: 'behold', p }); videre(S); return ev; }
  if (a.a !== 'laeg') return null;
  // cs: et eller flere kort med samme tal eller tegn. Det første skal passe, og det sidste ligger øverst og bestemmer farven
  const h = S.hand[p], cs = Array.isArray(a.cs) && a.cs.length ? a.cs.slice() : [a.c], m = cs.length; if ((m > 1 && !R.ens) || new Set(cs).size !== m || cs.some(k => !h.includes(k) || vaerdi(k) !== vaerdi(cs[0])) || nej(S, p, cs[0])) return null;
  const c = cs[m - 1], v = vaerdi(c), f = farve(c); if (f === 4 && !(a.farve >= 0 && a.farve <= 3 && a.farve === (a.farve | 0))) return null;
  const bytter = R.byt && v === 7 && h.length > m, med = bytter ? (n === 2 ? 1 - p : a.med) : -1;
  if (bytter && !(med >= 0 && med < n && med !== p && med === (med | 0))) return null;
  S.saarbar = -1; cs.forEach(k => h.splice(h.indexOf(k), 1)); S.smid.push(...cs); S.farve = f < 4 ? f : a.farve; S.fase = 'tur'; S.trukket = null; S.mangler[p][S.farve] = 0;
  ev.push({ e: 'laeg', p, c, cs, farve: S.farve, igen: h.length });
  if (h.length === 1) { if (S.uni[p]) ev.push({ e: 'uni', p }); else S.saarbar = p; } else S.uni[p] = false;
  let spring = 1;
  if (v === 10) { const g = Math.min(m, n - 1); for (let q = 1; q <= g; q++) ev.push({ e: 'spring', p: naeste(S, p, q) }); spring = g + 1; }
  else if (v === 11) { if (m % 2) S.retning *= -1; if (m % 2 || n > 2) ev.push({ e: 'vend', r: S.retning, lige: !(m % 2) }); if (n === 2) { ev.push({ e: 'spring', p: naeste(S, p) }); spring = 2; } }
  else if (v === 12 || v === 14) {
    const k = (v === 12 ? 2 : 4) * m, off = naeste(S, p);
    if (R.stabl && h.length) { S.straf += k; S.strafV = v; ev.push({ e: 'straf', p: off, k: S.straf }); }
    else { traekEv(S, ev, off, S.straf + k, 'straf', rng); S.straf = 0; spring = 2; }
  }
  if (!h.length) { S.tur = p; S.straf = 0; slut(S, p, ev); return ev; }
  if (R.byt && (v === 7 || v === 0)) {
    if (v === 7) { [S.hand[p], S.hand[med]] = [S.hand[med], S.hand[p]];[S.mangler[p], S.mangler[med]] = [S.mangler[med], S.mangler[p]]; ev.push({ e: 'byt', p, med }); }
    else { const g = S.hand.slice(), m = S.mangler.slice(); for (let q = 0; q < n; q++) { S.hand[naeste(S, q)] = g[q]; S.mangler[naeste(S, q)] = m[q]; } ev.push({ e: 'rundt', r: S.retning }); }
    S.saarbar = -1; for (let q = 0; q < n; q++) S.uni[q] = S.hand[q].length === 1; // ingen kan fanges for et kort, de har fået af andre
  }
  videre(S, spring); return ev;
}
/* kan man nå ned på ét kort i den her tur? */
const kanUni = (S, p) => { const h = S.hand[p], k = h.length; return k === 2 || (k > 2 && !!S.regler.ens && lovlige(S, p).some(c => h.filter(x => vaerdi(x) === vaerdi(c)).length >= k - 1)); };
/* Sig "Uni!": før man lægger sit næstsidste kort, eller bagefter, hvis ingen nåede at opdage det */
function sigUni(S, p) {
  if (S.fase === 'slut' || S.uni[p]) return null; const k = S.hand[p].length;
  if (k === 1) { S.uni[p] = true; if (S.saarbar === p) S.saarbar = -1; return [{ e: 'uni', p }]; }
  if (S.tur === p && kanUni(S, p)) { S.uni[p] = true; return [{ e: 'klaruni', p }]; }
  return null;
}
function fang(S, af, rng) {
  const p = S.saarbar; if (S.fase === 'slut' || p < 0 || af === p) return null;
  S.saarbar = -1; const ev = [{ e: 'fang', p, af }]; traekEv(S, ev, p, 2, 'fang', rng); return ev;
}

// ---------- computeren ----------
/* Kender kun sine egne kort, antallet hos de andre, og hvilke farver de har måttet trække på. */
function vaelg(S, p, niv, rng) {
  rng = rng || Math.random; const h = S.hand[p], lov = lovlige(S, p), R = S.regler;
  if (S.fase === 'trukket' && (!lov.length || (niv === 2 && vaerdi(S.trukket) > 12 && h.length > 3 && S.hand[naeste(S, p)].length > 3 && rng() < .5))) return { a: 'behold' };
  if (!lov.length) return { a: 'traek' };
  const off = naeste(S, p), truet = Math.min(...S.hand.map((x, q) => q === p ? 99 : x.length)), antal = [0, 0, 0, 0]; h.forEach(c => { if (farve(c) < 4) antal[farve(c)]++; });
  const bedsteFarve = uden => { const a = [0, 0, 0, 0]; h.forEach(c => { if (c !== uden && farve(c) < 4) a[farve(c)] += 1 + (niv ? point(c) / 40 : 0); }); return a.map((x, f) => [x + (niv === 2 ? Math.min(3, S.mangler[off][f]) * (S.hand[off].length < 4 ? 1.6 : .5) : 0) + rng() * (niv ? .3 : 2), f]).sort((x, y) => y[0] - x[0])[0][1]; };
  let c;
  if (niv === 0) c = lov[rng() * lov.length | 0];
  else {
    const naer = S.hand[off].length;
    c = lov.map(k => {
      const f = farve(k), v = vaerdi(k); let s = rng() * .4;
      if (f < 4) { s += 3 + antal[f] * .45; if (v > 9) s += naer <= 2 ? 5 : niv === 2 ? .6 : 1; else s += v * .07; if (niv === 2) s += Math.min(3, S.mangler[off][f]) * (naer < 4 ? 1.2 : .3); if (R.byt && v === 7) s += truet < h.length - 1 ? 6 : -4; if (R.byt && v === 0) s += S.hand[naeste(S, p, -1)].length < h.length - 1 ? 4 : -3; if (v === 11 && S.hand[naeste(S, p, -1)].length <= 2 && naer > 2) s -= 4; }
      else { s += v === 14 ? (naer <= 2 ? 8 : 0) : (naer <= 2 ? 2 : .5); if (h.length <= 2) s += 3; if (truet <= 2) s += 2; }
      if (R.ens && v < 13) s += (h.filter(x => vaerdi(x) === v).length - 1) * 1.600; // flere ens på én gang
      return [s, k];
    }).sort((x, y) => y[0] - x[0])[0][1];
  }
  const ud = { a: 'laeg', c };
  if (R.ens) {
    const v = vaerdi(c); let m = h.filter(k => k !== c && vaerdi(k) === v); const igen = h.length - 1 - m.length;
    if (niv === 0) { if (rng() < .5) m = m.slice(0, rng() * (m.length + 1) | 0); } else if (v === 13) { if (igen > 1) m = []; } else if (v === 14 && !S.straf && S.hand[off].length > 3 && igen > 2) m = [];
    if (m.length) { // den farve, man har flest af bagefter, skal ligge øverst
      const alle = [c].concat(m), rest = [0, 0, 0, 0]; h.forEach(k => { if (farve(k) < 4 && !alle.includes(k)) rest[farve(k)]++; });
      for (const o of alle.slice().sort((x, y) => (rest[farve(y)] || 0) - (rest[farve(x)] || 0))) { const foerst = alle.find(k => k !== o && lov.includes(k)); if (foerst !== undefined) { ud.cs = [foerst].concat(alle.filter(k => k !== foerst && k !== o), o); ud.c = foerst; break; } }
    }
  }
  if (farve(c) === 4) ud.farve = bedsteFarve(c);
  if (R.byt && vaerdi(c) === 7 && h.length > (ud.cs ? ud.cs.length : 1)) { const a = S.hand.map((x, q) => [x.length, q]).filter(x => x[1] !== p); ud.med = niv ? a.sort((x, y) => x[0] - y[0])[0][1] : a[rng() * a.length | 0][1]; }
  return ud;
}
const GLEMMER = [.35, .17, .05], OPDAGER = [.3, .55, .85];

/* Spillet set fra én plads: egne kort, men kun antal hos de andre. Pladserne drejes, så man selv er nummer 0. */
const rot = (S, mig, p) => p < 0 ? p : (p - mig + S.n) % S.n;
function set(S, mig) {
  const r = a => a.map((_, i) => a[(mig + i) % S.n]), slutter = S.fase === 'slut';
  return { n: S.n, regler: S.regler, h: (S.hand[mig] || []).slice(), antal: r(S.hand.map(x => x.length)), aabne: slutter ? r(S.hand.map(x => x.slice())) : null, top: top(S), under: S.smid.slice(-4, -1), farve: S.farve, retning: S.retning, tur: rot(S, mig, S.tur), fase: S.fase, trukket: S.tur === mig ? S.trukket : null, straf: S.straf, strafV: S.strafV, uni: r(S.uni), saarbar: rot(S, mig, S.saarbar), point: r(S.point), sejre: r(S.sejre), bunke: S.bunke.length, runde: S.runde, vinder: rot(S, mig, S.vinder) };
}
function setEv(S, ev, mig) {
  return ev.map(e => { const o = Object.assign({}, e); for (const k of ['p', 'med', 'af']) if (o[k] !== undefined) o[k] = rot(S, mig, o[k]); if (o.e === 'traek' && o.p !== 0) delete o.ids; return o; });
}
/* hvad en skærm må gøre, regnet ud af det, den selv kan se */
const fraSet = v => ({ n: v.n, regler: v.regler, hand: [v.h], smid: [v.top], farve: v.farve, fase: v.fase, trukket: v.trukket, straf: v.straf, strafV: v.strafV });
const faerdig = S => S.fase === 'slut' && (!S.regler.maal || S.point[S.vinder] >= S.regler.maal);
G.UniRegler = { farve, vaerdi, point, STANDARD, nytSpil, giv, top, naeste, nej, lovlige, goer, kanUni, sigUni, fang, vaelg, set, setEv, fraSet, faerdig, GLEMMER, OPDAGER };
})(typeof window === 'undefined' ? globalThis : window);
