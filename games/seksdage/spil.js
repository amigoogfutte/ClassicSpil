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
  if (kab) { const kh = Math.min(ch * 1.05, (ind.h - 14) / 3.75), kw = Math.min(kh / 1.43, (ind.w - 34) / 4), k2 = kw * 1.43, off = Math.min(k2 * .32, (ind.h - 14 - k2) / 12), gab = Math.min(kw * .4, (ind.w - 4 * kw) / 5), x0 = cx - (4 * kw + 3 * gab) / 2 + kw / 2, y0 = cy - (12 * off + k2) / 2 + k2 / 2; G.kab = { s: kw / cw, kw, kh: k2, off, x: i => x0 + i * (kw + gab), y: i => y0 + i * off }; }
  $('status').style.top = (ud.y + ud.h + 3) + 'px'; $('pas').style.top = (H - haandH + (haandH - Math.max(sb, 8)) / 2 - 28) + 'px';
}
const SOEJLE = [3, 2, 0, 1]; // spar, hjerter, klør, ruder
const kabPlads = c => { const f = c / 13 | 0, v = c % 13, i = v === 12 ? 12 : 11 - v; return [G.kab.x(SOEJLE.indexOf(f)), G.kab.y(i), i]; };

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
    for (let f = 0; f < 4; f++) { const c = f * 13 + 5, [kx, ky] = kabPlads(c), { kw, kh } = G.kab; x.save(); x.translate(kx, ky); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.500; x.beginPath(); x.roundRect ? x.roundRect(-kw / 2, -kh / 2, kw, kh, kw * .09) : x.rect(-kw / 2, -kh / 2, kw, kh); x.stroke(); const m = kw * .5 / 20; x.scale(m, m); x.translate(-10, -10); x.fillStyle = 'rgba(255,255,255,.32)'; x.fill(new Path2D(FORM[f])); x.restore(); }
  } else if (S && S.dag >= 0) { // omgangens nummer malet på gulvet
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${Math.min(150, G.ind.h * .36)}px Rytter,Arial Narrow,sans-serif`; x.fillStyle = 'rgba(255,255,255,.13)'; x.fillText(S.dag + 1, G.cx, G.cy);
  }
}

// ---------- ryttere og kort på skærmen ----------
function lavRyttere() {
  $('lag').innerHTML = ''; els = new Map(); bordet = [];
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
function top() { const D = S && S.dag >= 0 ? DAGE[S.dag] : null; $('dag').innerHTML = D ? `<b>${D.navn}</b><span>${S.dag + 1}. omgang, ${D.tekst}</span>` : '<b>6-dagesløb</b><span></span>'; $('btav').style.display = S ? '' : 'none'; for (const e of $('dag').children) { e.style.fontSize = ''; let z = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth && z > 12) e.style.fontSize = (z -= .5) + 'px'; } }
function status(t, min) { $('status').textContent = t || ''; $('status').className = min ? 'min' : ''; }
function flyv(p, t) { const e = document.createElement('div'); e.className = 'fl'; e.textContent = t; e.style.left = G.ry[p][0] + 'px'; e.style.top = (G.ry[p][1] < 110 ? G.ry[p][1] + 6 : G.ry[p][1] - 40) + 'px'; $('lag').appendChild(e); setTimeout(() => e.remove(), 1300); }
function vent(ms) { return new Promise(r => { const t = setTimeout(f, ms); function f() { clearTimeout(t); venter = null; r(); } venter = f; }); }
const rigtigVent = ms => new Promise(r => setTimeout(r, ms));
function gem() { LS.set('spil', { S, navne, niv: VALG.niv }); }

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
async function koerDag(id) {
  while (id === loeb && S.fase === 'spil') {
    const p = S.tur, lov = SD.lovlige(S, p), kab = S.dag === 5, sidste = S.dag === 4 && S.hand[p].length === 1 && !S.bord.length; let c;
    if (sidste) { lyd.klokke(); status('Klokken ringer: sidste stik!'); await vent(1000); if (id !== loeb) return; }
    if (p === 0) {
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
    if (c === undefined) { SD.pas(S, p); gem(); flyv(p, '+5'); lyd.straf(p === 0); status(navne[p] === 'Dig' ? 'Du melder pas' : navne[p] + ' melder pas'); visAlt(); await vent(kab && !S.hand[0].length ? 260 : 700); continue; }
    if (p) kortEl(c, G.ry[p][0], G.ry[p][1], .3);
    if (!kab) bordet.push({ p, c });
    const ev = SD.spil(S, p, c); gem(); lyd.kort();
    if (ev.stik) {
      const e = els.get(bordet.find(x => x.p === ev.stik.vinder).c), w = ev.stik.vinder; venterStik = true; visBord(); visRyttere(); if (S.hand[0].length) visHaand();
      await vent(330); if (id !== loeb) return; e.classList.add('vandt');
      if (ev.stik.point) { flyv(w, '+' + ev.stik.point); lyd.straf(w === 0); }
      status((navne[w] === 'Dig' ? 'Du' : navne[w]) + ' tager stikket' + (ev.stik.point ? ' og får ' + ev.stik.point + ' point' : ''));
      await vent(ev.stik.point ? 1250 : 950); if (id !== loeb) return;
      lyd.saml(); for (const x of bordet) { const k = els.get(x.c); els.delete(x.c); saet(k, G.ry[w][0], G.ry[w][1], 0, .12); k.style.opacity = 0; setTimeout(() => k.remove(), 330); }
      bordet = []; venterStik = false; if (ev.foer) { status(S.dag === 3 ? 'Begge sorte konger er taget. Omgangen er slut' : S.dag === 2 ? 'Alle fire damer er taget. Omgangen er slut' : 'Alle klør er taget. Omgangen er slut'); for (const c2 of S.hand[0]) els.get(c2).classList.add('daempet'); await vent(1500); }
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
  return `<table><thead><tr><th></th>${navne.map((x, p) => `<th class="${F[p] ? 'foer' : ''}">${rytter(FARVER[p])}<div>${esc(x)}</div></th>`).join('')}</tr></thead><tbody>${DAGE.map((D, d) => { const r = S.tavle[d] || (igang && d === S.dag ? S.point : null); return `<tr class="${d === S.dag ? 'nu' : ''}"><td>${d + 1} ${D.kort}</td>${navne.map((_, p) => r ? `<td>${r[p]}</td>` : '<td class="tom"></td>').join('')}</tr>`; }).join('')}</tbody><tfoot><tr><td>I alt</td>${t.map((x, p) => `<td class="${F[p] ? 'foer' : ''}">${x + (igang ? S.point[p] : 0)}</td>`).join('')}</tr></tfoot></table>`;
}
let arkLuk = null;
function ark(h, bind, luk) { $('arkb').innerHTML = h; $('arkb').scrollTop = 0; $('ark').classList.add('on'); arkLuk = luk || null; if (bind) bind(); const b = $('arkb').querySelector('.go,.ned'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function lukArk() { $('ark').classList.remove('on'); arkLuk = null; }
const og = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' og ' + a[a.length - 1];
const du = (x, i) => x === 'Dig' ? 'du' : x, stor = t => t[0].toUpperCase() + t.slice(1);
function dagSlut(ny) {
  const sidst = S.dag === 5, t = SD.totaler(S), F = foerer(), v = navne.filter((_, p) => F[p]), jeg = F[0]; gem();
  if (sidst) {
    if (ny) { stat.koert++; if (jeg) stat.vundet++; LS.set('stat', stat); LS.del('spil'); if (jeg) lyd.jubel(); else lyd.start(); }
    const plads = 1 + t.filter(x => x < t[0]).length, mig = navne[0] === 'Dig';
    const h = jeg ? (v.length > 1 ? 'Delt sejr!' : mig ? 'Du vandt løbet!' : navne[0] + ' vandt løbet!') : og(v) + ' vandt løbet';
    ark(`<h2>${esc(h)}</h2><p>${jeg ? `${v.length > 1 ? esc(stor(og(v.map(du)))) + ' sluttede lige med ' : 'Færrest strafpoint efter seks omgange: '}${t[0]} point.` : `${mig ? 'Du' : esc(navne[0])} blev nummer ${plads} med ${t[0]} point.`}</p>${tavle()}<button class="go" id="a1">Kør et nyt løb</button><button class="ned" id="a2">Menu</button>`, () => { $('a1').onclick = nytLoeb; $('a2').onclick = menu; });
    return;
  }
  const d = S.tavle[S.dag], m = Math.max(...d), vaerst = navne.filter((_, p) => d[p] === m);
  ark(`<h2>${S.dag + 1}. omgang er slut</h2><p>${esc(stor(og(v.map(du))))} fører med ${Math.min(...t)} point. ${esc(stor(og(vaerst.map(du))))} fik flest i omgangen: ${m}.</p>${tavle()}<button class="go" id="a1">Videre til ${S.dag + 2}. omgang</button>`, () => { $('a1').onclick = () => { audio(); nyDag(); }; });
}
function forklar(d) {
  return ['Hvert stik, du tager, koster 2 point. Tag så få som muligt.', 'Hver klør i de stik, du tager, koster 2 point.', 'Hver dame i de stik, du tager, koster 5 point.', 'Tager du klør konge eller spar konge hjem, koster det 10 point for hver.', 'Kun omgangens allersidste stik tæller, og det koster 20 point.',
    (S && S.syvere || VALG.syvere) === 'klar' ? "7'erne ligger klar. Byg op og ned i hver farve med esset lavest. Kan du ikke lægge, skal du melde pas, og det koster 5 point. Alle spiller, til de er af med kortene." : "Klør 7 starter. Læg 7'erne ud, og byg op og ned i hver farve med esset lavest. Kan du ikke lægge, skal du melde pas, og det koster 5 point. Alle spiller, til de er af med kortene."][d];
}
function nyDag() {
  const id = ++loeb; SD.giv(S); gem(); lavRyttere(); maal(); tegnBane(); top(); status(''); const h = S.hand; S.hand = h.map(() => []); visRyttere(); S.hand = h; dagIntro(id);
}
function dagIntro(id) { ark(`<h2>${S.dag + 1}. omgang: ${DAGE[S.dag].navn}</h2><p>${forklar(S.dag)}</p><button class="go" id="a1">Start ${S.dag + 1}. omgang</button>`, () => { $('a1').onclick = async () => { audio(); lukArk(); lyd.start(); await givKort(id); if (id === loeb) koerDag(id); }; }); }
function nytLoeb() { audio(); const n = VALG.mod + 1; navne = [mitNavn()].concat(NAVNE.slice(0, n - 1)); S = SD.nytSpil(n, { syvere: VALG.syvere, giver: Math.random() * n | 0 }); nyDag(); }
function fortsaet(g) {
  audio(); S = SD.genoptag(g.S); navne = g.navne; navne[0] = mitNavn(); VALG.niv = g.niv; const id = ++loeb; lukArk(); lavRyttere(); venterStik = false; bordet = S.bord.slice(); maal(); tegnBane(); top(); visAlt();
  if (S.fase === 'dagslut') dagSlut(false); else koerDag(id);
}
function stop() { loeb++; valgCb = null; if (pasCb) pasCb(); $('pas').style.display = 'none'; venterStik = false; }
function menu() {
  const g = LS.get('spil', null); stop(); S = null; $('lag').innerHTML = ''; els = new Map(); ryt = []; status(''); maal(); tegnBane(); top();
  const seg = (k, l) => `<div class="seg" data-k="${k}">${l.map(([v, t]) => `<button data-v="${v}" class="${String(VALG[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(VALG[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  ark(`<h1>6-dagesløb</h1><p>Seks omgange med hver sin regel. Esset er lavest. Færrest strafpoint vinder.</p>${g && g.S ? `<button class="go" id="a0">Fortsæt løbet, ${g.S.dag + 1}. omgang</button>` : ''}
<div class="lab">Modspillere</div>${seg('mod', [2, 3, 4, 5, 6].map(x => [x, x]))}<div class="not" id="udk">${kortTekst(VALG.mod + 1)}</div><div class="lab">Computeren spiller</div>${seg('niv', [[0, 'Let'], [1, 'Mellem'], [2, 'Svært']])}<div class="lab">7'erne i kabalen</div>${seg('syvere', [['spil', 'Lægges undervejs'], ['klar', 'Ligger klar']])}
<button class="${g && g.S ? 'ned' : 'go'}" id="a1">${g && g.S ? 'Start et nyt løb' : 'Start løbet'}</button><button class="ned" id="a2">Regler</button>${stat.koert ? `<p style="margin:14px 0 0;font-size:18px">Du har vundet ${stat.vundet} af ${stat.koert} løb.</p>` : ''}`, () => {
    if ($('a0')) $('a0').onclick = () => fortsaet(g); $('a1').onclick = nytLoeb; $('a2').onclick = () => regler(menu);
    document.querySelectorAll('.seg').forEach(s => s.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = s.dataset.k, v = b.dataset.v; VALG[k] = k === 'syvere' ? v : +v; LS.set('valg', VALG); $('udk').textContent = kortTekst(VALG.mod + 1); s.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
  });
}
const udTekst = n => SD.UD[n].length ? stor(og(SD.UD[n].map(navn))) + ' er taget ud' : 'Alle 52 kort er med';
const kortTekst = n => `${udTekst(n)}. ${(52 - SD.UD[n].length) / n} kort til hver.`;
function regler(tilbage) {
  ark(`<h2>Regler</h2><p>Alle får lige mange kort. Du skal bekende kulør, hvis du kan. Der er ingen trumf, kongen er højest og esset lavest, og højeste kort i den farve, der blev spillet ud, tager stikket.</p><ul class="regl">${DAGE.map((_, d) => `<li><b>${d + 1}. omgang</b><span>${forklar(d)}</span></li>`).join('')}</ul><h3>Kort der tages ud</h3><p>Det er altid de lavest mulige kort og aldrig kort, der giver point. Derfor bliver alle klør i spillet.</p><ul class="regl">${[3, 4, 5, 6, 7].map(n => `<li><b>${n} spillere</b><span>${kortTekst(n)}</span></li>`).join('')}</ul><p style="margin-top:12px">Når der ikke er flere strafpoint at hente i 2., 3. og 4. omgang, slutter omgangen med det samme.</p><p>Tryk på banen for at springe ventetid over.</p><button class="ned" id="a1">Tilbage</button>`, () => { $('a1').onclick = tilbage; }, tilbage);
}

// ---------- tryk ----------
$('lag').addEventListener('click', e => { const k = e.target.closest('.k'); if (k && valgCb && S && S.hand[0].includes(+k.dataset.c)) { e.stopPropagation(); audio(); valgCb(+k.dataset.c); } });
$('lag').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && valgCb && e.target.dataset.c) { e.preventDefault(); valgCb(+e.target.dataset.c); } });
$('scene').addEventListener('click', () => { audio(); if (venter) venter(); });
$('pas').onclick = e => { e.stopPropagation(); audio(); if (pasCb) pasCb(); };
$('btav').onclick = () => { if (S && !$('ark').classList.contains('on')) ark(`<h2>Tavlen</h2><p>Færrest point fører.</p>${tavle()}<button class="ned" id="a1">Tilbage til spillet</button>`, () => { $('a1').onclick = lukArk; }, lukArk); };
$('bmen').onclick = () => { if (S) menu(); };
$('blyd').onclick = () => { VALG.lyd = !VALG.lyd; LS.set('valg', VALG); visLyd(); audio(); lyd.kort(); };
$('ark').addEventListener('click', e => { if (e.target.id === 'ark' && arkLuk) arkLuk(); });
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { maal(); tegnBane(); if (S && S.hand.length) visAlt(valgCb ? SD.lovlige(S, 0) : undefined); }, 80); });
visLyd(); menu(); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 20px Rytter'), document.fonts.load('600 20px Rytter')]).then(() => { maal(); tegnBane(); }).catch(() => {});
try { if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('../../sw.js', { scope: '../../' }).catch(() => {}); } catch (e) {}
window.__sd = { get id() { return loeb; }, get S() { return S; }, get G() { return G; }, vaelg: c => valgCb && valgCb(c), get klar() { return !!valgCb; }, get pas() { return !!pasCb; } };
})();
