/* Bowling – regler, styring, lyd og forløb */
{
'use strict';
const F=Fysik,{HAL,KUGLER,lerp,clamp,glat,RNG,P:PITCH}=Bowl,{BB,REND,DAEK,HOVED,R,PLADS,TP}=F;
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('bow_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('bow_'+k,JSON.stringify(v))}catch(e){}}};
const TEST=/[?&]test/.test(location.search);

/* ---------- sværhedsgrader ---------- */
const NIV=[
 {svaer:'Let',d:'Kofangere i siden og hele sigtelinjen',len:18.1,fart:[4.8,6.8],ePP:.7,kM:1.32,kof:true,ryst:0,cpu:.62,my:z=>z>-11?.06:.15,bg:'linear-gradient(135deg,#3bb6f2 0 45%,#ffd23c 45% 62%,#ff5a4e 62%)'},
 {svaer:'Mellem',d:'Spejlblanke og helt lige',len:11.5,fart:[5.8,9.4],ePP:.57,kM:1.55,ryst:.035,cpu:.55,my:z=>z>-11.6?.042:.2,bg:'linear-gradient(135deg,#0c2350 0 50%,#2f8dff 50% 58%,#e2c193 58%)'},
 {svaer:'Svær',d:'Slidt spor, og banen trækker en smule',len:6.8,fart:[5.8,9.4],ePP:.55,kM:1.57,ryst:.055,cpu:.55,my:(z,x)=>z>-10?(x>.02&&x<.34?.062:.045):.19,bg:'linear-gradient(135deg,#0b7f80 0 42%,#ff5fb0 42% 60%,#5b2a86 60%)'},
 {svaer:'Rigtig svær',d:'Buler i gulvet og hak i kuglerne',len:4.7,fart:[5.8,9.4],ePP:.52,kM:1.6,ryst:.07,cpu:.5,my:(z,x)=>z>-8.5?(x>.0&&x<.36?.085:.055):.17,bg:'linear-gradient(135deg,#7a2f14 0 35%,#e08a28 35% 62%,#e8cf98 62%)'}];
const FARVER=['#e0483c','#2fa36b','#3b82f6','#a855f7','#f59e0b','#ec4899'];
const CPU=['Kegle-Karl','Strike-Signe','Rende-René','Spare-Sanne'];

/* ================= LYD ================= */
/* rigtige optagelser i mappen lyd/ – se lyd/KREDIT.txt */
const Ly=(()=>{
  let ac=null,ud,ror,amb,mus,rum,mKilde=null,hal=0,fokus=1,duk=1,lydfra=LS.get('mute',false),mTil=LS.get('mus',true),aTil=LS.get('amb',true);const B={},raa={},L={},hentet=new Set();let kort=null;
  const MV=[.115,.125,.11,.11],AV=[.12,.09,.105,.1];
  const hent=(n,f)=>{if(hentet.has(n))return;hentet.add(n);fetch('lyd/'+f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{raa[n]=b;if(ac)lav(n)}).catch(()=>{hentet.delete(n)})};
  fetch('lyd/kort.json').then(r=>r.json()).then(k=>{kort=k;hent('slag','slag.wav');for(const n of['rul','snak','klap0','klap1','ding0','ding1','ding2'])hent(n,n+'.mp3');hent('musik'+hal,'musik'+hal+'.mp3')}).catch(()=>{});
  function lav(n){const b=raa[n];if(!b)return;delete raa[n];
    if(n==='slag'){const d=new DataView(b);let p=12;while(p<b.byteLength-8&&d.getUint32(p,false)!==0x64617461)p+=8+d.getUint32(p+4,true);const s=new Int16Array(b,p+8,Math.floor(Math.min(d.getUint32(p+4,true),b.byteLength-p-8)/2)),sr=44100;for(const k in kort){const q=kort[k];if(!Array.isArray(q))continue;const i=Math.round(q[0]*sr),m=Math.round(q[1]*sr),x=ac.createBuffer(1,m,sr),c=x.getChannelData(0);for(let j=0;j<m;j++)c[j]=s[i+j]/32768;B[k]=x}return}
    const ok=x=>{B[n]=x;if(n==='snak')stemning();if(n==='musik'+hal)musik()};const pr=ac.decodeAudioData(b,ok,()=>{});if(pr&&pr.catch)pr.catch(()=>{})}
  function rumklang(){const sr=ac.sampleRate,s=[1,1.15,1.25,1.05][hal],n=Math.round(sr*s),x=ac.createBuffer(2,n,sr),r=RNG(5+hal);for(let c=0;c<2;c++){const a=x.getChannelData(c);let l=0,h=0;for(let i=0;i<n;i++){const t=i/sr,k=.55*Math.exp(-t*3)+.08;l+=k*((r()*2-1)-l);h+=.02*(l-h);a[i]=(l-h)*Math.exp(-t*7.5/s)*Math.min(1,t/.02)*.5}for(let e=0;e<8;e++)a[Math.round(sr*(.009+e*.0091+r()*.006))]+=(r()<.5?-1:1)*.5*Math.exp(-e*.3)}rum.buffer=x}
  function start(){
    if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}
    try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    ud=ac.createGain();ud.gain.value=lydfra?0:1;const k=ac.createDynamicsCompressor();k.threshold.value=-7;k.ratio.value=8;k.attack.value=.003;k.release.value=.12;k.knee.value=6;ud.connect(k);k.connect(ac.destination);
    rum=ac.createConvolver();rum.normalize=true;const rg=ac.createGain();rg.gain.value=.9;rum.connect(rg);rg.connect(ud);ror=ac.createGain();ror.connect(ud);L.send=ac.createGain();L.send.gain.value=.22;L.send.connect(rum);
    amb=ac.createGain();amb.connect(ud);L.aSend=ac.createGain();L.aSend.gain.value=.3;amb.connect(L.aSend);L.aSend.connect(rum);
    mus=ac.createGain();mus.gain.value=0;const h=ac.createBiquadFilter();h.type='highpass';h.frequency.value=110;const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=6500;L.mInd=h;h.connect(l);l.connect(mus);mus.connect(ud);const ms=ac.createGain();ms.gain.value=.28;mus.connect(ms);ms.connect(rum);
    const o=ac.createBufferSource();o.buffer=ac.createBuffer(1,1,22050);o.connect(ac.destination);o.start();ac.resume().catch(()=>{});for(const n in raa)lav(n);saetHal(hal);niveau(.3)}
  function niveau(t){if(!ac)return;mus.gain.setTargetAtTime(mTil?MV[hal]*fokus*duk:0,ac.currentTime,t);amb.gain.setTargetAtTime(aTil?.35+.65*fokus:0,ac.currentTime,t)}
  function saetHal(i){hal=i;if(kort)hent('musik'+i,'musik'+i+'.mp3');if(!ac)return;rumklang();musik();stemning();niveau(.3)}
  const sloej=(s,n)=>{const k=kort&&kort[n];s.loop=true;if(k&&k.l){s.loopStart=k.p;s.loopEnd=k.p+k.l;return k.p}return 0};
  function musik(){if(mKilde){try{mKilde.stop()}catch(e){}mKilde=null}const b=B['musik'+hal];if(!b)return;const s=mKilde=ac.createBufferSource();s.buffer=b;const o=sloej(s,'musik'+hal);s.connect(L.mInd);s.start(0,o)}
  /* to kopier af den samme optagelse, forskudt i hver sin side, giver et bredt rum */
  function stemning(){for(const s of L.sn||[])try{s.stop()}catch(e){}L.sn=[];if(!B.snak)return;for(const[i,r]of[[-.75,1],[.75,.955]]){const s=ac.createBufferSource();s.buffer=B.snak;const o=sloej(s,'snak');s.playbackRate.value=r*(hal===0?1.09:1);const g=ac.createGain();g.gain.value=AV[hal];let x=s;x.connect(g);x=g;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=i;x.connect(p);x=p}x.connect(amb);s.start(0,o+(i>0?4.6:0));L.sn.push(s)}}
  let stem=0;
  /* n: lyd, v: styrke, r: fart, p: panorering, t: forsinkelse, o:{lp,hp,bus,send} */
  function spil(n,v,r,p,t,o){if(!ac||ac.state!=='running'||v<.004)return;const b=B[n];if(!b||stem>60)return;o=o||{};const s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=r||1;let x=s;if(o.lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;f.Q.value=.5;x.connect(f);x=f}const g=ac.createGain();g.gain.value=v;x.connect(g);x=g;if(p&&ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=clamp(p,-1,1);x.connect(q);x=q}
    if(o.bus==='amb')x.connect(amb);else{x.connect(ror);const sg=ac.createGain();sg.gain.value=o.send==null?1:o.send;x.connect(sg);sg.connect(L.send)}stem++;s.onended=()=>{stem--};s.start(ac.currentTime+(t||0));
    return{styrke(q,tid){g.gain.setTargetAtTime(q,ac.currentTime,tid||.03)}}}
  const lob={};
  function loeb(id,n,v,r,p,lp,bus,top){if(!ac)return;let q=lob[id];if(!q){if(v<=0||!B[n])return;const s=ac.createBufferSource();s.buffer=B[n];const o=sloej(s,n);const f=ac.createBiquadFilter();f.type='lowpass';f.Q.value=.4;const e=ac.createBiquadFilter();e.type='peaking';e.frequency.value=top||400;e.Q.value=1.4;e.gain.value=top?11:0;const g=ac.createGain();g.gain.value=0;const pa=ac.createStereoPanner?ac.createStereoPanner():null;s.connect(f);f.connect(e);e.connect(g);if(pa)g.connect(pa);const u=pa||g;if(bus==='amb')u.connect(amb);else{u.connect(ror);const sg=ac.createGain();sg.gain.value=.4;u.connect(sg);sg.connect(L.send)}s.start(0,o+Math.random()*1.5);q=lob[id]={s,f,g,pa}}
    const t=ac.currentTime;q.g.gain.setTargetAtTime(Math.max(0,v),t,.03);if(v>0){q.s.playbackRate.setTargetAtTime(clamp(r||1,.2,2.5),t,.05);q.f.frequency.setTargetAtTime(clamp(lp||9000,120,16000),t,.05);if(q.pa)q.pa.pan.setTargetAtTime(clamp(p||0,-1,1),t,.05)}else{q.s.stop(t+.25);delete lob[id]}}
  function stopLoeb(){for(const k in lob)loeb(k,'',0)}
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{})});
  let dT=null;
  return{start,saetHal,spil,loeb,stopLoeb,get B(){return B},get ac(){return ac},get fra(){return lydfra},get mTil(){return mTil},get aTil(){return aTil},
    mute(v){lydfra=v;LS.set('mute',v);if(ac)ud.gain.setTargetAtTime(v?0:1,ac.currentTime,.02)},mSaet(v){mTil=v;LS.set('mus',v);niveau(.1)},aSaet(v){aTil=v;LS.set('amb',v);niveau(.1)},
    /* hallen dæmpes lidt, mens din egen kugle ruller, så dit kast står klart */
    fokus(v){if(v===fokus)return;fokus=v;niveau(.35)},duk(v,s){duk=v;niveau(.06);clearTimeout(dT);dT=setTimeout(()=>{duk=1;niveau(.5)},s*1000)}}
})();
/* oversætter fysikkens stød til lyd. afs: afstand til lytteren */
const lydTone=()=>[1.07,1,.97,.93][st.hal];
function stoedLyd(e,t,afs,pan,nabo){
  if(nabo&&/^p|^b/.test(e.art))return;
  const r0=lydTone(),naer=1/(1+afs*.06),lp=nabo?clamp(4200-afs*170,600,4000):(afs>9?7000:0),o={lp,bus:nabo?'amb':null},k=(nabo?.5:1)*naer,n10=Math.floor(Math.random()*10),va=.93+Math.random()*.14,v=e.v,d=nabo?0:(st.brag?1-.5*st.bragV:1);
  switch(e.art){
    case'pp':Ly.spil('klak'+n10,k*d*clamp(Math.pow(v/4.5,1.1),.02,1)*.7,r0*va,pan+e.x*.5,t,o);break;
    case'bp':Ly.spil('klak'+n10%7,k*clamp(v/6,.08,1)*.85,r0*va*.97,pan+e.x*.5,t,o);if(v>1.2)Ly.spil('bank0',k*clamp(v/7,.1,1)*.6,.62*va,pan,t,o);break;
    case'p0':Ly.spil('klak'+(7+n10%3),k*d*clamp(v/3.4,.02,1)*.42,r0*va*.86,pan+e.x*.5,t,Object.assign({},o,{lp:lp||5200}));if(v>.8)Ly.spil('bank'+(n10&1),k*d*clamp(v/5,.02,1)*.3,1.35*va,pan+e.x*.5,t,o);break;
    case'p2':Ly.spil('klak'+n10,k*d*clamp(v/3.2,.03,1)*.5,r0*va*.92,pan+e.x*.6,t,o);if(v>.8)Ly.spil('bank'+(n10&1),k*d*clamp(v/4,.03,1)*.35,1.15*va,pan+e.x*.6,t,o);break;
    case'p1':case'p3':Ly.spil('klak'+n10,k*d*clamp(v/4,.02,1)*.24,r0*va*.76,pan+e.x*.5,t,Object.assign({},o,{lp:2400}));break;
    case'p6':Ly.spil('klak'+n10,k*clamp(v/3,.04,1)*.3,r0*va*.9,pan,t,o);break;
    case'k4':Ly.spil('bank0',k*clamp(v/5,.1,1)*1.1,.42*va,pan,t,Object.assign({},o,{lp:nabo?500:1100}));break;
    case'k3':if(v>.5)Ly.spil('bank1',k*clamp(v/4,.05,1)*.7,.5*va,pan,t,Object.assign({},o,{lp:900}));break;
    case'k0':Ly.spil('bank0',k*clamp(v/.95,.05,1)*1.05,.56*va,pan,t,o);if(v>.4)Ly.spil('bank1',k*clamp(v/.95,.05,1)*.4,.85*va,pan,t,o);break;
    case'k1':Ly.spil('bank1',k*clamp(v/1.1,.04,1)*.95,.66*va,pan,t,o);if(v>.5)Ly.spil('klonk0',k*clamp(v/1.4,.04,1)*.3,.9*va,pan,t,o);break;
    case'k2':Ly.spil('bank1',k*clamp(v/2,.03,1)*.5,.8*va,pan,t,o);break;
    case'k5':Ly.spil('bank0',k*clamp(v/.7,.15,1)*.8,.82*va,pan,t,Object.assign({},o,{lp:lp||1700}));break;
    case'bule':Ly.spil('bank'+(n10&1),k*e.j*.85,.78*va,pan,t,o);break;
    case'hak':Ly.spil('bank'+(n10&1),k*e.j*.5,1.3*va,pan,t,o);break}
}
/* den ægte strike-optagelse, skruet op efter hvor mange kegler der er på vej */
function bragStart(b){const u=st.foer.map((v,i)=>v?i:-1).filter(i=>i>=0),fr=u.reduce((a,i)=>Math.max(a,PLADS[i][1]),-99),n=u.filter(i=>Math.abs(PLADS[i][0]-b.x)<.15+(fr-PLADS[i][1])*.62).length;st.bragV=clamp((n-1)/7,0,1);st.bragT=0;const g=1/(1+3.6*.06);st.brag=Ly.spil('strike'+(Math.random()<.6?0:1),Math.max(.05,Math.pow(st.bragV,.75))*1.15*g,lydTone()*(.96+Math.random()*.08),b.x*.25,.004)||null}
function bragFoelg(dt){if(!st.brag)return;st.bragT+=dt;if(st.bragT<.16)return;const n=W.kegler.reduce((a,k,i)=>a+(st.foer[i]&&(k.ude||k.ny<.9||k.y<TP-.05)?1:0),0);st.bragV=clamp((n-1)/7,0,1);st.brag.styrke(Math.max(.02,Math.pow(st.bragV,.75))*.95,.07);if(st.bragT>1.9)st.brag=null}

/* ================= POINT ================= */
function beregn(r){ // r: liste af ruder -> [{t:[tegn],s:samlet}]
  const flad=[],ud=[];r.forEach((q,i)=>q.forEach(n=>flad.push(n)));let p=0,sum=0,stop=false;
  for(let i=0;i<10;i++){const q=r[i]||[],o={t:[],s:null};
    if(i<9){if(q[0]===10)o.t=['','X'];else{if(q.length)o.t.push(q[0]||'–');if(q.length>1)o.t.push(q[0]+q[1]===10?'/':q[1]||'–')}
      const n=q[0]===10?3:q[0]+q[1]===10?3:2,faerdig=q[0]===10||q.length===2;
      if(faerdig&&!stop&&flad.length>=p+n){let s=0;for(let k=0;k<n;k++)s+=flad[p+k];sum+=s;o.s=sum}else stop=true;p+=q.length}
    else{q.forEach((n,k)=>{const f=q[k-1],ny=k===0||(k===1&&f===10)||(k===2&&(q[0]!==10||f===10||false)&&(q[0]===10?f===10:q[0]+q[1]===10));o.t.push(n===10&&ny?'X':!ny&&f+n===10?'/':n||'–')});
      const fin=q.length===3||(q.length===2&&q[0]+q[1]<10);if(fin&&!stop){sum+=q.reduce((a,b)=>a+b,0);o.s=sum}}
    ud.push(o)}
  return ud}
const total=r=>{let s=0;for(const o of beregn(r))if(o.s!=null)s=o.s;return s};
const maksRude=q=>q.length===3||(q.length===2&&q[0]+q[1]<10);
const rudeSlut=(r,i)=>{const q=r[i]||[];return i<9?(q[0]===10||q.length===2):maksRude(q)};
function erSplit(m){if(m[0])return false;const u=[];m.forEach((v,i)=>v&&u.push(i));if(u.length<2)return false;const set=new Set([u[0]]),k=[u[0]];while(k.length){const a=k.pop();for(const b of u)if(!set.has(b)&&Math.hypot(PLADS[a][0]-PLADS[b][0],PLADS[a][1]-PLADS[b][1])<.32){set.add(b);k.push(b)}}return set.size<u.length}

/* ================= TILSTAND ================= */
const st={hal:LS.get('hal',1),fase:'menu',ur:0,spillere:[],nu:0,rude:0,kast:0,maske:Array(10).fill(true),x:.12,maal:0,skru:0,kugle:2,pause:false,t:0,fest:0,froe:LS.get('froe',0)||(1+Math.floor(Math.random()*9999)),optag:[],hurtig:LS.get('hurtig',false),gen:null,opt:[]};LS.set('froe',st.froe);
let W=null,S=null,verdenHal=-1;
const cur=()=>st.spillere[st.nu];

function skubFn(hal,sk){const buler=sk.buler,H=hal;return function(w,b,dt){
  if(b.z<HOVED+.3||b.z>-.6||b.y>R+.012||Math.abs(b.x)>BB)return;
  if(H>=2){b.vx+=sk.skaev(b.x,b.z)*dt;
    for(let i=0;i<buler.length;i++){if(w.ramt[i])continue;const d=buler[i],dx=b.x-d.x,dz=b.z-d.z;if(Math.abs(dz)<.045&&Math.abs(dx)<.035+.05*d.s){w.ramt[i]=true;b.vy+=.34*d.s;b.vx+=(dx>=0?1:-1)*.075*d.s;w.haendelser.push({t:w.t,art:'bule',j:d.s,v:1,x:b.x,y:0,z:b.z})}}}
  if(H===3){w.om=(w.om||0)+Math.hypot(b.vx,b.vz)*dt/R/6.283;if(w.om>w.naeste){const a=.35+w.rod()*.6;w.naeste+=1.4+w.rod()*3.2;b.vy+=.13*a;b.vx+=(w.rod()-.5)*.075*a;w.haendelser.push({t:w.t,art:'hak',j:a,v:1,x:b.x,y:0,z:b.z})}}}}
function nyVerden(hal,sk){const N=NIV[hal],w=F.Verden({kegleM:N.kM,ePP:N.ePP,eBP:hal?.6:.68,kofanger:!!N.kof,my:(x,z)=>N.my(z,x),skub:skubFn(hal,sk)});w.ramt=[];w.naeste=1.2;w.rod=RNG(1);return w}
function klarKast(w,k,froe){w.ramt=[];w.om=0;w.rod=RNG(froe);w.naeste=.6+w.rod()*2;w.kast(k)}
const kegleUro=[0,.002,.006,.013];

/* naboernes kast regnes på forhånd med den samme fysik og afspilles */
function optagKast(hal,sk,n){const w=nyVerden(hal,sk),r=RNG(n*77+hal*5+3);w.stil(null,r,kegleUro[hal]);const v=hal===0?5.4+r()*1.2:6.6+r()*2;const mk=[.06,-.07,.02,.16,-.2][n%5]+(r()-.5)*.03,k={x:(r()-.3)*.3,vinkel:0,fart:v,skru:hal===0?0:(r()<.7?.5:-.2)*r(),m:5.5};k.vinkel=sigtEfter(k,mk,hal,sk);klarKast(w,k,n);
  const fr=[],hz=30,sub=F.HZ/hz;let slut=0,i=0;while(i<30*9){const a=new Float32Array(77);for(let q=0;q<11;q++){const b=q<10?w.kegler[q]:w.kugle;a.set([b.x,b.y,b.z,b.qx,b.qy,b.qz,b.qw],q*7)}fr.push(a);for(let s=0;s<sub;s++)w.trin();i++;if(w.kugle.iGrav&&!slut)slut=w.t+1.7;if(slut&&w.t>slut)break}
  return{fr,hz,len:fr.length/hz,ev:w.haendelser.slice(),ned:10-w.kegler.filter(w.staar).length,v}}
/* find den vinkel, der rammer et bestemt sted (bruges af computeren) */
function sigtEfter(k,xm,hal,sk){const N=NIV[hal],my=(x,z)=>N.my(z,x),ax=hal>=2?sk.skaev:null;let a=(xm-k.x)/18.3+k.skru*.028,b=a+.006;const f=v=>{const u=F.vej(Object.assign({},k,{vinkel:v}),my,ax),e=u[u.length-1];return e[1]>HOVED+.2?e[0]+Math.sign(e[0])*(e[1]-HOVED)*.05:e[0]};let fa=f(a)-xm,fb=f(b)-xm;for(let i=0;i<9&&Math.abs(fb)>.002&&Math.abs(fb-fa)>1e-6;i++){const c=clamp(b-fb*(b-a)/(fb-fa),-.1,.1);a=b;fa=fb;b=c;fb=f(b)-xm}return clamp(b,-.1,.1)}

/* ================= NABOBANER ================= */
const nab=[];
function naboStart(){nab.length=0;const r=Math.random;for(let k=0;k<2*S.N;k++){const i=k<S.N?k-S.N:k-S.N+1;nab.push({k,i,x:i*PITCH,t:-3-r()*2-k*1.7,rec:null,ev:0,dy:0})}for(const n of nab){n.rec=st.optag[Math.floor(r()*st.optag.length)]}}
const v3=()=>new T.Vector3();let _p,_q,_s;
function naboer(dt,sk){if(!_p){_p=v3();_q=new T.Quaternion();_s=v3();_s.set(1,1,1)}const M=S.M4,cz=S.cam.position.z,cx=S.cam.position.x;
  for(const n of nab){n.t+=dt;const rc=n.rec;if(!rc)continue;const L=rc.len,c=n.t-L;let y=0,fr=null,rv=1,skift=false;
    if(n.t<0){fr=rc.fr[0]}else if(n.t<L){const f=n.t*rc.hz,i=Math.min(rc.fr.length-1,Math.floor(f));fr=rc.fr[i];n.f2=rc.fr[Math.min(rc.fr.length-1,i+1)];n.fk=f-i}else fr=rc.fr[rc.fr.length-1];
    if(c>0){rv=c<.4?1-c/.4:c<3?0:c<3.4?(c-3)/.4:1;if(c>1.5){skift=true;y=c<3?.62*(1-glat(1.7,2.8,c)):0;fr=rc.fr[0]}}
    if(c>4.2&&n.t>9.4){n.t=-2.2-Math.random()*7;n.rec=st.optag[Math.floor(Math.random()*st.optag.length)];n.ev=0;n.kl=0;n.brag=0}
    if(c>0&&!n.kl){n.kl=1;const d=Math.hypot(18+cz,n.x-cx);Ly.spil('klonk0',.16/(1+d*.05),1+Math.random()*.2,n.x/7,0,{lp:1800,bus:'amb'});if(rc.ned===10&&Math.random()<.5)Ly.spil('klap1',.12,1,n.x/6,.3,{lp:4200,bus:'amb'})}
    // lyd
    const pan=clamp((n.x-cx)/5,-.9,.9);while(n.ev<rc.ev.length&&rc.ev[n.ev].t<=n.t){const e=rc.ev[n.ev++];if(n.t-e.t<.2){const a=Math.hypot(e.z-cz,n.x-cx)+2;if(e.art==='bp'&&!n.brag){n.brag=1;naboBrag(rc.ned,a,pan,0)}else stoedLyd(e,0,a,pan,true)}}
    // kegler
    const sl=n.t>=0&&n.t<L&&n.f2;for(let q=0;q<10;q++){const o=q*7,j=n.k*10+q;let px=fr[o],py=fr[o+1],pz=fr[o+2];_q.set(fr[o+3],fr[o+4],fr[o+5],fr[o+6]);if(sl){const g=n.f2,u=n.fk;px=lerp(px,g[o],u);py=lerp(py,g[o+1],u);pz=lerp(pz,g[o+2],u);_p.set(0,0,0);const q2=naboer.q2||(naboer.q2=new T.Quaternion());q2.set(g[o+3],g[o+4],g[o+5],g[o+6]);_q.slerp(q2,u)}
      if(c>.4&&!skift&&c<1.5){const z=lerp(-17.86,-19.8,glat(.5,1.25,c));if(pz>z-.05&&py>-.15){pz=z-.05;if(pz<DAEK){py-=(DAEK-pz)*1.2}}}
      _p.set(px+n.x,py+y,pz);M.compose(_p,_q,_s);S.nabKeg.setMatrixAt(j,M);if(py<.25)sk.push([px+n.x,Math.max(0,py-TP+y),pz,.17])}
    // rive
    M.makeTranslation(n.x,rv>=1?-9:.13+rv*.68,c>.4&&c<2?lerp(-17.86,-19.4,glat(.5,1.25,c)*(1-glat(1.4,1.95,c))):-17.86);S.nabRive.setMatrixAt(n.k,M);
    // kugle og person
    const kb=S.nabKug[n.k],hd=S.folkPose(n.k,n.x,n.t>-2.05?n.t:null,st.ur);let vis=true;
    if(n.t<0){if(hd)kb.position.copy(hd);else vis=false}else if(n.t<L){let bx=fr[70],by=fr[71],bz=fr[72];if(n.f2){bx=lerp(bx,n.f2[70],n.fk);by=lerp(by,n.f2[71],n.fk);bz=lerp(bz,n.f2[72],n.fk)}kb.position.set(bx+n.x,by,bz);kb.quaternion.set(fr[73],fr[74],fr[75],fr[76]);if(bz>DAEK)sk.push([bx+n.x,Math.max(0,by-R),bz,.3])}else vis=false;
    if(S.folk[n.k])S.folk[n.k].glad=rc.ned>=9;kb.visible=vis;
    const rul=n.t>.05&&n.t<L&&kb.position.z>-19.6&&kb.position.y>0,d=Math.hypot(kb.position.z-cz,n.x-cx);if(Math.abs(n.i)<=2)Ly.loeb('n'+n.k,'rul',rul?.24/(1+d*.12):0,.62+rc.v/6.8*.4,pan,clamp(3200-d*130,420,3200),'amb')}
  S.nabKeg.instanceMatrix.needsUpdate=true;S.nabRive.instanceMatrix.needsUpdate=true}
/* baner længere væk, som man kun kan høre */
function naboBrag(ned,afs,pan,t){if(ned>0)Ly.spil('strike'+(Math.random()<.5?0:1),.36*Math.pow(ned/10,.8)/(1+afs*.055),lydTone()*(.92+Math.random()*.14),pan,t,{lp:clamp(6200-afs*200,1300,5600),bus:'amb'})}
let fjern=2;function fjerne(dt){fjern-=dt;if(fjern>0||!st.optag.length)return;fjern=3+Math.random()*7;const p=(Math.random()<.5?-1:1)*(.5+Math.random()*.5);naboBrag(3+Math.floor(Math.random()*8),21+Math.random()*4,p,.05);
  if(Math.random()<.14)Ly.spil('klap1',.1,1,p,1.5,{lp:3600,bus:'amb'});if(Math.random()<.4)Ly.spil('bank0',.2,.55,-p,1+Math.random()*2,{lp:1100,bus:'amb'})}

/* ================= KAMERA ================= */
const K={p:null,m:null,vp:null,vm:null,fov:38,vf:0};
function kamMaal(){const a=S.cam.aspect,hoej=a<1;let p,m,f;
  const hf=hoej?18.6:0;const fv=hoej?clamp(2*Math.atan(Math.tan(hf*Math.PI/360)/a)*180/Math.PI,30,46):lerp(36,30,clamp((a-1)/.9,0,1));
  if(st.fase==='menu'||st.fase==='slut'){const u=st.ur*.07;if(hoej)return[[.25*Math.sin(u),2.05,7.3],[.5*Math.sin(u*.8),-2.75,-9],56];return[[-1.6+.7*Math.sin(u),1.95,6.4],[1.6+.5*Math.sin(u*.8),.35,-9],44]}
  if(st.gen){const g=st.gen,u=g.u;return[[lerp(.62,.2,u),lerp(.36,.6,u),lerp(-16.9,-17.05,u)],[lerp(.0,.02,u),.12,-18.75],hoej?50:36]}
  if(st.fase==='rul'||st.fase==='vis'){const b=W.kugle,z=st.fase==='vis'||b.ude?-99:b.z,kz=clamp(z+3.6,-14.2,4.3),u=clamp((4.3-kz)/18.5,0,1);return[[b.ude||st.fase==='vis'?K.p.x*.9:b.x*.45*(1-u),lerp(1.5,.98,glat(.1,1,u)),kz],[0,lerp(-1.1,.3,glat(0,.9,u)),kz-lerp(10.9,4.4,glat(.1,1,u))],hoej?lerp(fv,fv*.86,u):fv*lerp(1,.72,u)]}
  return[[st.x*.35,1.5,4.45],[st.x*.12,-1.12+(hoej?0:.35),-10.6],fv]}
function kamera(dt,hop){const[p,m,f]=kamMaal();if(!K.p||hop){K.p=v3().set(...p);K.m=v3().set(...m);K.vp=v3();K.vm=v3();K.fov=f;K.vf=0}
  else{const om=st.gen?7:st.fase==='rul'?9:st.fase==='menu'?2.2:3.6,g=(a,v,k,til)=>{const x=a[k]-til,t=(v[k]+om*x)*dt,e=Math.exp(-om*dt);v[k]=(v[k]-om*t)*e;a[k]=til+(x+t)*e};['x','y','z'].forEach((k,i)=>{g(K.p,K.vp,k,p[i]);g(K.m,K.vm,k,m[i])});K.fov+=(f-K.fov)*(1-Math.exp(-om*.6*dt))}
  const c=S.cam,ry=st.ryst||0;c.position.copy(K.p);if(ry>.0005){c.position.x+=(Math.random()-.5)*ry;c.position.y+=(Math.random()-.5)*ry;st.ryst*=Math.exp(-dt*9)}c.fov=K.fov;c.lookAt(K.m);c.updateProjectionMatrix()}

/* ================= SPILLETS GANG ================= */
function startSpil(){for(const p of st.spillere){p.r=[];p.x=.12;p.maal=-.02;p.skru=0;if(p.kugle==null)p.kugle=2;p.strk=0;p.n={x:0,s:0,rende:0}}st.nu=0;st.rude=0;verdenKlar();nyTur(true);K.p&&0}
function verdenKlar(){W=nyVerden(st.hal,S.skade);W.stil(null,RNG(st.froe+Math.floor(Math.random()*1e6)),kegleUro[st.hal])}
function nyTur(foerste){const p=cur();st.maske=Array(10).fill(true);st.kast=(p.r[st.rude]||[]).length;st.x=p.x;st.maal=p.maal;st.skru=p.skru;st.kugle=p.kugle;S.vaelgKugle(st.kugle);tilSigt();if(st.spillere.length>1||foerste)besked(p.navn,'Rude '+(st.rude+1),1.1,true)}
function tilSigt(){Ly.fokus(1);st.fase='sigt';st.t=0;st.ind=0;st.vent=0;W.kugle.ude=true;hudTegn();ui();const p=cur();if(p.cpu)cpuPlan();sigtNyt()}
function kugleData(){const k=KUGLER[st.hal][st.kugle];return k}
function kastParam(fart,ekstraVinkel,ekstraSkru){return{x:st.x,vinkel:clamp(st.maal+(ekstraVinkel||0),-.1,.1),fart,skru:clamp(-(st.skru+(ekstraSkru||0)),-1.15,1.15),m:kugleData().kg,z:.0}}
let sigtVej=null;function sigtNyt(){const N=NIV[st.hal],k=kastParam(lerp(N.fart[0],N.fart[1],.55));sigtVej=F.vej(k,(x,z)=>N.my(z,x),null,-N.len);if(cur()&&cur().cpu)sigtVej=null}
function kast(k){Ly.start();klarKast(W,k,Math.floor(Math.random()*1e6));st.fase='rul';st.t=0;st.evN=0;st.brag=null;st.bragV=0;Ly.fokus(.45);st.graf=[];st.grafT=0;st.slutT=0;st.foer=st.maske.slice();st.fart=k.fart;st.rendeSet=false;st.kv={x:k.x};st.trillet=false;const p=cur();if(!p.cpu){p.x=st.x;p.maal=st.maal;p.skru=st.skru;p.kugle=st.kugle;LS.set('laert',(LS.get('laert',0)||0)+1)}$('tip').style.display='none';hudTegn();ui();S.skyggeNu();try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}

function kastSlut(){const staar=W.kegler.map((a,i)=>st.foer[i]&&W.staar(a)),foer=st.foer.filter(Boolean).length,igen=staar.filter(Boolean).length,ned=foer-igen,p=cur();
  const q=p.r[st.rude]=p.r[st.rude]||[];q.push(ned);st.nedSidst=ned;st.maske=staar;st.staar=staar;const ny=foer===10,rende=st.rendeSet&&ned===0;q.split=q.split||[];
  let t='',u='';if(ny&&ned===10){p.strk++;p.n.x++;t=p.strk===1?'Strike!':p.strk===2?'Dobbelt!':p.strk===3?'Kalkun!':p.strk+' på stribe!';if(p.strk===3)u='3 strikes i træk';if(total(p.r)===300){t='Perfekt!';u='300 point – alle 12 var strikes'}st.fest=1.9+Math.min(2,p.strk*.35);Ly.duk(.4,2.6);Ly.spil('ding'+(p.strk>1?2:1),.3,1,0,.1,{send:.6});Ly.spil('klap0',.34+Math.min(.16,p.strk*.05),1,0,.2,{send:.4});st.ryst=.012}
  else{if(ny)p.strk=0;if(igen===0){t='Spare!';p.n.s++;p.strk=0;st.fest=1.1;Ly.spil('ding0',.28,1,0,.08,{send:.6});Ly.spil('klap1',.34,1,0,.2,{send:.4})}
    else if(rende){t='I renden!';p.n.rende++;p.strk=0}
    else if(ned===0){t='Forbi!';p.strk=0}
    else{const sp=ny&&erSplit(staar);if(sp){q.split[q.length-1]=true;t='Split!';u=ned+(ned===1?' kegle':' kegler')}else{t=String(ned);u=ned===1?'kegle':'kegler';if(ned===9)Ly.spil('klap1',.2,1,0,.15,{send:.4})}}}
  besked(t,u,1.5);st.fase='vis';st.t=0;const faerdig=rudeSlut(p.r,st.rude);
  // tiende rude: nye kegler efter strike eller spare
  st.efter=faerdig?'tur':igen===0?'fyld':'igen';hudTegn();ui()}
function videre(){ // efter maskinen er færdig
  if(st.efter==='tur'){st.nu++;if(st.nu>=st.spillere.length){st.nu=0;st.rude++}if(st.rude>=10){slut();return}nyTur()}
  else{if(st.efter==='fyld')st.maske=Array(10).fill(true);st.kast++;tilSigt()}}

/* maskinen: rive ned, løft, fej, sæt, rive op */
function maskine(){st.fase='maskine';st.t=0;const loeft=st.efter==='igen'&&st.maske.some(Boolean);const tr=st.trin=[];let t=0;const a=(n,d)=>{tr.push([n,t,t+d]);t+=d};a('ned',.32);if(loeft){a('bned',.5);a('bop',.5)}a('fej',.7);a('hjem',.45);a('sned',.6);a('slip',.14);a('sop',.45);a('op',.3);st.trinT=t;st.loeft=loeft;st.mt=0;st.mlyd={};st.sat=false;
  st.gemt=W.kegler.map((k,i)=>loeft&&st.maske[i]?{x:k.x,z:k.z,qy:Math.atan2(k.qy,k.qw)}:null);
  W.rk=W.rk||(()=>{const k={x0:-.77,x1:.77,y0:9,y1:9.3,z0:0,z1:0,s:6,vx:0,vy:0,vz:0};W.kasser.push(k);return k})();
  W.rive=()=>{};ui()}
const tr=(n)=>{const q=st.trin.find(q=>q[0]===n);return q?clamp((st.mt-q[1])/(q[2]-q[1]),0,1):(n==='bned'||n==='bop')?1:0};
function maskinTrin(dt){const v=st.hast?2.6:1.12;dt*=v;const mt0=st.mt;st.mt+=dt;const lyd=(n,f)=>{const q=st.trin.find(q=>q[0]===n);if(q&&st.mt>=q[1]&&!st.mlyd[n]){st.mlyd[n]=1;f()}};const d=Math.hypot(18+S.cam.position.z,0),g=1/(1+d*.055);
  const lpm=Math.max(1600,6500-d*260),mo={lp:lpm};
  lyd('ned',()=>{Ly.spil('klonk0',.42*g,1.12,0,0,mo);Ly.spil('bank1',.3*g,.9,0,.09,mo)});lyd('bned',()=>Ly.spil('klonk0',.2*g,1.5,0,.25,mo));lyd('bop',()=>{for(let i=0;i<4;i++)Ly.spil('klak'+(i*2+1),.16*g,.9+i*.03,(i-1.5)*.15,i*.021,mo);Ly.spil('klonk0',.2*g,1.3,0,.02,mo)});lyd('hjem',()=>Ly.spil('bank0',.22*g,.8,0,.3,mo));lyd('slip',()=>{for(let i=0;i<6;i++)Ly.spil('klak'+(3+i),.2*g,.84+Math.random()*.08,(i-2.5)*.12,i*.014+Math.random()*.008,mo);Ly.spil('bank1',.3*g,1.05,0,0,mo)});lyd('op',()=>Ly.spil('klonk0',.3*g,.98,0,.12,mo));
  // løft de stående
  if(st.loeft&&!st.sat&&tr('bned')>=1)for(let i=0;i<10;i++)if(st.gemt[i])W.kegler[i].ude=true;
  // fejning med rigtig fysik
  const f=tr('fej'),k=W.rk,z=lerp(-17.84,-19.72,glat(0,1,f)),aktiv=tr('ned')>.95&&f<1;k.y0=aktiv?.03:9;k.y1=aktiv?.26:9.3;if(aktiv){k.vz=(z-(k.z0+.02))/Math.max(dt,1e-3);k.z0=z-.02;k.z1=z+.02;const n=Math.min(24,Math.round(dt/v*F.HZ*Math.min(v,1.6)));for(let i=0;i<n;i++)W.trin()}else{k.vz=0;k.z0=-17.86;k.z1=-17.82}
  lydHaendelser(dt);
  if(f>=1&&!st.ryddet){st.ryddet=true;for(const a of W.kegler)a.ude=true}
  if(tr('hjem')>=1&&!st.sat){st.sat=true;const ny=st.loeft?null:RNG(Math.floor(Math.random()*1e6));if(ny){W.stil(null,ny,kegleUro[st.hal])}else for(let i=0;i<10;i++){const a=W.kegler[i],q=st.gemt[i];if(q){a.ude=false;a.sov=true;a.x=q.x;a.z=q.z;a.y=TP;a.qx=a.qz=0;a.qy=Math.sin(q.qy);a.qw=Math.cos(q.qy);a.vx=a.vy=a.vz=a.wx=a.wy=a.wz=0;F.akse(a)}}}
  if(st.mt>=st.trinT){st.ryddet=false;st.hast=false;W.rive=null;W.rk.y0=9;W.rk.y1=9.3;videre()}}
function slut(){st.fase='slut';st.t=0;Ly.stopLoeb();const ps=st.spillere,rk=LS.get('rek',{}),h=st.hal;let ny=null;for(const p of ps)if(!p.cpu){const s=total(p.r);if(!rk[h]||s>rk[h].s){rk[h]={s,n:p.navn};ny=p}}LS.set('rek',rk);Ly.spil('ding2',.34,1,0,.1,{send:.6});Ly.spil('klap0',.5,1,0,.3,{send:.4});Ly.fokus(1);slutKort(ny);hudTegn();ui()}

/* computerens kast */
function cpuPlan(){const p=cur(),h=st.hal,N=NIV[h],sk=S.skade,r=Math.random,ny=st.maske.every(Boolean);let xm;const sp=ny?.35+r()*.3:.05+r()*.15,hoejre=p.haand||(p.haand=r()<.8?1:-1);
  if(ny)xm=.058*hoejre;else{const u=[];st.maske.forEach((v,i)=>v&&u.push(i));u.sort((a,b)=>PLADS[b][1]-PLADS[a][1]);const f=u[0],bag=u.slice(1).filter(i=>Math.abs(PLADS[i][0]-PLADS[f][0])<.35);let d=0;if(bag.length)d=Math.sign(bag.reduce((a,i)=>a+PLADS[i][0]-PLADS[f][0],0))*.05;xm=clamp(PLADS[f][0]+d,-.46,.46)}
  const g=()=>(r()+r()+r()+r()-2)*1.0,x=ny?.16*hoejre:clamp(-xm*.55,-.3,.3),fart=lerp(N.fart[0],N.fart[1],h===0?.7:.5+r()*.25),k={x,fart,skru:sp*hoejre*(h===0?.3:1),m:kugleData().kg,z:0,vinkel:0};k.vinkel=sigtEfter(k,xm,h,sk)+g()*N.cpu*Math.PI/180;p.plan=k;p.planT=.9+r()*.7}

/* ================= LYD TIL SPILLET ================= */
function lydHaendelser(){const ev=W.haendelser,c=S.cam.position;while(st.evN<ev.length){const e=ev[st.evN++];if(st.fase!=='rul'&&/^k/.test(e.art))continue;stoedLyd(e,Math.max(0,.012+(e.t-W.t)),Math.hypot(e.z-c.z,e.x-c.x),clamp((e.x-c.x)*.35,-.7,.7));
    if(e.art==='bp'&&!st.ramt){st.ramt=true;bragStart(W.kugle);st.ryst=.02;try{navigator.vibrate&&navigator.vibrate([18,30,40])}catch(x){}}if(e.art==='k1'&&!st.rendeSet&&e.z>-18.2){st.rendeSet=true}}}
function rulleLyd(){const b=W.kugle,c=S.cam.position,til=st.fase==='rul'&&!b.ude&&!b.iGrav&&!st.pause,v=Math.hypot(b.vx,b.vz),d=Math.abs(b.z-c.z),na=1/(1+d*.07),i=st.rendeSet,luft=b.y>R+.02;const sl=[0,0,.22,.5][st.hal],r0=v/6.8*[1.12,1,.98,.93][st.hal];
  const s=til&&!i&&!luft?Math.min(1.15,v/6.5):0,p=(b.x-c.x)*.3,om=(st.ur*v/R/6.283)%1,ry=sl?1-sl*.45*(.5+.5*Math.sin(om*6.283)):1;
  Ly.loeb('rul','rul',til?Math.max(.0001,s*.62*na*ry):0,.62+r0*.42,p,8200-d*260);Ly.loeb('rende','rul',til&&i?Math.max(.0001,.42*na*Math.min(1,v/5)):0,.8+r0*.35,p,3600,null,430)}
function returLyd(dt){if(st.retur==null)return;st.retur+=dt;const t=st.retur;const v=t<2.6?.1*Math.sin(Math.min(1,t/2.6)*Math.PI):0;Ly.loeb('ret','rul',v*1.3,.62,.45,520);if(t>2.6){Ly.spil('bank0',.3,.74,.4,0,{lp:2600});Ly.spil('klak4',.14,.55,.4,.01,{lp:2200});st.retur=null}}

/* ================= HUD ================= */
let msgT=0;function besked(t,u,tid,stille){const m=$('msg');m.innerHTML=esc(t)+(u?'<small>'+esc(u)+'</small>':'');m.classList.add('on');msgT=tid;m.style.fontSize=t.length>9?'clamp(46px,13vw,100px)':''}
const rudeHtml=(r,akt,i)=>{const o=beregn(r);return o.map((q,k)=>{const n=k===9?3:2,sp=(r[k]&&r[k].split)||[];let h='';for(let j=0;j<n;j++){const jj=k<9&&q.t[0]===''?j:j;h+=`<i${sp[j]?' class="sp"':''}>${q.t[jj]==null?'':q.t[jj]}</i>`}return`<div class="ru${k===9?' ti':''}${akt&&k===i?' nu':''}"><div class="k">${h}</div><div class="s">${q.s==null?'':q.s}</div></div>`}).join('')};
function hudTegn(){const p=cur();if(!p||st.fase==='menu')return;document.documentElement.style.setProperty('--akt',p.farve);const k=(p.r[st.rude]||[]).length;
  $('hvem').innerHTML=`<b>${esc(p.navn)}</b><span>Rude ${Math.min(10,st.rude+1)} · kast ${Math.min(3,(st.fase==='sigt'||st.fase==='rul'?k+1:Math.max(1,k)))}</span>`;$('tavle').innerHTML=rudeHtml(p.r,1,st.rude);
  $('andre').innerHTML=st.spillere.length>1?st.spillere.map((q,i)=>`<span${i===st.nu?' class="on"':''}>${esc(q.navn)}<b>${total(q.r)}</b></span>`).join(''):'';
  const c=$('kd'),g=c.getContext('2d');g.clearRect(0,0,222,186);for(let i=0;i<10;i++){const[x,z]=PLADS[i],a=111+x*195,b=160+(z-HOVED)*165;g.beginPath();g.arc(a,b,17,0,7);g.fillStyle=st.maske[i]?'#fff':'rgba(13,18,32,.55)';g.fill();g.lineWidth=3;g.strokeStyle=st.maske[i]?'#c0392b':'rgba(255,255,255,.35)';g.stroke()}$('kd').style.top=st.spillere.length>3?'calc(var(--t) + 158px)':'';
  const b=$('bv');b.style.backgroundImage=`url(${kugleIkon(st.hal,st.kugle)})`;b.firstElementChild.textContent=kg(kugleData().kg)}
const kg=v=>String(v).replace('.',',')+' kg';
const ikC={};function kugleIkon(h,n){const id=h+'_'+n;if(ikC[id])return ikC[id];const s=S.kugleBillede(h,n),c=document.createElement('canvas');c.width=c.height=112;const g=c.getContext('2d');g.save();g.beginPath();g.arc(56,56,56,0,7);g.clip();g.drawImage(s,40,40,176,176,0,0,112,112);const m=g.createRadialGradient(38,32,4,56,60,62);m.addColorStop(0,'rgba(255,255,255,.75)');m.addColorStop(.2,'rgba(255,255,255,.12)');m.addColorStop(.7,'rgba(0,0,0,.08)');m.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=m;g.fillRect(0,0,112,112);g.restore();return ikC[id]=c.toDataURL()}
function ui(){const i=st.fase!=='menu',s=st.fase==='sigt'&&!st.pause&&cur()&&!cur().cpu;$('hud').classList.toggle('on',i&&st.fase!=='slut');$('pause').style.display=i&&st.fase!=='slut'?'flex':'none';$('styr').classList.toggle('on',!!s);$('knap').style.display=(st.fase==='vis'||st.fase==='maskine')&&!st.pause&&!st.gen&&st.graf&&st.graf.length>30&&st.nedSidst?'flex':'none';
  const l=LS.get('laert',0)||0;$('tip').style.display=s&&l<4?'block':'none';if(s&&l<4)$('tip').innerHTML=l===0?'Træk kuglen til siden for at flytte den.<br>Træk oppe på banen for at sigte.<br><b>Svip opad for at kaste.</b>':l===1?'Jo hurtigere du svipper, jo hårdere kaster du.':l===2?'Skru med knappen nederst, så kurver kuglen.<br>Et buet svip giver også skru.':'Ram lige ved siden af den forreste kegle.<br>Det giver flest strikes.';skrVis()}
function skrVis(){const v=st.skru,w=$('skr');w.querySelector('.kn').style.left=(50+v*43)+'%';const f=w.querySelector('.fy');f.style.left=(50+Math.min(0,v)*43)+'%';f.style.width=Math.abs(v)*43+'%';w.setAttribute('aria-valuenow',Math.round(v*100))}

/* ================= KORT OG MENU ================= */
const pn=$('pn');const kort=(h,midt)=>{$('ui').classList.toggle('kort',!!midt);$('ui').style.display='flex';pn.innerHTML=h;pn.scrollTop=0};const lukKort=()=>{$('ui').style.display='none';$('ui').classList.remove('kort')};
function spilNavne(){try{return JSON.parse(localStorage.getItem('spil.spillere')||'[]').map(p=>p.navn)}catch(e){return[]}}
if(!st.spillere.length){const g=LS.get('hold',null);if(g&&g.length)st.spillere=g.map(p=>({navn:p.n,cpu:p.c}));else{let n='Spiller 1';try{const a=JSON.parse(localStorage.getItem('spil.aktiv')||'null'),p=JSON.parse(localStorage.getItem('spil.spillere')||'[]').find(q=>q.id===a);if(p)n=p.navn}catch(e){}st.spillere=[{navn:n,cpu:false}]}}
const holdGem=()=>{st.spillere.forEach((p,i)=>p.farve=FARVER[i%6]);LS.set('hold',st.spillere.map(p=>({n:p.navn,c:!!p.cpu})))};holdGem();
function menu(){Ly.fokus(1);st.fase='menu';st.pause=false;st.gen=null;const rk=LS.get('rek',{});document.body.dataset.h=st.hal;
  kort(`<div class="ov">Vælg bane</div><div class="hal">${HAL.map((h,i)=>`<button data-h="${i}" class="${i===st.hal?'on':''}"><i style="background:${NIV[i].bg}"></i><div><b>${h.navn}</b><span>${NIV[i].d}</span></div><u>${NIV[i].svaer}${rk[i]?`<em>${rk[i].s}</em>`:''}</u></button>`).join('')}</div>
  <div class="ov">Hvem spiller?</div><div class="spi">${st.spillere.map((p,i)=>`<button data-s="${i}" aria-label="${esc(p.navn)} – ret eller fjern"><span class="pr" style="background:${p.farve}"></span>${esc(p.navn)}${p.cpu?' (computer)':''}</button>`).join('')}${st.spillere.length<6?'<button class="ny" data-a="ny">+ Spiller</button>':''}</div>
  <button class="stor" data-a="start">Start spillet</button><button class="lil" data-a="inds">Indstillinger</button>`);ui()}
function nyKort(){const har=new Set(st.spillere.map(p=>p.navn)),nv=spilNavne().filter(n=>!har.has(n)),c=CPU.find(n=>!har.has(n));kort(`<h2>Ny spiller</h2>${nv.length?`<div class="spi" style="margin-bottom:10px">${nv.map(n=>`<button data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''}<form id="nf"><input id="ni" maxlength="16" placeholder="Skriv et navn" autocomplete="off" enterkeyhint="done"><button class="stor">Tilføj</button></form>${c?`<button class="lil" data-c="${esc(c)}">Spil mod computeren</button>`:''}<button class="lil" data-a="menu">Tilbage</button>`,1)}
function retKort(i){const p=st.spillere[i];kort(`<h2>${esc(p.navn)}</h2><form id="rf" data-i="${i}"><input id="ni" maxlength="16" value="${esc(p.navn)}" autocomplete="off" enterkeyhint="done"><button class="stor">Gem navnet</button></form>${st.spillere.length>1?`<button class="lil" data-fj="${i}">Fjern ${esc(p.navn)}</button>`:''}<button class="lil" data-a="menu">Tilbage</button>`,1)}
const til=(k,n,v)=>`<button class="til${v?' on':''}" data-t="${k}" role="switch" aria-checked="${!!v}">${n}<i></i></button>`;
function indsKort(ps){kort(`<h2>${ps?'Pause':'Indstillinger'}</h2>${til('lyd','Lyd',!Ly.fra)}${til('amb','Stemning fra de andre baner',Ly.aTil)}${til('mus','Musik i hallen',Ly.mTil)}${til('hur','Hurtig grafik (til ældre tablets)',LS.get('hurtig',false))}<p id="hnt" style="font-size:16px;margin:4px 4px 8px;color:#b7c2d8"></p>${ps?'<button class="stor" data-a="fort">Fortsæt</button><button class="lil" data-a="stop">Stop spillet</button>':'<button class="stor" data-a="menu">Færdig</button><button class="lil" data-a="kredit">Hvem har optaget lydene?</button>'}`,1)}
function kreditKort(){kort(`<h2>Lydene</h2><p>Rigtige optagelser, klippet til spillet:</p><p><b>Strike og kegler:</b> juskiddink og Iwan Gabovitch (CC BY-SA 3.0)<br><b>Rullende kugle:</b> daveincamas og Marianne Gagnon (CC BY-SA 3.0)<br><b>Klapsalver:</b> Mike Koenig (CC BY 3.0)<br><b>Snak i hallen:</b> Alcappuccino (CC0)<br><b>Bank i træ:</b> Stephan (fri)<br><b>Maskinen:</b> hullum (CC0)<br><b>Instrumenter:</b> FluidR3 af Frank Wen (MIT)</p><button class="stor" data-a="inds">Tilbage</button>`,1)}
function kugleKort(){st.pause=true;kort(`<h2>Vælg kugle</h2><p>En tung kugle vælter mere. En let kugle bliver nemmere slået ud af kurs.</p><div class="kug">${KUGLER[st.hal].map((k,i)=>`<button data-k="${i}" class="${i===st.kugle?'on':''}"><i style="background-image:url(${kugleIkon(st.hal,i)})"></i><b>${k.n}</b><u>${kg(k.kg)}</u></button>`).join('')}</div><button class="lil" data-a="fort">Tilbage</button>`,1);ui()}
const arkHtml=()=>`<div class="rul">${st.spillere.map(p=>`<div class="nv" style="color:${p.farve}">${esc(p.navn)}</div><div class="ark">${rudeHtml(p.r)}</div>`).join('')}</div>`;
function tavleKort(){st.pause=true;kort(`<h2>Scoretavle</h2>${arkHtml()}<button class="stor" data-a="fort">Tilbage til spillet</button>`,1);ui()}
function slutKort(ny){const o=st.spillere.map(p=>({p,s:total(p.r)})).sort((a,b)=>b.s-a.s),en=o.length===1;const rk=LS.get('rek',{})[st.hal];
  kort(`<h2>${en?o[0].s+' point':o[0].s===o[1].s?'Uafgjort!':esc(o[0].p.navn)+' vinder!'}</h2>${ny?`<p style="color:var(--lys)">Ny rekord på ${esc(HAL[st.hal].navn.toLowerCase())}!</p>`:rk?`<p>Rekorden er ${rk.s}, sat af ${esc(rk.n)}.</p>`:''}<table class="tb2">${o.map(({p,s})=>`<tr><td><span class="pr" style="background:${p.farve};display:inline-block;margin-right:8px"></span>${esc(p.navn)}<small>${p.n.x} strike${p.n.x===1?'':'s'} · ${p.n.s} spare${p.n.s===1?'':'s'}</small></td><td>${s}</td></tr>`).join('')}</table>${arkHtml()}<button class="stor" data-a="start">Spil igen</button><button class="lil" data-a="menu">Vælg bane og spillere</button>`,1)}
function tilHal(i,efter){st.hal=i;LS.set('hal',i);document.body.dataset.h=i;setTimeout(()=>{bygHal();if(efter)efter()},30)}
pn.addEventListener('click',e=>{Ly.start();const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(!b.closest('form'))Ly.spil('klak3',.12,1.5,0,0,{lp:3500,send:.2});
  if(d.h!=null){if(+d.h!==st.hal){tilHal(+d.h);menu()}}
  else if(d.s!=null)retKort(+d.s);
  else if(d.n){st.spillere.push({navn:d.n});holdGem();menu()}else if(d.c){st.spillere.push({navn:d.c,cpu:true});holdGem();menu()}
  else if(d.fj!=null){st.spillere.splice(+d.fj,1);holdGem();menu()}
  else if(d.k!=null){st.kugle=+d.k;const p=cur();p.kugle=st.kugle;S.vaelgKugle(st.kugle);S.skyggeNu();fortsaet();hudTegn();Ly.spil('bank0',.5,.7);st.ind=0}
  else if(d.t){const k=d.t;if(k==='lyd')Ly.mute(!Ly.fra);if(k==='amb')Ly.aSaet(!Ly.aTil);if(k==='mus')Ly.mSaet(!Ly.mTil);if(k==='hur'){LS.set('hurtig',!LS.get('hurtig',false));$('hnt').textContent='Grafikken skifter, næste gang du åbner Bowling.'}const v={lyd:!Ly.fra,amb:Ly.aTil,mus:Ly.mTil,hur:LS.get('hurtig',false)}[k];b.classList.toggle('on',v);b.setAttribute('aria-checked',v);muteVis()}
  else switch(d.a){case'ny':nyKort();break;case'menu':if(st.fase!=='menu')K.vm&&0;menu();break;case'inds':indsKort();break;case'kredit':kreditKort();break;case'fort':fortsaet();break;case'stop':Ly.stopLoeb();menu();break;case'start':lukKort();startSpil();break}});
pn.addEventListener('submit',e=>{e.preventDefault();const n=$('ni').value.trim();if(!n)return;if(e.target.id==='nf')st.spillere.push({navn:n});else st.spillere[+e.target.dataset.i].navn=n;holdGem();menu()});
function fortsaet(){lukKort();st.pause=false;ui()}
function pauseNu(){if(st.fase==='menu'||st.fase==='slut'||st.pause)return;st.pause=true;Ly.loeb('rul','',0);Ly.loeb('rende','',0);indsKort(1);ui()}
$('pause').onclick=pauseNu;$('bv').onclick=()=>{Ly.start();kugleKort()};$('tavle').onclick=()=>{if(st.fase==='sigt'&&!st.pause)tavleKort()};
const muteVis=()=>{$('mute').textContent=Ly.fra?'🔇':'🔊'};$('mute').onclick=()=>{Ly.start();Ly.mute(!Ly.fra);muteVis()};muteVis();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(st.fase==='rul'))pauseNu()});

/* ================= STYRING ================= */
const cv=$('c');let tr1=null;
const meterPrPx=z=>{const d=S.cam.position.z-z;return 2*d*Math.tan(S.cam.fov*Math.PI/360)/innerHeight};
const maalTilX=()=>st.x+Math.tan(st.maal)*NIV[st.hal].len;
cv.addEventListener('pointerdown',e=>{Ly.start();if(st.gen){genSlut();return}if(st.fase==='vis'&&st.t>.25){maskine();return}if(st.fase==='maskine'){st.hast=true;return}if(st.fase!=='sigt'||st.pause||cur().cpu)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}
  tr1={id:e.pointerId,x0:e.clientX,y0:e.clientY,p:[[e.timeStamp,e.clientX,e.clientY]],bx:st.x,ma:st.maal,mx:maalTilX(),sigt:e.clientY<innerHeight*.56,laas:false}});
cv.addEventListener('pointermove',e=>{const q=tr1;if(!q||q.id!==e.pointerId||st.fase!=='sigt')return;const L=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const c of L.length?L:[e])q.p.push([c.timeStamp,c.clientX,c.clientY]);const dx=e.clientX-q.x0,dy=e.clientY-q.y0;
  // hurtig bevægelse opad er et kast – så låses kuglen, hvor den lå
  const a=q.p[Math.max(0,q.p.length-7)],n=q.p[q.p.length-1],vy=(a[2]-n[2])/Math.max(8,n[0]-a[0])*1000/innerHeight;if(!q.laas&&(vy>.45&&a[2]-n[2]>9&&Math.abs(n[1]-a[1])<(a[2]-n[2])*1.4||-dy>innerHeight*.07&&!q.sigt)){q.laas=true;let k=q.p.length-1;while(k>0&&q.p[k-1][2]>=q.p[k][2]-.5&&n[0]-q.p[k-1][0]<420)k--;q.k0=k}
  if(q.laas)return;
  if(q.sigt){const len=NIV[st.hal].len,nx=q.mx+dx*meterPrPx(-len);st.maal=clamp(Math.atan((nx-st.x)/len),-.088,.088)}else{const ny=clamp(q.bx+dx*meterPrPx(.2),-BB+R*.8,BB-R*.8);st.x=ny}
  sigtNyt()});
function slip(e){const q=tr1;if(!q||q.id!==e.pointerId)return;tr1=null;if(st.fase!=='sigt'||st.pause||e.type==='pointercancel')return;const p=q.p;p.push([e.timeStamp,e.clientX,e.clientY]);const n=p[p.length-1];if(!q.laas)return;
  // fart over de sidste ca. 110 ms
  let j=p.length-1;while(j>0&&n[0]-p[j-1][0]<110)j--;let top=0;for(let k=Math.max(1,j);k<p.length;k++){const m=p[Math.max(q.k0,k-4)],dt=Math.max(6,p[k][0]-m[0]);top=Math.max(top,(m[2]-p[k][2])/dt*1000/innerHeight)}
  const s0=p[q.k0],DY=s0[2]-n[2],DX=n[1]-s0[1];if(DY<innerHeight*.045||top<.35)return;
  // retning og bue i svippet
  const len=Math.hypot(DX,DY);let bue=0;for(let k=q.k0;k<p.length;k++){const a=p[k][1]-s0[1],b=s0[2]-p[k][2];const c=(a*DY-b*DX)/len/len;if(Math.abs(c)>Math.abs(bue))bue=c}
  const N=NIV[st.hal],u=clamp((top-.6)/3.0,0,1),fart=lerp(N.fart[0],N.fart[1],Math.pow(u,.8)),sk=Math.abs(bue)>.05?clamp(-(bue-Math.sign(bue)*.05)*5,-.7,.7):0,v=clamp(Math.atan2(DX,DY),-.6,.6)*N.ryst;
  kast(kastParam(fart,v,sk))}
cv.addEventListener('pointerup',slip);cv.addEventListener('pointercancel',slip);
{const w=$('skr');let a=false;const s=e=>{const r=w.getBoundingClientRect();let v=clamp(((e.clientX-r.left)/r.width-.5)/.43,-1,1);if(Math.abs(v)<.07)v=0;st.skru=v;skrVis();sigtNyt()};w.addEventListener('pointerdown',e=>{Ly.start();a=true;try{w.setPointerCapture(e.pointerId)}catch(x){}s(e)});w.addEventListener('pointermove',e=>{if(a)s(e)});w.addEventListener('pointerup',()=>a=false);w.addEventListener('pointercancel',()=>a=false);w.addEventListener('dblclick',()=>{st.skru=0;skrVis();sigtNyt()})}
$('gen').onclick=()=>genStart();
const tast={};addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==='Escape'){st.pause?fortsaet():pauseNu();return}tast[e.key.toLowerCase()]=true;if(/^Arrow|^ $/.test(e.key)&&st.fase!=='menu'&&!st.pause)e.preventDefault();if(e.key===' '&&!e.repeat){Ly.start();if(st.gen)genSlut();else if(st.fase==='vis')maskine();else if(st.fase==='maskine')st.hast=true;else if(st.fase==='sigt'&&!st.pause&&!cur().cpu)st.kraft=0}});
addEventListener('keyup',e=>{tast[e.key.toLowerCase()]=false;if(e.key===' '&&st.kraft!=null){const k=st.kraft;st.kraft=null;$('kraft').style.display='none';if(st.fase==='sigt'&&!st.pause&&k>.02){const N=NIV[st.hal];kast(kastParam(lerp(N.fart[0],N.fart[1],k<=1?k:2-k)))}}});
function taster(dt){if(st.fase!=='sigt'||st.pause||cur().cpu)return;let n=0;const a=(k,g,f)=>{if(tast[k]){f(g);n=1}};a('arrowleft',-1,g=>st.x=clamp(st.x+g*dt*.4,-.44,.44));a('arrowright',1,g=>st.x=clamp(st.x+g*dt*.4,-.44,.44));a('a',-1,g=>st.maal=clamp(st.maal+g*dt*.035,-.088,.088));a('d',1,g=>st.maal=clamp(st.maal+g*dt*.035,-.088,.088));a('q',-1,g=>st.skru=clamp(st.skru+g*dt,-1,1));a('e',1,g=>st.skru=clamp(st.skru+g*dt,-1,1));if(n){sigtNyt();skrVis()}
  if(st.kraft!=null){st.kraft=(st.kraft+dt*.85)%2;$('kraft').style.display='block';$('kraft').firstElementChild.style.height=(st.kraft<=1?st.kraft:2-st.kraft)*100+'%'}}

/* ================= GENSYN ================= */
function genStart(){const g=st.graf;if(!g||g.length<30)return;let i=g.findIndex(f=>f[72]<-16.9);if(i<0)i=Math.max(0,g.length-150);st.gen={i0:i,t:0,u:0,ev:0,t0:i/60};st.brag=null;const ev=W.genEv||[];while(st.gen.ev<ev.length&&ev[st.gen.ev].t<st.gen.t0)st.gen.ev++;kamera(0,true);besked('','↺ Gensyn i slow',1.4);ui()}
function genSlut(){st.gen=null;msgT=0;$('msg').classList.remove('on');ui()}
function genTrin(dt){const g=st.gen,s=.34;g.t+=dt*s;const n=st.graf.length-1,f=g.i0+g.t*60;g.u=clamp(g.t/1.6,0,1);const ev=st.genEv||[];while(g.ev<ev.length&&ev[g.ev].t<=g.t0+g.t){const e=ev[g.ev++];if(e.t<g.t0)continue;stoedLyd({art:e.art,v:e.v*.75,j:e.j,x:e.x,z:e.z},0,2.5,0)}if(f>=n||g.t>2.1){genSlut();return null}return[st.graf[Math.floor(f)],st.graf[Math.min(n,Math.floor(f)+1)],f%1]}

/* ================= HOVEDSLØJFE ================= */
function bygHal(){S.byg(st.hal,st.froe);S.vaelgKugle(st.kugle);st.optag=[];for(let i=0;i<4;i++)st.optag.push(optagKast(st.hal,S.skade,i));naboStart();Ly.saetHal(st.hal);verdenKlar();verdenHal=st.hal}
let q1,q2;
function trin(dt){
  st.ur+=dt;if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').classList.remove('on')}st.fest=Math.max(0,st.fest-dt);
  const sk=[];let gf=null;
  if(st.gen)gf=genTrin(dt);
  const koer=!st.pause&&!st.gen&&!gf;
  if(koer){st.t+=dt;taster(dt);
    if(st.fase==='rul'){const n=Math.min(40,Math.round(dt*F.HZ+(st.rest||0)));st.rest=dt*F.HZ+(st.rest||0)-n;if(Math.abs(st.rest)>40)st.rest=0;
      for(let i=0;i<n;i++){W.trin();if((st.grafT++)%8===0&&st.graf.length<900){const a=new Float32Array(77);for(let q=0;q<11;q++){const b=q<10?W.kegler[q]:W.kugle,o=q*7;a[o]=b.x;a[o+1]=b.ude?-5:b.y;a[o+2]=b.z;a[o+3]=b.qx;a[o+4]=b.qy;a[o+5]=b.qz;a[o+6]=b.qw}st.graf.push(a)}}
      lydHaendelser();bragFoelg(dt);const b=W.kugle;
      if(b.iGrav&&!st.slutT)st.slutT=W.t;const v=Math.hypot(b.vx,b.vz);if(!b.iGrav&&b.z>DAEK&&v<1.2&&W.t>1){b.vz-=dt*3}
      if(b.iGrav&&W.t-b.iGrav>.7&&!b.ude){b.ude=true;st.retur=0}
      const s=st.slutT?W.t-st.slutT:0,rolig=W.ro();const alt=st.slutT&&W.kegler.every((k,i)=>!st.foer[i]||k.ude||k.ny<.5||k.y<TP-.09);if((s>.75&&rolig)||(s>.55&&alt)||s>3.1||W.t>16){st.genEv=W.haendelser.slice();st.ramt=false;kastSlut()}}
    else if(st.fase==='vis'){if(W.kegler.some(a=>!a.ude&&!a.sov)){const n=Math.min(30,Math.round(dt*F.HZ));for(let i=0;i<n;i++)W.trin()}if(st.t>1.35)maskine()}
    else if(st.fase==='maskine')maskinTrin(dt);
    else if(st.fase==='sigt'){st.ind=Math.min(1,(st.ind||0)+dt*1.9);const p=cur();if(p.cpu&&p.plan){const k=p.plan,u=glat(.2,p.planT,st.t);st.x=lerp(st.x,k.x,u);if(st.t>p.planT+.25)kast(Object.assign({},k))}}}
  naboer(st.pause&&st.fase!=='menu'?0:dt,sk);if(!st.pause)fjerne(dt);rulleLyd();if(!st.pause)returLyd(dt);
  /* ting på plads */
  let maskin=0;
  if(st.fase==='maskine'&&!gf){const ned=tr('ned'),op=tr('op'),f=tr('fej'),h=tr('hjem');S.rive.position.set(0,.13+.68*(1-glat(0,1,ned)+glat(0,1,op)),lerp(-17.86,-19.7,glat(0,1,f)*(1-glat(0,1,h))));maskin=1;
    let by=.95;if(st.loeft&&tr('fej')<=0){const a=tr('bned'),b=tr('bop');by=lerp(.95,.4,glat(0,1,a))+.55*glat(0,1,b)}if(tr('sned')>0)by=lerp(.95,.4,glat(0,1,tr('sned')))+.55*glat(0,1,tr('sop'));S.bord.position.y=by;
    st.loft=0;if(st.loeft&&!st.sat)st.loft=.55*glat(0,1,tr('bop'));else if(st.sat)st.loft=.55*(1-glat(0,1,tr('sned')))}
  else{S.rive.position.set(0,.81,-17.86);S.bord.position.y=.95;st.loft=0}
  S.rive.visible=S.rive.position.y<.78;S.bord.visible=S.bord.position.y<.93;
  const visK=st.fase!=='menu'||1;
  for(let i=0;i<10;i++){const m=S.kegler[i],b=W.kegler[i];
    if(gf){const[a,c,u]=gf,o=i*7;m.visible=a[o+1]>-2;q1=q1||new T.Quaternion();q2=q2||new T.Quaternion();m.position.set(lerp(a[o],c[o],u),lerp(a[o+1],c[o+1],u),lerp(a[o+2],c[o+2],u));q1.set(a[o+3],a[o+4],a[o+5],a[o+6]);q2.set(c[o+3],c[o+4],c[o+5],c[o+6]);m.quaternion.copy(q1.slerp(q2,u));if(m.position.y<.3)sk.push([m.position.x,Math.max(0,m.position.y-TP),m.position.z,.17]);continue}
    const g=st.fase==='maskine'&&st.gemt&&st.gemt[i]&&b.ude&&!st.sat?st.gemt[i]:null;
    if(g){m.visible=true;m.position.set(g.x,TP+st.loft,g.z);m.quaternion.set(0,Math.sin(g.qy),0,Math.cos(g.qy));if(st.loft<.25)sk.push([g.x,st.loft,g.z,.17]);continue}
    m.visible=!b.ude;if(b.ude)continue;S.saet(m,b);if(st.sat&&st.fase==='maskine')m.position.y+=st.loft;if(m.position.y<.3)sk.push([b.x,Math.max(0,m.position.y-TP),b.z,.17])}
  const kb=S.kugle,b=W.kugle;
  if(gf){const[a,c,u]=gf;kb.visible=a[71]>-2;kb.position.set(lerp(a[70],c[70],u),lerp(a[71],c[71],u),lerp(a[72],c[72],u));q1.set(a[73],a[74],a[75],a[76]);q2.set(c[73],c[74],c[75],c[76]);kb.quaternion.copy(q1.slerp(q2,u));if(kb.position.z>DAEK)sk.push([kb.position.x,Math.max(0,kb.position.y-R),kb.position.z,.3])}
  else if(st.fase==='sigt'){const u=1-Math.pow(1-(st.ind||0),3);kb.visible=true;const x=lerp(1.15,st.x,u);kb.position.set(x,R+.004,.18);if(!st.hv){st.hv=new T.Quaternion();st.e=new T.Euler()}st.e.set(-1.05,-Math.PI*.5+.0,-(x-st.x)/R,'ZXY');kb.quaternion.setFromEuler(st.e);sk.push([x,0,.18,.34])}
  else if(st.fase==='rul'&&!b.ude){kb.visible=true;S.saet(kb,b);if(b.z>DAEK&&Math.abs(b.x)<BB)sk.push([b.x,Math.max(0,b.y-R),b.z,.32])}
  else kb.visible=false;
  S.skygger(sk);
  const vis=st.fase==='sigt'&&sigtVej&&!st.pause&&st.ind>.7;S.sigtTegn(vis?sigtVej:null,NIV[st.hal].len,st.ur,'#ffffff');
  if(st.fase==='rul'||st.fase==='vis'||st.fase==='maskine'||gf||st.t<.4||st.fase==='menu')S.skyggeNu();
  kamera(dt)}

let sidst=0,pr=1,maaler=[],trinNed=0,stop=false;
function stoerrelse(){pr=Math.min(devicePixelRatio||1,st.hurtig?1:2);if(trinNed>=1)pr=Math.min(pr,1.5);if(trinNed>=3)pr=Math.min(pr,1);S.stoerrelse(innerWidth,innerHeight,pr);if(K.p)kamera(0,!st.gen&&st.fase!=='rul')}
addEventListener('resize',()=>setTimeout(stoerrelse,60));
function loop(t){if(stop)return;requestAnimationFrame(loop);const ms=t-sidst;sidst=t;if(document.hidden)return;const dt=clamp(ms/1000,0,.05);trin(dt);S.tegn(dt,st.ur,Math.min(1,st.fest));
  // bliver det for tungt, skruer spillet selv ned
  if(ms<200&&!TEST){maaler.push(ms);if(maaler.length>=100){maaler.sort((a,b)=>a-b);const m=maaler[60];maaler=[];if(m>23&&trinNed<3){trinNed++;if(trinNed===2)S.spejling(0);stoerrelse()}}}}
async function start(){const b=$('ld').querySelector('b');b.style.width='20%';try{await Promise.race([Promise.all([document.fonts.load('40px Skrift','Bowling'),document.fonts.load('700 40px Tal','123')]),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  const pust=()=>new Promise(r=>setTimeout(r,20));b.style.width='40%';await pust();try{S=Bowl.Hal(cv,{hurtig:st.hurtig})}catch(e){$('ld').innerHTML='<div style="font:700 20px Tal,sans-serif;padding:30px;text-align:center">Spillet kunne ikke starte 3D-grafikken på denne enhed.</div>';return}
  b.style.width='60%';await pust();bygHal();b.style.width='90%';await pust();stoerrelse();menu();kamera(0,true);trin(.016);S.tegn(.016,0,0);b.style.width='100%';$('ld').style.opacity=0;setTimeout(()=>$('ld').remove(),550);if(!TEST)requestAnimationFrame(t=>{sidst=t;loop(t)});window.__klar=true}
window.__bow={st,F,beregn,total,rudeSlut,erSplit,get S(){return S},get W(){return W},Ly,trin,tegn:()=>S.tegn(.016,st.ur,Math.min(1,st.fest)),kast,kastParam,startSpil,tilHal,menu,lukKort,maskine,genStart,sigtEfter,kamera,cpuPlan,nyVerden,klarKast,NIV,K,sigtNyt,ui,hudTegn,stoerrelse};
start();
try{if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('../../sw.js',{scope:'../../'}).catch(()=>{})}catch(e){}
}
