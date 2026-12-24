/* Falsk Høne – alle lyde og musikken laves her i koden */
(function(G){
'use strict';
let ax=null,ud,mus,sfx,rum,stum=false,st=null;const L={};
const N=n=>440*Math.pow(2,(n-69)/12);
function start(){if(ax){if(ax.state!=='running')ax.resume();return}try{ax=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  ud=ax.createDynamicsCompressor();ud.threshold.value=-14;ud.connect(ax.destination);const m=ax.createGain();m.gain.value=stum?0:1;m.connect(ud);L.m=m;mus=ax.createGain();mus.gain.value=.34;mus.connect(m);sfx=ax.createGain();sfx.gain.value=.8;sfx.connect(m);
  const l=ax.sampleRate*1.7,b=ax.createBuffer(2,l,ax.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<l;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/l,2.8)}rum=ax.createConvolver();rum.buffer=b;const rg=ax.createGain();rg.gain.value=.26;rum.connect(rg);rg.connect(m);
  const n=ax.createBuffer(1,ax.sampleRate*2,ax.sampleRate),d=n.getChannelData(0);let q=0;for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;L.st=n;
  /* vind */
  const w=ax.createBufferSource();w.buffer=n;w.loop=true;const f=ax.createBiquadFilter();f.type='bandpass';f.frequency.value=340;f.Q.value=.8;const g=ax.createGain();g.gain.value=.035;const o=ax.createOscillator(),og=ax.createGain();o.frequency.value=.09;og.gain.value=170;o.connect(og);og.connect(f.frequency);o.start();w.connect(f);f.connect(g);g.connect(m);w.start();L.vind=g;L.vindF=f;
  naeste=ax.currentTime+.1;setInterval(kod,90)}
L.start=start;L.stum=v=>{stum=v;if(ax)L.m.gain.setTargetAtTime(v?0:1,ax.currentTime,.05)};
L.storm=k=>{if(ax){L.vind.gain.setTargetAtTime(.035+k*.16,ax.currentTime,.8);L.vindF.Q.setTargetAtTime(.8+k*2,ax.currentTime,.8)}};
function tone(f,t,d,o){o=o||{};const s=ax.createOscillator(),g=ax.createGain();s.type=o.t||'sine';s.frequency.setValueAtTime(f,t);if(o.til)s.frequency.exponentialRampToValueAtTime(o.til,t+(o.tilD||d));const v=o.v==null?.3:o.v;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0001,t+d);let e=s;if(o.lp){const q=ax.createBiquadFilter();q.type='lowpass';q.frequency.setValueAtTime(o.lp,t);if(o.lp2)q.frequency.exponentialRampToValueAtTime(o.lp2,t+d);s.connect(q);e=q}e.connect(g);g.connect(o.ud||sfx);if(o.rum!==0)g.connect(rum);s.start(t);s.stop(t+d+.03);return s}
function sus(t,d,o){o=o||{};const s=ax.createBufferSource();s.buffer=L.st;s.loop=true;const f=ax.createBiquadFilter();f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+d);f.Q.value=o.q||1;const g=ax.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(o.ud||sfx);if(o.rum)g.connect(rum);s.start(t,Math.random()*1.5);s.stop(t+d+.03)}
const ok=()=>ax&&ax.state==='running'&&!stum;
/* hønsekluk: en kort, knækket tone gennem et næb-filter */
function kluk(t,p,d,v){const s=ax.createOscillator(),f=ax.createBiquadFilter(),f2=ax.createBiquadFilter(),g=ax.createGain();s.type='sawtooth';s.frequency.setValueAtTime(330*p,t);s.frequency.exponentialRampToValueAtTime(560*p,t+d*.25);s.frequency.exponentialRampToValueAtTime(300*p,t+d);f.type='bandpass';f.frequency.value=1150*p;f.Q.value=3.2;f2.type='bandpass';f2.frequency.value=2500*p;f2.Q.value=5;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);s.connect(f2);f.connect(g);f2.connect(g);g.connect(sfx);g.connect(rum);s.start(t);s.stop(t+d+.02)}
L.snak=(p)=>{if(!ok())return;const t=ax.currentTime,n=2+Math.floor(Math.random()*4);let q=t;for(let i=0;i<n;i++){const d=.07+Math.random()*.07;kluk(q,(.85+(p||0)*.06)*(.92+Math.random()*.2),d,.24);q+=d+.02+Math.random()*.05}};
const E={
  klik(t){tone(620,t,.06,{t:'triangle',v:.16,rum:0});tone(930,t+.03,.07,{t:'triangle',v:.12,rum:0})},
  skridt(t,v){sus(t,.075,{f:2400+Math.random()*900,q:.7,v:.055*(v||1)});sus(t+.02,.06,{f:900,q:1,v:.035*(v||1)})},
  klokke(t){for(let k=0;k<3;k++){const q=t+k*.62;for(const[m,v,d]of[[1,.34,2.6],[2.0,.18,1.9],[2.76,.14,1.3],[5.4,.07,.7],[.5,.16,3]])tone(392*m,q,d,{v:v*.7})}},
  pluk(t){for(let i=0;i<5;i++)kluk(t+i*.055,1.5+i*.12,.09,.4);sus(t,.35,{f:3200,f2:700,q:.8,v:.4,rum:1});tone(170,t,.25,{t:'square',lp:700,til:60,v:.2})},
  ok(t){[74,78,81,86].forEach((n,i)=>tone(N(n),t+i*.075,.36,{t:'triangle',v:.2}))},
  pling(t){tone(N(81),t,.18,{t:'triangle',v:.16});tone(N(88),t+.05,.2,{v:.1})},
  nej(t){tone(190,t,.18,{t:'square',lp:900,v:.12});tone(150,t+.1,.22,{t:'square',lp:800,v:.12})},
  alarm(t){for(let i=0;i<3;i++){tone(N(69),t+i*.36,.2,{t:'sawtooth',lp:1900,v:.17});tone(N(63),t+i*.36+.18,.2,{t:'sawtooth',lp:1900,v:.17})}},
  moerke(t){tone(520,t,1.1,{t:'sawtooth',lp:1800,lp2:120,til:40,v:.24});sus(t+.1,1.6,{f:700,f2:260,q:1.4,v:.24,rum:1})},
  grav(t){for(let i=0;i<5;i++)sus(t+i*.09,.12,{f:500+Math.random()*500,q:1,v:.28});tone(120,t,.4,{til:55,v:.24})},
  tud(t){tone(N(67),t,.3,{v:.24,til:N(65)});tone(N(67),t+.42,.75,{v:.3,til:N(64),a:.05})},
  raev(t){[0,.13,.24].forEach((d,i)=>tone(680-i*60,t+d,.12,{t:'sawtooth',lp:2100,til:300,v:.24}));sus(t,.35,{f:1400,q:2,v:.12,rum:1})},
  stemme(t){tone(N(62),t,.12,{t:'triangle',v:.2});sus(t,.05,{f:2600,q:1,v:.1})},
  tromme(t){for(let i=0;i<14;i++)sus(t+i*.09,.07,{f:260,q:1,v:.12+i*.016})},
  gal(t){/* hanen galer */const s=ax.createOscillator(),f=ax.createBiquadFilter(),g=ax.createGain();s.type='sawtooth';[[0,420],[.12,620],[.22,600],[.3,760],[.5,980],[.95,930],[1.4,520]].forEach(([d,h],i)=>i?s.frequency.linearRampToValueAtTime(h,t+d):s.frequency.setValueAtTime(h,t));f.type='bandpass';f.frequency.value=1500;f.Q.value=1.6;g.gain.setValueAtTime(.0001,t);[[.03,.4],[.2,.4],[.24,.12],[.3,.42],[1,.4],[1.45,.0001]].forEach(([d,v])=>g.gain.linearRampToValueAtTime(v,t+d));s.connect(f);f.connect(g);g.connect(sfx);g.connect(rum);s.start(t);s.stop(t+1.5)},
  sejr(t){[[62,0],[66,.16],[69,.32],[74,.48],[73,.72],[74,.88],[78,1.04],[81,1.3]].forEach(([n,d])=>{tone(N(n),t+d,.5,{t:'triangle',v:.24});tone(N(n-12),t+d,.5,{t:'sawtooth',lp:900,v:.09})})},
  tab(t){[[62,0],[61,.24],[58,.48],[57,.72],[50,1.05]].forEach(([n,d])=>tone(N(n),t+d,.7,{t:'sawtooth',lp:1100,lp2:300,v:.17}))},
  vand(t){sus(t,.12,{f:1500+Math.random()*900,q:3,v:.10})},hak(t){sus(t,.09,{f:3400,q:2,v:.34});tone(900,t,.08,{t:'square',lp:3000,til:240,v:.14})},bump(t){tone(120,t,.18,{til:60,v:.36});sus(t,.1,{f:600,q:1,v:.2})},tik(t){tone(1500,t,.03,{t:'square',lp:3000,v:.05,rum:0})}};
L.spil=(n,a)=>{if(ok()&&E[n])E[n](ax.currentTime+.005,a)};
/* ---------- musik: listende pizzicato i d-mol, egen melodi ---------- */
let naeste=0,trin=0,tema='menu';L.tema=t=>{if(t!==tema){tema=t;trin=0}};
const AK=[[50,57,62,65],[50,57,62,65],[46,58,62,65],[45,57,61,64],[43,58,62,67],[50,57,62,65],[52,58,62,67],[45,57,61,67]];
const ME=[[74,0,0,72,0,69,0,0,70,0,69,0,65,0,0,0],[0,0,62,0,65,0,69,0,68,0,69,0,0,0,0,0],[74,0,0,77,0,74,0,0,72,0,70,0,69,0,70,0],[73,0,0,0,69,0,0,0,64,0,67,0,0,0,0,0],[70,0,0,74,0,70,0,0,67,0,69,0,70,0,0,0],[69,0,0,0,65,0,62,0,0,0,65,0,69,0,0,0],[76,0,74,0,70,0,0,0,67,0,0,0,70,0,69,0],[69,0,73,0,76,0,0,0,73,0,69,0,64,0,0,0]];
const MA=[[50,62,66,69],[47,62,66,71],[43,62,67,71],[45,61,64,69],[50,62,66,69],[42,61,66,69],[43,59,62,67],[45,61,67,69]];
const MM=[[78,0,0,76,0,0,74,0,0,69,0,0],[71,0,0,0,0,74,0,0,78,0,0,0],[79,0,0,78,0,0,76,0,0,71,0,0],[73,0,0,0,0,76,0,0,81,0,0,0],[78,0,0,76,0,0,74,0,0,81,0,0],[78,0,0,0,0,73,0,0,69,0,0,0],[71,0,0,74,0,0,79,0,0,78,0,0],[76,0,0,0,0,0,73,0,0,0,0,0]];
const pizz=(n,t,v)=>{tone(N(n),t,.30,{t:'triangle',v,ud:mus,lp:2600,lp2:500});tone(N(n)*2.003,t,.12,{v:v*.35,ud:mus})};
const spilleklokke=(n,t,v)=>{tone(N(n+12),t,1.3,{v,ud:mus});tone(N(n+12)*2.99,t,.4,{v:v*.18,ud:mus})};
function kod(){if(!ok()){if(ax)naeste=Math.max(naeste,ax.currentTime+.1);return}const nu=ax.currentTime;if(naeste<nu-.3)naeste=nu+.05;while(naeste<nu+.3){const t=naeste;
  if(tema==='menu'||tema==='sejr'){const b=Math.floor(trin/12)%8,s=trin%12,a=MA[b];if(s===0)tone(N(a[0]-0),t,1.5,{t:'triangle',v:.30,ud:mus,lp:700});if(s%4===0&&s){pizz(a[2],t,.13);pizz(a[3],t,.11)}if(s===6)pizz(a[1],t,.10);const m=MM[b][s];if(m)spilleklokke(m-12,t,.16);if(s%4===0)sus(t,.04,{f:7000,q:1,v:.03,ud:mus});naeste+=.125}
  else{const b=Math.floor(trin/16)%8,s=trin%16,a=AK[b],rund=Math.floor(trin/128)%4,raad=tema==='raad';
    if(s%8===0)pizz(a[0]-(s===8&&b%2?5:0),t,.36);if(!raad&&(s===4||s===12||(s===14&&b%2))){pizz(a[1],t,.13);pizz(a[2],t,.12)}if(raad&&s%4===0)E.tik(t);
    const m=ME[b][s];if(m&&(rund%2===1||raad)&&!(raad&&b%2))pizz(m-(rund===3?12:0),t,.25);if(rund===2&&s===0)tone(N(a[2]+12),t,2.1,{t:'sawtooth',lp:900,a:.5,v:.05,ud:mus});if(tema==='alarm'&&s%2===0)tone(N(a[0]+12),t,.1,{t:'sawtooth',lp:1200,v:.12,ud:mus});
    if(!raad&&s%4===2)sus(t,.03,{f:6200,q:1.5,v:.035,ud:mus});if(s===8)sus(t,.08,{f:1700,q:1.2,v:.05,ud:mus});naeste+=(s%2?.142:.158)*(tema==='alarm'?.82:raad?1.15:1)}
  trin++}}
addEventListener('visibilitychange',()=>{if(ax)document.hidden?ax.suspend():ax.resume()});
G.Lyd=L;
})(window);
