/* Falsk Høne – selve spillet: roller, computerhøns, rådslagning, skærm */
(function(G){
'use strict';
const {U,lerp,clamp,glat,PI,TAU}=G.Tx,V=G.Verden,H=G.Hoens,Gr=G.Grafik,Ly=G.Lyd,Mini=G.Mini,Net=G.Net,V3=T.Vector3;
const $=i=>document.getElementById(i),R=Math.random,vaelg=a=>a[Math.floor(R()*a.length)],bland=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},af=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('falsk_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('falsk_'+k,JSON.stringify(v))}catch(e){}}};
const NORMAL=Object.keys(V.STED).filter(k=>!V.STED[k].alarm);
const valg=Object.assign({rolle:'tilf',raeve:1,niv:1,far:0,hat:1,grafik:'flot',lyd:true},LS.get('valg',{}));
let jegNavn='Henriette';try{const a=JSON.parse(localStorage.getItem('spil.aktiv')||'null'),p=JSON.parse(localStorage.getItem('spil.spillere')||'[]').find(q=>q.id===a);if(p)jegNavn=p.navn.slice(0,12)}catch(e){}if(valg.navn)jegNavn=valg.navn;
const NIV=[{n:'Let',cd:34,hale:7,saa:.55,set:9.5,drill:62},{n:'Mellem',cd:26,hale:4.5,saa:.4,set:8.5,drill:48},{n:'Svær',cd:20,hale:2.2,saa:.25,set:7.6,drill:38}];
const S={fase:'load',hs:[],bunker:[],t:0,nat:0,niv:valg.niv,antalR:valg.raeve,mp:null,bunkeNr:0};G.S=S;
/* mp = spil sammen. Værten regner hele spillet ud; gæsterne sender, hvad de gør, og får at vide, hvad der sker. */
const gaest=()=>!!S.mp&&!S.mp.v,tilAlle=d=>{if(S.mp&&S.mp.v)Net.send(d)},tilP=(p,d)=>{if(S.mp&&S.mp.v&&p.nid!=null)Net.send(d,p.nid)};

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
function saetHoens(liste,mig){for(const p of S.hs)p.m.fjern();S.hs=[];if(!liste)liste=fyldOp([{navn:jegNavn,far:valg.far,hat:valg.hat,men:1}],valg.raeve===2?10:8);
  liste.forEach((q,i)=>{const m=H.Hoene({navn:q.navn,farve:q.far,hat:q.hat});Gr.sc.add(m.g);const p={i,navn:q.navn,far:q.far,hat:q.hat,m,men:!!q.men,nid:q.nid==null?null:q.nid,bot:!q.men,x:0,z:0,vx:0,vz:0,rot:0,fart:0,sidst:0,tone:i*1.3%5-2};p.bil=portraet(m);S.hs.push(p)});S.jeg=S.hs[mig||0]}
/* rigtige spillere først (hver sin farve og sit navn), og så computerhøns til resten */
function fyldOp(men,n){const far=new Set(),nv=new Set(),ud=[];for(const q of men){let f=q.far%10;while(far.has(f))f=(f+1)%10;far.add(f);let a=q.navn,k=2;while(nv.has(a.toLowerCase()))a=q.navn.slice(0,10)+' '+k++;nv.add(a.toLowerCase());ud.push({navn:a,far:f,hat:q.hat%H.HATTE.length,men:1,nid:q.nid})}
  const fr=bland([...Array(10).keys()].filter(i=>!far.has(i))),na=bland(H.NAVNE.filter(x=>!nv.has(x.toLowerCase())));for(let i=ud.length;i<n;i++){const f=fr.pop();ud.push({navn:na.pop(),far:f,hat:(i*5+f)%H.HATTE.length})}return ud}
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
function menu(){if(S.mp){forlad();return}S.fase='menu';$('skriv').className='';$('vent').className='';S.R=null;$('boble').className='';$('dom').className='';$('kald').className='';S.t=0;Mini.luk();U.uSkjul.value=0;U.uLysK.value=1;Gr.storm=0;V.sneU.uStorm.value=0;Gr.ud.uFare.value=0;Ly.storm(0);Ly.tema('menu');rydBunker();$('hud').classList.remove('on');$('raad').classList.remove('on');tit=tit||titel();ugle.g.visible=false;if(raev){raev.fjern();raev=null}
  S.hs.forEach((p,i)=>{p.ude=false;p.raev=false;p.bot=!p.men;p.m.g.visible=true;p.m.g.scale.setScalar(1);p.m.skilt.visible=false;p.m.hale=0;const a=(i/S.hs.length)*TAU;p.x=Math.sin(a)*(2.4+i%3*.6);p.z=4.4+Math.cos(a)*1.4;p.rot=(R()-.5)*1.6;p.fart=0;p.vx=p.vz=0;p.sti=null});const j=S.jeg;j.x=0;j.z=6.6;j.rot=0;
  const s=LS.get('stat',{});tegnMenu(s)}
const seg=(k,ops,v)=>`<div class="seg" role="group">${ops.map(([a,b])=>`<button data-k="${k}" data-v="${a}" class="${String(v)===String(a)?'on':''}">${b}</button>`).join('')}</div>`;
function tegnMenu(s){s=s||LS.get('stat',{});skaerm(`<img class="tit" src="${tit}" alt="Falsk Høne"><div class="bund"><div class="ka">
  <div class="ra"><span>Du er</span>${seg('rolle',[['tilf','Tilfældig'],['hoene','Høne'],['raev','Ræv']],valg.rolle)}</div>
  <div class="ra"><span>Ræve</span>${seg('raeve',[[1,'1 af 8'],[2,'2 af 10']],valg.raeve)}</div>
  <div class="ra"><span>Modstand</span>${seg('niv',[[0,'Let'],[1,'Mellem'],[2,'Svær']],valg.niv)}</div></div>
  <button class="stor" data-a="start">Spil</button><button class="sam" data-a="sammen">Spil sammen</button><div class="to"><button data-a="hoene">Din høne</button><button data-a="hjaelp">Regler</button><button data-a="mere">Mere</button></div></div>`,'menu')}
function hjaelp(){skaerm(`<div class="ark"><h2>Sådan spiller du</h2>
  <p>Alle på gården er høns i strikkede trøjer. Men én af dem er en ræv i forklædning.</p>
  <div class="reg"><b>Er du høne?</b><ul><li>Find guldæggene, og løs dine opgaver. Hver opgave får natten til at gå hurtigere. Når solen står op, har hønsene vundet.</li><li>Finder du en bunke fjer, så slå alarm. Så mødes alle i hønsehuset og stemmer én ud.</li><li>Hold øje med sneen: Når ræven har plukket nogen, sætter den potespor. Nogle gange stikker halen også frem.</li></ul></div>
  <div class="reg"><b>Er du ræv?</b><ul><li>Pluk hønsene én ad gangen, når ingen ser det. Du vinder, når der kun er én høne tilbage pr. ræv.</li><li>Kryb gennem rævegravene for at komme hurtigt væk.</li><li>Sluk lygterne, eller lad æggene blive kolde. Imens står natten stille.</li></ul></div>
  <div class="reg"><b>Spil sammen</b><ul><li>Tryk på Spil sammen, og lav et nyt spil. Send invitationen, eller sig koden højt. I kan være op til 10, hver på sin telefon.</li><li>Den, der laver spillet, skal holde det åbent, til I er færdige.</li></ul></div>
  <p>Styr med tommelfingeren i venstre side. På computer: piletaster eller WASD, mellemrum for handling, Q for at plukke.</p>
  <button class="stor" data-a="menu">Tilbage</button></div>`,'fuld')}
function dinHoene(){skaerm(`<div class="ark lav"><h2>Din høne</h2><label class="nv"><span class="ov">Navn</span><input id="nvn" maxlength="12" autocomplete="off" value="${esc(jegNavn)}"></label><div class="ov">Trøje</div><div class="farver">${H.FARVER.map((f,i)=>`<button data-far="${i}" class="${valg.far===i?'on':''}" aria-label="${f.n}" style="background:repeating-linear-gradient(90deg,${f.b} 0 5px,transparent 5px 12px) 0 46%/100% 6px no-repeat,linear-gradient(${f.a} 34%,${f.c} 34% 40%,${f.a} 40% 58%,${f.c} 58% 64%,${f.a} 64%)"></button>`).join('')}</div><div class="ov">På hovedet</div><div class="hat">${H.HATTE.map((h,i)=>`<button data-hat="${i}" class="${valg.hat===i?'on':''}">${['Ingenting','Hue','Stråhat','Sydvest','Tørklæde','Ørevarmere'][i]}</button>`).join('')}</div><button class="stor" data-a="menu">Færdig</button></div>`,'hoene')}
function mere(){const s=LS.get('stat',{});skaerm(`<div class="ark lav"><h2>Mere</h2><div class="ra"><span>Grafik</span>${seg('grafik',[['flot','Flot'],['hurtig','Hurtig']],valg.grafik)}</div><p class="sm">Vælg Hurtig på en ældre tablet. Spillet starter forfra, når du skifter.</p><div class="ra"><span>Lyd</span>${seg('lyd',[[true,'Til'],[false,'Fra']],valg.lyd)}</div>
  <table><tr><th></th><th>Spillet</th><th>Vundet</th></tr><tr><td>Som høne</td><td>${s.hs||0}</td><td>${s.hv||0}</td></tr><tr><td>Som ræv</td><td>${s.rs||0}</td><td>${s.rv||0}</td></tr></table><button class="stor" data-a="menu">Tilbage</button></div>`,'fuld')}
$('ui').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Ly.start();Ly.spil('klik');const d=b.dataset;
  if(d.k){const v=d.k==='raeve'||d.k==='niv'||d.k==='kun'?+d.v:d.k==='lyd'?d.v==='true':d.v;const gl=valg[d.k];valg[d.k]=v;LS.set('valg',valg);if(S.mp)tegnLobby();else if(d.k==='raeve'&&gl!==v){saetHoens();menu()}else if(d.k==='grafik'){if(gl!==v)location.reload()}else if(d.k==='lyd'){Ly.stum(!v);lydknap();mere()}else tegnMenu();return}
  if(d.far!=null||d.hat!=null){if(d.far!=null)valg.far=+d.far;else valg.hat=+d.hat;LS.set('valg',valg);const f=S.fase;saetHoens();menu();S.fase=f;S.valgHoene=1;dinHoene();S.jeg.m.hop=1;return}
  const a=d.a;const ni=$('nvn');if(ni){const w=ni.value.trim().slice(0,12);if(w&&w!==jegNavn){jegNavn=valg.navn=w;LS.set('valg',valg);saetHoens()}}if(a==='start')nyt();else if(a==='hoene'){S.valgHoene=1;dinHoene()}else if(a==='hjaelp')hjaelp();else if(a==='mere')mere();else if(a==='menu'){S.valgHoene=0;if(S.mp||S.fase!=='menu')menu();else tegnMenu()}else if(a==='videre'){S.pause=false;luk()}else if(a==='opgiv'){S.pause=false;menu()}else if(a==='sammen')sammen();else if(a==='opret')opret();else if(a==='ind')gaaInd();else if(a==='igen'){S.kodeFelt=Net.sidstePlads();gaaInd()}else if(a==='inviter')inviter(b);else if(a==='mpstart')nyt();else if(a==='lobby')tilLobby();else if(a==='klar'){luk();spilStart()}});

/* ================= NYT SPIL ================= */
function nulstil(){const n=S.hs.length;for(const p of S.hs)Object.assign(p,{raev:false,ude:false,hist:[],set:{},vidne:null,mist:Array(n).fill(0),cd:0,sti:null,maal:null,til:'ny',vent:0,ring:1,opg:[],arb:0,pote:0,cdH:0,sidst:0,trov:1,net:null,bot:!p.men,naaet:0,flugt:0});
  Object.assign(S,{nat:0,t:0,alarm:null,alarmCd:22,drab:null,pub:Array(n).fill(0),slut:null,raader:0,plukket:0,spol:1,afsl:0,cdD:18,R:null,pause:false,tudCd:0});rydBunker()}
function nyt(){S.valgHoene=0;if(S.mp){if(S.mp.med.filter(q=>!q.vaek).length<2){tilLobby();return}holdMp()}S.niv=valg.niv;S.antalR=valg.raeve;nulstil();const hs=S.hs,n=hs.length,nr=valg.raeve;
  let r;if(S.mp){const k=[...new Set(bland(hs.flatMap(p=>p.men?[p.i,p.i]:valg.kun?[]:[p.i])))];r=[...k,...bland(hs.filter(p=>!p.men).map(p=>p.i))].slice(0,nr)}
  else if(valg.rolle==='raev')r=[0,...bland([...Array(n-1).keys()].map(i=>i+1)).slice(0,nr-1)];else if(valg.rolle==='hoene')r=bland([...Array(n-1).keys()].map(i=>i+1)).slice(0,nr);else r=bland([...Array(n).keys()]).slice(0,nr);r.forEach(i=>hs[i].raev=true);
  for(const p of hs)p.opg=bland(NORMAL).slice(0,5).map(id=>({id,ok:0}));
  if(S.mp){Net.raa({t:'laas',v:true});for(const p of hs)if(p.nid!=null)sendStart(p)}intro()}
function intro(){const hs=S.hs;S.fase='intro';S.introT=0;Ly.tema('gaard');$('hud').classList.remove('on');U.uSkjul.value=0;ugle.g.visible=false;if(raev){raev.fjern();raev=null}const j=S.jeg;hs.forEach(p=>{p.m.skilt.visible=false;p.m.hale=0;p.m.g.visible=p===j||(j.raev&&p.raev)});j.x=0;j.z=6;j.rot=0;let k=null;if(j.raev)hs.forEach(p=>{if(p!==j&&p.raev){p.x=1.7;p.z=5.4;p.rot=-.2;k=p}});
  if(j.raev){Ly.spil('raev');j.m.hale=99}else Ly.spil('sejr');
  skaerm(`<div class="rolle ${j.raev?'rv':''}"><small>I nat er du</small><b>${j.raev?'Ræven':'Høne'}</b><p>${j.raev?(k?`Du og ${esc(k.navn)} er ræve. Pluk hønsene, når ingen ser det, og bland jer med flokken.`:'Pluk hønsene, når ingen ser det, og bland dig med flokken.'):`Der er ${S.antalR===2?'to ræve':'en ræv'} i flokken. Løs dine opgaver, og hold øje med de andre.`}</p>${S.mp?`<p class="vn">${j.raev?'Vis ikke skærmen til de andre!':'Om lidt går I ud i sneen.'}</p>`:'<button class="stor" data-a="klar">Ud i sneen</button>'}</div>`,'intro')}
function rydBunker(){for(const b of S.bunker)Gr.sc.remove(b.g);S.bunker=[]}
function spilStart(){const l=levende(),n=l.length,off=R()*TAU,pos=l.map((p,i)=>{const a=off+i/n*TAU;return[p.i,+(Math.sin(a)*3).toFixed(2),+(Math.cos(a)*2.7).toFixed(2),+(a+PI).toFixed(2)]});
  l.forEach(p=>{p.sti=null;p.til='ny';p.vent=.6+R()*1.6;p.cd=NIV[S.niv].cd*(p.bot?.75:.55);p.set={};p.vidne=null;p.maalB=null});S.drab=null;S.alarmCd=Math.max(S.alarmCd,16);tilAlle({e:'runde',pos,n:S.nat,c:S.alarmCd});runde(pos)}
function runde(pos){if(S.mp)luk();S.fase='spil';S.pause=false;S.rundeT=0;Ly.tema('gaard');rydBunker();for(const[i,x,z,rot]of pos){const p=S.hs[i];Object.assign(p,{x,z,rot,vx:0,vz:0,fart:0,pote:0,arb:0,net:null,hist:[],syn:1});p.m.g.visible=true;p.m.hale=0}
  S.hs.forEach(p=>{p.m.skilt.visible=true;p.m.skilt.material.opacity=1;if(p.ude)p.m.g.visible=false});$('hud').classList.add('on');$('raad').classList.remove('on');uiOpg();$('opg').classList.remove('skjul');S.opgT=9;ui();kamSnap()}

/* ================= HANDLINGER ================= */
const hvor=p=>V.rumVed(p.x,p.z);
const syn=()=>S.alarm&&S.alarm.type==='lygte'?.55:1;
const ser=(o,p,r)=>af(o,p)<r*syn()&&V.fri(o.x,o.z,p.x,p.z);
function nyBunke(o,x,z,id){const g=H.Fjerbunke(o.far);g.position.set(x,.05,z);Gr.sc.add(g);const b={g,x,z,id,hvem:o,t:S.t,rum:V.rumVed(x,z)};S.bunker.push(b);return b}
const taetPaa=o=>{const j=S.jeg;return af(j,o)<13&&(j.ude||V.fri(j.x,j.z,o.x,o.z))};
function plukSyn(o,mig){const j=S.jeg;o.ude='plukket';S.plukket++;o.m.g.visible=false;if(mig||o===j||taetPaa(o)){Ly.spil('pluk');fjer.puf(o.x,.7,o.z,H.FJER[o.far],70,1);S.ryst=.35}else fjer.puf(o.x,.7,o.z,H.FJER[o.far],26,.7);
  if(o===j){Mini.luk();lukKort();bliverUgle(j.x,j.z);besked('Du er blevet plukket!','Nu er du gårdens ugle. Flyv rundt, og tud, når du er over ræven.',5)}uiOpg()}
function bliverUgle(x,z){S.uglep={x,z};ugle.g.visible=true;ugle.g.position.set(x,2,z)}
function pluk(r,o){if(o.ude||r.cd>0||S.fase!=='spil')return;const N=NIV[S.niv];r.cd=N.cd;r.pote=9;if(r.nid==null){r.x=lerp(r.x,o.x,.6);r.z=lerp(r.z,o.z,.6)}r.sti=null;r.til='flygt';r.vent=.35;
  const b=nyBunke(o,o.x,o.z,++S.bunkeNr);S.drab={t:S.t,x:o.x,z:o.z,rum:b.rum,r};tilP(r,{e:'dit',o:o.i,cd:r.cd});tilAlle({e:'pluk',o:o.i,x:+o.x.toFixed(2),z:+o.z.toFixed(2),id:b.id});plukSyn(o,r===S.jeg);
  r.m.hale=r.bot?N.hale:N.hale*.6;for(const q of hoens())if(ser(q,r,N.set)){q.vidne=r.i;q.mist[r.i]=3;if(q.bot){q.til='raab';q.maalB=b;q.sti=null;q.vent=.7;q.m.flaks=1.2;q.m.hop=1;if(taetPaa(q))Ly.snak(q.tone)}}
  if(!slutTjek())ui()}
function slutTjek(){if(gaest())return false;const r=raeve().length,h=hoens().length;if(!r)return slut('hoens','ud');if(h<=r)return slut('raev','pluk');return false}
function opgaveKlar(p,id){const o=p.opg.find(q=>q.id===id);if(!o||o.ok)return;o.ok=1;if(gaest()){Net.send({a:'opg',id});if(!p.raev)S.natPuls=1;uiOpg();return}if(!p.raev&&S.fase==='spil'){const n=S.hs.filter(q=>!q.raev).length*5;S.nat=Math.min(1,S.nat+.62/n);if(p===S.jeg)S.natPuls=1}if(p===S.jeg)uiOpg();if(S.nat>=1)slut('hoens','sol')}
function drilleri(type){if(S.alarm||S.alarmCd>0||S.fase!=='spil')return;alarmNu(type,type==='varme'?48:999);const st=V.STED[type],l=hoens().filter(p=>p.bot&&p.til!=='raab').sort((a,b)=>af(a,st)-af(b,st));l.slice(0,2).forEach(p=>{p.til='fiks';p.sti=null;p.arb=0});ui()}
function alarmNu(type,t){S.alarm={type,t};Ly.spil(type==='lygte'?'moerke':'alarm');if(type==='varme')Ly.tema('alarm');Ly.storm(type==='lygte'?1:.4);
  besked(type==='lygte'?'Lygterne er gået ud!':'Æggene bliver kolde!',S.jeg.raev?(type==='lygte'?'Hønsene ser næsten ingenting.':'Hønsene har 48 sekunder til at fyre op.'):(type==='lygte'?'Start generatoren i værkstedet.':'Fyr op i brændeovnen i rugeriet.'),3.6)}
function fikset(){if(!S.alarm)return;S.alarm=null;S.alarmCd=26;Ly.spil('ok');Ly.storm(0);Ly.tema('gaard');if(Mini.aktiv&&V.STED[Mini.aktiv.id].alarm)Mini.luk();ui()}
function grav(p,til){const h=V.HULLER[til],g=V.HULLER.findIndex(q=>af(q,p)<1.8);const set=()=>{for(const q of hoens())if(q!==p&&ser(q,p,8)){q.vidne=p.i;q.mist[p.i]=3}};if(p.raev)set();if(af(S.jeg,p)<11||p===S.jeg)Ly.spil('grav');p.x=h.x;p.z=h.z;p.vx=p.vz=0;p.sti=null;p.pote=Math.max(p.pote,4);set();p.m.hop=1;if(p===S.jeg)kamSnap()}

/* ================= COMPUTERHØNS ================= */
function gaaTil(p,x,z){p.sti=vej(p.x,p.z,x,z);p.si=0;if(!p.sti.length)p.sti=[{x,z}]}
function bot(p,dt){const N=NIV[S.niv];p.vent-=dt;p.cd=Math.max(0,p.cd-(S.alarm?dt*.7:dt));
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
function flyt(p,tx,tz,dt,fart){const l=Math.hypot(tx,tz);if(l>1){tx/=l;tz/=l}const D=V.DAM,is=Math.hypot((p.x-D.x)/D.rx,(p.z-D.z)/D.rz)<1,k=1-Math.exp(-dt*(is?1.7:11));p.vx=lerp(p.vx,tx*fart,k);p.vz=lerp(p.vz,tz*fart,k);p.x+=p.vx*dt;p.z+=p.vz*dt;skub(p,.42);p.fart=Math.hypot(p.vx,p.vz);if(l>.08){const a=Math.atan2(tx,tz);let d=((a-p.rot+PI*3)%TAU)-PI;p.rot+=d*Math.min(1,dt*11)}saetSpor(p,dt,is)}
function saetSpor(p,dt,is){if(is==null)is=Math.hypot((p.x-V.DAM.x)/V.DAM.rx,(p.z-V.DAM.z)/V.DAM.rz)<1;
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
let oT=0;function iagttag(dt){oT-=dt;if(oT>0)return;oT=.25;const N=NIV[S.niv],l=levende();for(const o of l){const h=hvor(o);const s=o.hist[o.hist.length-1];if(!s||s.rum!==h)o.hist.push({rum:h,t:S.t});else s.s=S.t;if(o.hist.length>14)o.hist.shift();
    for(const p of l)if(p!==o&&ser(o,p,N.set)){(o.set[p.i]=o.set[p.i]||[]).push({t:S.t,rum:hvor(p),d:af(o,p)});if(o.set[p.i].length>70)o.set[p.i].shift();if(!o.raev&&p.m.hale>.3&&af(o,p)<6.5&&R()<N.saa*.14)o.mist[p.i]=Math.min(1.2,o.mist[p.i]+.4)}
    if(!o.bot||o.til==='raab')continue;for(const b of S.bunker)if(!b.fundet&&S.t-b.t>1.2&&ser(o,b,N.set*.85)){if(o.raev){if(S.drab&&S.drab.r===o&&(S.t-b.t<9||R()<.985))continue;if(R()<.9)continue}o.til='raab';o.maalB=b;o.sti=null;o.vent=.5;o.m.flaks=1;o.m.hop=1;break}}}

/* ================= RÅDSLAGNING ================= */
const POS=()=>{const l=levende(),st=innerHeight>innerWidth,n=l.length,r=st?(n>8?[4,3,3]:n>6?[3,3,2]:n>4?[3,3]:[4]):(n>6?[5,5]:[6]);const ra=[],P=[];let k=0;r.forEach((m,i)=>{const c=Math.min(m,n-k);if(c<=0)return;const sp=st?(c>3?1.32:1.5):1.65,y=st?.55+i*1.62:.7+i*1.7,z=-i*.95+.6;ra.push({b:Math.max(4.6,sp*c+.9),y,z});for(let q=0;q<c;q++)P.push({x:(q-(c-1)/2)*sp,y,z});k+=c});return{ra,P}};
let kasse=null;
function raad(af_,bunke){if(S.fase!=='spil')return;if(S.alarm)fikset();S.alarmCd=20;tilAlle({e:'raad',af:af_.i,b:bunke?bunke.id:null});const R0=raadBegynd(af_,bunke);setTimeout(()=>{if(S.R===R0&&R0.trin==='ind')raadInd()},1900)}
function raadBegynd(af_,bunke){luk();S.fase='raad';S.raader++;if(bunke)bunke.fundet=1;Mini.luk();lukKort();V.klokkeSving=.5;Ly.spil('klokke');Ly.tema('raad');
  $('hud').classList.remove('on');$('bes').className='';beT=0;$('drl').classList.remove('on');const R0={trin:'ind',t:0,af:af_,bunke,ko:[],log:[],i:-1,vent:0,tur:3,stemmer:null,hst:{},klar:new Set(),ankl:{},paa:{}};S.R=R0;S.pub=S.pub.map(v=>v*.5);S.iris=1;
  $('kald').innerHTML=bunke?`<b>Fjer i sneen!</b><span>${esc(af_.navn)} fandt ${esc(bunke.hvem.navn)}s fjer ${bunke.rum.hvor}</span>`:`<b>Rådslagning</b><span>${esc(af_.navn)} ringer med klokken</span>`;$('kald').className='on'+(bunke?' fj':'');setTimeout(()=>{$('kald').className=''},1900);return R0}
function raadInd(){const o=[S.R.af,...levende().filter(p=>p!==S.R.af)].map(p=>p.i);tilAlle({e:'ind',o});udsagn();raadOpstil(o);naesteUd()}
function raadOpstil(o){const R0=S.R,q=POS();$('kald').className='';V.saetPinde(q.ra);S.hs.forEach(p=>{p.m.g.visible=!p.ude;p.m.skilt.visible=!p.ude;p.m.skilt.material.opacity=1;p.m.hale=0;p.pote=0;p.fart=0;p.arb=0});R0.rk=o;R0.raekker=q.ra;o.forEach((k,i)=>{const p=S.hs[k],c=q.P[i];if(!c)return;p.px={x:V.HH.x+c.x,y:c.y,z:V.HH.z+c.z};p.x=p.px.x;p.z=p.px.z;p.rot=-c.x*.09});R0.trin='tale';R0.t=0;$('raad').classList.add('on');$('log').innerHTML='';$('rk').innerHTML='';raadKort();kamSnap()}
/* hvad siger de? */
const VERB={aeg:'sorterede æg',lampe:'passede kyllingerne',korn:'malede korn',vand:'vandede planter',hjul:'samlede tandhjul',maelk:'fyldte mælkeflasker',ovn:'tændte op i ovnen',garn:'strikkede',halm:'stablede halm',is:'huggede hul i isen'};
const vedTid=(p,t)=>{let r=p.hist[0];for(const h of p.hist)if(h.t<=t)r=h;return r?r.rum:hvor(p)};
const saaVed=(o,i,t,d)=>{let b=null,bd=d;for(const s of o.set[i]||[]){const q=Math.abs(s.t-t);if(q<bd){bd=q;b=s}}return b};
function udsagn(){const R0=S.R,l=levende(),n=S.hs,D=S.drab&&R0.bunke?{t:R0.bunke.t,rum:R0.bunke.rum}:null,tD=D?D.t:S.t-6,sig=(p,t,f)=>R0.ko.push({p,t,f}),pub=(i,v)=>()=>{S.pub[i]+=v};R0.paa={};
  const bo=[...(R0.af.bot?[R0.af]:[]),...bland(l.filter(p=>p.bot&&p!==R0.af))];let naer=0;
  if(!R0.bunke&&R0.af.bot)sig(R0.af,vaelg(['Vi må tale sammen. Noget er galt på gården.','Jeg ringede, for jeg er utryg.']));
  for(const p of bo){let n0=0;const mm=2;
    if(p.raev){const t=vedTid(p,tD);let falsk=t;if(D&&t===D.rum){const mu=bland([...V.HUSE,V.MOLLE].filter(q=>q!==D.rum)),klog=R()<[.25,.6,.88][S.niv],set=hoens().filter(q=>q.bot).map(q=>saaVed(q,p.i,tD,4)).filter(q=>q&&q.rum!==D.rum)[0];falsk=klog?(set?set.rum:mu.find(m=>!hoens().some(q=>q.bot&&vedTid(q,tD)===m))||mu[0]):mu[0]}R0.paa[p.i]={rum:falsk,t:tD};const st=NORMAL.filter(k=>V.STED[k].hus===falsk.id);
      if(p===R0.af&&R0.bunke)sig(p,`Jeg fandt ${R0.bunke.hvem.navn}s fjer ${R0.bunke.rum.hvor}. Det var frygteligt.`);
      sig(p,`Jeg var ${falsk.hvor}${st.length?' og '+VERB[vaelg(st)]:''}.`);
      const v=l.find(q=>q.vidne===p.i);if(v&&R()<.8){sig(p,`Det passer ikke! Det var ${v.navn}, der gjorde det.`,pub(v.i,.55))}else if(R()<.35+S.niv*.15){const m=hoens().filter(q=>q!==p).sort((a,b)=>S.pub[b.i]-S.pub[a.i]+(R()-.5)*.5)[0];if(m)sig(p,vaelg([`${m.navn} har været mærkelig stille.`,`Jeg synes, ${m.navn} listede rundt alene.`]),pub(m.i,.3))}continue}
    if(p.vidne!=null&&!n[p.vidne].ude){const x=n[p.vidne];sig(p,`Jeg så det selv! ${x.navn} er ræven!`,pub(x.i,1.9));continue}
    if(p===R0.af&&R0.bunke){sig(p,`Jeg fandt ${R0.bunke.hvem.navn}s fjer ${R0.bunke.rum.hvor}.`);n0++}
    if(D){for(const q of bland(l)){if(q===p||n0>=mm)continue;const s=(p.set[q.i]||[]).filter(s=>s.t>D.t-7&&s.t<D.t+5&&s.rum===D.rum).pop();if(s&&naer<3&&R()<.7){naer++;sig(p,`${q.navn} var ${D.rum.hvor} lige omkring da.`,pub(q.i,.4));n0++}}
      if(n0<mm)for(const q of bland(l)){if(q===p)continue;const s=saaVed(p,q.i,tD,2.5);if(s&&s.d<6.5&&s.rum!==D.rum){sig(p,`${q.navn} og jeg var sammen ${s.rum.hvor}. ${q.navn} er uskyldig.`,pub(q.i,-.7));n0++;break}}}
    const m=p.mist.map((v,i)=>[v,i]).filter(q=>!n[q[1]].ude&&q[1]!==p.i).sort((a,b)=>b[0]-a[0])[0];if(m&&m[0]>.4&&n0<mm){sig(p,`Jeg så noget rødt og lodret stikke ud under ${n[m[1]].navn}s trøje.`.replace('rødt og lodret','rødt og pelset'),pub(m[1],.8));n0++}
    if(!n0){const r=vedTid(p,tD);const st=NORMAL.filter(k=>V.STED[k].hus===r.id&&p.opg.some(o=>o.id===k&&o.ok));sig(p,`Jeg var ${r.hvor}${st.length?' og '+VERB[st[0]]:''}. Jeg så ikke noget.`)}}
  /* modsigelser: nogen så ræven et andet sted */
  for(const i in R0.paa){const c=R0.paa[i],x=n[i];for(const p of bland(hoens().filter(q=>q.bot))){const s=saaVed(p,x.i,c.t,4);if(s&&s.rum!==c.rum&&p.vidne==null&&!s.rum.nav&&R()<.75){sig(p,`Det passer ikke, ${x.navn}. Jeg så dig ${s.rum.hvor}.`,pub(x.i,.85));break}}}
  /* de spørger dig */
  if(!S.mp&&!S.jeg.ude&&(S.pub[0]>.2||R()<.7)){const q=vaelg(bo.filter(p=>!p.raev))||bo[0];if(q){const sand=vedTid(S.jeg,tD),an=bland([...V.HUSE,V.MOLLE,...V.ZONER].filter(z=>z!==sand)).slice(0,2);R0.spm={q,sand,an:bland([sand,...an]),t:tD}}}}
function skrivLog(p,t,k){const d=document.createElement('div');d.className='lin'+(k?' '+k:'');d.innerHTML=(p?`<img src="${p.bil}" alt=""><p><b style="color:${lys(H.FARVER[p.far].a)}">${esc(p.navn)}</b> `:'<p>')+esc(t)+'</p>';const l=$('log');l.appendChild(d);l.scrollTop=l.scrollHeight}
const lys=h=>{const c=new T.Color(h);const q={};c.getHSL(q);return`hsl(${q.h*360|0},${Math.min(80,q.s*100)|0}%,72%)`};
function sigNu(p,t){const R0=S.R;if(!R0)return;tilAlle({e:'sig',i:p.i,t});R0.taler=p;p.m.tale=1.5+t.length*.022;p.m.hop=.8;Ly.snak(p.tone);skrivLog(p,t);$('boble').innerHTML=esc(t);$('boble').className='on';R0.vent=1.5+t.length*.036}
function naesteUd(){const R0=S.R;if(!R0||(R0.trin!=='tale'&&R0.trin!=='snak'))return;const u=R0.ko.shift();if(u){if(u.p.ude){naesteUd();return}sigNu(u.p,u.t);if(u.f)u.f();return}
  if(S.mp){if(R0.trin==='tale'){if(levende().some(p=>!p.bot))mpTrin('snak',75);else stemNu(null)}return}
  if(R0.spm){const s=R0.spm;R0.spm=null;R0.trin='svar';sigNu(s.q,`Hvor var du, ${S.jeg.navn}?`);R0.svar=s;$('rk').innerHTML=`<div class="valgr">${s.an.map((z,i)=>`<button data-sv="${i}">${z.hvor[0].toUpperCase()+z.hvor.slice(1)}</button>`).join('')}</div><div class="hint">Du var ${s.sand.hvor}</div>`;return}
  R0.trin='tur';R0.taler=null;$('boble').className='';raadTur()}
function raadKort(){const R0=S.R,l=levende(),kan=(R0.trin==='tur'||R0.trin==='stem'||R0.trin==='snak')&&!R0.harStemt;$('kort2').className='g'+(l.length>8?10:8);$('kort2').innerHTML=l.map(p=>{const st=R0.stemmer?S.hs.filter((q,i)=>R0.stemmer[i]===p.i):[];return`<button data-p="${p.i}" class="${R0.valgt===p.i?'on':''}${S.jeg.raev&&p.raev?' rv':''}" ${kan&&!S.jeg.ude?'':'disabled'}><img src="${p.bil}" alt=""><b>${esc(p.navn)}</b><i>${st.map(q=>`<u style="background:${H.FARVER[q.far].a}"></u>`).join('')}</i></button>`}).join('')}
function raadTur(){const R0=S.R;if(S.mp){raadTurMp();return}raadKort();if(S.jeg.ude){stemNu(null);return}const v=R0.valgt!=null?S.hs[R0.valgt]:null;
  $('rk').innerHTML=R0.trin==='stem'?`<div class="hint">${v?'':'Tryk på den, du vil stemme ud'}</div><div class="valgr"><button data-r="spring">Stem på ingen</button>${v?`<button class="st" data-r="stem">Stem ${esc(v.navn)} ud</button>`:''}</div>`:
   v&&v!==S.jeg&&R0.tur>0?`<div class="valgr"><button data-r="hvor">Hvor var du?</button><button data-r="set">Hvem så du?</button><button data-r="mis">Jeg mistænker ${esc(v.navn)}</button><button data-r="tro">Jeg stoler på ${esc(v.navn)}</button><button data-r="saa">Jeg så ${esc(v.navn)} gøre det!</button></div>`:
   `<div class="hint">${R0.tur>0?`Tryk på en høne for at spørge eller anklage (${R0.tur} ${R0.tur===1?'gang':'gange'} tilbage)`:'Tiden er gået. Nu skal der stemmes.'}</div><div class="valgr"><button class="st" data-r="tilst">Gå til afstemning</button></div>`}
$('kort2').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;Ly.spil('klik');const i=+b.dataset.p;S.R.valgt=S.R.valgt===i?null:i;raadTur()});
$('rk').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Ly.spil('klik');const R0=S.R,d=b.dataset,j=S.jeg;if(!R0)return;
  if(S.mp){if(d.sv!=null){R0.tur--;R0.valgt=null;bed({a:'sv',v:d.sv});raadTur();return}const v=S.hs[R0.valgt];if(d.r==='klar'){R0.klarMig=1;bed({a:'klar'});raadTur()}else if(d.r==='spring'||d.r==='stem'){R0.harStemt=1;const k=d.r==='stem'?v.i:-1;R0.valgt=null;bed({a:'stem',v:k});if(S.R===R0&&R0.trin==='stem')raadTur()}else if(v&&R0.tur>0){R0.tur=d.r==='saa'?0:R0.tur-1;R0.valgt=null;bed({a:'r',r:d.r,v:v.i});raadTur()}return}
  if(d.sv!=null){const s=R0.svar;$('rk').innerHTML='';R0.trin='tale';svarSted(j,s.an[+d.sv],s.t);return}
  const v=S.hs[R0.valgt],r=d.r;if(r==='tilst'){R0.trin='stem';R0.valgt=null;raadTur();return}if(r==='spring'){stemNu(-1);return}if(r==='stem'){stemNu(v.i);return}
  R0.tur=r==='saa'?0:R0.tur-1;R0.trin='tale';$('rk').innerHTML='';raadHandling(j,r,v)});
/* en spiller fortæller, hvor han var. Computerhønsene siger til, hvis de så noget andet */
function svarSted(j,z,t){const R0=S.R,sand=vedTid(j,t),i=j.i;sigNu(j,`Jeg var ${z.hvor}.`);const dig=S.mp?j.navn:'dig';
  if(z!==sand){for(const p of hoens().filter(q=>q.bot)){const q=saaVed(p,i,t,4);if(q&&q.rum!==z){R0.ko.push({p,t:S.mp?`Det passer ikke, ${j.navn}. Jeg så dig ${q.rum.hvor}.`:`Det passer ikke. Jeg så dig ${q.rum.hvor}.`,f:()=>{S.pub[i]+=.8}});break}}}
  else{const p=hoens().find(q=>{if(!q.bot)return false;const w=saaVed(q,i,t,3);return w&&w.rum===z});if(p&&!(S.drab&&S.drab.r===j&&R0.bunke&&z===R0.bunke.rum))R0.ko.push({p,t:`Det er rigtigt. Jeg så ${dig} ${z.hvor}.`,f:()=>{S.pub[i]-=.5}});else if(R0.bunke&&z===R0.bunke.rum)S.pub[i]+=.4}}
function raadHandling(j,r,v){const R0=S.R,tD=R0.bunke?R0.bunke.t:S.t-6,an=()=>(R0.ankl[j.i]=R0.ankl[j.i]||new Set()).add(v.i),be=v.bot;
  if(r==='hvor'){sigNu(j,`Hvor var du, ${v.navn}?`);if(!be)return;const q=v.raev?(R0.paa[v.i]||{rum:vedTid(v,tD)}).rum:vedTid(v,tD);R0.ko.push({p:v,t:`Jeg var ${q.hvor}.`});if(v.raev)for(const p of hoens().filter(x=>x.bot)){const s=saaVed(p,v.i,tD,6);if(s&&s.rum!==q&&!s.rum.nav){R0.ko.push({p,t:`Nej, ${v.navn}. Jeg så dig ${s.rum.hvor}!`,f:()=>{S.pub[v.i]+=.7}});break}}}
  else if(r==='set'){sigNu(j,`Hvem så du, ${v.navn}?`);if(!be)return;const s=levende().filter(q=>q!==v).map(q=>[q,saaVed(v,q.i,tD,8)]).filter(q=>q[1]).slice(0,3);if(v.raev){const m=vaelg(hoens());R0.ko.push({p:v,t:s.length?`Jeg så ${m.navn} ${(saaVed(v,m.i,tD,30)||{rum:vaelg(V.HUSE)}).rum.hvor}.`:'Jeg så ikke nogen.'})}else R0.ko.push({p:v,t:s.length?'Jeg så '+s.map(q=>`${q[0]===j?'dig':q[0].navn} ${q[1].rum.hvor}`).join(', ').replace(/, ([^,]*)$/,' og $1')+'.':'Jeg så ikke nogen.'})}
  else if(r==='mis'){sigNu(j,`Jeg mistænker ${v.navn}.`);S.pub[v.i]+=.5*j.trov;an();if(be)R0.ko.push({p:v,t:vaelg(['Mig? Jeg er da en ganske almindelig høne!','Kluk! Det er ikke mig!','Så tager du fejl.'])});const e2=hoens().filter(p=>p.bot&&p!==v&&p.mist[v.i]>.3)[0];if(e2)R0.ko.push({p:e2,t:`Jeg er enig. Der er noget med ${v.navn}.`,f:()=>{S.pub[v.i]+=.4}})}
  else if(r==='tro'){sigNu(j,`Jeg stoler på ${v.navn}.`);S.pub[v.i]-=.45*j.trov;if(be)R0.ko.push({p:v,t:vaelg(['Tak skal du have.','Det var pænt sagt.'])})}
  else if(r==='saa'){sigNu(j,`Jeg så ${v.navn} gøre det!`);S.pub[v.i]+=1.15*j.trov;an();const al=hoens().find(p=>{if(!p.bot||p===v)return false;const w=saaVed(p,v.i,tD,2);return w&&w.d<6&&!(R0.bunke&&w.rum===R0.bunke.rum)});if(be)R0.ko.push({p:v,t:'Det er løgn!'});if(al&&!v.raev)R0.ko.push({p:al,t:`Det kan ikke passe. ${v.navn} var sammen med mig.`,f:()=>{S.pub[v.i]-=.9;S.pub[j.i]+=.7}})}}
$('raad').addEventListener('click',e=>{const R0=S.R;if(!R0||e.target.closest('button'))return;if(!S.mp&&R0.trin==='tale'&&R0.t>.25){R0.vent=0}});
function stemNu(mit){const R0=S.R;if(!S.mp)R0.hst={0:mit};const N=S.hs.length,st=Array(N).fill(null),stoej=[.55,.38,.22][S.niv];
  for(const p of levende()){if(!p.bot){st[p.i]=R0.hst[p.i]==null?-1:R0.hst[p.i];continue}const pf=R();let b=-1,bs=p.raev?.45:.85;for(const q of levende()){if(q===p)continue;if(p.raev&&q.raev&&S.pub[q.i]<1.4)continue;const s=S.pub[q.i]+(p.raev?R()*.3:p.mist[q.i]+(p.vidne===q.i?3:0)-pf*Math.max(0,S.pub[q.i])*.5+(R()-.5)*stoej);if(s>bs){bs=s;b=q.i}}st[p.i]=b}
  const o=bland(levende().map(p=>p.i));tilAlle({e:'tael',f:st,o});taelNu(st,o)}
function taelNu(f,o){const R0=S.R;R0.trin='taeller';R0.valgt=null;R0.t=0;$('boble').className='';$('skriv').className='';R0.taler=null;$('rk').innerHTML='<div class="hint">Stemmerne tælles</div>';R0.fuld=f;R0.stemmer=Array(S.hs.length).fill(null);R0.orden=o.slice();R0.naeste=.5}
function afgoer(){const R0=S.R,c={};R0.fuld.forEach(v=>{if(v!=null)c[v]=(c[v]||0)+1});const e=Object.entries(c).map(([k,v])=>[+k,v]).sort((a,b)=>b[1]-a[1]),ud=e.length&&e[0][0]>=0&&(!e[1]||e[1][1]<e[0][1])?S.hs[e[0][0]]:null,lig=!!(e[1]&&e[1][1]===e[0][1]),fl=raeve().filter(q=>q!==ud).length;tilAlle({e:'dom',ud:ud?ud.i:null,r:!!(ud&&ud.raev),lig,fl});domNu(ud,lig,fl)}
function domNu(ud,lig,fl){const R0=S.R;R0.ud=ud;R0.trin='dom';R0.t=0;R0.fl=fl;$('rk').innerHTML='';$('skriv').className='';
  if(!ud){$('dom').innerHTML=`<b>Ingen blev stemt ud</b><span>${lig?'Der stod stemmerne lige.':'Hønsene var for usikre.'}</span>`;$('dom').className='on';return}
  $('raad').classList.add('dom');Ly.spil('tromme')}
function domVis(){const R0=S.R,p=R0.ud;R0.vist=1;if(p.raev){Ly.spil('raev');fjer.puf(p.x,p.y3+.7,p.z,H.FJER[p.far],110,1.1);p.m.g.visible=false;raev=H.Raev(p.far);raev.g.position.set(p.x,p.y3,p.z);Gr.sc.add(raev.g);$('dom').innerHTML=`<b>${esc(p.navn)} var ræven!</b><span>${R0.fl>0?'Der er stadig en ræv tilbage.':'Kostumet er faldet.'}</span>`}
  else{Ly.spil('nej');$('dom').innerHTML=`<b>${esc(p.navn)} var en ægte høne</b><span>Ræven er stadig i flokken.</span>`;for(const i in R0.ankl)if(R0.ankl[i].has(p.i))S.hs[i].trov=.45}$('dom').className='on'+(p.raev?' rv':'');p.ude='smidt'}
function raadLuk(){$('raad').classList.remove('on','dom');for(const k of['dom','boble','skriv','kald'])$(k).className='';if(raev){raev.fjern();raev=null}const R0=S.R;S.R=null;S.hs.forEach(p=>{p.mist=p.mist.map(v=>v*.7);if(p.ude)p.m.g.visible=false});const mig=!!(R0&&R0.ud&&R0.ud===S.jeg);if(mig)bliverUgle(0,3);return mig}
function raadUd(){const mig=raadLuk();S.fase='spil';if(slutTjek())return;S.nat=Math.min(.99,S.nat+.03);spilStart();if(mig)stemtUd()}
const stemtUd=()=>besked('Du er stemt ud','Nu er du gårdens ugle og kan flyve rundt.',4);

/* ================= SLUT ================= */
function slut(hvem,aarsag){if(S.slut)return true;tilAlle({e:'slut',hvem,aarsag,r:S.hs.filter(p=>p.raev).map(p=>p.i)});if(S.mp&&S.mp.v)Net.raa({t:'laas',v:false});S.slut={hvem,aarsag};S.fase='slut';S.slutT=0;Mini.luk();lukKort();if(S.alarm){S.alarm=null;Ly.storm(0)}$('hud').classList.remove('on');$('raad').classList.remove('on','dom');$('dom').className='';$('kald').className='';
  const j=S.jeg,v=(hvem==='raev')===!!j.raev,s=LS.get('stat',{});s[j.raev?'rs':'hs']=(s[j.raev?'rs':'hs']||0)+1;if(v)s[j.raev?'rv':'hv']=(s[j.raev?'rv':'hv']||0)+1;LS.set('stat',s);
  Ly.tema(hvem==='hoens'?'sejr':'raad');if(hvem==='hoens'){Ly.spil('gal');setTimeout(()=>Ly.spil('sejr'),1300)}else Ly.spil('tab');U.uSkjul.value=0;U.uLysK.value=1;ugle.g.visible=false;rydBunker();if(raev){raev.fjern();raev=null}
  const rv=S.hs.filter(p=>p.raev),ho=S.hs.filter(p=>!p.raev);const vis=hvem==='hoens'?ho:[];S.hs.forEach(p=>{p.m.g.visible=false;p.m.skilt.visible=false;p.m.hale=0;p.fart=0});vis.forEach((p,i)=>{const n=vis.length,k=i-(n-1)/2;p.x=k*1.25;p.z=4.6-Math.abs(k)*.22-(i%2)*.9;p.rot=-k*.08;p.m.g.visible=true});
  if(hvem==='raev'){raev=H.Raev(rv[0].far);raev.g.position.set(rv[1]?-.9:0,.05,5);Gr.sc.add(raev.g);if(rv[1]){const p=rv[1];p.m.g.visible=true;p.x=1;p.z=4.6;p.rot=-.2;p.m.hale=99}}
  const nv=rv.map(p=>p===j?'dig':p.navn).join(' og ');
  setTimeout(()=>{if(S.fase==='slut')skaerm(`<div class="slut ${hvem}"><small>${v?'Du vandt':'Du tabte'}</small><b>${hvem==='hoens'?(aarsag==='sol'?'Solen står op!':'Ræven er afsløret!'):(aarsag==='kold'?'Æggene blev kolde':'Ræven tog gården')}</b><p>${hvem==='hoens'?(aarsag==='sol'?'I dagslys kan ræven ikke gemme sig.':'Hønsene kan sove trygt.'):(aarsag==='kold'?'Ingen nåede at fyre op i rugeriet.':'Der er kun fjer tilbage i sneen.')} ${rv.length>1?'Rævene var':'Ræven var'} ${esc(nv)}.</p>${!S.mp?'<button class="stor" data-a="start">Spil igen</button><div class="to"><button data-a="menu">Menu</button></div>':S.mp.v?'<button class="stor" data-a="start">Spil igen</button><div class="to"><button data-a="lobby">Til gruppen</button><button data-a="menu">Forlad</button></div>':`<p class="vn">${esc(S.mp.vaert)} kan starte en ny runde.</p><div class="to"><button data-a="menu">Forlad</button></div>`}</div>`,'slutsk')},hvem==='hoens'?2600:1900);return true}

/* ================= SPIL SAMMEN ================= */
const prof=()=>({navn:jegNavn,far:valg.far,hat:valg.hat}),nu=()=>performance.now()/1000;
const FEJL={ingenrum:'Der er ikke noget spil med den kode. Tjek, at den er skrevet rigtigt.',igang:'De er allerede i gang. Du kan komme med, når runden er slut.',fuldt:'Der er ikke plads til flere.',optaget:'Der er for mange spil i gang lige nu.',net:'Kunne ikke få forbindelse til Home Assistant. Tjek, at telefonen har internet.',ukendt:'Forbindelsen blev afvist. Bed om et nyt link.',ingenhjem:''};
function sammen(fejl){S.fase='menu';const h=Net.hjem(),sp=Net.sidstePlads(),k=S.kodeFelt||'';
  skaerm(`<div class="ark lav"><h2>Spil sammen</h2>${fejl?`<p class="fejl">${esc(fejl)}</p>`:''}${h?`<label class="nv"><span class="ov">Navn</span><input id="nvn" maxlength="12" autocomplete="off" value="${esc(jegNavn)}"></label>
  ${sp&&!k?`<button class="sam" data-a="igen">Tilbage til spil ${sp}</button>`:''}<div class="reg"><b>Har du fået en kode?</b><div class="kodr"><input id="kodf" maxlength="5" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="KODE" aria-label="Kode på 5 bogstaver" value="${esc(k)}"><button data-a="ind">Kom med</button></div></div>
  <button class="stor" data-a="opret">Lav et nyt spil</button>`:'<p>Denne telefon er ikke forbundet til jeres Spil endnu. Åbn det link, du har fået af den, der laver spillet. Så er du klar.</p><p class="sm">Er det din egen telefon? Gå til forsiden af Spil, tryk på tandhjulet, og indsæt koden fra Spil i Home Assistant.</p>'}<div class="to"><button data-a="menu">Tilbage</button></div></div>`,'fuld')}
const paa={rum(m,igen){const mp=S.mp;if(!mp)return;mp.kode=m.kode;mp.id=m.id;mp.set=nu();if(igen)return;if(mp.v){mp.med=[Object.assign({id:0},prof())];tegnLobby()}else{Object.assign(mp,{med:[],vaert:''});tegnLobby()}vaagen()},
  fejl(h){S.mp=null;sammen(FEJL[h]||(h==='ingenhjem'?'':FEJL.net))},
  net(){},vaert(m){if(S.mp)S.mp.vv=m.vaek},
  kom(m){const mp=S.mp;if(!mp)return;const q=mp.med.find(x=>x.id===m.id);if(q)q.vaek=0;else{mp.med.push({id:m.id,navn:m.navn,far:m.far,hat:m.hat});Ly.spil('pling')}const p=S.hs.find(x=>x.nid===m.id);if(p&&S.fase!=='menu'){p.vaek=0;p.bot=false;p.net=null;p.sti=null;p.arb=0;sendStart(p,1);if(S.fase==='slut')tilP(p,{e:'slut',hvem:S.slut.hvem,aarsag:S.slut.aarsag,r:S.hs.filter(x=>x.raev).map(x=>x.i)})}sendLobby();if(S.fase==='menu')tegnLobby()},
  gik(m){const mp=S.mp;if(!mp)return;const q=mp.med.find(x=>x.id===m.id);if(q)q.vaek=1;const p=S.hs.find(x=>x.nid===m.id);if(p&&S.fase!=='menu'){p.vaek=1;p.vaekT=6}sendLobby();if(S.fase==='menu')tegnLobby()},
  ude(m){const mp=S.mp;if(!mp)return;const q=mp.med.find(x=>x.id===m.id);mp.med=mp.med.filter(x=>x.id!==m.id);const p=S.hs.find(x=>x.nid===m.id);if(p&&S.fase!=='menu'){if(!p.bot)overtag(p);p.nid=null;p.men=false}if(q)sendLobby();if(S.fase==='menu')tegnLobby()},
  lukket(h){const n=S.mp&&S.mp.vaert;S.mp=null;oprydMp();S.kodeFelt=null;sammen(h==='net'?FEJL.net:h==='genstart'?'Home Assistant genstartede, så spillet lukkede. Lav et nyt om lidt.':h==='smidt'?'Du er ikke længere med i spillet.':n?`${n} lukkede spillet.`:'Spillet er lukket.')},
  m(d,fra){const mp=S.mp;if(!mp||!d||typeof d!=='object')return;mp.set=nu();try{if(mp.v){const p=S.hs.find(x=>x.nid===fra);if(p&&!p.vaek)udfoer(p,d)}else modtag(d)}catch(e){console.error('mp',e)}}};
function laesFelter(){const n=$('nvn');if(n){const w=n.value.trim().slice(0,12);if(w&&w!==jegNavn){jegNavn=valg.navn=w;LS.set('valg',valg)}}const k=$('kodf');if(k)S.kodeFelt=k.value.toUpperCase().replace(/[^A-Z]/g,'')}
const venteKort=t=>skaerm(`<div class="ark lav"><h2>${t}</h2><p>Et øjeblik.</p><div class="to"><button data-a="menu">Fortryd</button></div></div>`,'fuld');
function opret(){laesFelter();S.mp={v:true,med:[],sT:0,hT:0,vaert:jegNavn};venteKort('Laver et spil');Net.opret(prof(),paa)}
function gaaInd(){laesFelter();const k=S.kodeFelt||'';if(k.length!==5){sammen('Koden er på 5 bogstaver.');return}S.mp={v:false,med:[],sT:0,vaert:''};venteKort('Går med i spillet');Net.ind(k,prof(),paa)}
function oprydMp(){$('raad').classList.remove('on','dom');for(const k of['dom','boble','skriv','kald','vent'])$(k).className='';$('hud').classList.remove('on');S.R=null;Mini.luk();lukKort();saetHoens();S.fase='menu';menu()}
/* luk-knappen (luk.js): spiller man sammen, må spillet ikke stå stille, mens der spørges */
window.LUK={pause:()=>!S.mp,tekst:()=>S.mp?(S.mp.v?'Så lukker spillet for alle.':'Så tager computeren over for dig.'):'',foer:()=>{if(S.mp)forlad()}};
function forlad(){Net.farvel();S.mp=null;S.kodeFelt=null;S.pause=false;oprydMp()}
function tilLobby(){oprydScene();S.fase='menu';sendLobby();tegnLobby()}
function oprydScene(){S.slut=null;if(raev){raev.fjern();raev=null}Ly.tema('menu');$('hud').classList.remove('on');U.uSkjul.value=0;S.hs.forEach((p,i)=>{p.ude=false;p.raev=false;p.m.g.visible=true;p.m.skilt.visible=false;p.m.hale=0;p.fart=0;p.arb=0;const a=i/S.hs.length*TAU;p.x=Math.sin(a)*2.8;p.z=4.4+Math.cos(a)*1.4;p.rot=(R()-.5)*1.4})}
const sendLobby=()=>{if(S.mp&&S.mp.v)Net.send({e:'lobby',vaert:jegNavn,med:S.mp.med.map(q=>({id:q.id,navn:q.navn,far:q.far,hat:q.hat,vaek:q.vaek?1:0})),til:S.fase==='menu'?1:0})};
function tegnLobby(){const mp=S.mp;if(!mp)return;const m=mp.med,n=m.filter(q=>!q.vaek).length,al=valg.raeve===2?10:8;
  skaerm(`<div class="ark lav"><h2>${mp.v?'Dit spil':'Du er med'}</h2><div class="kode" aria-label="Koden er ${mp.kode.split('').join(' ')}">${mp.kode.split('').map(b=>`<b>${b}</b>`).join('')}</div>${mp.v?'<button class="sam" data-a="inviter">Send invitation</button>':''}
  <ul class="med">${m.map(q=>`<li class="${q.vaek?'vk':''}"><i style="background:${H.FARVER[q.far%10].a}"></i>${esc(q.navn)}${q.id===mp.id?'<span>dig</span>':q.vaek?'<span>væk</span>':''}</li>`).join('')}${mp.v&&al>n?`<li class="cp">+ ${al-n} computerhøns</li>`:''}</ul>
  ${mp.v?`<div class="ra"><span>Ræve</span>${seg('raeve',[[1,'1'],[2,'2']],valg.raeve)}</div><div class="ra"><span>Ræven er</span>${seg('kun',[[0,'En af alle'],[1,'En af jer']],valg.kun||0)}</div><div class="ra"><span>Modstand</span>${seg('niv',[[0,'Let'],[1,'Mellem'],[2,'Svær']],valg.niv)}</div><button class="stor" data-a="mpstart" ${n<2?'disabled':''}>${n<2?'Venter på flere':'Start spillet'}</button>`:`<p>${mp.vaert?`Venter på, at ${esc(mp.vaert)} starter spillet.`:'Venter på spillet.'}</p>`}
  <div class="to"><button data-a="menu">Forlad</button></div></div>`,'fuld')}
async function inviter(b){const u=Net.link(),t=`Kom og spil Falsk Høne med mig. Koden er ${S.mp.kode}`;try{if(navigator.share){await navigator.share({title:'Falsk Høne',text:t,url:u});return}}catch(e){if(e&&e.name==='AbortError')return}try{await navigator.clipboard.writeText(t+'\n'+u);b.textContent='Linket er kopieret'}catch(e){b.textContent='Kunne ikke dele. Sig koden højt.'}}
let laas=null;async function vaagen(){try{if(navigator.wakeLock&&!laas&&!document.hidden){laas=await navigator.wakeLock.request('screen');laas.addEventListener('release',()=>{laas=null})}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.mp)vaagen()});
/* ---------- værten ---------- */
function holdMp(){const m=S.mp.med.filter(q=>!q.vaek);saetHoens(fyldOp(m.map(q=>({navn:q.navn,far:q.far,hat:q.hat,nid:q.id||null})),Math.min(10,Math.max(valg.raeve===2?10:8,m.length))),0)}
function sendStart(p,igen){const d={e:'start',vaert:jegNavn,mig:p.i,niv:S.niv,ar:S.antalR,hs:S.hs.map(q=>({navn:q.navn,far:q.far,hat:q.hat,men:q.men?1:0})),r:p.raev?S.hs.filter(q=>q.raev).map(q=>q.i):[],opg:p.opg.map(o=>[o.id,o.ok])};
  if(igen&&S.fase!=='intro')d.nu={f:S.fase,n:S.nat,ring:p.ring,cd:p.cd,ude:S.hs.filter(q=>q.ude).map(q=>[q.i,q.ude]),pos:levende().map(q=>[q.i,+q.x.toFixed(2),+q.z.toFixed(2),+q.rot.toFixed(2)]),b:S.bunker.map(b=>[b.hvem.i,b.x,b.z,b.id]),raad:S.R?{af:S.R.af.i,b:S.R.bunke?S.R.bunke.id:null,o:S.R.rk||null,trin:S.R.trin,tid:S.R.tid||0,klar:S.R.klar.has(p.i),st:S.R.hst[p.i]!=null}:null};tilP(p,d)}
function overtag(p){p.bot=true;p.vaekT=0;p.til='ny';p.vent=1;p.sti=null;p.arb=0;p.net=null;if(!p.ude&&(S.fase==='spil'||S.fase==='raad')){const t=[`${p.navn} mistede forbindelsen`,`Computeren spiller videre for ${p.navn}.`];besked(...t,3);tilAlle({e:'besk',t})}}
const tal=(v,a,b)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):0};
/* min egen handling: værten udfører den selv, en gæst beder værten om det */
function bed(d){if(gaest()){if(d.a==='ring')S.jeg.ring=0;Net.send(d)}else udfoer(S.jeg,d)}
function udfoer(j,d){const a=d.a,sp=S.fase==='spil',R0=S.R;
  if(a==='p'){if(sp&&!j.ude&&!j.bot)netPos(j,tal(d.x,-35,35),tal(d.z,-28,27),tal(d.r,-99,99),tal(d.f,0,9),d.b);return}
  if(sp){if(a==='tud'){if(j.ude)tud(j,tal(d.x,-35,35),tal(d.z,-28,27));return}if(j.ude)return;
    if(a==='raab'){const b=S.bunker.find(q=>q.id===d.b);if(b)raad(j,b)}else if(a==='ring'){if(j.ring&&!S.alarm){j.ring=0;raad(j,null)}}else if(a==='opg')opgaveKlar(j,d.id);else if(a==='fiks'){if(S.alarm&&S.alarm.type===d.type)fikset()}
    else if(a==='pluk'){const o=S.hs[d.o];if(j.raev&&o&&!o.raev&&!o.ude&&af(j,o)<3.6)pluk(j,o)}else if(a==='grav'){if(j.raev&&V.HULLER[d.til]){grav(j,d.til);j.net=null}}else if(a==='drill'){if(j.raev&&(d.type==='lygte'||d.type==='varme'))drilleri(d.type)}return}
  if(R0&&S.mp&&!j.ude){if(R0.trin==='snak'){const v=S.hs[d.v];if(a==='klar'){R0.klar.add(j.i);klarTal()}else if(a==='r'){j.tur=(j.turR===S.raader?j.tur:3);j.turR=S.raader;if(j.tur>0&&v&&v!==j&&!v.ude){j.tur-=d.r==='saa'?3:1;raadHandling(j,d.r,v)}}else if(a==='sv'){const z=stedFra(d.v);if(z)svarSted(j,z,R0.bunke?R0.bunke.t:S.t-6)}}
    if(a==='skriv'&&(R0.trin==='snak'||R0.trin==='stem')){const t=String(d.t||'').replace(/\s+/g,' ').trim().slice(0,90);if(t)sigNu(j,t)}
    if(a==='stem'&&R0.trin==='stem'&&R0.hst[j.i]==null){const v=S.hs[d.v];R0.hst[j.i]=v&&!v.ude?v.i:-1;klarTal()}}}
function klarTal(){const R0=S.R,l=levende().filter(p=>!p.bot),n=l.filter(p=>R0.trin==='stem'?R0.hst[p.i]!=null:R0.klar.has(p.i)).length;R0.kt=[n,l.length];tilAlle({e:'kt',k:R0.kt});raadTur()}
function mpTrin(t,tid){const R0=S.R;R0.trin=t;R0.tid=tid;R0.valgt=null;R0.kt=[0,levende().filter(p=>!p.bot).length];tilAlle({e:'trin',t,tid,k:R0.kt});if(t==='stem')Ly.spil('stemme');raadTur()}
function tud(j,x,z){const u={x,z};let ramt=0;if(!j.raev)for(const r of raeve())if(af(r,u)<5.5){r.m.hale=5;ramt=1;for(const q of hoens())if(ser(q,r,13))q.mist[r.i]=Math.min(2,q.mist[r.i]+.9)}if(j===S.jeg)tudSvar(ramt);else tilP(j,{e:'tud',ramt})}
const tudSvar=ramt=>besked(ramt?'Halen stak frem!':'Uhuu!',ramt?'Hønsene i nærheden så det.':'Der var ingen ræv herunder.',2);
/* ---------- de andres høns glider blødt derhen, hvor de er ---------- */
function netPos(p,x,z,r,f,b,h,po){const m=p.net;if(!m)p.net={x,z,r,f,b,vx:0,vz:0,al:0};else{const d=Math.max(.05,Math.min(.4,m.al));m.vx=clamp((x-m.x)/d,-6,6);m.vz=clamp((z-m.z)/d,-6,6);Object.assign(m,{x,z,r,f,b,al:0})}}
function glid(p,dt){const m=p.net;if(!m){p.fart=0;return}m.al+=dt;const q=Math.min(m.al,.22),tx=m.x+m.vx*q,tz=m.z+m.vz*q,d=Math.hypot(tx-p.x,tz-p.z);if(d>3.5){p.x=m.x;p.z=m.z}else{const k=1-Math.exp(-dt*13);p.x+=(tx-p.x)*k;p.z+=(tz-p.z)*k}p.fart=lerp(p.fart,m.al>.6?0:m.f,1-Math.exp(-dt*12));let e=((m.r-p.rot+PI*9)%TAU)-PI;p.rot+=e*(1-Math.exp(-dt*14));p.arb=m.b?1:0;saetSpor(p,dt)}
let hT=0;function egenHist(dt){hT-=dt;if(hT>0)return;hT=.25;const j=S.jeg;if(j.ude)return;const h=hvor(j),s=j.hist[j.hist.length-1];if(!s||s.rum!==h)j.hist.push({rum:h,t:S.t});if(j.hist.length>14)j.hist.shift()}
const RUM=()=>[...V.HUSE,V.MOLLE,...V.ZONER];const stedId=z=>{const i=RUM().indexOf(z);return i>=0?String(i):'u'+z.nav};const stedFra=k=>{k=String(k);if(k[0]==='u'){const h=[...V.HUSE,V.MOLLE].find(q=>q.id===k.slice(1));return h&&(h.ude||(h.ude={navn:'Uden for '+h.navn.toLowerCase(),hvor:'uden for '+h.navn.toLowerCase(),nav:h.id}))}return RUM()[+k]};
/* ---------- gæsten: hvad fortæller værten? ---------- */
function modtag(d){const mp=S.mp,e=d.e,hs=S.hs;
  if(e==='lobby'){mp.med=d.med;mp.vaert=d.vaert;if(d.til&&S.fase==='slut')oprydScene(),S.fase='menu';if(S.fase==='menu')tegnLobby();return}
  if(e==='start'){mp.vaert=d.vaert;saetHoens(d.hs,d.mig);S.niv=d.niv;S.antalR=d.ar;nulstil();$('raad').classList.remove('on','dom');for(const k of['dom','boble','skriv','kald'])$(k).className='';d.r.forEach(i=>S.hs[i].raev=true);S.jeg.opg=d.opg.map(([id,ok])=>({id,ok}));Mini.luk();lukKort();
    const n=d.nu;if(!n){intro();return}const h2=S.hs;for(const[i,u]of n.ude)h2[i].ude=u;if(raev){raev.fjern();raev=null}ugle.g.visible=false;S.nat=n.n;S.jeg.ring=n.ring;S.jeg.cd=n.cd;if(S.jeg.ude)bliverUgle(0,3);if(n.f==='slut')return;luk();runde(n.pos);for(const b of n.b)nyBunke(h2[b[0]],b[1],b[2],b[3]);
    if(n.raad){const r=n.raad;raadBegynd(h2[r.af],S.bunker.find(b=>b.id===r.b)||null);if(r.o){raadOpstil(r.o.filter(i=>!h2[i].ude));if(r.trin==='snak'||r.trin==='stem'){S.R.trin=r.trin;S.R.tid=r.tid;S.R.klarMig=r.klar;S.R.harStemt=r.st;raadTur()}}}return}
  if(e==='s'){if(S.fase!=='spil')return;S.nat=d.n;S.alarmCd=d.c;if(d.a&&!S.alarm)alarmNu(d.a[0],d.a[1]);else if(!d.a&&S.alarm)fikset();else if(d.a)S.alarm.t=d.a[1];
    for(let i=0;i<hs.length;i++){const p=hs[i],o=i*5,fl=d.p[o+4];if(p.ude||fl&1)continue;if(fl&4)p.m.hale=Math.max(p.m.hale,.3);if(p===S.jeg)continue;if(fl&8)p.pote=.4;netPos(p,d.p[o]/100,d.p[o+1]/100,d.p[o+2]/100,d.p[o+3]/10,fl&2)}return}
  if(e==='cd'){S.jeg.cd=d.v;return}
  if(e==='runde'){let mig=false;if(S.R)mig=raadLuk();S.nat=d.n;S.alarmCd=d.c;runde(d.pos);if(mig)stemtUd();return}
  if(e==='dit'){const j=S.jeg,o=hs[d.o];mp.dit=d.o;j.cd=d.cd;j.pote=9;j.x=lerp(j.x,o.x,.6);j.z=lerp(j.z,o.z,.6);return}
  if(e==='pluk'){const o=hs[d.o];if(o.ude)return;if(o!==S.jeg){o.x=d.x;o.z=d.z}nyBunke(o,d.x,d.z,d.id);plukSyn(o,mp.dit===d.o);mp.dit=null;return}
  if(e==='tud'){tudSvar(d.ramt);return}if(e==='besk'){besked(d.t[0],d.t[1],3);return}
  if(e==='raad'){if(S.alarm)fikset();S.fase='spil';raadBegynd(hs[d.af],S.bunker.find(b=>b.id===d.b)||null);return}
  if(e==='slut'){if(S.R)raadLuk();hs.forEach(p=>p.raev=d.r.includes(p.i));slut(d.hvem,d.aarsag);return}
  const R0=S.R;if(!R0)return;
  if(e==='ind')raadOpstil(d.o);else if(e==='sig'){if(R0.trin!=='ind')sigNu(hs[d.i],d.t)}else if(e==='trin'){R0.trin=d.t;R0.tid=d.tid;R0.kt=d.k;R0.valgt=null;if(d.t==='stem')Ly.spil('stemme');raadTur()}else if(e==='kt'){R0.kt=d.k;raadTur()}
  else if(e==='tid')R0.tid=d.v;else if(e==='tael')taelNu(d.f,d.o);else if(e==='dom'){if(R0.fuld){R0.stemmer=R0.fuld;raadKort()}const u=d.ud==null?null:hs[d.ud];if(u)u.raev=d.r;domNu(u,d.lig,d.fl)}}
/* ---------- rådslagning, når der er rigtige spillere ---------- */
function raadTurMp(){const R0=S.R,j=S.jeg;if(!R0||(R0.trin!=='snak'&&R0.trin!=='stem'))return;raadKort();const v=R0.valgt!=null?S.hs[R0.valgt]:null,sn=R0.trin==='snak',ti='<b id="tid"></b>',kt=R0.kt&&R0.kt[1]>1?` · ${R0.kt[0]} af ${R0.kt[1]} er klar`:'';$('skriv').className=j.ude?'':'on';let h;
  if(j.ude)h=`<div class="hint">${sn?'Du er ude og kan kun lytte med':'De andre stemmer'} ${ti}</div>`;
  else if(sn){if(v===j&&R0.tur>0){const z=R0.egne=R0.egne||(()=>{const s=vedTid(j,R0.bunke?R0.bunke.t:S.t-6);return bland([s,...bland(RUM().filter(q=>q!==s)).slice(0,2)])})();h=`<div class="hint">Fortæl, hvor du var</div><div class="valgr">${z.map(q=>`<button data-sv="${stedId(q)}">Jeg var ${q.hvor}</button>`).join('')}</div>`}
    else if(v&&v!==j&&R0.tur>0)h=`<div class="valgr"><button data-r="hvor">Hvor var du?</button><button data-r="set">Hvem så du?</button><button data-r="mis">Jeg mistænker ${esc(v.navn)}</button><button data-r="tro">Jeg stoler på ${esc(v.navn)}</button><button data-r="saa">Jeg så ${esc(v.navn)} gøre det!</button></div>`;
    else h=`<div class="hint">${R0.tur>0?'Snak sammen, og tryk på en høne for at spørge':'Snak sammen'} ${ti}${kt}</div><div class="valgr">${R0.klarMig?'':'<button class="st" data-r="klar">Klar til at stemme</button>'}</div>`}
  else h=R0.harStemt?`<div class="hint">Din stemme er afgivet ${ti}${kt}</div>`:`<div class="hint">${v?'':'Tryk på den, du vil stemme ud '}${ti}</div><div class="valgr"><button data-r="spring">Stem på ingen</button>${v?`<button class="st" data-r="stem">Stem ${esc(v.navn)} ud</button>`:''}</div>`;
  $('rk').innerHTML=h;tidVis()}
const tidVis=()=>{const t=$('tid'),R0=S.R;if(t&&R0){const s=Math.max(0,Math.ceil(R0.tid));if(t.textContent!==s+' s')t.textContent=s+' s'}};
$('skriv').addEventListener('submit',e=>{e.preventDefault();const i=$('skrivt'),t=i.value.trim();i.value='';if(t&&S.R)bed({a:'skriv',t})});
if(window.visualViewport){const kb=()=>document.documentElement.style.setProperty('--kb',Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop)+'px');visualViewport.addEventListener('resize',kb);visualViewport.addEventListener('scroll',kb)}
/* ---------- sendes og ses efter ved hvert billede ---------- */
function mpHvert(dt){const mp=S.mp,R0=S.R,f=S.fase;mp.sT-=dt;
  if(R0&&(R0.trin==='snak'||R0.trin==='stem')){R0.tid-=dt;tidVis()}
  if(mp.v){for(const p of S.hs)if(p.vaek&&p.vaekT>0&&!p.bot){p.vaekT-=dt;if(p.vaekT<=0){overtag(p);if(R0)klarTal()}}
    if(R0&&(R0.trin==='snak'||R0.trin==='stem')){const l=levende().filter(p=>!p.bot);if(R0.trin==='snak'){if((l.every(p=>R0.klar.has(p.i))||R0.tid<=0)&&!R0.ko.length&&R0.vent<.3)mpTrin('stem',30)}else if(l.every(p=>R0.hst[p.i]!=null)||R0.tid<=0)stemNu()}
    if(mp.sT<=0){if(f==='spil'){mp.sT=.1;const a=[];for(const p of S.hs)a.push(Math.round(p.x*100),Math.round(p.z*100),Math.round((((p.rot%TAU)+TAU)%TAU)*100),Math.round(p.fart*10),(p.ude?1:0)|((p.arb>0||(p===S.jeg&&Mini.aktiv))?2:0)|(p.m.hale>.15?4:0)|(p.pote>0?8:0));Net.send({e:'s',n:+S.nat.toFixed(4),c:+S.alarmCd.toFixed(1),a:S.alarm?[S.alarm.type,+S.alarm.t.toFixed(1)]:0,p:a});if((mp.cT=(mp.cT||0)+1)%8===0)for(const p of raeve())tilP(p,{e:'cd',v:+p.cd.toFixed(1)})}
      else{mp.sT=1;Net.send({e:'tid',v:R0&&R0.tid?+R0.tid.toFixed(1):0})}}}
  else if(mp.sT<=0&&f==='spil'&&!S.jeg.ude){mp.sT=.1;const j=S.jeg;Net.send({a:'p',x:+j.x.toFixed(2),z:+j.z.toFixed(2),r:+j.rot.toFixed(2),f:+j.fart.toFixed(1),b:Mini.aktiv?1:0})}
  const v=$('vent'),tavs=f!=='menu'&&(!Net.ok||(!mp.v&&nu()-mp.set>3.5));if(v.classList.contains('on')!==tavs)v.className=tavs?'on':'';if(tavs)v.textContent=!Net.ok?'Forbindelsen røg. Prøver igen…':`Venter på ${mp.vaert}…`}

/* ================= SKÆRM ================= */
let beT=0;function besked(a,b,t){$('bes').innerHTML=`<b>${esc(a)}</b><span>${esc(b||'')}</span>`;$('bes').className='on';beT=t||3}
const IK={opg:'<path d="M12 3c4 0 7 6 7 10.500a7 7 0 0 1-14 0C5 9 8 3 12 3z"/>',ring:'<path d="M12 3a2 2 0 0 1 2 2c3 1 4 4 4 7 0 3 1 4 2 5H4c1-1 2-2 2-5 0-3 1-6 4-7a2 2 0 0 1 2-2zM10 19h4a2 2 0 0 1-4 0z"/>',raab:'<path d="M3 10v4l3 .5L7 20h3l-1-5 9 4V5l-9 4.500zM20 9.500v5a3 3 0 0 0 0-5z"/>',pluk:'<path d="M20 4C12 4 6 9 5.500 16L4 20l1.500.500L7 17c7 0 12-5 13-13zM8 15c2-4 5-6 9-8-3 3-6 5-9 8z"/>',grav:'<path d="M4 18a8 7 0 0 1 16 0zM12 3l4 4h-2.500v3h-3V7H8z"/>',drill:'<path d="M13 2L5 13h5l-1 9 9-12h-6z"/>',fiks:'<path d="M20 7a5 5 0 0 1-7 5l-7 8-3-3 8-7a5 5 0 0 1 6-6.500L14 6.500l.500 3 3 .500z"/>',tud:'<path d="M4 4l4 2h8l4-2v9a8 8 0 0 1-16 0zM9 9a2.200 2.200 0 1 0 .01 0zM15 9a2.200 2.200 0 1 0 .01 0z"/>'};
const ik=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
function uiOpg(){const j=S.jeg;$('opgk').textContent=j.ude?'Du er ugle':`Opgaver ${j.opg.filter(o=>o.ok).length}/${j.opg.length}`;$('opg').innerHTML=(j.ude?'':j.raev?'<li class="hd">Lad, som om du arbejder</li>':'')+(j.ude?'':j.opg.map(o=>`<li class="${o.ok?'ok':''}">${V.STED[o.id].navn}<span>${(V.HUSE.find(h=>h.id===V.STED[o.id].hus)||(V.STED[o.id].hus?V.MOLLE:V.ZONER[0])).navn}</span></li>`).join(''))}
let sidUi='';function ui(){if(S.fase!=='spil')return;const j=S.jeg,H0=handling(),a=[];
  if(j.ude){a.push(['tud','tud',S.tudCd>0?Math.ceil(S.tudCd):'Tud',S.tudCd>0]);if(!S.mp)a.push(['spol','drill',S.spol>1?'Normal':'Spol frem',false])}
  else{if(H0)a.push([H0.a,H0.i,H0.t,false,'prim']);if(j.raev){const o=bytte();a.push(['pluk','pluk',j.cd>0?Math.ceil(j.cd):'Pluk',j.cd>0||!o,'rv']);if(huller()>=0)a.push(['grav','grav','Kryb ned',false]);a.push(['drill','drill',S.alarm?'I gang':S.alarmCd>0?Math.ceil(S.alarmCd):'Drilleri',!!S.alarm||S.alarmCd>0])}}
  const h=a.map(q=>`<button data-h="${q[0]}" class="${q[4]||''}" ${q[3]?'disabled':''}>${ik(q[1])}<b>${q[2]}</b></button>`).join('');if(h!==sidUi){$('kn').innerHTML=h;sidUi=h}
  $('alarm').className=S.alarm?'on':'';$('opgb').classList.toggle('lavt',!!S.alarm);if(S.alarm){const t=S.alarm.type==='varme'?`Æggene bliver kolde: <b>${Math.ceil(S.alarm.t)}</b>`:'Lygterne er ude: <b>værkstedet</b>';if($('alarm').innerHTML!==t)$('alarm').innerHTML=t}}
const huller=()=>V.HULLER.findIndex(h=>af(h,S.jeg)<1.7);
const bytte=()=>{let b=null,bd=1.9;for(const o of hoens()){const d=af(o,S.jeg);if(d<bd&&V.fri(o.x,o.z,S.jeg.x,S.jeg.z)){bd=d;b=o}}return b};
function handling(){const j=S.jeg;if(j.ude||Mini.aktiv)return null;const b=S.bunker.find(q=>af(q,j)<3&&V.fri(q.x,q.z,j.x,j.z));if(b)return{a:'raab',i:'raab',t:'Slå alarm',b};if(S.alarm&&af(V.STED[S.alarm.type],j)<1.9)return{a:'fiks',i:'fiks',t:'Reparer'};
  const o=j.opg.find(q=>!q.ok&&af(V.STED[q.id],j)<1.75);if(o)return{a:'opg',i:'opg',t:'Opgave',o};if(af(j,V.KLOKKE)<2.7&&j.ring&&!S.alarm&&S.rundeT>12)return{a:'ring',i:'ring',t:'Ring'};return null}
function goer(a){const j=S.jeg;if(S.fase!=='spil'||S.pause)return;Ly.start();const h=handling();
  if(a==='prim'){if(!h)return;a=h.a}
  if(a==='raab'&&h&&h.b)bed({a:'raab',b:h.b.id});else if(a==='ring'&&h&&h.a==='ring')bed({a:'ring'});
  else if(a==='opg'&&h&&h.o){const id=h.o.id;Mini.aabn(id,V.STED[id].navn,()=>opgaveKlar(j,id))}
  else if(a==='fiks'&&S.alarm){const id=S.alarm.type;Mini.aabn(id,V.STED[id].navn,()=>bed({a:'fiks',type:id}))}
  else if(a==='pluk'){const o=bytte();if(j.raev&&o)bed({a:'pluk',o:o.i})}
  else if(a==='grav')kort('grav');
  else if(a==='drill'){$('drl').classList.toggle('on')}
  else if(a==='tud'&&!(S.tudCd>0)){S.tudCd=12;Ly.spil('tud');bed({a:'tud',x:S.uglep.x,z:S.uglep.z})}
  else if(a==='spol'){S.spol=S.spol>1?1:3}ui()}
$('kn').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.preventDefault();goer(b.dataset.h)});
$('drl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('drl').classList.remove('on');bed({a:'drill',type:b.dataset.d})});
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
$('kortv').addEventListener('click',e=>{if(e.target===$('kortc')&&S.kort==='grav'){const r=$('kortc').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*72-36,z=(e.clientY-r.top)/r.height*57-29,nu=huller();let b=-1,bd=7;V.HULLER.forEach((h,i)=>{const d=Math.hypot(h.x-x,h.z-z);if(i!==nu&&d<bd){bd=d;b=i}});if(b>=0&&nu>=0){lukKort();if(gaest())Net.send({a:'grav',til:b});grav(S.jeg,b)}return}Ly.spil('klik');lukKort()});
$('bkort').onclick=()=>{Ly.start();S.kort?lukKort():kort()};
const lydknap=()=>{$('mute').classList.toggle('fra',!valg.lyd);$('mute').setAttribute('aria-label',valg.lyd?'Slå lyd fra':'Slå lyd til')};
$('mute').onclick=()=>{valg.lyd=!valg.lyd;LS.set('valg',valg);Ly.start();Ly.stum(!valg.lyd);lydknap()};lydknap();
$('pau').onclick=()=>{if(S.fase!=='spil')return;S.pause=true;Mini.luk();lukKort();skaerm(`<div class="ark lav"><h2>${S.mp?'Spillet kører videre':'Pause'}</h2>${S.mp?`<p>${S.mp.v?'Hvis du forlader spillet, lukker det for alle.':'Forlader du spillet, tager computeren over for dig.'}</p>`:''}<button class="stor" data-a="videre">Spil videre</button><div class="to"><button data-a="opgiv">${S.mp?'Forlad':'Stop'} spillet</button></div></div>`,'fuld')};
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
  else if(S.fase==='raad'&&S.R&&S.R.trin!=='ind'){const h=V.HH,q=S.R,n=q.raekker.length,dm=q.trin==='dom'&&q.ud;if(dm){const e=S.R.ud;Kp.set(h.x+.4,2.0,h.z+(st?8.6:7.6));Kl.set(h.x,st?.7:1.25,h.z+3);fov=st?44:36}else{const br=Math.max(...q.raekker.map(r=>r.b)),hy=q.raekker[n-1].y+2.6;fov=st?46:38;const v=Math.tan(fov*PI/360),d=Math.max(br/2/(v*as)+.8,hy/2/v/(st?S.mp?.37:.44:innerHeight<=560?.62:.50));Kp.set(h.x+Math.sin(t*.3)*.25,hy*.55+.8,h.z+d);Kl.set(h.x,st?hy*.5-d*v*(S.mp?.52:.36):hy*.5-d*v*(innerHeight<=560?.18:.46),h.z);if(!st&&innerHeight<=560){const sk=d*v*as*.48;Kp.x+=sk;Kl.x+=sk}if(q.taler&&q.taler.px){Kl.x+=(q.taler.px.x-h.x)*.12;Kp.x+=(q.taler.px.x-h.x)*.1}}bl=2.6}
  else if(S.fase==='slut'){const k=glat(0,6,S.slutT);if(S.slut.hvem==='hoens'){Kp.set(Math.sin(t*.14)*1.2,lerp(2.1,2.6,k),lerp(st?11.2:10.5,st?12.6:12,k));Kl.set(0,st?2.6:1.9,0);fov=st?64:46}else{Kp.set(lerp(1.4,.3,k),lerp(1.2,1.5,k),lerp(9.4,st?12:10.6,k));Kl.set(0,st?.8:1.2,5);fov=st?44:36}bl=2}
  else{const p=S.jeg.ude?S.uglep:S.jeg,q=S.jeg.ude?1.25:S.alarm&&S.alarm.type==='lygte'&&!S.jeg.raev?.88:1,z=(st?1.17:.94)*q,e=S.ryst>0?S.ryst*.5:0;const vx=S.jeg.ude?0:S.jeg.vx*.22,vz=S.jeg.ude?0:S.jeg.vz*.22;Kp.set(p.x+vx+Math.sin(t*61)*e,15.2*z,p.z+vz+(st?10.4:11)*z+Math.cos(t*53)*e);Kl.set(p.x+vx,.6,p.z+vz+(st?.8:.2));fov=st?46:40;bl=7}
  const k=snap?1:1-Math.exp(-dt*bl);snap=false;K.p.lerp(Kp,k);K.l.lerp(Kl,k);K.fov=lerp(K.fov,fov,k);Gr.ka.position.copy(K.p);Gr.ka.lookAt(K.l);if(Math.abs(Gr.ka.fov-K.fov)>.01){Gr.ka.fov=K.fov;Gr.ka.updateProjectionMatrix()}}

/* ================= HVERT BILLEDE ================= */
function trin(dt){/* spillets gang */
  S.t+=dt;S.rundeT+=dt;const j=S.jeg,ga=gaest();if(S.opgT>0){S.opgT-=dt;if(S.opgT<=0)$('opg').classList.add('skjul')}S.alarmCd=Math.max(0,S.alarmCd-dt);S.tudCd=Math.max(0,(S.tudCd||0)-dt);if(!S.alarm&&!ga){S.nat+=dt/620;if(S.nat>=1){slut('hoens','sol');return}}
  if(S.alarm&&S.alarm.type==='varme'){S.alarm.t-=dt;if(S.alarm.t<=0&&!ga){slut('raev','kold');return}const s=Math.max(0,Math.ceil(S.alarm.t));if(s!==S.sT){S.sT=s;Ly.spil('tik');if(s%8===0)Ly.spil('alarm')}}
  if(!ga)for(const p of levende())if(p.bot){bot(p,dt);if(S.fase!=='spil')return}
  if(!j.ude){const[x,z]=Mini.aktiv||S.kort||S.pause?[0,0]:styr();if(!j.bot)flyt(j,x,z,dt,4.0);if(j.raev&&!j.bot)j.cd=Math.max(0,j.cd-dt*(Mini.aktiv&&!S.mp?0:1))}
  else{const[x,z]=S.kort||S.pause?[0,0]:styr(),u=S.uglep;const l=Math.max(1,Math.hypot(x,z));u.vx=lerp(u.vx||0,x/l*8.5,1-Math.exp(-dt/S.spol*4));u.vz=lerp(u.vz||0,z/l*8.5,1-Math.exp(-dt/S.spol*4));u.x=clamp(u.x+u.vx*dt/S.spol,-35,35);u.z=clamp(u.z+u.vz*dt/S.spol,-28,27)}
  if(S.mp)for(const p of S.hs)if(p!==j&&!p.ude&&(ga||(p.men&&!p.bot))){glid(p,dt);if(!ga&&p.raev)p.cd=Math.max(0,p.cd-dt)}
  for(const p of S.hs)p.pote=Math.max(0,p.pote-dt);if(!ga)iagttag(dt);else egenHist(dt)}
function opdater(dt){S.t0=(S.t0||0)+dt;U.uTid.value+=dt;const j=S.jeg;if(beT>0){beT-=dt;if(beT<=0)$('bes').className=''}S.ryst=Math.max(0,(S.ryst||0)-dt);
  if(S.fase==='spil'&&(!S.pause||S.mp)){let r=dt*(j.ude&&!S.mp?S.spol:1);while(r>1e-5&&S.fase==='spil'){const q=Math.min(r,.04);trin(q);r-=q}}
  if(S.mp)mpHvert(dt);if(S.fase==='intro'){S.introT+=dt;if(S.mp&&S.mp.v&&S.introT>6.5)spilStart()}if(S.fase==='slut')S.slutT+=dt;
  if(S.fase==='raad'&&S.R){const R0=S.R;R0.t+=dt;if(R0.trin==='tale'||R0.trin==='snak'){R0.vent-=dt;if(R0.vent<=0&&!gaest())naesteUd()}
    else if(R0.trin==='taeller'){R0.naeste-=dt;if(R0.naeste<=0){const i=R0.orden.shift();if(i==null){if(R0.t>.6&&!R0.faerdig){R0.faerdig=1;R0.naeste=.9}else if(gaest())R0.naeste=9;else afgoer()}else{R0.stemmer[i]=R0.fuld[i];Ly.spil('stemme');S.hs[i].m.hop=.5;const n=R0.stemmer.filter(v=>v===-1).length;$('rk').innerHTML=`<div class="hint">Stemmerne tælles${n?` · ingen: ${n}`:''}</div>`;raadKort();R0.naeste=.34}}}
    else if(R0.trin==='dom'){if(!R0.ud){if(R0.t>2.6&&!gaest())raadUd()}else{if(!R0.vist&&R0.t>1.9)domVis();if(R0.t>5.4&&!gaest())raadUd()}}}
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
addEventListener('resize',()=>{if(Gr.str){Gr.str();kamSnap();if(S.fase==='raad'&&S.R&&S.R.trin!=='ind'){/* ny opstilling */const q=POS();V.saetPinde(q.ra);S.R.raekker=q.ra;S.R.rk.map(k=>S.hs[k]).forEach((p,i)=>{if(!q.P[i])return;const c=q.P[i];p.px={x:V.HH.x+c.x,y:c.y,z:V.HH.z+c.z};p.x=p.px.x;p.z=p.px.z})}}});
try{if('serviceWorker' in navigator&&isSecureContext&&!location.hostname.startsWith('127.'))navigator.serviceWorker.register('../../sw.js',{scope:'../../'}).catch(()=>{})}catch(e){}
S.raadNu=()=>{$('kald').className='';raadInd()};const kl=Net.fraLink();if(kl)S.kodeFelt=kl;
G.Falsk={S,Net,bed,opret,gaaInd,sammen,forlad,spilStart_:spilStart,valg,opdater,nyt,spilStart,pluk,raad,drilleri,opgaveKlar,goer,menu,slut,vej,ramt,hoens,raeve,levende,fikset,St,kamSnap,stemNu,saetHoens,ui};
/* start, når skriften er klar */
const go=()=>{try{init();$('load').remove();if(S.kodeFelt)sammen()}catch(e){console.error(e);$('load').innerHTML='<p>Spillet kunne ikke starte her.<br>Telefonen skal kunne vise 3D (WebGL 2).</p><a href="../../">Tilbage til Spil</a>'}};
Promise.race([Promise.all([document.fonts.load('700 20px Grand'),document.fonts.load('500 20px Tekst')]),new Promise(r=>setTimeout(r,2500))]).then(()=>setTimeout(go,60),go);
})(window);
