/* Falsk Høne – selve spillet: roller, computerhøns, rådslagning, skærm */
(function(G){
'use strict';
const {U,lerp,clamp,glat,PI,TAU}=G.Tx,V=G.Verden,H=G.Hoens,Gr=G.Grafik,Ly=G.Lyd,Mini=G.Mini,V3=T.Vector3;
const $=i=>document.getElementById(i),R=Math.random,vaelg=a=>a[Math.floor(R()*a.length)],bland=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},af=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('falsk_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('falsk_'+k,JSON.stringify(v))}catch(e){}}};
const NORMAL=Object.keys(V.STED).filter(k=>!V.STED[k].alarm);
const valg=Object.assign({rolle:'tilf',raeve:1,niv:1,far:0,hat:1,grafik:'flot',lyd:true},LS.get('valg',{}));
let jegNavn='Henriette';try{const a=JSON.parse(localStorage.getItem('spil.aktiv')||'null'),p=JSON.parse(localStorage.getItem('spil.spillere')||'[]').find(q=>q.id===a);if(p)jegNavn=p.navn.slice(0,12)}catch(e){}if(valg.navn)jegNavn=valg.navn;
const NIV=[{n:'Let',cd:34,hale:7,saa:.55,set:9.5,drill:62},{n:'Mellem',cd:26,hale:4.5,saa:.4,set:8.5,drill:48},{n:'Svær',cd:20,hale:2.2,saa:.25,set:7.6,drill:38}];
const S={fase:'load',hs:[],bunker:[],t:0,nat:0};G.S=S;

/* ================= FORHINDRINGER OG VEJE ================= */
const CX=-36,CZ=-29,GC=.5,GW=144,GH=114;let NET=null;const SP=new Map();
function klargKol(){V.KOL.forEach((k,i)=>{const a=k.b?[k.x0,k.z0,k.x1,k.z1]:[k.x-k.r,k.z-k.r,k.x+k.r,k.z+k.r];for(let x=Math.floor((a[0]-.6)/2);x<=Math.floor((a[2]+.6)/2);x++)for(let z=Math.floor((a[1]-.6)/2);z<=Math.floor((a[3]+.6)/2);z++){const q=x*1000+z;if(!SP.has(q))SP.set(q,[]);SP.get(q).push(k)}});
  NET=new Uint8Array(GW*GH);for(let z=0;z<GH;z++)for(let x=0;x<GW;x++){const p={x:CX+(x+.5)*GC,z:CZ+(z+.5)*GC};NET[z*GW+x]=(Math.abs(p.x)>35||p.z<-28||p.z>27||ramt(p,.46))?1:0}}
function ramt(p,r){for(const k of SP.get(Math.floor(p.x/2)*1000+Math.floor(p.z/2))||[]){if(k.b){const dx=p.x-clamp(p.x,k.x0,k.x1),dz=p.z-clamp(p.z,k.z0,k.z1);if(dx*dx+dz*dz<r*r)return true}else{const dx=p.x-k.x,dz=p.z-k.z;if(dx*dx+dz*dz<(r+k.r)*(r+k.r))return true}}return false}
function skub(p,r){for(let i=0;i<2;i++)for(const k of SP.get(Math.floor(p.x/2)*1000+Math.floor(p.z/2))||[]){if(k.b){const cx=clamp(p.x,k.x0,k.x1),cz=clamp(p.z,k.z0,k.z1);let dx=p.x-cx,dz=p.z-cz;const d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-4){p.x=cx+dx/d*r;p.z=cz+dz/d*r}else{const a=[p.x-k.x0,k.x1-p.x,p.z-k.z0,k.z1-p.z],m=a.indexOf(Math.min(...a));if(m===0)p.x=k.x0-r;else if(m===1)p.x=k.x1+r;else if(m===2)p.z=k.z0-r;else p.z=k.z1+r}}else{const dx=p.x-k.x,dz=p.z-k.z,d=Math.hypot(dx,dz)||1e-4,m=r+k.r;if(d<m){p.x=k.x+dx/d*m;p.z=k.z+dz/d*m}}}p.x=clamp(p.x,-35,35);p.z=clamp(p.z,-28,27)}
const celle=(x,z)=>[clamp(Math.floor((x-CX)/GC),0,GW-1),clamp(Math.floor((z-CZ)/GC),0,GH-1)];
function fricelle(x,z){let[a,b]=celle(x,z);if(!NET[b*GW+a])return[a,b];for(let r=1;r<9;r++){let be=null,bd=1e9;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const q=a+i,w=b+j;if(q<0||w<0||q>=GW||w>=GH||NET[w*GW+q])continue;const d=i*i+j*j;if(d<bd){bd=d;be=[q,w]}}if(be)return be}return[a,b]}
const gS=new Float32Array(GW*GH),gF=new Int32Array(GW*GH),gM=new Int32Array(GW*GH);let gN=0;
function vej(ax,az,bx,bz){const[a,b]=fricelle(ax,az),[c,d]=fricelle(bx,bz),st=b*GW+a,ma=d*GW+c;gN++;const hp=[[0,st]];gS[st]=0;gF[st]=-1;gM[st]=gN;const h=(i)=>{const x=Math.abs(i%GW-c),y=Math.abs(Math.floor(i/GW)-d);return Math.max(x,y)+.414*Math.min(x,y)};
  const op=e=>{hp.push(e);let i=hp.length-1;while(i>0){const p=i-1>>1;if(hp[p][0]<=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}},ned=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let i=0;for(;;){let m=i;const q=2*i+1;if(q<hp.length&&hp[q][0]<hp[m][0])m=q;if(q+1<hp.length&&hp[q+1][0]<hp[m][0])m=q+1;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m}}return r};let ok=false;
  while(hp.length){const[f,i]=ned();if(i===ma){ok=true;break}if(f>gS[i]+h(i)+.01)continue;const x=i%GW,y=Math.floor(i/GW);for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=GW||Y>=GH)continue;const j=Y*GW+X;if(NET[j])continue;if(dx&&dy&&(NET[y*GW+X]||NET[Y*GW+x]))continue;const g=gS[i]+(dx&&dy?1.414:1);if(gM[j]!==gN||g<gS[j]-1e-4){gM[j]=gN;gS[j]=g;gF[j]=i;op([g+h(j),j])}}}
  if(!ok)return[];const P=[];for(let i=ma;i>=0;i=gF[i])P.push({x:CX+(i%GW+.5)*GC,z:CZ+(Math.floor(i/GW)+.5)*GC});P.reverse();
  const ud=[];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+26);while(j>i+1&&!lige(P[i],P[j]))j--;ud.push(P[j]);i=j}return ud}
function lige(a,b){const d=af(a,b),n=Math.ceil(d/.24);for(let i=0;i<=n;i++){const[x,z]=celle(lerp(a.x,b.x,i/n),lerp(a.z,b.z,i/n));if(NET[z*GW+x])return false}return true}

/* ================= START ================= */
const cv=$('c');let ugle,fjer,spor,mark,pil,raev,aegGeo;
const hurtig=()=>valg.grafik==='hurtig';
function init(){
  G.Tx.byg();const lav=hurtig();Gr.start(cv,{msaa:lav?0:4,skygge:lav?1024:2048,kval:lav?.62:1});V.byg(Gr.sc);klargKol();
  fjer=H.Fjerregn(Gr.sc);spor=H.Spor(Gr.sc);ugle=H.Ugle();ugle.g.visible=false;Gr.sc.add(ugle.g);
  /* svævende guldæg over opgaverne og en pil i sneen */
  {const g=new T.SphereGeometry(.24,20,16);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>0)p.setY(i,y*1.35)}g.computeVertexNormals();aegGeo=g;const m=G.Tx.mat({color:'#ffc23c',metalness:.55,roughness:.22,emissive:'#c07a10',emissiveIntensity:1.1});mark=V.STED;for(const k in V.STED){const o=new T.Mesh(g,V.STED[k].alarm?G.Tx.mat({color:'#ff6a4a',emissive:'#ff3a1a',emissiveIntensity:1.6,roughness:.3}):m);o.position.set(V.STED[k].mx,2,V.STED[k].mz);o.visible=false;Gr.sc.add(o);V.STED[k].maerke=o}}
  {const s=new T.Shape();s.moveTo(0,.42);s.lineTo(.30,-.10);s.lineTo(0,.06);s.lineTo(-.30,-.10);const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false});g.rotateX(PI/2);g.scale(1,1,1);pil=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(2.4,1.5,.5),transparent:true,opacity:.9,depthTest:false,side:T.DoubleSide}));pil.renderOrder=8;pil.visible=false;Gr.sc.add(pil)}
  Mini.klarg();Ly.stum(!valg.lyd);saetHoens();menu();requestAnimationFrame(loop)}
function portraet(h){/* hovedbillede til kortene */
  const n=176,rt=new T.WebGLRenderTarget(n,n,{type:T.UnsignedByteType,samples:4}),k=new T.PerspectiveCamera(24,1,.1,30),sk=h.skilt.visible;h.skilt.visible=false;const par=h.g.parent,p=h.g.position.clone(),r=h.g.rotation.y,vis=h.g.visible;h.g.visible=true;const s=new T.Scene();s.add(new T.HemisphereLight('#fff4e0','#7a6a90',2.1));const d=new T.DirectionalLight('#fff0d8',2.6);d.position.set(2,3,4);s.add(d);s.add(h.g);h.g.position.set(0,0,0);h.g.rotation.y=.5;for(let i=0;i<4;i++)h.dyr(.05,0);h.laag.visible=false;k.position.set(.25,1.42,3.5);k.lookAt(.10,1.20,.22);
  const u=[U.uSkjul.value,U.uLysK.value,U.uL.value.map(q=>q.w)];U.uSkjul.value=0;U.uLysK.value=0;U.uL.value.forEach(q=>q.w=0);Gr.re.setRenderTarget(rt);Gr.re.setClearColor('#000',0);Gr.re.clear();Gr.re.render(s,k);const b=new Uint8Array(n*n*4);Gr.re.readRenderTargetPixels(rt,0,0,n,n,b);Gr.re.setRenderTarget(null);U.uSkjul.value=u[0];U.uLysK.value=u[1];U.uL.value.forEach((q,i)=>q.w=u[2][i]);rt.dispose();
  const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=((n-1-y)*n+x)*4,o=(y*n+x)*4;for(let q=0;q<3;q++)im.data[o+q]=255*Math.pow(b[a+q]/255,1/2.2);im.data[o+3]=b[a+3]}g.putImageData(im,0,0);if(par)par.add(h.g);h.g.position.copy(p);h.g.rotation.y=r;h.g.visible=vis;h.skilt.visible=sk;return c.toDataURL()}
function saetHoens(){for(const p of S.hs)p.m.fjern();S.hs=[];const n=valg.raeve===2?10:8,far=bland([...Array(10).keys()].filter(i=>i!==valg.far)),nv=bland(H.NAVNE.filter(x=>x!==jegNavn));
  for(let i=0;i<n;i++){const f=i?far[i-1]:valg.far,hat=i?(i*5+f)%H.HATTE.length:valg.hat,navn=i?nv[i-1]:jegNavn,m=H.Hoene({navn,farve:f,hat});Gr.sc.add(m.g);const p={i,navn,far:f,hat,m,bot:!!i,x:0,z:0,vx:0,vz:0,rot:0,fart:0,tone:i*1.3%5-2};p.bil=portraet(m);S.hs.push(p)}S.jeg=S.hs[0]}
const levende=()=>S.hs.filter(p=>!p.ude),raeve=()=>S.hs.filter(p=>p.raev&&!p.ude),hoens=()=>S.hs.filter(p=>!p.raev&&!p.ude);

/* ================= MENU ================= */
function skaerm(html,kl){$('hjem').style.display=kl==='menu'?'flex':'none';const e=$('ui');e.className=kl||'';e.innerHTML=html;e.style.display='flex';e.scrollTop=0}
const luk=()=>{$('hjem').style.display='none';$('ui').style.display='none'};
function titel(){/* titlen er strikket: hver prik er en maske */
  const A={F:['####','#...','###.','#...','#...'],A:['.##.','#..#','####','#..#','#..#'],L:['#...','#...','#...','#...','####'],S:['.###','#...','.##.','...#','###.'],K:['#..#','#.#.','##..','#.#.','#..#'],H:['#..#','#..#','####','#..#','#..#'],Ø:['.###.','#..##','#.#.#','##..#','.###.'],N:['#..#','##.#','#.##','#..#','#..#'],E:['####','#...','###.','#...','####']};
  const W=31,Hh=21,s=22,c=document.createElement('canvas');c.width=W*s;c.height=Hh*s;const g=c.getContext('2d'),P=[...Array(Hh)].map(()=>Array(W).fill(0));const sk=(t,y)=>{let w=0;for(const b of t)w+=A[b][0].length+1;let x=Math.round((W-w+1)/2);for(const b of t){A[b].forEach((r,j)=>[...r].forEach((q,i)=>{if(q==='#')P[y+j][x+i]=1}));x+=A[b][0].length+1}};sk('FALSK',4);sk('HØNE',12);
  for(let x=0;x<W;x++){P[0][x]=x%2?2:0;P[1][x]=2;P[Hh-1][x]=x%2?2:0;P[Hh-2][x]=2;if(x%4===1){P[2][x]=3;P[Hh-3][x]=3}}
  const F=[[176,38,34],[250,240,220],[244,184,60],[47,122,92]];for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const f=F[P[y][x]],X=x*s,Y=y*s,l=.93+((x*7+y*13)%5)*.028;g.fillStyle=`rgb(${f.map(v=>v*.45|0)})`;g.fillRect(X,Y,s+1,s+1);for(const z of[0,1]){g.fillStyle=`rgb(${f.map(v=>Math.min(255,v*l*(z?1:.9))|0)})`;g.beginPath();if(!z){g.moveTo(X+.5,Y-4);g.quadraticCurveTo(X+9,Y+2,X+10.6,Y+17);g.quadraticCurveTo(X+5,Y+16,X+.5,Y+9)}else{g.moveTo(X+s-.5,Y-4);g.quadraticCurveTo(X+13,Y+2,X+11.4,Y+17);g.quadraticCurveTo(X+17,Y+16,X+s-.5,Y+9)}g.fill()}}return c.toDataURL()}
let tit=null;
function menu(){S.fase='menu';S.R=null;$('boble').className='';$('dom').className='';$('kald').className='';S.t=0;Mini.luk();U.uSkjul.value=0;U.uLysK.value=1;Gr.storm=0;V.sneU.uStorm.value=0;Gr.ud.uFare.value=0;Ly.storm(0);Ly.tema('menu');rydBunker();$('hud').classList.remove('on');$('raad').classList.remove('on');tit=tit||titel();ugle.g.visible=false;if(raev){raev.fjern();raev=null}
  S.hs.forEach((p,i)=>{p.ude=false;p.raev=false;p.bot=!!i;p.m.g.visible=true;p.m.g.scale.setScalar(1);p.m.skilt.visible=false;p.m.hale=0;const a=(i/S.hs.length)*TAU;p.x=Math.sin(a)*(2.4+i%3*.6);p.z=4.4+Math.cos(a)*1.4;p.rot=(R()-.5)*1.6;p.fart=0;p.vx=p.vz=0;p.sti=null});const j=S.jeg;j.x=0;j.z=6.6;j.rot=0;
  const s=LS.get('stat',{});tegnMenu(s)}
const seg=(k,ops,v)=>`<div class="seg" role="group">${ops.map(([a,b])=>`<button data-k="${k}" data-v="${a}" class="${String(v)===String(a)?'on':''}">${b}</button>`).join('')}</div>`;
function tegnMenu(s){s=s||LS.get('stat',{});skaerm(`<img class="tit" src="${tit}" alt="Falsk Høne"><div class="bund"><div class="ka">
  <div class="ra"><span>Du er</span>${seg('rolle',[['tilf','Tilfældig'],['hoene','Høne'],['raev','Ræv']],valg.rolle)}</div>
  <div class="ra"><span>Ræve</span>${seg('raeve',[[1,'1 af 8'],[2,'2 af 10']],valg.raeve)}</div>
  <div class="ra"><span>Modstand</span>${seg('niv',[[0,'Let'],[1,'Mellem'],[2,'Svær']],valg.niv)}</div></div>
  <button class="stor" data-a="start">Spil</button><div class="to"><button data-a="hoene">Din høne</button><button data-a="hjaelp">Regler</button><button data-a="mere">Mere</button></div></div>`,'menu')}
function hjaelp(){skaerm(`<div class="ark"><h2>Sådan spiller du</h2>
  <p>Alle på gården er høns i strikkede trøjer. Men én af dem er en ræv i forklædning.</p>
  <div class="reg"><b>Er du høne?</b><ul><li>Find guldæggene, og løs dine opgaver. Hver opgave får natten til at gå hurtigere. Når solen står op, har hønsene vundet.</li><li>Finder du en bunke fjer, så slå alarm. Så mødes alle i hønsehuset og stemmer én ud.</li><li>Hold øje med sneen: Når ræven har plukket nogen, sætter den potespor. Nogle gange stikker halen også frem.</li></ul></div>
  <div class="reg"><b>Er du ræv?</b><ul><li>Pluk hønsene én ad gangen, når ingen ser det. Du vinder, når der kun er én høne tilbage pr. ræv.</li><li>Kryb gennem rævegravene for at komme hurtigt væk.</li><li>Sluk lygterne, eller lad æggene blive kolde. Imens står natten stille.</li></ul></div>
  <p>Styr med tommelfingeren i venstre side. På computer: piletaster eller WASD, mellemrum for handling, Q for at plukke.</p>
  <button class="stor" data-a="menu">Tilbage</button></div>`,'fuld')}
function dinHoene(){skaerm(`<div class="ark lav"><h2>Din høne</h2><label class="nv"><span class="ov">Navn</span><input id="nvn" maxlength="12" autocomplete="off" value="${esc(jegNavn)}"></label><div class="ov">Trøje</div><div class="farver">${H.FARVER.map((f,i)=>`<button data-far="${i}" class="${valg.far===i?'on':''}" aria-label="${f.n}" style="background:repeating-linear-gradient(90deg,${f.b} 0 5px,transparent 5px 12px) 0 46%/100% 6px no-repeat,linear-gradient(${f.a} 34%,${f.c} 34% 40%,${f.a} 40% 58%,${f.c} 58% 64%,${f.a} 64%)"></button>`).join('')}</div><div class="ov">På hovedet</div><div class="hat">${H.HATTE.map((h,i)=>`<button data-hat="${i}" class="${valg.hat===i?'on':''}">${['Ingenting','Hue','Stråhat','Sydvest','Tørklæde','Ørevarmere'][i]}</button>`).join('')}</div><button class="stor" data-a="menu">Færdig</button></div>`,'hoene')}
function mere(){const s=LS.get('stat',{});skaerm(`<div class="ark lav"><h2>Mere</h2><div class="ra"><span>Grafik</span>${seg('grafik',[['flot','Flot'],['hurtig','Hurtig']],valg.grafik)}</div><p class="sm">Vælg Hurtig på en ældre tablet. Spillet starter forfra, når du skifter.</p><div class="ra"><span>Lyd</span>${seg('lyd',[[true,'Til'],[false,'Fra']],valg.lyd)}</div>
  <table><tr><th></th><th>Spillet</th><th>Vundet</th></tr><tr><td>Som høne</td><td>${s.hs||0}</td><td>${s.hv||0}</td></tr><tr><td>Som ræv</td><td>${s.rs||0}</td><td>${s.rv||0}</td></tr></table><button class="stor" data-a="menu">Tilbage</button></div>`,'fuld')}
$('ui').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Ly.start();Ly.spil('klik');const d=b.dataset;
  if(d.k){const v=d.k==='raeve'||d.k==='niv'?+d.v:d.k==='lyd'?d.v==='true':d.v;const gl=valg[d.k];valg[d.k]=v;LS.set('valg',valg);if(d.k==='raeve'&&gl!==v){saetHoens();menu()}else if(d.k==='grafik'){if(gl!==v)location.reload()}else if(d.k==='lyd'){Ly.stum(!v);lydknap();mere()}else tegnMenu();return}
  if(d.far!=null||d.hat!=null){if(d.far!=null)valg.far=+d.far;else valg.hat=+d.hat;LS.set('valg',valg);const f=S.fase;saetHoens();menu();S.fase=f;S.valgHoene=1;dinHoene();S.jeg.m.hop=1;return}
  const a=d.a;const ni=$('nvn');if(ni){const w=ni.value.trim().slice(0,12);if(w&&w!==jegNavn){jegNavn=valg.navn=w;LS.set('valg',valg);saetHoens()}}if(a==='start')nyt();else if(a==='hoene'){S.valgHoene=1;dinHoene()}else if(a==='hjaelp')hjaelp();else if(a==='mere')mere();else if(a==='menu'){S.valgHoene=0;if(S.fase!=='menu')menu();else tegnMenu()}else if(a==='videre'){S.pause=false;luk()}else if(a==='opgiv'){S.pause=false;menu()}else if(a==='klar'){luk();spilStart()}});

/* ================= NYT SPIL ================= */
function nyt(){S.valgHoene=0;const hs=S.hs,n=hs.length;for(const p of hs)Object.assign(p,{raev:false,ude:false,hist:[],set:{},vidne:null,mist:Array(n).fill(0),cd:0,sti:null,maal:null,til:'ny',vent:0,ring:1,opg:[],arb:0,pote:0,cdH:0,sidst:0});
  let r;if(valg.rolle==='raev')r=[0,...bland([...Array(n-1).keys()].map(i=>i+1)).slice(0,valg.raeve-1)];else if(valg.rolle==='hoene')r=bland([...Array(n-1).keys()].map(i=>i+1)).slice(0,valg.raeve);else r=bland([...Array(n).keys()]).slice(0,valg.raeve);r.forEach(i=>hs[i].raev=true);
  for(const p of hs)p.opg=bland(NORMAL).slice(0,5).map(id=>({id,ok:0}));
  Object.assign(S,{nat:0,t:0,alarm:null,alarmCd:22,drab:null,pub:Array(n).fill(0),trov:1,slut:null,raader:0,plukket:0,spol:1,afsl:0,cdD:18});rydBunker();
  S.fase='intro';S.introT=0;Ly.tema('gaard');$('hud').classList.remove('on');const j=S.jeg;hs.forEach(p=>{p.m.skilt.visible=false;p.m.g.visible=p===j||(j.raev&&p.raev)});j.x=0;j.z=6;j.rot=0;let k=0;if(j.raev)hs.forEach(p=>{if(p!==j&&p.raev){p.x=1.7;p.z=5.4;p.rot=-.2;k++}});
  if(j.raev){Ly.spil('raev');j.m.hale=99}else Ly.spil('sejr');
  skaerm(`<div class="rolle ${j.raev?'rv':''}"><small>I nat er du</small><b>${j.raev?'Ræven':'Høne'}</b><p>${j.raev?(k?'I er to ræve. Pluk hønsene, når ingen ser det, og bland jer med flokken.':'Pluk hønsene, når ingen ser det, og bland dig med flokken.'):`Der er ${valg.raeve===2?'to ræve':'en ræv'} i flokken. Løs dine opgaver, og hold øje med de andre.`}</p><button class="stor" data-a="klar">Ud i sneen</button></div>`,'intro')}
function rydBunker(){for(const b of S.bunker)Gr.sc.remove(b.g);S.bunker=[]}
function spilStart(){S.fase='spil';S.rundeT=0;Ly.tema('gaard');rydBunker();const l=levende(),n=l.length,off=R()*TAU;l.forEach((p,i)=>{const a=off+i/n*TAU;p.x=Math.sin(a)*3;p.z=Math.cos(a)*2.7;p.rot=a+PI;p.vx=p.vz=0;p.sti=null;p.til='ny';p.vent=.6+R()*1.6;p.cd=NIV[valg.niv].cd*(p.bot?.75:.55);p.m.g.visible=true;p.m.hale=0;p.pote=0;p.set={};p.hist=[];p.vidne=null;p.arb=0});
  S.hs.forEach(p=>{p.m.skilt.visible=true;if(p.ude&&p!==S.jeg)p.m.g.visible=false});S.drab=null;S.alarmCd=Math.max(S.alarmCd,16);$('hud').classList.add('on');$('raad').classList.remove('on');uiOpg();$('opg').classList.remove('skjul');S.opgT=9;ui();kamSnap()}

/* ================= HANDLINGER ================= */
const hvor=p=>V.rumVed(p.x,p.z);
const syn=()=>S.alarm&&S.alarm.type==='lygte'?.55:1;
const ser=(o,p,r)=>af(o,p)<r*syn()&&V.fri(o.x,o.z,p.x,p.z);
function pluk(r,o){if(o.ude||r.cd>0||S.fase!=='spil')return;const N=NIV[valg.niv];o.ude='plukket';S.plukket++;r.cd=N.cd;r.pote=9;r.x=lerp(r.x,o.x,.6);r.z=lerp(r.z,o.z,.6);r.sti=null;r.til='flygt';r.vent=.35;
  const g=H.Fjerbunke(o.far);g.position.set(o.x,.05,o.z);Gr.sc.add(g);const b={g,x:o.x,z:o.z,hvem:o,t:S.t,rum:hvor(o)};S.bunker.push(b);S.drab={t:S.t,x:o.x,z:o.z,rum:b.rum,r};o.m.g.visible=false;
  const j=S.jeg,taet=af(j,o)<13&&(j.ude||V.fri(j.x,j.z,o.x,o.z));if(taet||r===j||o===j){Ly.spil('pluk');fjer.puf(o.x,.7,o.z,H.FJER[o.far],70,1);S.ryst=.35}else fjer.puf(o.x,.7,o.z,H.FJER[o.far],26,.7);
  r.m.hale=r===j?N.hale*.6:N.hale;for(const q of hoens())if(q!==o&&ser(q,r,N.set)){q.vidne=r.i;q.mist[r.i]=3;if(q.bot){q.til='raab';q.maalB=b;q.sti=null;q.vent=.7;q.m.flaks=1.2;q.m.hop=1;if(taet)Ly.snak(q.tone)}}
  if(o===j){Mini.luk();lukKort();S.uglep={x:j.x,z:j.z};j.uglT=0;besked('Du er blevet plukket!','Nu er du gårdens ugle. Flyv rundt, og tud, når du er over ræven.',5);ugle.g.visible=true;ugle.g.position.set(j.x,2,j.z);uiOpg()}
  if(!slutTjek())ui()}
function slutTjek(){const r=raeve().length,h=hoens().length;if(!r)return slut('hoens','ud');if(h<=r)return slut('raev','pluk');return false}
function opgaveKlar(p,id){const o=p.opg.find(q=>q.id===id);if(!o||o.ok)return;o.ok=1;if(!p.raev&&S.fase==='spil'){const n=S.hs.filter(q=>!q.raev).length*5;S.nat=Math.min(1,S.nat+.62/n);if(!p.bot)S.natPuls=1}if(p===S.jeg)uiOpg();if(S.nat>=1)slut('hoens','sol')}
function drilleri(type){if(S.alarm||S.alarmCd>0||S.fase!=='spil')return;S.alarm={type,t:type==='varme'?48:999};Ly.spil(type==='lygte'?'moerke':'alarm');if(type==='varme')Ly.tema('alarm');Ly.storm(type==='lygte'?1:.4);
  besked(type==='lygte'?'Lygterne er gået ud!':'Æggene bliver kolde!',S.jeg.raev?(type==='lygte'?'Hønsene ser næsten ingenting.':'Hønsene har 48 sekunder til at fyre op.'):(type==='lygte'?'Start generatoren i værkstedet.':'Fyr op i brændeovnen i rugeriet.'),3.6);const st=V.STED[type],l=hoens().filter(p=>p.bot&&p.til!=='raab').sort((a,b)=>af(a,st)-af(b,st));l.slice(0,2).forEach(p=>{p.til='fiks';p.sti=null;p.arb=0});ui()}
function fikset(){if(!S.alarm)return;S.alarm=null;S.alarmCd=26;Ly.spil('ok');Ly.storm(0);Ly.tema('gaard');if(Mini.aktiv&&V.STED[Mini.aktiv.id].alarm)Mini.luk();ui()}
function grav(p,til){const h=V.HULLER[til],g=V.HULLER.findIndex(q=>af(q,p)<1.8);const set=()=>{for(const q of hoens())if(q!==p&&ser(q,p,8)){q.vidne=p.i;q.mist[p.i]=3}};if(p.raev)set();if(af(S.jeg,p)<11||p===S.jeg)Ly.spil('grav');p.x=h.x;p.z=h.z;p.vx=p.vz=0;p.sti=null;p.pote=Math.max(p.pote,4);set();p.m.hop=1;if(p===S.jeg)kamSnap()}

/* ================= COMPUTERHØNS ================= */
function gaaTil(p,x,z){p.sti=vej(p.x,p.z,x,z);p.si=0;if(!p.sti.length)p.sti=[{x,z}]}
function bot(p,dt){const N=NIV[valg.niv];p.vent-=dt;p.cd=Math.max(0,p.cd-(S.alarm?dt*.7:dt));
  if(p.raev){raevBot(p,dt,N)}
  else if(p.til==='raab'){if(p.vent<=0){if(!p.maalB||!S.bunker.includes(p.maalB)){p.til='ny'}else if(af(p,p.maalB)<2.6){raad(p,p.maalB);return}else if(!p.sti)gaaTil(p,p.maalB.x,p.maalB.z)}else p.sti=null}
  else if(p.til==='fiks'){if(!S.alarm){p.til='ny'}else{const s=V.STED[S.alarm.type];if(af(p,s)<1.1){p.sti=null;p.arb+=dt;vend(p,s,dt);if(p.arb>3.4){fikset();p.til='ny';p.arb=0}}else if(!p.sti)gaaTil(p,s.x,s.z)}}
  else if(p.til==='ny'&&p.vent<=0){const o=p.opg.filter(q=>!q.ok);if(o.length&&R()<.74){o.sort((a,b)=>af(V.STED[a.id],p)-af(V.STED[b.id],p));const q=o[R()<.6?0:Math.floor(R()*o.length)];p.maal=q.id;p.til='opg'}else{const z=vaelg(V.ZONER);p.til='rundt';p.pl={x:z.x+(R()-.5)*z.r,z:z.z+(R()-.5)*z.r}}}
  else if(p.til==='opg'){const s=V.STED[p.maal];if(af(p,s)<.95){p.sti=null;p.arb+=dt;vend(p,s,dt);if(p.arb>(p.arbT||(p.arbT=8+R()*8))){opgaveKlar(p,p.maal);p.arb=0;p.arbT=0;p.til='ny';p.vent=.5+R()*2.5}}else if(!p.sti)gaaTil(p,s.x+(p.i%3-1)*.35,s.z)}
  else if(p.til==='rundt'){if(!p.sti){if(p.naaet){p.naaet=0;p.til='ny';p.vent=1+R()*3}else{gaaTil(p,p.pl.x,p.pl.z);p.naaet=1;if(!p.sti.length)p.til='ny'}}}
  foelg(p,dt,p.til==='raab'?4.5:3.65)}
const vend=(p,s,dt)=>{const a=Math.atan2(s.mx-p.x,s.mz-p.z);let d=((a-p.rot+PI*3)%TAU)-PI;p.rot+=d*Math.min(1,dt*7)};
function foelg(p,dt,fart){let tx=0,tz=0;if(p.sti&&p.si<p.sti.length){const m=p.sti[p.si],d=af(p,m);if(d<.42)p.si++;else{tx=(m.x-p.x)/d;tz=(m.z-p.z)/d}if(p.si>=p.sti.length)p.sti=null}
  for(const q of S.hs)if(q!==p&&!q.ude){const d=af(p,q);if(d<.95&&d>.01){tx+=(p.x-q.x)/d*(.95-d)*1.4+(p.z-q.z)*.35;tz+=(p.z-q.z)/d*(.95-d)*1.4-(p.x-q.x)*.35}}
  flyt(p,tx,tz,dt,fart);if(p.sti){const f=Math.hypot(p.x-(p.gx||0),p.z-(p.gz||0));p.stk=(p.stk||0)+dt;if(p.stk>1.1){if(f<.35){p.fast=(p.fast||0)+1;if(p.fast>5){p.fast=0;p.sti=null;p.til=p.til==='raab'||p.til==='fiks'?p.til:'ny';p.naaet=0;const[a,b]=fricelle(p.x+(R()-.5)*2,p.z+(R()-.5)*2);p.x=CX+(a+.5)*GC;p.z=CZ+(b+.5)*GC;return}const m=p.sti[p.sti.length-1];gaaTil(p,m.x,m.z);p.x+=(R()-.5)*.3;p.z+=(R()-.5)*.3}p.gx=p.x;p.gz=p.z;p.stk=0}}}
function flyt(p,tx,tz,dt,fart){const l=Math.hypot(tx,tz);if(l>1){tx/=l;tz/=l}const D=V.DAM,is=Math.hypot((p.x-D.x)/D.rx,(p.z-D.z)/D.rz)<1,k=1-Math.exp(-dt*(is?1.7:11));p.vx=lerp(p.vx,tx*fart,k);p.vz=lerp(p.vz,tz*fart,k);p.x+=p.vx*dt;p.z+=p.vz*dt;skub(p,.42);p.fart=Math.hypot(p.vx,p.vz);if(l>.08){const a=Math.atan2(tx,tz);let d=((a-p.rot+PI*3)%TAU)-PI;p.rot+=d*Math.min(1,dt*11)}
  /* spor */
  p.sidst+=p.fart*dt;if(p.sidst>.52){p.sidst=0;p.fod=!p.fod;const h=hvor(p);if(!h.x0&&h!==V.MOLLE&&!is){const s=p.fod?.17:-.17,c=Math.cos(p.rot),n=Math.sin(p.rot);(p.pote>0?spor.r:spor.h).saet(p.x+c*s,p.z-n*s,p.rot,p.pote>0?1.12:1,{p:p.i})}if(p===S.jeg)Ly.spil('skridt',h.x0?.6:1);else if(!S.jeg.ude&&af(p,S.jeg)<7)Ly.spil('skridt',.35)}}
function raevBot(p,dt,N){const f=S.rundeT;
  if(p.til==='flygt'){if(p.vent>0)return;const h=V.HULLER.map((q,i)=>[af(q,p),i]).sort((a,b)=>a[0]-b[0])[0];if(h[0]<9&&!p.flugt&&!hoens().some(q=>ser(q,V.HULLER[h[1]],9))){p.flugt=1;p.fh=h[1];gaaTil(p,V.HULLER[h[1]].x,V.HULLER[h[1]].z)}else if(!p.flugt){p.flugt=2;const s=V.STED[bland(NORMAL).sort((a,b)=>af(V.STED[b],p)-af(V.STED[a],p))[Math.floor(R()*4)]];gaaTil(p,s.x,s.z)}
    if(!p.sti){if(p.flugt===1&&af(V.HULLER[p.fh],p)<1.4){const m=V.HULLER.map((q,i)=>[hoens().filter(o=>af(o,q)<10).length*10-af(q,p)*.1,i]).filter(q=>q[1]!==p.fh).sort((a,b)=>a[0]-b[0])[0];grav(p,m[1])}p.flugt=0;p.til='ny';p.vent=.5}return}
  /* byttet: en høne, der er alene */
  if(p.cd<=0&&f>9&&!S.alarmFix){let b=null,bs=1e9;for(const o of hoens()){const d=af(p,o);if(d>15)continue;const v=hoens().filter(q=>q!==o&&(ser(q,o,N.set+1)||ser(q,p,N.set))).length;const s=d+v*14;if(s<bs){bs=s;b=o}}
    if(b&&bs<14){const d=af(p,b);if(d<1.45&&V.fri(p.x,p.z,b.x,b.z)){pluk(p,b);return}p.jag=(p.jag||0)-dt;if(p.jag<=0||!p.sti){p.jag=.45;gaaTil(p,b.x,b.z)}p.til='jagt';p.arb=0;return}else if(p.til==='jagt'){p.til='ny';p.sti=null;p.vent=.2}}
  S.cdD-=dt/raeve().filter(q=>q.bot).length;if(S.cdD<=0&&!S.alarm&&S.alarmCd<=0){S.cdD=N.drill*(.8+R()*.6);drilleri(R()<.55?'lygte':'varme')}
  if((p.til==='ny'||p.til==='jagt')&&p.vent<=0){if(p.cd<6&&R()<.5){const o=hoens().sort((a,b)=>hoens().filter(q=>af(q,a)<7).length-hoens().filter(q=>af(q,b)<7).length)[0];if(o){p.til='rundt';p.pl={x:o.x+(R()-.5)*3,z:o.z+(R()-.5)*3};return}}p.til='snyd';p.maal=vaelg(NORMAL)}
  else if(p.til==='snyd'){const s=V.STED[p.maal];if(af(p,s)<1){p.sti=null;p.arb+=dt;vend(p,s,dt);if(p.arb>(p.arbT||(p.arbT=6+R()*7))){p.arb=0;p.arbT=0;p.til='ny';p.vent=.3+R()}}else if(!p.sti)gaaTil(p,s.x,s.z)}
  else if(p.til==='rundt'){if(!p.sti){if(p.naaet){p.naaet=0;p.til='ny';p.vent=.5+R()*1.5}else{gaaTil(p,p.pl.x,p.pl.z);p.naaet=1;if(!p.sti.length){p.til='ny';p.naaet=0}}}}}
/* hvem har set hvem */
let oT=0;function iagttag(dt){oT-=dt;if(oT>0)return;oT=.25;const N=NIV[valg.niv],l=levende();for(const o of l){const h=hvor(o);const s=o.hist[o.hist.length-1];if(!s||s.rum!==h)o.hist.push({rum:h,t:S.t});else s.s=S.t;if(o.hist.length>14)o.hist.shift();
    for(const p of l)if(p!==o&&ser(o,p,N.set)){(o.set[p.i]=o.set[p.i]||[]).push({t:S.t,rum:hvor(p),d:af(o,p)});if(o.set[p.i].length>70)o.set[p.i].shift();if(!o.raev&&p.m.hale>.3&&af(o,p)<6.5&&R()<N.saa*.14)o.mist[p.i]=Math.min(1.2,o.mist[p.i]+.4)}
    if(!o.bot||o.til==='raab')continue;for(const b of S.bunker)if(!b.fundet&&S.t-b.t>1.2&&ser(o,b,N.set*.85)){if(o.raev){if(S.drab&&S.drab.r===o&&(S.t-b.t<9||R()<.985))continue;if(R()<.9)continue}o.til='raab';o.maalB=b;o.sti=null;o.vent=.5;o.m.flaks=1;o.m.hop=1;break}}}

/* ================= RÅDSLAGNING ================= */
const POS=()=>{const l=levende(),st=innerHeight>innerWidth,n=l.length,r=st?(n>8?[4,3,3]:n>6?[3,3,2]:n>4?[3,3]:[4]):(n>6?[5,5]:[6]);const ra=[],P=[];let k=0;r.forEach((m,i)=>{const c=Math.min(m,n-k);if(c<=0)return;const sp=st?(c>3?1.32:1.5):1.65,y=st?.55+i*1.62:.7+i*1.7,z=-i*.95+.6;ra.push({b:Math.max(4.6,sp*c+.9),y,z});for(let q=0;q<c;q++)P.push({x:(q-(c-1)/2)*sp,y,z});k+=c});return{ra,P}};
let kasse=null;
function raad(af_,bunke){if(S.fase!=='spil')return;S.fase='raad';S.raader++;if(bunke)bunke.fundet=1;Mini.luk();lukKort();if(S.alarm)fikset();S.alarmCd=20;V.klokkeSving=.5;Ly.spil('klokke');Ly.tema('raad');
  $('hud').classList.remove('on');$('bes').className='';beT=0;$('drl').classList.remove('on');const R0={trin:'ind',t:0,af:af_,bunke,ko:[],log:[],i:-1,vent:0,tur:3,stemmer:null};S.R=R0;S.pub=S.pub.map(v=>v*.5);S.iris=1;
  $('kald').innerHTML=bunke?`<b>Fjer i sneen!</b><span>${esc(af_.navn)} fandt ${esc(bunke.hvem===af_?'':bunke.hvem.navn+'s')} fjer ${bunke.rum.hvor}</span>`:`<b>Rådslagning</b><span>${esc(af_.navn)} ringer med klokken</span>`;$('kald').className='on'+(bunke?' fj':'');setTimeout(()=>{$('kald').className='';if(S.R===R0&&R0.trin==='ind')raadInd()},1900)}
function raadInd(){const q=POS();V.saetPinde(q.ra);S.hs.forEach(p=>{p.m.g.visible=!p.ude;p.m.skilt.visible=!p.ude;p.m.hale=0;p.pote=0;p.fart=0});const l=levende();const o=[S.R.af,...l.filter(p=>p!==S.R.af)];o.forEach((p,i)=>{const c=q.P[i];p.px={x:V.HH.x+c.x,y:c.y,z:V.HH.z+c.z};p.x=p.px.x;p.z=p.px.z;p.rot=-c.x*.09});S.R.raekker=q.ra;S.R.trin='tale';S.R.t=0;udsagn();$('raad').classList.add('on');$('log').innerHTML='';$('rk').innerHTML='';raadKort();naesteUd();kamSnap()}
/* hvad siger de? */
const VERB={aeg:'sorterede æg',lampe:'passede kyllingerne',korn:'malede korn',vand:'vandede planter',hjul:'samlede tandhjul',maelk:'fyldte mælkeflasker',ovn:'tændte op i ovnen',garn:'strikkede',halm:'stablede halm',is:'huggede hul i isen'};
const vedTid=(p,t)=>{let r=p.hist[0];for(const h of p.hist)if(h.t<=t)r=h;return r?r.rum:hvor(p)};
const saaVed=(o,i,t,d)=>{let b=null,bd=d;for(const s of o.set[i]||[]){const q=Math.abs(s.t-t);if(q<bd){bd=q;b=s}}return b};
function udsagn(){const R0=S.R,l=levende(),n=S.hs,D=S.drab&&R0.bunke?{t:R0.bunke.t,rum:R0.bunke.rum}:null,tD=D?D.t:S.t-6,sig=(p,t,f)=>R0.ko.push({p,t,f}),pub=(i,v)=>()=>{S.pub[i]+=v};R0.paa={};
  const bo=[...(R0.af.bot?[R0.af]:[]),...bland(l.filter(p=>p.bot&&p!==R0.af))];let naer=0;
  if(!R0.bunke&&R0.af.bot)sig(R0.af,vaelg(['Vi må tale sammen. Noget er galt på gården.','Jeg ringede, for jeg er utryg.']));
  for(const p of bo){let n0=0;const mm=2;
    if(p.raev){const t=vedTid(p,tD);let falsk=t;if(D&&t===D.rum){const mu=bland([...V.HUSE,V.MOLLE].filter(q=>q!==D.rum)),klog=R()<[.25,.6,.88][valg.niv],set=hoens().filter(q=>q.bot).map(q=>saaVed(q,p.i,tD,4)).filter(q=>q&&q.rum!==D.rum)[0];falsk=klog?(set?set.rum:mu.find(m=>!hoens().some(q=>q.bot&&vedTid(q,tD)===m))||mu[0]):mu[0]}R0.paa[p.i]={rum:falsk,t:tD};const st=NORMAL.filter(k=>V.STED[k].hus===falsk.id);
      if(p===R0.af&&R0.bunke)sig(p,`Jeg fandt ${R0.bunke.hvem.navn}s fjer ${R0.bunke.rum.hvor}. Det var frygteligt.`);
      sig(p,`Jeg var ${falsk.hvor}${st.length?' og '+VERB[vaelg(st)]:''}.`);
      const v=l.find(q=>q.vidne===p.i);if(v&&R()<.8){sig(p,`Det passer ikke! Det var ${v.navn}, der gjorde det.`,pub(v.i,.55))}else if(R()<.35+valg.niv*.15){const m=hoens().filter(q=>q!==p).sort((a,b)=>S.pub[b.i]-S.pub[a.i]+(R()-.5)*.5)[0];if(m)sig(p,vaelg([`${m.navn} har været mærkelig stille.`,`Jeg synes, ${m.navn} listede rundt alene.`]),pub(m.i,.3))}continue}
    if(p.vidne!=null&&!n[p.vidne].ude){const x=n[p.vidne];sig(p,`Jeg så det selv! ${x.navn} er ræven!`,pub(x.i,1.9));continue}
    if(p===R0.af&&R0.bunke){sig(p,`Jeg fandt ${R0.bunke.hvem.navn}s fjer ${R0.bunke.rum.hvor}.`);n0++}
    if(D){for(const q of bland(l)){if(q===p||n0>=mm)continue;const s=(p.set[q.i]||[]).filter(s=>s.t>D.t-7&&s.t<D.t+5&&s.rum===D.rum).pop();if(s&&naer<3&&R()<.7){naer++;sig(p,`${q.navn} var ${D.rum.hvor} lige omkring da.`,pub(q.i,.4));n0++}}
      if(n0<mm)for(const q of bland(l)){if(q===p)continue;const s=saaVed(p,q.i,tD,2.5);if(s&&s.d<6.5&&s.rum!==D.rum){sig(p,`${q.navn} og jeg var sammen ${s.rum.hvor}. ${q.navn} er uskyldig.`,pub(q.i,-.7));n0++;break}}}
    const m=p.mist.map((v,i)=>[v,i]).filter(q=>!n[q[1]].ude&&q[1]!==p.i).sort((a,b)=>b[0]-a[0])[0];if(m&&m[0]>.4&&n0<mm){sig(p,`Jeg så noget rødt og lodret stikke ud under ${n[m[1]].navn}s trøje.`.replace('rødt og lodret','rødt og pelset'),pub(m[1],.8));n0++}
    if(!n0){const r=vedTid(p,tD);const st=NORMAL.filter(k=>V.STED[k].hus===r.id&&p.opg.some(o=>o.id===k&&o.ok));sig(p,`Jeg var ${r.hvor}${st.length?' og '+VERB[st[0]]:''}. Jeg så ikke noget.`)}}
  /* modsigelser: nogen så ræven et andet sted */
  for(const i in R0.paa){const c=R0.paa[i],x=n[i];for(const p of bland(hoens().filter(q=>q.bot))){const s=saaVed(p,x.i,c.t,4);if(s&&s.rum!==c.rum&&p.vidne==null&&!s.rum.nav&&R()<.75){sig(p,`Det passer ikke, ${x.navn}. Jeg så dig ${s.rum.hvor}.`,pub(x.i,.85));break}}}
  /* de spørger dig */
  if(!S.jeg.ude&&(S.pub[0]>.2||R()<.7)){const q=vaelg(bo.filter(p=>!p.raev))||bo[0];if(q){const sand=vedTid(S.jeg,tD),an=bland([...V.HUSE,V.MOLLE,...V.ZONER].filter(z=>z!==sand)).slice(0,2);R0.spm={q,sand,an:bland([sand,...an]),t:tD}}}}
function skrivLog(p,t,k){const d=document.createElement('div');d.className='lin'+(k?' '+k:'');d.innerHTML=(p?`<img src="${p.bil}" alt=""><p><b style="color:${lys(H.FARVER[p.far].a)}">${esc(p.navn)}</b> `:'<p>')+esc(t)+'</p>';const l=$('log');l.appendChild(d);l.scrollTop=l.scrollHeight}
const lys=h=>{const c=new T.Color(h);const q={};c.getHSL(q);return`hsl(${q.h*360|0},${Math.min(80,q.s*100)|0}%,72%)`};
function sigNu(p,t){const R0=S.R;R0.taler=p;p.m.tale=1.5+t.length*.022;p.m.hop=.8;Ly.snak(p.tone);skrivLog(p,t);$('boble').innerHTML=esc(t);$('boble').className='on';R0.vent=1.5+t.length*.036}
function naesteUd(){const R0=S.R;if(!R0||R0.trin!=='tale')return;const u=R0.ko.shift();if(u){if(u.p.ude){naesteUd();return}sigNu(u.p,u.t);if(u.f)u.f();return}
  if(R0.spm){const s=R0.spm;R0.spm=null;R0.trin='svar';sigNu(s.q,`Hvor var du, ${S.jeg.navn}?`);R0.svar=s;$('rk').innerHTML=`<div class="valgr">${s.an.map((z,i)=>`<button data-sv="${i}">${z.hvor[0].toUpperCase()+z.hvor.slice(1)}</button>`).join('')}</div><div class="hint">Du var ${s.sand.hvor}</div>`;return}
  R0.trin='tur';R0.taler=null;$('boble').className='';raadTur()}
function raadKort(){const R0=S.R,l=levende(),kan=R0.trin==='tur'||R0.trin==='stem';$('kort2').className='g'+(l.length>8?10:8);$('kort2').innerHTML=l.map(p=>{const st=R0.stemmer?S.hs.filter((q,i)=>R0.stemmer[i]===p.i):[];return`<button data-p="${p.i}" class="${R0.valgt===p.i?'on':''}${S.jeg.raev&&p.raev?' rv':''}" ${kan&&!S.jeg.ude?'':'disabled'}><img src="${p.bil}" alt=""><b>${esc(p.navn)}</b><i>${st.map(q=>`<u style="background:${H.FARVER[q.far].a}"></u>`).join('')}</i></button>`}).join('')}
function raadTur(){const R0=S.R;raadKort();if(S.jeg.ude){stemNu(null);return}const v=R0.valgt!=null?S.hs[R0.valgt]:null;
  $('rk').innerHTML=R0.trin==='stem'?`<div class="hint">${v?'':'Tryk på den, du vil stemme ud'}</div><div class="valgr"><button data-r="spring">Stem på ingen</button>${v?`<button class="st" data-r="stem">Stem ${esc(v.navn)} ud</button>`:''}</div>`:
   v&&v!==S.jeg&&R0.tur>0?`<div class="valgr"><button data-r="hvor">Hvor var du?</button><button data-r="set">Hvem så du?</button><button data-r="mis">Jeg mistænker ${esc(v.navn)}</button><button data-r="tro">Jeg stoler på ${esc(v.navn)}</button><button data-r="saa">Jeg så ${esc(v.navn)} gøre det!</button></div>`:
   `<div class="hint">${R0.tur>0?`Tryk på en høne for at spørge eller anklage (${R0.tur} ${R0.tur===1?'gang':'gange'} tilbage)`:'Tiden er gået. Nu skal der stemmes.'}</div><div class="valgr"><button class="st" data-r="tilst">Gå til afstemning</button></div>`}
$('kort2').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;Ly.spil('klik');const i=+b.dataset.p;if(S.R.trin==='stem'&&i===0){S.R.valgt=S.R.valgt===0?null:0}else S.R.valgt=S.R.valgt===i?null:i;raadTur()});
$('rk').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Ly.spil('klik');const R0=S.R,d=b.dataset,j=S.jeg;
  if(d.sv!=null){const s=R0.svar,z=s.an[+d.sv];$('rk').innerHTML='';sigNu(j,`Jeg var ${z.hvor}.`);R0.trin='tale';if(z!==s.sand){for(const p of hoens().filter(q=>q.bot)){const q=saaVed(p,0,s.t,4);if(q&&q.rum!==z){R0.ko.push({p,t:`Det passer ikke. Jeg så dig ${q.rum.hvor}.`,f:()=>{S.pub[0]+=.8}});break}}}else{const p=hoens().find(q=>q.bot&&(()=>{const w=saaVed(q,0,s.t,3);return w&&w.rum===z})());if(p&&!(S.drab&&S.drab.r===j&&R0.bunke&&z===R0.bunke.rum))R0.ko.push({p,t:`Det er rigtigt. Jeg så dig ${z.hvor}.`,f:()=>{S.pub[0]-=.5}});else if(R0.bunke&&z===R0.bunke.rum)S.pub[0]+=.4}return}
  const v=S.hs[R0.valgt],r=d.r;if(r==='tilst'){R0.trin='stem';R0.valgt=null;raadTur();return}if(r==='spring'){stemNu(-1);return}if(r==='stem'){stemNu(v.i);return}
  R0.tur--;R0.trin='tale';$('rk').innerHTML='';const tD=R0.bunke?R0.bunke.t:S.t-6;
  if(r==='hvor'){sigNu(j,`Hvor var du, ${v.navn}?`);const q=v.raev?(R0.paa[v.i]||{rum:vedTid(v,tD)}).rum:vedTid(v,tD);R0.ko.push({p:v,t:`Jeg var ${q.hvor}.`});if(v.raev)for(const p of hoens().filter(x=>x.bot)){const s=saaVed(p,v.i,tD,6);if(s&&s.rum!==q&&!s.rum.nav){R0.ko.push({p,t:`Nej, ${v.navn}. Jeg så dig ${s.rum.hvor}!`,f:()=>{S.pub[v.i]+=.7}});break}}}
  else if(r==='set'){sigNu(j,`Hvem så du, ${v.navn}?`);const s=levende().filter(q=>q!==v).map(q=>[q,saaVed(v,q.i,tD,8)]).filter(q=>q[1]).slice(0,3);if(v.raev){const m=vaelg(hoens());R0.ko.push({p:v,t:s.length?`Jeg så ${m.navn} ${(saaVed(v,m.i,tD,30)||{rum:vaelg(V.HUSE)}).rum.hvor}.`:'Jeg så ikke nogen.'})}else R0.ko.push({p:v,t:s.length?'Jeg så '+s.map(q=>`${q[0]===j?'dig':q[0].navn} ${q[1].rum.hvor}`).join(', ').replace(/, ([^,]*)$/,' og $1')+'.':'Jeg så ikke nogen.'})}
  else if(r==='mis'){sigNu(j,`Jeg mistænker ${v.navn}.`);S.pub[v.i]+=.5*S.trov;(R0.ankl=R0.ankl||new Set()).add(v.i);R0.ko.push({p:v,t:vaelg(['Mig? Jeg er da en ganske almindelig høne!','Kluk! Det er ikke mig!','Så tager du fejl.'])});const e2=hoens().filter(p=>p.bot&&p!==v&&p.mist[v.i]>.3)[0];if(e2)R0.ko.push({p:e2,t:`Jeg er enig. Der er noget med ${v.navn}.`,f:()=>{S.pub[v.i]+=.4}})}
  else if(r==='tro'){sigNu(j,`Jeg stoler på ${v.navn}.`);S.pub[v.i]-=.45*S.trov;R0.ko.push({p:v,t:vaelg(['Tak skal du have.','Det var pænt sagt.'])})}
  else if(r==='saa'){sigNu(j,`Jeg så ${v.navn} gøre det!`);S.pub[v.i]+=1.15*S.trov;(R0.ankl=R0.ankl||new Set()).add(v.i);R0.tur=0;const al=hoens().find(p=>p.bot&&p!==v&&(()=>{const w=saaVed(p,v.i,tD,2);return w&&w.d<6&&!(R0.bunke&&w.rum===R0.bunke.rum)})());R0.ko.push({p:v,t:'Det er løgn!'});if(al&&!v.raev)R0.ko.push({p:al,t:`Det kan ikke passe. ${v.navn} var sammen med mig.`,f:()=>{S.pub[v.i]-=.9;S.pub[0]+=.7}})}});
$('raad').addEventListener('click',e=>{const R0=S.R;if(!R0||e.target.closest('button'))return;if(R0.trin==='tale'&&R0.t>.25){R0.vent=0}});
function stemNu(mit){const R0=S.R,N=S.hs.length;R0.trin='taeller';R0.valgt=null;R0.t=0;$('boble').className='';R0.taler=null;$('rk').innerHTML='<div class="hint">Stemmerne tælles</div>';const st=Array(N).fill(null);if(!S.jeg.ude)st[0]=mit;const stoej=[.55,.38,.22][valg.niv];
  for(const p of levende())if(p.bot){const pf=R();let b=-1,bs=p.raev?.45:.85;for(const q of levende()){if(q===p)continue;if(p.raev&&q.raev&&S.pub[q.i]<1.4)continue;const s=S.pub[q.i]+(p.raev?R()*.3:p.mist[q.i]+(p.vidne===q.i?3:0)-pf*Math.max(0,S.pub[q.i])*.5+(R()-.5)*stoej);if(s>bs){bs=s;b=q.i}}st[p.i]=b}
  R0.fuld=st;R0.stemmer=Array(N).fill(null);R0.orden=bland(levende().map(p=>p.i));R0.naeste=.5}
function afgoer(){const R0=S.R,c={};R0.fuld.forEach(v=>{if(v!=null)c[v]=(c[v]||0)+1});const e=Object.entries(c).map(([k,v])=>[+k,v]).sort((a,b)=>b[1]-a[1]);const ud=e.length&&e[0][0]>=0&&(!e[1]||e[1][1]<e[0][1])?S.hs[e[0][0]]:null;R0.ud=ud;R0.trin='dom';R0.t=0;R0.lig=e[1]&&e[1][1]===e[0][1];$('rk').innerHTML='';
  if(!ud){$('dom').innerHTML=`<b>Ingen blev stemt ud</b><span>${R0.lig?'Der stod stemmerne lige.':'Hønsene var for usikre.'}</span>`;$('dom').className='on';return}
  $('raad').classList.add('dom');Ly.spil('tromme')}
function domVis(){const R0=S.R,p=R0.ud;R0.vist=1;if(p.raev){Ly.spil('raev');fjer.puf(p.x,p.y3+.7,p.z,H.FJER[p.far],110,1.1);p.m.g.visible=false;raev=H.Raev(p.far);raev.g.position.set(p.x,p.y3,p.z);Gr.sc.add(raev.g);$('dom').innerHTML=`<b>${esc(p.navn)} var ræven!</b><span>${raeve().length>1?'Der er stadig en ræv tilbage.':'Kostumet er faldet.'}</span>`}
  else{Ly.spil('nej');$('dom').innerHTML=`<b>${esc(p.navn)} var en ægte høne</b><span>Ræven er stadig iblandt jer.</span>`.replace('iblandt jer','i flokken');if(R0.ankl&&R0.ankl.has(p.i))S.trov=.45}$('dom').className='on'+(p.raev?' rv':'');p.ude='smidt'}
function raadUd(){$('raad').classList.remove('on','dom');$('dom').className='';$('boble').className='';if(raev){raev.fjern();raev=null}const R0=S.R;S.R=null;S.hs.forEach(p=>{p.mist=p.mist.map(v=>v*.7)});if(R0.ud&&R0.ud===S.jeg){S.uglep={x:0,z:3};ugle.g.visible=true;ugle.g.position.set(0,2,3)}S.fase='spil';if(slutTjek())return;S.nat=Math.min(.99,S.nat+.03);S.hs.forEach(p=>{if(p.ude)p.m.g.visible=false});spilStart();if(R0.ud===S.jeg)besked('Du er stemt ud','Nu er du gårdens ugle og kan flyve rundt.',4)}

/* ================= SLUT ================= */
function slut(hvem,aarsag){if(S.slut)return true;S.slut={hvem,aarsag};S.fase='slut';S.slutT=0;Mini.luk();lukKort();if(S.alarm){S.alarm=null;Ly.storm(0)}$('hud').classList.remove('on');$('raad').classList.remove('on','dom');$('dom').className='';$('kald').className='';
  const j=S.jeg,v=(hvem==='raev')===!!j.raev,s=LS.get('stat',{});s[j.raev?'rs':'hs']=(s[j.raev?'rs':'hs']||0)+1;if(v)s[j.raev?'rv':'hv']=(s[j.raev?'rv':'hv']||0)+1;LS.set('stat',s);
  Ly.tema(hvem==='hoens'?'sejr':'raad');if(hvem==='hoens'){Ly.spil('gal');setTimeout(()=>Ly.spil('sejr'),1300)}else Ly.spil('tab');U.uSkjul.value=0;U.uLysK.value=1;ugle.g.visible=false;rydBunker();if(raev){raev.fjern();raev=null}
  const rv=S.hs.filter(p=>p.raev),ho=S.hs.filter(p=>!p.raev);const vis=hvem==='hoens'?ho:[];S.hs.forEach(p=>{p.m.g.visible=false;p.m.skilt.visible=false;p.m.hale=0;p.fart=0});vis.forEach((p,i)=>{const n=vis.length,k=i-(n-1)/2;p.x=k*1.25;p.z=4.6-Math.abs(k)*.22-(i%2)*.9;p.rot=-k*.08;p.m.g.visible=true});
  if(hvem==='raev'){raev=H.Raev(rv[0].far);raev.g.position.set(rv[1]?-.9:0,.05,5);Gr.sc.add(raev.g);if(rv[1]){const p=rv[1];p.m.g.visible=true;p.x=1;p.z=4.6;p.rot=-.2;p.m.hale=99}}
  const nv=rv.map(p=>p===j?'dig':p.navn).join(' og ');
  setTimeout(()=>{if(S.fase==='slut')skaerm(`<div class="slut ${hvem}"><small>${v?'Du vandt':'Du tabte'}</small><b>${hvem==='hoens'?(aarsag==='sol'?'Solen står op!':'Ræven er afsløret!'):(aarsag==='kold'?'Æggene blev kolde':'Ræven tog gården')}</b><p>${hvem==='hoens'?(aarsag==='sol'?'I dagslys kan ræven ikke gemme sig.':'Hønsene kan sove trygt.'):(aarsag==='kold'?'Ingen nåede at fyre op i rugeriet.':'Der er kun fjer tilbage i sneen.')} ${rv.length>1?'Rævene var':'Ræven var'} ${esc(nv)}.</p><button class="stor" data-a="start">Spil igen</button><div class="to"><button data-a="menu">Menu</button></div></div>`,'slutsk')},hvem==='hoens'?2600:1900);return true}

/* ================= SKÆRM ================= */
let beT=0;function besked(a,b,t){$('bes').innerHTML=`<b>${esc(a)}</b><span>${esc(b||'')}</span>`;$('bes').className='on';beT=t||3}
const IK={opg:'<path d="M12 3c4 0 7 6 7 10.500a7 7 0 0 1-14 0C5 9 8 3 12 3z"/>',ring:'<path d="M12 3a2 2 0 0 1 2 2c3 1 4 4 4 7 0 3 1 4 2 5H4c1-1 2-2 2-5 0-3 1-6 4-7a2 2 0 0 1 2-2zM10 19h4a2 2 0 0 1-4 0z"/>',raab:'<path d="M3 10v4l3 .5L7 20h3l-1-5 9 4V5l-9 4.500zM20 9.500v5a3 3 0 0 0 0-5z"/>',pluk:'<path d="M20 4C12 4 6 9 5.500 16L4 20l1.500.500L7 17c7 0 12-5 13-13zM8 15c2-4 5-6 9-8-3 3-6 5-9 8z"/>',grav:'<path d="M4 18a8 7 0 0 1 16 0zM12 3l4 4h-2.500v3h-3V7H8z"/>',drill:'<path d="M13 2L5 13h5l-1 9 9-12h-6z"/>',fiks:'<path d="M20 7a5 5 0 0 1-7 5l-7 8-3-3 8-7a5 5 0 0 1 6-6.500L14 6.500l.500 3 3 .500z"/>',tud:'<path d="M4 4l4 2h8l4-2v9a8 8 0 0 1-16 0zM9 9a2.200 2.200 0 1 0 .01 0zM15 9a2.200 2.200 0 1 0 .01 0z"/>'};
const ik=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
function uiOpg(){const j=S.jeg;$('opgk').textContent=j.ude?'Du er ugle':`Opgaver ${j.opg.filter(o=>o.ok).length}/${j.opg.length}`;$('opg').innerHTML=(j.ude?'':j.raev?'<li class="hd">Lad, som om du arbejder</li>':'')+(j.ude?'':j.opg.map(o=>`<li class="${o.ok?'ok':''}">${V.STED[o.id].navn}<span>${(V.HUSE.find(h=>h.id===V.STED[o.id].hus)||(V.STED[o.id].hus?V.MOLLE:V.ZONER[0])).navn}</span></li>`).join(''))}
let sidUi='';function ui(){if(S.fase!=='spil')return;const j=S.jeg,H0=handling(),a=[];
  if(j.ude){a.push(['tud','tud',S.tudCd>0?Math.ceil(S.tudCd):'Tud',S.tudCd>0]);a.push(['spol','drill',S.spol>1?'Normal':'Spol frem',false])}
  else{if(H0)a.push([H0.a,H0.i,H0.t,false,'prim']);if(j.raev){const o=bytte();a.push(['pluk','pluk',j.cd>0?Math.ceil(j.cd):'Pluk',j.cd>0||!o,'rv']);if(huller()>=0)a.push(['grav','grav','Kryb ned',false]);a.push(['drill','drill',S.alarm?'I gang':S.alarmCd>0?Math.ceil(S.alarmCd):'Drilleri',!!S.alarm||S.alarmCd>0])}}
  const h=a.map(q=>`<button data-h="${q[0]}" class="${q[4]||''}" ${q[3]?'disabled':''}>${ik(q[1])}<b>${q[2]}</b></button>`).join('');if(h!==sidUi){$('kn').innerHTML=h;sidUi=h}
  $('alarm').className=S.alarm?'on':'';$('opgb').classList.toggle('lavt',!!S.alarm);if(S.alarm){const t=S.alarm.type==='varme'?`Æggene bliver kolde: <b>${Math.ceil(S.alarm.t)}</b>`:'Lygterne er ude: <b>værkstedet</b>';if($('alarm').innerHTML!==t)$('alarm').innerHTML=t}}
const huller=()=>V.HULLER.findIndex(h=>af(h,S.jeg)<1.7);
const bytte=()=>{let b=null,bd=1.9;for(const o of hoens()){const d=af(o,S.jeg);if(d<bd&&V.fri(o.x,o.z,S.jeg.x,S.jeg.z)){bd=d;b=o}}return b};
function handling(){const j=S.jeg;if(j.ude||Mini.aktiv)return null;const b=S.bunker.find(q=>af(q,j)<3&&V.fri(q.x,q.z,j.x,j.z));if(b)return{a:'raab',i:'raab',t:'Slå alarm',b};if(S.alarm&&af(V.STED[S.alarm.type],j)<1.9)return{a:'fiks',i:'fiks',t:'Reparer'};
  const o=j.opg.find(q=>!q.ok&&af(V.STED[q.id],j)<1.75);if(o)return{a:'opg',i:'opg',t:'Opgave',o};if(af(j,V.KLOKKE)<2.7&&j.ring&&!S.alarm&&S.rundeT>12)return{a:'ring',i:'ring',t:'Ring'};return null}
function goer(a){const j=S.jeg;if(S.fase!=='spil'||S.pause)return;Ly.start();const h=handling();
  if(a==='prim'){if(!h)return;a=h.a}
  if(a==='raab'&&h&&h.b)raad(j,h.b);else if(a==='ring'&&h&&h.a==='ring'){j.ring=0;raad(j,null)}
  else if(a==='opg'&&h&&h.o){const id=h.o.id;Mini.aabn(id,V.STED[id].navn,()=>opgaveKlar(j,id))}
  else if(a==='fiks'&&S.alarm){const id=S.alarm.type;Mini.aabn(id,V.STED[id].navn,()=>fikset())}
  else if(a==='pluk'){const o=bytte();if(j.raev&&o)pluk(j,o)}
  else if(a==='grav')kort('grav');
  else if(a==='drill'){$('drl').classList.toggle('on')}
  else if(a==='tud'&&!(S.tudCd>0)){S.tudCd=12;Ly.spil('tud');const u=S.uglep;let ramt=0;if(!j.raev)for(const r of raeve())if(af(r,u)<5.5){r.m.hale=5;ramt=1;for(const q of hoens())if(ser(q,r,13)){q.mist[r.i]=Math.min(2,q.mist[r.i]+.9)}}besked(ramt?'Halen stak frem!':'Uhuu!',ramt?'Hønsene i nærheden så det.':'Der var ingen ræv herunder.',2)}
  else if(a==='spol'){S.spol=S.spol>1?1:3}ui()}
$('kn').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.preventDefault();goer(b.dataset.h)});
$('drl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('drl').classList.remove('on');drilleri(b.dataset.d)});
$('minix').onclick=()=>{Mini.luk();ui()};
/* kort over gården */
let kortBg=null;function kort(m){S.kort=m||'se';$('kortv').classList.add('on');$('kortt').textContent=m==='grav'?'Hvor vil du krybe op?':'Gården';tegnKort()}
const lukKort=()=>{S.kort=null;$('kortv').classList.remove('on')};
const KS=11,KX=x=>(x+36)*KS,KZ=z=>(z+29)*KS;
function tegnKort(){const c=$('kortc');c.width=72*KS;c.height=57*KS;const g=c.getContext('2d');if(!kortBg){kortBg=document.createElement('canvas');kortBg.width=c.width;kortBg.height=c.height;const q=kortBg.getContext('2d');const j=V.jordKanvas,s=j.width/80;q.filter='brightness(.82) sepia(.25)';q.drawImage(j,4*s,5*s,72*s,57*s,0,0,c.width,c.height);q.filter='none';q.fillStyle='#8fb8d2';q.beginPath();q.ellipse(KX(V.DAM.x),KZ(V.DAM.z),V.DAM.rx*KS,V.DAM.rz*KS,0,0,TAU);q.fill();for(const t of V.traeer){if(Math.abs(t[0])>36||t[1]<-29||t[1]>28)continue;q.fillStyle='#4f7a66';q.beginPath();q.arc(KX(t[0]),KZ(t[1]),9*t[2],0,TAU);q.fill();q.fillStyle='rgba(255,255,255,.6)';q.beginPath();q.arc(KX(t[0])-2,KZ(t[1])-2,4*t[2],0,TAU);q.fill()}q.fillStyle='#2f7a5c';q.beginPath();q.arc(KX(V.GRAN.x),KZ(V.GRAN.z),20,0,TAU);q.fill();
    const F={stue:'#d8b888',lade:'#b0483a',rugeri:'#b8704a',drivhus:'#a8cfc4',mejeri:'#d8dfe4',vaerk:'#a08a7c'};q.lineWidth=5;for(const h of V.HUSE){q.fillStyle=F[h.id];q.fillRect(KX(h.x0),KZ(h.z0),(h.x1-h.x0)*KS,(h.z1-h.z0)*KS)}q.fillStyle='#d8c8a8';q.beginPath();q.arc(KX(V.MOLLE.x),KZ(V.MOLLE.z),V.MOLLE.r*KS,0,TAU);q.fill();q.strokeStyle='#3a2620';q.lineCap='round';for(const s of V.SEG){q.beginPath();q.moveTo(KX(s[0]),KZ(s[1]));q.lineTo(KX(s[2]),KZ(s[3]));q.stroke()}const d=V.HUSE[3];q.strokeStyle='#e8f4f0';q.strokeRect(KX(d.x0),KZ(d.z0),(d.x1-d.x0)*KS,(d.z1-d.z0)*KS);q.fillStyle='#e0b04a';q.beginPath();q.arc(KX(0),KZ(0),10,0,TAU);q.fill()}
  g.drawImage(kortBg,0,0);g.textAlign='center';g.textBaseline='middle';g.font='700 25px Grand,sans-serif';g.lineJoin='round';for(const h of[...V.HUSE,V.MOLLE,V.ZONER[0]]){const x=KX(h.x!=null?h.x:(h.x0+h.x1)/2),y=KZ(h.z!=null?h.z:(h.z0+h.z1)/2);g.strokeStyle='rgba(20,14,30,.85)';g.lineWidth=6;g.strokeText(h.navn,x,y);g.fillStyle='#fff8ea';g.fillText(h.navn,x,y)}
  const j=S.jeg;if(S.kort==='grav'){V.HULLER.forEach((h,i)=>{if(i===huller())return;const x=KX(h.x),y=KZ(h.z);g.fillStyle='#e96f1f';g.beginPath();g.arc(x,y,25,0,TAU);g.fill();g.strokeStyle='#fff3dc';g.lineWidth=5;g.stroke();g.fillStyle='#2a120a';g.beginPath();g.ellipse(x,y+3,13,9,0,0,TAU);g.fill()})}else if(!j.ude&&!S.alarm)for(const o of j.opg)if(!o.ok){const s=V.STED[o.id],x=KX(s.mx),y=KZ(s.mz)+(o.id==='korn'?26:0);g.fillStyle='#ffc23c';g.strokeStyle='#5a3410';g.lineWidth=4;g.beginPath();g.ellipse(x,y,12,15,0,0,TAU);g.fill();g.stroke()}
  if(S.alarm){const s=V.STED[S.alarm.type];g.fillStyle='#ff4a2a';g.strokeStyle='#fff3dc';g.lineWidth=5;g.beginPath();g.arc(KX(s.mx),KZ(s.mz),18,0,TAU);g.fill();g.stroke()}
  const p=j.ude?S.uglep:j;g.save();g.translate(KX(p.x),KZ(p.z));g.fillStyle='#fff8ea';g.strokeStyle='#14101e';g.lineWidth=5;g.beginPath();g.arc(0,0,14,0,TAU);g.fill();g.stroke();g.fillStyle=H.FARVER[j.far].a;g.beginPath();g.arc(0,0,8,0,TAU);g.fill();g.restore()}
$('kortv').addEventListener('click',e=>{if(e.target===$('kortc')&&S.kort==='grav'){const r=$('kortc').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*72-36,z=(e.clientY-r.top)/r.height*57-29,nu=huller();let b=-1,bd=7;V.HULLER.forEach((h,i)=>{const d=Math.hypot(h.x-x,h.z-z);if(i!==nu&&d<bd){bd=d;b=i}});if(b>=0&&nu>=0){lukKort();grav(S.jeg,b)}return}Ly.spil('klik');lukKort()});
$('bkort').onclick=()=>{Ly.start();S.kort?lukKort():kort()};
const lydknap=()=>{$('mute').classList.toggle('fra',!valg.lyd);$('mute').setAttribute('aria-label',valg.lyd?'Slå lyd fra':'Slå lyd til')};
$('mute').onclick=()=>{valg.lyd=!valg.lyd;LS.set('valg',valg);Ly.start();Ly.stum(!valg.lyd);lydknap()};lydknap();
$('pau').onclick=()=>{if(S.fase!=='spil')return;S.pause=true;Mini.luk();lukKort();skaerm('<div class="ark lav"><h2>Pause</h2><button class="stor" data-a="videre">Spil videre</button><div class="to"><button data-a="opgiv">Stop spillet</button></div></div>','fuld')};
$('opgk').onclick=()=>{S.opgT=0;$('opg').classList.toggle('skjul')};

/* ================= STYRING ================= */
const St={x:0,z:0,id:null},Ta={};
const js=$('js');js.addEventListener('pointerdown',e=>{if(St.id!=null)return;St.id=e.pointerId;St.ox=e.clientX;St.oy=e.clientY;try{js.setPointerCapture(e.pointerId)}catch(x){}const k=$('jk');k.style.left=e.clientX+'px';k.style.top=e.clientY+'px';k.classList.add('on');$('jp').style.transform='';Ly.start();$('drl').classList.remove('on')});
js.addEventListener('pointermove',e=>{if(e.pointerId!==St.id)return;let x=e.clientX-St.ox,y=e.clientY-St.oy;const l=Math.hypot(x,y),m=52;if(l>m){St.ox+=(x/l)*(l-m)*.25;St.oy+=(y/l)*(l-m)*.25;x*=m/l;y*=m/l}$('jp').style.transform=`translate(${x}px,${y}px)`;const q=Math.min(1,l/m);St.x=l>7?x/m/(q||1)*q:0;St.z=l>7?y/m:0});
const slip=e=>{if(e.pointerId!==St.id)return;St.id=null;St.x=St.z=0;$('jk').classList.remove('on')};js.addEventListener('pointerup',slip);js.addEventListener('pointercancel',slip);js.addEventListener('lostpointercapture',slip);
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)&&S.fase==='spil')e.preventDefault();if(e.repeat)return;Ta[k]=1;if(S.fase==='spil'&&!Mini.aktiv){if(k===' '||k==='e')goer('prim');if(k==='q')goer(S.jeg.ude?'tud':'pluk');if(k==='f'&&S.jeg.raev&&huller()>=0)goer('grav');if(k==='r'&&S.jeg.raev)goer('drill');if(k==='m'||k==='tab'){e.preventDefault();$('bkort').onclick()}}if(k==='escape'){if(Mini.aktiv)Mini.luk();else if(S.kort)lukKort();else if(S.fase==='spil')$('pau').onclick()}if(S.fase==='raad'&&k===' ')S.R&&(S.R.vent=0)});
addEventListener('keyup',e=>{delete Ta[e.key.toLowerCase()]});addEventListener('blur',()=>{for(const k in Ta)delete Ta[k]});
function styr(){let x=St.x,z=St.z;if(Ta.arrowleft||Ta.a)x-=1;if(Ta.arrowright||Ta.d)x+=1;if(Ta.arrowup||Ta.w)z-=1;if(Ta.arrowdown||Ta.s)z+=1;return[x,z]}

/* ================= KAMERA ================= */
const K={p:new V3(0,14,14),l:new V3(),fov:40},Kp=new V3(),Kl=new V3();let snap=true;const kamSnap=()=>{snap=true};
function kamera(dt){const st=Gr.staa,as=Gr.wh[0]/Gr.wh[1];let fov=40,bl=3.4;const t=S.t0;
  if(S.fase==='menu'){if(S.valgHoene){Kp.set(.2,1.75,st?12.4:11);Kl.set(0,st?-.25:1.0,6.6);fov=st?42:30}else{const a=Math.sin(t*.11)*.34;Kp.set(Math.sin(a)*11,st?2.3:2.2,st?11.6:12);Kl.set(0,st?3.3:2.5,0);fov=st?66:46}bl=2}
  else if(S.fase==='intro'){const k=glat(0,1.6,S.introT);Kp.set(lerp(1.6,.2,k),lerp(1.3,1.75,k),lerp(9,st?11.4:10.4,k));Kl.set(0,st?.55:1.05,5.6);fov=st?40:34;bl=6}
  else if(S.fase==='raad'&&S.R&&S.R.trin!=='ind'){const h=V.HH,q=S.R,n=q.raekker.length,dm=q.trin==='dom'&&q.ud;if(dm){const e=S.R.ud;Kp.set(h.x+.4,2.0,h.z+(st?8.6:7.6));Kl.set(h.x,st?.7:1.25,h.z+3);fov=st?44:36}else{const br=Math.max(...q.raekker.map(r=>r.b)),hy=q.raekker[n-1].y+2.6;fov=st?46:38;const v=Math.tan(fov*PI/360),d=Math.max(br/2/(v*as)+.8,hy/2/v/(st?.44:innerHeight<=560?.62:.50));Kp.set(h.x+Math.sin(t*.3)*.25,hy*.55+.8,h.z+d);Kl.set(h.x,st?hy*.5-d*v*.36:hy*.5-d*v*(innerHeight<=560?.18:.46),h.z);if(!st&&innerHeight<=560){const sk=d*v*as*.48;Kp.x+=sk;Kl.x+=sk}if(q.taler&&q.taler.px){Kl.x+=(q.taler.px.x-h.x)*.12;Kp.x+=(q.taler.px.x-h.x)*.1}}bl=2.6}
  else if(S.fase==='slut'){const k=glat(0,6,S.slutT);if(S.slut.hvem==='hoens'){Kp.set(Math.sin(t*.14)*1.2,lerp(2.1,2.6,k),lerp(st?11.2:10.5,st?12.6:12,k));Kl.set(0,st?2.6:1.9,0);fov=st?64:46}else{Kp.set(lerp(1.4,.3,k),lerp(1.2,1.5,k),lerp(9.4,st?12:10.6,k));Kl.set(0,st?.8:1.2,5);fov=st?44:36}bl=2}
  else{const p=S.jeg.ude?S.uglep:S.jeg,q=S.jeg.ude?1.25:S.alarm&&S.alarm.type==='lygte'&&!S.jeg.raev?.88:1,z=(st?1.17:.94)*q,e=S.ryst>0?S.ryst*.5:0;const vx=S.jeg.ude?0:S.jeg.vx*.22,vz=S.jeg.ude?0:S.jeg.vz*.22;Kp.set(p.x+vx+Math.sin(t*61)*e,15.2*z,p.z+vz+(st?10.4:11)*z+Math.cos(t*53)*e);Kl.set(p.x+vx,.6,p.z+vz+(st?.8:.2));fov=st?46:40;bl=7}
  const k=snap?1:1-Math.exp(-dt*bl);snap=false;K.p.lerp(Kp,k);K.l.lerp(Kl,k);K.fov=lerp(K.fov,fov,k);Gr.ka.position.copy(K.p);Gr.ka.lookAt(K.l);if(Math.abs(Gr.ka.fov-K.fov)>.01){Gr.ka.fov=K.fov;Gr.ka.updateProjectionMatrix()}}

/* ================= HVERT BILLEDE ================= */
function trin(dt){/* spillets gang */
  S.t+=dt;S.rundeT+=dt;const j=S.jeg;if(S.opgT>0){S.opgT-=dt;if(S.opgT<=0)$('opg').classList.add('skjul')}S.alarmCd=Math.max(0,S.alarmCd-dt);S.tudCd=Math.max(0,(S.tudCd||0)-dt);if(!S.alarm){S.nat+=dt/620;if(S.nat>=1){slut('hoens','sol');return}}
  if(S.alarm&&S.alarm.type==='varme'){S.alarm.t-=dt;if(S.alarm.t<=0){slut('raev','kold');return}const s=Math.ceil(S.alarm.t);if(s!==S.sT){S.sT=s;Ly.spil('tik');if(s%8===0)Ly.spil('alarm')}}
  for(const p of levende())if(p.bot){bot(p,dt);if(S.fase!=='spil')return}
  if(!j.ude){const[x,z]=Mini.aktiv||S.kort?[0,0]:styr();flyt(j,x,z,dt,4.0);if(j.raev&&!S.alarmStop)j.cd=Math.max(0,j.cd-dt*(Mini.aktiv?0:1))}
  else{const[x,z]=S.kort?[0,0]:styr(),u=S.uglep;const l=Math.max(1,Math.hypot(x,z));u.vx=lerp(u.vx||0,x/l*8.500,1-Math.exp(-dt/S.spol*4));u.vz=lerp(u.vz||0,z/l*8.500,1-Math.exp(-dt/S.spol*4));u.x=clamp(u.x+u.vx*dt/S.spol,-35,35);u.z=clamp(u.z+u.vz*dt/S.spol,-28,27)}
  for(const p of S.hs)p.pote=Math.max(0,p.pote-dt);iagttag(dt)}
function opdater(dt){S.t0=(S.t0||0)+dt;U.uTid.value+=dt;const j=S.jeg;if(beT>0){beT-=dt;if(beT<=0)$('bes').className=''}S.ryst=Math.max(0,(S.ryst||0)-dt);
  if(S.fase==='spil'&&!S.pause){let r=dt*(j.ude?S.spol:1);while(r>1e-5&&S.fase==='spil'){const q=Math.min(r,.04);trin(q);r-=q}}
  if(S.fase==='intro')S.introT+=dt;if(S.fase==='slut')S.slutT+=dt;
  if(S.fase==='raad'&&S.R){const R0=S.R;R0.t+=dt;if(R0.trin==='tale'){R0.vent-=dt;if(R0.vent<=0)naesteUd()}
    else if(R0.trin==='taeller'){R0.naeste-=dt;if(R0.naeste<=0){const i=R0.orden.shift();if(i==null){if(R0.t>.6&&!R0.faerdig){R0.faerdig=1;R0.naeste=.9}else afgoer()}else{R0.stemmer[i]=R0.fuld[i];Ly.spil('stemme');S.hs[i].m.hop=.5;const n=R0.stemmer.filter(v=>v===-1).length;$('rk').innerHTML=`<div class="hint">Stemmerne tælles${n?` · ingen: ${n}`:''}</div>`;raadKort();R0.naeste=.34}}}
    else if(R0.trin==='dom'){if(!R0.ud){if(R0.t>2.6)raadUd()}else{if(!R0.vist&&R0.t>1.9)domVis();if(R0.t>5.4)raadUd()}}}
  /* figurer */
  const fg=S.fase,mor=S.alarm&&S.alarm.type==='lygte',uL=U.uL.value;let li=0;
  S.synR=lerp(S.synR||12,mor?(j.raev?9.5:5):j.raev?12:11,1-Math.exp(-dt*3));U.uLysK.value=lerp(U.uLysK.value,mor?.07:1,1-Math.exp(-dt*(mor?5:2)));Gr.storm=lerp(Gr.storm,mor?1:0,1-Math.exp(-dt*1.6));V.sneU.uStorm.value=Gr.storm;Gr.ud.uFare.value=lerp(Gr.ud.uFare.value,S.alarm&&S.alarm.type==='varme'?1:0,1-Math.exp(-dt*3));if(V.mKaede)V.mKaede.color.setScalar(.15+2.6*U.uLysK.value*(.86+.14*Math.sin(U.uTid.value*3)));V.M.rude.color.setScalar(.12+1.38*U.uLysK.value);V.M.glod.color.setScalar(.4+2.2*U.uLysK.value);for(const q of V.tage)if(q.mt){q.mt.rude.color.copy(V.M.rude.color);q.mt.glod.color.copy(V.M.glod.color)}
  const skj=fg==='spil'&&!j.ude;U.uSkjul.value=skj?1:0;if(skj)Gr.syn(j.x,j.z,S.synR);
  for(const p of S.hs){const m=p.m;let y=.05;
    if(fg==='raad'&&p.px&&S.R){y=p.px.y;if(S.R.trin==='dom'&&S.R.ud===p){const k=glat(.15,1.2,S.R.t);p.x=lerp(p.px.x,V.HH.x,k);p.z=lerp(p.px.z,V.HH.z+3,k);y=lerp(p.px.y,.05,k)+Math.sin(k*PI)*.8;p.rot=lerp(p.rot,.15,k)}p.y3=y}
    else if(fg==='spil'&&skj&&p!==j&&!p.ude){const s=af(p,j),v=s<S.synR*.99&&V.fri(j.x,j.z,p.x,p.z);p.syn=lerp(p.syn==null?1:p.syn,v?1:0,1-Math.exp(-dt*12));m.g.visible=p.syn>.25;m.skilt.material.opacity=p.syn}else if(m.skilt.material.opacity<1)m.skilt.material.opacity=1;
    if(fg==='raad'&&S.R&&S.R.trin==='dom')m.skilt.material.opacity=0;if(!m.g.visible)continue;m.g.position.set(p.x,y,p.z);m.g.rotation.y=p.rot;if(fg==='slut'&&S.slut.hvem==='hoens'){if(m.hop<=0&&R()<dt*1.1){m.hop=1;m.flaks=.6}}if(fg==='menu'&&p!==j&&m.hop<=0&&R()<dt*.09)m.hop=.6;
    m.dyr(dt,p.fart||0,fg==='spil'&&p.arb>0||(p===j&&Mini.aktiv));if(p===j&&j.raev&&fg==='intro')m.hale=1;
    if(li<G.Tx.NL){const c=Math.cos(p.rot),n=Math.sin(p.rot);uL[li].set(p.x+c*.6+n*.34,p.z-n*.6+c*.34,fg==='raad'?.8:.5,(fg==='raad'?.22:fg==='menu'||fg==='slut'?.26:p===j?.62:.40)*(mor?.72:1));li++}}
  if(raev){raev.dyr(dt);if(S.R&&S.R.ud){raev.g.position.set(S.R.ud.x,.05,S.R.ud.z);raev.g.rotation.y=Math.sin(S.t0*1.2)*.25}uL[li]&&uL[li++].set(raev.g.position.x+.9,raev.g.position.z+1.5,.3,.6)}
  if(fg==='raad'&&S.R&&S.R.trin!=='ind'&&li<G.Tx.NL-1){const s=Math.sin(S.t0*1.1)*.10;V.hhLygte.rotation.z=s;uL[li++].set(V.HH.x+1.4+s*2.5,V.HH.z+4.6,.030,1.25);uL[li++].set(V.HH.x-1,V.HH.z-2.6,.08,.6)}
  if(j.ude&&fg==='spil'){const u=S.uglep;ugle.g.visible=true;ugle.g.position.x=u.x;ugle.g.position.z=u.z;ugle.g.position.y=lerp(ugle.g.position.y,4.4,1-Math.exp(-dt*2));const v=Math.hypot(u.vx||0,u.vz||0);if(v>.5){const a=Math.atan2(u.vx,u.vz);let d=((a-ugle.g.rotation.y+PI*3)%TAU)-PI;ugle.g.rotation.y+=d*Math.min(1,dt*6)}ugle.dyr(dt,v)}
  for(;li<G.Tx.NL;li++)uL[li].w=0;
  /* guldæg, pil og tage */
  const vis=fg==='spil'&&!j.ude;let nm=null,nd=1e9;for(const k in V.STED){const s=V.STED[k],o=s.maerke,a=vis&&(s.alarm?S.alarm&&S.alarm.type===k:j.opg.some(q=>q.id===k&&!q.ok));o.visible=!!a;if(a){o.position.y=(k==='korn'?2.6:1.95)+Math.sin(S.t0*2.4+s.mx)*.12;o.rotation.y=S.t0*1.4;const d=af(j,s);const pr=s.alarm?d-1000:d;if(pr<nd){nd=pr;nm=s}}}
  pil.visible=!!(vis&&nm&&af(j,nm)>3.2&&!(j.raev&&!S.alarm));if(pil.visible){const a=Math.atan2(nm.x-j.x,nm.z-j.z),r=1.35+Math.sin(S.t0*4)*.07;pil.position.set(j.x+Math.sin(a)*r,.14,j.z+Math.cos(a)*r);pil.rotation.y=a}
  const f=fg==='spil'?(j.ude?S.uglep:j):null;for(const q of V.tage){let m=1;if(f){const h=q.h,ind=f.x>h.x0-.2&&f.x<h.x1+.2&&f.z>h.z0-.2&&f.z<h.z1+.6;const bag=f.x>h.x0-1&&f.x<h.x1+1&&f.z>h.z0-(h.hoj||6.4)&&f.z<=h.z0;m=ind?0:bag?(q.fast?1:.16):1}if((fg==='menu'||fg==='slut')&&q.h.id==='molle')m=0;q.a=lerp(q.a,m,1-Math.exp(-dt*7));if(q.fast)continue;const tr=q.a<.985;q.g.visible=q.a>.02;if(q.tr!==tr||tr){q.tr=tr;for(const k in q.mt){const w=q.mt[k];if(k==='glas'){w.opacity=.16*q.a;continue}if(w.transparent!==tr){w.transparent=tr;w.needsUpdate=true}w.opacity=q.a}for(const w of q.ms)w.castShadow=w.material!==q.mt.glas&&w.material!==q.mt.rude&&w.material!==q.mt.glod&&q.a>.5}}
  for(const a of V.anim)a(U.uTid.value,dt);fjer.dyr(dt);if(V.kvaern&&Mini.aktiv&&Mini.aktiv.id==='korn')V.kvaern.rotation.y+=dt*2;
  /* tid på natten */
  const mål=fg==='slut'?(S.slut.hvem==='hoens'?1:.12):fg==='spil'||fg==='raad'?Math.min(.62,S.nat*.62):.06;S.sol=lerp(S.sol==null?mål:S.sol,mål,1-Math.exp(-dt*(fg==='slut'?.75:1.2)));Gr.tid(S.sol);
  kamera(dt);const c=fg==='spil'?f:fg==='raad'&&S.R&&S.R.trin!=='ind'?V.HH:{x:0,z:0};Gr.skygger(c.x,c.z);V.sneU.uC.value.set(K.l.x,0,K.l.z);{const h=f&&!j.ude?V.tage.find(q=>q.a<.5&&!q.fast&&q.h.id!=='klokke'):null,w=V.sneU.uHus.value;h?w.set(h.h.x0,h.h.z0,h.h.x1,h.h.z1):w.set(0,0,0,0)}V.sne.visible=!(fg==='raad'&&S.R&&S.R.trin!=='ind');if(fg==='raad'&&S.R&&S.R.trin!=='ind'){Gr.maane.intensity=.35;Gr.hemi.intensity=.55;Gr.hemi.color.set('#ffd9a8');Gr.hemi.groundColor.set('#5a3a34')}V.himmel.position.copy(K.p);V.himmel.visible=!(fg==='raad'&&S.R&&S.R.trin!=='ind');
  const iv=fg==='raad'&&S.R&&S.R.trin==='ind'&&S.R.t>1.35?0:2;Gr.ud.uIris.value=lerp(Gr.ud.uIris.value,iv,1-Math.exp(-dt*(iv?2.2:9)));
  /* talebobbel */
  if(S.R&&S.R.taler&&S.R.taler.px){const p=S.R.taler,v=new V3(p.px.x,p.px.y+1.95,p.px.z).project(Gr.ka),w=Gr.wh[0],b=$('boble'),bw=Math.min(300,w-24);b.style.maxWidth=bw+'px';const x=clamp((v.x*.5+.5)*w,20,w-20),r=b.getBoundingClientRect().width||bw,l=clamp(x-r/2,10,w-r-10);b.style.left=l+'px';b.style.top=Math.max(76,(-v.y*.5+.5)*Gr.wh[1])+'px';b.style.setProperty('--hx',clamp(x-l,20,r-20)+'px')}
  if(fg==='spil'){ui();const n=$('natm');n.style.setProperty('--n',(S.nat*100).toFixed(1)+'%');n.classList.toggle('stop',!!S.alarm);if(S.natPuls>0){S.natPuls-=dt;n.classList.add('puls')}else n.classList.remove('puls');if(S.kort)tegnKort()}
  Mini.dyr(dt)}
let sid=0,maal=[],trap=0;function loop(t){requestAnimationFrame(loop);if(S.test)return;const d=(t-sid)/1000;sid=t;if(document.hidden)return;const dt=Math.min(.06,Math.max(.001,d));opdater(dt);Gr.tegn();
  /* skru selv ned, hvis telefonen ikke kan følge med */
  if(d<.2)maal.push(d);if(maal.length>=90){const s=maal.slice().sort((a,b)=>a-b)[60];maal=[];if(s>.0245&&trap<4){trap++;Gr.kval=Math.max(.5,Gr.kval*.82);Gr.str()}}}
addEventListener('resize',()=>{if(Gr.str){Gr.str();kamSnap();if(S.fase==='raad'&&S.R&&S.R.trin!=='ind'){/* ny opstilling */const q=POS();V.saetPinde(q.ra);S.R.raekker=q.ra;const l=levende();[S.R.af,...l.filter(p=>p!==S.R.af)].forEach((p,i)=>{if(!q.P[i])return;const c=q.P[i];p.px={x:V.HH.x+c.x,y:c.y,z:V.HH.z+c.z};p.x=p.px.x;p.z=p.px.z})}}});
try{if('serviceWorker' in navigator&&isSecureContext&&!location.hostname.startsWith('127.'))navigator.serviceWorker.register('../../sw.js',{scope:'../../'}).catch(()=>{})}catch(e){}
S.raadNu=()=>{$('kald').className='';raadInd()};G.Falsk={S,valg,opdater,nyt,spilStart,pluk,raad,drilleri,opgaveKlar,goer,menu,slut,vej,ramt,hoens,raeve,levende,fikset,St,kamSnap,stemNu,saetHoens,ui};
/* start, når skriften er klar */
const go=()=>{try{init();$('load').remove()}catch(e){console.error(e);$('load').innerHTML='<p>Spillet kunne ikke starte her.<br>Telefonen skal kunne vise 3D (WebGL 2).</p><a href="../../">Tilbage til Spil</a>'}};
Promise.race([Promise.all([document.fonts.load('700 20px Grand'),document.fonts.load('500 20px Tekst')]),new Promise(r=>setTimeout(r,2500))]).then(()=>setTimeout(go,60),go);
})(window);
