// 7-kabale: skærm, fingre, lyd og statistik. Reglerne ligger i regler.js, tegningerne i kort.js.
{
const $=id=>document.getElementById(id),R=Regler;
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ROLIG=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
const NIV={let:'Let',mellem:'Mellem',svaer:'Svær',frit:'Tilfældig'};
const nu=new Date(),juletid=(nu.getMonth()===11)||(nu.getMonth()===0&&nu.getDate()<7);
let opt=Object.assign({vend:1,niv:'let',bag:'',bord:'groen',stor:false,talon:'h',lyd:true},LS.get('syvkabale.opt',{}));
const gemOpt=()=>LS.set('syvkabale.opt',opt);
const bagNavn=()=>opt.bag||(juletid?'jul':'blaa');

// ---------- Spillet lige nu ----------
let sp=null,S=null,hist=[],tipvej=[],auto=false,laast=false;
const pak=m=>m[0]*1000+(m[1]||0)*20+(m[2]||0),ud=v=>{const a=v/1000|0,r=v%1000;return a===12?[12]:[a,r/20|0,r%20]};
const gem=()=>{if(sp)LS.set('syvkabale.spil',sp)};
const idag=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const liste=(v,n)=>{let p=0;return DELINGER[v][n].split(' ').map(x=>p+=parseInt(x,36))};
function nytSeed(v,n){if(n==='frit')return 1e6+Math.floor(Math.random()*4e9);const l=liste(v,n),br=LS.get('syvkabale.brugt',[]);
  const fri=l.filter(x=>!br.includes(x+v*1e6));const x=(fri.length?fri:l)[Math.floor(Math.random()*(fri.length||l.length))];br.push(x+v*1e6);LS.set('syvkabale.brugt',br.slice(-180));return x}
function dagsSeed(){const [y,m,d]=idag().split('-').map(Number),l=liste(1,'mellem');return l[Math.round(Date.UTC(y,m-1,d)/864e5)*317%l.length]}

// ---------- Statistik pr. spiller (den, der er valgt på forsiden af Spil) ----------
const aktiv=LS.get('spil.aktiv',null),spiller=(LS.get('spil.spillere',[])||[]).find(p=>p.id===aktiv);
const SK='syvkabale.stat.'+(spiller?spiller.id:'0');
let st=Object.assign({spillet:0,vundet:0,raekke:0,bedst:0,niv:{},dag:{}},LS.get(SK,{}));
const gemSt=()=>LS.set(SK,st),nk=()=>sp.dag?'dag':sp.vend+sp.niv;
function talMed(){if(sp.talt)return;sp.talt=1;st.spillet++;const n=st.niv[nk()]=st.niv[nk()]||{s:0,v:0};n.s++;gemSt()}
const tidT=s=>(s>=3600?(s/3600|0)+':'+String((s/60|0)%60).padStart(2,'0'):(s/60|0))+':'+String(s%60).padStart(2,'0');

// ---------- Lyd ----------
let AC=null,BUF=null,raa=null;
const KLIP={laeg0:[0,.222],laeg1:[.252,.24],laeg2:[.522,.265],vend0:[.817,.195],vend1:[1.042,.17],vend2:[1.242,.24],vend3:[1.512,.28],tag0:[1.822,.21],vifte:[2.062,.7],bland:[2.792,1.32],bank:[4.142,.126]};
fetch('lyd/kort.wav').then(r=>r.arrayBuffer()).then(b=>{raa=b;afkod()}).catch(()=>{});
function afkod(){if(!AC||!raa||BUF)return;const b=raa;raa=null;try{const p=AC.decodeAudioData(b,x=>BUF=x,()=>{});if(p&&p.catch)p.catch(()=>{})}catch(e){}}
function lydKlar(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();afkod()}if(AC.state!=='running')AC.resume()}catch(e){}}
function klip(n,v,om){if(!opt.lyd||!AC||!BUF)return;try{const k=KLIP[n],s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF;s.playbackRate.value=.95+Math.random()*.1;g.gain.value=v||.6;s.connect(g).connect(AC.destination);s.start(AC.currentTime+(om||0),k[0],k[1])}catch(e){}}
const rnd=n=>Math.floor(Math.random()*n);
const lydLaeg=v=>klip('laeg'+rnd(3),v),lydVend=(v,o)=>klip('vend'+rnd(4),v,o);
function klokke(f,v,om,d){if(!opt.lyd||!AC)return;try{const t=AC.currentTime+(om||0);[[1,1],[2.76,.28],[5.4,.09]].forEach(([m,a])=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+(d||.9)/Math.sqrt(m));o.connect(g).connect(AC.destination);o.start(t);o.stop(t+(d||.9)+.05)})}catch(e){}}
const SKALA=[523.25,587.33,659.25,698.46,783.99,880,987.77,1046.5,1174.66,1318.5,1396.9,1568,1760];
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

// ---------- Bordet ----------
const bord=$('bord'),K=[],PL=[];
{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),d=x.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){const v=Math.random()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=Math.random()*15}x.putImageData(d,0,0);document.documentElement.style.setProperty('--filt','url('+c.toDataURL()+')')}
for(let i=0;i<13;i++){const e=document.createElement('div');e.className='p';if(i>7&&i<12)e.innerHTML=Kort.farvetegn(i-8,'#fff');if(i===12)e.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.5 2.6v4.2h-4.2"/></svg>';if(i===7)e.style.visibility='hidden';bord.appendChild(e);PL.push(e)}
for(let c=0;c<52;c++){const e=document.createElement('div');e.className='k ned';e.innerHTML='<div class="i"><img class="f" alt=""><img class="b" alt=""></div>';e.dataset.c=c;bord.appendChild(e);K.push({e,i:e.firstChild,f:e.querySelector('.f'),b:e.querySelector('.b'),x:-1,y:-1,z:0,op:false,tm:0,ft:0})}
const uri=s=>'data:image/svg+xml,'+encodeURIComponent(s);
function tegnForsider(){for(let c=0;c<52;c++){const k=K[c];k.f.src=uri(Kort.forside(c,opt.stor));k.f.alt=Kort.NAVN[c%13]+' '+['spar','hjerter','klør','ruder'][c/13|0]}}
function tegnBagsider(){const u=uri(Kort.bagside(bagNavn()));for(const k of K)k.b.src=u}
let G={};
if(window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty('--barw',$('bar').offsetWidth+'px')).observe($('bar'));
function traeflade(){ // planker med årer, tegnet én gang
  if(traeflade.ok)return;traeflade.ok=1;const c=document.createElement('canvas'),n=480;c.width=c.height=n;const x=c.getContext('2d');let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let p=0;p<4;p++){const x0=p*n/4,l=30+r()*8;x.save();x.beginPath();x.rect(x0,0,n/4,n);x.clip();x.fillStyle=`hsl(${25+r()*4},47%,${l}%)`;x.fillRect(x0,0,n/4,n);
    for(let i=0;i<46;i++){const gx=x0+r()*n/4,a=1+Math.floor(r()*2),f=r()*6.28,m=1+r()*4;x.strokeStyle=r()<.55?`rgba(50,22,6,${.06+r()*.16})`:`rgba(255,205,140,${.04+r()*.09})`;x.lineWidth=.6+r()*2;x.beginPath();for(let y=0;y<=n;y+=16)x.lineTo(gx+Math.sin(y/n*6.2832*a+f)*m,y);x.stroke()}
    x.fillStyle='rgba(25,9,0,.6)';x.fillRect(x0,0,1.6,n);x.fillStyle='rgba(255,220,170,.14)';x.fillRect(x0+1.6,0,1.4,n);x.restore()}
  document.documentElement.style.setProperty('--trae','url('+c.toDataURL('image/jpeg',.85)+')')}
function maalOp(){
  const W=innerWidth,H=innerHeight,cs=getComputedStyle($('sikker')),il=parseFloat(cs.paddingLeft)||0,ir=parseFloat(cs.paddingRight)||0,ib=parseFloat(cs.paddingBottom)||0;
  const bred=W>H*1.15;document.body.classList.toggle('bred',bred);
  const top=$('top').offsetHeight+4,bund=bred?H-ib-8:H-$('bar').offsetHeight-4,h=bund-top,F=1.45;let cw,ch,g,X=[],pos=[];
  const hoej=opt.talon==='h';
  if(!bred){const w=W-12-il-ir;g=Math.max(4,Math.min(16,w*.0125));cw=Math.floor(Math.min((w-6*g)/7,h/4.2/F,150));ch=Math.round(cw*F);const x0=il+(W-il-ir-7*cw-6*g)/2;
    for(let i=0;i<7;i++)X.push(Math.round(x0+i*(cw+g)));const y2=top+ch+Math.round(Math.max(10,ch*.15));
    for(let i=0;i<7;i++)pos[i]=[X[i],y2];for(let i=0;i<4;i++)pos[8+i]=[X[hoej?i:3+i],top];pos[12]=[X[hoej?6:0],top];pos[7]=[X[hoej?5:1],top];
  }else{const w=W-20-il-ir;g=Math.max(6,Math.min(16,w*.009));ch=Math.min(h/3.05,1.45*150);cw=Math.floor(Math.min(ch/F,(w-9*g)/10.8));ch=Math.round(cw*F);const s=Math.round(cw*.4),tot=10*cw+7*g+2*s;let x=Math.round(il+(W-il-ir-tot)/2);
    const grund=()=>{for(let i=0;i<4;i++)pos[8+i]=[x+(i&1)*(cw+g),top+(i>>1)*(ch+g)];x+=2*cw+g+s};const talon=()=>{pos[12]=[x,top];pos[7]=[x,top+ch+g];x+=cw+s};
    hoej?grund():talon();for(let i=0;i<7;i++){pos[i]=[x,top];x+=cw+g}x+=s-g;hoej?talon():grund()}
  G={W,H,cw,ch,g,pos:pos.map(p=>[Math.round(p[0]),Math.round(p[1])]),bred,hoej,bund,fd:Math.max(5,Math.round(ch*.12)),fu:Math.round(ch*(bred?.27:.33)),fw:Math.round(bred?ch*.27:cw*.42)};
  for(let i=0;i<13;i++){const e=PL[i];e.style.width=cw+'px';e.style.height=ch+'px';e.style.transform=`translate(${G.pos[i][0]}px,${G.pos[i][1]}px)`}
  for(const k of K){k.e.style.width=cw+'px';k.e.style.height=ch+'px'}
}
// Hvor ligger hvert kort? [x, y, lag, åben, flad, skjul]
function steder(){
  const m=new Map(),n=S.s.length,[tx,ty]=G.pos[12];
  S.s.forEach((c,i)=>{const l=i/6|0;m.set(c,[tx-l,ty-l,i+1,false,i<n-1&&i%6>0,i<n-2&&i%6>0])});
  const [wx,wy]=G.pos[7],w=S.w.length;S.w.forEach((c,i)=>{const f=Math.max(0,i-Math.max(0,w-3)),v=Math.min(w,3)-1;m.set(c,[wx+(G.bred?0:(G.hoej?(f-v)*G.fw:f*G.fw)),wy+(G.bred?f*G.fw:0),40+i,true,i<w-3,i<w-4])});
  for(let f=0;f<4;f++)for(let r=0;r<S.f[f];r++)m.set(f*13+r,[...G.pos[8+f],70+r,true,r<S.f[f]-1,r<S.f[f]-2]);
  for(let a=0;a<7;a++){const t=S.t[a],d=S.d[a];let fd=G.fd,fu=G.fu;const fri=G.bund-G.pos[a][1]-G.ch,br=d*fd+Math.max(0,t.length-1-d)*fu;if(br>fri){const s=fri/br;fd=Math.max(3,fd*s);fu=(fri-d*fd)/Math.max(1,t.length-1-d)}
    let y=G.pos[a][1];t.forEach((c,i)=>{m.set(c,[G.pos[a][0],Math.round(y),100+a*20+i,i>=d,false,false]);y+=i<d?fd:fu})}
  return m}
function vis(k,op){k.e.classList.toggle('ned',!op)}
function vend(k,op,vent){if(k.op===op)return;k.op=op;clearTimeout(k.ft);if(ROLIG||document.hidden){vis(k,op);return}
  k.ft=setTimeout(()=>{k.i.style.transition='transform .1s ease-in';k.i.style.transform='scaleX(.02)';k.ft=setTimeout(()=>{vis(k,op);k.i.style.transition='transform .13s ease-out';k.i.style.transform='';k.ft=setTimeout(()=>{k.i.style.transition=''},140)},100)},vent||0)}
function straks(k,op){clearTimeout(k.ft);k.op=op;vis(k,op);k.i.style.transition='';k.i.style.transform=''}
function tegn(o={}){ // o: ms, vent(c)→ms, lag(c)→z, straks
  const ms=o.straks||ROLIG?0:(o.ms||230);
  for(const [c,[x,y,z,op,flad,skjul]] of steder()){const k=K[c],e=k.e,ve=o.vent?o.vent(c):0;const flyt=k.x!==x||k.y!==y||k.loeft;k.z=z;
    e.classList.remove('loeft');k.loeft=false;
    const hvil=()=>{e.style.zIndex=z;e.classList.toggle('flad',flad);e.style.visibility=skjul?'hidden':''};
    if(flyt){clearTimeout(k.tm);k.tm=0;k.x=x;k.y=y;e.style.visibility='';e.style.transition=ms?`transform ${ms}ms cubic-bezier(.2,.75,.3,1) ${ve}ms`:'none';e.style.transform=`translate(${x}px,${y}px)`;
      if(ms){e.classList.remove('flad');e.style.zIndex=o.lag?o.lag(c):1000+z;k.tm=setTimeout(()=>{k.tm=0;hvil()},ms+ve)}else hvil()}
    else if(!k.tm)hvil();
    if(o.straks)straks(k,op);else vend(k,op,ve+(flyt?ms*.15:0))}
  hoved()}
function hoved(){$('info').textContent=sp?tidT(sp.tid)+' · '+sp.m.length+' træk':'';$('fort').disabled=!sp||!sp.m.length||auto||!!sp.vundet;
  const f=sp&&!sp.vundet&&!auto&&R.faerdig(S);$('op').hidden=!f;$('tip').hidden=!!f;$('tip').disabled=!sp||auto||!!sp.vundet}

// ---------- Træk ----------
function udfoer(a,b,n,o){
  if(!S||sp.vundet||!R.lovlig(S,a,b,n))return false;fjernTip();besked();
  if(tipvej.length&&pak(tipvej[0])===pak([a,b,n]))tipvej.shift();else tipvej=[];
  hist.push(R.kopi(S));const nyRunde=a===12&&!S.s.length;const c=a<12?R.kort(S,a,n)[0]:-1;const vendt=R.flyt(S,a,b,n);
  sp.m.push(pak([a,b,n]));talMed();gem();
  if(a===12){if(nyRunde)klip('vifte',.4);else for(let i=0;i<Math.min(3,sp.vend);i++)lydVend(.5,i*.07)}
  else if(b>7){lydLaeg(.5);klokke(SKALA[R.V(c)],.05);buzz(8)}else{lydLaeg(.65);buzz(5)}
  if(vendt)lydVend(.35,.12);
  const nye=a===12&&!nyRunde?S.w.slice(-sp.vend):[];
  tegn(Object.assign({ms:nyRunde?200:230,vent:nye.length>1?x=>Math.max(0,nye.indexOf(x))*60:null},o||{}));
  if(R.vundet(S))sejr();else tjekLaast();return true}
let ltm=0;function tjekLaast(){clearTimeout(ltm);laast=false;if(auto)return;ltm=setTimeout(()=>{if(!sp||sp.vundet||auto||traek)return;if(S.s.length&&!S.om)return;const t=R.tip(S);
  if(!t.vej.length&&!t.afbrudt){laast=true;gaaIStaa('Der er ikke flere træk, der fører nogen vegne.')}},650)}
function gaaIStaa(t){besked(`${t}<div class="r"><button class="lille" data-g="fort">Fortryd</button><button class="lille" data-g="igen">Forfra</button><button class="stor" data-g="nyt">Nyt spil</button></div>`)}
function besked(h,ms){const b=$('besked');clearTimeout(besked.t);if(!h){b.style.display='none';return}b.innerHTML=h;b.style.display='block';if(ms)besked.t=setTimeout(()=>b.style.display='none',ms)}
$('besked').onclick=e=>{const g=e.target.dataset.g;if(g==='fort')fortryd();if(g==='igen')forfra();if(g==='nyt')menuNyt()};
function fortryd(){if(!hist.length||auto||sp.vundet)return;fjernTip();besked();tipvej=[];S=hist.pop();sp.m.pop();gem();klip('tag0',.45);tegn({ms:200});tjekLaast()}
function visTip(){if(!sp||auto||sp.vundet)return;lydKlar();fjernTip();if(!tipvej.length||!R.lovlig(S,...tipvej[0])){const t=R.tip(S);tipvej=t.vej.slice();if(!tipvej.length){gaaIStaa(t.afbrudt?'Jeg kan ikke finde et godt træk.':'Der er ikke flere træk, der fører nogen vegne.');return}}
  const [a,b,n]=tipvej[0];klip('bank',.3);if(a===12){if(S.s.length)K[S.s[S.s.length-1]].e.classList.add('tip');else PL[12].classList.add('tip')}
  else{for(const c of R.kort(S,a,n))K[c].e.classList.add('tip');const oe=oeverst(b);(oe>=0?K[oe].e:PL[b]).classList.add('tip')}
  visTip.t=setTimeout(fjernTip,2400)}
function fjernTip(){clearTimeout(visTip.t);document.querySelectorAll('.tip').forEach(e=>e.classList.remove('tip'))}
const oeverst=b=>b<7?(S.t[b].length?S.t[b][S.t[b].length-1]:-1):b===7?(S.w.length?S.w[S.w.length-1]:-1):b<12?(S.f[b-8]?(b-8)*13+S.f[b-8]-1:-1):-1;
function laegOp(){const f=R.faerdig(S);if(!f||auto)return;lydKlar();auto=true;hoved();let i=0;const naeste=()=>{if(i>=f.length||!auto){auto=false;hoved();return}const m=f[i++];if(i>=f.length)auto=false;udfoer(m[0],m[1],m[2],{ms:m[0]===12?90:200});setTimeout(naeste,m[0]===12?60:85)};naeste()}

// ---------- Fingre og mus ----------
const hvor=c=>{if(S.w.includes(c))return[7,1];if(S.s.includes(c))return[12];for(let a=0;a<7;a++){const j=S.t[a].indexOf(c);if(j>=0)return j<S.d[a]?null:[a,S.t[a].length-j]}const f=R.F(c);return R.V(c)===S.f[f]-1?[8+f,1]:null};
let ptr=null,traek=null;
const iTalon=(x,y)=>{const [a,b]=G.pos[12];return x>=a-G.g-4&&x<=a+G.cw+G.g+4&&y>=b-10&&y<=b+G.ch+8};
// Hvilket kort er ramt? Går efter, hvor kortene skal ligge, så hurtige tryk også rammer, mens de er på vej
function ramt(x,y){const i=(c,m)=>{const k=K[c];return x>=k.x-m&&x<=k.x+G.cw+m&&y>=k.y-3&&y<=k.y+G.ch+6},w=S.w.length;
  for(let j=w-1;j>=Math.max(0,w-3);j--)if(i(S.w[j],3))return S.w[w-1];
  for(let f=0;f<4;f++)if(S.f[f]&&i(f*13+S.f[f]-1,G.g/2))return f*13+S.f[f]-1;
  for(let a=0;a<7;a++)for(let j=S.t[a].length-1;j>=0;j--)if(i(S.t[a][j],G.g/2))return S.t[a][j];return -1}
bord.addEventListener('pointerdown',e=>{lydKlar();if(e.button>0||ptr||auto||!sp||sp.vundet)return;const x=e.clientX,y=e.clientY;let h=null;
  if(iTalon(x,y))h=[12];else{const c=ramt(x,y);if(c>=0)h=hvor(c)}
  if(!h)return;ptr={id:e.pointerId,x,y,h,mus:e.pointerType==='mouse'};try{bord.setPointerCapture(e.pointerId)}catch(_){}});
bord.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!==ptr.id)return;const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;
  if(!traek){if(ptr.h[0]===12||Math.hypot(dx,dy)<(ptr.mus?4:8))return;const [a,n]=ptr.h,ks=R.kort(S,a,n);fjernTip();
    traek={a,n,ks,maal:[],x0:ks.map(c=>K[c].x),y0:ks.map(c=>K[c].y)};for(let b=0;b<12;b++)if(R.lovlig(S,a,b,n))traek.maal.push(b);
    ks.forEach((c,i)=>{const k=K[c];clearTimeout(k.tm);k.tm=0;k.loeft=true;k.e.style.transition='none';k.e.style.zIndex=3000+i;k.e.classList.add('loeft');k.e.classList.remove('flad')});
    if(a===7&&S.w.length>1)K[S.w[S.w.length-2]].e.style.visibility='';if(a>7&&S.f[a-8]>1)K[ks[0]-1].e.style.visibility='';
    for(const b of traek.maal){const o=oeverst(b);(o>=0?K[o].e:PL[b]).classList.add('maal')}klip('tag0',.4)}
  traek.dx=dx;traek.dy=dy;if(!traek.raf)traek.raf=requestAnimationFrame(()=>{if(!traek)return;traek.raf=0;traek.ks.forEach((c,i)=>K[c].e.style.transform=`translate(${traek.x0[i]+traek.dx}px,${traek.y0[i]+traek.dy}px)`)})});
function slip(e,afbryd){if(!ptr||e.pointerId!==ptr.id)return;const p=ptr;ptr=null;
  document.querySelectorAll('.maal').forEach(x=>x.classList.remove('maal'));
  if(traek){const t=traek;traek=null;cancelAnimationFrame(t.raf);let bedst=-1,ba=0;
    if(!afbryd){const x=t.x0[0]+(t.dx||0),y=t.y0[0]+(t.dy||0);for(const b of t.maal){const [bx,by]=G.pos[b],o=oeverst(b),yb=b<7&&o>=0?K[o].y+G.ch:by+G.ch;
      const ox=Math.min(x+G.cw,bx+G.cw+G.g/2)-Math.max(x,bx-G.g/2),oy=Math.min(y+G.ch,yb+G.ch*.6)-Math.max(y,by-G.ch*.2);if(ox>G.cw*.12&&oy>0){const v=ox*Math.min(oy,G.ch);if(v>ba){ba=v;bedst=b}}}}
    if(bedst<0||!udfoer(t.a,bedst,t.n,{ms:130})){if(!afbryd)klip('laeg1',.35);tegn({ms:200})}return}
  if(afbryd)return;const [a,n]=p.h;if(a===12){if(!udfoer(12))ryst(PL[12]);return}
  const b=R.maal(S,a,n);if(b<0||!udfoer(a,b,n)){for(const c of R.kort(S,a,n))ryst(K[c].i);klip('bank',.4);buzz(20)}}
bord.addEventListener('pointerup',e=>slip(e));bord.addEventListener('pointercancel',e=>slip(e,true));
bord.addEventListener('contextmenu',e=>e.preventDefault());bord.addEventListener('dragstart',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault());
function ryst(e){if(e.animate&&!ROLIG){const t=e.classList.contains('p')?e.style.transform+' ':'';e.animate([0,-5,5,-3,3,0].map(x=>({transform:`${t}translateX(${x}px)`})),{duration:260})}}
addEventListener('keydown',e=>{if($('ov').classList.contains('paa')){if(e.key==='Escape'&&luk.ok)luk();return}if(e.ctrlKey||e.metaKey||e.altKey){if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();fortryd()}return}
  if(e.target.closest&&e.target.closest('button,a')&&(e.key===' '||e.key==='Enter'))return;if(e.key===' '){e.preventDefault();lydKlar();if(!auto)udfoer(12)}else if(e.key==='z'||e.key==='Backspace')fortryd();else if(e.key==='h')visTip()});

// ---------- Nyt spil ----------
function del(ny){ // ny: {seed,vend,niv,dag}
  if(sp&&sp.talt&&!sp.vundet&&sp.seed!==ny.seed){st.raekke=0;gemSt()}
  stopSejr();besked();fjernTip();clearTimeout(ltm);auto=false;tipvej=[];hist=[];
  sp=Object.assign({m:[],tid:0},ny);S=R.del(sp.seed,sp.vend);gem();luk();maalOp();
  const [tx,ty]=G.pos[12];const raek=[];for(let r=0;r<7;r++)for(let a=r;a<7;a++)raek.push(S.t[a][r]);
  const nr=new Map(raek.map((c,i)=>[c,i]));
  for(let c=0;c<52;c++){const k=K[c];clearTimeout(k.tm);k.tm=0;straks(k,false);k.x=tx;k.y=ty;k.e.style.transition='none';k.e.style.transform=`translate(${tx}px,${ty}px)`;k.e.style.visibility='';k.e.style.zIndex=nr.has(c)?2000-nr.get(c):1;k.e.classList.toggle('flad',nr.has(c)?nr.get(c)<27:true)}
  void bord.offsetWidth;klip('bland',.45);const st0=ROLIG?0:350;for(let i=0;i<28;i+=3)lydVend(.22,st0/1000+i*.034);
  tegn({ms:300,vent:c=>nr.has(c)?st0+nr.get(c)*34:0,lag:c=>nr.has(c)?2000-nr.get(c):1})}
function nytSpil(){del({seed:nytSeed(opt.vend,opt.niv),vend:opt.vend,niv:opt.niv})}
function forfra(){del({seed:sp.seed,vend:sp.vend,niv:sp.niv,dag:sp.dag,talt:sp.vundet?0:sp.talt})}

// ---------- Sejr ----------
let sj=null;
function stopSejr(){if(sj){cancelAnimationFrame(sj.r);clearTimeout(sj.t);sj=null}$('sejr').style.display='none'}
function sejr(){
  sp.vundet=1;auto=false;clearTimeout(ltm);besked();const n=st.niv[nk()]=st.niv[nk()]||{s:0,v:0};const rek=[];
  st.vundet++;st.raekke++;st.bedst=Math.max(st.bedst,st.raekke);n.v++;
  if(!n.tid||sp.tid<n.tid){if(n.tid)rek.push('Ny bedste tid!');n.tid=sp.tid}if(!n.trk||sp.m.length<n.trk){if(n.trk)rek.push('Færrest træk nogensinde!');n.trk=sp.m.length}
  if(sp.dag&&st.dag.sidst!==sp.dag){const g=new Date(sp.dag+'T12:00');g.setDate(g.getDate()-1);const ig=g.getFullYear()+'-'+String(g.getMonth()+1).padStart(2,'0')+'-'+String(g.getDate()).padStart(2,'0');st.dag={sidst:sp.dag,tid:sp.tid,trk:sp.m.length,raekke:st.dag.sidst===ig?(st.dag.raekke||0)+1:1}}
  gemSt();gem();hoved();[0,2,4,7,4,7,9,11].forEach((s,i)=>klokke(SKALA[s],.07,.25+i*.13,1.3));[0,2,4,7].forEach(s=>klokke(SKALA[s]*(s<3?1:1),.06,1.45,2.4));buzz([30,60,30,60,60]);
  const vaert=sp;if(!ROLIG)setTimeout(()=>{if(sp===vaert)regn()},480);
  sj=sj||{};sj.t=setTimeout(()=>{if(sp===vaert)visSejr(rek)},ROLIG?600:4200)}
function regn(){ // kortene hopper ned over bordet
  const cv=$('sejr'),pr=Math.min(2,devicePixelRatio||1),x=cv.getContext('2d');cv.width=G.W*pr;cv.height=G.H*pr;cv.style.width=G.W+'px';cv.style.height=G.H+'px';cv.style.display='block';x.setTransform(pr,0,0,pr,0,0);
  const kt=[];let naest=0,sidst=0,t0=performance.now();sj=Object.assign(sj||{},{});const mig=sj;const raek=[];for(let r=12;r>=0;r--)for(let f=0;f<4;f++)raek.push(f*13+r);
  const skridt=G.H/900;const trin=t=>{if(sj!==mig)return;const n=Math.min(4,Math.max(1,Math.round((t-t0)/16.7)));t0=t;
    if(naest<52&&t-sidst>190){sidst=t;const c=raek[naest++],k=K[c],[px,py]=G.pos[8+R.F(c)];const o=document.createElement('canvas');o.width=G.cw*pr;o.height=G.ch*pr;try{o.getContext('2d').drawImage(k.f,0,0,o.width,o.height)}catch(e){}
      k.e.style.visibility='hidden';if(R.V(c)>0)K[c-1].e.style.visibility='';if(R.V(c)>1)K[c-2].e.style.visibility='';let vx=(1.6+Math.random()*4.4)*skridt;if(px>G.W/2?Math.random()<.8:Math.random()<.2)vx=-vx;kt.push({o,x:px,y:py,vx,vy:(-Math.random()*5-1)*skridt})}
    for(let s=0;s<n;s++)for(const q of kt){q.vy+=.42*skridt;q.x+=q.vx;q.y+=q.vy;if(q.y>G.H-G.ch){q.y=G.H-G.ch;q.vy*=-.8}x.drawImage(q.o,q.x,q.y,G.cw,G.ch)}
    for(let i=kt.length;i--;)if(kt[i].x<-G.cw||kt[i].x>G.W)kt.splice(i,1);
    if(kt.length||naest<52)mig.r=requestAnimationFrame(trin)};mig.r=requestAnimationFrame(trin)}

// ---------- Vinduer ----------
function aabn(h,ok){$('ovb').innerHTML=(ok?'<button class="luk" data-luk aria-label="Luk">✕</button>':'')+h;$('ov').classList.add('paa');$('ovb').scrollTop=0;luk.ok=ok}
function luk(){$('ov').classList.remove('paa')}
$('ov').addEventListener('click',e=>{if((e.target===$('ov')&&luk.ok)||e.target.closest('[data-luk]')){luk();if(sp&&!sp.vundet)tjekLaast()}});
const valg=(k,v,t)=>`<button class="v${opt[k]===v?' paa':''}" data-k="${k}" data-v="${esc(JSON.stringify(v))}">${t}</button>`;
function bindValg(efter){$('ovb').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{lydKlar();opt[b.dataset.k]=JSON.parse(b.dataset.v);gemOpt();klip('bank',.35);efter(b.dataset.k)})}
const igang=()=>sp&&!sp.vundet&&sp.m.length>0;
function menuNyt(){
  const nt={let:'Går altid op, og der er mange veje.',mellem:'Går altid op, men man skal tænke sig om.',svaer:'Går op, men der er kun få veje, der holder.',frit:'Blandet helt frit. Det er ikke sikkert, den kan gå op.'}[opt.niv];const loest=st.dag.sidst===idag();
  const dato=new Date().toLocaleDateString('da-DK',{day:'numeric',month:'long'});
  aabn(`<h2>7-kabale</h2><h3>Vend fra bunken</h3><div class="r">${valg('vend',1,'1 kort')}${valg('vend',3,'3 kort')}</div><h3>Sværhed</h3><div class="r">${valg('niv','let','Let')}${valg('niv','mellem','Mellem')}${valg('niv','svaer','Svær')}</div><div class="r" style="margin-top:7px">${valg('niv','frit','Tilfældig')}</div><p>${nt}</p>
<button class="stor" id="go">Del kort ud</button><button class="lille" id="dag">Dagens kabale · ${esc(dato)}${loest?' ✓':''}</button>${igang()?'<button class="lille" id="forf">Prøv de samme kort forfra</button>':''}
<details><summary>Sådan spiller du</summary><p>Læg alle kort op i de fire grundbunker, fra es til konge i samme farve.</p><p>I de syv søjler lægges kortene nedad, skiftevis rødt og sort. Kun en konge må ligge på en tom plads.</p><p>Tryk på et kort, så finder det selv den bedste plads, eller træk det derhen, hvor du vil have det. Tryk på bunken for at vende. Du må gå bunken igennem, så mange gange du vil.</p></details>`,!!sp&&!sp.vundet);
  bindValg(menuNyt);$('go').onclick=()=>{lydKlar();nytSpil()};$('dag').onclick=()=>{lydKlar();del({seed:dagsSeed(),vend:1,niv:'mellem',dag:idag()})};if($('forf'))$('forf').onclick=()=>{lydKlar();forfra()}}
const BORDE={groen:['Grøn','#2c8a5f','#0f4a35'],blaa:['Blå','#3575b5','#12305c'],vin:['Vinrød','#9a3550','#46121f'],nat:['Nat','#444b82','#14162f'],trae:['Træ','#a8703f','#5a3216']};
function menuInd(){
  aabn(`<h2>Indstillinger</h2><h3>Kortenes bagside</h3><div class="bagv">${Object.keys(Kort.BAG).map(b=>`<button class="${bagNavn()===b?'paa':''}" data-k="bag" data-v="${esc(JSON.stringify(b))}" aria-label="${Kort.BAG[b].navn}"><img alt="" src="${esc(uri(Kort.bagside(b)))}"></button>`).join('')}</div>
<h3>Bord</h3><div class="borde">${Object.entries(BORDE).map(([k,v])=>`<button class="${opt.bord===k?'paa':''}" data-k="bord" data-v="${esc(JSON.stringify(k))}" aria-label="${v[0]}" style="background:radial-gradient(circle at 50% 30%,${v[1]},${v[2]})"></button>`).join('')}</div>
<h3>Kort</h3><div class="r">${valg('stor',false,'Med billeder')}${valg('stor',true,'Store tal')}</div><h3>Bunken ligger</h3><div class="r">${valg('talon','v','Til venstre')}${valg('talon','h','Til højre')}</div><h3>Lyd</h3><div class="r">${valg('lyd',true,'Til')}${valg('lyd',false,'Fra')}</div>`,true);
  bindValg(k=>{const y=$('ovb').scrollTop;brugOpt(k);menuInd();$('ovb').scrollTop=y})}
function brugOpt(k){if(opt.bord==='trae')traeflade();document.documentElement.dataset.bord=opt.bord;document.querySelector('meta[name=theme-color]').content=BORDE[opt.bord][2];if(!k||k==='stor')tegnForsider();if(!k||k==='bag')tegnBagsider();if(k==='talon'){maalOp();if(S&&!sp.vundet)tegn({straks:true})}}
function menuStat(){const pc=st.spillet?Math.round(st.vundet/st.spillet*100):0,r=[];
  for(const v of [1,3])for(const n in NIV){const q=st.niv[v+n];if(q)r.push([NIV[n]+', '+v+' kort',q])}if(st.niv.dag)r.push(['Dagens kabale',st.niv.dag]);
  aabn(`<h2>${spiller?esc(spiller.navn):'Statistik'}</h2><div class="tal"><div><b>${st.vundet}</b>vundet</div><div><b>${st.spillet}</b>spillet</div><div><b>${pc} %</b>gik op</div><div><b>${st.raekke}</b>sejre i træk</div><div><b>${st.bedst}</b>rekord i træk</div><div><b>${st.dag.raekke&&(st.dag.sidst===idag()||st.dag.sidst===igaar())?st.dag.raekke:0}</b>dage i træk</div></div>
${r.length?`<table><tr><th></th><th>Vundet</th><th>Bedste tid</th><th>Færrest træk</th></tr>${r.map(([t,q])=>`<tr><td>${t}</td><td>${q.v} af ${q.s}</td><td>${q.tid?tidT(q.tid):'–'}</td><td>${q.trk||'–'}</td></tr>`).join('')}</table>`:'<p>Her kommer dine tal, når du har lagt den første kabale.</p>'}${spiller?'':'<p>Vælg på forsiden af Spil, hvem der spiller, så får I hver jeres tal.</p>'}`,true)}
function igaar(){const d=new Date();d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function visSejr(rek){aabn(`<h2 style="margin-right:0;text-align:center">${sp.dag?'Dagens kabale gik op!':'Den gik op!'}</h2><div class="tal"><div><b>${tidT(sp.tid)}</b>tid</div><div><b>${sp.m.length}</b>træk</div><div><b>${st.raekke}</b>${st.raekke===1?'sejr':'sejre'} i træk</div></div>${rek.map(r=>`<p class="rek">★ ${r}</p>`).join('')}<button class="stor" id="go">Nyt spil</button><button class="lille" id="skift">Skift sværhed</button>`,false);$('go').onclick=()=>{lydKlar();nytSpil()};$('skift').onclick=menuNyt}
$('fort').onclick=()=>{lydKlar();fortryd()};$('tip').onclick=visTip;$('op').onclick=laegOp;$('nyt').onclick=()=>{lydKlar();menuNyt()};$('ind').onclick=()=>{lydKlar();menuInd()};$('stat').onclick=()=>{lydKlar();menuStat()};

setInterval(()=>{if(sp&&!sp.vundet&&sp.m.length&&!document.hidden&&!$('ov').classList.contains('paa')){sp.tid++;$('info').textContent=tidT(sp.tid)+' · '+sp.m.length+' træk';if(sp.tid%5===0)gem()}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)gem();else if(AC&&AC.state!=='running')AC.resume().catch(()=>{})});addEventListener('pagehide',gem);
let rt=0;const nyStr=()=>{maalOp();if(S&&!sp.vundet)tegn({straks:true})};addEventListener('resize',()=>{nyStr();clearTimeout(rt);rt=setTimeout(nyStr,250)});

// ---------- Start ----------
brugOpt();maalOp();
{const g=LS.get('syvkabale.spil',null);if(g&&g.m&&!g.vundet&&g.m.length){try{S=R.del(g.seed,g.vend);for(const v of g.m){const m=ud(v);if(!R.lovlig(S,...m))throw 0;hist.push(R.kopi(S));R.flyt(S,...m)}sp=g}catch(e){S=null;sp=null;hist=[]}}
  if(sp){tegn({straks:true});tjekLaast()}else{for(const k of K)k.e.style.visibility='hidden';hoved();menuNyt()}}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(S)nyStr()});
try{if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('../../sw.js',{scope:'../../'}).catch(()=>{})}catch(e){}
window.__kab={get S(){return S},get sp(){return sp},get G(){return G},get st(){return st},K,del,udfoer,visTip,laegOp,fortryd,hvor,get auto(){return auto},get laast(){return laast}};
}
