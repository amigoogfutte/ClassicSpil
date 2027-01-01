/* Uni – lyde, lavet i farten: fuglefløjt er korte toner, der glider meget hurtigt op og ned */
(function (G) {
'use strict';
let AC = null, ud = null; const L = { paa: true };
L.vaek = () => { if (!L.paa) return; try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); ud = AC.createDynamicsCompressor(); ud.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); } catch (e) {} };
const ok = () => AC && L.paa && AC.state !== 'closed';
function tone(f0, f1, d, v, t0, type) { // glidende tone
  if (!ok()) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (t0 || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.012, d * .25)); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(ud); o.start(t); o.stop(t + d + .03); } catch (e) {}
}
function sus(d, v, f0, f1, t0, blid, q) { // filtreret støj
  if (!ok()) return; try { const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (blid ? Math.sin(Math.PI * i / n) : Math.pow(1 - i / n, 3)); const s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime + (t0 || 0); s.buffer = b; h.type = 'bandpass'; h.frequency.setValueAtTime(f0, t); h.frequency.exponentialRampToValueAtTime(f1 || f0, t + d); h.Q.value = q || .8; g.gain.value = v; s.connect(h).connect(g).connect(ud); s.start(t); } catch (e) {}
}
const r = (a, b) => a + Math.random() * (b - a);
Object.assign(L, {
  kort() { sus(.07, .5, 2300); sus(.05, .35, 700); }, giv() { sus(.045, .2, 2800); }, traek() { sus(.11, .26, 1500, 3200); }, nej() { tone(210, 150, .12, .12, 0, 'triangle'); },
  uni() { tone(3100, 4700, .07, .2); tone(4700, 3300, .09, .2, .075); tone(3400, 5000, .08, .16, .21); },
  // de fire fugle synger, når farven skifter
  fugl(f) {
    if (f === 0) { let t = 0; for (const [a, b, d] of [[5200, 4100, .09], [3600, 4700, .07], [4800, 3000, .12], [5600, 5000, .05], [5000, 5700, .05], [5600, 3900, .11]]) { tone(a * r(.97, 1.03), b, d, .07, t); t += d + r(.015, .05); } }
    else if (f === 1) { for (let i = 0; i < 6; i++) tone(4300, 5100, .055, .05 + i * .006, i * .085); tone(4500, 4050, .42, .08, .56); }
    else if (f === 2) { for (let i = 0; i < 9; i++) tone(2050 - i * 48, 1450 - i * 35, .085, .1, i * .098, 'triangle'); }
    else { tone(6200, 5900, .1, .06); tone(6200, 5900, .1, .06, .14); for (let i = 0; i < 7; i++) tone(4300 - i * 40, 3900, .038, .065, .3 + i * .052); }
  },
  stop() { tone(392, 388, .11, .15, 0, 'triangle'); tone(294, 290, .2, .15, .12, 'triangle'); },
  kat() { sus(.42, .5, 3600, 5200, 0, true, 1.400); }, vind() { sus(.75, .9, 380, 1100, 0, true, 2.600); sus(.6, .5, 900, 420, .32, true, 3); },
  aeg(k) { for (let i = 0; i < Math.min(k, 8); i++) { tone(520 + i * 70, 300 + i * 50, .09, .16, i * .11); sus(.02, .2, 1800, 0, i * .11); } },
  goeg() { for (const t of [0, .62]) { tone(690, 680, .17, .2, t); tone(1380, 1360, .15, .03, t); tone(552, 545, .26, .2, t + .22); tone(1104, 1090, .2, .03, t + .22); } },
  paafugl() { [0, 1, 2, 3].forEach(i => tone([523, 659, 784, 1047][i], [523, 659, 784, 1047][i] * 1.004, .34, .1, i * .07, 'triangle')); },
  fang() { tone(900, 420, .2, .12, 0, 'triangle'); tone(700, 300, .24, .12, .13, 'triangle'); },
  tur() { tone(2600, 3500, .06, .07); tone(3000, 3900, .06, .07, .1); },
  vundet() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f * 1.003, i === 5 ? .7 : .2, .12, i * .12, 'triangle')); for (let i = 0; i < 14; i++) { const t = .3 + r(0, 1.600), f = r(3000, 5200); tone(f, f * r(.7, 1.400), r(.05, .11), r(.03, .08), t); } },
  tabt() { [392, 349, 311].forEach((f, i) => tone(f, f * .995, .28, .1, i * .17, 'triangle')); }
});
G.UniLyd = L;
})(window);
