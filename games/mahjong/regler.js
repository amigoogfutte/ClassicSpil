/* Mahjong – brætter, regler og twist. Ingen grafik her, så alt kan prøves af for sig selv. */
(function(G){
'use strict';
const RND=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const bland=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* lag: [forskydning x, forskydning y, rækker…] – X er en brik */
const lag=(...L)=>{const p=[];L.forEach((l,z)=>{const[dx,dy,...r]=l;r.forEach((s,y)=>[...s].forEach((c,x)=>{if(c==='X')p.push([Math.round((x+dx)*2),Math.round((y+dy)*2),z])}))});return p};
const ring=(()=>{const p=[];for(let c=1;c<6;c++)p.push([c*2,2]);for(let r=2;r<7;r++)p.push([10,r*2]);for(let c=4;c>0;c--)p.push([c*2,12]);for(let r=5;r>1;r--)p.push([2,r*2]);return p})();

const BANER=[
 {id:'have',navn:'Blomsterhaven',tw:'guld',titel:'Guldsole',tekst:'Tag to sole, så snupper solen et ekstra par for dig.',
  pos:lag([0,0,'XX.X.XX','XXX.XXX','XXXXXXX','.XXXXX.','XXXXXXX','XXX.XXX','XX...XX'],[0,1,'.X...X.','.XXXXX.','..X.X..','.XXXXX.','.X...X.'],[0,2,'.X...X.','.......','.X...X.'])},
 {id:'is',navn:'Isfjorden',tw:'is',titel:'Frosne brikker',tekst:'Tag et par lige op ad isen, så revner den. Tyk is skal have to slag.',
  pos:lag([0,0,'..XXX..','.XXXXX.','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','.XXXXX.','..XXX..'],[.5,1.5,'.XXXX.','XXXXXX','XXXXXX','.XXXX.'],[1,2.5,'..X..','.X.X.','..X..'])},
 {id:'skov',navn:'Natskoven',tw:'nat',titel:'Mørke',tekst:'Kun de brikker, der ligger frit, kan ses. Find to lanterner, så lyser hele skoven op.',
  pos:lag([0,0,'...X...','..XXX..','.XXXXX.','..XXX..','.XXXXX.','XXXXXXX','.XXXXX.','XXXXXXX','..XXX..'],[0,2,'..XXX..','...X...','..XXX..','.XXXXX.','..XXX..','.XXXXX.'],[0,4,'...X...','..XXX..','...X...'])},
 {id:'slot',navn:'Ridderborgen',tw:'kaede',titel:'Nøgler og kæder',tekst:'Kæderne holder brikkerne fast. Find to nøgler i samme farve, så falder kæderne af.',
  pos:lag([0,0,'X.X.X.X','XXXXXXX','XXXXXXX','XXX.XXX','XXXXXXX','XXXXXXX','XXX.XXX','XXX.XXX'],[0,1,'XX...XX','XX.X.XX','.X...X.','XX.X.XX','XX...XX'],[0,2,'X.....X','.......','X.....X'])},
 {id:'strand',navn:'Stranden',tw:'vand',titel:'Tidevand',tekst:'Vandet stiger og falder. Brikker under vand kan ikke tages, før det er lavvande.',
  pos:lag([0,0,'.XXXXX.','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','.XXXXX.'],[.5,.5,'..XX..','.XXXX.','......','.XXXX.','.XXXX.','..XX..'])},
 {id:'gaard',navn:'Bondegården',tw:'makker',titel:'Makkerpar',tekst:'Her skal du ikke finde to ens, men to, der hører sammen. Som musen og osten.',
  pos:lag([0,0,'...X...','..XXX..','.XXXXX.','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXX.XXX'],[0,2,'...X...','.XX.XX.','.XXXXX.','.XX.XX.','.X...X.'],[0,4,'..XXX..'])},
 {id:'tivoli',navn:'Tivoli',tw:'karrusel',titel:'Karrusel',tekst:'Den øverste ring drejer et hak, hver gang du tager et par. Tryk Drej, hvis du vil hjælpe den på vej.',ring,
  pos:lag([0,0,'.XXXXX.','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','.XXXXX.']).concat(ring.map(([x,y])=>[x,y,1]),[[6,6,1],[6,8,1]])},
 {id:'vulkan',navn:'Vulkanøen',tw:'lava',titel:'Lavabrikker',tekst:'Lavabrikkerne tæller ned for hvert par. Tag dem, før de når nul, ellers blander vulkanen hele brættet.',
  pos:lag([0,0,'..X.X..','.XX.XX.','.XXXXX.','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX'],[.5,2.5,'..XX..','.XXXX.','.XXXX.','XXXXXX'],[1,4,'.XXX.','.XXX.'])},
 {id:'rum',navn:'Rummet',tw:'tyngde',titel:'Tyngdekraft',tekst:'Brikkerne falder i pilens retning, når der bliver plads. Efter hvert fjerde par vender tyngdekraften.',
  pos:lag([0,0,...Array(9).fill('XXXXXXXX')])},
 {id:'tal',navn:'Talskolen',tw:'tyve',titel:'Bliver 20',tekst:'Find to tal, der giver 20 tilsammen. Som 13 og 7.',
  pos:lag([0,0,'XXXXXX','XXXXXX','XXXXXX','XXXXXX','XXXXXX','XXXXXX','XXXXXX'],[1,1,'X..X','XXXX','.XX.','XXXX','X..X'],[2,3,'XX'])},
 {id:'hus',navn:'Spøgelseshuset',tw:'lyn',titel:'Lynglimt',tekst:'Motiverne kan kun ses, når det lyner. Husk, hvor de ligger. En brik, du trykker på, viser sig også.',
  pos:lag([0,0,'...X...','..XXX..','.XXXXX.','XXXXXXX','X.XXX.X','XXXXXXX','X.XXX.X','XXXXXXX','XXX.XXX'],[0,2,'..X.X..','.XX.XX.','...X...','.XX.XX.','...X...'])},
 {id:'by',navn:'Neonbyen',tw:'tre',titel:'Tre ens',tekst:'Saml tre ens i bakken forneden, så forsvinder de. Bliver bakken fuld, er det slut.',
  pos:lag([0,0,'XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX'],[.5,.5,'XX.XXX','XXXXXX','XXX.XX','XX.XXX','XXXXXX'],[1,1,'X.XXX','XX..X','X.XX.','XXX.X'],[1.5,1.5,'X.XX','.X.X','X..X'])}
];
const KLASSISK=[
 {id:'taarn',navn:'Tårnet',tw:'',titel:'Klassisk',tekst:'Find to ens brikker, der ligger frit, og ryd hele stablen.',pos:(()=>{const p=[];for(let r=0;r<10;r++)for(let c=0;c<6;c++)p.push([c*2,r*2,0]);for(let r=1;r<9;r++)for(let c=1;c<5;c++)p.push([c*2,r*2,1]);for(let r=2;r<8;r++)for(let c=2;c<4;c++)p.push([c*2,r*2,2]);for(let r=3;r<7;r++)p.push([5,r*2,3]);return p})()},
 {id:'skildpadde',navn:'Skildpadden',tw:'',titel:'Klassisk',tekst:'Det store klassiske bræt med 144 brikker. Bedst på tablet og pc.',pos:(()=>{const p=[];[[1,12],[3,10],[2,11],[1,12],[1,12],[2,11],[3,10],[1,12]].forEach(([a,b],r)=>{for(let c=a;c<=b;c++)p.push([c*2,r*2,0])});p.push([0,7,0],[26,7,0],[28,7,0]);for(let r=1;r<7;r++)for(let c=4;c<10;c++)p.push([c*2,r*2,1]);for(let r=2;r<6;r++)for(let c=5;c<9;c++)p.push([c*2,r*2,2]);for(let r=3;r<5;r++)for(let c=6;c<8;c++)p.push([c*2,r*2,3]);p.push([13,7,4]);return p})()}
];
const ALLE=BANER.concat(KLASSISK),find=id=>ALLE.find(b=>b.id===id);
/* særlige motiver: 100-102 nøgler, 110 sol, 111 lanterne */
const NOEGLE=100,SOL=110,LAMPE=111,PLADS=7,VAND=[0,2,4,2];

/* ---------- hvem ligger hvor ---------- */
const K=(x,y,z)=>(z*64+y+2)*64+x+2;
function kort(g){const m=new Map();for(const t of g.t)if(t.liv)m.set(K(t.x,t.y,t.z),t);return m}
function daekket(m,t){for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(m.has(K(t.x+a,t.y+b,t.z+1)))return true;return false}
function side(m,t,d){for(let b=-1;b<2;b++)if(m.has(K(t.x+2*d,t.y+b,t.z)))return true;return false}
const underVand=(g,t)=>g.tw==='vand'&&VAND[g.vand]>0&&t.y+1>(8-VAND[g.vand])*2;
function fri(g,t,m){m=m||kort(g);if(!t.liv||t.is||t.laas!=null||underVand(g,t)||daekket(m,t))return false;return g.tw==='tre'||!side(m,t,-1)||!side(m,t,1)}
const frie=(g,m)=>{m=m||kort(g);return g.t.filter(t=>fri(g,t,m))};
function passer(g,a,b){if(a===b)return false;if(a.s>=NOEGLE||b.s>=NOEGLE)return a.s===b.s;if(g.tw==='makker')return a.s!==b.s&&(a.s>>1)===(b.s>>1);if(g.tw==='tyve')return a.s+b.s===20;return a.s===b.s}
function par(g){const f=frie(g),u=[];for(let i=0;i<f.length;i++)for(let j=i+1;j<f.length;j++)if(passer(g,f[i],f[j]))u.push([f[i],f[j]]);return u}

/* ---------- det, der sker, når et par er taget ---------- */
const DIR=[[0,1],[-1,0],[0,-1],[1,0]]; // ned, venstre, op, højre
function fald(g){const[dx,dy]=DIR[g.ret],W=8,H=9,gi={};let n=0;for(const t of g.t)if(t.liv)gi[t.x/2+','+t.y/2]=t;
  if(dy){for(let c=0;c<W;c++){let p=dy>0?H-1:0;for(let k=0;k<H;k++){const r=dy>0?H-1-k:k,t=gi[c+','+r];if(t){if(r!==p){t.y=p*2;n++}p-=dy}}}}
  else{for(let r=0;r<H;r++){let p=dx>0?W-1:0;for(let k=0;k<W;k++){const c=dx>0?W-1-k:k,t=gi[c+','+r];if(t){if(c!==p){t.x=p*2;n++}p-=dx}}}}return n}
function drej(g){const R=find(g.id).ring;for(const t of g.t)if(t.ring!=null){t.ring=(t.ring+1)%R.length;t.x=R[t.ring][0];t.y=R[t.ring][1]}}
const naer=(a,b)=>Math.abs(a.z-b.z)<2&&Math.abs(a.x-b.x)<=2&&Math.abs(a.y-b.y)<=2;
/* returnerer hændelser, som grafikken kan vise */
function efter(g,ps){const h=[];g.trin++;
  if(g.tw==='is'){const ramt=new Set();for(const t of g.t)if(t.liv&&t.is&&ps.some(p=>naer(p,t)))ramt.add(t);for(const t of ramt){t.is--;h.push({n:t.is?'revne':'toe',i:t.i})}
    // is, der ligger helt alene, smelter af sig selv
    for(const t of g.t)if(t.liv&&t.is&&!g.t.some(o=>o!==t&&o.liv&&!o.is&&naer(o,t))&&!g.t.some(o=>o!==t&&o.liv&&o.is&&naer(o,t))){t.is=0;h.push({n:'toe',i:t.i})}}
  if(g.tw==='kaede'&&ps[0].s>=NOEGLE&&ps[0].s<NOEGLE+3){const c=ps[0].s-NOEGLE;for(const t of g.t)if(t.liv&&t.laas===c){t.laas=null;h.push({n:'laasop',i:t.i,c})}}
  if(g.tw==='vand'&&++g.vt>=2){g.vt=0;g.vand=(g.vand+1)%4;h.push({n:'vand'})}
  if(g.tw==='karrusel'){drej(g);h.push({n:'drej'})}
  if(g.tw==='tyngde'){if(++g.vt>=4){g.vt=0;g.ret=(g.ret+1)%4;h.push({n:'vend'})}fald(g);h.push({n:'fald'})}
  if(g.tw==='lava'){for(const t of g.t)if(t.liv&&t.lava!=null){t.lava--;h.push({n:t.lava<=0?'udbrud':'tael',i:t.i})}}
  return h}
/* knappen, som nogle baner har */
function handling(g){if(g.tw==='vand'){g.vt=0;g.vand=(g.vand+1)%4;return[{n:'vand'}]}if(g.tw==='karrusel'){drej(g);return[{n:'drej'}]}if(g.tw==='tyngde'){g.vt=0;g.ret=(g.ret+1)%4;fald(g);return[{n:'vend'},{n:'fald'}]}return null}
const cyklus=g=>g.tw==='vand'?4:g.tw==='karrusel'?18:g.tw==='tyngde'?4:0;
const klon=g=>Object.assign({},g,{t:g.t.map(t=>Object.assign({},t)),bakke:(g.bakke||[]).slice()});
/* er der overhovedet noget at gøre? */
function laast(g){if(g.tw==='tre')return false;if(par(g).length)return false;const n=cyklus(g);if(!n)return true;const c=klon(g);for(let i=0;i<n;i++){handling(c);if(par(c).length)return false}return true}

/* ---------- fordeling, der altid kan løses ----------
   Brættet spilles igennem med blanke brikker, og først bagefter får hvert par sit motiv. */
function fordel(g,motiver,r){ // motiver: liste af [s1,s2] (eller [s,s,s]) for de almindelige brikker
  for(let f=0;f<120;f++){const c=klon(g),ord=[];let ok=true;
    for(const t of c.t)t.grp=t.s>=NOEGLE?t.s:0;
    if(g.tw==='tre'){const u=[];let aaben=[];const N=motiver.length;let nye=0;
      while(true){const m=kort(c),fr=c.t.filter(t=>t.liv&&!daekket(m,t));if(!fr.length)break;const kan=aaben.length<2&&nye<N&&(aaben.length===0||r()<.45);let q;if(kan){q=[];aaben.push(q);u.push(q);nye++}else q=aaben[Math.floor(r()*aaben.length)];const t=fr[Math.floor(r()*fr.length)];t.liv=false;q.push(t.i);if(q.length===3)aaben=aaben.filter(x=>x!==q)}
      if(u.some(q=>q.length!==3))continue;const ms=bland(motiver.slice(),r);u.forEach((q,k)=>q.forEach(i=>g.t[i].s=ms[k][0]));return true}
    let igen=c.t.filter(t=>t.liv).length,tom=0;
    while(igen){const fr=frie(c),kand=[];for(let i=0;i<fr.length;i++)for(let j=i+1;j<fr.length;j++)if(fr[i].grp===fr[j].grp)kand.push([fr[i],fr[j]]);
      if(!kand.length){if(cyklus(c)&&tom<cyklus(c)){handling(c);tom++;continue}ok=false;break}
      tom=0;const hoej=kand.filter(([a,b])=>a.z+b.z>0||a.grp),q=(hoej.length&&r()<.45?hoej:kand),[a,b]=q[Math.floor(r()*q.length)];a.liv=b.liv=false;igen-=2;ord.push([a.i,b.i,a.grp]);efter(c,[a,b])}
    if(!ok)continue;
    const ms=bland(motiver.slice(),r);let k=0;ord.forEach(([a,b,gr])=>{if(gr)return;const m=ms[k++];if(r()<.5){g.t[a].s=m[0];g.t[b].s=m[1]}else{g.t[a].s=m[1];g.t[b].s=m[0]}});
    if(g.tw==='lava'){for(const t of g.t)t.lava=null;const n=ord.length;if(n>7){const v=[Math.floor(n*.2),Math.floor(n*.42),Math.floor(n*.66),Math.floor(n*.86)];v.forEach((p,j)=>{const o=ord[p];if(o)g.t[o[Math.floor(r()*2)]].lava=p+4+Math.floor(r()*3)})}}
    return true}
  return false}

/* ---------- nyt bræt ---------- */
function nyt(id,antalMotiver,froe){const b=find(id),r=RND(froe||Math.floor(Math.random()*1e9));
  for(let f=0;f<40;f++){const g={id,tw:b.tw,trin:0,vand:0,vt:0,ret:0,bakke:[],t:b.pos.map(([x,y,z],i)=>({i,x,y,z,s:-1,liv:true}))},n=g.t.length;let specielle=0;
    const vaelg=(k,fil)=>bland(g.t.filter(t=>t.s<0&&!t.is&&t.laas==null&&(!fil||fil(t))),r).slice(0,k);
    if(b.tw==='karrusel')g.t.forEach(t=>{if(t.z===1){const k=b.ring.findIndex(p=>p[0]===t.x&&p[1]===t.y);if(k>=0)t.ring=k}});
    if(b.tw==='guld'){vaelg(8).forEach(t=>t.s=SOL);specielle=8}
    if(b.tw==='nat'){vaelg(4,t=>true).forEach(t=>t.s=LAMPE);specielle=4}
    if(b.tw==='is'){const v=vaelg(16);v.forEach((t,k)=>t.is=k<5?2:1)}
    if(b.tw==='kaede'){for(let c=0;c<3;c++)vaelg(2).forEach(t=>t.s=NOEGLE+c);specielle=6;for(let c=0;c<3;c++)vaelg(6).forEach(t=>t.laas=c)}
    const rest=n-specielle,ms=[];
    if(b.tw==='tre'){const N=rest/3;for(let k=0;k<N;k++)ms.push([k%antalMotiver])}
    else if(b.tw==='tyve'){const o=bland([1,2,3,4,5,6,7,8,9,10],r);for(let k=0;k<rest/2;k++){const a=o[k%10];ms.push([a,20-a])}}
    else if(b.tw==='makker'){const o=bland([...Array(antalMotiver/2).keys()],r);for(let k=0;k<rest/2;k++){const a=o[k%o.length];ms.push([a*2,a*2+1])}}
    else{const o=bland([...Array(antalMotiver).keys()],r),brug=Math.min(antalMotiver,Math.ceil(rest/4));for(let k=0;k<rest/2;k++){const a=o[k%brug];ms.push([a,a])}}
    if(fordel(g,ms,r))return g}
  return null}
/* bland resten, så den kan løses igen */
function omfordel(g,r){r=r||Math.random;const liv=g.t.filter(t=>t.liv&&t.s<NOEGLE),ms=[];
  if(g.tw==='tre'){const c={};for(const t of liv)c[t.s]=(c[t.s]||0)+1;for(const s of g.bakke)c[s]=(c[s]||0);const l=liv.map(t=>t.s);bland(l,r);liv.forEach((t,i)=>t.s=l[i]);return true}
  const c={};for(const t of liv)c[t.s]=(c[t.s]||0)+1;
  if(g.tw==='makker'){for(const s in c)if(!(s&1))for(let k=0;k<c[s];k++)ms.push([+s,+s+1])}
  else if(g.tw==='tyve'){for(const s in c)if(+s<10)for(let k=0;k<c[s];k++)ms.push([+s,20-s]);for(let k=0;k<(c[10]||0)/2;k++)ms.push([10,10])}
  else for(const s in c)for(let k=0;k<c[s]/2;k++)ms.push([+s,+s]);
  for(let f=0;f<6;f++){if(fordel(g,ms,r))return true;
    // sidder resten fast på grund af is eller kæder, får spilleren en håndsrækning
    if(g.tw==='is'){const i=g.t.filter(t=>t.liv&&t.is);if(!i.length)return false;i.forEach(t=>t.is=f>2?0:Math.max(0,t.is-1))}
    else if(g.tw==='kaede'){const l=g.t.filter(t=>t.liv&&t.laas!=null);if(!l.length&&f)break;const cc=l.length?l[0].laas:0;l.forEach(t=>{if(t.laas===cc)t.laas=null})}
    else break}
  // ligger de sidste brikker oven på hinanden, bliver de lagt ud på bordet
  const al=g.t.filter(t=>t.liv),pl=find(g.id).pos.filter(p=>p[2]===0),mx=Math.max(...pl.map(p=>p[0]))/2,my=Math.max(...pl.map(p=>p[1]))/2;if(al.length>pl.length)return false;
  pl.sort((a,b)=>Math.hypot(a[0]-mx,a[1]-my)-Math.hypot(b[0]-mx,b[1]-my));al.forEach((t,i)=>{t.x=pl[i][0];t.y=pl[i][1];t.z=0;t.ring=null;t.is=0;t.laas=null});
  return fordel(g,ms,r)}
/* tilfældige gennemspilninger: kan resten løses? */
function kanLoeses(g,n,r){r=r||Math.random;for(let f=0;f<(n||40);f++){const c=klon(g);let tom=0;while(true){if(!c.t.some(t=>t.liv))return true;const p=par(c);if(!p.length){if(cyklus(c)&&tom<cyklus(c)){handling(c);tom++;continue}break}tom=0;const[a,b]=p[Math.floor(r()*p.length)];a.liv=b.liv=false;efter(c,[a,b])}}return false}
G.Regler={BANER,KLASSISK,ALLE,find,NOEGLE,SOL,LAMPE,PLADS,VAND,kort,fri,frie,daekket,passer,par,efter,handling,cyklus,klon,laast,fordel,nyt,omfordel,kanLoeses,underVand,bland,RND};
})(typeof globalThis!=='undefined'?globalThis:window);
