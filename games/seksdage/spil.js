(function () {
'use strict';
const $ = id => document.getElementById(id), { DAGE } = SD, { kort, BAG, rytter, navn, FNAVN, FORM } = TEGN;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FARVER = ['#d2342b', '#2f6fc0', '#2f9150', '#e07b1a', '#7d4aa8', '#148a94', '#d14f8c'];
const NAVNE = ['Egon', 'Gerda', 'Bent', 'Karla', 'Verner', 'Ditte'];
const LS = { get(k, d) { try { const v = localStorage.getItem('seksdage.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('seksdage.' + k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem('seksdage.' + k); } catch (e) {} } };
const VALG = Object.assign({ mod: 3, niv: 1, syvere: 'spil', lyd: true }, LS.get('valg', {}));
let stat = LS.get('stat', { koert: 0, vundet: 0 });
function mitNavn() { try { const a = JSON.parse(localStorage.getItem('spil.aktiv') || 'null'), l = JSON.parse(localStorage.getItem('spil.spillere') || '[]'), p = l.find(x => x.id === a); if (p) return p.navn; } catch (e) {} return 'Dig'; }
let S = null, navne = [], loeb = 0, G = null, bordet = [], els = new Map(), ryt = [], venter = null, valgCb = null, pasCb = null;
let MP = null; // spil mod hinanden: værten styrer spillet, gæsterne får tilstanden set fra deres egen plads
const ID = ['k', 'r', 'h', 's'];

// ---------- lyd ----------
let AC = null;
function audio() { if (!VALG.lyd) return; try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function tone(f, d, v, type, t0) { if (!AC || !VALG.lyd) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (t0 || 0); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) {} }
function sus(d, v, f, t0, lang) { if (!AC || !VALG.lyd) return; try { const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (lang ? Math.sin(Math.PI * i / n) : Math.pow(1 - i / n, 3)); const s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = v; s.connect(q).connect(g).connect(AC.destination); s.start(AC.currentTime + (t0 || 0)); } catch (e) {} }
const lyd = {
  kort() { sus(.07, .5, 2300); sus(.05, .35, 700); }, giv() { sus(.045, .22, 2800); }, saml() { sus(.16, .22, 1300); },
  straf(mig) { tone(mig ? 190 : 250, .28, mig ? .16 : .07, 'triangle'); tone(mig ? 140 : 190, .34, mig ? .16 : .06, 'triangle', .09); },
  klokke() { for (let k = 0; k < 5; k++) for (const [m, v] of [[1, .13], [2.41, .07], [3.9, .04], [5.3, .02]]) tone(880 * m, .75, v, 'sine', k * .17); },
  start() { [523, 659, 784].forEach((f, i) => tone(f, .22, .1, 'triangle', i * .11)); },
  jubel() { sus(2.6, .5, 1100, 0, true); sus(2.2, .35, 1900, .2, true); [523, 659, 784, 1047].forEach((f, i) => tone(f, .4, .1, 'triangle', i * .14)); },
  nej() { tone(160, .1, .1, 'square'); }
};
function visLyd() { $('blyd').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500H7.500L12 5.500V18.500L7.500 14.500H4Z" fill="currentColor"/>${VALG.lyd ? '<path d="M15.500 9Q17.500 12 15.500 15M18 6.500Q22 12 18 17.500"/>' : '<path d="M16 9.500L21 14.500M21 9.500L16 14.500"/>'}</svg>`; $('blyd').setAttribute('aria-pressed', VALG.lyd); $('blyd').setAttribute('aria-label', VALG.lyd ? 'Slå lyd fra' : 'Slå lyd til'); }

// ---------- opstilling ----------
const klem = (x, a, b) => Math.max(a, Math.min(b, x));
function langsBane(u) { // punkt midt på træet, u=0 er nederst i midten, med uret
  const { x, y, w, h, r } = G.midt, lh = w - 2 * r, lv = h - 2 * r, q = Math.PI * r / 2, om = 2 * lh + 2 * lv + 4 * q; let d = u * om;
  const led = [[lh / 2, t => [x + w / 2 - t, y + h]], [q, t => { const a = Math.PI / 2 + t / r; return [x + r + Math.cos(a) * r, y + h - r + Math.sin(a) * r]; }], [lv, t => [x, y + h - r - t]], [q, t => { const a = Math.PI + t / r; return [x + r + Math.cos(a) * r, y + r + Math.sin(a) * r]; }], [lh, t => [x + r + t, y]], [q, t => { const a = -Math.PI / 2 + t / r; return [x + w - r + Math.cos(a) * r, y + r + Math.sin(a) * r]; }], [lv, t => [x + w, y + r + t]], [q, t => { const a = t / r; return [x + w - r + Math.cos(a) * r, y + h - r + Math.sin(a) * r]; }], [lh / 2, t => [x + w - r - t, y + h]]];
  for (const [l, f] of led) { if (d <= l) return f(d); d -= l; } return led[0][1](0);
}
function maal() {
  const th = $('top').offsetHeight, W = innerWidth, H = innerHeight - th, sb = $('sb').offsetHeight; $('scene').style.top = th + 'px';
  const n = S ? S.n : VALG.mod + 1, kab = !!S && S.dag === 5, antal = Math.ceil(52 / n);
  const cw = Math.round(klem(Math.min(W * .158, H * .118), 44, 96)), ch = Math.round(cw * 1.43);
  document.documentElement.style.setProperty('--cw', cw + 'px'); document.documentElement.style.setProperty('--ch', ch + 'px');
  const prRaek = Math.max(5, Math.floor((W - 20 - cw) / (cw * .62)) + 1), raekker = Math.ceil((n === 3 ? 17 : { 4: 13, 5: 10, 6: 8, 7: 7 }[n]) / prRaek);
  const haandH = ch + (raekker - 1) * ch * .6 + 16 + Math.max(sb, 8), bh = H - haandH - 30, bw = Math.min(W - 10, Math.max(bh * 1.75, Math.min(W - 10, 420)));
  const ud = { x: (W - bw) / 2, y: 4, w: bw, h: bh }, t = kab ? { v: 13, o: 74, n: 70 } : { v: 66, o: 72, n: 72 };
  const ind = { x: ud.x + t.v, y: ud.y + t.o, w: ud.w - 2 * t.v, h: ud.h - t.o - t.n }; ind.r = kab ? 14 : Math.min(ind.w, ind.h) * .4; ud.r = kab ? 26 : Math.min(ind.r + 62, ud.w / 2, ud.h / 2);
  G = { W, H, cw, ch, n, kab, prRaek, haandH, ud, ind, sb, midt: { x: ud.x + t.v / 2, y: ud.y + t.o / 2, w: ud.w - t.v, h: ud.h - (t.o + t.n) / 2, r: kab ? 20 : (ind.r + ud.r) / 2 } };
  G.ry = [[ud.x + ud.w / 2, ud.y + ud.h - t.n / 2 + 1]];
  const a = { 3: .33, 4: .25, 5: .205, 6: .185, 7: .17 }[n];
  for (let p = 1; p < n; p++) G.ry.push(kab ? [ud.x + 8 + (ud.w - 16) * (p - .5) / (n - 1), ud.y + 37] : langsBane(n === 2 ? .5 : a + (1 - 2 * a) * (p - 1) / (n - 2)));
  const cx = ind.x + ind.w / 2, cy = ind.y + ind.h / 2; G.cx = cx; G.cy = cy;
  const rx = Math.min(ind.w / 2 - cw / 2 - 6, cw * 1.75), ry = Math.min(ind.h / 2 - ch / 2 - 6, ch * 1.45);
  G.bord = G.ry.map(([x, y]) => { const dx = (x - cx) / (ud.w / 2), dy = (y - cy) / (ud.h / 2), l = Math.hypot(dx, dy) || 1; return [cx + dx / l * rx, cy + dy / l * ry]; });
  if (kab) { const kw = Math.min(cw * 1.15, (ind.w - 44) / 3, (ind.h - 34) / 4 / 1.43), k2 = kw * 1.43, gab = Math.min(18, (ind.w - 3 * kw) / 2 - 4), rgab = Math.min(k2 * .14, (ind.h - 16 - 4 * k2) / 3), y0 = cy - (4 * k2 + 3 * rgab) / 2 + k2 / 2; G.kab = { s: kw / cw, kw, kh: k2, gab, x: cx, y: i => y0 + i * (k2 + rgab) }; }
  $('status').style.top = (ud.y + ud.h + 3) + 'px'; $('pas').style.top = (H - haandH + (haandH - Math.max(sb, 8)) / 2 - 28) + 'px';
}
const SOEJLE = [3, 2, 0, 1]; // spar, hjerter, klør, ruder (rækker oppefra)
const kabPlads = c => { const f = c / 13 | 0, v = c % 13, d = v === 12 ? -6 : v - 5; return [G.kab.x + Math.sign(d) * (G.kab.kw + G.kab.gab), G.kab.y(SOEJLE.indexOf(f)), 10 + Math.abs(d)]; }; // 7 i midten, 8..konge i bunke til højre, 6..es i bunke til venstre, stablet lige oven på hinanden

function tegnBane() {
  const cv = $('bane'), d = Math.min(devicePixelRatio || 1, 2.5), x = cv.getContext('2d'); cv.width = G.W * d; cv.height = G.H * d; x.setTransform(d, 0, 0, d, 0, 0);
  const rr = (o, i) => { x.beginPath(); const r = Math.max(2, o.r - i); if (x.roundRect) x.roundRect(o.x + i, o.y + i, o.w - 2 * i, o.h - 2 * i, r); else x.rect(o.x + i, o.y + i, o.w - 2 * i, o.h - 2 * i); };
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#14212b'; x.fillRect(0, 0, G.W, G.H);
  // publikum i hjørnerne
  const pub = ['#46606f', '#6d5a4a', '#7a3b36', '#3c5f86', '#80754e', '#55665c'];
  if (!G.kab) for (let yy = 4, k = 0; yy < G.ud.y + G.ud.h; yy += 9, k++) for (let xx = (k % 2) * 5; xx < G.W; xx += 10) { x.fillStyle = pub[r() * 6 | 0]; x.globalAlpha = .5 + r() * .35; x.beginPath(); x.arc(xx + r() * 2, yy + r() * 2, 2.700, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  rr(G.ud, -3); x.fillStyle = '#14212b'; x.fill(); rr(G.ud, -1.500); x.strokeStyle = '#f4f1e8'; x.lineWidth = 2; x.stroke();
  x.save(); rr(G.ud, 0); x.clip();
  x.fillStyle = '#e2b87e'; x.fillRect(G.ud.x, G.ud.y, G.ud.w, G.ud.h);
  // brædder langs banen: mellem yder- og inderkant
  const bl = q => ({ x: G.ud.x + (G.ind.x - G.ud.x) * q, y: G.ud.y + (G.ind.y - G.ud.y) * q, w: G.ud.w + (G.ind.w - G.ud.w) * q, h: G.ud.h + (G.ind.h - G.ud.h) * q, r: G.ud.r + (G.ind.r - G.ud.r) * q });
  const N = G.kab ? 6 : 17;
  for (let i = 0; i < N; i++) { const o = bl(i / N); rr(o, 0); x.fillStyle = `hsl(${33 + r() * 4},${58 + r() * 8}%,${72 - i * .75 + r() * 4}%)`; x.fill(); x.strokeStyle = 'rgba(110,66,22,.28)'; x.lineWidth = .8; x.stroke(); }
  const streg = (q, c, b) => { rr(bl(q), 0); x.strokeStyle = c; x.lineWidth = b; x.stroke(); };
  streg(.5, 'rgba(47,111,176,.75)', 2); streg(.76, 'rgba(200,45,36,.85)', 2); streg(.84, 'rgba(22,34,44,.85)', 2);
  streg(.945, '#3e86c6', G.kab ? 3 : 7);
  x.restore();
  // indercirkel
  const g = x.createRadialGradient(G.cx, G.cy, 10, G.cx, G.cy, Math.max(G.ind.w, G.ind.h) * .65); g.addColorStop(0, '#2a7058'); g.addColorStop(1, '#174838');
  rr(G.ind, 0); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(8,30,22,.6)'; x.lineWidth = 2; x.stroke();
  if (G.kab) {
    for (let f = 0; f < 4; f++) for (const c of [f * 13 + 4, f * 13 + 5, f * 13 + 6]) { const [kx, ky] = kabPlads(c), { kw, kh } = G.kab; x.save(); x.translate(kx, ky); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.500; x.beginPath(); x.roundRect ? x.roundRect(-kw / 2, -kh / 2, kw, kh, kw * .09) : x.rect(-kw / 2, -kh / 2, kw, kh); x.stroke(); if (c % 13 === 5) { const m = kw * .5 / 20; x.scale(m, m); x.translate(-10, -10); x.fillStyle = 'rgba(255,255,255,.32)'; x.fill(new Path2D(FORM[f])); } x.restore(); }
  } else if (S && S.dag >= 0) { // omgangens nummer malet på gulvet
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${Math.min(150, G.ind.h * .36)}px Rytter,Arial Narrow,sans-serif`; x.fillStyle = 'rgba(255,255,255,.13)'; x.fillText(S.dag + 1, G.cx, G.cy);
  }
}

// ---------- ryttere og kort på skærmen ----------
function lavRyttere() {
  $('lag').innerHTML = ''; els = new Map(); bordet = []; venterStik = false;
  ryt = navne.map((nv, p) => { const e = document.createElement('div'); e.className = 'ry'; e.style.zIndex = 40; e.innerHTML = `<span class="an" hidden></span>${rytter(FARVER[p])}<span class="pl"><span class="nv">${esc(nv)}</span><span class="to"></span></span><span class="dg" hidden></span>`; $('lag').appendChild(e); return e; });
}
function visRyttere() {
  ryt.forEach((e, p) => {
    const [x, y] = G.ry[p]; e.style.transform = `translate(${x}px,${y}px)`; e.classList.toggle('smal', G.kab && G.ud.w / (S.n - 1) < 76); e.classList.toggle('v', p > 0 && (G.kab || x > G.cx - 20)); e.classList.toggle('tur', S.fase === 'spil' && S.tur === p && !venterStik);
    e.querySelector('.to').textContent = SD.total(S, p); const nu = S.fase === 'spil' ? S.point[p] : 0, d = e.querySelector('.dg'); d.hidden = !nu; d.textContent = '+' + nu;
    const a = e.querySelector('.an'); a.hidden = !(S.dag === 5 && S.fase === 'spil' && p); a.textContent = S.hand.length ? S.hand[p].length : ''; e.classList.toggle('ude', S.dag === 5 && S.fase === 'spil' && !S.hand[p].length);
  });
}
let venterStik = false;
function saet(e, x, y, rot, sk) { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot || 0}deg) scale(${sk === undefined ? 1 : sk})`; }
function kortEl(c, x, y, sk) {
  let e = els.get(c); if (e) return e; const f = c / 13 | 0; e = document.createElement('div'); e.className = 'k straks' + (f === 1 || f === 2 ? ' r' : ''); e.innerHTML = kort(c); e.dataset.c = c; e.setAttribute('aria-label', navn(c));
  if (x !== undefined) saet(e, x, y, 0, sk); $('lag').appendChild(e); els.set(c, e); void e.offsetWidth; e.classList.remove('straks'); return e;
}
function haandPlads(n) { // pladser til n kort
  const ud = [], r = Math.ceil(n / G.prRaek), bund = G.H - Math.max(G.sb, 8) - G.ch / 2 - 2; let i = 0;
  for (let k = 0; k < r; k++) { const m = Math.ceil((n - i) / (r - k)), skr = Math.min(G.cw + 4, (Math.min(G.W - 16, 900) - G.cw) / Math.max(1, m - 1)), x0 = G.W / 2 - skr * (m - 1) / 2; for (let j = 0; j < m; j++, i++) ud.push([x0 + j * skr, bund - (r - 1 - k) * G.ch * .6]); }
  return ud;
}
function visHaand(lov) {
  const h = S.hand[0], pl = haandPlads(h.length);
  h.forEach((c, i) => { const e = kortEl(c, G.cx, G.cy, .4), ok = !lov || lov.includes(c); e.style.zIndex = 20 + i; e.classList.toggle('min', !!lov && ok); e.classList.toggle('daempet', !!lov && !ok); if (lov && ok) { e.setAttribute('role', 'button'); e.tabIndex = 0; } else { e.removeAttribute('role'); e.tabIndex = -1; } saet(e, pl[i][0], pl[i][1] - (lov && ok && lov.length < h.length ? 7 : 0)); });
}
function visKabale() { for (const c of S.set) { const e = kortEl(c, G.cx, G.cy, .4), [x, y, z] = kabPlads(c); e.style.zIndex = 2 + z; e.classList.remove('min', 'daempet'); e.tabIndex = -1; e.removeAttribute('role'); saet(e, x, y, 0, G.kab.s); } }
function visBord() { bordet.forEach(({ p, c }) => { const [x, y] = G.bord[p], e = kortEl(c, G.ry[p][0], G.ry[p][1], .3); e.style.zIndex = 3 + Math.round(12 * klem((y - G.ind.y) / G.ind.h, 0, 1)); saet(e, x, y, ((c * 7) % 11) - 5, G.n > 5 ? .92 : 1); }); }
function visAlt(lov) { visRyttere(); if (S.fase === 'spil') { if (S.dag === 5) visKabale(); else visBord(); visHaand(lov); } }
function top() { const D = S && S.dag >= 0 ? DAGE[SD.regelNr(S)] : null; $('dag').innerHTML = D ? `<b>${D.navn}</b><span>${S.dag + 1}. omgang, ${D.tekst}</span>` : '<b>6-dagesløb</b><span></span>'; $('btav').style.display = S ? '' : 'none'; for (const e of $('dag').children) { e.style.fontSize = ''; let z = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth && z > 12) e.style.fontSize = (z -= .5) + 'px'; } }
function status(t, min) { $('status').textContent = t || ''; $('status').className = min ? 'min' : ''; }
function flyv(p, t) { const e = document.createElement('div'); e.className = 'fl'; e.textContent = t; e.style.left = G.ry[p][0] + 'px'; e.style.top = (G.ry[p][1] < 110 ? G.ry[p][1] + 6 : G.ry[p][1] - 40) + 'px'; $('lag').appendChild(e); setTimeout(() => e.remove(), 1300); }
function vent(ms) { return new Promise(r => { const t = setTimeout(f, ms); function f() { clearTimeout(t); venter = null; r(); } venter = f; }); }
const rigtigVent = ms => new Promise(r => setTimeout(r, ms));
function gem() { if (!MP) LS.set('spil', { S, navne, niv: VALG.niv }); }

// ---------- spillets gang ----------
async function givKort(id) {
  lavRyttere(); maal(); tegnBane(); top(); const h = S.hand[0].slice(), ls = S.hand; S.hand = ls.slice(); visRyttere(); if (S.dag === 5) visKabale();
  const pl = haandPlads(h.length), m = Math.max(...ls.map(x => x.length));
  for (let i = 0; i < m; i++) {
    if (id !== loeb) return;
    if (i < h.length) { const e = kortEl(h[i], G.cx, G.cy, .5); e.style.zIndex = 20 + i; saet(e, pl[i][0], pl[i][1]); }
    if (i % 3 === 0) for (let p = 1; p < S.n; p++) { const b = document.createElement('div'); b.className = 'k bag straks'; b.innerHTML = BAG; b.style.zIndex = 2; saet(b, G.cx, G.cy, 0, .5); $('lag').appendChild(b); void b.offsetWidth; b.classList.remove('straks'); saet(b, G.ry[p][0], G.ry[p][1], p * 40, .25); b.style.opacity = .2; setTimeout(() => b.remove(), 320); }
    lyd.giv(); await rigtigVent(42);
  }
  await rigtigVent(260);
}
function valgKort(lov) { return new Promise(r => { valgCb = c => { if (!lov.includes(c)) { const e = els.get(c); lyd.nej(); if (e) { e.classList.remove('nej'); void e.offsetWidth; e.classList.add('nej'); } return; } valgCb = null; r(c); }; }); }

// ---------- spil mod hinanden ----------
const rotP = (p, mit, n) => (p - mit + n) % n;
function roteretNavne(mit) { return MP.seats.map((_, i) => i === 0 ? 'Dig' : MP.seats[(mit + i) % S.n].navn); }
function roteretState(mit) {
  const s = JSON.parse(JSON.stringify(S)), n = s.n, r = a => a.map((_, i) => a[(mit + i) % n]);
  s.hand = r(s.hand).map((h, i) => i === 0 ? h : h.map(() => -1)); // de andres kort sendes ikke med, kun antallet
  s.point = r(s.point); if (s.stik) s.stik = r(s.stik); if (s.pas) s.pas = r(s.pas);
  s.ikke = s.ikke.map(() => []); s.tavle = s.tavle.map(row => r(row));
  s.bord = s.bord.map(x => ({ p: rotP(x.p, mit, n), c: x.c }));
  s.tur = rotP(s.tur, mit, n); s.giver = rotP(s.giver, mit, n); if (s.foerst !== undefined) s.foerst = rotP(s.foerst, mit, n);
  return s;
}
function roteretEv(ev, mit) {
  if (!ev) return null; const n = S.n, e = Object.assign({}, ev);
  if (e.p !== undefined) e.p = rotP(e.p, mit, n);
  if (e.stik) e.stik = Object.assign({}, e.stik, { vinder: rotP(e.stik.vinder, mit, n), bord: e.stik.bord.map(x => ({ p: rotP(x.p, mit, n), c: x.c })) });
  return e;
}
function mpSendGaester(type, ev) {
  if (!MP || !MP.vaert) return; MP.seq++;
  MP.seats.forEach((seat, i) => { if (i && seat.type === 'menneske' && seat.id !== undefined && !seat.ude) Net.send({ t: type, seq: MP.seq, S: roteretState(i), navne: roteretNavne(i), ev: roteretEv(ev, i) }, seat.id); });
}
const mpBroadcast = ev => mpSendGaester('state', ev);
function ventGaest(p, lov) { return new Promise(r => { MP.ventTraek = { p, lov, resolve: r }; }); }
function mpModtag(d, fra) {
  if (!MP || !MP.vaert || !d) return;
  const seat = MP.seats.findIndex(x => x.id === fra);
  if (seat < 0 || !MP.ventTraek || MP.ventTraek.p !== seat || S.tur !== seat) return;
  const lov = MP.ventTraek.lov;
  if (d.t === 'traek' && lov.includes(d.c)) { const r = MP.ventTraek.resolve; MP.ventTraek = null; r(d.c); }
  else if (d.t === 'pas' && !lov.length) { const r = MP.ventTraek.resolve; MP.ventTraek = null; r(undefined); }
}
function mpGaestVaek(id, helt) {
  if (!MP || !MP.vaert) return;
  const seat = MP.seats.findIndex(x => x.id === id); if (seat <= 0) return;
  if (MP.faseUi === 'lobby') { MP.seats.splice(seat, 1); visLobby(); mpLobbySend(); return; }
  const s = MP.seats[seat]; if (s.type !== 'menneske') return;
  s.ude = true; s.type = 'computer'; status(s.navn + ' røg af. Computeren tager over');
  if (MP.ventTraek && MP.ventTraek.p === seat) { const v = MP.ventTraek; MP.ventTraek = null; v.resolve(v.lov.length ? SD.vaelg(S, seat, VALG.niv, Math.random, 150) : undefined); }
  mpBroadcast({ ude: seat });
}
function mpLobbySend() {
  if (!MP || !MP.vaert) return;
  const liste = MP.seats.map(x => x.navn);
  MP.seats.forEach((seat, i) => { if (i && seat.id !== undefined) Net.send({ t: 'lobby', kode: MP.kode, spillere: liste, total: MP.total }, seat.id); });
}

async function koerDag(id) {
  while (id === loeb && S.fase === 'spil') {
    const p = S.tur, lov = SD.lovlige(S, p), kab = S.dag === 5, sidste = S.dag === 4 && S.hand[p].length === 1 && !S.bord.length; let c;
    if (sidste) { lyd.klokke(); status('Klokken ringer: sidste stik!'); await vent(1000); if (id !== loeb) return; }
    const menneske = MP && MP.vaert ? MP.seats[p].type === 'menneske' : p === 0;
    if (menneske && p !== 0) {
      visAlt(); status('Venter på ' + navne[p]); mpBroadcast();
      c = await ventGaest(p, lov); if (id !== loeb) return;
    } else if (p === 0) {
      if (!lov.length) { visAlt([]); status('Du kan ikke lægge et kort', true); $('pas').style.display = 'block'; await new Promise(r => { pasCb = r; }); pasCb = null; $('pas').style.display = 'none'; if (id !== loeb) return; }
      else {
        visAlt(lov); const f = S.bord.length ? S.bord[0].c / 13 | 0 : -1;
        if (kab) status(S.set.length ? 'Din tur' : 'Du har klør 7 og starter', true); else if (f < 0) status('Din tur. Du spiller ud', true); else status(S.hand[0].some(k => (k / 13 | 0) === f) ? 'Din tur. Bekend ' + FNAVN[f] : 'Din tur. Du har ingen ' + FNAVN[f] + ', så læg hvad du vil', true);
        if (S.hand[0].length === 1 && !kab) { await vent(520); c = lov[0]; } else c = await valgKort(lov);
        if (id !== loeb) return;
      }
    } else {
      visAlt(); status(navne[p] + (kab ? ' tænker' : S.bord.length ? ' lægger' : ' spiller ud')); const t0 = Date.now(); await rigtigVent(20); if (id !== loeb) return;
      c = SD.vaelg(S, p, VALG.niv, Math.random, 150); const faerdig = kab && !S.hand[0].length;
      await vent(Math.max(40, (faerdig ? 170 : kab ? 520 : S.n > 5 ? 430 : 560) - (Date.now() - t0))); if (id !== loeb) return;
    }
    if (c === undefined) { SD.pas(S, p); gem(); mpBroadcast({ pas: true, p }); flyv(p, '+5'); lyd.straf(p === 0); status(navne[p] === 'Dig' ? 'Du melder pas' : navne[p] + ' melder pas'); visAlt(); await vent(kab && !S.hand[0].length ? 260 : 700); continue; }
    if (p) kortEl(c, G.ry[p][0], G.ry[p][1], .3);
    if (!kab) bordet.push({ p, c });
    const ev = SD.spil(S, p, c); gem(); lyd.kort(); mpBroadcast({ p, c, faerdig: !!ev.faerdig, stik: ev.stik ? { vinder: ev.stik.vinder, point: ev.stik.point, bord: bordet.slice(), foer: !!ev.foer } : null });
    if (ev.stik) {
      const e = els.get(bordet.find(x => x.p === ev.stik.vinder).c), w = ev.stik.vinder; venterStik = true; visBord(); visRyttere(); if (S.hand[0].length) visHaand();
      await vent(330); if (id !== loeb) return; e.classList.add('vandt');
      if (ev.stik.point) { flyv(w, '+' + ev.stik.point); lyd.straf(w === 0); }
      status((navne[w] === 'Dig' ? 'Du' : navne[w]) + ' tager stikket' + (ev.stik.point ? ' og får ' + ev.stik.point + ' point' : ''));
      await vent(ev.stik.point ? 1250 : 950); if (id !== loeb) return;
      lyd.saml(); for (const x of bordet) { const k = els.get(x.c); els.delete(x.c); saet(k, G.ry[w][0], G.ry[w][1], 0, .12); k.style.opacity = 0; setTimeout(() => k.remove(), 330); }
      bordet = []; venterStik = false; if (ev.foer) { const rn = SD.regelNr(S); status(rn === 3 ? 'Begge sorte konger er taget. Omgangen er slut' : rn === 2 ? 'Alle fire damer er taget. Omgangen er slut' : 'Alle klør er taget. Omgangen er slut'); for (const c2 of S.hand[0]) els.get(c2).classList.add('daempet'); await vent(1500); }
      else await rigtigVent(170);
    } else {
      if (S.fase === 'spil') visAlt(); else { visRyttere(); visKabale(); }
      if (ev.faerdig && !ev.dagslut) { status((navne[p] === 'Dig' ? 'Du' : navne[p]) + ' er af med alle kort'); if (p === 0) lyd.start(); await vent(p ? 700 : 1000); }
    }
  }
  if (id !== loeb) return;
  if (S.fase === 'dagslut') { if (S.dag === 5) { status('Alle er færdige'); await vent(900); if (id !== loeb) return; } dagSlut(true); }
}
function foerer() { const t = SD.totaler(S), m = Math.min(...t); return t.map(x => x === m); }
function tavle() {
  const t = SD.totaler(S), F = S.tavle.length ? foerer() : t.map(() => false), igang = S.fase === 'spil';
  return `<table><thead><tr><th></th>${navne.map((x, p) => `<th class="${F[p] ? 'foer' : ''}">${rytter(FARVER[p])}<div>${esc(x)}</div></th>`).join('')}</tr></thead><tbody>${SD.raek(S).map((nr, d) => { const D = DAGE[nr], r = S.tavle[d] || (igang && d === S.dag ? S.point : null); return `<tr class="${d === S.dag ? 'nu' : ''}"><td>${d + 1} ${D.kort}</td>${navne.map((_, p) => r ? `<td>${r[p]}</td>` : '<td class="tom"></td>').join('')}</tr>`; }).join('')}</tbody><tfoot><tr><td>I alt</td>${t.map((x, p) => `<td class="${F[p] ? 'foer' : ''}">${x + (igang ? S.point[p] : 0)}</td>`).join('')}</tr></tfoot></table>`;
}
let arkLuk = null;
function ark(h, bind, luk) { $('arkb').innerHTML = h; $('arkb').scrollTop = 0; $('ark').classList.add('on'); arkLuk = luk || null; if (bind) bind(); const b = $('arkb').querySelector('.go,.ned'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function lukArk() { $('ark').classList.remove('on'); arkLuk = null; }
const og = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' og ' + a[a.length - 1];
const du = (x, i) => x === 'Dig' ? 'du' : x, stor = t => t[0].toUpperCase() + t.slice(1);
function dagSlut(ny) {
  const sidst = S.dag === 5, t = SD.totaler(S), F = foerer(), v = navne.filter((_, p) => F[p]), jeg = F[0]; gem();
  if (MP && MP.vaert && ny) { MP.faseUi = 'dagslut'; mpSendGaester('dagslut'); }
  const gaest = MP && !MP.vaert;
  if (sidst) {
    if (ny) { if (!MP) { stat.koert++; if (jeg) stat.vundet++; LS.set('stat', stat); LS.del('spil'); } if (jeg) lyd.jubel(); else lyd.start(); }
    const plads = 1 + t.filter(x => x < t[0]).length, mig = navne[0] === 'Dig';
    const h = jeg ? (v.length > 1 ? 'Delt sejr!' : mig ? 'Du vandt løbet!' : navne[0] + ' vandt løbet!') : og(v) + ' vandt løbet';
    ark(`<h2>${esc(h)}</h2><p>${jeg ? `${v.length > 1 ? esc(stor(og(v.map(du)))) + ' sluttede lige med ' : 'Færrest strafpoint efter seks omgange: '}${t[0]} point.` : `${mig ? 'Du' : esc(navne[0])} blev nummer ${plads} med ${t[0]} point.`}</p>${tavle()}${gaest ? '<p>Værten kan starte et nyt løb.</p><button class="ned" id="a2">Forlad spillet</button>' : '<button class="go" id="a1">Kør et nyt løb</button><button class="ned" id="a2">Menu</button>'}`, () => { if ($('a1')) $('a1').onclick = nytLoeb; $('a2').onclick = menu; });
    return;
  }
  const d = S.tavle[S.dag], m = Math.max(...d), vaerst = navne.filter((_, p) => d[p] === m);
  ark(`<h2>${S.dag + 1}. omgang er slut</h2><p>${esc(stor(og(v.map(du))))} fører med ${Math.min(...t)} point. ${esc(stor(og(vaerst.map(du))))} fik flest i omgangen: ${m}.</p>${tavle()}${gaest ? '<button class="go" disabled>Venter på værten …</button>' : `<button class="go" id="a1">Videre til ${S.dag + 2}. omgang</button>`}`, () => { if ($('a1')) $('a1').onclick = () => { audio(); nyDag(); }; });
}
function forklar(d) { // d er reglens nummer, ikke omgangens
  return ['Hvert stik, du tager, koster 2 point. Tag så få som muligt.', 'Hver klør i de stik, du tager, koster 2 point.', 'Hver dame i de stik, du tager, koster 5 point.', 'Tager du klør konge eller spar konge hjem, koster det 10 point for hver.', 'Kun omgangens allersidste stik tæller, og det koster 20 point.',
    (S && S.syvere || VALG.syvere) === 'klar' ? "7'erne ligger klar. 7'erne ligger i midten: 8 og op lægges i bunken til højre og 6 og ned i bunken til venstre, med esset lavest. Kan du ikke lægge, skal du melde pas, og det koster 5 point. Alle spiller, til de er af med kortene." : "Klør 7 starter. Læg 7'erne i midten, 8 og op i bunken til højre og 6 og ned i bunken til venstre, med esset lavest. Kan du ikke lægge, skal du melde pas, og det koster 5 point. Alle spiller, til de er af med kortene."][d];
}
function nyDag() {
  const id = ++loeb; SD.giv(S); gem(); lavRyttere(); maal(); tegnBane(); top(); status(''); const h = S.hand; S.hand = h.map(() => []); visRyttere(); S.hand = h; dagIntro(id);
}
function dagIntro(id) {
  if (MP && MP.vaert) { MP.faseUi = 'intro'; mpSendGaester('intro'); }
  ark(`<h2>${S.dag + 1}. omgang: ${DAGE[SD.regelNr(S)].navn}</h2><p>${forklar(SD.regelNr(S))}</p><button class="go" id="a1">Start ${S.dag + 1}. omgang</button>`, () => { $('a1').onclick = async () => { audio(); lukArk(); lyd.start(); if (MP && MP.vaert) { MP.faseUi = 'spil'; mpSendGaester('startdag'); } await givKort(id); if (id === loeb) koerDag(id); }; });
}
function nytLoeb() {
  audio();
  if (MP && MP.vaert) { S = SD.nytSpil(MP.seats.length, { syvere: VALG.syvere, giver: Math.random() * MP.seats.length | 0 }); nyDag(); return; }
  const n = VALG.mod + 1; navne = [mitNavn()].concat(NAVNE.slice(0, n - 1)); S = SD.nytSpil(n, { syvere: VALG.syvere, giver: Math.random() * n | 0 }); nyDag();
}
function fortsaet(g) {
  audio(); S = SD.genoptag(g.S); navne = g.navne; navne[0] = mitNavn(); VALG.niv = g.niv; const id = ++loeb; lukArk(); lavRyttere(); venterStik = false; bordet = S.bord.slice(); maal(); tegnBane(); top(); visAlt();
  if (S.fase === 'dagslut') dagSlut(false); else koerDag(id);
}
function stop() { loeb++; valgCb = null; if (pasCb) pasCb(); $('pas').style.display = 'none'; venterStik = false; }
function menu() {
  if (MP) { try { Net.farvel(); } catch (e) {} MP = null; }
  const g = LS.get('spil', null); stop(); S = null; $('lag').innerHTML = ''; els = new Map(); ryt = []; status(''); maal(); tegnBane(); top();
  const seg = (k, l) => `<div class="seg" data-k="${k}">${l.map(([v, t]) => `<button data-v="${v}" class="${String(VALG[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(VALG[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  ark(`<h1>6-dagesløb</h1><p>Seks omgange med hver sin regel. Esset er lavest. Færrest strafpoint vinder.</p>${g && g.S ? `<button class="go" id="a0">Fortsæt løbet, ${g.S.dag + 1}. omgang</button>` : ''}
<div class="lab">Modspillere</div>${seg('mod', [2, 3, 4, 5, 6].map(x => [x, x]))}<div class="not" id="udk">${kortTekst(VALG.mod + 1)}</div><div class="lab">Computeren spiller</div>${seg('niv', [[0, 'Let'], [1, 'Mellem'], [2, 'Svært']])}<div class="lab">7'erne i kabalen</div>${seg('syvere', [['spil', 'Lægges undervejs'], ['klar', 'Ligger klar']])}
<button class="${g && g.S ? 'ned' : 'go'}" id="a1">${g && g.S ? 'Start et nyt løb' : 'Start løbet'}</button><button class="ned" id="a3">👥 Spil mod hinanden</button><button class="ned" id="a2">Regler</button>${stat.koert ? `<p style="margin:14px 0 0;font-size:18px">Du har vundet ${stat.vundet} af ${stat.koert} løb.</p>` : ''}`, () => {
    if ($('a0')) $('a0').onclick = () => fortsaet(g); $('a1').onclick = nytLoeb; $('a2').onclick = () => regler(menu); $('a3').onclick = () => mpMenu();
    document.querySelectorAll('.seg').forEach(s => s.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = s.dataset.k, v = b.dataset.v; VALG[k] = k === 'syvere' ? v : +v; LS.set('valg', VALG); $('udk').textContent = kortTekst(VALG.mod + 1); s.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
  });
}
const udTekst = n => SD.UD[n].length ? stor(og(SD.UD[n].map(navn))) + ' er taget ud' : 'Alle 52 kort er med';
const kortTekst = n => `${udTekst(n)}. ${(52 - SD.UD[n].length) / n} kort til hver.`;
function regler(tilbage) {
  ark(`<h2>Regler</h2><p>Alle får lige mange kort. Du skal bekende kulør, hvis du kan. Der er ingen trumf, kongen er højest og esset lavest, og højeste kort i den farve, der blev spillet ud, tager stikket.</p><ul class="regl">${SD.RAEK.map((nr, d) => `<li><b>${d + 1}. omgang</b><span>${forklar(nr)}</span></li>`).join('')}</ul><h3>Kort der tages ud</h3><p>Det er altid de lavest mulige kort og aldrig kort, der giver point. Derfor bliver alle klør i spillet.</p><ul class="regl">${[3, 4, 5, 6, 7].map(n => `<li><b>${n} spillere</b><span>${kortTekst(n)}</span></li>`).join('')}</ul><p style="margin-top:12px">Når der ikke er flere strafpoint at hente i 2., 3. og 4. omgang, slutter omgangen med det samme.</p><p>Tryk på banen for at springe ventetid over.</p><button class="ned" id="a1">Tilbage</button>`, () => { $('a1').onclick = tilbage; }, tilbage);
}


// ---------- lobby og gæstens skærm ----------
function mpNavn() { const n = (LS.get('mpnavn', '') || '').trim(); return n || (mitNavn() !== 'Dig' ? mitNavn() : 'Spiller'); }
const MP_FEJL = { ingenrum: 'Der er ikke noget spil med den kode. Tjek, at den er skrevet rigtigt.', igang: 'De er allerede i gang. Du kan komme med, når løbet er slut.', fuldt: 'Der er ikke plads til flere.', optaget: 'Der er for mange spil i gang lige nu.', net: 'Kunne ikke få forbindelse til Home Assistant. Tjek, at telefonen har internet.', ukendt: 'Forbindelsen blev afvist. Bed om et nyt link.', vaert: 'Værten lukkede spillet.' };
function mpMenu(fejl, kode) {
  const hjem = Net.hjem();
  const egetNavn = LS.get('mpnavn', '') || (mitNavn() !== 'Dig' ? mitNavn() : '');
  ark(`<h2>Spil mod hinanden</h2>${fejl ? `<p>${esc(fejl)}</p>` : ''}${hjem ? `<p>Opret et rum og del koden, eller gå ind i et rum, en anden har oprettet. I spiller fra hver jeres telefon, og computeren fylder de tomme pladser.</p>
<div class="lab">Dit navn</div>
<input class="kodefelt" id="mpnavn" maxlength="12" autocomplete="off" style="font-size:26px;letter-spacing:1px;text-transform:none" placeholder="Skriv dit navn" value="${esc(egetNavn)}">
<button class="go" id="a1">Opret rum</button>
<div class="lab">Eller skriv koden fra værten</div>
<input class="kodefelt" id="kode" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="XXXXX" value="${esc(kode || '')}">
<button class="ned" id="a2">Gå ind i rummet</button>` : '<p>For at spille mod hinanden skal Spil åbnes gennem Home Assistant-appen, så telefonerne kan finde hinanden. Åbn 6-dagesløb derfra, eller brug et invitationslink fra værten.</p>'}
<button class="ned" id="a3">Tilbage</button>`, () => {
    if ($('a1')) $('a1').onclick = () => { LS.set('mpnavn', $('mpnavn').value.trim()); mpOpret(); };
    if ($('a2')) $('a2').onclick = () => { LS.set('mpnavn', $('mpnavn').value.trim()); const k = $('kode').value.toUpperCase().replace(/[^A-Z]/g, ''); if (k.length === 5) mpInd(k); else mpMenu('Koden er 5 bogstaver.', k); };
    $('a3').onclick = menu;
  }, menu);
}
function mpOpret() {
  audio(); stop(); S = null;
  ark('<h2>Opretter rum …</h2><p>Et øjeblik.</p>', null);
  Net.opret({ navn: mpNavn() }, {
    rum(m) { MP = { vaert: true, kode: m.kode, seats: [{ navn: mpNavn(), type: 'menneske', id: 0 }], total: Math.max(3, VALG.mod + 1), seq: 0, faseUi: 'lobby', ventTraek: null }; visLobby(); },
    kom(m) {
      if (!MP) return;
      const seat = MP.seats.findIndex(x => x.id === m.id);
      if (seat > 0) { // kom tilbage på sin plads
        MP.seats[seat].ude = false; MP.seats[seat].type = 'menneske'; MP.seats[seat].navn = m.navn;
        if (MP.faseUi === 'lobby') { visLobby(); mpLobbySend(); }
        else if (MP.faseUi === 'intro') mpSendGaester('intro');
        else if (MP.faseUi === 'dagslut') mpSendGaester('dagslut');
        else mpBroadcast();
        status(m.navn + ' er tilbage'); return;
      }
      if (MP.faseUi !== 'lobby') return;
      MP.seats.push({ navn: m.navn, type: 'menneske', id: m.id });
      if (MP.seats.length > MP.total) MP.total = Math.min(7, MP.seats.length);
      visLobby(); mpLobbySend();
    },
    m: mpModtag,
    gik(m) { mpGaestVaek(m.id, false); },
    ude(m) { mpGaestVaek(m.id, true); },
    fejl(h) { MP = null; mpMenu(MP_FEJL[h] || MP_FEJL.net); },
    lukket(h) { if (MP && MP.faseUi !== 'lobby') { MP = null; ark(`<h2>Spillet lukkede</h2><p>${esc(MP_FEJL[h] || 'Forbindelsen røg.')}</p><button class="ned" id="a1">Menu</button>`, () => { $('a1').onclick = menu; }); } else { MP = null; mpMenu(MP_FEJL[h] || MP_FEJL.net); } },
    net(ok) { if (!ok) status('Forbindelsen røg. Prøver igen …'); }
  });
}
function visLobby() {
  if (!MP || !MP.vaert) return;
  const mennesker = MP.seats.length;
  ark(`<h2>Rummet er klar</h2><p>Del koden med dem, du vil spille mod. De åbner 6-dagesløb og trykker »Spil mod hinanden«.</p>
<div class="kodestor">${esc(MP.kode)}</div>
<button class="ned" id="adel">Del invitationslink</button>
<div class="lab">Med i rummet (${mennesker})</div>
<ul class="spillerliste">${MP.seats.map((x, i) => `<li>${esc(x.navn)}${i === 0 ? ' (vært)' : ''}</li>`).join('')}</ul>
<div class="lab">Spillere i alt</div>
<div class="seg" id="total">${[3, 4, 5, 6, 7].map(n => `<button data-v="${n}" class="${MP.total === n ? 'on' : ''}">${n}</button>`).join('')}</div>
<div class="not">${MP.total > mennesker ? `Computeren fylder ${MP.total - mennesker} ${MP.total - mennesker === 1 ? 'plads' : 'pladser'}.` : 'Alle pladser er mennesker.'} ${kortTekst(MP.total)}</div>
<button class="go" id="astart" ${mennesker < 2 ? 'disabled' : ''}>${mennesker < 2 ? 'Venter på mindst én mere …' : 'Start løbet'}</button>
<button class="ned" id="aluk">Luk rummet</button>`, () => {
    $('adel').onclick = async () => { const link = Net.link(); try { if (navigator.share) await navigator.share({ title: '6-dagesløb', text: 'Spil 6-dagesløb mod mig. Koden er ' + MP.kode, url: link }); else { await navigator.clipboard.writeText(link); $('adel').textContent = 'Linket er kopieret ✓'; } } catch (e) {} };
    $('total').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; MP.total = Math.max(+b.dataset.v, mennesker); visLobby(); mpLobbySend(); };
    $('astart').onclick = mpStart;
    $('aluk').onclick = menu;
  });
}
function mpStart() {
  if (!MP || !MP.vaert || MP.seats.length < 2) return;
  audio();
  const brugte = MP.seats.map(x => x.navn);
  while (MP.seats.length < MP.total) MP.seats.push({ navn: NAVNE.find(n => !brugte.includes(n)) || 'Computer', type: 'computer' });
  brugte.push(...MP.seats.map(x => x.navn));
  navne = MP.seats.map((x, i) => i === 0 ? 'Dig' : x.navn);
  try { Net.raa({ t: 'laas', v: true }); } catch (e) {}
  MP.seats.forEach((seat, i) => { if (i && seat.type === 'menneske' && seat.id !== undefined) Net.send({ t: 'start', seat: i, total: MP.seats.length }, seat.id); });
  S = SD.nytSpil(MP.seats.length, { syvere: VALG.syvere, giver: Math.random() * MP.seats.length | 0 });
  nyDag();
}
function mpInd(kode) {
  audio(); stop(); S = null;
  ark('<h2>Går ind i rummet …</h2><p>Et øjeblik.</p>', null);
  Net.ind(kode, { navn: mpNavn() }, {
    rum(m) { MP = { vaert: false, kode: m.kode, mitSeat: null, seq: 0, faseUi: 'lobby', venterSvar: 0 }; ark(`<h2>Du er med</h2><p>Venter på, at værten starter løbet.</p><div class="kodestor">${esc(m.kode)}</div><button class="ned" id="a1">Forlad rummet</button>`, () => { $('a1').onclick = menu; }); },
    m(d) { mpGaestModtag(d); },
    fejl(h) { MP = null; mpMenu(MP_FEJL[h] || MP_FEJL.net, kode); },
    lukket(h) { const varSpil = MP && MP.faseUi !== 'lobby'; MP = null; if (varSpil) ark(`<h2>Spillet lukkede</h2><p>${esc(MP_FEJL[h] || 'Værten lukkede spillet.')}</p><button class="ned" id="a1">Menu</button>`, () => { $('a1').onclick = menu; }); else mpMenu(MP_FEJL[h] || MP_FEJL.net, kode); },
    net(ok) { if (!ok) status('Forbindelsen røg. Prøver igen …'); }
  });
}
async function mpGaestModtag(d) {
  if (!MP || MP.vaert || !d) return;
  if (d.t === 'lobby') {
    ark(`<h2>Du er med</h2><p>Venter på, at værten starter løbet.</p><div class="kodestor">${esc(d.kode)}</div>
<div class="lab">Med i rummet (${d.spillere.length} af ${d.total})</div>
<ul class="spillerliste">${d.spillere.map((n, i) => `<li>${esc(n)}${i === 0 ? ' (vært)' : ''}</li>`).join('')}</ul>
<button class="ned" id="a1">Forlad rummet</button>`, () => { $('a1').onclick = menu; });
    return;
  }
  if (d.t === 'start') { MP.mitSeat = d.seat; MP.faseUi = 'intro'; return; }
  if (!d.S) return;
  if (d.seq !== undefined && d.seq <= MP.seq && d.t === 'state') return;
  if (d.seq !== undefined) MP.seq = Math.max(MP.seq, d.seq);
  const nyDagNr = !S || S.dag !== d.S.dag;
  S = SD.genoptag(d.S); navne = d.navne;
  if (d.t === 'intro') {
    MP.faseUi = 'intro'; stop(); bordet = []; venterStik = false;
    lavRyttere(); maal(); tegnBane(); top(); visRyttere();
    ark(`<h2>${S.dag + 1}. omgang: ${DAGE[SD.regelNr(S)].navn}</h2><p>${forklar(SD.regelNr(S))}</p><button class="go" disabled>Venter på værten …</button>`, null);
    return;
  }
  if (d.t === 'startdag') {
    MP.faseUi = 'spil'; const id = ++loeb; lukArk(); lyd.start();
    lavRyttere(); maal(); tegnBane(); top();
    await givKort(id); if (id === loeb && S) mpGaestVis(null);
    return;
  }
  if (d.t === 'dagslut') { MP.faseUi = 'dagslut'; for (const x of bordet) { const k = els.get(x.c); if (k) { els.delete(x.c); k.remove(); } } bordet = []; venterStik = false; visAlt(); dagSlut(true); return; }
  if (d.t === 'state') mpGaestVis(d.ev, nyDagNr);
}
function mpGaestVis(ev, nyDagNr) {
  if (!S) return;
  MP.faseUi = 'spil';
  if (nyDagNr || !ryt.length) { lavRyttere(); maal(); tegnBane(); }
  top();
  const minTur = S.fase === 'spil' && S.tur === 0;
  if (ev && ev.stik) {
    bordet = ev.stik.bord.slice(); venterStik = true;
    visAlt(); lyd.kort();
    const w = ev.stik.vinder;
    status((w === 0 ? 'Du' : navne[w]) + ' tager stikket' + (ev.stik.point ? ' og får ' + ev.stik.point + ' point' : ''));
    if (ev.stik.point && w === 0) lyd.straf(true);
    const seq = MP.seq, stikKort = bordet.slice();
    setTimeout(() => {
      if (!MP || MP.seq !== seq) return;
      lyd.saml();
      for (const x of stikKort) { const k = els.get(x.c); if (!k) continue; els.delete(x.c); saet(k, G.ry[w][0], G.ry[w][1], 0, .12); k.style.opacity = 0; setTimeout(() => k.remove(), 330); }
      bordet = []; venterStik = false;
      setTimeout(() => { if (MP && MP.seq === seq) mpGaestVis(null); }, 200);
    }, ev.stik.point ? 1500 : 1150);
    return;
  }
  bordet = S.bord.slice(); venterStik = false;
  if (ev && ev.pas) { flyv(ev.p, '+5'); status((ev.p === 0 ? 'Du' : navne[ev.p]) + ' melder pas'); if (ev.p === 0) lyd.straf(true); }
  else if (ev && ev.faerdig) status((ev.p === 0 ? 'Du er' : navne[ev.p] + ' er') + ' af med alle kort');
  else if (ev && ev.c !== undefined) lyd.kort();
  if (!minTur) { visAlt(); if (!(ev && (ev.pas || ev.faerdig))) status(S.fase === 'spil' ? 'Venter på ' + navne[S.tur] : ''); return; }
  const lov = SD.lovlige(S, 0), kab = S.dag === 5;
  if (!lov.length) {
    visAlt([]); status('Du kan ikke lægge et kort', true); $('pas').style.display = 'block';
    pasCb = () => { pasCb = null; $('pas').style.display = 'none'; Net.send({ t: 'pas' }); status('Venter på de andre …'); };
    return;
  }
  visAlt(lov);
  const f = S.bord.length ? S.bord[0].c / 13 | 0 : -1;
  if (kab) status(S.set.length ? 'Din tur' : 'Du har klør 7 og starter', true);
  else if (f < 0) status('Din tur. Du spiller ud', true);
  else status(S.hand[0].some(k => (k / 13 | 0) === f) ? 'Din tur. Bekend ' + FNAVN[f] : 'Din tur. Du har ingen ' + FNAVN[f] + ', så læg hvad du vil', true);
  if (MP.venterSvar === MP.seq) return;
  MP.venterSvar = MP.seq;
  if (S.hand[0].length === 1 && !kab) { setTimeout(() => { if (MP && S && S.tur === 0) Net.send({ t: 'traek', c: lov[0] }); }, 520); return; }
  valgKort(lov).then(c => { if (MP) { Net.send({ t: 'traek', c }); status('Venter på de andre …'); visAlt(); } });
}

// ---------- tryk ----------
$('lag').addEventListener('click', e => { const k = e.target.closest('.k'); if (k && valgCb && S && S.hand[0].includes(+k.dataset.c)) { e.stopPropagation(); audio(); valgCb(+k.dataset.c); } });
$('lag').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && valgCb && e.target.dataset.c) { e.preventDefault(); valgCb(+e.target.dataset.c); } });
$('scene').addEventListener('click', () => { audio(); if (venter) venter(); });
$('pas').onclick = e => { e.stopPropagation(); audio(); if (pasCb) pasCb(); };
$('btav').onclick = () => { if (S && !$('ark').classList.contains('on')) ark(`<h2>Tavlen</h2><p>Færrest point fører.</p>${tavle()}<button class="ned" id="a1">Tilbage til spillet</button>`, () => { $('a1').onclick = lukArk; }, lukArk); };
$('bmen').onclick = () => { if (!S) return; if (MP) ark(`<h2>Forlad spillet?</h2><p>${MP.vaert ? 'Så lukker spillet for alle.' : 'Så tager computeren over for dig.'}</p><button class="go" id="a1">Ja, forlad</button><button class="ned" id="a2">Nej, spil videre</button>`, () => { $('a1').onclick = menu; $('a2').onclick = lukArk; }, lukArk); else menu(); };
$('blyd').onclick = () => { VALG.lyd = !VALG.lyd; LS.set('valg', VALG); visLyd(); audio(); lyd.kort(); };
$('ark').addEventListener('click', e => { if (e.target.id === 'ark' && arkLuk) arkLuk(); });
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { maal(); tegnBane(); if (S && S.hand.length) visAlt(valgCb ? SD.lovlige(S, 0) : undefined); }, 80); });
window.LUK = { pause: () => !MP, tekst: () => MP ? (MP.vaert ? 'Så lukker spillet for alle.' : 'Så tager computeren over for dig.') : '', foer: () => { if (MP) try { Net.farvel(); } catch (e) {} } };
visLyd(); menu();
try { const lk = Net.fraLink(); if (lk) mpInd(lk); } catch (e) {} if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 20px Rytter'), document.fonts.load('600 20px Rytter')]).then(() => { maal(); tegnBane(); }).catch(() => {});
try { if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('../../sw.js', { scope: '../../' }).catch(() => {}); } catch (e) {}
window.__sd = { get id() { return loeb; }, get S() { return S; }, get G() { return G; }, get MP() { return MP; }, vaelg: c => valgCb && valgCb(c), get klar() { return !!valgCb; }, get pas() { return !!pasCb; }, _test: { roteretState, roteretNavne, setS: (s, n) => { S = s; navne = n; } } };
})();
