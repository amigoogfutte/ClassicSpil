/* Uni – spillets gang, menuer og spil fra hver sin telefon. Værtens telefon regner spillet ud og sender hver spiller præcis det, han må se. */
(function () {
'use strict';
const $ = id => document.getElementById(id), R = UniRegler, K = UniKort, L = UniLyd, B = UniBord, esc = B.esc;
const LS = { get(k, d) { try { const v = localStorage.getItem('uni.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('uni.' + k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem('uni.' + k); } catch (e) {} } };
const VALG = Object.assign({ mod: 3, niv: 1, maal: 0, ens: true, stabl: true, til: false, byt: false, frit: false, lyd: true, kort: 'fugle' }, LS.get('valg', {})); K.saet = VALG.kort;
if (!(VALG.rv >= 2)) { VALG.ens = VALG.stabl = true; VALG.rv = 2; LS.set('valg', VALG); } // flere ens og +4 på +2 blev slået til for alle 1. januar 2027
let stat = LS.get('stat', { spil: 0, vundet: 0 });
const NAVNE = ['Egon', 'Gerda', 'Bent', 'Karla', 'Verner', 'Ditte', 'Aksel'];
function spillerNavn() { try { const a = JSON.parse(localStorage.getItem('spil.aktiv') || 'null'), l = JSON.parse(localStorage.getItem('spil.spillere') || '[]'), p = l.find(x => x.id === a); if (p) return p.navn; } catch (e) {} return ''; }
const mpNavn = () => (LS.get('mpnavn', '') || '').trim() || spillerNavn() || 'Spiller';
const gemValg = () => LS.set('valg', VALG), regler = () => ({ ens: VALG.ens, stabl: VALG.stabl, til: VALG.til, byt: VALG.byt, frit: VALG.frit, maal: VALG.maal });
const vent = ms => new Promise(r => setTimeout(r, ms));
/* S: hele spillet (kun hos værten eller når man spiller alene). saeder[0] er altid en selv. MP: null når man spiller alene. */
let S = null, saeder = [], loeb = 0, venter = null, MP = null;
const vaert = () => !MP || MP.vaert;

// ---------- værten styrer spillet ----------
function pakke(i, ev, ekstra) { const n = saeder.length; return Object.assign({ v: R.set(S, i), ev: R.setEv(S, ev.filter(e => e.e !== 'klaruni' || e.p === i), i), navne: saeder.map((_, k) => saeder[(i + k) % n].navn), huer: saeder.map((_, k) => (i + k) % n) }, ekstra); }
function ud(ev, ekstra) {
  saeder.forEach((s, i) => { if (i && s.menneske && s.id !== undefined && !s.vaek) Net.send(Object.assign({ t: 'v' }, pakke(i, ev, ekstra)), s.id); });
  B.modtag(pakke(0, ev, ekstra)); if (!MP) { if (S.fase === 'slut' && R.faerdig(S)) LS.del('spil'); else LS.set('spil', { S, navne: saeder.map(s => s.navn), niv: VALG.niv }); }
}
function handling(i, a) { // fra en spiller, også når det ikke er hans tur
  if (!S || !a) return;
  if (a.a === 'uni') { const ev = R.sigUni(S, i); if (ev) ud(ev); return; }
  if (a.a === 'fang') { const ev = R.fang(S, i); if (ev) ud(ev); return; }
  if (venter && venter.p === i && S.tur === i) { const r = venter.res; venter = null; r(a); } else if (i) gensend(i);
}
function gensend(i) { const s = saeder[i]; if (s && s.id !== undefined) Net.send(Object.assign({ t: 'v' }, pakke(i, [], { igen: true })), s.id); }
function opdag(id) { // computeren kan også opdage, at nogen glemte at sige uni
  const p = S.saarbar; if (p < 0) return; const nr = S.smid.length;
  for (let q = 0; q < S.n; q++) if (q !== p && !saeder[q].menneske && Math.random() < R.OPDAGER[VALG.niv]) { setTimeout(() => { if (id !== loeb || !S || S.saarbar !== p || S.smid.length !== nr) return; const ev = R.fang(S, q); if (ev) ud(ev); }, 2100 + Math.random() * 1300); return; }
}
async function gang() {
  const id = ++loeb; venter = null;
  while (id === loeb && S.fase !== 'slut') {
    const p = S.tur, s = saeder[p]; let a;
    if (s.menneske) { a = await new Promise(res => { venter = { p, res }; }); if (id !== loeb) return; if (!a) continue; }
    else {
      await B.ro(); if (id !== loeb) return; const fase = S.fase;
      await vent(S.saarbar >= 0 ? 3500 : fase === 'trukket' ? 420 : 520 + Math.random() * 480); if (id !== loeb) return; await B.ro(); if (id !== loeb) return; if (S.tur !== p || S.fase !== fase || s.menneske) continue;
      a = R.vaelg(S, p, VALG.niv); if (a.a === 'laeg' && S.hand[p].length - (a.cs ? a.cs.length : 1) === 1 && Math.random() > R.GLEMMER[VALG.niv]) R.sigUni(S, p);
    }
    const ev = R.goer(S, p, a); if (!ev) { if (p) gensend(p); else B.modtag(pakke(0, [], { igen: true })); continue; }
    ud(ev); opdag(id); if (!MP) await B.ro();
  }
}
function nyRunde() { if (!S) return; lukArk(); R.giv(S); ud([{ e: 'giv' }], { ny: true }); titel(); gang(); }
function nytSpil() { S = R.nytSpil(saeder.length, regler()); nyRunde(); }
function alene() { L.vaek(); MP = null; saeder = [{ navn: spillerNavn() || 'Dig', menneske: true }].concat(NAVNE.slice(0, VALG.mod).map(navn => ({ navn, menneske: false }))); nytSpil(); }
function fortsaet(g) { L.vaek(); MP = null; S = g.S; VALG.niv = g.niv; saeder = g.navne.map((navn, i) => ({ navn, menneske: !i })); lukArk(); B.modtag(pakke(0, [], { ny: true })); titel(S.regler, S.runde); gang(); }

// ---------- ark ----------
let arkLuk = null;
function ark(h, bind, luk) { $('arkb').innerHTML = h; $('arkb').scrollTop = 0; $('ark').classList.add('on'); arkLuk = luk || null; if (bind) bind(); }
function lukArk() { $('ark').classList.remove('on'); arkLuk = null; }
$('ark').addEventListener('click', e => { if (e.target.id === 'ark' && arkLuk) arkLuk(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && arkLuk && $('ark').classList.contains('on')) arkLuk(); });
function titel(r, runde) { const v = S ? { regler: S.regler, runde: S.runde } : r ? { regler: r, runde } : null; $('titel').lastElementChild.textContent = v ? `Runde ${v.runde}${v.regler.maal ? `, først til ${v.regler.maal}` : ''}` : ''; }
const seg = (k, l) => `<div class="seg" data-k="${k}">${l.map(([v, t]) => `<button data-v="${v}" class="${VALG[k] === v ? 'on' : ''}" aria-pressed="${VALG[k] === v}">${t}</button>`).join('')}</div>`;
function bindSeg(efter) { document.querySelectorAll('#arkb .seg[data-k]').forEach(s => s.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; VALG[s.dataset.k] = +b.dataset.v; gemValg(); s.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (efter) efter(); }); }
const MAAL = [[0, 'Én runde'], [200, '200 point'], [500, '500 point']];
const husr = () => [['ens', 'Flere ens på én gang', `Har du flere med samme tal eller tegn, kan du lægge dem samtidig. Det første skal passe, og det sidste bestemmer farven. Virkningen lægges sammen, ${K.ord.ens}.`], ['stabl', ...K.ord.stabl], ['til', 'Træk, til du kan', 'Du trækker kort, indtil du får et, der passer. Ellers trækker man kun ét.'], ['byt', '0 og 7 bytter hænder', 'Ved 0 giver alle deres hånd videre. Ved 7 bytter du hånd med en, du selv vælger.'], ['frit', K.ord.frit, 'Ellers må +4 kun lægges, når du ikke har et kort i den rigtige farve.']];
const hrTekst = () => { const n = husr().filter(h => VALG[h[0]]).length; return n ? `Husregler (${n} slået til)` : 'Husregler'; };
function husregler(tilbage) {
  ark(`<h2>Husregler</h2><p>Slå dem til, I plejer at spille med.</p>${husr().map(([k, t, u]) => `<button class="hr" role="switch" data-h="${k}" aria-checked="${!!VALG[k]}"><span><b>${t}</b><small>${u}</small></span><span class="kn"></span></button>`).join('')}<button class="go" id="a1">Færdig</button>`, () => { $('arkb').querySelectorAll('.hr').forEach(b => b.onclick = () => { const k = b.dataset.h; VALG[k] = !VALG[k]; gemValg(); b.setAttribute('aria-checked', VALG[k]); }); $('a1').onclick = tilbage; }, tilbage);
}
const HOVED = `<div class="hoved"><h1>Uni</h1><div class="fire">${[0, 1, 2, 3].map(f => `<svg viewBox="10 26 80 100" aria-hidden="true">${K.FUGL[f]()}</svg>`).join('')}</div></div>`;
/* fuglekort eller enkle kort: gælder kun på ens egen telefon */
const KORTSAET = [['fugle', 'Fugle', [7, 35, 62]], ['enkle', 'Enkle', [7, 35, 62]]];
const kortvalg = () => `<div class="lab">Dine kort</div><div class="ks" role="group" aria-label="Dine kort">${KORTSAET.map(([id, t, l]) => `<button data-s="${id}" aria-pressed="${K.saet === id}">${K.medSaet(id, () => l.map(c => `<i>${K.forside(c)}</i>`).join(''))}<b>${t}</b></button>`).join('')}</div>`;
function saetKort(id) { VALG.kort = id; K.saet = id; gemValg(); B.nyeKort(); }
function bindKort() { const b = [...$('arkb').querySelectorAll('.ks button')]; b.forEach(x => x.onclick = () => { saetKort(x.dataset.s); b.forEach(y => y.setAttribute('aria-pressed', y === x)); }); }
function menu() {
  if (MP) { try { Net.farvel(); } catch (e) {} MP = null; } loeb++; venter = null; S = null; saeder = []; B.nulstil(); titel(); const g = LS.get('spil', null), har = g && g.S && g.S.hand;
  ark(`${HOVED}<p>Læg samme farve eller samme tegn, og kom først af med kortene.</p>${har ? `<button class="go" id="a0">Fortsæt spillet</button>` : ''}
<div class="lab">Modspillere</div>${seg('mod', [1, 2, 3, 4, 5, 6, 7].map(x => [x, x]))}<div class="lab">Computeren spiller</div>${seg('niv', [[0, 'Let'], [1, 'Mellem'], [2, 'Svært']])}<div class="lab">Spil til</div>${seg('maal', MAAL)}${kortvalg()}
<button class="${har ? 'ned' : 'go'}" id="a1">${har ? 'Start et nyt spil' : 'Start spillet'}</button><button class="ned" id="a3">Spil fra hver jeres telefon</button><div class="to"><button class="ned" id="a4">${hrTekst()}</button><button class="ned" id="a2">Regler</button></div>${stat.spil ? `<div class="not" style="text-align:center;margin-top:14px">Du har vundet ${stat.vundet} af ${stat.spil} spil mod computeren.</div>` : ''}`, () => { bindSeg(); bindKort(); if (har) $('a0').onclick = () => fortsaet(g); $('a1').onclick = alene; $('a2').onclick = () => visRegler(menu); $('a3').onclick = () => mpMenu(); $('a4').onclick = () => husregler(menu); });
}
function visRegler(tilbage) {
  const r = (c, t, u) => `<li>${K.forside(c)}<span><b>${t}</b>${u}</span></li>`, H = husr().filter(h => VALG[h[0]]);
  ark(`<h2>Regler</h2><p>Alle får 7 kort. Når det er din tur, lægger du et kort, der har samme farve eller samme tal eller tegn som det øverste. Passer intet, trækker du ét kort. Passer det, må du lægge det med det samme.</p><p>Ringen om kortene viser, hvilken farve der gælder, og pilene viser, hvilken vej turen går.</p>
<h3>De særlige kort</h3><ul class="rk">${K.ord.regler.map(([t, u], i) => r([10, 36, 62, 100, 104][i], t, i < 4 ? u : `${u} ${VALG.frit ? 'Den må altid lægges.' : 'Må kun lægges, når du ikke har et kort i den farve, der gælder.'}`)).join('')}</ul>
<h3>Husk at sige uni</h3><p>Tryk på Uni-firkanten, når du lægger dit næstsidste kort. Glemmer du det, kan de andre fange dig, indtil den næste har haft sin tur. Så trækker du 2 kort.</p>
<h3>Point</h3><p>Den, der først er af med kortene, vinder runden og får point for de kort, de andre sidder med: tallene tæller det, der står på dem, ${K.ord.point}.</p>${H.length ? `<h3>Jeres husregler</h3>${H.map(h => `<p><b>${h[1]}.</b> ${h[2].split(' Ellers ')[0]}</p>`).join('')}` : ''}<button class="ned" id="a1">Tilbage</button>`, () => { $('a1').onclick = tilbage; }, tilbage);
}
function resultat(v, navne, huer) { // efter en runde; tegnes ens hos vært og gæster
  const m = v.regler.maal, slut = !m || v.point[v.vinder] >= m, w = v.vinder; if (!MP && slut && resultat.sidst !== S) { resultat.sidst = S; stat.spil++; if (!w) stat.vundet++; LS.set('stat', stat); }
  const sum = v.aabne.reduce((a, h) => a + h.reduce((b, c) => b + R.point(c), 0), 0), r = navne.map((n, p) => p).sort((a, b) => m ? v.point[b] - v.point[a] : (a === w ? -1 : b === w ? 1 : v.aabne[a].length - v.aabne[b].length)), flere = v.sejre.reduce((a, b) => a + b, 0) > 1;
  const gaest = MP && !MP.vaert, h = m && slut ? (w ? `${navne[w]} vandt spillet` : 'Du vandt spillet!') : w ? `${navne[w]} vandt runden` : 'Du vandt runden!';
  ark(`<h2>${esc(h)}</h2><p>${m ? `${w ? 'Runden gav' : 'Du fik'} ${sum} point${slut ? '.' : `. Først til ${m} vinder.`}` : w ? (v.aabne[0].length === 1 ? 'Du manglede kun ét kort.' : `Du havde ${v.aabne[0].length} kort tilbage.`) : 'Du kom først af med alle kort.'}</p>
<ul class="res">${r.map(p => `<li class="${p === w ? 'vandt' : ''}">${K.spurv(huer[p])}<div class="nv"><b>${esc(p ? navne[p] : 'Dig')}</b>${v.aabne[p].length ? `<div class="mk">${v.aabne[p].slice(0, 22).map(c => `<i>${K.forside(c)}</i>`).join('')}</div>` : ''}</div>${m ? `<div class="pt">${v.point[p]}</div>` : flere ? `<div class="pt">${v.sejre[p]}<small>${v.sejre[p] === 1 ? 'sejr' : 'sejre'}</small></div>` : ''}</li>`).join('')}</ul>
${gaest ? '<button class="go" disabled>Venter på værten …</button><button class="ned" id="a2">Forlad spillet</button>' : `<button class="go" id="a1">${m && slut ? 'Nyt spil' : 'Næste runde'}</button>${MP ? '<button class="ned" id="a3">Tag flere med, eller ret reglerne</button>' : ''}<button class="ned" id="a2">${MP ? 'Luk rummet' : 'Menu'}</button>`}`, () => { $('a2').onclick = menu; if ($('a3')) $('a3').onclick = tilLobby; if ($('a1')) $('a1').onclick = () => { L.vaek(); if (m && slut) nytSpil(); else nyRunde(); }; });
}

// ---------- fra hver sin telefon ----------
const FEJL = { ingenrum: 'Der er ikke noget spil med den kode. Tjek, at den er skrevet rigtigt.', igang: 'De er midt i et spil. Bed værten trykke »Tag flere med« efter runden.', fuldt: 'Der er ikke plads til flere.', optaget: 'Der er for mange spil i gang lige nu. Prøv igen om lidt.', net: 'Kunne ikke få forbindelse til Home Assistant. Tjek, at telefonen har internet.', ukendt: 'Forbindelsen blev afvist. Bed værten om et nyt link.', vaert: 'Værten lukkede spillet.', smidt: 'Der er ikke plads til flere i rummet.', genstart: 'Home Assistant genstartede, og rummet lukkede. Opret et nyt.' };
function mpMenu(fejl, kode) {
  const hjem = Net.hjem(); ark(`<h2>Spil fra hver jeres telefon</h2>${fejl ? `<p class="fejl" role="alert">${esc(fejl)}</p>` : ''}${hjem ? `<p>Den ene opretter et rum og deler koden. De andre går ind med den. Op til 8 spillere, og computeren kan fylde de tomme pladser.</p>
<label class="lab" for="mpn" style="display:block">Dit navn</label><input class="felt" id="mpn" maxlength="12" autocomplete="off" placeholder="Skriv dit navn" value="${esc(LS.get('mpnavn', '') || spillerNavn())}"><button class="go" id="a1">Opret et rum</button>
<label class="lab" for="kod" style="display:block;margin-top:22px">Har du fået en kode?</label><input class="felt kode" id="kod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX" value="${esc(kode || '')}"><button class="ned" id="a2">Gå ind i rummet</button>` : '<p>Telefonerne finder hinanden gennem jeres Home Assistant, og den her telefon er ikke koblet på endnu.</p><p>Har du fået et invitationslink, så åbn det. Ellers åbn <b>Spil</b> i sidemenuen i Home Assistant, og brug linket derfra én gang på telefonen.</p>'}<button class="ned" id="a3">Tilbage</button>`, () => {
    if (hjem) { const gem = () => LS.set('mpnavn', $('mpn').value.trim()); $('a1').onclick = () => { gem(); opret(); }; $('a2').onclick = () => { gem(); const k = $('kod').value.toUpperCase().replace(/[^A-Z]/g, ''); if (k.length === 5) gaaInd(k); else mpMenu('Koden er 5 bogstaver.', k); }; } $('a3').onclick = menu;
  }, menu);
}
const unik = n => { let m = n, i = 2; while (saeder.some(s => s.navn === m)) m = n.slice(0, 10) + ' ' + i++; return m; };
const afbrudt = h => { const spil = MP && MP.fase === 'spil'; MP = null; loeb++; venter = null; S = null; B.nulstil(); titel(); if (spil) ark(`<h2>Spillet lukkede</h2><p>${esc(FEJL[h] || FEJL.net)}</p><button class="go" id="a1">Menu</button>`, () => { $('a1').onclick = menu; }); else mpMenu(FEJL[h] || FEJL.net); };
function opret() {
  L.vaek(); loeb++; S = null; ark('<h2>Opretter et rum …</h2>'); MP = { vaert: true, fase: 'lobby', antal: 2 };
  Net.opret({ navn: mpNavn() }, {
    rum(m, igen) { if (igen) return; MP.kode = m.kode; saeder = [{ navn: m.navn || mpNavn(), menneske: true, id: 0 }]; lobby(); },
    kom(m) {
      if (!MP) return; const i = saeder.findIndex(s => s.id === m.id);
      if (i > 0) { const s = saeder[i]; s.vaek = false; s.menneske = true; if (MP.fase === 'lobby') { lobby(); return; } ud([{ e: 'inde', p: i }], { igen: true }); return; }
      if (MP.fase !== 'lobby') return; if (saeder.length >= 8) { Net.raa({ t: 'smid', id: m.id }); return; }
      saeder.push({ navn: unik(m.navn), menneske: true, id: m.id }); MP.antal = Math.max(MP.antal, saeder.length); lobby();
    },
    m(d, fra) { const i = saeder.findIndex(s => s.id === fra); if (i > 0 && d && d.t === 'h' && MP.fase === 'spil') handling(i, d.a); },
    gik: m => vaek(m.id, false), ude: m => vaek(m.id, true), fejl: afbrudt, lukket: afbrudt, net(ok) { if (!ok) B.status('Forbindelsen røg. Prøver igen …'); }
  });
}
function vaek(id, helt) {
  const i = saeder.findIndex(s => s.id === id); if (!MP || i < 1) return; const s = saeder[i];
  if (MP.fase === 'lobby') { if (helt) saeder.splice(i, 1); else s.vaek = true; lobby(); return; }
  if (helt) s.id = undefined; s.vaek = true; if (!s.menneske) return; s.menneske = false; ud([{ e: 'ude', p: i }]); if (venter && venter.p === i) { const r = venter.res; venter = null; r(null); }
}
const liste = (n, v) => `<ul class="sl">${n.map((x, i) => `<li>${K.spurv(i)}${esc(x)}${i ? '' : ' (vært)'}</li>`).join('')}</ul>`;
function lobby() {
  const n = saeder.length, her = saeder.filter(s => !s.vaek).length; MP.fase = 'lobby'; MP.antal = Math.max(2, n, Math.min(8, MP.antal));
  saeder.forEach((s, i) => { if (i && !s.vaek) Net.send({ t: 'lobby', kode: MP.kode, navne: saeder.map(x => x.navn), antal: MP.antal }, s.id); });
  if (MP.iRegler) return;
  ark(`<h2>Rummet er klar</h2><p>Del linket, eller sig koden højt. De andre åbner Uni og trykker »Spil fra hver jeres telefon«.</p><div class="kodestor">${esc(MP.kode)}</div><button class="ned" id="a5">Del invitation</button>
<div class="lab">Med i rummet</div>${liste(saeder.map(s => s.navn))}<div class="lab">Spillere i alt</div><div class="seg" id="ant">${[2, 3, 4, 5, 6, 7, 8].map(x => `<button data-v="${x}" class="${MP.antal === x ? 'on' : ''}" ${x < n ? 'disabled style="opacity:.3"' : ''}>${x}</button>`).join('')}</div><div class="not">${MP.antal > n ? (MP.antal - n === 1 ? 'Computeren spiller på den sidste plads.' : `Computeren spiller på ${MP.antal - n} pladser.`) : 'Ingen computer med.'}</div>
<div class="lab">Spil til</div>${seg('maal', MAAL)}<button class="ned" id="a4">${hrTekst()}</button><button class="go" id="a1" ${her < 2 ? 'disabled' : ''}>${her < 2 ? 'Venter på mindst én mere …' : 'Start spillet'}</button><button class="ned" id="a2">Luk rummet</button>`, () => {
    bindSeg(); $('ant').onclick = e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled) { MP.antal = +b.dataset.v; const y = $('arkb').scrollTop; lobby(); $('arkb').scrollTop = y; } }; $('a1').onclick = mpStart; $('a2').onclick = menu; $('a4').onclick = () => { MP.iRegler = true; husregler(() => { MP.iRegler = false; lobby(); }); };
    $('a5').onclick = async () => { const url = Net.link(); try { if (navigator.share) await navigator.share({ title: 'Uni', text: 'Spil Uni med mig. Koden er ' + MP.kode, url }); else { await navigator.clipboard.writeText(url); $('a5').textContent = 'Linket er kopieret'; } } catch (e) {} };
  });
}
function mpStart() {
  L.vaek(); saeder = saeder.filter(s => !s.vaek); if (saeder.length < 2) return lobby(); while (saeder.length < MP.antal) saeder.push({ navn: unik(NAVNE.find(n => !saeder.some(s => s.navn === n)) || 'Egon'), menneske: false });
  MP.fase = 'spil'; Net.raa({ t: 'laas', v: true }); nytSpil();
}
function tilLobby() { loeb++; venter = null; S = null; saeder = saeder.filter(s => s.id !== undefined); MP.antal = Math.max(2, saeder.length); saeder.forEach(s => { s.menneske = true; }); Net.raa({ t: 'laas', v: false }); B.nulstil(); titel(); lobby(); }
function gaaInd(kode) {
  L.vaek(); loeb++; S = null; ark('<h2>Går ind i rummet …</h2>'); MP = { vaert: false, fase: 'lobby', kode };
  const venteark = (navne, antal) => ark(`<h2>Du er med</h2><p>Spillet går i gang, når værten trykker start.</p><div class="kodestor">${esc(MP.kode)}</div>${navne ? `<div class="lab">Med i rummet</div>${liste(navne)}${antal > navne.length ? `<div class="not">I bliver ${antal} spillere i alt.</div>` : ''}` : ''}<button class="ned" id="a1">Forlad rummet</button>`, () => { $('a1').onclick = menu; });
  Net.ind(kode, { navn: mpNavn() }, {
    rum(m, igen) { if (!MP) return; MP.kode = m.kode; if (MP.fase === 'lobby') venteark(); else if (igen) B.status('Du er på igen'); },
    m(d) {
      if (!MP || !d) return; if (d.t === 'lobby') { if (MP.fase === 'spil') { B.nulstil(); titel(); } MP.fase = 'lobby'; MP.kode = d.kode; venteark(d.navne, d.antal); return; }
      if (d.t === 'v') { if (MP.fase !== 'spil' || d.ny) lukArk(); if (MP.fase !== 'spil') d.ny = true; MP.fase = 'spil'; titel(d.v.regler, d.v.runde); B.modtag(d); }
    },
    vaert(m) { if (MP && MP.fase === 'spil') B.status(m.vaek ? 'Værten er væk et øjeblik …' : 'Værten er tilbage'); }, fejl(h) { if (MP && MP.fase === 'spil') afbrudt(h); else { MP = null; mpMenu(FEJL[h] || FEJL.net, kode); } }, lukket: afbrudt, net(ok) { if (!ok) B.status('Forbindelsen røg. Prøver igen …'); }
  });
}

// ---------- start ----------
function visLyd() { L.paa = VALG.lyd; $('blyd').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500H7.500L12 5.500V18.500L7.500 14.500H4Z" fill="currentColor"/>${VALG.lyd ? '<path d="M15.500 9Q17.500 12 15.500 15M18 6.500Q22 12 18 17.500"/>' : '<path d="M16 9.500L21 14.500M21 9.500L16 14.500"/>'}</svg>`; $('blyd').setAttribute('aria-label', VALG.lyd ? 'Slå lyd fra' : 'Slå lyd til'); }
$('blyd').onclick = () => { VALG.lyd = !VALG.lyd; gemValg(); visLyd(); L.vaek(); L.uni(); };
$('bmen').onclick = () => {
  if ($('ark').classList.contains('on') || !B.V) return; const mp = !!MP;
  ark(`<h2>Menu</h2><button class="go" id="a1">Spil videre</button><button class="ned" id="a2">Regler</button>${kortvalg()}<button class="ned" id="a3" style="margin-top:20px">${mp ? (MP.vaert ? 'Luk spillet for alle' : 'Forlad spillet') : 'Til forsiden af Uni'}</button><div class="not" style="text-align:center">${mp ? (MP.vaert ? '' : 'Går du, spiller computeren videre for dig.') : 'Spillet gemmes, så du kan fortsætte senere.'}</div>`, () => { const tilbage = () => { lukArk(); if (B.V && B.V.fase === 'slut' && !B.iGang) resultat.igen(); }; bindKort(); $('a1').onclick = tilbage; $('a2').onclick = () => visRegler(tilbage); $('a3').onclick = menu; arkLuk = tilbage; }, lukArk);
};
window.LUK = { pause: () => !MP, tekst: () => MP ? (MP.vaert ? 'Så lukker spillet for alle.' : MP.fase === 'spil' ? 'Så spiller computeren videre for dig.' : '') : S ? 'Spillet gemmes, så du kan fortsætte senere.' : '', foer: () => { if (MP) try { Net.farvel(); } catch (e) {} } };
B.start(a => { if (vaert()) handling(0, a); else Net.send({ t: 'h', a }); }, (v, n, h) => { resultat.igen = () => resultat(v, n, h); resultat(v, n, h); });
visLyd(); menu(); try { const k = Net.fraLink(); if (k) gaaInd(k); } catch (e) {}
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 20px Uni'), document.fonts.load('600 20px Uni')]).then(() => B.tegn()).catch(() => {});
try { if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('../../sw.js', { scope: '../../' }).catch(() => {}); } catch (e) {}
window.__uni = { get S() { return S; }, saetS(s) { S = s; }, get MP() { return MP; }, get saeder() { return saeder; }, VALG, get venter() { return !!venter; }, handling, ud, pakke, gang, R, B };
})();
