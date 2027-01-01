/* Uni – bordet: viser spillet set fra ens egen plads. Værten, gæsterne og den, der spiller alene, bruger alle det samme bord.
   Bordet får beskeder { v: hvordan spillet ser ud, ev: hvad der lige er sket } og sender handlinger tilbage. */
(function (Y) {
'use strict';
const $ = id => document.getElementById(id), R = UniRegler, K = UniKort, L = UniLyd, { farve, vaerdi } = R;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const klem = (x, a, b) => Math.max(a, Math.min(b, x)), vent = ms => new Promise(r => setTimeout(r, ms));
const ROLIG = matchMedia('(prefers-reduced-motion:reduce)');
let V = null, navne = [], huer = [], G = null, koe = [], iGang = false, roCb = [], els = new Map(), haand = [], antal = [], fugle = [], smid = [], sendt = false, forud = null, valgt = [], ud = null, paaSlut = null, gen = 0;
let farveNu = 0, retning = 1, drej = 1, fase = 0, ringFarve = null;

// ---------- mål ----------
function maal() {
  const th = $('top').offsetHeight, W = innerWidth, H = innerHeight - th, sb = Math.max($('sb').offsetHeight, 8), n = V ? V.n : 4, m = n - 1, lav = H < 430; $('scene').style.top = th + 'px';
  const bred = Math.min(W - 14, m * 132) / m, b = klem(Math.min(bred * .84, H * .1), 34, 66), ledning = Math.round(b * 1.2 + (lav ? 2 : 8));
  const ch = Math.round(klem(Math.min(W * .262, H * (lav ? .25 : .152)), 62, 128)), cw = Math.round(ch * .7);
  const st = document.documentElement.style; st.setProperty('--cw', cw + 'px'); st.setProperty('--ch', ch + 'px'); st.setProperty('--b', b + 'px'); st.setProperty('--pb', Math.floor(Math.min(bred - 2, 130)) + 'px'); $('lag').classList.toggle('smal', bred < 74);
  const faste = lav || W > 760 ? 1 : 2, haandH = ch + (faste - 1) * ch * .52 + sb + 12, y0 = ledning + (lav ? 30 : 40), y1 = H - haandH - (lav ? 36 : 58);
  const cy = (y0 + y1) / 2, ry = klem((y1 - y0) / 2, 44, 300), rw = klem(ry * .13, 9, 23), rx = Math.min(W / 2 - 10, Math.max(ry, Math.min(ry * 2.3, 250)));
  const ind = ry - rw - 12, s = klem(Math.min(ind * 1.45 / ch, (rx - rw - 20) * 1.55 / (2 * cw)), .6, 1.55);
  const pl = []; for (let i = 0; i < m; i++) { const x = W / 2 + (i - (m - 1) / 2) * bred; pl.push([x, ledning + haeng(x, W)]); }
  G = { W, H, th, sb, n, b, bred, ledning, cw, ch, s, lav, cx: W / 2, cy, ring: { x: W / 2 - rx + rw / 2, y: cy - ry + rw / 2, w: 2 * rx - rw, h: 2 * ry - rw, r: Math.min(rx, ry) - rw / 2, rw }, fugl: [[W / 2, H + 40]].concat(pl), faste, haandTop: 0 };
  const gab = cw * s / 2 + 11; G.bunke = [G.cx - gab, cy]; G.smid = [G.cx + gab, cy];
}
const haeng = (x, W) => 7 * (1 - Math.pow(2 * x / W - 1, 2));
function langs(d) { // punkt og retning d pixels rundt om ringen, med uret fra toppen
  const { x, y, w, h, r } = G.ring, lh = w - 2 * r, lv = h - 2 * r, q = Math.PI * r / 2, om = 2 * (lh + lv) + 4 * q; d = ((d % om) + om) % om;
  const hj = (cx, cy, a) => t => [cx + Math.cos(a + t / r) * r, cy + Math.sin(a + t / r) * r, a + t / r + Math.PI / 2];
  const led = [[lh, t => [x + r + t, y, 0]], [q, hj(x + w - r, y + r, -Math.PI / 2)], [lv, t => [x + w, y + r + t, Math.PI / 2]], [q, hj(x + w - r, y + h - r, 0)], [lh, t => [x + w - r - t, y + h, Math.PI]], [q, hj(x + r, y + h - r, Math.PI / 2)], [lv, t => [x, y + h - r - t, -Math.PI / 2]], [q, hj(x + r, y + r, Math.PI)]];
  for (const [l, f] of led) { if (d <= l) return f(d); d -= l; } return led[0][1](0);
}
const omkreds = () => { const { w, h, r } = G.ring; return 2 * (w + h - 4 * r) + 2 * Math.PI * r; };
function rund(x, o, i) { const r = Math.max(1, o.r - i); x.beginPath(); const a = o.x + i, b = o.y + i, w = o.w - 2 * i, h = o.h - 2 * i; x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

// ---------- baggrunden: en vintermorgen på landet og et foderbræt i sneen ----------
function tegnBag() {
  const cv = $('bag'), d = Math.min(devicePixelRatio || 1, 2.500), W = G.W, H = G.H + G.th, x = cv.getContext('2d'); cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, hz = G.th + G.ledning + (G.lav ? 22 : 30);
  let g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#2d475f'); g.addColorStop(.42, '#5a7f98'); g.addColorStop(.78, '#c3c7bd'); g.addColorStop(1, '#f6d3ab'); x.fillStyle = g; x.fillRect(0, 0, W, hz + 2);
  g = x.createRadialGradient(W * .8, hz - 6, 4, W * .8, hz - 6, 120); g.addColorStop(0, 'rgba(255,244,214,.95)'); g.addColorStop(.12, 'rgba(255,232,190,.75)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, W, hz);
  // fjern skovbryn, gård og stynede piletræer
  x.fillStyle = '#93a5a9'; x.beginPath(); x.moveTo(0, hz); for (let a = 0; a <= W; a += 9) x.lineTo(a, hz - 9 - 7 * Math.sin(a / 41) - r() * 4); x.lineTo(W, hz); x.fill();
  const gx = W * .14, e = G.lav ? .7 : 1; x.fillStyle = '#7b6a68'; x.fillRect(gx, hz - 17 * e, 56 * e, 17 * e); x.fillStyle = '#e9eef0'; x.beginPath(); x.moveTo(gx - 4, hz - 16 * e); x.lineTo(gx + 7, hz - 31 * e); x.lineTo(gx + 49 * e, hz - 31 * e); x.lineTo(gx + 60 * e, hz - 16 * e); x.fill(); x.fillStyle = '#ffd98a'; for (const q of [10, 24, 38]) x.fillRect(gx + q * e, hz - 11 * e, 5 * e, 5 * e); x.fillStyle = '#7b6a68'; x.fillRect(gx + 34 * e, hz - 38 * e, 6 * e, 9 * e);
  x.strokeStyle = '#6d7b80'; x.lineCap = 'round'; for (const t of [.45, .58, .93]) { const px = W * t; x.lineWidth = 6 * e; x.beginPath(); x.moveTo(px, hz + 2); x.lineTo(px + 1, hz - 13 * e); x.stroke(); x.lineWidth = 1.100; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .27; x.beginPath(); x.moveTo(px + 1, hz - 13 * e); x.quadraticCurveTo(px + Math.cos(a) * 9 * e, hz - 13 * e + Math.sin(a) * 13 * e, px + Math.cos(a) * 15 * e, hz - 13 * e + Math.sin(a) * (17 + r() * 5) * e); x.stroke(); } }
  // sne
  g = x.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#f6efe6'); g.addColorStop(.12, '#eef3f5'); g.addColorStop(1, '#d3e0e8'); x.fillStyle = g; x.fillRect(0, hz, W, H - hz);
  x.fillStyle = 'rgba(160,186,202,.24)'; for (const [a, b] of [[.34, 16], [.66, -14], [.86, 10]]) { const y = hz + (H - hz) * a; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * .3, y - b, W * .6, y + b, W, y - b * .4); x.lineTo(W, y + 26); x.bezierCurveTo(W * .6, y + 30 + b, W * .3, y + 24 - b, 0, y + 20); x.fill(); }
  x.save(); x.translate(0, G.th);
  // ledningen
  x.strokeStyle = '#1f2a33'; x.lineWidth = 2.200; x.beginPath(); for (let a = -4; a <= W + 4; a += 8) { const y = G.ledning + haeng(a, W) + 1; a < 0 ? x.moveTo(a, y) : x.lineTo(a, y); } x.stroke();
  // foderbrættet
  const o = G.ring, k = o.rw / 2; x.save(); x.shadowColor = 'rgba(58,86,108,.5)'; x.shadowBlur = 26; x.shadowOffsetY = 12; rund(x, o, -k - 6); x.fillStyle = '#7a4f2c'; x.fill(); x.restore();
  rund(x, o, -k - 6); x.fillStyle = '#7a4f2c'; x.fill(); rund(x, o, -k - 4); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.500; x.stroke();
  x.save(); rund(x, o, k - 1); x.clip(); const bh = Math.max(24, o.h / 8); let i = 0; for (let y = o.y; y < o.y + o.h; y += bh, i++) { x.fillStyle = ['#cda273', '#c4976a', '#d3ab7d', '#c89d6e'][i % 4]; x.fillRect(o.x, y, o.w, bh); x.strokeStyle = 'rgba(122,79,44,.28)'; x.lineWidth = 1; for (let q = 0; q < 4; q++) { const yy = y + bh * (.16 + q * .22), f = r() * 30; x.beginPath(); x.moveTo(o.x, yy); x.bezierCurveTo(o.x + o.w * .3, yy - 3 + r() * 6, o.x + o.w * .6 + f, yy - 3 + r() * 6, o.x + o.w, yy); x.stroke(); } x.fillStyle = 'rgba(92,56,28,.55)'; x.fillRect(o.x, y + bh - 1.500, o.w, 1.500); }
  const hx = G.cw * G.s + 24, hy = G.ch * G.s / 2 + 14; for (let q = 0; q < 46; q++) { const a = r() * 6.283, l = .55 + r() * .4, px = G.cx + Math.cos(a) * (o.w / 2 - k - 8) * l, py = G.cy + Math.sin(a) * (o.h / 2 - k - 8) * l; if (Math.abs(px - G.cx) < hx && Math.abs(py - G.cy) < hy) continue; x.save(); x.translate(px, py); x.rotate(r() * 6.283); x.fillStyle = r() < .6 ? '#2b2722' : '#ecd9ae'; x.beginPath(); x.ellipse(0, 0, 4.300, 2.200, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = .7; x.beginPath(); x.moveTo(-3, 0); x.lineTo(3, 0); x.stroke(); x.restore(); }
  g = x.createRadialGradient(G.cx, G.cy, Math.min(o.w, o.h) * .3, G.cx, G.cy, Math.max(o.w, o.h) * .56); g.addColorStop(0, 'rgba(60,34,14,0)'); g.addColorStop(1, 'rgba(60,34,14,.34)'); x.fillStyle = g; x.fillRect(o.x, o.y, o.w, o.h); x.restore();
  // lidt sne på kanten af brættet
  x.strokeStyle = '#fbfdfe'; x.lineWidth = 6; x.lineCap = 'round'; const om = omkreds(); for (const [a, b] of [[.005, .07], [.9, .965]]) { x.beginPath(); for (let t = a; t <= b; t += .004) { const [px, py, v] = langs(t * om); const q = k + 6 + Math.sin(t * 190) * .9; t === a ? x.moveTo(px + Math.cos(v - Math.PI / 2) * q, py + Math.sin(v - Math.PI / 2) * q) : x.lineTo(px + Math.cos(v - Math.PI / 2) * q, py + Math.sin(v - Math.PI / 2) * q); } x.stroke(); }
  x.restore();
  const rc = $('ring'), dr = Math.min(devicePixelRatio || 1, 2); rc.width = G.W * dr; rc.height = G.H * dr; rc.dr = dr;
}
// ringen viser både farven, der skal følges, og hvilken vej turen går
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const fnug = Array.from({ length: 34 }, () => [Math.random(), Math.random(), .8 + Math.random() * 1.600, 9 + Math.random() * 16, Math.random() * 6]);
let sidst = 0;
function ringLoop(ts) {
  requestAnimationFrame(ringLoop); if (!G || document.hidden || ts - sidst < 31) return; const dt = Math.min(.1, (ts - sidst) / 1000); sidst = ts;
  const c = $('ring'), x = c.getContext('2d'); x.setTransform(c.dr, 0, 0, c.dr, 0, 0); x.clearRect(0, 0, G.W, G.H); const ro = ROLIG.matches;
  if (V) {
    const maalF = rgb(K.F[farveNu].bund); if (!ringFarve || ro) ringFarve = maalF.slice(); else ringFarve = ringFarve.map((v, i) => v + (maalF[i] - v) * Math.min(1, dt * 9));
    drej = ro ? retning : klem(drej + Math.sign(retning - drej) * dt * 3.500, Math.min(drej, retning), Math.max(drej, retning)); if (!ro) fase += drej * dt * 26;
    rund(x, G.ring, 0); x.strokeStyle = '#1f2a33'; x.lineWidth = G.ring.rw + 4; x.stroke(); x.strokeStyle = `rgb(${ringFarve.map(Math.round).join()})`; x.lineWidth = G.ring.rw; x.stroke();
    const om = omkreds(), N = Math.max(6, Math.round(om / 74)), m = G.ring.rw * .27, st = Math.abs(drej), v = Math.sign(drej) || 1; x.strokeStyle = farveNu === 1 ? '#1f2a33' : '#fff'; x.lineWidth = Math.max(2.400, G.ring.rw * .17); x.lineCap = x.lineJoin = 'round'; x.globalAlpha = .25 + .75 * st;
    for (let i = 0; i < N; i++) { const [px, py, a] = langs(fase + i * om / N); x.save(); x.translate(px, py); x.rotate(a); x.scale(v * st, 1); x.beginPath(); x.moveTo(-m * .55, -m); x.lineTo(m * .55, 0); x.lineTo(-m * .55, m); x.stroke(); x.restore(); } x.globalAlpha = 1;
  }
  if (!ro) { x.fillStyle = 'rgba(255,255,255,.85)'; for (const f of fnug) { f[1] += f[3] * dt / G.H; if (f[1] > 1) { f[1] = -.02; f[0] = Math.random(); } x.beginPath(); x.arc(f[0] * G.W + Math.sin(ts / 1400 + f[4]) * 9, f[1] * G.H, f[2], 0, 7); x.fill(); } }
}

// ---------- kort og fugle ----------
const saet = (e, x, y, rot, sk) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(rot || 0).toFixed(1)}deg) scale(${sk === undefined ? 1 : sk})`; };
function nyt(html, x, y, rot, sk) { const e = document.createElement('div'); e.className = 'k straks'; e.innerHTML = html; saet(e, x, y, rot, sk); $('lag').appendChild(e); void e.offsetWidth; e.classList.remove('straks'); return e; }
const orden = (a, b) => farve(a) - farve(b) || vaerdi(a) - vaerdi(b) || a - b;
function haandPlads(n) {
  const W = Math.min(G.W - 14, 980), sk = Math.floor((W - G.cw) / (G.cw * .5)) + 1, r = Math.min(Math.max(1, Math.ceil(n / sk)), G.faste + 1), bund = G.H - G.sb - G.ch / 2 - 2, ud = []; let i = 0;
  for (let k = 0; k < r; k++) { const m = Math.ceil((n - i) / (r - k)), sp = Math.min(G.cw + 5, (W - G.cw) / Math.max(1, m - 1)), x0 = G.W / 2 - sp * (m - 1) / 2; for (let j = 0; j < m; j++, i++) ud.push([x0 + j * sp, bund - (r - 1 - k) * G.ch * .52]); }
  G.haandTop = bund - (r - 1) * G.ch * .52 - G.ch / 2; return ud;
}
/* valgt: de kort, man er ved at lægge sammen. Kort med samme tal som et, der passer, kan komme med. */
const gruppe = c => V && V.regler.ens ? haand.filter(k => vaerdi(k) === vaerdi(c)) : [c];
function visHaand(lov) {
  haand.sort(orden); const pl = haandPlads(haand.length), ny = V && V.fase === 'trukket' && V.tur === 0 && lov ? V.trukket : null;
  haand.forEach((c, i) => {
    let e = els.get(c); if (!e) { e = nyt(K.forside(c), G.bunke[0], G.bunke[1], 0, G.s * .9); e.dataset.c = c; e.setAttribute('aria-label', K.navn(c)); els.set(c, e); }
    const nr = lov ? valgt.indexOf(c) : -1, i2 = lov && valgt.length ? vaerdi(c) === vaerdi(valgt[0]) : null, passer = !!lov && lov.includes(c), ok = i2 === null ? passer || (!!lov && V.regler.ens && lov.some(l => vaerdi(l) === vaerdi(c))) : i2; e.style.zIndex = 20 + i; e.classList.toggle('min', ok || passer); e.classList.toggle('daempet', !!lov && !ok); e.classList.toggle('valgt', nr >= 0);
    let m = e.querySelector('.nr'); if (nr >= 0 && valgt.length > 1) { if (!m) { m = document.createElement('b'); m.className = 'nr'; e.appendChild(m); } m.textContent = nr + 1; } else if (m) m.remove(); e.classList.toggle('ny', c === ny);
    if (ok) { e.setAttribute('role', 'button'); e.tabIndex = 0; } else { e.removeAttribute('role'); e.tabIndex = -1; }
    saet(e, pl[i][0], pl[i][1] - (nr >= 0 ? G.ch * (pl[0][1] === pl[pl.length - 1][1] ? .3 : .2) : c === ny ? 20 : (i2 === null ? passer && lov.length < haand.length : i2) ? 9 : 0));
  });
  placerTekst();
}
function placerTekst() { // teksten under brættet, Uni-firkanten i hjørnet og knappen i midten
  const sy = Math.min(G.haandTop - 34, G.ring.y + G.ring.h + G.ring.rw / 2 + 8), plads = G.lav || G.haandTop - sy - 28 >= 76;
  $('status').style.top = sy + 'px'; $('uni').style.top = (plads && !valgt.length ? G.haandTop - 84 : sy - 84) + 'px'; $('knaps').style.bottom = (G.H - sy + (G.lav ? 2 : 8)) + 'px';
}
function smidPlads(c) { return [G.smid[0] + ((c * 7) % 9) - 4, G.smid[1] + ((c * 5) % 7) - 3, ((c * 13) % 19) - 9, G.s]; }
function tilSmid(e, c, nr) { // kortet flyver hen øverst i de lagte kort
  e.className = 'k'; e.removeAttribute('role'); e.tabIndex = -1; nr = nr || 0; e.style.zIndex = 52 + nr; e.style.transitionDelay = nr * 95 + 'ms'; const m = e.querySelector('.nr'); if (m) m.remove(); smid.push({ c, e }); saet(e, ...smidPlads(c));
  const g = gen; setTimeout(() => { if (g !== gen) return; while (smid.length > 5) smid.shift().e.remove(); smid.forEach((x, i) => { x.e.style.zIndex = 7 + i; }); e.style.transitionDelay = ''; }, 330 + nr * 95);
}
function lavBord() {
  gen++; els.forEach(e => e.remove()); els = new Map(); smid = []; $('lag').querySelectorAll('.k,.fu,.bo,.fl').forEach(e => e.remove());
  fugle = navne.map((nv, p) => { if (!p) return null; const e = document.createElement('div'); e.className = 'fu'; e.innerHTML = `${K.spurv(huer[p])}<span class="an"></span><span class="pl">${esc(nv)}</span>`; $('lag').appendChild(e); return e; });
  $('bunke').innerHTML = K.BAG + K.BAG + K.BAG + '<b>Træk</b>'; $('uni').innerHTML = KNAP; placer();
}
const KNAP = `<svg viewBox="0 0 74 88" aria-hidden="true"><g class="rv"><path d="M37 0C52 0 59 12 59 26V34H15V26C15 12 22 0 37 0Z" fill="#ffd84a"/><circle cx="28.500" cy="13" r="3.200" fill="#1f2a33"/><circle cx="45.500" cy="13" r="3.200" fill="#1f2a33"/><path d="M31.500 17H42.500L37 24Z" fill="#e8742a"/><path d="M37 1Q36-5 41-7M35.500 1Q31-3 30-6" stroke="#ffd84a" stroke-width="3" fill="none" stroke-linecap="round"/></g><rect x="6" y="26" width="62" height="60" rx="13" fill="#c9a978"/><rect x="6" y="23" width="62" height="60" rx="13" fill="#fffdf6"/></svg>Uni!`;
function placer() { // alt, der ikke er hånden
  fugle.forEach((e, p) => { if (e) e.style.transform = `translate(${G.fugl[p][0]}px,${G.fugl[p][1]}px)`; }); const b = $('bunke'); b.style.transform = `translate(${G.bunke[0]}px,${G.bunke[1]}px) scale(${G.s})`; smid.forEach(x => saet(x.e, ...smidPlads(x.c)));
}
function visFugle() { fugle.forEach((e, p) => { if (!e) return; const a = e.querySelector('.an'); a.textContent = antal[p]; e.classList.toggle('en', antal[p] === 1); e.classList.toggle('tur', !!V && V.fase !== 'slut' && V.tur === p); e.classList.toggle('fang', !!V && V.saarbar === p && !iGang); }); }
function status(t, min) { const s = $('status').firstChild; s.textContent = t || ''; $('status').className = min ? 'min' : ''; s.style.fontSize = ''; let z = 18; while (s.scrollWidth > s.clientWidth && z > 13) s.style.fontSize = (--z) + 'px'; }
function boble(p, t, ms) {
  const e = document.createElement('div'); e.className = 'bo' + (p ? '' : ' op'); e.textContent = t; $('lag').appendChild(e); const b = e.offsetWidth / 2 + 8, x0 = p ? G.fugl[p][0] : G.W / 2, x = klem(x0, b, G.W - b); e.style.left = x + 'px'; e.style.setProperty('--dx', (x0 - x) + 'px'); e.style.top = (p ? G.fugl[p][1] + 38 : G.haandTop - 62) + 'px'; if (ms) e.style.animationDuration = ms + 'ms'; setTimeout(() => e.remove(), ms || 1500);
}
function flyv(p, html, sving) { const e = document.createElement('div'); e.className = 'fl'; e.innerHTML = html; e.style.left = (p ? klem(G.fugl[p][0], 34, G.W - 34) : G.W / 2) + 'px'; e.style.top = (p ? G.fugl[p][1] - G.b * .45 : G.haandTop - 26) + 'px'; $('lag').appendChild(e); setTimeout(() => e.remove(), 1250); }
const FORBUDT = '<svg viewBox="-15 -15 30 30"><circle r="10.500" fill="#fff" stroke="#d8322c" stroke-width="5"/><path d="M-7 7L7-7" stroke="#d8322c" stroke-width="5"/></svg>';

// ---------- hændelser ----------
const hvem = p => p ? navne[p] : 'Du', mig = p => p ? navne[p] : 'dig';
const kort = n => n + ' kort';
async function vis(e, v, hurtig) {
  const t = ms => vent(hurtig ? Math.min(90, ms * .2) : ms), p = e.p;
  switch (e.e) {
    case 'giv': {
      const g = gen; antal = v.antal.map(() => 0); haand = []; visFugle(); status(v.regler.maal ? `Runde ${v.runde}. Først til ${v.regler.maal} point` : `Runde ${v.runde}`); const h = v.h.slice().sort(orden), pl = haandPlads(h.length); placerTekst();
      for (let i = 0; i < h.length; i++) { const k = nyt(K.forside(h[i]), G.bunke[0], G.bunke[1], 0, G.s * .9); k.dataset.c = h[i]; k.setAttribute('aria-label', K.navn(h[i])); els.set(h[i], k); k.style.zIndex = 20 + i; saet(k, pl[i][0], pl[i][1]); haand.push(h[i]); for (let q = 1; q < v.n; q++) { const b = nyt(K.BAG, G.bunke[0], G.bunke[1], 0, G.s); b.style.zIndex = 9; saet(b, G.fugl[q][0], G.fugl[q][1] - G.b * .4, q * 50, .2); setTimeout(() => b.remove(), 330); antal[q] = i + 1; } visFugle(); L.giv(); await t(95); if (g !== gen) return; }
      await t(200); if (g !== gen) return; const k = nyt(K.forside(v.top), G.bunke[0], G.bunke[1], 0, G.s); farveNu = v.farve; retning = v.retning; tilSmid(k, v.top); L.kort(); await t(480); break;
    }
    case 'laeg': {
      const cs = e.cs || [e.c]; if (!p) haand = haand.filter(c => !cs.includes(c));
      if (!p && forud && forud.includes(e.c)) { forud = null; visHaand(); } else if (!p) { cs.forEach((c, i) => { let el = els.get(c); els.delete(c); if (!el) el = nyt(K.forside(c), G.W / 2, G.H - 60); tilSmid(el, c, i); }); visHaand(); kortlyd(cs.length); }
      else { cs.forEach((c, i) => tilSmid(nyt(K.forside(c), G.fugl[p][0], G.fugl[p][1] - G.b * .4, 30, .25), c, i)); kortlyd(cs.length); }
      antal[p] = e.igen; visFugle(); const w = farve(e.c) === 4, skift = farveNu !== e.farve; farveNu = e.farve;
      status(w ? (cs.length > 1 && p ? `${navne[p]} lægger ${K.navne(cs)} og vælger ${K.F[e.farve].navn}` : `${hvem(p)} ${p ? 'vælger' : 'valgte'} ${K.F[e.farve].navn}`) : p ? `${navne[p]} lægger ${K.navne(cs)}` : ''); if (vaerdi(e.c) === 13) L.paafugl(); else if (vaerdi(e.c) === 14) { if (K.saet === 'enkle') L.paafugl(); else L.goeg(); } if (skift && !hurtig) setTimeout(() => L.fugl(e.farve), w ? 700 : 260); await t((w ? 820 : 360) + (cs.length - 1) * (p ? 260 : 95)); break;
    }
    case 'spring': flyv(p, FORBUDT); if (vaerdi(v.top) === 10) { if (K.saet === 'enkle') L.stop(); else L.kat(); status(K.ord.spring(p ? navne[p] : 'du', mig(p))); } else status(`${hvem(p)} springes over`); await t(780); break;
    case 'vend': retning = e.r; L.vind(); status(v.n === 2 ? K.ord.vend2 : e.lige ? K.ord.vendlige : K.ord.vend); await t(720); break;
    case 'straf': L.aeg(Math.min(4, e.k)); status(p ? `${navne[p]} skal lægge ${K.ord.oven(v.strafV)} ovenpå eller trække ${e.k}` : `Læg ${K.ord.oven(v.strafV)} ovenpå, eller træk ${kort(e.k)}`, !p); flyv(p, `<b>+${e.k}</b>`); await t(520); break;
    case 'traek': {
      if (!e.k) { status(`Der er ikke flere kort. ${hvem(p)} må melde pas`); await t(700); break; } if (e.hvorfor === 'straf') L.aeg(e.k);
      status(e.hvorfor === 'straf' ? `${hvem(p)} trækker ${kort(e.k)} og springes over` : e.hvorfor === 'fang' ? `${hvem(p)} trækker 2 kort i straf` : p ? `${navne[p]} trækker ${e.k === 1 ? 'et kort' : kort(e.k)}` : `Du trak ${e.k === 1 ? K.navn(e.ids[0]) : kort(e.k)}`); if (e.k > 1) flyv(p, `<b>+${e.k}</b>`);
      const sk = e.k > 6 ? 45 : 110; for (let i = 0; i < e.k; i++) { L.traek(); if (!p) { haand.push(e.ids[i]); visHaand(); } else { const b = nyt(K.BAG, G.bunke[0], G.bunke[1], 0, G.s); b.style.zIndex = 51; saet(b, G.fugl[p][0], G.fugl[p][1] - G.b * .4, 30, .22); setTimeout(() => b.remove(), 330); } antal[p]++; visFugle(); await t(sk); }
      await t(e.hvorfor === 'selv' ? (p ? 380 : 320) : 820); break;
    }
    case 'behold': status(p ? `${navne[p]} beholder kortet` : 'Du beholder kortet'); await t(p ? 420 : 200); break;
    case 'klaruni': L.uni(); break;
    case 'uni': L.uni(); boble(p, 'Uni!'); if (p) status(`${navne[p]} har ét kort tilbage`); await t(520); break;
    case 'fang': L.fang(); boble(p, p ? 'Øv!' : 'Du glemte at sige uni!', 1700); status(`${hvem(e.af)} fangede ${mig(p)}`); await t(1000); break;
    case 'byt': case 'rundt': {
      status(e.e === 'rundt' ? 'Nul: alle giver hånden videre' : `${hvem(p)} bytter hånd med ${mig(e.med)}`); L.vind(); const med = e.e === 'rundt' ? true : p === 0 || e.med === 0;
      if (med) { const til = e.e === 'rundt' ? (e.r > 0 ? 1 : v.n - 1) : p === 0 ? e.med : p; els.forEach(k => { saet(k, G.fugl[til][0], G.fugl[til][1] - G.b * .4, 40, .2); k.style.opacity = 0; setTimeout(() => k.remove(), 340); }); els = new Map(); await t(380); haand = v.h.slice(); visHaand(); } antal = v.antal.slice(); visFugle(); await t(900); break;
    }
    case 'bland': L.giv(); setTimeout(L.giv, 90); setTimeout(L.giv, 180); status('De lagte kort blandes og bliver til en ny bunke'); await t(700); break;
    case 'slut': status(p ? `${navne[p]} er af med alle kort` : 'Du er af med alle kort!', !p); if (p) L.tabt(); else L.vundet(); await t(1500); break;
    case 'ude': status(`${navne[p]} røg af. Computeren spiller videre`); await t(900); break;
    case 'inde': status(`${navne[p]} er tilbage`); await t(700); break;
  }
}
async function koer() {
  if (iGang) return; iGang = true; const g0 = {}; koer.nu = g0; knapper();
  while (koe.length && koer.nu === g0) {
    const m = koe.shift(), hurtig = koe.length > 1;
    if (m.navne && (m.navne.join('|') !== navne.join('|') || !fugle.length || !V || V.n !== m.v.n || m.ny)) { navne = m.navne; huer = m.huer; V = m.v; farveNu = m.v.farve; retning = m.v.retning; if (m.ny) drej = retning; antal = m.v.antal.slice(); haand = []; maal(); tegnBag(); lavBord(); }
    const handlet = m.ev.some(e => e.p === 0 && /^(laeg|traek|behold)$/.test(e.e)); if (handlet || m.igen || m.v.tur !== 0) sendt = false;
    if (V) V = Object.assign({}, V, { saarbar: -1 });
    for (const e of m.ev) { await vis(e, m.v, hurtig || document.hidden); if (koer.nu !== g0) return; }
    if (!sendt) forud = null; synk(m.v);
  }
  if (koer.nu !== g0) return; iGang = false; faerdig();
}
function synk(v) {
  V = v; farveNu = v.farve; retning = v.retning; antal = v.antal.slice(); const fo = forud || []; haand = v.h.filter(c => !fo.includes(c));
  els.forEach((e, c) => { if (!haand.includes(c)) { e.remove(); els.delete(c); } }); smid = smid.filter(x => { if (v.h.includes(x.c) && !fo.includes(x.c)) { x.e.remove(); return false; } return true; });
  if (forud === null && (!smid.length || smid[smid.length - 1].c !== v.top)) { const e = nyt(K.forside(v.top), ...G.smid, 0, G.s); tilSmid(e, v.top); } visHaand(); visFugle();
}
const taltur = () => { const t = V.top, f = farve(t), v = vaerdi(t), a = `en ${K.F[V.farve].navn}`; return f === 4 ? a : a + (v === 0 ? ' eller et 0' : v < 10 ? ` eller en ${v}'er` : ' eller ' + K.ord.et[v]); };
function faerdig() { // bordet står stille: hvem skal hvad?
  if (!V) return; visFugle(); const lov = V.fase !== 'slut' && V.tur === 0 && !sendt ? R.lovlige(R.fraSet(V), 0) : null; if (!lov || valgt.some(c => !haand.includes(c))) valgt = []; visHaand(lov || undefined);
  const b = $('bunke'), maaTraekke = !!lov && V.fase === 'tur'; b.classList.toggle('lok', maaTraekke && !lov.length); b.tabIndex = maaTraekke ? 0 : -1; b.querySelector('b').textContent = V.straf ? 'Træk ' + V.straf : 'Træk';
  if (lov) { if (!faerdig.var || faerdig.runde !== V.runde) { L.tur(); } faerdig.var = true; faerdig.runde = V.runde;
    status(V.fase === 'trukket' ? 'Læg kortet, du trak, eller behold det' : V.straf ? (lov.length ? `Læg ${K.ord.oven(V.strafV)} ovenpå, eller træk ${kort(V.straf)}` : `Træk ${kort(V.straf)}`) : lov.length ? `Din tur. Læg ${taltur()}` : 'Din tur. Intet passer, så træk et kort', true); if (valgt.length) visValg(); }
  else { faerdig.var = false; if (V.fase !== 'slut' && V.tur) status('Venter på ' + navne[V.tur]); }
  knapper(); const cb = roCb; roCb = []; cb.forEach(f => f()); if (V.fase === 'slut' && paaSlut && !faerdig.stille) paaSlut(V, navne, huer);
}
function knapper() {
  const k = $('knap'), p = $('uni'), ro = !iGang && V && V.fase !== 'slut'; if (!V) { k.style.display = p.style.display = $('klaeg').style.display = $('kalle').style.display = 'none'; return; } p.style.display = V.fase === 'slut' ? 'none' : '';
  const fang = ro && V.saarbar > 0, behold = ro && V.tur === 0 && V.fase === 'trukket' && !sendt, vaelger = ro && V.tur === 0 && !sendt && valgt.length > 0, g = vaelger ? gruppe(valgt[0]) : [], kl2 = $('klaeg'), ka = $('kalle'); k.style.display = fang || (behold && !vaelger) ? 'block' : 'none'; if (fang) k.textContent = `Fang ${navne[V.saarbar]}!`; else if (behold) k.textContent = 'Behold kortet'; k.onclick = e => { e.stopPropagation(); L.vaek(); if (fang) { k.style.display = 'none'; ud({ a: 'fang' }); } else if (behold) send({ a: 'behold' }); };
  kl2.style.display = vaelger ? 'block' : 'none'; if (vaelger) kl2.textContent = valgt.length > 1 ? `Læg ${valgt.length} kort` : 'Læg kortet'; ka.style.display = vaelger && g.length > valgt.length ? 'block' : 'none'; ka.textContent = `Tag alle ${g.length}`;
  const sagt = V.uni[0], haster = ro && !sagt && V.saarbar === 0, klar = ro && !sagt && !haster && V.tur === 0 && haand.length - (valgt.length || 1) === 1 && R.lovlige(R.fraSet(V), 0).length > 0;
  const kl = sagt ? 'sagt' : haster ? 'haster' : klar ? 'klar' : ''; if (p.className !== kl) p.className = kl;
  p.style.visibility = vaelger && !kl ? 'hidden' : ''; $('knaps').style.right = vaelger && kl && G.W < 700 ? '82px' : ''; // plads til de løftede kort
}

// ---------- tryk ----------
function send(a) { sendt = true; ud(a); if (!iGang) faerdig(); }
const kortlyd = n => { for (let i = 0; i < n; i++) setTimeout(L.kort, i * 95); };
function laeg(cs, ekstra) { // kortene flyver med det samme, også før værten har svaret
  if (sendt || cs.some(c => !els.get(c))) return; forud = cs.slice(); valgt = []; const e = cs.map(c => els.get(c)); cs.forEach(c => els.delete(c)); haand = haand.filter(x => !cs.includes(x)); e.forEach((k, i) => tilSmid(k, cs[i], i)); kortlyd(cs.length);
  send(Object.assign(cs.length > 1 ? { a: 'laeg', c: cs[0], cs: cs.slice() } : { a: 'laeg', c: cs[0] }, ekstra));
}
function laegKort(cs) {
  const v = vaerdi(cs[0]);
  if (v > 12) vaelgFarve(f => laeg(cs, { farve: f }));
  else if (V.regler.byt && v === 7 && V.h.length > cs.length && V.n > 2) vaelgSpiller(m => laeg(cs, { med: m })); else laeg(cs, V.regler.byt && V.n === 2 ? { med: 1 } : {});
}
/* Det første kort skal passe på bunken. Vælger man et andet først, kommer et, der passer, selv med nederst. */
function visValg(fjernet) {
  const lov = R.lovlige(R.fraSet(V), 0); if (valgt.length && !valgt.some(c => lov.includes(c))) { const l = fjernet ? undefined : gruppe(valgt[0]).find(c => lov.includes(c)); if (l === undefined) valgt = []; else valgt.unshift(l); }
  if (!valgt.length) return faerdig(); const i = valgt.findIndex(c => lov.includes(c)); if (i > 0) valgt.unshift(...valgt.splice(i, 1)); visHaand(lov); knapper(); const v = vaerdi(valgt[0]), n = valgt.length;
  status(n < 2 ? `Tryk på flere ${K.flertal(v)}, eller læg kortet` : v > 12 ? `${n} kort valgt. Du vælger farven bagefter` : `${n} kort valgt. ${K.F[farve(valgt[n - 1])].navn[0].toUpperCase() + K.F[farve(valgt[n - 1])].navn.slice(1)} kommer til at gælde`, true);
}
function tagAlle() { // den farve, man har flest af bagefter, lægges øverst
  const g = gruppe(valgt[0]), rest = [0, 0, 0, 0, 0]; haand.forEach(c => { if (!g.includes(c)) rest[farve(c)]++; }); valgt = valgt.concat(g.filter(c => !valgt.includes(c)).sort((a, b) => rest[farve(a)] - rest[farve(b)])); visValg();
}
const slipValg = () => { if (valgt.length) { valgt = []; if (!iGang) faerdig(); } };
const minTur = () => V && !iGang && !sendt && V.fase !== 'slut' && V.tur === 0;
function tryk(c) {
  if (!minTur()) return; const s = R.fraSet(V), g = gruppe(c), flere = g.length > 1 && R.lovlige(s, 0).some(k => vaerdi(k) === vaerdi(c)), hv = R.nej(s, 0, c);
  if (valgt.length && vaerdi(valgt[0]) === vaerdi(c)) { // i gang med at vælge: tag med, tag fra, eller læg det ene, der er valgt
    if (!valgt.includes(c)) { valgt.push(c); L.giv(); return visValg(); } if (valgt.length === 1) return laegKort(valgt.slice()); valgt = valgt.filter(k => k !== c); L.giv(); return visValg(true);
  }
  if (valgt.length) { valgt = []; faerdig(); } if (flere) { valgt = [c]; L.giv(); return visValg(); }
  if (hv) { L.nej(); const e = els.get(c); e.classList.remove('nej'); void e.offsetWidth; e.classList.add('nej'); status(hv === 'goeg' ? `${K.ord.plus4} må kun lægges, når du ikke har en ${K.F[V.farve].navn}` : hv === 'straf' ? `Kun ${K.ord.kun(V.strafV)} kan lægges ovenpå` : hv === 'trukket' ? 'Du må kun lægge det kort, du lige trak' : `Det passer ikke. Læg ${taltur()}`, true); return; }
  laegKort([c]);
}
function lukVaelg() { $('vaelg').classList.remove('on'); $('vaelg').innerHTML = ''; }
function vaelgFarve(cb) {
  const a = [0, 1, 2, 3].map(f => V.h.filter(c => farve(c) === f).length); $('vaelg').innerHTML = `<h2>Vælg farve</h2><div class="gi">${K.F.map((f, i) => `<button data-f="${i}" style="background:${f.bund};color:${i === 1 ? K.BLAEK : '#fff'}" aria-label="${f.navn}, du har ${a[i]}">${K.saet === 'enkle' ? `<svg viewBox="-17 -15 34 30">${K.MAERKE[i]}</svg>` : `<svg viewBox="8 26 84 100">${K.FUGL[i]()}</svg>`}${f.navn[0].toUpperCase() + f.navn.slice(1)}</button>`).join('')}</div><button class="fo">Fortryd</button>`; $('vaelg').classList.add('on');
  $('vaelg').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { lukVaelg(); if (minTur()) cb(+b.dataset.f); } else if (e.target.closest('.fo') || e.target.id === 'vaelg') lukVaelg(); };
}
function vaelgSpiller(cb) {
  $('vaelg').innerHTML = `<h2>Byt hånd med</h2><div class="li">${navne.map((n, p) => p ? `<button data-p="${p}">${K.spurv(huer[p])}${esc(n)}<span>${kort(V.antal[p])}</span></button>` : '').join('')}</div><button class="fo">Fortryd</button>`; $('vaelg').classList.add('on');
  $('vaelg').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { lukVaelg(); if (minTur()) cb(+b.dataset.p); } else if (e.target.closest('.fo') || e.target.id === 'vaelg') lukVaelg(); };
}
$('lag').addEventListener('click', e => { L.vaek(); const k = e.target.closest('.k[data-c]'); if (k && els.get(+k.dataset.c) === k) return tryk(+k.dataset.c); if (valgt.length && minTur() && e.target.closest('.k')) return laegKort(valgt.slice()); if (e.target.closest('#bunke') && minTur() && V.fase === 'tur') return send({ a: 'traek' }); const f = e.target.closest('.fu.fang'); if (f && V && V.saarbar > 0) ud({ a: 'fang' }); });
$('scene').addEventListener('click', e => { if (valgt.length && !e.target.closest('.k,button,.fu')) slipValg(); });
$('klaeg').onclick = () => { L.vaek(); if (minTur() && valgt.length) laegKort(valgt.slice()); }; $('kalle').onclick = () => { L.vaek(); if (minTur() && valgt.length) { L.giv(); tagAlle(); } };
addEventListener('keydown', e => { if (e.key === 'Escape') slipValg(); });
$('lag').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.c) { e.preventDefault(); tryk(+e.target.dataset.c); } });
$('uni').onclick = () => { L.vaek(); if (!V || V.fase === 'slut' || V.uni[0]) return; if (haand.length === 1 || (V.tur === 0 && !sendt && R.kanUni(R.fraSet(V), 0))) ud({ a: 'uni' }); else { L.nej(); if (!iGang) status('Sig uni, når du lægger dit næstsidste kort'); } };
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { maal(); tegnBag(); if (V && fugle.length) { placer(); if (iGang) visHaand(); else faerdig(); } }, 90); });

Y.UniBord = {
  modtag(m) { koe.push(m); koer(); }, ro: () => iGang || koe.length ? new Promise(r => roCb.push(r)) : Promise.resolve(),
  nulstil() { koer.nu = null; iGang = false; koe = []; const cb = roCb; roCb = []; V = null; navne = []; huer = []; fugle = []; sendt = false; forud = null; valgt = []; faerdig.var = false; lukVaelg(); lavBord(); $('bunke').innerHTML = ''; status(''); knapper(); maal(); tegnBag(); cb.forEach(f => f()); },
  nyeKort() { els.forEach((e, c) => { e.innerHTML = K.forside(c); e.setAttribute('aria-label', K.navn(c)); }); smid.forEach(x => { x.e.innerHTML = K.forside(x.c); }); if (V && !iGang) faerdig.stille = true, faerdig(), faerdig.stille = false; }, // når man skifter mellem fugle og enkle kort midt i et spil
  start(u, s) { ud = u; paaSlut = s; maal(); tegnBag(); requestAnimationFrame(ringLoop); }, tegn() { maal(); tegnBag(); if (V) { placer(); visHaand(); } }, status, esc, tryk, get V() { return V; }, get iGang() { return iGang; }, get G() { return G; }, get haand() { return haand; }, get valgt() { return valgt; }, get sendt() { return sendt; }
};
})(window);
