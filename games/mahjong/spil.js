/* Mahjong – forløb, grafik pr. billede, lyd og menuer */
{
'use strict';
const R=Regler,D=Verden,{V,ARK,ANTAL,laer,rr,lerp}=D,$=id=>document.getElementById(id),TAU=Math.PI*2;
const klem=(v,a,b)=>v<a?a:v>b?b:v,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('mj2_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('mj2_'+k,JSON.stringify(v))}catch(e){}},slet(k){try{localStorage.removeItem('mj2_'+k)}catch(e){}}};
const TEST=/[?&]test/.test(location.search);
const RAT=1.13,cv=$('sp'),g=cv.getContext('2d'),bg=$('bg'),bgx=bg.getContext('2d');
let W=0,H=0,dp=1,G=null,id='',v=[],sek=0,hj=0,koer=false,sel=-1,hist=[],ur=0,mork=LS.get('mork',true),skift={},kaede=0,kaedeT=0;
let u=20,ox=0,oy=0,td=4,tx=2,tw=40,th=45,vandY=0,lysTil=0,glimt=0,naesteLyn=5,retV=0,ryst=0,fly=[],par=[],tek=[],ring=[],straal=[],bakkeV=[];
const ark=()=>ARK[id]||id;

/* ================= LYD ================= */
const Ly=(()=>{let ac=null,ud,mus,bagG,kort=null,kilde=null,bagK=null,nu=-1,nuB='';const B={},raa={},set=new Set();let lyd=LS.get('lyd',true),mTil=LS.get('mus',true);const MV=.15;
  const hent=(n,f)=>{if(set.has(n))return;set.add(n);fetch('lyd/'+f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{raa[n]=b;if(ac)lav(n)}).catch(()=>set.delete(n))};
  fetch('lyd/kort.json').then(r=>r.json()).then(k=>{kort=k;hent('kort_','kort.wav');for(const n of['is','kaede','plask','brag','torden','sus','vundet'])hent(n,n+'.mp3');if(nu>=0)hent('musik'+nu,'musik'+nu+'.mp3');if(nuB)hent(nuB,nuB+'.mp3')}).catch(()=>{});
  function lav(n){const b=raa[n];if(!b)return;delete raa[n];if(n==='kort_'){const d=new DataView(b);let p=12;while(p<b.byteLength-8&&d.getUint32(p,false)!==0x64617461)p+=8+d.getUint32(p+4,true);const s=new Int16Array(b,p+8,Math.floor(Math.min(d.getUint32(p+4,true),b.byteLength-p-8)/2));for(const k in kort){const q=kort[k];if(!Array.isArray(q))continue;const i=Math.round(q[0]*44100),m=Math.round(q[1]*44100),x=ac.createBuffer(1,m,44100),c=x.getChannelData(0);for(let j=0;j<m;j++)c[j]=s[i+j]/32768;B[k]=x}return}
    const pr=ac.decodeAudioData(b,x=>{B[n]=x;if(n==='musik'+nu)musik();if(n===nuB)bagStart()},()=>{});if(pr&&pr.catch)pr.catch(()=>{})}
  function start(){if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    ud=ac.createGain();ud.gain.value=lyd?1:0;const c=ac.createDynamicsCompressor();c.threshold.value=-8;c.ratio.value=6;ud.connect(c);c.connect(ac.destination);mus=ac.createGain();mus.gain.value=mTil?MV:0;mus.connect(ud);bagG=ac.createGain();bagG.gain.value=mTil?1:0;bagG.connect(ud);const o=ac.createBufferSource();o.buffer=ac.createBuffer(1,1,22050);o.connect(ud);o.start();ac.resume().catch(()=>{});for(const n in raa)lav(n);musik();bagStart()}
  const sloej=(b,n,til)=>{const s=ac.createBufferSource(),k=kort[n];s.buffer=b;s.loop=true;s.loopStart=k.p;s.loopEnd=k.p+k.l;s.connect(til);s.start(0,k.p);return s};
  function musik(){if(!ac)return;if(kilde){try{kilde.stop()}catch(e){}kilde=null}const b=B['musik'+nu];if(b)kilde=sloej(b,'musik'+nu,mus)}
  function bagStart(){if(!ac)return;if(bagK){try{bagK.stop()}catch(e){}bagK=null}const b=B[nuB];if(!b)return;const q=ac.createGain();q.gain.value={fugle:.22,vand:.07,regn:.1}[nuB]||.1;q.connect(bagG);bagK=sloej(b,nuB,q)}
  function verden(m,b){b=b||'';if(m!==nu){nu=m;if(kort)hent('musik'+m,'musik'+m+'.mp3');musik()}if(b!==nuB){nuB=b;if(kort&&b)hent(b,b+'.mp3');bagStart()}}
  function spil(n,st,r,t,p){if(!ac||ac.state!=='running'||!B[n])return;const s=ac.createBufferSource(),q=ac.createGain();s.buffer=B[n];s.playbackRate.value=r||1;q.gain.value=st;s.connect(q);let e=q;if(p&&ac.createStereoPanner){const z=ac.createStereoPanner();z.pan.value=klem(p,-1,1);q.connect(z);e=z}e.connect(ud);s.start(ac.currentTime+(t||0))}
  document.addEventListener('visibilitychange',()=>{if(ac){if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{})}});
  return{start,verden,spil,get lyd(){return lyd},get mus(){return mTil},get B(){return B},get ac(){return ac},saetLyd(x){lyd=x;LS.set('lyd',x);if(ac)ud.gain.setTargetAtTime(x?1:0,ac.currentTime,.03)},saetMus(x){mTil=x;LS.set('mus',x);if(ac){mus.gain.setTargetAtTime(x?MV:0,ac.currentTime,.15);bagG.gain.setTargetAtTime(x?1:0,ac.currentTime,.15)}}}
})();
/* toner, der går opad, jo længere kæden er */
const SKALA=[0,2,4,7,9,12,14,16,19,21,24];const tone=(n,t,s)=>Ly.spil('note',s||.5,Math.pow(2,SKALA[Math.min(SKALA.length-1,n)]/12),t);
const buzz=x=>{try{navigator.vibrate&&navigator.vibrate(x)}catch(e){}};

/* ================= BILLEDER AF BRIKKER ================= */
let SP={},SK=null;
function art(t,bag){if(bag)return{bag:1};const s=t.s;if(s>=R.NOEGLE&&s<R.NOEGLE+3)return{noegle:s-R.NOEGLE};if(s===R.SOL)return{sol:1};if(s===R.LAMPE)return{lampe:1};if(G.tw==='tyve')return{tal:s};return{ark:ark(),i:s,gylden:t.ring!=null}}
function sprite(t,laast,bag){const k=(bag?'b':t.s)+(laast?'l':'')+(t.ring!=null&&!bag?'r':'');let c=SP[k];if(!c)c=SP[k]=D.brik(id,tw*dp,th*dp,td*dp,tx*dp,art(t,bag),laast);return c}
const lagP=(n,f)=>SP[n]||(SP[n]=f());

/* ================= PLADSERNE ================= */
const TOP=()=>$('top').getBoundingClientRect().bottom,LIG=()=>innerWidth>innerHeight&&innerHeight<=520;
function plads(){W=innerWidth;H=innerHeight;dp=Math.min(devicePixelRatio||1,LS.get('lav',false)?1.25:2.5);for(const c of[cv,bg]){const w=Math.round(W*dp),h=Math.round(H*dp);if(c.width!==w||c.height!==h){c.width=w;c.height=h}}
  if(!id)return;bgx.setTransform(1,0,0,1,0,0);D.mal(bgx,bg.width,bg.height,id);if(!G)return;
  const lig=LIG(),y0=lig?10:TOP()+10,bk=G.tw==='tre'?(lig?66:78):0,y1=lig?H-10-bk:$('bund').getBoundingClientRect().top-12-bk,x1=lig?W-110:W,p=R.find(id).pos,mx=Math.max(...p.map(q=>q[0]))+2,my=Math.max(...p.map(q=>q[1]))+2,mz=Math.max(...p.map(q=>q[2]));
  const y00=lig?70:y0,DY=.2,DX=.07;u=Math.min((x1-18)/(mx+mz*DX*2+.2),(y1-y00)/(my*RAT+mz*DY*2+.4),46);td=u*DY*2;tx=u*DX*2;tw=2*u-Math.max(1.5,u*.05);th=2*u*RAT-Math.max(1.5,u*.05);
  ox=(x1-(mx*u+mz*tx))/2+mz*tx-tx*.4;oy=y00+(y1-y00-(my*u*RAT+mz*td+td))/2+mz*td;SP={};SK=D.skygge(tw*dp,th*dp);bakkeY=y1+(lig?8:14);
  for(const t of G.t){const q=maal(t);const w=v[t.i];if(w&&!w.ind){w.x=q[0];w.y=q[1]}}vandY=vandMaal()}
let bakkeY=0;
const maal=t=>[ox+t.x*u-t.z*tx,oy+t.y*u*RAT-t.z*td];
const vandMaal=()=>G&&G.tw==='vand'?oy+(8-R.VAND[G.vand])*2*u*RAT+u*.12:0;
const bakkeP=k=>{const s=Math.min(tw,(LIG()?W-130:W-40)/R.PLADS-5),x0=((LIG()?W-110:W)-(s+5)*R.PLADS+5)/2;return[x0+k*(s+5),bakkeY,s]};

/* ================= NY BANE ================= */
function aabn(b,ny){id=b;const bn=R.find(b),gem=!ny&&LS.get('g_'+b,null);SP={};document.documentElement.style.setProperty('--a',V[b].a);document.documentElement.style.setProperty('--ink',V[b].ink);document.documentElement.style.setProperty('--glas',V[b].top);
  hist=[];sel=-1;fly=[];par=[];tek=[];ring=[];straal=[];kaede=0;lysTil=0;glimt=0;naesteLyn=ur+4;ryst=0;ting=[];
  if(gem&&gem.g&&gem.g.t&&gem.g.t.length===bn.pos.length){G=gem.g;sek=gem.sek||0;hj=gem.hj||0}else{G=R.nyt(b,ANTAL[ark()]);sek=0;hj=0;if(!G){G=null;return}}
  retV=G.ret*Math.PI/2;$('menu').style.display='none';$('top').classList.add('on');$('bund').classList.add('on');$('nv').textContent=bn.navn;twKnap();
  Promise.all([D.hentArk(ark()),D.hentArk('faelles')]).then(()=>{if(id===b){SP={};plads()}});
  v=G.t.map(t=>({x:0,y:0,s:1,r:0,a:t.liv?1:0,l:0,syn:0,ind:0,flip:0,sh:0,hi:0}));plads();G.t.forEach((t,k)=>{const q=maal(t),w=v[t.i];w.x=q[0];w.y=q[1];w.ind=t.liv?.15+(t.z*.28)+(t.y*.02+t.x*.012):0;w.ind0=w.ind});
  Ly.verden(V[b].mu,V[b].bag);hud();koer=false;
  if(gem&&gem.g)begynd();else introKort(bn)}
function begynd(){lukOv();koer=true;let n=0;for(const w of v)if(w.ind){w.ind=w.ind0;if(n++%3===0)Ly.spil('laeg',.16+Math.random()*.1,.9+Math.random()*.3,w.ind+.22,(w.x/W-.5))}if(G.tw==='lyn'){lysTil=ur+2.6;naesteLyn=ur+8}LS.set('sidst',id)}
function gem(){if(!G)return;if(!G.t.some(t=>t.liv)&&!G.bakke.length)LS.slet('g_'+id);else LS.set('g_'+id,{g:G,sek,hj})}
const antal=()=>G.t.reduce((a,t)=>a+(t.liv?1:0),0);
const tid=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function hud(){if(!G)return;const n=antal();$('til').textContent=n+(n===1?' brik':' brikker');$('ur').textContent=tid(sek);$('frem').style.width=(100-n/G.t.length*100)+'%';
  const T={vand:()=>(R.VAND[G.vand]===0?'Lavvande':R.VAND[G.vand]===4?'Højvande':'Halvt vand')+' · skifter om '+(2-G.vt)+' par',tyngde:()=>'Falder '+['ned','til venstre','op','til højre'][G.ret]+' · vender om '+(4-G.vt),lava:()=>{const l=G.t.filter(t=>t.liv&&t.lava!=null).map(t=>t.lava);return l.length?'Næste udbrud om '+Math.min(...l)+' par':'Vulkanen sover'},is:()=>{const k=G.t.filter(t=>t.liv&&t.is).length;return k?k+' frosne brikker':'Al isen er væk'},kaede:()=>{const k=G.t.filter(t=>t.liv&&t.laas!=null).length;return k?k+' brikker i kæder':'Alle kæder er åbnet'},tre:()=>'Bakken: '+G.bakke.length+' af '+R.PLADS};
  $('tt').textContent=(T[G.tw]||(()=>R.find(id).titel))()}
const IK={vent:'<svg viewBox="0 0 24 24"><path d="M2 9c2.500 0 2.500-2 5-2s2.500 2 5 2 2.500-2 5-2 2.500 2 5 2M2 15c2.500 0 2.500-2 5-2s2.500 2 5 2 2.500-2 5-2 2.500 2 5 2"/></svg>',drej:'<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/></svg>',lyn:'<svg viewBox="0 0 24 24"><path d="M13 2L5 13.500h6L10 22l9-12h-6.500z"/></svg>'};
function twKnap(){const k={vand:['vent','Vent'],karrusel:['drej','Drej'],tyngde:['drej','Vend'],lyn:['lyn','Lyn']}[G.tw],b=$('tw');b.style.display=k?'':'none';if(k)b.innerHTML=IK[k[0]]+k[1]}

/* ================= TRÆK ================= */
const snap=()=>{hist.push(JSON.stringify(G));if(hist.length>220)hist.shift()};
const skjult=t=>G.tw==='nat'?!(ur<lysTil)&&!R.fri(G,t,mp):G.tw==='lyn'?!(ur<lysTil)&&sel!==t.i&&!(v[t.i].vis>ur):false;
let mp=null;const ny=()=>{mp=R.kort(G)};
function nej(t,tx_){const w=v[t.i];w.sh=1;Ly.spil('nej',.4,1);buzz(20);if(tx_)toast(tx_)}
function tryk(t){if(!koer||!G)return;ny();const w=v[t.i];if(w.ind>0)return;
  if(!R.fri(G,t,mp)){let s='';if(t.is)s=t.is>1?'Tyk is. Tag to par ved siden af.':'Frosset. Tag et par ved siden af.';else if(t.laas!=null)s='Find de to '+['røde','blå','grønne'][t.laas]+' nøgler.';else if(R.underVand(G,t))s='Den er under vand. Vent på lavvande.';return nej(t,s)}
  if(G.tw==='tre')return tilBakke(t);
  if(sel===t.i){sel=-1;w.vis=ur+.25;Ly.spil('klik',.22,.8);return}
  if(sel>=0&&R.passer(G,G.t[sel],t)){const a=G.t[sel];sel=-1;tag([a,t]);return}
  if(sel>=0){v[sel].vis=ur+.9;if(G.tw==='makker'||G.tw==='tyve'||G.tw==='lyn'){/* forkert gæt */ v[sel].sh=.6}}
  sel=t.i;w.l=1;Ly.spil('klik',.4,1+Math.random()*.06,0,w.x/W-.5);buzz(8)}
function midt(t){const q=maal(t);return[q[0]+tw/2,q[1]+th/2]}
function tag(ps,ekstra){if(!ekstra)snap();const nu=performance.now()/1000;kaede=ur-kaedeT<4.5?kaede+1:0;kaedeT=ur;
  ps.forEach(t=>t.liv=false);const m=ps.map(t=>[v[t.i].x+tw/2,v[t.i].y+th/2]),cx=(m[0][0]+m[1][0])/2,cy=klem((m[0][1]+m[1][1])/2,TOP()+th,H-th*2);
  const s0=ps[0].s,sol=s0===R.SOL,f={t:0,n:ps.map((t,k)=>({t:Object.assign({},t),x:m[k][0]-tw/2,y:m[k][1]-th/2,d:m[k][0]<cx||(m[k][0]===cx&&!k)?-1:1})),cx,cy,k:kaede,s:s0,ekstra};if(f.n[0].d===f.n[1].d)f.n[1].d*=-1;fly.push(f);Ly.spil('sus',.16,1.2+Math.random()*.2);buzz(12);
  const h=R.efter(G,ps);ny();haendelser(h,ps);
  if(sol&&!ekstra)setTimeout(()=>solhjaelp(cx,cy),430);
  if(s0===R.LAMPE){lysTil=ur+14;toast('Lanternerne lyser hele skoven op!')}
  if(G.tw==='lyn'&&ur>lysTil-.4&&antal()){lysTil=ur+1.5;naesteLyn=Math.max(naesteLyn,ur+6);glimt=.5}
  hud();gem();setTimeout(tjek,sol&&!ekstra?900:480)}
function solhjaelp(cx,cy){if(!G||!koer)return;const p=R.bland(R.par(G).filter(q=>q[0].s<R.NOEGLE),Math.random);let b=null;for(const q of p.slice(0,14)){const c=R.klon(G);c.t[q[0].i].liv=c.t[q[1].i].liv=false;if(!c.t.some(t=>t.liv)||R.kanLoeses(c,25)){b=q;break}}if(!b)return;for(const t of b){const m=midt(t);straal.push({x0:cx,y0:cy,x1:m[0],y1:m[1],t:0})}tone(8,0,.3);const gx=G;setTimeout(()=>{if(G===gx&&koer&&b[0].liv&&b[1].liv){if(sel===b[0].i||sel===b[1].i)sel=-1;tag(b,true);tjek()}},330)}
function haendelser(h,ps){let is=0,op=0;for(const e of h){const t=e.i!=null?G.t[e.i]:null,m=t?midt(t):null;
    if(e.n==='revne'||e.n==='toe'){is++;gnist(m[0],m[1],e.n==='toe'?14:7,['#fff','#c9efff','#7fd0ff'],'skaar');v[e.i].sh=.4}
    else if(e.n==='laasop'){op++;gnist(m[0],m[1],8,['#e9edf4','#c3c9d6',D.KNAP[e.c]],'skaar');v[e.i].sh=.5}
    else if(e.n==='vand'){Ly.spil('plask',.34,.9+Math.random()*.15,.25)}
    else if(e.n==='drej')Ly.spil('kort',.4,.8,.1);
    else if(e.n==='vend'){Ly.spil('sus',.3,.7,.2);}
    else if(e.n==='fald'){Ly.spil('laeg',.22,.9,.36);Ly.spil('laeg',.14,1.1,.42)}
    else if(e.n==='udbrud')udbrud(t)}
  if(is){Ly.spil('is',.4,.95+Math.random()*.2,.12)}if(op){Ly.spil('kaede',.42,1,.15);toast('Kæderne falder af!')}}
function udbrud(t){hj++;const m=midt(t);ryst=1;Ly.spil('brag',.8);buzz([40,40,80]);for(let k=0;k<46;k++)gnist(m[0],m[1],1,['#ffe27a','#ff9a1f','#ff4a1f'],'glo',2.2);t.lava=null;toast('Udbrud! Vulkanen blander brikkerne.');sel=-1;blandNu()}
function blandNu(){const f=G.t.map(t=>t.s),ok=R.omfordel(G);ny();if(!ok)return false;const m=ur;G.t.forEach(t=>{if(t.liv){const w=v[t.i];w.flip=1;w.fs=f[t.i];w.fd=(t.x*.012+t.y*.018)}});return true}
function tilBakke(t){if(G.bakke.length>=R.PLADS)return;snap();t.liv=false;let k=G.bakke.map(b=>b.s).lastIndexOf(t.s);k=k<0?G.bakke.length:k+1;G.bakke.splice(k,0,{s:t.s,i:t.i});bakkeV.push({i:t.i,s:t.s,x:v[t.i].x,y:v[t.i].y,w:tw,t:0,klar:false});Ly.spil('klik',.4,1.05,0,v[t.i].x/W-.5);Ly.spil('laeg',.3,1.15,.24);buzz(8);
  const e=G.bakke.filter(b=>b.s===t.s);ny();if(e.length>=3){const ids=e.slice(0,3).map(b=>b.i);G.bakke=G.bakke.filter(b=>!ids.includes(b.i));kaede=ur-kaedeT<7?kaede+1:0;kaedeT=ur;const kd=kaede;for(const b of bakkeV)if(ids.includes(b.i))b.vaek=.34;setTimeout(()=>{tone(kd,0,.5);tone(kd+2,.09,.4);buzz(18)},380)}
  hud();gem();if(!antal()&&!G.bakke.length)setTimeout(tjek,750);else if(G.bakke.length>=R.PLADS)setTimeout(()=>{if(G&&G.bakke.length>=R.PLADS)fuld()},600)}
function tjek(){if(!koer||!G)return;if(!antal()&&!G.bakke.length)return vundet();if(G.tw==='tre')return;if(!R.par(G).length){if(R.laast(G)){toast('Ingen flere par. Tryk Bland.');puls('shuf')}else if(R.cyklus(G)){toast({vand:'Ingen par lige nu. Vent på vandet.',karrusel:'Ingen par lige nu. Drej karrusellen.',tyngde:'Ingen par lige nu. Vend tyngdekraften.'}[G.tw]);puls('tw')}}}
const puls=n=>{const b=$(n);b.classList.remove('puls');void b.offsetWidth;b.classList.add('puls')};
function hint(){if(!koer)return;ny();if(G.tw==='tre'){const f=R.frie(G,mp),c={};for(const t of f)(c[t.s]=c[t.s]||[]).push(t);const b={};for(const q of G.bakke)b[q.s]=(b[q.s]||0)+1;const k=Object.keys(c).filter(s=>c[s].length+(b[s]||0)>=3).sort((x,y)=>(b[y]||0)-(b[x]||0))[0]||Object.keys(c).sort((x,y)=>(c[y].length+(b[y]||0))-(c[x].length+(b[x]||0)))[0];if(k==null)return;hj++;c[k].slice(0,Math.max(1,3-(b[k]||0))).forEach(t=>v[t.i].hi=2.2);tone(3,0,.3);return}
  const p=R.par(G);if(!p.length){tjek();return}hj++;let b=p[Math.floor(Math.random()*p.length)];for(const q of R.bland(p.slice(),Math.random).slice(0,10)){const c=R.klon(G);c.t[q[0].i].liv=c.t[q[1].i].liv=false;R.efter(c,[c.t[q[0].i],c.t[q[1].i]]);if(R.kanLoeses(c,18)){b=q;break}}for(const t of b){v[t.i].hi=2.2;v[t.i].vis=ur+2.2}tone(3,0,.3);tone(5,.09,.25)}
function bland(){if(!koer||!antal())return;snap();hj++;sel=-1;if(!blandNu()){hist.pop();toast('Kunne ikke blandes');return}for(let k=0;k<5;k++)Ly.spil('kort',.4,.8+Math.random()*.5,k*.07);hud();gem();toast('Brikkerne er blandet');setTimeout(tjek,900)}
function fortryd(){if(!koer)return;const s=hist.pop();if(!s){toast('Der er ikke noget at fortryde');return}const f=G;G=JSON.parse(s);sel=-1;fly=[];G.t.forEach((t,k)=>{const w=v[k];if(t.liv&&!f.t[k].liv){const q=maal(t);w.x=q[0];w.y=q[1]-14;w.a=0;w.s=1.15}});bakkeV=G.bakke.map((b,k)=>{const o=bakkeV.find(q=>q.i===b.i&&!q.vaek),p=bakkeP(k);return o||{i:b.i,s:b.s,x:p[0],y:p[1],w:p[2],t:1,klar:true}});ny();Ly.spil('kort',.45,1.1);hud();gem()}
function twist(){if(!koer)return;if(G.tw==='lyn'){if(ur<lysTil)return;hj+=.5;lysTil=ur+2.4;glimt=1;naesteLyn=ur+8;Ly.spil('torden',.5,1.1);return}snap();const h=R.handling(G);ny();sel=-1;if(h)haendelser(h,[]);hud();gem()}

/* ================= KORT ================= */
const STJ=f=>`<svg viewBox="0 0 24 24"${f?' class="fuld"':''}><path d="M12 2.300l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.200 6.100 20.300l1.200-6.500L2.500 9.200l6.600-.9z" fill="${f?'#ffc21a':'rgba(130,140,170,.35)'}" stroke="${f?'#f09a00':'none'}" stroke-width=".7" stroke-linejoin="round"/></svg>`;
const helt=i=>`background-position:${(i%6)*20}% ${Math.floor(i/6)*33.3333}%`;
function visOv(h){$('ovb').innerHTML=h;$('ov').classList.add('on')}
function lukOv(){$('ov').classList.remove('on')}
function introKort(b){visOv(`<div class="hel" style="${helt(V[b.id].ikon)}"></div><h2>${b.navn}</h2><h3>${b.titel}</h3><p>${b.tekst}</p><button class="stor" data-a="begynd">Spil</button><button class="lil" data-a="menu">Andre baner</button>`)}
function stjerner(){return hj<=0?3:hj<=3?2:1}
function vundet(){koer=false;const n=stjerner(),r=LS.get('r_'+id,{s:0,t:null}),bedst=r.t==null||sek<r.t;LS.set('r_'+id,{s:Math.max(r.s,n),t:bedst?Math.round(sek):r.t});LS.slet('g_'+id);Ly.spil('vundet',.6);for(let k=0;k<120;k++)par.push({x:Math.random()*W,y:-20-Math.random()*H*.5,vx:(Math.random()-.5)*60,vy:120+Math.random()*160,g:30,l:4,l0:4,s:4+Math.random()*5,c:['#ffc61a','#ff5a4e','#3d8bff','#2ecc71','#a45bff','#fff'][k%6],f:'konf',r:Math.random()*6,vr:(Math.random()-.5)*10});
  const k=R.BANER.findIndex(b=>b.id===id),nb=k>=0&&k<R.BANER.length-1?R.BANER[k+1]:null;
  setTimeout(()=>{if(koer)return;visOv(`<div class="stj">${[0,1,2].map(i=>STJ(i<n).replace('<svg','<svg style="animation-delay:'+(.25+i*.22)+'s"')).join('')}</div><h2>${b_navn()} er klaret!</h2><p style="margin-top:6px">${n===3?'Helt uden hjælp. Flot!':'Klar den uden hint og bland, så får du tre stjerner.'}</p><div class="tal"><div><b>${tid(sek)}</b>${bedst&&r.t!=null?'ny rekord':'tid'}</div><div><b>${tid(bedst?sek:r.t)}</b>bedste tid</div><div><b>${Math.ceil(hj)}</b>gange hjælp</div></div>${nb?`<button class="stor" data-b="${nb.id}">Næste: ${nb.navn}</button>`:''}<button class="${nb?'lil':'stor'}" data-a="igen">Spil igen</button><button class="lil" data-a="menu">Alle baner</button>`);[0,1,2].forEach(i=>i<n&&tone(4+i*2,.3+i*.22,.35))},900)}
const b_navn=()=>R.find(id).navn;
function fuld(){koer=false;Ly.spil('nej',.6,.7);visOv(`<div class="hel" style="${helt(16)}"></div><h2>Bakken er fuld</h2><p>Der er ikke plads til flere brikker.</p><button class="stor" data-a="red">Læg tre brikker tilbage</button><button class="lil" data-a="igen">Prøv forfra</button><button class="lil" data-a="menu">Alle baner</button>`)}
function red(){hj+=2;const t=G.bakke.splice(-3);for(const b of t){const q=G.t[b.i];q.liv=true;const w=v[b.i],m=maal(q),o=bakkeV.find(z=>z.i===b.i);w.x=o?o.x:m[0];w.y=o?o.y:m[1];w.a=1;w.s=1}bakkeV=bakkeV.filter(b=>G.bakke.some(q=>q.i===b.i));hist=[];ny();lukOv();koer=true;Ly.spil('kort',.5);hud();gem()}
const tilK=(k,n,o)=>`<button class="til${o?' on':''}" data-t="${k}" role="switch" aria-checked="${!!o}">${n}<i></i></button>`;
function pause(){const sp=G&&$('menu').style.display==='none';koer=false;visOv(`<h2 style="margin-bottom:8px">${sp?'Pause':'Indstillinger'}</h2>${tilK('lyd','Lyd',Ly.lyd)}${tilK('mus','Musik og stemning',Ly.mus)}${tilK('mork','Gør låste brikker mørkere',mork)}${sp?'<button class="stor" data-a="fort">Fortsæt</button><button class="lil" data-a="regel">Sådan er banen</button><button class="lil" data-a="igen">Start banen forfra</button><button class="lil" data-a="menu">Alle baner</button>':'<button class="stor" data-a="luk">Færdig</button><button class="lil" data-a="kredit">Hvem har lavet billeder og lyd?</button>'}`)}
function kredit(){visOv('<h2>Tak til</h2><p style="text-align:left;margin-top:8px;font-size:16px">Motiverne: Fluent Emoji fra Microsoft (MIT)<br>Instrumenter: FluidR3 af Frank Wen (MIT)<br>Torden og regn: Mike Koenig (CC BY 3.0)<br>Kæder: dADDoiT, Mike Koenig og Marianne Gagnon (CC BY 3.0)<br>Is: BlastwaveFx og Daniel Simion (CC BY-SA 3.0)<br>Plask: The Audio Monkey (CC BY-SA 4.0)<br>Fugle: James Swift (CC0)<br>Vand: Adam Newns (CC0)<br>Brag: ZAQraven (CC0)<br>Plop: pacomav (CC0)<br>Sus og kort: Wyzowl (CC0)</p><button class="stor" data-a="inds">Tilbage</button>')}
$('ov').addEventListener('click',e=>{Ly.start();const b=e.target.closest('button');if(!b)return;const d=b.dataset;Ly.spil('klik',.3,1.1);
  if(d.b)return aabn(d.b);if(d.t){if(d.t==='lyd')Ly.saetLyd(!Ly.lyd);if(d.t==='mus')Ly.saetMus(!Ly.mus);if(d.t==='mork'){mork=!mork;LS.set('mork',mork)}const o={lyd:Ly.lyd,mus:Ly.mus,mork}[d.t];b.classList.toggle('on',o);b.setAttribute('aria-checked',o);return}
  switch(d.a){case'begynd':begynd();break;case'menu':menu();break;case'igen':LS.slet('g_'+id);aabn(id,true);break;case'fort':lukOv();koer=true;break;case'luk':lukOv();break;case'red':red();break;case'kredit':kredit();break;case'inds':pause();break;case'regel':{const q=R.find(id);visOv(`<div class="hel" style="${helt(V[id].ikon)}"></div><h2>${q.titel}</h2><p style="margin-top:8px">${q.tekst}</p>${G.tw==='tre'?'':'<p>En brik er fri, når der ikke ligger noget oven på den, og den er fri til venstre eller højre.</p>'}<button class="stor" data-a="fort">Fortsæt</button>`);break}}});
const miniC={};
function menu(){koer=false;gem();lukOv();G=null;$('top').classList.remove('on');$('bund').classList.remove('on');const st=R.ALLE.reduce((a,b)=>a+LS.get('r_'+b.id,{s:0}).s,0);D.hentArk('faelles');Ly.verden(1,'');
  const k=(b,n)=>{const r=LS.get('r_'+b.id,{s:0}),i=LS.get('g_'+b.id,null);return`<button data-b="${b.id}" style="--a:${V[b.id].a}" aria-label="${b.navn}, ${b.titel}, ${r.s} af 3 stjerner"><canvas data-c="${b.id}"></canvas><i></i><div class="hel" style="${helt(V[b.id].ikon)}"></div>${n?`<div class="nr">${n}</div>`:''}${i?'<div class="gem">i gang</div>':''}<div class="tx"><b>${b.navn}</b><span>${b.titel}</span><em>${[0,1,2].map(q=>STJ(q<r.s)).join('')}</em></div></button>`};
  const m=$('menu'),sy=m.scrollTop;m.innerHTML=`<header><a class="rund" href="../../" aria-label="Tilbage til Spil" style="background:rgba(255,255,255,.14)"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></a><h1>Mahjong</h1><div class="st">${STJ(1)}${st}</div><button class="rund" id="inds" aria-label="Indstillinger" style="background:rgba(255,255,255,.14)"><svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.3"/><circle cx="8" cy="17" r="2.3"/></svg></button></header><div class="kort">${R.BANER.map((b,i)=>k(b,i+1)).join('')}</div><h2>Klassisk uden twist</h2><div class="kort">${R.KLASSISK.map(b=>k(b)).join('')}</div>`;m.style.display='block';m.scrollTop=sy;
  m.querySelectorAll('canvas').forEach(c=>{const b=c.dataset.c;c.width=300;c.height=348;if(!miniC[b]){const q=laer(300,348);D.mal(q.getContext('2d'),300,348,b,true);miniC[b]=q}c.getContext('2d').drawImage(miniC[b],0,0)})}
$('menu').addEventListener('click',e=>{Ly.start();if(e.target.closest('#inds')){pause();return}const b=e.target.closest('[data-b]');if(b){Ly.spil('klik',.4,1);aabn(b.dataset.b)}});
let tT=0;function toast(s){const e=$('toast');e.textContent=s;e.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('on'),2300)}
$('undo').onclick=()=>{Ly.start();fortryd()};$('hint').onclick=()=>{Ly.start();hint()};$('shuf').onclick=()=>{Ly.start();$('shuf').classList.remove('puls');bland()};$('tw').onclick=()=>{Ly.start();$('tw').classList.remove('puls');twist()};$('tilb').onclick=()=>{Ly.start();Ly.spil('klik',.3,.9);menu()};$('pau').onclick=()=>{Ly.start();pause()};
cv.addEventListener('pointerdown',e=>{Ly.start();if(!G||!koer)return;const x=e.clientX,y=e.clientY;let b=null;for(const t of G.t){if(!t.liv)continue;const w=v[t.i];if(x>=w.x&&x<=w.x+tw+tx&&y>=w.y&&y<=w.y+th+td*.7&&(!b||t.z>b.z||(t.z===b.z&&(y-w.y<=th&&x-w.x<=tw))))b=t}if(b)tryk(b);else if(sel>=0){sel=-1}});

const KVIS=n=>n===3||n===5||n===8||(n>=12&&n%4===0);
/* ================= TEGNING ================= */
function gnist(x,y,n,c,f,k){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=(60+Math.random()*190)*(k||1);par.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60*(k||1),g:f==='glo'?420:340,l:.5+Math.random()*.5,l0:1,s:2.5+Math.random()*4.5,c:c[i%c.length],f:f||'prik',r:Math.random()*6,vr:(Math.random()-.5)*14})}}
/* svævende ting i hver verden */
let ting=[];const TN={blade:15,sne:46,ildfluer:22,stoev:18,maager:0,konfetti:16,gloeder:36,stjerner:20,kridt:16,regn:70,lys:20};
function tingTegn(dt){const f=V[id].ting,n=TN[f]||0;while(ting.length<n)ting.push({x:Math.random()*W,y:Math.random()*H,s:Math.random(),p:Math.random()*TAU,k:ting.length});for(const o of ting){const s=o.s,p=o.p;
    switch(f){case'blade':o.y+=(16+s*22)*dt;o.x+=Math.sin(ur*.8+p)*18*dt;g.save();g.translate(o.x,o.y);g.rotate(ur*(.4+s)+p);g.fillStyle=['#ff9fc2','#fff','#ffd84f'][o.k%3];g.globalAlpha=.8;g.beginPath();g.ellipse(0,0,4+s*3,2.4+s*1.500,0,0,TAU);g.fill();g.restore();break;
      case'sne':o.y+=(18+s*42)*dt;o.x+=Math.sin(ur*.6+p)*14*dt;g.globalAlpha=.35+s*.5;g.fillStyle='#fff';g.beginPath();g.arc(o.x,o.y,1.2+s*2.6,0,TAU);g.fill();break;
      case'ildfluer':{o.x+=Math.cos(ur*.5+p)*16*dt;o.y+=Math.sin(ur*.7+p*2)*14*dt;const a=.5+.5*Math.sin(ur*(1.2+s)+p);g.globalAlpha=a*.4;g.fillStyle='#d8ff6a';g.beginPath();g.arc(o.x,o.y,8+s*4,0,TAU);g.fill();g.globalAlpha=a;g.fillStyle='#fbffd0';g.beginPath();g.arc(o.x,o.y,1.8,0,TAU);g.fill();break}
      case'stoev':case'kridt':o.y-=(5+s*9)*dt;o.x+=Math.sin(ur*.4+p)*7*dt;g.globalAlpha=(.15+s*.3)*(.6+.4*Math.sin(ur+p));g.fillStyle=f==='kridt'?'#fff':'#ffe9b0';g.beginPath();g.arc(o.x,o.y,1+s*2,0,TAU);g.fill();break;
      case'konfetti':case'lys':o.y+=(f==='lys'?-1:1)*(12+s*22)*dt;g.globalAlpha=.5+.3*Math.sin(ur*2+p);g.fillStyle=['#ffe04a','#5fe0ff','#ff7ab8','#9dff8a'][o.k%4];if(f==='lys'){g.beginPath();g.arc(o.x,o.y,1.500+s*2,0,TAU);g.fill()}else{g.save();g.translate(o.x,o.y);g.rotate(ur+p);g.fillRect(-3,-2,6,4);g.restore()}break;
      case'gloeder':o.y-=(26+s*60)*dt;o.x+=Math.sin(ur*1.500+p)*20*dt;g.globalAlpha=.5+.5*Math.sin(ur*5+p);g.fillStyle=s>.5?'#ffb03a':'#ff6a1f';g.beginPath();g.arc(o.x,o.y,1+s*2.200,0,TAU);g.fill();break;
      case'stjerner':g.globalAlpha=.3+.7*Math.pow(.5+.5*Math.sin(ur*(1+s*2)+p),3);g.fillStyle='#fff';g.fillRect(o.x-.7,o.y-5*s-2,1.400,10*s+4);g.fillRect(o.x-5*s-2,o.y-.7,10*s+4,1.400);break;
      case'regn':o.y+=(620+s*380)*dt;o.x-=90*dt;g.globalAlpha=.14+s*.2;g.strokeStyle='#cfd8ff';g.lineWidth=1.300;g.beginPath();g.moveTo(o.x,o.y);g.lineTo(o.x-2.500,o.y+15+s*10);g.stroke();break}
    g.globalAlpha=1;if(o.y>H+12){o.y=-12;o.x=Math.random()*(W+60)}if(o.y<-14){o.y=H+10;o.x=Math.random()*W}if(o.x<-20)o.x=W+15;if(o.x>W+70)o.x=-15}}
function tegnSprite(c,x,y,s,r,a){if(!c)return;const w=c.width/dp,h=c.height/dp,p=c.pd/dp;if(a!==1)g.globalAlpha=a;if(s!==1||r){g.save();g.translate(x+tw/2,y+th/2);if(r)g.rotate(r);if(s!==1)g.scale(s,s);g.drawImage(c,-tw/2-p,-th/2-p,w,h);g.restore()}else g.drawImage(c,x-p,y-p,w,h);if(a!==1)g.globalAlpha=1}
function tegnBrik(t,w,fri){const la=mork&&!fri&&G.tw!=='tre'||(G.tw==='tre'&&mork&&!fri),sk=G.tw==='nat'||G.tw==='lyn';let x=w.x+(w.sh>0?Math.sin(w.sh*28)*5*w.sh:0),y=w.y-w.l*u*.26,s=w.s*(1+w.l*.05),a=w.a;if(w.ind>0){const k=klem(1-w.ind/.3,0,1);if(k<=0)return;y-=(1-k*k)*H*.32;a=k}
  let sx=1,ts=t;if(w.flip>0){const k=klem(1-(w.flip-(w.fd||0))*1,0,1);const f=klem((1-w.flip+0)*1.6-(w.fd||0),0,1);sx=Math.abs(Math.cos(f*Math.PI));if(f<.5&&w.fs!=null&&w.fs>=0)ts=Object.assign({},t,{s:w.fs})}
  if(sx!==1){g.save();g.translate(x+tw/2,0);g.scale(Math.max(.04,sx),1);g.translate(-x-tw/2,0)}
  if(sk&&w.syn<1)tegnSprite(sprite(t,la,true),x,y,s,w.r,a);if(!sk||w.syn>0)tegnSprite(sprite(ts,la,false),x,y,s,w.r,sk?a*w.syn:a);
  if(t.is)over(lagP('is'+t.is,()=>D.isTegn(tw*dp,th*dp,t.is,false)),x,y,s,a);if(t.laas!=null)over(lagP('k'+t.laas,()=>D.kaedeTegn(tw*dp,th*dp,t.laas)),x,y,s,a);
  if(t.lava!=null&&t.liv){const p=.5+.5*Math.sin(ur*(t.lava<4?11:4));g.save();g.globalAlpha=a*(.35+p*.4);g.strokeStyle='#ff5a10';g.lineWidth=u*.16;rr(g,x+u*.06,y+u*.06,tw-u*.12,th-u*.12,tw*.17);g.stroke();g.globalAlpha=a;const q=u*.42,cx=x+tw-q*.75,cy=y+q*.75;g.fillStyle=t.lava<4?'#e01b10':'#ff7a1a';g.beginPath();g.arc(cx,cy,q*(t.lava<4?1+p*.14:1),0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=u*.07;g.stroke();g.fillStyle='#fff';g.font=`600 ${q*1.35}px Fred,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t.lava,cx,cy+q*.08);g.restore()}
  if(t.i===sel||w.hi>0){const p=.5+.5*Math.sin(ur*9);g.save();g.lineWidth=u*.17;g.strokeStyle=t.i===sel?V[id].a:'#4dffa0';g.globalAlpha=t.i===sel?1:.5+p*.5;g.shadowColor=g.strokeStyle;g.shadowBlur=u*.7*dp;rr(g,x-u*.04,y-u*.04,tw+u*.08,th+u*.08,tw*.21);g.stroke();g.restore()}
  if(sx!==1)g.restore()}
function over(c,x,y,s,a){if(a!==1)g.globalAlpha=a;if(s!==1){g.drawImage(c,x+tw/2-tw*s/2,y+th/2-th*s/2,tw*s,th*s)}else g.drawImage(c,x,y,tw,th);if(a!==1)g.globalAlpha=1}
const blød=(k,t)=>1-Math.exp(-k*t);
function tegn(dt){g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,W,H);if(!id||!G&&!fly.length)return;tingTegn(dt);if(ryst>0){ryst=Math.max(0,ryst-dt*1.3);g.translate((Math.random()-.5)*16*ryst,(Math.random()-.5)*16*ryst)}
  if(!G)return;ny();const orden=G.t.filter(t=>t.liv).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);
  // bevægelse
  for(const t of orden){const w=v[t.i],q=maal(t),k=blød(G.tw==='tyngde'?11:9,dt);w.x+=(q[0]-w.x)*k;w.y+=(q[1]-w.y)*k;w.l+=((t.i===sel?1:0)-w.l)*blød(18,dt);w.s+=(1-w.s)*blød(12,dt);w.a+=(1-w.a)*blød(12,dt);if(w.a>.99)w.a=1;if(w.ind>0&&koer)w.ind=Math.max(0,w.ind-dt);if(w.sh>0)w.sh=Math.max(0,w.sh-dt*3.4);if(w.hi>0)w.hi-=dt;if(w.flip>0){w.flip-=dt*1.25;if(w.flip<=0){w.flip=0;w.fs=null}}w.syn+=((skjult(t)?0:1)-w.syn)*blød(13,dt);if(w.syn>.985)w.syn=1;if(w.syn<.015)w.syn=0}
  if(G.tw==='vand')vandY+=(vandMaal()-vandY)*blød(2.6,dt);retV+=(((G.ret*Math.PI/2-retV+Math.PI*5)%TAU)-Math.PI)*blød(7,dt);
  // hvert lag: først skygger, så brikker
  let z=-1,i=0;while(i<orden.length){z=orden[i].z;let j=i;while(j<orden.length&&orden[j].z===z)j++;const p=SK.pd/dp;for(let k=i;k<j;k++){const t=orden[k],w=v[t.i];if(w.ind>.2)continue;g.globalAlpha=(z?.62:.5)*w.a*(w.ind>0?.3:1);g.drawImage(SK,w.x-p+tx+u*.1+w.l*u*.1,w.y-p+td+u*.16+w.l*u*.3,SK.width/dp,SK.height/dp)}g.globalAlpha=1;for(let k=i;k<j;k++)if(orden[k].i!==sel)tegnBrik(orden[k],v[orden[k].i],R.fri(G,orden[k],mp));i=j}
  if(G.tw==='vand')vandTegn();
  if(sel>=0&&G.t[sel].liv)tegnBrik(G.t[sel],v[sel],true);
  if(G.tw==='tyngde')pilTegn();if(G.tw==='tre')bakkeTegn(dt);
  if(G.tw==='lyn'){if(koer&&ur>naesteLyn){naesteLyn=ur+7.5+Math.random()*3;lysTil=ur+1.9;glimt=1;Ly.spil('torden',.34+Math.random()*.16,.85+Math.random()*.35,.25)}}
  flyTegn(dt);
  for(const s of straal){s.t+=dt*2.6;const k=klem(s.t,0,1),x=lerp(s.x0,s.x1,k),y=lerp(s.y0,s.y1,k);g.save();g.globalAlpha=klem(1.9-s.t,0,1);g.strokeStyle='#ffd84f';g.shadowColor='#ffb300';g.shadowBlur=18*dp;g.lineWidth=u*.22;g.lineCap='round';g.beginPath();g.moveTo(s.x0,s.y0);g.lineTo(x,y);g.stroke();g.restore()}straal=straal.filter(s=>s.t<1.9);
  for(const q of par){q.l-=dt;q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.vr*dt;const a=klem(q.l/(q.l0*.5),0,1);if(a<=0)continue;g.globalAlpha=a;g.fillStyle=q.c;if(q.f==='skaar'){g.save();g.translate(q.x,q.y);g.rotate(q.r);g.beginPath();g.moveTo(-q.s,-q.s*.5);g.lineTo(q.s*1.1,0);g.lineTo(-q.s*.4,q.s*.9);g.fill();g.restore()}else if(q.f==='konf'){g.save();g.translate(q.x,q.y);g.rotate(q.r);g.scale(1,Math.cos(q.r*2));g.fillRect(-q.s/2,-q.s*.8,q.s,q.s*1.6);g.restore()}else{g.beginPath();g.arc(q.x,q.y,q.s*(q.f==='glo'?1:a),0,TAU);g.fill()}}g.globalAlpha=1;par=par.filter(q=>q.l>0&&q.y<H+40);
  for(const r of ring){r.t+=dt*2.6;g.globalAlpha=klem(1-r.t,0,1);g.strokeStyle=r.c;g.lineWidth=u*.3*(1-r.t);g.beginPath();g.arc(r.x,r.y,u*(1+r.t*2.6),0,TAU);g.stroke()}g.globalAlpha=1;ring=ring.filter(r=>r.t<1);
  for(const q of tek){q.t+=dt;const a=klem((1.15-q.t)/.4,0,1),s=q.t<.18?.5+q.t/.18*.6:1.1-klem((q.t-.18)*1.5,0,.1);g.save();g.globalAlpha=a;g.translate(klem(q.x,90,W-90),q.y-q.t*34);g.scale(s,s);g.font='600 30px Fred,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=7;g.lineJoin='round';g.strokeStyle='rgba(20,12,40,.75)';g.strokeText(q.s,0,0);g.fillStyle=q.c;g.fillText(q.s,0,0);g.restore()}tek=tek.filter(q=>q.t<1.15);
  if(glimt>0){glimt=Math.max(0,glimt-dt*2.4);g.setTransform(dp,0,0,dp,0,0);g.fillStyle=`rgba(225,225,255,${glimt*glimt*.6})`;g.fillRect(0,0,W,H)}}
function flyTegn(dt){for(const f of fly){f.t+=dt;const T1=.11,T2=.4,k=klem((f.t-T1)/(T2-T1),0,1),e=k*k*(2.2*k-1.2);
    if(f.t<T2)for(const n of f.n){const lf=klem(f.t/T1,0,1),x=lerp(n.x,f.cx-tw/2+n.d*tw*.5,e),y=lerp(n.y,f.cy-th/2,e)-lf*u*.35-Math.sin(k*Math.PI)*u*.7;tegnSprite(sprite(n.t,false,false),x,y,1+lf*.13,n.d*.22*Math.sin(k*Math.PI),1)}
    else if(!f.slut){f.slut=true;const c=f.s===R.SOL?['#fff3a0','#ffd23c','#ffae00']:f.s===R.LAMPE?['#ffe2a0','#ff8a3a','#fff']:['#fff',V[id].a,D.PASTEL[(f.s*5+3)%8]];gnist(f.cx,f.cy,20,c,'prik',1.1);ring.push({x:f.cx,y:f.cy,t:0,c:'#fff'},{x:f.cx,y:f.cy,t:-.18,c:V[id].a});Ly.spil('laeg',.4,1);tone(f.k,0,.5);if(f.k>1)tone(f.k+2,.08,.3);
      if(G.tw==='tyve'&&f.s<100)tek.push({x:f.cx,y:f.cy-th*.6,t:0,s:f.n[0].t.s+' + '+f.n[1].t.s+' = 20',c:'#fff'});else if(KVIS(f.k+1))tek.push({x:f.cx,y:f.cy-th*.6,t:0,s:'Kæde ×'+(f.k+1)+'!',c:V[id].a})}
    else{const q=klem((f.t-T2)/.16,0,1);if(q<1)for(const n of f.n)tegnSprite(sprite(n.t,false,false),f.cx-tw/2+n.d*tw*.5,f.cy-th/2,1.13+q*.25,0,1-q)}}
  fly=fly.filter(f=>f.t<.6)}
function vandTegn(){const y=vandY,b=oy+(8*2)*u*RAT+td+u*.5;if(R.VAND[G.vand]===0&&y>b-u*.8&&0)return;const top=x=>y+Math.sin(x*.022+ur*1.6)*u*.12+Math.sin(x*.05-ur*1.1)*u*.06;const f=(o)=>{g.beginPath();g.moveTo(0,H);for(let x=0;x<=W+8;x+=8)g.lineTo(x,top(x)+o);g.lineTo(W,H);g.closePath()};
  const m=g.createLinearGradient(0,y,0,H);m.addColorStop(0,'rgba(64,214,222,.42)');m.addColorStop(.5,'rgba(20,160,200,.5)');m.addColorStop(1,'rgba(8,110,170,.62)');g.save();g.beginPath();g.rect(0,0,W,y+u*.6);g.clip();g.fillStyle='rgba(255,255,255,.8)';f(-u*.2);g.fill();g.restore();g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='rgba(30,170,205,.28)';f(0);g.fill();g.fillStyle=m;f(0);g.fill();g.save();f(0);g.clip();g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=2;for(let k=0;k<9;k++){const yy=y+u*(1+k*1.7);g.beginPath();for(let x=0;x<=W+12;x+=12)g.lineTo(x,yy+Math.sin(x*.03+ur*(1+k*.1)+k*2)*u*.3);g.stroke()}g.restore()}
function pilTegn(){const r=23,x=LIG()?W-64:W/2,y=LIG()?H-34:(TOP()+oy)/2+2;if(!LIG()&&oy-TOP()<52)return;const p=.5+.5*Math.sin(ur*4);g.save();g.translate(x,y);g.fillStyle='rgba(14,8,58,.6)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.strokeStyle=V[id].a;g.lineWidth=2.5;g.stroke();g.rotate(retV);g.translate(0,p*3-1.5);g.lineWidth=4;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(0,-10);g.lineTo(0,10);g.moveTo(-8,2);g.lineTo(0,10.5);g.lineTo(8,2);g.stroke();g.restore()}
function bakkeTegn(dt){const[x0,y0,s]=bakkeP(0),hh=s*RAT,ww=(s+5)*R.PLADS-5;g.fillStyle='rgba(12,6,40,.62)';rr(g,x0-9,y0-8,ww+18,hh+17,16);g.fill();g.strokeStyle=G.bakke.length>=5?'#ff5a7a':V[id].a;g.globalAlpha=G.bakke.length>=5?.6+.4*Math.sin(ur*7):.75;g.lineWidth=2;g.stroke();g.globalAlpha=1;for(let k=0;k<R.PLADS;k++){const p=bakkeP(k);g.fillStyle='rgba(255,255,255,.09)';rr(g,p[0],p[1],s,hh,s*.2);g.fill()}
  for(const b of bakkeV){b.t+=dt;let k=G.bakke.findIndex(q=>q.i===b.i);if(b.vaek!=null){b.vaek-=dt;if(b.m==null){const e=bakkeV.filter(q=>q.vaek!=null&&q.s===b.s&&q.m==null);const mx=e.reduce((a,q)=>a+(q.maalX!=null?q.maalX:q.x),0)/e.length;e.forEach((q,j)=>{q.m=mx;q.j=j});}}
    if(k>=0){const p=bakkeP(k);b.maalX=p[0]}const tx1=b.vaek!=null?(b.vaek>.12?bakkeP(b.j+2)[0]:bakkeP(3)[0]):b.maalX,e=blød(b.vaek!=null?16:15,dt);b.x+=((tx1!=null?tx1:b.x)-b.x)*e;b.y+=(y0-(b.vaek!=null?s*.25:0)-b.y)*e;b.w+=(s-b.w)*e;const c=sprite({s:b.s},false,false),q=b.w/tw,p=c.pd/dp;g.save();g.translate(b.x,b.y);g.scale(q,q);g.drawImage(c,-p,-p,c.width/dp,c.height/dp);g.restore();if(b.vaek!=null&&b.vaek<=0&&!b.slut){b.slut=true;if(b.j===1){gnist(b.x+s/2,b.y+s/2,26,['#fff',V[id].a,'#ff5fd0'],'prik',1.2);ring.push({x:b.x+s/2,y:b.y+s/2,t:0,c:V[id].a});if(KVIS(kaede+1)||kaede===1)tek.push({x:W/2,y:y0-34,t:0,s:'Kæde ×'+(kaede+1)+'!',c:V[id].a})}}}
  bakkeV=bakkeV.filter(b=>!b.slut)}

/* ================= SLØJFE ================= */
let sidst=0,ms=[],gemT=0,hudT=0;
function trin(dt){ur+=dt;if(koer&&G&&!document.hidden){sek+=dt;hudT+=dt;gemT+=dt;if(hudT>.5){hudT=0;$('ur').textContent=tid(sek)}if(gemT>8){gemT=0;gem()}}tegn(dt)}
function loop(t){requestAnimationFrame(loop);const d=t-sidst;sidst=t;if(document.hidden)return;if($('menu').style.display!=='none'&&!G)return;trin(klem(d/1000,0,.05));if(!TEST&&d<200){ms.push(d);if(ms.length>=140){ms.sort((a,b)=>a-b);if(ms[84]>26&&!LS.get('lav',false)){LS.set('lav',true);SP={};plads()}ms=[]}}}
addEventListener('resize',()=>{if(G)setTimeout(plads,60)});addEventListener('pagehide',gem);document.addEventListener('visibilitychange',()=>{if(document.hidden)gem()});
(async()=>{try{await Promise.race([document.fonts.load('600 30px Fred','123'),new Promise(r=>setTimeout(r,2000))])}catch(e){}try{localStorage.removeItem('mahjong_spil')}catch(e){}menu();window.__klar=true;if(!TEST)requestAnimationFrame(t=>{sidst=t;loop(t)})})();
window.__mj={get G(){return G},get v(){return v},R,D,Ly,aabn,begynd,tryk,tag,hint,bland,fortryd,twist,menu,trin,maal,plads,tjek,red,get sel(){return sel},get u(){return u},get koer(){return koer},get hj(){return hj},get tw(){return tw},get th(){return th},lys(){lysTil=ur+99}};
try{if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('../../sw.js',{scope:'../../'}).catch(()=>{})}catch(e){}
}
