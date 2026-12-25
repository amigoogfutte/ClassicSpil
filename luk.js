// Luk-knappen: én fælles knap i alle spil. Den ligger altid øverst, også når en menu er åben, og spørger "Er du sikker?".
// build.py sætter selv denne fil ind i hvert spil, og den skal indlæses før spillets egen kode.
// Mens der spørges, holder spillet pause: tegning, ure og lyd står stille, og de fortsætter, hvor de slap.
// Et spil kan (men behøver ikke) sige:
//   window.LUK={pause:()=>false,        // må ikke stoppe, fx når man spiller sammen over nettet
//               tekst:()=>'Så …',       // en ekstra linje i spørgsmålet
//               foer:()=>{…}}           // sig farvel til de andre, lige før spillet lukker
(function(){
'use strict';
if(window.__luk)return;
const w=window,d=document;
const raf=w.requestAnimationFrame.bind(w),caf=w.cancelAnimationFrame.bind(w),st=w.setTimeout.bind(w),ct=w.clearTimeout.bind(w),si=w.setInterval.bind(w),nu=performance.now.bind(performance);
let aaben=false,stop=false,fra=0,tabt=0,sidst=0;

// ---------- Pause ----------
const tegn=new Map(),ventT=new Map();let nr=0;
try{performance.now=()=>(stop?fra:nu())-tabt}catch(e){}
w.requestAnimationFrame=f=>{const id=++nr;tegn.set(id,{f,r:raf(function k(t){const q=tegn.get(id);if(!q)return;if(stop){q.r=0;return}tegn.delete(id);sidst=Math.max(sidst,t-tabt);f(sidst)})});return id};
w.cancelAnimationFrame=id=>{const q=tegn.get(id);if(q){tegn.delete(id);if(q.r)caf(q.r)}};
w.setTimeout=(f,ms,...a)=>{if(typeof f!=='function')return st(f,ms);const id=st(()=>{if(stop)ventT.set(id,()=>f(...a));else f(...a)},ms);return id};
w.clearTimeout=id=>{ventT.delete(id);ct(id)};
w.setInterval=(f,ms,...a)=>typeof f==='function'?si(()=>{if(!stop)f(...a)},ms):si(f,ms);
const lyde=[],O=w.AudioContext||w.webkitAudioContext;
if(O){const P=function(...a){const c=new O(...a);lyde.push(c);return c};P.prototype=O.prototype;w.AudioContext=P;if(w.webkitAudioContext)w.webkitAudioContext=P}
let stille=[];
function hold(){if(stop)return;fra=nu();stop=true;stille=lyde.filter(c=>c.state==='running');stille.forEach(c=>{try{const p=c.suspend();p&&p.catch&&p.catch(()=>{})}catch(e){}});
  try{if(w.speechSynthesis&&speechSynthesis.speaking)speechSynthesis.cancel()}catch(e){}}
function videre(){if(!stop)return;tabt+=nu()-fra;stop=false;stille.forEach(c=>{try{const p=c.resume();p&&p.catch&&p.catch(()=>{})}catch(e){}});stille=[];
  const v=[...ventT.values()];ventT.clear();v.forEach(f=>st(f,0));
  for(const [id,q] of [...tegn])if(!q.r){tegn.delete(id);q.r=raf(t=>{if(!tegn.has(id))return;if(stop){q.r=0;return}tegn.delete(id);sidst=Math.max(sidst,t-tabt);q.f(sidst)});tegn.set(id,q)}}

// ---------- Knap og spørgsmål ----------
const vaert=d.createElement('div');vaert.className='luk-ui';vaert.id='luk';
const rod=vaert.attachShadow({mode:'open'});
const KRYDS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/></svg>';
rod.innerHTML=`<style>
:host{all:initial!important}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
button{font:800 17px/1.15 ui-rounded,-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;border:0;margin:0;cursor:pointer;touch-action:manipulation}
button:focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:3.800;stroke-linecap:round;flex:none}
#k{position:fixed;z-index:2147483000;top:calc(env(safe-area-inset-top) + 8px);left:calc(env(safe-area-inset-left) + 8px);width:40px;height:40px;padding:0;border-radius:13px;color:#fff;background:#d4303c;box-shadow:0 2px 0 #8d1620,0 3px 9px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;gap:5px;font-size:16px}
#k span{display:none}
#k.h{left:auto;right:calc(env(safe-area-inset-right) + 10px);width:76px}
#k.h span{display:inline}#k.h svg{width:16px;height:16px}
#k:active{transform:translateY(2px);box-shadow:0 0 0 #8d1620}
#s{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top) + 14px) 18px calc(env(safe-area-inset-bottom) + 14px);background:rgba(8,10,20,.62);touch-action:none}
#s.paa{display:flex}
#b{width:100%;max-width:340px;max-height:100%;overflow-y:auto;background:#fff;color:#1d2233;border-radius:26px;padding:24px 20px 20px;text-align:center;font:600 17px/1.4 ui-rounded,-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;box-shadow:0 16px 50px rgba(0,0,0,.5);animation:op .16s ease-out}
@keyframes op{from{transform:scale(.94);opacity:0}}
@media (prefers-reduced-motion:reduce){#b{animation:none}}
h2{font-size:27px;line-height:1.15;font-weight:900;margin:0 0 6px}
p{margin:0 0 4px;color:#4b526b}
#b button{width:100%;min-height:54px;border-radius:17px;margin-top:11px;font-size:18px;color:#fff}
#n{background:#23834f;box-shadow:0 3px 0 #155735;margin-top:18px!important}
#j{background:#d4303c;box-shadow:0 3px 0 #8d1620}
#b button:active{transform:translateY(2px);box-shadow:none}
</style><button id="k" aria-label="Luk spillet">${KRYDS}<span>Luk</span></button>
<div id="s" role="alertdialog" aria-modal="true" aria-labelledby="t" aria-describedby="q"><div id="b"><h2 id="t">Er du sikker?</h2><p id="q"></p><p id="x"></p><button id="n">Nej, spil videre</button><button id="j">Ja, luk spillet</button></div></div>`;
const $=id=>rod.getElementById(id);
const hjem=()=>new URL('../../',location.href).href;
let faelde=false;
function spoerg(){if(aaben)return;aaben=true;const L=w.LUK||{};let p=true,t='';try{if(L.pause)p=L.pause()!==false}catch(e){}try{if(L.tekst)t=L.tekst()||''}catch(e){}
  if(p)hold();$('q').textContent='Vil du lukke '+(d.title||'spillet')+'?';$('x').textContent=t;$('x').style.display=t?'':'none';$('s').classList.add('paa');try{$('n').focus({preventScroll:true})}catch(e){}}
function nej(){if(!aaben)return;aaben=false;$('s').classList.remove('paa');try{rod.activeElement&&rod.activeElement.blur()}catch(e){}videre();saetFaelde()}
function ja(){const L=w.LUK||{};if(L.foer){try{L.foer()}catch(e){}st(()=>{location.href=hjem()},250)}else location.href=hjem()}
// Tilbage-knappen på Android og stryg fra kanten på iPhone skal også spørge først
function saetFaelde(){if(faelde)return;try{if(!(history.state&&history.state.luk))history.pushState({luk:1},'');faelde=true}catch(e){}}
w.addEventListener('popstate',()=>{if(history.state&&history.state.luk)return;if(faelde){faelde=false;spoerg()}});

// ---------- Fingre, mus og taster ----------
// Lytter før spillet. Tryk på knappen og spørgsmålet når aldrig ind i spillet, og mens der spørges, får spillet kun besked om, at fingre og taster slippes.
const slip=new Set(['touchend','touchcancel','pointerup','pointercancel','mouseup','keyup']);
for(const n of ['touchstart','touchmove','touchend','touchcancel','pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','click','dblclick','contextmenu','wheel'])
  w.addEventListener(n,e=>{const vej=e.composedPath?e.composedPath():[e.target],mig=vej.includes(vaert);
    if(mig){e.stopImmediatePropagation();if(n!=='click')return;const id=(vej.find(x=>x.id&&x.getRootNode&&x.getRootNode()===rod&&(x.tagName==='BUTTON'||x.id==='b'||x.id==='s'))||{}).id;
      if(id==='k')spoerg();else if(id==='j')ja();else if(id==='n'||id==='s')nej();return}
    if(aaben){if(!slip.has(n))e.stopImmediatePropagation();return}
    if(n==='click'){saetFaelde();const a=e.target&&e.target.closest&&e.target.closest('a[href="../../"]');if(a){e.preventDefault();e.stopImmediatePropagation();spoerg()}}
    else if(n==='touchend'||n==='pointerup')saetFaelde();
  },{capture:true,passive:n!=='click'});
w.addEventListener('keydown',e=>{const mig=e.composedPath&&e.composedPath().includes(vaert);if(!aaben){if(mig)e.stopImmediatePropagation();return}
  e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();nej()}else if(e.key==='Tab'||/^Arrow/.test(e.key)){e.preventDefault();(rod.activeElement===$('n')?$('j'):$('n')).focus()}else if(!mig)e.preventDefault()},true);

// ---------- Plads i spillet ----------
// Det gamle tilbage-link bliver stående usynligt og holder pladsen. Ligger det frit i højre hjørne, kommer knappen til højre – ellers til venstre.
const stil=d.createElement('style');stil.textContent='a[href="../../"]{visibility:hidden!important}#top>#home{width:42px!important;flex:none!important}@media (max-width:760px){#ov{padding-top:calc(env(safe-area-inset-top) + 58px)!important}#ov>div{max-height:100%!important;overflow-y:auto!important}}@media (max-height:520px){#ov>div{max-height:100%!important;overflow-y:auto!important}}';d.head.appendChild(stil);
function saet(){const h=d.getElementById('home');let hoejre=false;if(h&&getComputedStyle(h).position==='fixed')hoejre=true;
  $('k').classList.toggle('h',hoejre);d.documentElement.classList.add(hoejre?'luk-h':'luk-v');
  if(!hoejre&&h&&h.parentElement&&h.parentElement.id==='top')stil.textContent+='#top{padding-left:calc(env(safe-area-inset-left) + 8px)!important}';
  d.body.appendChild(vaert)}
if(d.body&&d.readyState!=='loading')saet();else d.addEventListener('DOMContentLoaded',saet);
w.__luk={spoerg,nej,get aaben(){return aaben},get stop(){return stop}};
})();
