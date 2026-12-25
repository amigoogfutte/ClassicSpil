// Regler for 7-kabale – uden skærm, så de kan prøves af for sig selv.
// Bunker: 0-6 søjler, 7 bordbunken (vendte kort), 8-11 grundbunker (spar, hjerter, klør, ruder), 12 talonen.
// Kort: farve*13+værdi (0=es … 12=konge). Rød = ulige farve.
(function(G){
const V=c=>c%13,F=c=>c/13|0,ROED=c=>F(c)&1;
function bland(seed){let s=seed>>>0;const rn=()=>{s=(s+0x6D2B79F5)>>>0;let q=Math.imul(s^s>>>15,1|s);q=(q+Math.imul(q^q>>>7,61|q))^q;return(q^q>>>14)>>>0};
  const k=Array.from({length:52},(_,i)=>i);for(let i=51;i>0;i--){const j=Math.floor(rn()/4294967296*(i+1));[k[i],k[j]]=[k[j],k[i]]}return k}
function del(seed,vend){const k=bland(seed),t=[],d=[];let p=0;for(let c=0;c<7;c++){t.push(k.slice(p,p+c+1));p+=c+1;d.push(c)}
  return{t,d,f:[0,0,0,0],s:k.slice(p).reverse(),w:[],vend,om:0}}
const kopi=S=>({t:S.t.map(a=>a.slice()),d:S.d.slice(),f:S.f.slice(),s:S.s.slice(),w:S.w.slice(),vend:S.vend,om:S.om});
const kanF=(S,c)=>S.f[F(c)]===V(c);
const kanT=(S,c,b)=>{const t=S.t[b];if(!t.length)return V(c)===12;const o=t[t.length-1];return ROED(o)!==ROED(c)&&V(o)===V(c)+1};
const vundet=S=>S.f[0]+S.f[1]+S.f[2]+S.f[3]===52;
const kort=(S,a,n)=>a<7?S.t[a].slice(S.t[a].length-n):a===7?S.w.slice(-1):a<12?[(a-8)*13+S.f[a-8]-1]:[];
function lovlig(S,a,b,n){
  if(a===12)return S.s.length+S.w.length>0;
  if(a===b||b===7||b===12)return false;n=n||1;
  if(a<7){if(n<1||n>S.t[a].length-S.d[a])return false}else if(n!==1)return false;
  if(a===7&&!S.w.length)return false;if(a>7&&!S.f[a-8])return false;
  const c=kort(S,a,n)[0];
  if(b>7)return a<8&&n===1&&F(c)===b-8&&kanF(S,c);
  if(a<7&&n===S.t[a].length&&!S.t[b].length)return false; // konge fra tom søjle til tom søjle er spild
  return kanT(S,c,b)}
// Udfører et træk direkte i S og fortæller, om et kort blev vendt
function flyt(S,a,b,n){
  if(a===12){if(S.s.length){for(let i=0;i<S.vend&&S.s.length;i++)S.w.push(S.s.pop())}else{S.s=S.w.reverse();S.w=[];S.om++}return false}
  let k;if(a<7)k=S.t[a].splice(S.t[a].length-n,n);else if(a===7)k=[S.w.pop()];else k=[(a-8)*13+--S.f[a-8]];
  if(b>7)S.f[b-8]++;else S.t[b].push(...k);
  if(a<7&&S.t[a].length&&S.d[a]===S.t[a].length){S.d[a]--;return true}return false}
// Bedste mål, når man trykker på et kort
function maal(S,a,n){
  if(n===1&&a<8){const c=kort(S,a,1)[0];if(c!==undefined&&kanF(S,c))return 8+F(c)}
  let bedst=-1,bs=-1;for(let b=0;b<7;b++)if(lovlig(S,a,b,n)){const v=S.t[b].length?10+S.d[b]:1;if(v>bs){bs=v;bedst=b}}return bedst}
const sikker=(S,c)=>{const v=V(c),r=ROED(c),x=r?[0,2]:[1,3];return v<2||Math.min(S.f[x[0]],S.f[x[1]])>=v-1};
// Kort i talon og bordbunke, der kan nås ved at vende (uden at bruge noget)
function naaelige(S){const q={s:S.s.slice(),w:S.w.slice(),vend:S.vend,om:0},ud=new Set(),n=q.s.length+q.w.length;if(!n)return ud;
  const max=2*(Math.ceil(n/S.vend)+1);for(let i=0;i<=max;i++){if(q.w.length)ud.add(q.w[q.w.length-1]);flyt(q,12)}return ud}
const skjulte=S=>S.d.reduce((a,b)=>a+b,0),lagt=S=>S.f[0]+S.f[1]+S.f[2]+S.f[3];
const noegle=S=>S.t.map(x=>x.join()).sort().join('|')+'#'+S.f.join();
function bordtraek(S){const u=[];
  for(let a=0;a<7;a++){const t=S.t[a],ab=t.length-S.d[a];if(!ab)continue;if(kanF(S,t[t.length-1]))u.push([a,8+F(t[t.length-1]),1]);
    for(let n=ab;n>0;n--)for(let b=0;b<7;b++)if(lovlig(S,a,b,n))u.push([a,b,n])}
  for(let f=0;f<4;f++)if(S.f[f]>1)for(let b=0;b<7;b++)if(S.t[b].length&&lovlig(S,8+f,b,1))u.push([8+f,b,1]);return u}
// Vend til kortet c ligger øverst, og læg det
function hent(S,c,vej){const q=kopi(S);vej=vej.slice();for(let i=0;i<80&&q.w[q.w.length-1]!==c;i++){flyt(q,12);vej.push([12])}vej.push([7,kanF(q,c)?8+F(c):maal(q,7,1),1]);return vej}
// Tip: {vej:[træk…]} eller {vej:[]} når der ikke er flere træk, der fører nogen vegne. Ser aldrig på skjulte kort.
function tip(S){
  if(vundet(S))return{vej:[]};
  const kand=[];const kongeKlar=(S.w.length&&V(S.w[S.w.length-1])===12)||S.t.some((t,i)=>S.d[i]&&V(t[S.d[i]])===12);
  for(const m of bordtraek(S)){const [a,b,n]=m;if(a>7)continue;const t=S.t[a],c=t[t.length-n],vender=n===t.length-S.d[a]&&S.d[a]>0;
    if(b>7)kand.push([V(c)<2?100:vender?90+S.d[a]:sikker(S,c)?75:40,m]);
    else if(vender)kand.push([80+S.d[a],m]);
    else if(n===t.length&&kongeKlar)kand.push([50,m]);
    else if(n<t.length-S.d[a]&&kanF(S,t[t.length-n-1])&&sikker(S,t[t.length-n-1]))kand.push([44,m])}
  if(S.w.length){const c=S.w[S.w.length-1];if(kanF(S,c))kand.push([V(c)<2?99:sikker(S,c)?74:42,[7,8+F(c),1]]);
    const b=maal({...S,f:[99,99,99,99]},7,1);if(b>=0)kand.push([46,[7,b,1]])}
  if(kand.length){kand.sort((x,y)=>y[0]-x[0]);return{vej:[kand[0][1]]}}
  const kendt=S.om>0||!S.s.length;
  const nk=naaelige(S),spil=(q,c)=>kanF(q,c)||q.t.some((_,b)=>kanT(q,c,b));
  if(!kendt)return{vej:[[12]]};
  for(const c of nk)if(spil(S,c))return{vej:[[12]]};
  // Ingen direkte træk: led efter en omrokering, der åbner noget nyt
  const h0=skjulte(S),l0=lagt(S);let koe=[{S,vej:[]}];const set=new Set([noegle(S)]);
  while(koe.length&&set.size<2500){const ny=[];
    for(const k of koe)for(const m of bordtraek(k.S)){const q=kopi(k.S);flyt(q,m[0],m[1],m[2]);const id=noegle(q);if(set.has(id))continue;set.add(id);const vej=k.vej.concat([m]);
      if(skjulte(q)<h0||lagt(q)>l0)return{vej};for(const c of nk)if(spil(q,c))return{vej:hent(q,c,vej)};ny.push({S:q,vej})}
    koe=ny}
  return{vej:[],afbrudt:koe.length>0}}
// Når alle kort er vendt: rækken af træk, der lægger resten op
function faerdig(S0){if(skjulte(S0)||vundet(S0))return null;const S=kopi(S0),ud=[];let tomme=0;
  while(!vundet(S)){let m=null,lav=99;for(let a=0;a<8;a++){const p=a<7?S.t[a]:S.w;if(!p.length)continue;const c=p[p.length-1];if(kanF(S,c)&&V(c)<lav){lav=V(c);m=[a,8+F(c),1]}}
    if(!m){if(!(S.s.length+S.w.length)||++tomme>60)return null;m=[12]}else tomme=0;
    flyt(S,m[0],m[1],m[2]);ud.push(m)}return ud}
G.Regler={V,F,ROED,bland,del,kopi,kanF,kanT,vundet,kort,lovlig,flyt,maal,tip,faerdig,skjulte,lagt,naaelige,bordtraek};
})(typeof window==='undefined'?globalThis:window);
