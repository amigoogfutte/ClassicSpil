/* 6-dagesløb – forbindelsen til de andre telefoner gennem relæet i Home Assistant */
(function(G){
'use strict';
const SPIL='seksdage',N={ws:null,kode:null,id:null,billet:null,on:null,aktiv:false,ok:false};let nr=0,tim=0,fors=0,sidst=0;
const les=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},skr=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const gyldig=j=>j&&/^https?:\/\/[^\s\/]+/.test(j.u)&&/^[A-Za-z0-9_-]{16,64}$/.test(j.k)?{u:j.u.replace(/\/+$/,''),k:j.k}:null;
N.laes=k=>{try{return gyldig(JSON.parse(atob(String(k).trim().replace(/-/g,'+').replace(/_/g,'/'))))}catch(e){return null}};
let laant=null;N.hjem=()=>laant||gyldig(les('spil.hjem',null));
/* linket i en invitation har både koden og adressen til relæet med */
N.fraLink=()=>{const q=new URLSearchParams(location.search),k=(q.get('kode')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5),h=q.get('hjem')&&N.laes(q.get('hjem'));if(h){laant=h;if(!gyldig(les('spil.hjem',null)))skr('spil.hjem',h)}if(q.has('kode')||q.has('hjem'))history.replaceState(null,'',location.pathname);return k.length===5?k:null};
N.link=()=>{const h=N.hjem(),b=btoa(JSON.stringify({u:h.u,k:h.k})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');return location.origin+location.pathname.replace(/index\.html$/,'')+'?kode='+N.kode+'&hjem='+b};
function kald(n,...a){if(N.on&&N.on[n])N.on[n](...a)}
function forbind(foerst){clearTimeout(tim);const h=N.hjem();if(!h){kald('fejl','ingenhjem');return}const mit=++nr;let ws;try{ws=new WebSocket(h.u.replace(/^http/,'ws')+'/api/spil/rum/'+h.k)}catch(e){kald('fejl','net');return}N.ws=ws;
  const stop=setTimeout(()=>{if(mit===nr&&!N.ok)try{ws.close()}catch(e){}},9000);
  ws.onopen=()=>{if(mit!==nr)return;ws.send(JSON.stringify(Object.assign({spil:SPIL},N.billet?{t:'ind',kode:N.kode,billet:N.billet}:foerst)))};
  ws.onmessage=e=>{if(mit!==nr)return;let m;try{m=JSON.parse(e.data)}catch(x){return}sidst=performance.now();
    if(m.t==='rum'){clearTimeout(stop);const igen=m.igen;N.ok=true;fors=0;N.kode=m.kode;N.id=m.id;N.billet=m.billet;skr('seksdage_plads',{kode:m.kode,billet:m.billet,t:Date.now()});kald('rum',m,igen)}
    else if(m.t==='fejl'){clearTimeout(stop);const v=N.aktiv&&N.billet;N.slip();kald(v?'lukket':'fejl',v?'vaert':m.hvorfor)}
    else if(m.t==='lukket'){N.slip();skr('seksdage_plads',null);kald('lukket',m.hvorfor)}
    else if(m.t==='m')kald('m',m.d,m.fra);else kald(m.t,m)};
  ws.onclose=()=>{clearTimeout(stop);if(mit!==nr||!N.aktiv)return;const var_=N.ok;N.ok=false;if(!N.billet){N.slip();kald('fejl','net');return}if(var_)kald('net',false);if(++fors>12){N.slip();kald('lukket','net');return}tim=setTimeout(()=>forbind(),Math.min(6000,300*Math.pow(1.7,fors)))}}
N.slip=()=>{N.aktiv=false;N.ok=false;nr++;clearTimeout(tim);const w=N.ws;N.ws=null;N.billet=null;if(w)try{w.close()}catch(e){}};
N.opret=(p,on)=>{N.slip();N.on=on;N.aktiv=true;fors=0;forbind(Object.assign({t:'opret'},p))};
N.ind=(kode,p,on)=>{N.slip();N.on=on;N.aktiv=true;fors=0;const g=les('seksdage_plads',null);forbind(Object.assign({t:'ind',kode},g&&g.kode===kode&&Date.now()-g.t<36e5?{billet:g.billet}:{},p))};
N.sidstePlads=()=>{const g=les('seksdage_plads',null);return g&&Date.now()-g.t<9e5?g.kode:null};
const raa=N.raa=o=>{if(N.ok&&N.ws&&N.ws.readyState===1)N.ws.send(JSON.stringify(o))};
N.send=(d,til)=>raa(til==null?{t:'m',d}:{t:'m',til,d});
N.farvel=()=>{raa({t:'farvel'});skr('seksdage_plads',null);const w=N.ws;N.ws=null;N.slip();if(w)setTimeout(()=>{try{w.close()}catch(e){}},400)};
addEventListener('visibilitychange',()=>{if(!document.hidden&&N.aktiv&&N.billet&&!(N.ws&&N.ws.readyState<2)){fors=0;forbind()}});
addEventListener('online',()=>{if(N.aktiv&&N.billet&&!N.ok){fors=0;forbind()}});
G.Net=N;
})(window);
