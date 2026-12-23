/* Bowling – hallen i 3D: baner, kegler, kugler, maskine, naboer og lys */
(function(G){
'use strict';
const F=G.Fysik,{BB,REND,DAEK,HOVED,R}=F,PI=Math.PI,TAU=PI*2,P=1.76;
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>v<a?a:v>b?b:v,glat=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function RNG(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lær=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const hsl=(h,s,l,a)=>`hsla(${h},${s}%,${l}%,${a==null?1:a})`;

/* ---------- de fire haller ---------- */
const HAL=[
 {navn:'Børnebanen',trae:[38,52,78],trae2:null,var:3,slid:0,glans:.8,div:'#ffb52e',rende:'#24b6c9',side:'#fff6e4',loft:'#25356b',lys:'#fff2d8',lysI:1.25,led:null,kegle:['#ff5a4e','#22b8cf','#ffc21a'],riv:['#ff5a4e','#ffd23c'],miljo:['#ffe9c4','#8fd8ff','#ff9ec0'],ton:1.12,rul:[.9,1.12],tr:[['#e8352b','#ffd23c'],['#1b9cf0','#f2ff6b'],['#7b2fd6','#ff8ad8']]},
 {navn:'Nye baner',trae:[35,45,72],trae2:null,var:2,slid:0,glans:1,div:'#1a1f2a',rende:'#141820',side:'#dfe6ef',loft:'#10131b',lys:'#f4f8ff',lysI:1.3,led:'#2f8dff',kegle:['#d8202c'],riv:['#10141d','#2f8dff'],miljo:['#ffffff','#5aa8ff','#c9d6ff'],ton:1.05,rul:[1,1]},
 {navn:'Lidt brugte baner',trae:[32,58,60],trae2:[27,62,50],var:6,slid:.45,glans:.62,div:'#6b2a7a',rende:'#3a3442',side:'#d9d0dc',loft:'#1d1226',lys:'#ffe6f4',lysI:1.15,led:'#ff3fa4',kegle:['#c8323c'],riv:['#0d8a86','#ff5fb0'],miljo:['#ff9ad2','#57e0d6','#ffd9a0'],ton:1.05,rul:[1,1]},
 {navn:'Slidte baner',trae:[29,56,47],trae2:[23,58,37],var:11,slid:1,glans:.34,div:'#5a3418',rende:'#4a4038',side:'#cfbd98',loft:'#2a1a10',lys:'#ffe2ae',lysI:1.05,led:null,kegle:['#a83a2a'],riv:['#8a4a1c','#e6c27a'],miljo:['#ffdca0','#d07a30','#fff0c8'],ton:1.05,rul:[1,1]}
];
/* ---------- kuglerne på hylden: kg, navn, farver ---------- */
const KUGLER=[
 [{kg:2.7,n:'Jordbær',c:['#e8263c','#ff8f9c','#ffd0d4']},{kg:3.2,n:'Blåhval',c:['#1470d8','#58c4ff','#d4f3ff']},{kg:3.6,n:'Frø',c:['#1f9e3f','#a6e83c','#f3ffc0']},{kg:4.1,n:'Appelsin',c:['#ff7a14','#ffc53a','#fff0b8']},{kg:4.5,n:'Enhjørning',c:['#a03ae0','#ff86d6','#ffe3f8']}],
 [{kg:4.5,n:'Mint',c:['#0fa08c','#7ef0cf','#eafff6']},{kg:5.4,n:'Rubin',c:['#8e0f22','#ea2c48','#ff9d8c']},{kg:6.4,n:'Nordlys',c:['#0a1d5a','#1f6cff','#74f0ff']},{kg:6.8,n:'Lava',c:['#1b0f12','#ff4a12','#ffc02e']},{kg:7.2,n:'Midnat',c:['#08090d','#2a2f3e','#8d99b8']}],
 [{kg:4.5,n:'Den gule',c:['#c79a10','#f0cf44','#fff2a8']},{kg:5.4,n:'Den grønne',c:['#1d5b34','#3e9a58','#a9d8a8']},{kg:6.4,n:'Den blå',c:['#173a78','#3c6cb4','#a8c4e6']},{kg:6.8,n:'Den røde',c:['#6f1420','#b43440','#e2a090']},{kg:7.2,n:'Den sorte',c:['#141416','#34343a','#6d6d78']}],
 [{kg:4.5,n:'Skrammel',c:['#9a7a2c','#c8a850','#e8d8a0']},{kg:5.4,n:'Buckel',c:['#3a5a3c','#66855c','#b0bc98']},{kg:6.4,n:'Gamle Ole',c:['#2c3c58','#566a88','#a4b0bc']},{kg:6.8,n:'Hakket',c:['#5a2420','#8c4a3c','#c49a84']},{kg:7.2,n:'Kanonen',c:['#1c1a18','#3c3834','#78706a']}]
];

/* ---------- støj ---------- */
const stoj3=(()=>{const p=new Uint8Array(512),r=RNG(7);for(let i=0;i<256;i++)p[i]=i;for(let i=255;i;i--){const j=Math.floor(r()*(i+1)),t=p[i];p[i]=p[j];p[j]=t}for(let i=0;i<256;i++)p[256+i]=p[i];
  const h=(x,y,z)=>p[p[p[x&255]+(y&255)]+(z&255)]/255,f=t=>t*t*(3-2*t);
  return(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=f(x-X),v=f(y-Y),w=f(z-Z);
    return lerp(lerp(lerp(h(X,Y,Z),h(X+1,Y,Z),u),lerp(h(X,Y+1,Z),h(X+1,Y+1,Z),u),v),lerp(lerp(h(X,Y,Z+1),h(X+1,Y,Z+1),u),lerp(h(X,Y+1,Z+1),h(X+1,Y+1,Z+1),u),v),w)}})();
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];

/* ---------- bræddegulv ---------- */
function braedder(g,x,y,w,h,n,far,va,seg,r,mod){const bw=w/n;for(let i=0;i<n;i++){let t=-r()*seg;while(t<h){const l=seg*(.55+r()*.9),y0=Math.max(0,t),y1=Math.min(h,t+l);if(y1>0){const L=far[2]+(r()-.5)*va*2+(mod?mod(i,(y0+y1)/2/h):0),H=far[0]+(r()-.5)*va*.7,S=far[1]+(r()-.5)*va;
    g.fillStyle=hsl(H,S,L);g.fillRect(x+i*bw,y+y0,bw+.6,y1-y0);
    g.strokeStyle=hsl(H-4,S,L-9,.16+va*.012);g.lineWidth=.8;for(let k=0;k<3;k++){const xx=x+(i+.15+r()*.7)*bw;g.beginPath();g.moveTo(xx,y+y0);g.bezierCurveTo(xx+(r()-.5)*5,y+y0+(y1-y0)*.3,xx+(r()-.5)*5,y+y0+(y1-y0)*.6,xx+(r()-.5)*3,y+y1);g.stroke()}
    if(va>2.5){g.fillStyle=hsl(H-6,S,L-22,.5);g.fillRect(x+i*bw,y+y1-1,bw,1.4)}}t+=l}
  g.fillStyle=hsl(far[0]-6,far[1],far[2]-26,.22+va*.025);g.fillRect(x+i*bw-.4,y,.9+va*.05,h)}}

/* skadernes plads på banen, så det, man ser, også er det, kuglen mærker */
function skader(i,seed){const r=RNG(seed*131+i*17+5),H=HAL[i],u=[];if(H.slid<.3)return{buler:[],skaev:()=>0};
  const n=i===2?3:9;for(let k=0;k<n;k++)u.push({x:(r()-.5)*.84,z:-1.2-r()*15,s:(i===2?.3:.55)+r()*.45});
  const A=(i===2?.028:.075),a1=r()*TAU,a2=r()*TAU,f1=.35+r()*.3,f2=.8+r()*.5,sk=(r()-.5)*1.1;
  return{buler:u,skaev:(x,z)=>A*(sk+Math.sin(z*f1+a1)*.8+Math.sin(z*f2+a2+x*3)*.5)}}

function baneTegn(i,sk,seed){const H=HAL[i],W=512,L=4096,c=lær(W,L),g=c.getContext('2d'),r=RNG(seed+i*977),pm=L/-DAEK,px=W/(2*BB),X=x=>(x+BB)*px,Z=z=>-z*pm;
  // y=0 er foullinjen
  if(H.trae2){braedder(g,0,0,W,L,39,H.trae,H.var,pm*1.6,r);const a=Z(-4.65),b=Z(-17.1);g.save();g.beginPath();for(let k=0;k<39;k++){const o=k%2?pm*.42:0;g.rect(k*W/39,a+o,W/39+.5,b-a-o*2)}g.clip();braedder(g,0,a,W,b-a,39,H.trae2,H.var,pm*2.1,r);g.restore()}
  else{braedder(g,0,0,W,L,39,H.trae,H.var,pm*2.4,r)}
  if(i===0){ // stjerner og prikker i banen
    const F2=['#ff5a4e','#22b8cf','#ffc21a','#7b2fd6','#3fbf5a'];for(let k=0;k<26;k++){const x=30+r()*(W-60),y=Z(-5.6)+k*(Z(-16.5)-Z(-5.6))/26,s=12+r()*16;g.save();g.translate(x,y);g.scale(1,pm/px*1.0);g.rotate(r()*TAU);g.globalAlpha=.55;g.fillStyle=F2[k%5];g.beginPath();if(k%3){for(let q=0;q<10;q++){const a=q/10*TAU,l=q%2?s*.45:s;g.lineTo(Math.cos(a)*l,Math.sin(a)*l)}}else g.arc(0,0,s*.7,0,TAU);g.fill();g.restore()}}
  // pile og prikker
  const pil=i===0?['#ff5a4e','#ff9a1a','#3fbf5a','#1b7fe0','#3fbf5a','#ff9a1a','#ff5a4e']:Array(7).fill(i===1?'#1d2433':i===2?'#5a1f3c':'#3a2010');
  for(let k=0;k<7;k++){const x=(k-3)*5*(2*BB/39),z=-4.75+Math.abs(k-3)*.3;if(i===3&&k===5)continue;const w=i===0?20:13,h=pm*(i===0?.26:.19);g.globalAlpha=i===3?.62:.92;g.fillStyle=pil[k];g.beginPath();g.moveTo(X(x),Z(z)+h);g.lineTo(X(x)-w,Z(z));g.lineTo(X(x),Z(z)+h*.2);g.lineTo(X(x)+w,Z(z));g.fill()}
  g.globalAlpha=i===3?.5:.85;for(const s of[-1,1])for(const b of[3,5,8,11,14]){const x=s*(BB-b*(2*BB/39)+.0135);g.fillStyle=pil[0];g.beginPath();g.ellipse(X(x),Z(-2.05),6,6*pm/px,0,0,TAU);g.fill()}g.globalAlpha=1;
  // slid
  const gl=lær(256,2048),q=gl.getContext('2d'),sx=.5,sy=.5;const G0=Math.round(255*H.glans);q.fillStyle=`rgb(${G0},${G0},${G0})`;q.fillRect(0,0,256,2048);
  const mg=q.createLinearGradient(0,0,0,2048);mg.addColorStop(0,'rgba(0,0,0,.12)');mg.addColorStop(.1,'rgba(0,0,0,0)');mg.addColorStop(.6,'rgba(0,0,0,0)');mg.addColorStop(.72,'rgba(0,0,0,.2)');mg.addColorStop(1,'rgba(0,0,0,.26)');q.fillStyle=mg;q.fillRect(0,0,256,2048);
  if(H.slid){const s=H.slid,spor=(m,mul)=>{m.lineCap='round';for(let k=0;k<70*s+20;k++){const o=(r()+r()+r()-1.5)*.13,a=.012+r()*.03;m.strokeStyle=mul?`rgba(0,0,0,${a*1.7*s})`:`rgba(40,20,8,${a*s*1.3})`;m.lineWidth=(3+r()*12)*(mul?.5:1);const kx=mul?.5:1,ky=mul?.5:1;m.beginPath();m.moveTo(X(.17+o)*kx,0);m.bezierCurveTo(X(.24+o)*kx,Z(-6)*ky,X(.3+o)*kx,Z(-11.5)*ky,X(.07+o*.7)*kx,Z(-18.2)*ky);m.stroke()}};
    spor(g,0);spor(q,1);
    for(let k=0;k<260*s;k++){const x=r()*W,y=r()*L,l=20+r()*r()*340,d=(r()-.5)*14;const ly=r()<.45;g.strokeStyle=ly?`rgba(255,240,215,${.05+r()*.16*s})`:`rgba(30,14,4,${.06+r()*.2*s})`;g.lineWidth=.5+r()*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y+l);g.stroke();q.strokeStyle=`rgba(0,0,0,${.1+r()*.3})`;q.lineWidth=.6;q.beginPath();q.moveTo(x*sx,y*sy);q.lineTo((x+d)*sx,(y+l)*sy);q.stroke()}
    // mærker, hvor kuglerne lander
    for(let k=0;k<44*s;k++){const x=X((r()+r()-1)*.42),y=Z(-r()*r()*1.7),a=5+r()*9;g.strokeStyle=`rgba(35,16,6,${.12+r()*.28})`;g.lineWidth=1+r()*2;g.beginPath();g.ellipse(x,y,a,a*pm/px*.9,0,PI*(.1+r()*.3),PI*(.9+r()*.5));g.stroke()}
    if(i===3){ // skiftede brædder, pletter og sprækker
      for(let k=0;k<7;k++){const b=Math.floor(r()*39),y=r()*L*.92,l=pm*(.7+r()*1.6);g.fillStyle=hsl(34+r()*8,50,62+r()*8,.85);g.fillRect(b*W/39+.5,y,W/39-.8,l);g.fillStyle='rgba(30,14,6,.65)';g.fillRect(b*W/39,y,W/39,2);g.fillRect(b*W/39,y+l,W/39,2);for(const e of[8,l-8]){g.beginPath();g.arc((b+.5)*W/39,y+e,1.6,0,TAU);g.fill()}q.fillStyle='rgba(0,0,0,.35)';q.fillRect(b*W/39*sx,y*sy,W/39*sx,l*sy)}
      for(let k=0;k<9;k++){const x=r()*W,y=r()*L,a=22+r()*60,m=g.createRadialGradient(0,0,a*.2,0,0,a);m.addColorStop(0,'rgba(40,20,6,.26)');m.addColorStop(.86,'rgba(40,20,6,.2)');m.addColorStop(1,'rgba(40,20,6,0)');g.save();g.translate(x,y);g.scale(1,.6+r()*1.4);g.fillStyle=m;g.beginPath();g.arc(0,0,a,0,TAU);g.fill();g.restore()}
      for(let k=0;k<14;k++){const b=1+Math.floor(r()*37),y=r()*L*.9,l=pm*(.4+r()*1.6);g.fillStyle='rgba(14,6,2,.75)';g.beginPath();g.moveTo(b*W/39,y);g.lineTo(b*W/39+1.8,y+l*.5);g.lineTo(b*W/39,y+l);g.lineTo(b*W/39-1.2,y+l*.5);g.fill()}}
    for(const b of sk.buler){const x=X(b.x),y=Z(b.z),a=9+b.s*13;g.save();g.translate(x,y);g.scale(1,pm/px*1.15);const m=g.createRadialGradient(0,-a*.2,1,0,0,a);m.addColorStop(0,'rgba(18,8,2,.8)');m.addColorStop(.6,'rgba(30,14,5,.55)');m.addColorStop(.8,'rgba(255,225,180,.3)');m.addColorStop(1,'rgba(255,225,180,0)');g.fillStyle=m;g.beginPath();g.arc(0,0,a,0,TAU);g.fill();g.restore();q.fillStyle='rgba(0,0,0,.7)';q.beginPath();q.ellipse(x*sx,y*sy,a*sx,a*sy*pm/px,0,0,TAU);q.fill()}}
  return[c,gl]}

function tilloebTegn(i,seed){const H=HAL[i],W=512,L=1024,c=lær(W,L),g=c.getContext('2d'),r=RNG(seed+i*31+3);const f=i===1?[34,38,64]:i===0?[36,48,72]:H.trae;braedder(g,0,0,W,L,56,f,H.var,460,r);
  // y=0 ved foullinjen; W dækker en hel bane-deling
  const X=x=>(x/P+.5)*W,Z=z=>z/5*L;for(let rk of[.18,2.2,3.6])for(let k=-3;k<=3;k++){g.fillStyle=i===0?['#ff5a4e','#ffc21a','#22b8cf'][(k+3)%3]:'rgba(28,18,14,.8)';g.beginPath();g.arc(X(k*5*(2*BB/39)),Z(rk),i===0?6:4,0,TAU);g.fill()}
  if(H.slid)for(let k=0;k<190*H.slid;k++){const x=r()*W,y=r()*L;g.strokeStyle=`rgba(${r()<.4?'255,240,220':'25,12,5'},${.05+r()*.15})`;g.lineWidth=.6+r();g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*30,y+r()*120);g.stroke()}
  g.fillStyle=i===0?'#e8352b':i===3?'#2a1408':'#0c0e14';g.fillRect(0,0,W,5);return c}

/* ---------- den store flade over keglerne ---------- */
function facade(i,seed){const W=2048,Hh=400,c=lær(W,Hh),g=c.getContext('2d'),r=RNG(seed+i*7+1);
  const kegle=(x,y,s,a,f1,f2,ans)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);g.beginPath();const p=F.PROFIL;g.moveTo(-p[0][1],0);for(const[h,q]of p)g.lineTo(-q,-h);for(let k=p.length-1;k>=0;k--)g.lineTo(p[k][1],-p[k][0]);g.closePath();g.fillStyle=f1;g.fill();g.save();g.clip();g.fillStyle=f2;g.fillRect(-3,-10.1,6,.55);g.fillRect(-3,-11.1,6,.55);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(.7,-16,4,17);g.restore();
    if(ans){g.fillStyle='#22304a';for(const e of[-.55,.45]){g.beginPath();g.ellipse(e,-13.4,.17,.26,0,0,TAU);g.fill()}g.strokeStyle='#22304a';g.lineWidth=.16;g.lineCap='round';g.beginPath();g.arc(-.05,-12.95,.5,.25,PI-.25);g.stroke();g.fillStyle='rgba(255,90,90,.45)';for(const e of[-.95,.85]){g.beginPath();g.arc(e,-12.8,.2,0,TAU);g.fill()}}g.restore()};
  if(i===0){const s=g.createLinearGradient(0,0,0,Hh);s.addColorStop(0,'#3bb6f2');s.addColorStop(1,'#c9f1ff');g.fillStyle=s;g.fillRect(0,0,W,Hh);
    ['#ff5a4e','#ff9a1a','#ffd23c','#4fc55f','#2f8fe8','#8a4fe0'].forEach((f,k)=>{g.strokeStyle=f;g.lineWidth=21;g.beginPath();g.arc(W/2,Hh+110,430-k*20,PI,TAU);g.stroke()});
    g.fillStyle='#fff';for(let k=0;k<11;k++){const x=k*W/10+(r()-.5)*70,y=45+r()*100;for(const[a,b,q]of[[0,0,30],[32,6,24],[-32,8,22],[14,-14,24]]){g.beginPath();g.arc(x+a,y+b,q,0,TAU);g.fill()}}
    for(const[f,b,a]of[['#57c96a',95,46],['#36a852',55,34]]){g.fillStyle=f;g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=16)g.lineTo(x,Hh-b-Math.sin(x/W*TAU*3+b)*a*.6-Math.sin(x/W*TAU*5+b*2)*a*.3);g.lineTo(W,Hh);g.fill()}
    for(let k=0;k<14;k++){const x=(k+.5)*W/14;if(Math.abs(x-W/2)<150&&0)continue;kegle(x,Hh-22+Math.sin(k*2.1)*10,11.5+(k%3)*1.6,Math.sin(k*1.7)*.12,'#fffdf6',['#ff5a4e','#22b8cf','#ffc21a','#8a4fe0'][k%4],1)}
  }else if(i===1){const s=g.createLinearGradient(0,0,0,Hh);s.addColorStop(0,'#050914');s.addColorStop(1,'#0c2350');g.fillStyle=s;g.fillRect(0,0,W,Hh);g.globalCompositeOperation='lighter';
    for(let k=0;k<46;k++){const y=Hh*(.18+r()*.72),a=20+r()*80,f=1+Math.floor(r()*2),o=r()*TAU,h=200+r()*50;for(const[lw,al]of[[14,.035],[5,.09],[1.6,.5]]){g.strokeStyle=hsl(h,95,62,al);g.lineWidth=lw;g.beginPath();for(let x=0;x<=W;x+=12){const t=x/W*TAU;g.lineTo(x,y+Math.sin(t*f+o)*a+Math.sin(t*(f+2)+o*2)*a*.25)}g.stroke()}}
    for(let k=0;k<5;k++){const x=(k+.5)*W/5,y=Hh*(.5+Math.sin(k*2.4)*.18),q=64+(k%2)*26,m=g.createRadialGradient(x-q*.35,y-q*.4,2,x,y,q);m.addColorStop(0,'rgba(190,225,255,.95)');m.addColorStop(.35,'rgba(50,130,255,.75)');m.addColorStop(1,'rgba(6,24,80,.9)');g.globalCompositeOperation='source-over';g.fillStyle=m;g.beginPath();g.arc(x,y,q,0,TAU);g.fill();g.globalCompositeOperation='lighter'}
    g.globalCompositeOperation='source-over';
  }else if(i===2){g.fillStyle='#0b7f80';g.fillRect(0,0,W,Hh);const f=['#ff5fb0','#ffd84a','#5b2a86','#f5f0ff','#19c7c0'];
    g.fillStyle='#5b2a86';g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=W/16)g.lineTo(x,Hh-(Math.round(x/(W/16))%2?120:40));g.lineTo(W,Hh);g.fill();
    for(let k=0;k<70;k++){const x=r()*W,y=r()*Hh,q=10+r()*26;g.save();g.translate(x,y);g.rotate(r()*TAU);g.fillStyle=g.strokeStyle=f[k%5];g.lineWidth=7;g.lineCap='round';g.lineJoin='round';const t=k%5;g.beginPath();if(t===0){g.moveTo(-q,q*.7);g.lineTo(0,-q);g.lineTo(q,q*.7);g.closePath();k%2?g.fill():g.stroke()}else if(t===1){for(let u=0;u<5;u++)g.lineTo((u-2)*q*.6,u%2?-q*.35:q*.35);g.stroke()}else if(t===2){g.arc(0,0,q*.6,0,TAU);k%3?g.stroke():g.fill()}else if(t===3){for(let u=0;u<9;u++){g.moveTo(0,0);g.beginPath();g.arc((u%3-1)*q*.5,(Math.floor(u/3)-1)*q*.5,3,0,TAU);g.fill()}}else{for(let u=0;u<=20;u++)g.lineTo((u/10-1)*q*1.3,Math.sin(u/20*TAU*1.5)*q*.4);g.stroke()}g.restore()}
    for(let k=0;k<9;k++)kegle((k+.5)*W/9+(r()-.5)*60,Hh*.62+Math.sin(k*3)*50+80,16+r()*5,(r()-.5)*1.5,'#fff',k%2?'#ff5fb0':'#0b7f80');
  }else{g.fillStyle='#e8cf98';g.fillRect(0,0,W,Hh);const f=['#7a2f14','#c4551a','#e08a28','#e8cf98','#5c4a1e'];for(const x0 of[W*.25,W*.75])for(let k=9;k>=0;k--){g.fillStyle=f[k%5];g.beginPath();g.arc(x0,Hh+40,60+k*52,0,TAU);g.fill()}
    kegle(W*.5,Hh-14,22,0,'#f6ecd4','#a83a2a');kegle(W*.5-110,Hh-14,17,-.1,'#f6ecd4','#a83a2a');kegle(W*.5+110,Hh-14,17,.1,'#f6ecd4','#a83a2a');kegle(6,Hh-14,20,0,'#f6ecd4','#a83a2a');kegle(W-6,Hh-14,20,0,'#f6ecd4','#a83a2a');
    g.fillStyle='rgba(120,90,50,.2)';g.fillRect(0,0,W,Hh);for(let k=0;k<500;k++){g.fillStyle=`rgba(${r()<.5?'60,35,15':'255,240,210'},${r()*.12})`;const q=r()*r()*60;g.beginPath();g.ellipse(r()*W,r()*Hh,q,q*.6,r()*PI,0,TAU);g.fill()}
    for(let k=0;k<8;k++){const x=r()*W,m=g.createLinearGradient(0,0,0,Hh*(.4+r()*.5));m.addColorStop(0,'rgba(60,32,10,.4)');m.addColorStop(1,'rgba(60,32,10,0)');g.fillStyle=m;g.fillRect(x,0,14+r()*50,Hh)}
    g.fillStyle='#8f7a58';g.fillRect(W*.125,0,W*.125*.98,Hh);g.fillStyle='rgba(40,24,10,.5)';for(const[a,b]of[[.13,.05],[.24,.05],[.13,.95],[.24,.95]]){g.beginPath();g.arc(W*a,Hh*b,5,0,TAU);g.fill()}
    g.fillStyle='rgba(230,225,205,.85)';g.save();g.translate(W*.82,Hh*.4);g.rotate(-.5);g.fillRect(-110,-16,220,32);g.restore();g.fillStyle='#1d120a';g.beginPath();g.moveTo(W*.66,Hh);g.lineTo(W*.68,Hh*.7);g.lineTo(W*.695,Hh*.82);g.lineTo(W*.71,Hh);g.fill()}
  // fuger mellem pladerne
  for(let k=0;k<=8;k++){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(k*W/8-1.5,0,3,Hh)}g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,Hh-6,W,6);return c}

/* ---------- keglens lak ---------- */
function kegleTegn(i,v,seed){const H=HAL[i],W=512,Hh=512,c=lær(W,Hh),g=c.getContext('2d'),r=RNG(seed+i*50+v*13+9),y=h=>Hh*(1-h/15);const s=H.slid;
  g.fillStyle=i===3?'#eee2c4':i===2?'#f6f0e2':'#fdfcf8';g.fillRect(0,0,W,Hh);const f=H.kegle[v%H.kegle.length];
  g.fillStyle=f;g.fillRect(0,y(11.15),W,Hh*.62/15);g.fillRect(0,y(10.05),W,Hh*.62/15);
  // mærke på maven
  for(const x of[W*.25,W*.75]){g.save();g.translate(x,y(6.4));g.scale(1,.8);g.fillStyle=f;g.globalAlpha=.8;g.font='700 38px Tal,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('★',0,2);g.restore()}
  g.fillStyle='#d9d2c4';g.fillRect(0,y(.35),W,Hh);
  if(s){for(let k=0;k<150*s;k++){const x=r()*W,h=1+r()*r()*13,yy=y(h),a=r();g.save();g.translate(x,yy);g.rotate((r()-.5)*2.4);g.fillStyle=a<.6?`rgba(60,58,64,${.06+r()*.24*s})`:`rgba(150,40,50,${.08+r()*.2})`;g.fillRect(-10-r()*18,-1-r()*2.5,16+r()*26,1.5+r()*4);g.restore()}
    const m=g.createLinearGradient(0,y(6.8),0,y(2.4));m.addColorStop(0,'rgba(90,80,70,0)');m.addColorStop(.5,`rgba(90,80,70,${.3*s})`);m.addColorStop(1,'rgba(90,80,70,0)');g.fillStyle=m;g.fillRect(0,y(6.8),W,y(2.4)-y(6.8));
    if(i===3)for(let k=0;k<9;k++){const x=r()*W,yy=y(1+r()*12),q=7+r()*15;g.fillStyle='#6d5030';g.beginPath();for(let u=0;u<9;u++){const a=u/9*TAU,l=q*(.5+r()*.6);g.lineTo(x+Math.cos(a)*l,yy+Math.sin(a)*l*.8)}g.fill();g.fillStyle='#caa468';g.beginPath();for(let u=0;u<7;u++){const a=u/7*TAU,l=q*(.3+r()*.35);g.lineTo(x+Math.cos(a)*l,yy+Math.sin(a)*l*.8)}g.fill();g.strokeStyle='rgba(40,30,20,.6)';g.lineWidth=1.2;g.beginPath();g.moveTo(x,yy);let X=x,Y=yy;for(let u=0;u<4;u++){X+=(r()-.5)*24;Y+=(r()-.3)*24;g.lineTo(X,Y)}g.stroke()}}
  return c}

/* ---------- kuglens marmor ---------- */
function kugleTegn(hal,n){const K=KUGLER[hal][n],W=512,Hh=256,c=lær(W,Hh),g=c.getContext('2d'),im=g.createImageData(W,Hh),d=im.data,C=K.c.map(rgb),s=HAL[hal].slid,r=RNG(hal*100+n*7+3),o=n*13.7+hal*5;
  for(let y=0;y<Hh;y++){const th=y/Hh*PI,sy=Math.sin(th),cy=Math.cos(th);for(let x=0;x<W;x++){const ph=x/W*TAU,a=Math.cos(ph)*sy*1.7+o,b=cy*1.7+o,e=Math.sin(ph)*sy*1.7+o;
    const q=stoj3(a*1.3,b*1.3,e*1.3),w=stoj3(a*2+q*3.2,b*2+q*2.1,e*2-q*2.6),v=stoj3(a*4.4+w*2.4,b*4.4,e*4.4+q*2);let t=clamp((w*.7+v*.3-.28)*2.3,0,1),k=Math.pow(1-Math.abs(w*2-1),9)*.85*(1-s*.4);
    const p=(y*W+x)*4;for(let u=0;u<3;u++){let z=lerp(C[0][u],C[1][u],t);z=lerp(z,C[2][u],k);d[p+u]=z*(1-s*.16)}d[p+3]=255}}
  g.putImageData(im,0,0);
  // fingerhuller samlet om ækvator, u=.25
  const hx=W*.25,hy=Hh*.5;const hul=(dx,dy,q)=>{const m=g.createRadialGradient(hx+dx,hy+dy,q*.5,hx+dx,hy+dy,q);m.addColorStop(0,'#030304');m.addColorStop(.75,'#0a0a0c');m.addColorStop(.86,'rgba(255,255,255,.35)');m.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=m;g.beginPath();g.arc(hx+dx,hy+dy,q,0,TAU);g.fill()};
  hul(-10,-15,9);hul(11,-15,9);hul(0,17,10.5);
  // navn på den anden side
  g.save();g.translate(W*.25+66,Hh*.5);g.fillStyle='rgba(255,255,255,.8)';g.font='30px Skrift,cursive';g.textAlign='center';g.textBaseline='middle';g.rotate(-PI/2);g.fillText(K.n,0,0);g.restore();
  g.save();g.translate(W*.75,Hh*.5);g.fillStyle='rgba(255,255,255,.75)';g.font='700 40px Tal,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(Math.round(K.kg*2.2046)),0,0);g.restore();
  const hak=[];
  if(s){for(let k=0;k<230*s;k++){const y=Hh*(.12+r()*.76);g.strokeStyle=`rgba(${r()<.6?'235,230,220':'15,12,10'},${.08+r()*.25*s})`;g.lineWidth=.5+r()*1.1;const x=r()*W,l=6+r()*40,a=(r()-.5)*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
    // det slidte bælte, hvor kuglen altid ruller
    const m=g.createLinearGradient(0,Hh*.6,0,Hh*.8);m.addColorStop(0,'rgba(190,180,165,0)');m.addColorStop(.5,`rgba(190,180,165,${.3*s})`);m.addColorStop(1,'rgba(190,180,165,0)');g.fillStyle=m;g.fillRect(0,Hh*.6,W,Hh*.2);
    if(hal===3)for(let k=0;k<7;k++){const x=r()*W,y=Hh*(.2+r()*.6),q=7+r()*11;if(Math.hypot(x-hx,y-hy)<48)continue;hak.push([x/W,y/Hh,q/W*TAU]);g.fillStyle='rgba(225,212,190,.75)';g.beginPath();for(let u=0;u<11;u++){const a=u/11*TAU,l=q*(.9+r()*.35);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}g.fill();g.fillStyle='rgba(52,42,34,.95)';g.beginPath();for(let u=0;u<11;u++){const a=u/11*TAU,l=q*(.62+r()*.3);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}g.fill()}}
  return[c,hak]}

/* ================================================================= */
function Hal(cv,opt){
  const T=G.T,V3=T.Vector3,ren=new T.WebGLRenderer({canvas:cv,antialias:!opt.hurtig,powerPreference:'high-performance'});
  ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=!opt.hurtig;ren.shadowMap.type=T.PCFShadowMap;ren.shadowMap.autoUpdate=false;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.08,60),spejl=new T.PerspectiveCamera();
  const hemi=new T.HemisphereLight(0xffffff,0x554433,.55),sol=new T.DirectionalLight(0xffffff,2.2);
  sol.position.set(.5,4.2,-13.6);sol.target.position.set(0,0,-19);sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);Object.assign(sol.shadow.camera,{left:-1.05,right:1.05,top:1.5,bottom:-1.5,near:1,far:12});sol.shadow.bias=-.0006;sol.shadow.normalBias=.006;sol.shadow.radius=3;
  sc.add(hemi,sol,sol.target);
  const pm=new T.PMREMGenerator(ren);
  const rt=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,samples:0});
  const uni={spejlT:{value:rt.texture},spejlM:{value:new T.Matrix4()},spejlOn:{value:opt.hurtig?0:1},puls:{value:0}};
  const tex=(c,o)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());Object.assign(t,o||{});return t};
  const UD=3; // lag 3: tegnes ikke i spejlet
  /* geometri til kegler */
  const pts=[];{const p=F.PROFIL,N=opt.hurtig?20:34;const h=[];for(let k=0;k<=N;k++)h.push(15*(k/N));for(const a of[.06,.16,14.85,14.95])h.push(a);h.sort((a,b)=>a-b);
    const val=x=>{let k=0;while(k<p.length-2&&p[k+1][0]<x)k++;const p0=p[Math.max(0,k-1)],p1=p[k],p2=p[k+1],p3=p[Math.min(p.length-1,k+2)],t=(x-p1[0])/(p2[0]-p1[0]);if(x<.2||x>14.1)return x>14.1?Math.sqrt(Math.max(0,1.273**2-(x-13.727)**2)):lerp(p1[1],p2[1],t);const m1=(p2[1]-p0[1])/(p2[0]-p0[0])*(p2[0]-p1[0]),m2=(p3[1]-p1[1])/(p3[0]-p1[0])*(p2[0]-p1[0]),t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[1]+(t3-t2)*m2};
    pts.push(new T.Vector2(0,-F.TP));for(const a of h)pts.push(new T.Vector2(Math.max(0,val(a))*F.T,a*F.T-F.TP))}
  const kG=new T.LatheGeometry(pts,opt.hurtig?16:28);{const u=kG.attributes.uv,p=kG.attributes.position;for(let k=0;k<u.count;k++)u.setY(k,(p.getY(k)+F.TP)/(15*F.T))}
  const skG=new T.PlaneGeometry(1,1);skG.rotateX(-PI/2);
  const skC=lær(64,64);{const g=skC.getContext('2d'),m=g.createRadialGradient(32,32,2,32,32,32);m.addColorStop(0,'rgba(0,0,0,.85)');m.addColorStop(.35,'rgba(0,0,0,.6)');m.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=m;g.fillRect(0,0,64,64)}
  const skT=new T.CanvasTexture(skC);
  const glC=lær(128,32);{const g=glC.getContext('2d');for(let y=0;y<32;y++){const a=Math.pow(1-Math.abs(y-15.5)/16,2.2);const m=g.createLinearGradient(0,0,128,0);m.addColorStop(0,'rgba(255,255,255,0)');m.addColorStop(.06,`rgba(255,255,255,${a})`);m.addColorStop(.94,`rgba(255,255,255,${a})`);m.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=m;g.fillRect(0,y,128,1)}}
  const glT=new T.CanvasTexture(glC);

  function gulvMat(map,glans,rep){const m=new T.MeshStandardMaterial({map,roughness:.5,metalness:0,envMapIntensity:.12});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni,{glansT:{value:glans}});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 spejlM;varying vec4 vSp;varying vec3 vWp;').replace('#include <project_vertex>','#include <project_vertex>\n vec4 wp4=modelMatrix*instanceMatrix*vec4(transformed,1.);vWp=wp4.xyz;vSp=spejlM*wp4;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D spejlT;uniform sampler2D glansT;uniform float spejlOn;uniform float puls;varying vec4 vSp;varying vec3 vWp;')
       .replace('#include <map_fragment>',`#include <map_fragment>
        float lysP=mix(.36,1.,smoothstep(-15.8,-18.1,vWp.z));lysP=mix(lysP,.72,smoothstep(-4.5,.5,vWp.z));diffuseColor.rgb*=lysP;`)
       .replace('#include <opaque_fragment>',`
        {float gl=texture2D(glansT,vMapUv).r;vec3 vd=normalize(cameraPosition-vWp);float c=clamp(vd.y,0.,1.);float fr=.09+.91*pow(1.-c,3.6);
         vec2 uv=vSp.xy/vSp.w;float br=floor((vWp.x+.527)/.02703);float hs=fract(sin(br*91.7)*437.5);uv.x+=(hs-.5)*.0035*(1.6-gl);
         float bl=mix(4.8,1.5,gl);vec3 rf=vec3(0.);float st=mix(.03,.0042,gl);
         rf+=textureLod(spejlT,uv,bl).rgb*.34;rf+=textureLod(spejlT,uv+vec2(0.,st),bl+.4).rgb*.22;rf+=textureLod(spejlT,uv-vec2(0.,st),bl+.4).rgb*.22;rf+=textureLod(spejlT,uv+vec2(0.,st*2.4),bl+1.).rgb*.11;rf+=textureLod(spejlT,uv-vec2(0.,st*2.4),bl+1.).rgb*.11;
         outgoingLight=mix(outgoingLight,rf,clamp(fr*mix(.35,.95,gl),0.,1.)*spejlOn);}
        #include <opaque_fragment>`)};
    return m}

  let rod=new T.Group(),hal=-1,kasse={};sc.add(rod);
  const A={kegler:[],kugle:null,naboer:[],folk:[],cam,HAL,KUGLER,sc,ren};
  const N=opt.hurtig?2:4; // naboer til hver side
  const M4=new T.Matrix4(),Q=new T.Quaternion(),v1=new V3(),v2=new V3(),EN=new V3(1,1,1),tom=new T.Matrix4().makeScale(0,0,0);

  function ryd(){rod.traverse(o=>{if(o.geometry&&o.geometry!==kG&&o.geometry!==skG)o.geometry.dispose();if(o.material)for(const m of[].concat(o.material)){for(const k of['map','emissiveMap','bumpMap'])if(m[k]&&m[k]!==skT&&m[k]!==glT)m[k].dispose();m.dispose()}});sc.remove(rod);rod=new T.Group();sc.add(rod)}

  function miljo(H){const s=new T.Scene();s.background=new T.Color(H.loft).multiplyScalar(.7);const b=(x,y,z,w,h,d,c,i)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);s.add(m)};
    for(let k=-2;k<=2;k++)b(k*2.4,4,-1,.55,.05,7,H.miljo[0],k%2?5:9);b(0,2.4,-9,16,1.6,.1,H.miljo[1],1.6);b(-7,1.5,0,.1,3,9,H.miljo[2],.9);b(7,1.5,0,.1,3,9,H.miljo[1],.8);b(0,1.5,8,14,3,.1,H.miljo[2],.35);b(0,-2,0,20,.1,20,'#6b4a28',.5);
    const e=pm.fromScene(s,.02);s.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}});return e}

  A.byg=function(i,seed){
    ryd();if(kasse.env)kasse.env.dispose();if(kasse.lak)kasse.lak.dispose();hal=i;const H=HAL[i];A.H=H;A.skade=skader(i,seed);const sk=A.skade;
    kasse.env=miljo(H);sc.environment=kasse.env.texture;sc.environmentIntensity=.55;sc.background=new T.Color(H.loft).multiplyScalar(.25);
    ren.toneMappingExposure=H.ton;hemi.color.set(H.lys);hemi.intensity=.62*H.lysI;hemi.groundColor.set(i===0?'#a08060':'#6a4a30');sol.color.set(H.lys);sol.intensity=2.5*H.lysI;
    const add=(g,m,x,y,z,o)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);if(o)Object.assign(q,o);rod.add(q);return q};
    const inst=(g,m,xs,y,z)=>{const q=new T.InstancedMesh(g,m,xs.length);xs.forEach((x,k)=>q.setMatrixAt(k,M4.makeTranslation(x,y,z)));q.frustumCulled=false;rod.add(q);return q};
    const std=(c,ro,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:ro},o||{}));
    const baner=[];for(let k=-N;k<=N;k++)baner.push(k*P);const B=2*N+1,BR=B*P;
    /* baner */
    const[bt,gt]=baneTegn(i,sk,seed),bT=tex(bt),gT=tex(gt,{colorSpace:T.NoColorSpace});
    kasse.glans=gT;
    const bg=new T.PlaneGeometry(2*BB,-DAEK);bg.rotateX(-PI/2);const bm=gulvMat(bT,gT);const bi=inst(bg,bm,baner,0,DAEK/2);bi.receiveShadow=true;bi.layers.set(UD);
    // teksturen ligger med toppen (y=0) ved foullinjen
    {const u=bg.attributes.uv;for(let k=0;k<u.count;k++)u.setY(k,1-u.getY(k));}
    const at=tex(tilloebTegn(i,seed)),ag=new T.PlaneGeometry(P,5);ag.rotateX(-PI/2);
    const hg=lær(4,4);{const g=hg.getContext('2d'),v=Math.round(255*H.glans*.7);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,0,4,4)}kasse.lak=tex(hg,{colorSpace:T.NoColorSpace});
    const ai=inst(ag,gulvMat(at,kasse.lak),baner,0,2.5);ai.layers.set(UD);
    /* render, skillevægge */
    const rG=new T.CylinderGeometry(REND/2,REND/2,-DAEK,14,1,true,PI/2,PI);rG.rotateX(-PI/2);rG.scale(1,.8,1);const rx=[];for(const x of baner)rx.push(x-BB-REND/2,x+BB+REND/2);
    const rM=std(H.rende,.42,{side:T.DoubleSide,envMapIntensity:.7});rM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','').replace('#include <opaque_fragment>','outgoingLight*=.55;\n#include <opaque_fragment>')};
    inst(rG,rM,rx,0,DAEK/2).layers.set(UD);
    const dv=[];for(let k=-N;k<=N+1;k++)dv.push((k-.5)*P);const bred=P-2*BB-2*REND;
    const dG=new T.RoundedBoxGeometry(bred,.1,17.72,2,.018);inst(dG,std(H.div,i===3?.62:.3,{envMapIntensity:i===3?.4:.9}),dv,-.028,-8.86).layers.set(UD);
    // kuglebanen, der løber hjem mellem banerne
    if(i!==3)inst(new T.BoxGeometry(.05,.004,17.6),std(i===0?'#ffffff':'#05070b',.3),dv,.0225,-8.86).layers.set(UD);
    if(H.led){const lm=new T.MeshBasicMaterial({color:new T.Color(H.led).multiplyScalar(i===1?2.1:1.7)}),gm=new T.MeshBasicMaterial({map:glT,color:new T.Color(H.led).multiplyScalar(.75),transparent:true,blending:T.AdditiveBlending,depthWrite:false});const lx=[];for(const x of dv)lx.push(x-bred/2+.008,x+bred/2-.008);
      inst(new T.BoxGeometry(.007,.007,17.6),lm,lx,.026,-8.85).layers.set(UD);const gg=new T.PlaneGeometry(17.7,.2);gg.rotateX(-PI/2);gg.rotateY(PI/2);const q=inst(gg,gm,lx,.031,-8.85);q.layers.set(UD);q.renderOrder=3;kasse.led=[lm,lm.color.clone(),gm,gm.color.clone()]}else kasse.led=null;
    /* kofangere */
    if(i===0){const kg=new T.CapsuleGeometry(.047,17.7,6,14);kg.rotateX(PI/2);const c=lær(16,256),g=c.getContext('2d');['#ff5a4e','#ffd23c','#22b8cf','#ff8ad8'].forEach((f,k)=>{g.fillStyle=f;g.fillRect(0,k*64,16,64)});const t=tex(c,{wrapT:T.RepeatWrapping,wrapS:T.RepeatWrapping});t.repeat.set(1,4);
      const m=std('#ffffff',.22,{map:t}),xs=[];for(const x of baner)xs.push(x-BB-.045,x+BB+.045);inst(kg,m,xs,.085,-8.95);const bz=new T.CylinderGeometry(.012,.012,.09,8),b2=[];const im=new T.InstancedMesh(bz,std('#dfe5ea',.3,{metalness:.7}),xs.length*7);let n=0;for(const x of xs)for(let k=0;k<7;k++)im.setMatrixAt(n++,M4.makeTranslation(x,.01,-.6-k*2.75));im.frustumCulled=false;im.layers.set(UD);rod.add(im)}
    /* keglehuset */
    const sM=std(H.side,.6,{envMapIntensity:.4});inst(new T.BoxGeometry(bred,.72,2.95),sM,dv,.33,-19.17);
    const gC=lær(256,128),gg=gC.getContext('2d');for(let x=0;x<256;x++){const l=9+7*Math.sin(x*.19)+4*Math.sin(x*.47+1);gg.fillStyle=`rgb(${l+(i===3?8:0)},${l},${l+(i===1?6:2)})`;gg.fillRect(x,0,1,128)}
    add(new T.PlaneGeometry(BR,1.3),std('#ffffff',.95,{map:tex(gC,{wrapS:T.RepeatWrapping}),envMapIntensity:.1}),0,.35,-20.06).material.map.repeat.set(B*2,1);
    const pit=add(new T.PlaneGeometry(BR,1.2),std('#0b0b0d',.9),0,-.24,-19.75);pit.rotation.x=-PI/2;pit.layers.set(UD);
    /* den malede flade */
    const fT=tex(facade(i,seed),{wrapS:T.RepeatWrapping}),fh=1.375;fT.repeat.set(BR/(P*4),1);fT.offset.set(.5-(BR/(P*4))/2,0);
    const fM=new T.MeshBasicMaterial({map:fT,color:new T.Color(1,1,1).multiplyScalar([.86,1.25,.8,.62][i])});const fa=add(new T.PlaneGeometry(BR,fh),fM,0,.68+fh/2,-17.72);kasse.fM=fM;kasse.fF=fM.color.clone();
    add(new T.BoxGeometry(BR,.05,.1),std(i===3?'#3a2412':'#c9ced8',.3,{metalness:i===3?0:.8}),0,.675,-17.74);
    const nM=new T.MeshBasicMaterial({color:new T.Color(H.led||H.miljo[0]).multiplyScalar(i===3?1.1:1.9)});add(new T.BoxGeometry(BR,.018,.02),nM,0,.704,-17.69);kasse.nM=nM;kasse.nF=nM.color.clone();
    const nG=add(new T.PlaneGeometry(BR,.34),new T.MeshBasicMaterial({map:glT,color:new T.Color(H.led||H.miljo[0]).multiplyScalar(i===3?.22:.5),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),0,.704,-17.68);nG.renderOrder=3;
    /* væg over, loft og lamper */
    const vC=lær(256,256),vg=vC.getContext('2d');vg.fillStyle=H.loft;vg.fillRect(0,0,256,256);if(i===3){braedder(vg,0,0,256,256,9,[24,45,24],5,400,RNG(4))}
    add(new T.PlaneGeometry(BR+8,2.4),std('#ffffff',.9,{map:tex(vC,{wrapS:T.RepeatWrapping}),envMapIntensity:.25}),0,3.2,-17.78).material.map.repeat.set(9,1);
    const lC=lær(256,256),lg=lC.getContext('2d');lg.fillStyle=H.loft;lg.fillRect(0,0,256,256);lg.strokeStyle='rgba(0,0,0,.35)';lg.lineWidth=3;lg.strokeRect(0,0,256,256);if(i===3){const m=lg.createRadialGradient(150,120,10,150,120,90);m.addColorStop(0,'rgba(120,80,30,.0)');m.addColorStop(.85,'rgba(150,100,40,.35)');m.addColorStop(1,'rgba(120,80,30,0)');lg.fillStyle=m;lg.fillRect(0,0,256,256)}
    const loft=add(new T.PlaneGeometry(BR+8,26),std('#ffffff',.95,{map:tex(lC,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping}),envMapIntensity:.3}),0,3.25,-6);loft.rotation.x=PI/2;loft.material.map.repeat.set(16,18);
    const lamM=[],lamF=[.9,1,1.15,1][i];kasse.lam=lamM;
    if(i===1){for(let k=0;k<7;k++){const m=new T.MeshBasicMaterial({color:new T.Color(k%2?'#5aa8ff':'#f2f7ff').multiplyScalar(1.7)});lamM.push(m);const z=-1.5-k*2.45;add(new T.BoxGeometry(BR+4,.03,.07),m,0,3.2,z);const q=add(new T.PlaneGeometry(BR+4,.9),new T.MeshBasicMaterial({map:glT,color:new T.Color(k%2?'#2f6fe0':'#8fb4ff').multiplyScalar(.35),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),0,3.235,z);q.rotation.x=PI/2}}
    else if(i===3){for(let k=0;k<5;k++)for(const x of[-3.52,-.0,3.52]){const m=new T.MeshBasicMaterial({color:new T.Color('#fff0c4').multiplyScalar(1.5)});m.userData={syg:(k===2&&x===0)||(k===4&&x>0)};lamM.push(m);const z=-1.8-k*3.4;for(const o of[-.09,.09])add(new T.CylinderGeometry(.02,.02,1.35,8).rotateZ(PI/2),m,x,3.12,z+o);add(new T.BoxGeometry(1.5,.05,.34),std('#d8cbb0',.7),x,3.18,z)}}
    else{const f=i===0?['#ff6a5e','#ffd23c','#4fd1ff','#8affa0','#ff9ee6']:['#ff4fae','#33e0d6','#ffd45a','#a86bff'];const nR=i===0?7:6;for(let k=0;k<nR;k++)for(let j=-2;j<=2;j++){const m=new T.MeshBasicMaterial({color:new T.Color(f[(k+j+10)%f.length]).multiplyScalar(1.5)});lamM.push(m);const z=-1.5-k*2.6;
        if(i===0){add(new T.SphereGeometry(.13,18,12),m,j*P,2.86+.1*Math.sin(k+j),z);add(new T.CylinderGeometry(.006,.006,.4,5),std('#ffffff',.6),j*P,3.1,z)}else if(j%2===0||1){add(new T.BoxGeometry(P*.72,.028,.045),m,j*P,3.16,z)}}}
    /* sidevægge */
    for(const s of[-1,1]){const w=add(new T.PlaneGeometry(26,3.4),std(H.loft,.85,{envMapIntensity:.3}),s*(BR/2+.05),1.6,-6);w.rotation.y=-s*PI/2}
    /* neonskilt */
    {const c=lær(1024,320),g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';g.font='215px Skrift,cursive';const f=i===3?'#ffb24a':i===2?'#ff6fc0':i===1?'#7fc4ff':'#fff';for(const[b,a]of[[46,.7],[20,.8]]){g.shadowColor=f;g.shadowBlur=b;g.globalAlpha=a;g.strokeStyle=f;g.lineWidth=9;g.strokeText('Bowling',512,150)}g.globalAlpha=1;g.shadowBlur=0;g.fillStyle='#fffaf0';g.fillText('Bowling',512,150);
      const sk=add(new T.PlaneGeometry(2.7,.84),new T.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,color:new T.Color(1.5,1.5,1.5)}),0,2.57,-17.7);sk.renderOrder=4;kasse.skilt=sk.material}
    /* maskinen: rive og bord */
    const rv=new T.Group(),rc=lær(256,64),rg=rc.getContext('2d');rg.fillStyle=H.riv[0];rg.fillRect(0,0,256,64);rg.fillStyle=H.riv[1];if(i===0||i===3)for(let k=-1;k<9;k++){rg.beginPath();rg.moveTo(k*32,64);rg.lineTo(k*32+16,64);rg.lineTo(k*32+40,0);rg.lineTo(k*32+24,0);rg.fill()}else{rg.fillRect(0,46,256,7);rg.font='40px Skrift,cursive';rg.textAlign='center';rg.fillStyle='#fff';rg.fillText('Bowling',128,38)}
    const rm=new T.Mesh(new T.RoundedBoxGeometry(BB*2+REND*2-.04,.2,.035,2,.012),std('#ffffff',.4,{map:tex(rc)}));rv.add(rm);for(const s of[-1,1]){const a=new T.Mesh(new T.BoxGeometry(.03,.7,.03),std('#9aa2ad',.35,{metalness:.8}));a.position.set(s*.7,.42,0);rv.add(a)}
    const mk=(g)=>{const q=new T.InstancedMesh(g.geometry,g.material,2*N);q.frustumCulled=false;rod.add(q);return q};
    A.rive=rv;rod.add(rv);A.nabRive=mk(rm);
    const bo=new T.Group();const pl=new T.Mesh(new T.RoundedBoxGeometry(1.12,.1,1.12,2,.02),std(i===3?'#5a5148':'#2a2f3a',.5,{metalness:.5}));pl.position.set(0,.06,HOVED-.4);bo.add(pl);const cg=[];for(const[x,z]of F.PLADS){const q=new T.CylinderGeometry(.062,.07,.09,18,1,true);q.translate(x,-.03,z);cg.push(q)}const cu=new T.Mesh(T.mergeGeometries(cg),std(H.riv[0],.45,{side:T.DoubleSide}));bo.add(cu);A.bord=bo;rod.add(bo);
    /* kegler */
    const kM=[];for(let v=0;v<(i===0||i===3?3:i===2?2:1);v++){const t=tex(kegleTegn(i,v,seed));kM.push(new T.MeshPhysicalMaterial({map:t,roughness:i===3?.5:.32,clearcoat:i===3?.15:.55,clearcoatRoughness:.2,envMapIntensity:.7}))}
    A.kegler=[];A.ks=[];for(let k=0;k<10;k++){const m=new T.Mesh(kG,kM[k%kM.length]);m.castShadow=true;m.receiveShadow=true;rod.add(m);A.kegler.push(m)}
    A.nabKeg=new T.InstancedMesh(kG,kM[0],20*N);A.nabKeg.frustumCulled=false;A.nabKeg.instanceMatrix.setUsage(T.DynamicDrawUsage);rod.add(A.nabKeg);
    const bs=new T.MeshBasicMaterial({map:skT,transparent:true,depthWrite:false,opacity:.75});A.blob=new T.InstancedMesh(skG,bs,20*N+10+2*N+1);A.blob.frustumCulled=false;A.blob.renderOrder=2;A.blob.layers.set(UD);rod.add(A.blob);
    /* kugler */
    const kuG=new T.SphereGeometry(R,opt.hurtig?28:48,opt.hurtig?20:32);A.kuG=kuG;
    A.kugle=new T.Mesh(kuG,new T.MeshPhysicalMaterial({roughness:.25,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.15}));A.kugle.castShadow=true;rod.add(A.kugle);A.kugleNr=-1;
    A.nabKug=[];for(let k=0;k<2*N;k++){const K=KUGLER[i][(k*3+1)%5],m=new T.Mesh(kuG,new T.MeshPhysicalMaterial({color:new T.Color(K.c[1]).lerp(new T.Color(K.c[0]),.4),roughness:.3+.3*H.slid,clearcoat:1-.8*H.slid,envMapIntensity:1.1}));rod.add(m);A.nabKug.push(m)}
    /* sigtelinje */
    const sg=new T.BufferGeometry(),SN=60;sg.setAttribute('position',new T.BufferAttribute(new Float32Array((SN+1)*6),3));sg.setAttribute('uv',new T.BufferAttribute(new Float32Array((SN+1)*4),2));const ix=[];for(let k=0;k<SN;k++){const a=k*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}sg.setIndex(ix);
    const sC=lær(16,64),sG=sC.getContext('2d');sG.fillStyle='#fff';sG.beginPath();sG.roundRect(3,6,10,34,5);sG.fill();const sT=tex(sC,{wrapT:T.RepeatWrapping});
    const sigt=new T.Mesh(sg,new T.MeshBasicMaterial({map:sT,transparent:true,depthWrite:false,color:0xffffff,opacity:.95,side:T.DoubleSide}));sigt.frustumCulled=false;sigt.renderOrder=5;sigt.layers.set(UD);rod.add(sigt);A.sigt=sigt;A.sigtN=SN;
    const rgG=new T.TorusGeometry(.1,.011,6,36);rgG.rotateX(PI/2);const ring=new T.Mesh(rgG,new T.MeshBasicMaterial({color:'#ffd23c',transparent:true,depthWrite:false}));ring.renderOrder=5;ring.layers.set(UD);rod.add(ring);A.ring=ring;
    folkByg(i);
    cam.layers.enable(UD);sol.layers.enable(UD);hemi.layers.enable(UD);ren.shadowMap.needsUpdate=true;A.lysT=0;
  };
  /* kuglens udseende */
  A.vaelgKugle=function(n){if(A.kugleNr===n)return;A.kugleNr=n;const[c,hak]=kugleTegn(hal,n),m=A.kugle.material,s=HAL[hal].slid;if(m.map)m.map.dispose();m.map=tex(c);m.color.set('#fff');m.roughness=.18+.4*s;m.clearcoat=1-.72*s;m.clearcoatRoughness=.04+.4*s;m.needsUpdate=true;
    if(A.kugle.geometry!==A.kuG)A.kugle.geometry.dispose();let g=A.kuG;if(hak.length){g=new T.SphereGeometry(R,64,44);const p=g.attributes.position,u=g.attributes.uv;for(let k=0;k<p.count;k++){const x=u.getX(k),y=1-u.getY(k);let d=1;for(const[a,b,q]of hak){let dx=Math.abs(x-a);if(dx>.5)dx=1-dx;dx*=TAU*Math.sin(b*PI);const dy=(y-b)*PI,l=Math.hypot(dx,dy);if(l<q)d=Math.min(d,1-.055*(1-l/q))}p.setXYZ(k,p.getX(k)*d,p.getY(k)*d,p.getZ(k)*d)}g.computeVertexNormals()}A.kugle.geometry=g};
  A.kugleBillede=(h,n)=>kugleTegn(h,n)[0];

  /* ---------- folk på nabobanerne ---------- */
  function folkByg(i){A.folk=[];const r=RNG(i*9+4),hud=['#f0c4a0','#e0a880','#c08458','#8a5a3a','#f4d0b4'],haar=['#3a2414','#d8b060','#1c1410','#8a4a20','#b8b0a8'],tr=[['#ff5a4e','#22b8cf','#ffc21a','#7b2fd6','#3fbf5a'],['#1f6cff','#e8ecf4','#0fa08c','#d8202c','#30343e'],['#ff5fb0','#0b9a96','#ffd84a','#7a4ad0','#f0e8ff'],['#c4551a','#5c6a2e','#e0a030','#7a2f14','#3c5a6a']][i];
    const std=(c,ro)=>new T.MeshStandardMaterial({color:c,roughness:ro||.75,envMapIntensity:.5});
    for(let k=0;k<2*N;k++){const g=new T.Group(),h=i===0?.7+r()*.12:.95+r()*.12,H1=std(hud[Math.floor(r()*5)],.6),T1=std(tr[k%5]),B1=std(['#26304a','#3a3f48','#5a4632','#1e2024'][k%4]),S1=std('#e8e4dc',.5),HA=std(haar[Math.floor(r()*5)],.8);
      const cap=(ra,l,m,x,y,z,p)=>{const q=new T.Mesh(new T.CapsuleGeometry(ra,l,4,12),m);q.position.set(x,y,z);p.add(q);return q};
      const krop=new T.Group();krop.position.y=.92;g.add(krop);
      const tg=new T.LatheGeometry([[0,-.06],[.1,-.055],[.132,-.02],[.126,.06],[.128,.16],[.15,.3],[.158,.4],[.14,.47],[.09,.515],[.05,.535],[0,.54]].map(q=>new T.Vector2(q[0],q[1])),20);const to=new T.Mesh(tg,T1);to.scale.set(1.16,1,.76);krop.add(to);
      const hg=new T.LatheGeometry([[0,-.13],[.08,-.125],[.135,-.08],[.142,-.01],[.13,.05],[0,.06]].map(q=>new T.Vector2(q[0],q[1])),18),ho=new T.Mesh(hg,B1);ho.scale.set(1.1,1,.82);krop.add(ho);cap(.046,.08,H1,0,.55,0,krop);
      const hv=new T.Mesh(new T.SphereGeometry(.108,20,16),H1);hv.scale.set(.9,1.14,1);hv.position.y=.695;krop.add(hv);
      const ha=new T.Mesh(new T.SphereGeometry(.119,20,14,0,TAU,0,PI*.56),HA);ha.scale.set(.94,1.12,1.05);ha.position.set(0,.706,.016);ha.rotation.x=.42;krop.add(ha);if(k%3===0){cap(.07,.13,HA,0,.61,.085,krop)}
      const oj=std('#1b1a1c',.3);for(const s of[-1,1]){const e=new T.Mesh(new T.SphereGeometry(.0125,8,8),oj);e.position.set(s*.036,.712,-.1);krop.add(e);const o=new T.Mesh(new T.SphereGeometry(.022,8,8),H1);o.position.set(s*.098,.69,.005);krop.add(o)}
      const ns=new T.Mesh(new T.SphereGeometry(.016,8,8),H1);ns.position.set(0,.684,-.11);krop.add(ns);const mu=new T.Mesh(new T.TorusGeometry(.026,.0045,6,12,PI*.8),std('#8a3a34',.6));mu.position.set(0,.665,-.1);mu.rotation.z=PI*1.1;krop.add(mu);
      const led=(x,y,p)=>{const q=new T.Group();q.position.set(x,y,0);p.add(q);return q};
      const arm=s=>{const a=led(s*.162,.445,krop);cap(.05,.13,T1,0,-.075,0,a);cap(.036,.24,H1,0,-.13,0,a);const u=led(0,-.265,a);cap(.033,.2,H1,0,-.1,0,u);const hd=new T.Mesh(new T.SphereGeometry(.044,10,8),H1);hd.position.y=-.26;u.add(hd);return[a,u]};
      const ben=s=>{const a=led(s*.078,.9,g);const lg=new T.CylinderGeometry(.082,.056,.46,14);lg.translate(0,-.22,0);const q=new T.Mesh(lg,B1);a.add(q);const u=led(0,-.44,a);const kn=new T.Mesh(new T.SphereGeometry(.057,12,10),B1);u.add(kn);const l2=new T.CylinderGeometry(.056,.046,.4,14);l2.translate(0,-.2,0);u.add(new T.Mesh(l2,B1));const f=new T.Mesh(new T.CapsuleGeometry(.045,.13,4,10),S1);f.rotation.x=PI/2;f.scale.set(1,1,.8);f.position.set(0,-.42,-.045);u.add(f);return[a,u]};
      const f={g,krop,h,aH:arm(1),aV:arm(-1),bH:ben(1),bV:ben(-1),fase:r()*9};g.scale.setScalar(h);g.traverse(o=>{if(o.isMesh)o.layers.set(UD)});rod.add(g);A.folk.push(f)}
    const sb=new T.InstancedMesh(skG,new T.MeshBasicMaterial({map:skT,transparent:true,depthWrite:false,opacity:.6}),2*N);sb.frustumCulled=false;sb.layers.set(UD);sb.renderOrder=2;rod.add(sb);A.folkSk=sb}
  /* t: sekunder i forhold til at kuglen slippes; null = venter */
  A.folkPose=function(k,x,t,ur){const f=A.folk[k];if(!f)return;const a=(j,r0,r1)=>{j[0].rotation.x=r0;j[1].rotation.x=r1||0};let z=3.3,ry=0,byd=.04,y=0,h=.72;const s=Math.sin(ur*1.1+f.fase);
    let aH=[.15,.75],aV=[.12+.03*s,.2],bH=[0,0],bV=[0,0],kx=.12;
    if(t!=null&&t>-2&&t<9.2){
      if(t<.3){const u=clamp((t+2)/2,0,1);z=lerp(3.3,.55,u*u*(3-2*u)*.5+u*.5);const g=Math.sin(u*TAU*2),am=.55*Math.sin(Math.min(1,u*1.2)*PI*.5)*(1-glat(.9,1,u)*.6);bH=[g*am,-Math.max(0,-g)*.7*am];bV=[-g*am,-Math.max(0,g)*.7*am];
        // sving: frem, bagud og frem igen
        const sv=u<.45?lerp(.5,.15,u/.45):u<.78?lerp(.15,-1.25,glat(.45,.78,u)):lerp(-1.25,.35,glat(.78,1,u));aH=[sv+(t>0?t*5:0),u<.4?.9-u*2:.08];aV=[-.35,.25];byd=lerp(.06,.62,glat(.55,1,u));y=-.13*glat(.6,1,u);if(u>.85){bH=[-.75*glat(.85,1,u),-.35];bV=[.62*glat(.85,1,u),-.85*glat(.85,1,u)]}}
      else if(t<4.4){const u=glat(.3,1.3,t);z=.55;byd=lerp(.62,.03,u);y=lerp(-.13,0,u);aH=[lerp(1.85,-.05,glat(.5,1.4,t)),.2];bH=[lerp(-.75,0,u),lerp(-.35,0,u)];bV=[lerp(.62,0,u),lerp(-.85,0,u)];if(f.glad&&t>3){const q=Math.sin((t-3)*9);aH=[2.7+q*.15,.3];aV=[2.7-q*.15,.3];y=Math.max(0,Math.sin((t-3)*11))*.07}}
      else{const u=(t-4.4)/4.8;ry=PI*glat(0,.12,u)+PI*glat(.88,1,u);const w=clamp((u-.08)/.8,0,1);z=lerp(.55,3.3,w);const g=Math.sin(w*TAU*3),am=w>0&&w<1?.42:0;bH=[g*am,-Math.max(0,-g)*.6];bV=[-g*am,-Math.max(0,g)*.6];if(!am){bH=bV=[0,0]}aH=[-g*am*.7,.2];aV=[g*am*.7,.2]}
    }
    f.g.position.set(x-.24*f.h,y*f.h,z);f.g.rotation.y=ry;f.krop.rotation.x=-byd;a(f.aH,...aH);a(f.aV,...aV);a(f.bH,...bH);a(f.bV,...bV);
    M4.makeScale(.62,1,.62).setPosition(x-.24*f.h,.004,z);A.folkSk.setMatrixAt(k,M4);A.folkSk.instanceMatrix.needsUpdate=true;
    // hånden, så kuglen kan følge med
    if(t==null||t<0){f.g.updateMatrixWorld(true);v1.set(0,-.36,0).applyMatrix4(f.aH[1][1]?f.aH[1].matrixWorld:f.aH[1].matrixWorld);return v1}return null};

  /* ---------- pr. billede ---------- */
  const saet=(m,b)=>{m.position.set(b.x,b.y,b.z);m.quaternion.set(b.qx,b.qy,b.qz,b.qw)};
  A.saet=saet;
  A.skygger=function(liste){let n=0;const mx=A.blob.count;for(const[x,y,z,s]of liste){if(n>=mx)break;const a=clamp(1-y*2.2,0,1);if(a<=0||(z<DAEK+.02))continue;M4.makeScale(s*(1+y),1,s*(1+y)).setPosition(x,.003,z);A.blob.setMatrixAt(n++,M4)}for(let k=n;k<(A.sidst||mx);k++)A.blob.setMatrixAt(k,tom);A.sidst=n;A.blob.instanceMatrix.needsUpdate=true};
  A.sigtTegn=function(ve,len,ur,farve){const s=A.sigt;if(!ve){s.visible=A.ring.visible=false;return}s.visible=true;const p=s.geometry.attributes.position,u=s.geometry.attributes.uv,n=A.sigtN;let L=0,px=0,pz=0;const m=ve.length-1;let slut=m;for(let k=0;k<=m;k++)if(-ve[k][1]>len){slut=k;break}
    for(let k=0;k<=n;k++){const f=k/n*slut,i0=Math.min(m,Math.floor(f)),i1=Math.min(m,i0+1),t=f-i0,x=lerp(ve[i0][0],ve[i1][0],t),z=lerp(ve[i0][1],ve[i1][1],t);if(k)L+=Math.hypot(x-px,z-pz);const w=lerp(.022,.055,clamp(-z/17,0,1));p.setXYZ(k*2,x-w,.006,z);p.setXYZ(k*2+1,x+w,.006,z);const st=1/lerp(.34,.34,0);u.setXY(k*2,0,1-(L*st-ur*1.6));u.setXY(k*2+1,1,1-(L*st-ur*1.6));px=x;pz=z}
    p.needsUpdate=u.needsUpdate=true;s.material.color.set(farve||'#ffffff');A.ring.visible=true;A.ring.position.set(px,.01,pz);const q=1+.08*Math.sin(ur*5);A.ring.scale.set(q,1,q*1.6)};
  let b0=1,hh=1,pr=1,rk=opt.hurtig?0:1;
  A.stoerrelse=function(w,h,r){b0=w;hh=h;pr=r;ren.setPixelRatio(r);ren.setSize(w,h,false);cam.aspect=w/h;const k=Math.min(1,900/Math.max(w*r,h*r));rt.setSize(Math.max(64,Math.round(w*r*k)),Math.max(64,Math.round(h*r*k)))};
  A.spejling=v=>{rk=v;uni.spejlOn.value=v?1:0};
  const plan=new T.Plane(),kp=new T.Vector4(),qv=new T.Vector4();
  function spejlTegn(){ // samme kamera set fra under gulvet
    cam.updateMatrixWorld();spejl.fov=cam.fov;spejl.aspect=cam.aspect;spejl.near=cam.near;spejl.far=cam.far;spejl.projectionMatrix.copy(cam.projectionMatrix);
    cam.getWorldDirection(v1);spejl.position.set(cam.position.x,-cam.position.y,cam.position.z);spejl.up.set(0,-1,0);v2.set(cam.position.x+v1.x,-(cam.position.y+v1.y),cam.position.z+v1.z);spejl.up.set(0,1,0);spejl.lookAt(v2);spejl.updateMatrixWorld();spejl.matrixWorldInverse.copy(spejl.matrixWorld).invert();
    uni.spejlM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(spejl.projectionMatrix).multiply(spejl.matrixWorldInverse);
    // klip alt under gulvet væk
    plan.setComponents(0,1,0,.001).applyMatrix4(spejl.matrixWorldInverse);kp.set(plan.normal.x,plan.normal.y,plan.normal.z,plan.constant);const e=spejl.projectionMatrix.elements;qv.set((Math.sign(kp.x)+e[8])/e[0],(Math.sign(kp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);kp.multiplyScalar(2/kp.dot(qv));e[2]=kp.x;e[6]=kp.y;e[10]=kp.z+1;e[14]=kp.w;spejl.projectionMatrixInverse.copy(spejl.projectionMatrix).invert();
    const su=ren.shadowMap.needsUpdate;ren.shadowMap.needsUpdate=false;ren.setRenderTarget(rt);ren.clear();ren.render(sc,spejl);ren.setRenderTarget(null);ren.shadowMap.needsUpdate=su}
  A.skyggeNu=()=>{ren.shadowMap.needsUpdate=true};
  A.rt=rt;A.uni=uni;A.tegn=function(dt,ur,fest){
    A.lysT+=dt;const f=fest||0;
    if(kasse.fM){const p=1+f*.9*(.5+.5*Math.sin(ur*17));kasse.fM.color.copy(kasse.fF).multiplyScalar(p);kasse.nM.color.copy(kasse.nF).multiplyScalar(1+f*2*(.5+.5*Math.sin(ur*17+2)));if(kasse.led){const q=1+f*1.6*(.5+.5*Math.sin(ur*17+1));kasse.led[0].color.copy(kasse.led[1]).multiplyScalar(q);kasse.led[2].color.copy(kasse.led[3]).multiplyScalar(q)}}
    if(hal===3){let v=1;for(const m of kasse.lam)if(m.userData.syg){const n=stoj3(ur*7,3,m.id*.37)*.7+stoj3(ur*23,9,1)*.5;v=n>.62?1:n>.45?.25:.85;m.color.set('#fff0c4').multiplyScalar(1.5*v)}hemi.intensity=.62*A.H.lysI*(.93+.07*v);kasse.skilt.color.setScalar(stoj3(ur*5,1,7)>.78?.35:1.4)}
    if(rk)spejlTegn();ren.render(sc,cam)};
  A.N=N;A.P=P;A.M4=M4;A.Q=Q;A.tom=tom;
  return A}
G.Bowl={Hal,HAL,KUGLER,skader,lerp,clamp,glat,RNG,P,kugleTegn};
})(window);
