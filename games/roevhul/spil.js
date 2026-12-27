(function () {
'use strict';
const $ = id => document.getElementById(id), { rang, titel, TITLER } = RH, { kort, BAG, KLUD, person, hat, navn } = TEGN;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAVNE = ['Preben', 'Jytte', 'Kaj', 'Bodil', 'Bjarne', 'Lis'];
const VN = [['treer', 'treere'], ['firer', 'firere'], ['femmer', 'femmere'], ['sekser', 'seksere'], ['syver', 'syvere'], ['otter', 'ottere'], ['nier', 'niere'], ['knægt', 'knægte'], ['dame', 'damer'], ['konge', 'konger'], ['es', 'esser'], ['toer', 'toere'], ['tier', 'tiere']];
const TAL = ['', 'en', 'to', 'tre', 'fire'], saaMange = (v, k) => k === 1 ? (v === 10 ? 'et ' : 'en ') + VN[v][0] : TAL[k] + ' ' + VN[v][1];
const LS = { get(k, d) { try { const v = localStorage.getItem('roevhul.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('roevhul.' + k, JSON.stringify(v)); } catch (e) {} } };
const VALG = Object.assign({ mod: 4, niv: 1, lige: 1, byt: 0, lyd: true }, LS.get('valg', {}));
const stat = LS.get('stat', { runder: 0, p: 0, r: 0 });
function mitNavn() { try { const a = JSON.parse(localStorage.getItem('spil.aktiv') || 'null'), l = JSON.parse(localStorage.getItem('spil.spillere') || '[]'), p = l.find(x => x.id === a); if (p) return p.navn; } catch (e) {} return 'Dig'; }
let S = null, navne = [], loeb = 0, G = null, bordet = [], els = new Map(), gaest = [], venter = null, hurtig = false;
let tryk = null, valgt = new Set(), nye = new Set(); // tryk: hvad der sker, når man rører et kort
const jeg = p => navne[p] === 'Dig', Hvem = p => jeg(p) ? 'Du' : navne[p], hvem = p => jeg(p) ? 'dig' : navne[p];

// ---------- lyd ----------
let AC = null;
function audio() { if (!VALG.lyd) return; try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function tone(f, d, v, type, t0, til) { if (!AC || !VALG.lyd || hurtig) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (t0 || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (til) o.frequency.exponentialRampToValueAtTime(til, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) {} }
function sus(d, v, f, t0, lang) { if (!AC || !VALG.lyd || hurtig) return; try { const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (lang ? Math.sin(Math.PI * i / n) : Math.pow(1 - i / n, 3)); const s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = v; s.connect(q).connect(g).connect(AC.destination); s.start(AC.currentTime + (t0 || 0)); } catch (e) {} }
const lyd = {
  kort(n) { for (let i = 0; i < (n || 1); i++) { sus(.07, .5, 2300, i * .05); sus(.05, .4, 650, i * .05); } }, giv() { sus(.045, .22, 2800); }, saml() { sus(.18, .22, 1300); },
  bank() { for (const t of [0, .14]) { tone(135, .1, .42, 'sine', t, 80); sus(.035, .45, 420, t); } }, // man banker i bordet for at melde pas
  klud() { sus(.55, .5, 1000, 0, true); sus(.4, .3, 2600, .05, true); },
  skaal() { for (const [f, t] of [[2150, 0], [2890, .02], [4300, .01], [2210, .16], [3010, .18]]) tone(f, .6, .06, 'sine', t); },
  praes() { [523, 659, 784, 1047].forEach((f, i) => { tone(f, i === 3 ? .7 : .2, .11, 'triangle', i * .13); }); lyd.skaal(); },
  roev() { [311, 294, 277, 233].forEach((f, i) => tone(f, i === 3 ? .9 : .26, .15, 'triangle', i * .27, i === 3 ? 215 : f * .985)); },
  ok() { [523, 784].forEach((f, i) => tone(f, .22, .09, 'triangle', i * .1)); }, nej() { tone(160, .1, .1, 'square'); }
};
function visLyd() { $('blyd').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500H7.500L12 5.500V18.500L7.500 14.500H4Z" fill="currentColor"/>${VALG.lyd ? '<path d="M15.500 9Q17.500 12 15.500 15M18 6.500Q22 12 18 17.500"/>' : '<path d="M16 9.500L21 14.500M21 9.500L16 14.500"/>'}</svg>`; $('blyd').setAttribute('aria-pressed', VALG.lyd); $('blyd').setAttribute('aria-label', VALG.lyd ? 'Slå lyd fra' : 'Slå lyd til'); }

// ---------- opstilling ----------
const klem = (x, a, b) => Math.max(a, Math.min(b, x));
// Pladser om bordet med uret, set fra dig: 0-1 på tværs og 0-1 ned langs bordet
const PLADS = { 3: [[0, .5], [.5, 0], [1, .5]], 4: [[0, .62], [.24, 0], [.76, 0], [1, .62]], 5: [[0, .78], [0, .17], [.5, 0], [1, .17], [1, .78]], 6: [[0, .86], [0, .3], [.33, 0], [.67, 0], [1, .3], [1, .86]] };
const PLADS_LAV = { 3: [[0, .5], [.5, 0], [1, .5]], 4: [[0, .6], [.3, 0], [.7, 0], [1, .6]], 5: [[0, .6], [.25, 0], [.5, 0], [.75, 0], [1, .6]], 6: [[0, .6], [.2, 0], [.4, 0], [.6, 0], [.8, 0], [1, .6]] };
function maal() {
  const th = $('top').offsetHeight, W = innerWidth, H = innerHeight - th, sb = Math.max($('sb').offsetHeight, 8); $('scene').style.top = th + 'px';
  const n = S ? S.n : VALG.mod + 1, lav = H < 460 && W > H, mest = Math.ceil(52 / n), rot = document.documentElement.style;
  const cw = Math.round(klem(Math.min(W * .168, H * (lav ? .16 : .12)), 42, 104)), ch = Math.round(cw * 1.43);
  const panelW = lav ? 250 : Math.min(W, 620), hx = lav ? panelW : 0, hw = Math.min(W - hx, 940), prRaek = lav ? 99 : Math.max(5, Math.floor((hw - 20 - cw) / (cw * .62)) + 1), raekker = Math.ceil(mest / prRaek);
  const haandH = ch + (raekker - 1) * ch * .58 + 20 + sb, panelH = lav ? 0 : 98, bh = H - haandH - panelH - (lav ? 0 : 4);
  const aw = Math.round(klem(Math.min(W * .165, bh * (lav ? .27 : .19)), 42, 92)), gh = aw * 1.284 + 14;
  const bw = Math.min(W - aw - 8, Math.max(bh * (lav ? 2.9 : 1.5), 340)), t = { x: (W - bw) / 2, y: aw * 1.284 - 2, w: bw, h: bh - aw * 1.284 - 4 }; t.r = Math.min(46, t.h * .2);
  rot.setProperty('--cw', cw + 'px'); rot.setProperty('--ch', ch + 'px'); rot.setProperty('--aw', aw + 'px');
  G = { W, H, n, lav, cw, ch, aw, gh, prRaek, haandH, t, sb, hx, hw: W - hx, cx: t.x + t.w / 2, cy: t.y + t.h / 2 + 4, bs: klem(Math.min((t.w - aw) / (cw * 2.6), (t.h - 30) / (ch * 1.75)), .7, 1.3) };
  const v0 = 0, v1 = Math.max(10, t.y + t.h - gh - 2);
  G.g = [lav ? [aw * .42 + 14, H - sb - 50 - 8 - gh] : [(W - panelW) / 2 + aw * .5 + 14, bh - 5 + (panelH - gh) / 2]].concat((lav ? PLADS_LAV : PLADS)[n - 1].map(([u, v]) => [t.x + t.w * u, v0 + (v1 - v0) * v]));
  G.mv = G.g.map(([x, y]) => [x, y + aw * .7]);
  const px = lav ? 10 : (W - panelW) / 2 + aw + 34, pw = lav ? panelW - 14 : (W + panelW) / 2 - px - 10, st = $('status').style, kn = $('knap').style;
  st.left = (lav ? aw + 34 : px) + 'px'; st.width = (lav ? panelW - aw - 40 : pw) + 'px'; st.top = (lav ? H - sb - 50 - 58 : bh + 2) + 'px';
  kn.left = px + 'px'; kn.width = pw + 'px'; kn.top = (lav ? H - sb - 54 : bh + 47) + 'px'; $('raab').style.top = (G.cy - 20) + 'px';
}
function tegnBord() {
  const cv = $('bord'), d = Math.min(devicePixelRatio || 1, 2.5), x = cv.getContext('2d'), { W, H, t } = G; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
  let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const rr = (a, b, w, h, q) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, q); else x.rect(a, b, w, h); };
  // tapet
  x.fillStyle = '#4a1822'; x.fillRect(0, 0, W, H); x.fillStyle = '#571f2a';
  for (let j = 0, y = -4; y < H + 20; y += 17, j++) for (let i = j % 2 ? -10 : 0; i < W + 24; i += 20) { x.beginPath(); x.moveTo(i, y); x.lineTo(i + 6, y + 10); x.lineTo(i, y + 20); x.lineTo(i - 6, y + 10); x.fill(); }
  // bordet
  x.save(); x.shadowColor = 'rgba(15,2,4,.75)'; x.shadowBlur = 26; x.shadowOffsetY = 10; rr(t.x, t.y, t.w, t.h, t.r); x.fillStyle = '#5a2e17'; x.fill(); x.restore();
  x.save(); rr(t.x, t.y, t.w, t.h, t.r); x.clip();
  const pl = Math.max(30, t.h / 7);
  for (let y = t.y; y < t.y + t.h; y += pl) {
    x.fillStyle = `hsl(${22 + r() * 5},${50 + r() * 8}%,${31 + r() * 6}%)`; x.fillRect(t.x, y, t.w, pl + 1);
    for (let i = 0; i < 9; i++) { const a = y + r() * pl, b = (r() - .5) * 7; x.strokeStyle = `rgba(40,14,4,${.08 + r() * .16})`; x.lineWidth = .6 + r() * 1.4; x.beginPath(); x.moveTo(t.x, a); x.bezierCurveTo(t.x + t.w * .3, a + b, t.x + t.w * .6, a - b, t.x + t.w, a + b * .4); x.stroke(); }
    x.fillStyle = 'rgba(25,8,2,.5)'; x.fillRect(t.x, y - .7, t.w, 1.400); x.fillStyle = 'rgba(255,215,160,.1)'; x.fillRect(t.x, y + .8, t.w, 1);
  }
  // mærker efter glas
  for (const [u, v, q] of [[.2, .84, 15], [.83, .3, 13], [.62, .88, 14], [.3, .2, 12]]) { x.strokeStyle = 'rgba(35,12,4,.26)'; x.lineWidth = 2.600; x.beginPath(); x.arc(t.x + t.w * u, t.y + t.h * v, q, r() * 6, r() * 6 + 4.6); x.stroke(); }
  // et glas øl til hver, set oppefra
  for (let p = 1; p < G.n; p++) { const [a, b] = G.mv[p], vx = G.cx - a, vy = G.cy - b, l = Math.hypot(vx, vy) || 1, q = klem(G.aw * .15, 8, 12), top = b < t.y + 8, ud = G.n === 7 ? -1 : 1; if (top && G.lav) continue;
    const gx = klem(top ? a + (a > G.cx + 20 ? -1 : 1) * ud * G.aw * .7 : a + Math.sign(vx) * (G.aw * .5 + q + 24), t.x + q + 9, t.x + t.w - q - 9), gy = klem(top ? t.y + q + 18 : b + G.aw * .5, t.y + q + 8, t.y + t.h - q - 7);
    x.fillStyle = '#efe3c6'; x.beginPath(); x.arc(gx, gy, q + 5, 0, 7); x.fill(); x.strokeStyle = '#b3202a'; x.lineWidth = 1.500; x.beginPath(); x.arc(gx, gy, q + 3, 0, 7); x.stroke();
    x.fillStyle = 'rgba(30,8,4,.35)'; x.beginPath(); x.arc(gx + 1.500, gy + 2, q + .5, 0, 7); x.fill(); x.fillStyle = '#e9a51f'; x.beginPath(); x.arc(gx, gy, q, 0, 7); x.fill(); x.fillStyle = '#fff7e2'; x.beginPath(); x.arc(gx, gy, q * .8, 0, 7); x.fill();
    x.fillStyle = 'rgba(233,165,31,.5)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(gx + (r() - .5) * q, gy + (r() - .5) * q, .8 + r(), 0, 7); x.fill(); } }
  x.restore();
  rr(t.x + 2, t.y + 2, t.w - 4, t.h - 4, t.r - 2); x.strokeStyle = 'rgba(30,9,3,.6)'; x.lineWidth = 4; x.stroke(); rr(t.x + 5, t.y + 5, t.w - 10, t.h - 10, t.r - 5); x.strokeStyle = 'rgba(255,205,140,.22)'; x.lineWidth = 1.200; x.stroke();
  // lampen over bordet
  let g = x.createRadialGradient(G.cx, G.cy, 10, G.cx, G.cy, Math.max(t.w, t.h) * .62); g.addColorStop(0, 'rgba(255,214,130,.42)'); g.addColorStop(.55, 'rgba(255,190,100,.13)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const bund = t.y + t.h; g = x.createLinearGradient(0, bund - 10, 0, bund + 70); g.addColorStop(0, 'rgba(38,10,16,0)'); g.addColorStop(1, 'rgba(38,10,16,.86)'); x.fillStyle = g; x.fillRect(0, bund - 10, W, H);
}

// ---------- stamgæster og kort på skærmen ----------
const titelAf = p => S.runde > 0 && S.fase !== 'slut' || S.fase === 'slut' ? titel(S.n, (S.fase === 'slut' ? S.plads : S.hist[S.hist.length - 1]).indexOf(p)) : 'b';
function lavGaester() {
  $('lag').innerHTML = ''; els = new Map(); bordet = []; $('klud').style.display = 'none';
  gaest = navne.map((nv, p) => { const e = document.createElement('div'); e.className = 'g' + (p ? '' : ' mig'); e.style.zIndex = 5; e.innerHTML = `<span class="ph"></span><span class="pl">${esc(nv)}</span><span class="an" hidden></span><span class="ti" hidden></span><span class="bo">Pas</span>`; $('lag').appendChild(e); return e; });
}
function visGaester() {
  gaest.forEach((e, p) => {
    const [x, y] = G.g[p], t = titelAf(p), ph = e.querySelector('.ph'); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if (ph.dataset.t !== t) { ph.dataset.t = t; ph.innerHTML = person(p, t); }
    const spil = S.fase === 'spil'; e.classList.toggle('tur', spil && S.tur === p && !rydder); e.classList.toggle('hoejre', p > 0 && x > G.cx + 20); e.classList.toggle('kantv', x < G.aw * .5 + 24); e.classList.toggle('kanth', x > G.W - G.aw * .5 - 24); e.classList.toggle('meldt', spil && !!(S.pas && S.pas[p]) && !rydder);
    const a = e.querySelector('.an'), n = S.hand[p] ? S.hand[p].length : 0; a.hidden = !n; a.textContent = n; a.classList.toggle('faa', n < 3);
    const i = S.ude ? S.ude.indexOf(p) : -1, ti = e.querySelector('.ti'); ti.hidden = i < 0; if (i >= 0) ti.textContent = TITLER[titel(S.n, i)];
    e.setAttribute('aria-label', `${navne[p]}, ${TITLER[t]}, ${n} kort`);
  });
}
let rydder = false;
function saet(e, x, y, rot, sk) { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot || 0}deg) scale(${sk === undefined ? 1 : sk})`; }
function kortEl(c, x, y, sk) {
  let e = els.get(c); if (e) return e; const f = c / 13 | 0; e = document.createElement('div'); e.className = 'k straks' + (f === 1 || f === 2 ? ' r' : ''); e.innerHTML = kort(c); e.dataset.c = c; e.setAttribute('aria-label', navn(c));
  if (x !== undefined) saet(e, x, y, 0, sk); $('lag').appendChild(e); els.set(c, e); void e.offsetWidth; e.classList.remove('straks'); return e;
}
function haandPlads(n) {
  const ud = [], r = Math.ceil(n / G.prRaek), bund = G.H - G.sb - G.ch / 2 - 2; let i = 0;
  for (let k = 0; k < r; k++) { const m = Math.ceil((n - i) / (r - k)), skr = Math.min(G.cw + 4, (Math.min(G.hw - 16, 900) - G.cw) / Math.max(1, m - 1)), x0 = G.hx + G.hw / 2 - skr * (m - 1) / 2; for (let j = 0; j < m; j++, i++) ud.push([x0 + j * skr, bund - (r - 1 - k) * G.ch * .58]); }
  return ud;
}
// kan: de kort, man må vælge. Uden kan er det ikke din tur.
function visHaand(kan) {
  const h = S.hand[0], pl = haandPlads(h.length);
  h.forEach((c, i) => { const e = kortEl(c, G.cx, G.cy, .4), ok = !!kan && kan.has(c), v = valgt.has(c); e.style.zIndex = 60 + i; e.classList.remove('gammel'); e.classList.toggle('min', ok); e.classList.toggle('daempet', !!kan && !ok); e.classList.toggle('valgt', v); e.classList.toggle('ny', nye.has(c) && !v);
    if (kan) { e.setAttribute('role', 'button'); e.setAttribute('aria-pressed', v); e.tabIndex = ok ? 0 : -1; } else { e.removeAttribute('role'); e.removeAttribute('aria-pressed'); e.tabIndex = -1; }
    saet(e, pl[i][0], pl[i][1] - (v ? G.ch * .13 : 0)); });
}
function visBunke() {
  const n = bordet.length, lag = Math.min(n - 1, 3), z = G.bs;
  bordet.forEach(({ p, kort: ks }, j) => { const off = Math.min(n - 1 - j, 3), dx = (lag / 2 - off) * G.cw * .2 * z, dy = (lag / 2 - off) * G.ch * .21 * z, rot = ((p * 5 + ks[0] * 3) % 9) - 4, bred = Math.min(G.cw * .5 * z, (G.t.w - G.aw * .9 - G.cw * z) / Math.max(1, ks.length - 1));
    ks.forEach((c, i) => { const e = kortEl(c, G.mv[p][0], G.mv[p][1], .3); e.style.zIndex = Math.min(10 + j * 4 + i, 58); e.classList.remove('min', 'valgt', 'daempet', 'ny'); e.classList.toggle('gammel', off > 0); e.tabIndex = -1; e.removeAttribute('role'); saet(e, G.cx + dx + (i - (ks.length - 1) / 2) * bred, G.cy + dy, rot, z); }); });
}
function visAlt(kan) { visGaester(); visBunke(); visHaand(kan); }
function top() {
  let t = ''; if (S) { const i = S.runde > 0 || S.fase === 'slut' ? TITLER[titelAf(0)] : ''; t = `Runde ${S.runde + 1}${i ? ', ' + (jeg(0) ? 'du er ' : '') + i.toLowerCase() : ''}`; }
  $('navn').innerHTML = `<b>Røvhul</b><span>${esc(t)}</span>`; $('btav').style.display = S ? '' : 'none'; const e = $('navn').children[1]; let z = 14; while (e.scrollWidth > e.clientWidth && z > 11) e.style.fontSize = (z -= .5) + 'px'; if (e.scrollWidth > e.clientWidth) { e.style.fontSize = ''; e.textContent = 'Runde ' + (S.runde + 1); }
}
function status(t, min) { const e = $('status'); e.textContent = t || ''; e.className = min ? 'min' : ''; e.style.fontSize = ''; let z = 17; while (e.scrollHeight > 46 && z > 13) e.style.fontSize = (z -= .5) + 'px'; }
function knapper(o) { const a = $('knap'); a.style.display = o ? 'flex' : 'none'; if (!o) return; $('bpas').style.display = o.pas ? '' : 'none'; $('blaeg').textContent = o.t; $('blaeg').disabled = !o.til; }
function raab(t) { const e = $('raab'); e.textContent = t; e.classList.remove('paa'); void e.offsetWidth; e.classList.add('paa'); e.style.fontSize = Math.min(44, G.t.w / t.length * 1.75) + 'px'; }
function vent(ms) { if (hurtig) return Promise.resolve(); return new Promise(r => { const t = setTimeout(f, ms); function f() { clearTimeout(t); venter = null; r(); } venter = f; }); }
const rigtigVent = ms => new Promise(r => setTimeout(r, hurtig ? 0 : ms));
function gem() { LS.set('spil', { S, navne, niv: VALG.niv }); }

// ---------- runden ----------
async function givKort(id) {
  lavGaester(); maal(); tegnBord(); top(); knapper(null); valgt.clear(); nye.clear(); status(S.plads ? Hvem(S.plads[S.n - 1]) + (jeg(S.plads[S.n - 1]) ? ' er røvhul og må dele ud' : ' er røvhul og deler ud') : 'Kortene deles ud');
  const h = S.hand[0].slice(), pl = haandPlads(h.length), ls = S.hand, m = Math.max(...ls.map(x => x.length)); S.hand = ls.map(() => []); visGaester(); S.hand = ls;
  for (let i = 0; i < m; i++) {
    if (id !== loeb) return;
    if (i < h.length) { const e = kortEl(h[i], G.cx, G.cy, .5); e.style.zIndex = 60 + i; saet(e, pl[i][0], pl[i][1]); }
    if (i % 3 === 0) for (let p = 1; p < S.n; p++) flyvBag(null, p);
    lyd.giv(); await rigtigVent(48);
  }
  await rigtigVent(240); if (id === loeb) visGaester();
}
function flyvBag(fra, til, dx) { // et kort med bagsiden op mellem to spillere
  const b = document.createElement('div'), a = fra === null ? [G.cx, G.cy] : G.mv[fra]; b.className = 'k bag straks'; b.innerHTML = BAG; b.style.zIndex = fra === null ? 4 : 70; saet(b, a[0] + (dx || 0), a[1], 0, .5); $('lag').appendChild(b); void b.offsetWidth; b.classList.remove('straks'); if (fra !== null) b.style.transitionDuration = '.6s';
  saet(b, G.mv[til][0] + (dx || 0), G.mv[til][1], fra === null ? til * 40 : 8, fra === null ? .3 : .45); setTimeout(() => { b.style.opacity = 0; setTimeout(() => b.remove(), 220); }, fra === null ? 200 : 560);
}
function flytSynligt(c, til) { const e = els.get(c); if (!e) return; els.delete(c); e.style.zIndex = 90; e.classList.remove('valgt', 'min', 'ny', 'daempet'); e.style.transitionDuration = '.55s'; saet(e, G.mv[til][0], G.mv[til][1], 6, .35); setTimeout(() => { e.style.opacity = 0; setTimeout(() => e.remove(), 240); }, 520); }
function vaelgRetur(b) { // du er præsident eller vicepræsident og giver kort tilbage
  return new Promise(r => {
    const h = S.hand[0], alle = new Set(h), vis = () => { visHaand(alle); const m = b.antal - valgt.size; knapper({ t: m ? (m === 2 ? 'Vælg to kort' : m === b.antal ? 'Vælg ét kort' : 'Vælg ét kort til') : 'Giv til ' + navne[b.ned], til: !m }); };
    valgt.clear(); tryk = c => { if (c === null) { if (valgt.size !== b.antal) return; tryk = null; const k = [...valgt]; valgt.clear(); knapper(null); r(k); return; } if (valgt.has(c)) valgt.delete(c); else { if (valgt.size === b.antal) valgt.delete([...valgt][0]); valgt.add(c); } lyd.giv(); vis(); }; vis(); tryk.vis = vis;
  });
}
async function koerBytte(id) {
  const P = S.plads, n = S.n, titler = [TITLER.p, TITLER.vp];
  if (!S.bytte) {
    const b = [[P[n - 1], P[0], 2], [P[n - 2], P[1], 1]], mit = b.find(x => x[0] === 0);
    if (mit) { S.hand[0].slice(-mit[2]).forEach(c => valgt.add(c)); visHaand(); status(`Du afleverer ${mit[2] === 2 ? 'dine to bedste kort' : 'dit bedste kort'} til ${navne[mit[1]]}`); await vent(1500); }
    else { status(b[0][1] === 0 ? `${navne[b[0][0]]} afleverer sine to bedste kort til dig` : b[1][1] === 0 ? `${navne[b[1][0]]} afleverer sit bedste kort til dig` : 'Røvhullerne afleverer deres bedste kort'); await vent(900); }
    if (id !== loeb) return; valgt.clear(); RH.afleverBedste(S); gem(); lyd.kort(2);
    for (const x of S.bytte) { if (x.ned === 0) x.kort.forEach(c => flytSynligt(c, x.op)); else if (x.op === 0) x.kort.forEach(c => { nye.add(c); kortEl(c, G.mv[x.ned][0], G.mv[x.ned][1], .35); }); else x.kort.forEach((c, i) => flyvBag(x.ned, x.op, i * 14 - 7)); }
    visGaester(); visHaand(); await vent(950); if (id !== loeb) return;
  }
  for (const x of S.bytte.slice().sort((a, b) => (a.op === 0 ? 1 : 0) - (b.op === 0 ? 1 : 0))) {
    if (x.retur) continue; let k; const i = S.bytte.indexOf(x);
    if (x.op === 0) { status(`Vælg ${x.antal === 2 ? 'to kort' : 'ét kort'}, som ${navne[x.ned]} får igen`, true); k = await vaelgRetur(x); if (id !== loeb) return; }
    else { status(x.ned === 0 ? `Du får ${x.antal === 2 ? 'to kort' : 'ét kort'} tilbage` : `${titler[i]}en giver ${x.antal === 2 ? 'to kort' : 'ét kort'} tilbage`); k = RH.vaelgRetur(S, x.op, x.antal, VALG.niv); await vent(500); if (id !== loeb) return; }
    if (x.op === 0) nye.clear(); RH.givRetur(S, x.op, k); gem(); lyd.kort(x.antal);
    if (x.op === 0) k.forEach(c => flytSynligt(c, x.ned)); else if (x.ned === 0) k.forEach(c => { nye.add(c); kortEl(c, G.mv[x.op][0], G.mv[x.op][1], .35); }); else k.forEach((c, j) => flyvBag(x.op, x.ned, j * 14 - 7));
    visGaester(); visHaand(); await vent(x.ned === 0 ? 1300 : 800); if (id !== loeb) return;
  }
}
function minTur(L) { // svarer med [rang, antal] kort eller null for pas
  return new Promise(r => {
    const kan = new Set(S.hand[0].filter(c => L.some(x => x[0] === rang(c)))), ens = c => S.hand[0].filter(x => rang(x) === rang(c));
    const vis = () => { visHaand(kan); const k = [...valgt]; knapper({ pas: S.k > 0, t: k.length ? 'Læg ' + saaMange(rang(k[0]), k.length) : 'Vælg kort', til: k.length > 0 }); };
    valgt.clear(); tryk = c => {
      if (c === 'pas') { if (!S.k) return; tryk = null; valgt.clear(); knapper(null); r(null); return; }
      if (c === null) { if (!valgt.size) return; tryk = null; const k = [...valgt]; valgt.clear(); knapper(null); r(k); return; }
      if (!kan.has(c)) { const e = els.get(c); lyd.nej(); if (e) { e.classList.remove('nej'); void e.offsetWidth; e.classList.add('nej'); } status(ens(c).length < S.k ? `Du skal lægge ${TAL[S.k]} ens, og du har kun ${saaMange(rang(c), ens(c).length)}` : 'For lavt. ' + krav(), true); return; }
      const v = valgt.has(c), andet = valgt.size && rang([...valgt][0]) !== rang(c);
      if (rang(c) === RH.TIER) { if (v) valgt.delete(c); else { if (andet) valgt.clear(); valgt.add(c); } } // én 10'er er nok, så de vælges enkeltvis
      else if (S.k) { valgt.clear(); if (!v) [c].concat(ens(c).filter(x => x !== c)).slice(0, S.k).forEach(x => valgt.add(x)); }
      else if (v) valgt.delete(c); else if (andet || !valgt.size) { valgt.clear(); ens(c).forEach(x => valgt.add(x)); } else valgt.add(c);
      lyd.giv(); vis();
    };
    tryk.vis = vis; vis();
  });
}
const krav = () => krav1() + (S.k > 1 && S.top !== 11 && S.hand[0].some(c => rang(c) === RH.TIER) ? ', eller én tier' : '');
const krav1 = () => !S.k ? 'Læg hvad du vil' : S.lige && S.k < 3 && S.top < 11 ? `Læg ${saaMange(S.top, S.k)} eller højere` : S.lige && S.k < 3 ? `Læg ${saaMange(S.top, S.k)} eller en tier` : `Slå ${saaMange(S.top, S.k)}`;
async function ryd(ev, id) {
  rydder = true; visGaester(); await vent(ev.ryd === 'pas' ? 500 : 620); if (id !== loeb) return;
  const alle = bordet.flatMap(b => b.kort);
  if (ev.ryd === 'pas') {
    status(`Resten melder pas, så bordet ryddes`); lyd.saml();
    alle.forEach((c, i) => { const e = els.get(c); els.delete(c); if (!e) return; saet(e, G.cx + (i % 3) * 3, G.t.y - 10, 90, .2); e.style.opacity = 0; setTimeout(() => e.remove(), 330); }); await vent(420);
  } else {
    raab(ev.ryd === 'tier' ? (ev.kort.length > 1 ? 'Tiere!' : 'Tier!') : 'Fire ens!'); status(ev.ryd === 'tier' ? '10’eren rydder bordet' : 'Fire ens rydder bordet'); lyd.klud(); if (!hurtig) {
      const k = $('klud'); if (!k.firstChild) k.innerHTML = KLUD; k.style.transition = 'none'; k.style.display = 'block'; const x0 = G.t.x - 10, x1 = G.t.x + G.t.w + 90, sk = Math.min(1, G.t.h / 250); k.style.transform = `translate(${x0}px,${G.cy}px) rotate(-8deg) scale(${sk})`; void k.offsetWidth;
      k.style.transition = 'transform .62s cubic-bezier(.4,.05,.6,.95)'; k.style.transform = `translate(${x1}px,${G.cy - 12}px) rotate(9deg) scale(${sk})`; setTimeout(() => { k.style.display = 'none'; }, 640);
      alle.forEach((c, i) => { const e = els.get(c); if (!e) return; setTimeout(() => { e.classList.add('fej'); saet(e, x1 + 60 + (i % 3) * 14, G.cy + ((i * 37) % 60) - 30, 50 + i * 23 % 90); e.style.opacity = 0; }, 190 + (i % 4) * 22); });
    }
    alle.forEach(c => { const e = els.get(c); els.delete(c); if (e) setTimeout(() => e.remove(), 800); }); await vent(900);
  }
  bordet = []; rydder = false;
}
async function koer(id) {
  if (S.fase === 'byt') { await koerBytte(id); if (id !== loeb) return; }
  let nyStart = !S.lagt.length;
  while (id === loeb && S.fase === 'spil') {
    const p = S.tur, L = RH.lovlige(S, p); let k = null;
    if (nyStart) { nyStart = false; visAlt(); status(S.runde ? `${Hvem(p)} er røvhul og starter` : `${Hvem(p)} har klør 3 og starter`); await vent(1100); if (id !== loeb) return; }
    if (p === 0) {
      if (!L.length) { visAlt(new Set()); status('Du kan ikke lægge noget, så du melder pas', true); await vent(1050); if (id !== loeb) return; }
      else { visAlt(); status('Din tur. ' + krav(), true); k = await minTur(L); if (id !== loeb) return; nye.clear(); }
    } else {
      visAlt(); status(S.k ? navne[p] + ' tænker' : navne[p] + ' starter forfra'); const t0 = performance.now(), ude = !S.hand[0].length; await rigtigVent(20); if (id !== loeb) return;
      const v = RH.vaelg(S, p, VALG.niv, Math.random, hurtig ? 25 : 110); if (v) k = RH.udvalg(S, p, v[0], v[1]);
      await vent(Math.max(40, (ude ? 420 : S.n > 5 ? 560 : 680) - (performance.now() - t0))); if (id !== loeb) return;
    }
    if (!k) {
      const ev = RH.pas(S, p); gem(); lyd.bank(); status(Hvem(p) + ' melder pas');
      if (ev.ryd) { gaest[p].classList.add('meldt'); gaest[p].classList.remove('tur'); await ryd(ev, id); if (id !== loeb) return; } else { visAlt(); await vent(p ? 380 : 260); }
      continue;
    }
    bordet.push({ p, kort: k }); const ev = RH.laeg(S, p, k); gem(); lyd.kort(k.length); status(`${Hvem(p)} lægger ${saaMange(ev.v, k.length)}`);
    if (ev.ryd && !ev.slut) rydder = true; visAlt();
    if (ev.ryd && !ev.slut) { await ryd(ev, id); if (id !== loeb) return; visAlt(); }
    if (ev.ude !== undefined) { await vent(ev.ryd ? 60 : 380); if (id !== loeb) return; const t = titel(S.n, ev.ude); if (p === 0) { raab(TITLER[t] + '!'); if (t === 'p') lyd.praes(); else lyd.ok(); } else if (t === 'p') lyd.skaal();
      status(`${Hvem(p)} er af med alle kort og bliver ${TITLER[t].toLowerCase()}`); await vent(p ? 1000 : 1500); if (id !== loeb) return;
      if (p === 0 && S.fase === 'spil') knapSpring(); }
    else if (ev.ryd) await vent(80); else await vent(p ? 200 : 60);
  }
  if (id !== loeb || S.fase !== 'slut') return;
  hurtig = false; tryk = null; knapper(null); const sidst = S.plads[S.n - 1]; if (!els.size) lavGaester(); visAlt(); top(); status(`${Hvem(sidst)} sidder tilbage som røvhul`); if (sidst === 0) lyd.roev(); await vent(1500); if (id !== loeb) return; rundeSlut(true);
}
function knapSpring() { knapper({ t: 'Spring til resultatet', til: true }); tryk = c => { if (c !== null) return; tryk = null; knapper(null); hurtig = true; if (venter) venter(); }; }

// ---------- tavlen ----------
let arkLuk = null;
function ark(h, bind, luk) { $('arkb').innerHTML = h; $('ark').classList.add('on'); $('arkb').scrollTop = 0; arkLuk = luk || null; if (bind) bind(); const b = $('arkb').querySelector('.go,.ned'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function lukArk() { $('ark').classList.remove('on'); arkLuk = null; }
const antal = (p, i) => S.hist.filter(h => h[i < 0 ? h.length - 1 : i] === p).length;
function liste() {
  const orden = S.hist.length ? S.hist[S.hist.length - 1] : navne.map((_, p) => p);
  const tal = x => `<span class="ta${x ? '' : ' nul'}">${x}</span>`;
  return `<ul class="liste"><li class="hoved"><span></span><span>${S.hist.length ? `Efter runde ${S.hist.length}` : 'Ingen runder endnu'}</span><span title="Gange som præsident" role="img" aria-label="Gange som præsident">${hat('p')}</span><span role="img" aria-label="Gange som røvhul">${hat('r')}</span></li>${orden.map((p, i) => { const t = S.hist.length ? titel(S.n, i) : 'b'; return `<li class="${p ? '' : 'mig'}">${person(p, t)}<span class="nv">${esc(navne[p])}<small>${TITLER[t]}</small></span>${tal(antal(p, 0))}${tal(antal(p, -1))}</li>`; }).join('')}</ul>`;
}
function iTraek(i) { let n = 0; for (let j = S.hist.length - 1; j >= 0 && S.hist[j][i < 0 ? S.n - 1 : i] === 0; j--) n++; return n; }
function rundeSlut(ny) {
  gem(); const P = S.plads, n = S.n, t = titel(n, P.indexOf(0)); if (ny) { stat.runder++; if (t === 'p') stat.p++; if (t === 'r') stat.r++; LS.set('stat', stat); }
  const du = jeg(0), er = du ? 'Du er' : navne[0] + ' er', dig = du ? 'du' : navne[0], x = iTraek(0), y = iTraek(-1);
  const hoved = `${navne[P[0]]} er præsident, og ${navne[P[n - 1]]} er røvhul.`;
  const naeste = !S.byt ? { p: `${x > 1 ? `${x} runder i træk! ` : ''}${navne[P[n - 1]]} er røvhul og starter næste runde.`, vp: hoved, b: hoved, vr: hoved, r: `${y > 1 ? `${y} runder i træk. ` : ''}${du ? 'Du' : navne[0]} deler ud og starter næste runde.` }[t] : { p: `${x > 1 ? `${x} runder i træk! ` : ''}I næste runde får ${dig} de to bedste kort fra ${navne[P[n - 1]]}.`, vp: `I næste runde får ${dig} det bedste kort fra ${navne[P[n - 2]]}.`, b: `${du ? 'Du' : navne[0]} hverken giver eller får kort i næste runde. ${navne[P[0]]} er præsident.`, vr: `I næste runde skal ${dig} aflevere sit bedste kort til ${navne[P[1]]}.`.replace('sit', du ? 'dit' : 'sit'), r: `${y > 1 ? `${y} runder i træk. ` : ''}I næste runde skal ${dig} dele ud og aflevere ${du ? 'dine' : 'sine'} to bedste kort til ${navne[P[0]]}.` }[t];
  ark(`<h2>${esc(er)} ${TITLER[t].toLowerCase()}</h2><p>${esc(naeste)}</p>${liste()}<button class="go" id="a1">Spil runde ${S.runde + 2}</button>`, () => { $('a1').onclick = () => { audio(); nyRunde(); }; });
}
async function nyRunde() { const id = ++loeb; hurtig = false; lukArk(); RH.giv(S); gem(); await givKort(id); if (id === loeb) koer(id); }
function nytSpil() { audio(); const n = VALG.mod + 1; navne = [mitNavn()].concat(NAVNE.slice(0, n - 1)); S = RH.nytSpil(n, { lige: !!VALG.lige, byt: !!VALG.byt }); nyRunde(); }
function fortsaet(g) {
  audio(); S = g.S; S.lige = !!VALG.lige; S.byt = !!VALG.byt; if (S.fase === 'byt' && !S.bytte && !S.byt) S.fase = 'spil'; navne = g.navne; navne[0] = mitNavn(); VALG.niv = g.niv; const id = ++loeb; hurtig = false; rydder = false; lukArk(); lavGaester(); bordet = S.bord.slice(); valgt.clear(); nye.clear(); maal(); tegnBord(); top(); knapper(null); visAlt();
  if (S.fase === 'slut') rundeSlut(false); else { koer(id); if (S.fase === 'spil' && !S.hand[0].length) knapSpring(); }
}
function stop() { loeb++; tryk = null; hurtig = false; rydder = false; valgt.clear(); nye.clear(); knapper(null); $('raab').classList.remove('paa'); }
function menu() {
  const g = LS.get('spil', null), har = g && g.S && g.S.n; stop(); S = null; $('lag').innerHTML = ''; els = new Map(); gaest = []; bordet = []; status(''); maal(); tegnBord(); top();
  const seg = (k, l) => `<div class="seg" data-k="${k}">${l.map(([v, t]) => `<button data-v="${v}" class="${VALG[k] === v ? 'on' : ''}" aria-pressed="${VALG[k] === v}">${t}</button>`).join('')}</div>`;
  const ligeT = () => VALG.lige ? 'En syver må lægges på en syver. Så kan I sammen samle fire ens.' : 'Du skal altid lægge højere end det, der ligger.';
  ark(`<h1>Røvhul</h1><p>Kom først af med kortene. Den første bliver præsident, og den sidste får spanden på hovedet.</p>${har ? `<button class="go" id="a0">Fortsæt, runde ${g.S.runde + (g.S.fase === 'slut' ? 2 : 1)}</button>` : ''}
<div class="lab">Modspillere</div>${seg('mod', [3, 4, 5, 6].map(x => [x, x]))}<div class="lab">Computeren spiller</div>${seg('niv', [[0, 'Let'], [1, 'Mellem'], [2, 'Svært']])}<div class="lab">Samme værdi oven på</div>${seg('lige', [[1, 'Må man godt'], [0, 'Må man ikke']])}<div class="not" id="udk">${ligeT()}</div><div class="lab">Røvhullet afleverer kort</div>${seg('byt', [[0, 'Nej'], [1, 'Ja, de to bedste']])}
<button class="${har ? 'ned' : 'go'}" id="a1">${har ? 'Start et nyt spil' : 'Start spillet'}</button><button class="ned" id="a2">Regler</button>${stat.runder ? `<p style="margin:14px 0 0;font-size:16px;color:#b9c9c1">Du har spillet ${stat.runder} ${stat.runder === 1 ? 'runde' : 'runder'}: ${stat.p} som præsident og ${stat.r} som røvhul.</p>` : ''}`, () => {
    if ($('a0')) $('a0').onclick = () => fortsaet(g); $('a1').onclick = nytSpil; $('a2').onclick = () => regler(menu);
    document.querySelectorAll('.seg').forEach(s => s.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; VALG[s.dataset.k] = +b.dataset.v; LS.set('valg', VALG); $('udk').textContent = ligeT(); s.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (s.dataset.k === 'mod') { maal(); tegnBord(); } });
  });
}
function regler(tilbage) {
  const lige = S ? S.lige : !!VALG.lige, byt = S ? S.byt : !!VALG.byt;
  const li = a => `<ul class="regl">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
  ark(`<h2>Regler</h2><p>Alle kort deles ud, og det gælder om at komme først af med dem. Kortene går fra lavest til højest:</p><div class="raek">${['3', '4', '5', '6', '7', '8', '9', 'B', 'D', 'K', 'A', '2', '10'].map((x, i) => `<span class="${i === 12 ? 't' : ''}">${x}</span>`).join('')}</div>
<h3>Sådan lægger I</h3>${li(['Den med klør 3 starter første runde. Derefter starter røvhullet.', 'Læg ét kort eller flere ens. De næste skal lægge lige så mange, og de skal være højere' + (lige ? ' eller have samme værdi.' : '.'), 'Kan eller vil du ikke, melder du pas, og så er du ude, til bordet er ryddet.', 'Når alle andre har meldt pas, ryddes bordet, og den, der lagde sidst, starter forfra.'])}
<h3>Bordet ryddes</h3>${li(['Én 10’er rydder bordet. Den kan lægges på alt, også på et par eller tre ens.', 'Fire ens rydder også bordet' + (lige ? ', både når én lægger dem, og når flere samler dem oven på hinanden.' : '.'), 'Den, der rydder, starter forfra.'])}
<h3>${byt ? 'Titler og bytning' : 'Titler'}</h3>${li(['Først færdig er præsident, og nummer to er vicepræsident. Næstsidst er vicerøvhul, og sidst er røvhul. Resten er borgere.'].concat(byt ? ['Røvhullet afleverer sine to bedste kort til præsidenten og får to valgfrie igen.', 'Vicerøvhullet og vicepræsidenten bytter ét kort på samme måde.'] : ['Alle beholder deres egne kort. Røvhullet deler ud og starter næste runde.']))}
<p style="margin-top:12px">Tryk på bordet for at springe ventetid over.</p><button class="ned" id="a1">Tilbage</button>`, () => { $('a1').onclick = tilbage; }, tilbage);
}

// ---------- tryk ----------
$('lag').addEventListener('click', e => { const k = e.target.closest('.k'); if (k && tryk && S && S.hand[0].includes(+k.dataset.c)) { e.stopPropagation(); audio(); tryk(+k.dataset.c); } });
$('lag').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && tryk && e.target.dataset.c) { e.preventDefault(); tryk(+e.target.dataset.c); } });
$('scene').addEventListener('click', () => { audio(); if (venter) venter(); });
$('blaeg').onclick = e => { e.stopPropagation(); audio(); if (tryk) tryk(null); };
$('bpas').onclick = e => { e.stopPropagation(); audio(); if (tryk) tryk('pas'); };
$('btav').onclick = () => { if (S && !$('ark').classList.contains('on')) ark(`<h2>Tavlen</h2>${liste()}<button class="ned" id="a1">Tilbage til spillet</button><button class="ned" id="a2">Regler</button>`, () => { $('a1').onclick = lukArk; $('a2').onclick = () => regler(lukArk); }, lukArk); };
$('bmen').onclick = () => { if (S) menu(); };
$('blyd').onclick = () => { VALG.lyd = !VALG.lyd; LS.set('valg', VALG); visLyd(); audio(); lyd.kort(); };
$('ark').addEventListener('click', e => { if (e.target.id === 'ark' && arkLuk) arkLuk(); });
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { maal(); tegnBord(); if (S && S.hand.length) { visAlt(); if (tryk && tryk.vis) tryk.vis(); } }, 80); });
visLyd(); menu();
try { if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('../../sw.js', { scope: '../../' }).catch(() => {}); } catch (e) {}
window.__rh = { get id() { return loeb; }, get S() { return S; }, get G() { return G; }, get tryk() { return tryk; }, get valgt() { return [...valgt]; }, VALG };
})();
