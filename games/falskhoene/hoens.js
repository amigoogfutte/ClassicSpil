/* Falsk Høne – hønsene, ræven, uglen, fjer og spor */
(function(G){
'use strict';
const {TEX,U,mat,glod,strik,lær,RNG,lerp,clamp,glat,PI,TAU}=G.Tx,V=G.Verden,V3=T.Vector3;
const FARVER=[
 {n:'rød',a:'#c5302b',b:'#f6ecd8',c:'#f0b83c',m:'stjerne'},{n:'blå',a:'#2553a8',b:'#f2f0e6',c:'#7cc4ee',m:'rude'},{n:'grøn',a:'#24754c',b:'#f3edd6',c:'#d8402f',m:'gran'},{n:'gul',a:'#eab22c',b:'#6b3a1e',c:'#fff6dc',m:'zig'},{n:'lilla',a:'#6f3fa6',b:'#f4d9f0',c:'#f0b83c',m:'maane'},
 {n:'lyserød',a:'#ee86ac',b:'#fff4f0',c:'#c5302b',m:'hjerte'},{n:'turkis',a:'#159a9c',b:'#eafaf2',c:'#f58a4a',m:'prik'},{n:'orange',a:'#e96f1f',b:'#fff0d8',c:'#4a2c22',m:'korn'},{n:'grå',a:'#707a8a',b:'#f4f4f2',c:'#c5302b',m:'ae'},{n:'sort',a:'#26262e',b:'#f0ece2',c:'#e9b02c',m:'tern'}];
const NAVNE=['Gerda','Rigmor','Oda','Karla','Bodil','Tulle','Dagny','Magda','Viola','Fie'];
const HATTE=['ingen','hue','halm','sydvest','tørklæde','ører'];
const FJER=['#f4ede0','#b8683a','#e2b071','#5a4a48','#f4ede0','#c98a58','#f7f2ea','#8c4a2c','#d9d4cc','#f0e0c4'];

/* rør langs en kurve i yz-planet: giver hønens bløde krop */
function roer(P,o){o=o||{};const n=o.n||44,m=o.m||28,ud=o.ud||0,t0=o.t0||0,t1=o.t1==null?1:o.t1,sx=o.sx||1;
  const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  const at=(k)=>{const N=P.length-1,f=clamp(k,0,.99999)*N,i=Math.floor(f),t=f-i,g=j=>P[clamp(j,0,N)];return[0,1,2].map(q=>cr(g(i-1)[q],g(i)[q],g(i+1)[q],g(i+2)[q],t))};
  const pos=[],uv=[],idx=[];for(let i=0;i<=n;i++){const k=lerp(t0,t1,i/n),c=at(k),e=at(Math.min(1,k+.01)),f=at(Math.max(0,k-.01));let ty=e[0]-f[0],tz=e[1]-f[1];const l=Math.hypot(ty,tz)||1;ty/=l;tz/=l;const r=Math.max(.001,c[2])+ud;for(let j=0;j<=m;j++){const a=j/m*TAU,x=Math.sin(a)*r*sx,b=Math.cos(a)*r;pos.push(x,c[0]+tz*b,c[1]-ty*b);uv.push(j/m,i/n)}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal;for(let i=0;i<=n;i++){const a=i*(m+1),b=a+m,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
  g.userData.at=at;return g}
/* y, z, radius – fra halerod til isse */
const KROP=[[.98,-.60,.03],[.90,-.50,.20],[.74,-.28,.38],[.64,.0,.455],[.70,.24,.40],[.92,.37,.27],[1.16,.41,.20],[1.36,.44,.205],[1.50,.46,.15],[1.565,.465,.02]];
const farv=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(c);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
let F=null;
function faelles(){if(F)return F;const S=()=>V.Saet();
  const M=V.M;F={};
  F.krop=roer(KROP,{n:46,m:30});F.sweat=roer(KROP,{n:26,m:36,t0:.17,t1:.60,ud:.035});F.krave=roer(KROP,{n:6,m:26,t0:.585,t1:.64,ud:.060});F.kant=roer(KROP,{n:4,m:30,t0:.155,t1:.20,ud:.052});
  /* hoved: kam, hagelapper, næb og øjne */
  {const s=S();const kam=[[-.2,1.47,.105],[-.07,1.585,.125],[.07,1.60,.12],[.19,1.535,.09]];for(const[z,y,r]of kam)s.kug('kam',0,y+.04,.46+z*.92,r,'#d2231f',.36,1.12,.86,14);s.kug('kam',0,1.5,.46,.15,'#d2231f',.3,.6,1.35,12);
   for(const q of[-1,1]){s.kug('blank',q*.055,1.20,.64,.075,'#d2231f',.6,1.35,.7,12)}
   const n1=new T.ConeGeometry(.085,.25,14,3);{const p=n1.attributes.position;for(let i=0;i<p.count;i++){const k=(p.getY(i)+.125)/.25;p.setZ(i,p.getZ(i)*.72);p.setZ(i,p.getZ(i)+k*k*.035)}}n1.computeVertexNormals();n1.rotateX(PI/2);n1.translate(0,1.365,.735);s.add('blank',n1,'#f0a02a');const n2=new T.ConeGeometry(.06,.15,12);n2.scale(1,1,.5);n2.rotateX(PI/2);n2.translate(0,1.318,.70);s.add('blank',n2,'#c97a18');
   for(const q of[-1,1]){s.kug('blank',q*.150,1.425,.545,.078,'#fffdf6',.7,1,1,18);s.kug('blank',q*.186,1.425,.572,.050,'#14100e',.6,1.05,1.05,16);s.kug('glod',q*.211,1.448,.588,.0125,'#ffffff',1,1,1,8)}
   const g=new T.Group();s.til(g,Object.assign({kam:mat({vertexColors:true,roughness:.3},{n:'kam'})},M));for(const c of g.children)c.userData.kam=c.material!==M.blank&&c.material!==M.glod;F.hoved=g}
  /* øjenlåg */
  {const s=S();for(const q of[-1,1])s.kug('fjer',q*.153,1.427,.546,.087,'#ffffff',.72,1,1,14);F.laagS=s.S.fjer}
  F.laag=T.mergeGeometries(F.laagS);
  /* vinge: buet blad med fjerkant */
  {const g=new T.SphereGeometry(.30,20,14);const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=(z/.3);z=z*1.28-.05;y*=.80-.22*Math.max(0,-k);if(k<-.1)y+=(-k-.1)*.10+Math.sin(Math.atan2(y,-z)*9)*.016;x*=.27;p.setXYZ(i,x+Math.cos(z*3)*.05-.04,y,z)}g.computeVertexNormals();F.vinge=g;
   const e=new T.SphereGeometry(.30,20,12);const q=e.attributes.position;for(let i=0;i<q.count;i++){let x=q.getX(i),y=q.getY(i),z=q.getZ(i);z=Math.max(z*.95,-.10)+.08;x*=.33;y*=.86;q.setXYZ(i,x+Math.cos(z*3)*.05-.035,y,z)}e.computeVertexNormals();F.aerme=e}
  /* hale */
  {const l=[];for(let i=0;i<9;i++){const a=(i-4)/4,s=new T.Shape();const L=.46-.10*Math.abs(a);s.moveTo(-.03,0);s.bezierCurveTo(-.10,L*.4,-.10,L*.85,0,L);s.bezierCurveTo(.10,L*.85,.10,L*.4,.03,0);const g=new T.ExtrudeGeometry(s,{depth:.018,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:8});const p=g.attributes.position;for(let k=0;k<p.count;k++)p.setZ(k,p.getZ(k)-Math.pow(p.getY(k)/L,2)*.10);g.rotateZ(-a*.75);g.rotateX(-.72+Math.abs(a)*.12);g.translate(a*.05,.93+.02*(i%2),-.50+.016*(i%2));l.push(g.index?g.toNonIndexed():g)}F.hale=T.mergeGeometries(l);F.hale.computeVertexNormals()}
  /* ben med tæer; drejer om hoften */
  {const s=S(),c='#e8922a';s.kug('fjer2',0,.0,0,.135,'#ffffff',1,1.1,1,12);s.cyl('ler',0,-.43,0,.03,.036,.42,c,8);for(let i=0;i<5;i++)s.tor('ler',0,-.38+i*.07,0,.034,.008,'#c9741a',PI/2,0,10);s.kug('ler',0,-.43,0,.045,c,1,1,1,8);for(const a of[-.5,0,.5]){const g=new T.CylinderGeometry(.018,.032,.21,7);g.translate(0,.105,0);g.rotateX(PI/2-.06);g.rotateY(a);g.translate(0,-.43,0);s.add('ler',g,c);s.kug('ler',Math.sin(a)*.21,-.445,Math.cos(a)*.21,.022,'#7a4a14',1,1,1.4,6)}const g=new T.CylinderGeometry(.014,.026,.12,6);g.translate(0,.06,0);g.rotateX(-PI/2);g.translate(0,-.43,0);s.add('ler',g,c);
   F.laar=s.S.fjer2[0];F.ben=T.mergeGeometries(s.S.ler)}
  /* lygten */
  {const s=S();s.tor('metal',0,-.05,0,.07,.012,'#3a332c',0,0,16);s.cyl('metal',0,-.17,0,.03,.10,.08,'#3a332c',10);s.cyl('glod',0,-.35,0,.075,.085,.18,'#ffb45a',10);for(let i=0;i<4;i++)s.cyl('metal',Math.cos(i*PI/2+.7)*.092,-.35,Math.sin(i*PI/2+.7)*.092,.007,.007,.19,'#3a332c',4);s.cyl('metal',0,-.39,0,.11,.10,.05,'#3a332c',10);const g=new T.Group();s.til(g,M);F.lygte=g}
  /* rævehale, der kan stikke frem */
  {const g=roer([[.0,0,.03],[.02,-.10,.09],[.05,-.26,.135],[.14,-.42,.13],[.26,-.54,.09],[.36,-.60,.01]],{n:20,m:16});const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=glat(-.36,-.46,p.getZ(i)+Math.sin(p.getX(i)*40)*.02);a.set([lerp(.80,.98,k),lerp(.20,.95,k),lerp(.04,.88,k)],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));F.rhale=g}
  /* bløde materialer */
  F.mHale=mat({vertexColors:true,normalMap:TEX.fjer.normalMap,normalScale:new T.Vector2(.6,.6),roughness:.8},{n:'rh'});
  F.mBen=mat({vertexColors:true,roughness:.55});
  F.maske=TEX.maske.normalMap.clone();F.maske.repeat.set(54/4,26/4);F.maske.needsUpdate=true;F.maske2=TEX.maske.normalMap.clone();F.maske2.repeat.set(10,1.4);F.maske2.needsUpdate=true;
  F.fjN=TEX.fjer.normalMap.clone();F.fjN.repeat.set(4,4);F.fjN.needsUpdate=true;F.fjM=TEX.fjer.map.clone();F.fjM.repeat.set(4,4);F.fjM.needsUpdate=true;
  return F}

const HMAT={};
function hatte(navn,fa){const s=V.Saet(),g=new T.Group(),y=1.50,z=.46;
  if(navn==='hue'){const q=new T.SphereGeometry(.215,22,12,0,TAU,0,PI/2);q.scale(1,1.15,1);q.rotateX(-.18);q.translate(0,y+.0,z-.03);s.add('strik',q,fa.b);s.tor('strik',0,y+.015,z-.02,.212,.05,fa.a,PI/2-.18);s.kug('strik',0,y+.29,z-.09,.085,fa.c,1,1,1,12)}
  else if(navn==='halm'){s.cyl('halm',0,y+.02,z-.02,.17,.20,.16,'#ffe3a0',20,null,1.4);const r=new T.CylinderGeometry(.40,.42,.03,28);r.translate(0,y+.03,z-.02);const p=r.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i)-z,p.getX(i));p.setY(i,p.getY(i)+Math.sin(a*2)*.035)}r.computeVertexNormals();s.add('halm',r,'#ffe3a0',1.4);s.tor('ler',0,y+.07,z-.02,.196,.022,fa.a,PI/2)}
  else if(navn==='sydvest'){const q=new T.SphereGeometry(.22,20,10,0,TAU,0,PI/2);q.scale(1,.9,1.05);q.translate(0,y+.01,z-.02);s.add('blank',q,'#f0b81c');const r=new T.CylinderGeometry(.21,.37,.10,26,1,true);const p=r.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<0&&p.getZ(i)<0)p.setZ(i,p.getZ(i)*1.28);r.computeVertexNormals();r.translate(0,y-.01,z-.02);s.add('blank2',r,'#f0b81c')}
  else if(navn==='tørklæde'){const q=new T.SphereGeometry(.222,22,14,0,TAU,0,PI*.62);q.scale(1,1.02,.92);q.rotateX(-.75);q.translate(0,y-.09,z-.055);s.add('klud',q,'#ffffff');s.kug('klud',0,1.16,z+.17,.05,'#ffffff',1.6,1,1,8);for(const k of[-1,1]){const c=new T.ConeGeometry(.05,.16,8);c.rotateZ(k*.7);c.translate(k*.07,1.10,z+.19);s.add('klud',c,'#ffffff')}}
  else if(navn==='ører'){const q=new T.TorusGeometry(.225,.022,8,24,PI);q.translate(0,1.42,z);s.add('metal',q,'#b8bec6');for(const k of[-1,1])s.kug('strik',k*.225,1.40,z-.05,.085,fa.c,.65,1,1,14)}
  else return null;
  const M=V.M;if(!HMAT.strik){HMAT.strik=mat({vertexColors:true,normalMap:F.maske2,normalScale:new T.Vector2(1.4,1.4),roughness:.95},{n:'hs'});HMAT.blank2=mat({vertexColors:true,roughness:.22,side:T.DoubleSide})}
  const k=lær(128),c=k.getContext('2d');c.fillStyle=fa.a;c.fillRect(0,0,128,128);c.fillStyle=fa.b;for(let i=0;i<32;i++){c.beginPath();c.arc(8+(i%8)*16,8+Math.floor(i/8)*32+(i%2)*16,4,0,TAU);c.fill()}const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);
  s.til(g,Object.assign({strik:HMAT.strik,blank2:HMAT.blank2,klud:mat({map:t,roughness:.8,side:T.DoubleSide})},M));return g}

function navneskilt(navn,fa){const c=lær(384,96),g=c.getContext('2d');g.font='700 52px Grand,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=12;g.strokeStyle='rgba(8,12,30,.9)';g.strokeText(navn,192,50);g.fillStyle='#fff8ea';g.fillText(navn,192,50);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(2.3,.575,1);s.position.y=2.28;s.renderOrder=30;return s}

/* ---------- en høne ---------- */
function Hoene(o){const f=faelles(),fa=FARVER[o.farve],g=new T.Group(),k=new T.Group();g.add(k);const fj=o.fjer||FJER[o.farve];
  const mF=mat({color:fj,map:f.fjM,normalMap:f.fjN,normalScale:new T.Vector2(.9,.9),roughness:.86},{n:'fj'});
  const mo=new T.CanvasTexture(strik(fa.a,fa.b,fa.c,fa.m));mo.colorSpace=T.SRGBColorSpace;mo.anisotropy=8;mo.wrapS=mo.wrapT=T.RepeatWrapping;mo.offset.x=.5;
  const mS=mat({map:mo,normalMap:f.maske,normalScale:new T.Vector2(1.5,1.5),roughness:.96},{n:'st'}),mK=mat({color:fa.b,normalMap:f.maske2,normalScale:new T.Vector2(1.6,1.6),roughness:.96},{n:'kr'}),mA=mat({color:fa.a,normalMap:f.maske2,normalScale:new T.Vector2(1.4,1.4),roughness:.96},{n:'kr'});
  const me=(q,m,p)=>{const x=new T.Mesh(q,m);x.castShadow=true;x.receiveShadow=true;(p||k).add(x);return x};
  me(f.krop,mF);const sw=me(f.sweat,mS);const kr=me(f.krave,mK),ka=me(f.kant,mK);me(f.hale,mF);
  const hv=new T.Group();k.add(hv);for(const c of f.hoved.children){if(c.userData.kam&&o.hat>0&&o.hat<5)continue;const q=c.clone();hv.add(q)}const la=me(f.laag,mF,hv);la.visible=false;let ht=hatte(HATTE[o.hat||0],fa);if(ht){hv.add(ht);for(const c of ht.children)c.castShadow=true}
  const vi=[-1,1].map(s=>{const p=new T.Group();p.position.set(s*.42,.86,.08);p.scale.x=s;me(f.vinge,mF,p);me(f.aerme,mA,p);k.add(p);return p});
  const be=[-1,1].map(s=>{const p=new T.Group();p.position.set(s*.17,.47,.02);me(f.laar,mF,p);me(f.ben,f.mBen,p);g.add(p);return p});
  const ly=new T.Group();for(const c of f.lygte.children){const q=c.clone();q.castShadow=false;ly.add(q)}ly.position.set(.60,.80,.34);k.add(ly);
  const rh=me(f.rhale,f.mHale);rh.position.set(0,.62,-.46);rh.scale.setScalar(.001);rh.visible=false;
  const sk=navneskilt(o.navn,fa);g.add(sk);
  const h={g,krop:k,hoved:hv,laag:la,vinger:vi,ben:be,lygte:ly,rhale:rh,skilt:sk,fase:Math.random()*9,gang:0,blink:2+Math.random()*3,hop:0,tale:0,farve:o.farve,sw,nap:0,hale:0,
    dyr(dt,fart,arb){h.gang=lerp(h.gang,clamp(fart/3.2,0,1.35),1-Math.exp(-dt*10));h.fase+=dt*(2.2+fart*3.4);const G2=h.gang,s=Math.sin(h.fase),c=Math.cos(h.fase);
      be[0].rotation.x=s*.85*G2;be[1].rotation.x=-s*.85*G2;be[0].position.y=.47+Math.max(0,c)*.09*G2;be[1].position.y=.47+Math.max(0,-c)*.09*G2;
      h.hop=Math.max(0,h.hop-dt*2.4);const hp=Math.sin(h.hop*PI)*.34;const aand=Math.sin(h.fase*.42)*.012;
      k.position.y=Math.abs(c)*.05*G2+hp+aand;k.rotation.z=s*.075*G2;k.rotation.x=G2*.07+(arb?Math.sin(h.fase*2.6)*.05+.06:0);
      hv.position.z=-Math.max(0,Math.sin(h.fase*2))*.075*G2+(arb?Math.max(0,Math.sin(h.fase*2.6))*.07:0);hv.position.y=(arb?-Math.max(0,Math.sin(h.fase*2.6))*.05:0)+(h.tale>0?Math.abs(Math.sin(h.fase*4))*.035:0);hv.rotation.y=G2<.1&&!arb?Math.sin(h.fase*.31)*.10:0;
      const fl=h.flaks>0?1:0;if(h.flaks)h.flaks=Math.max(0,h.flaks-dt);vi[0].rotation.z=(-.10-Math.abs(s)*.10*G2)-fl*(.7+Math.sin(h.fase*9)*.6);vi[1].rotation.z=-vi[0].rotation.z;vi[1].rotation.x=-.35;
      ly.rotation.x=Math.sin(h.fase*.9)*.16*G2+.02;ly.rotation.z=c*.12*G2;h.tale=Math.max(0,h.tale-dt);
      h.blink-=dt;la.visible=h.blink<.13||!!h.sover;if(h.blink<0)h.blink=1.8+Math.random()*4;
      const m=h.hale>0?1:.001;h.hale=Math.max(0,h.hale-dt);const q=lerp(rh.scale.x,m,1-Math.exp(-dt*9));rh.scale.setScalar(q);rh.visible=q>.02;rh.rotation.x=-.25+Math.sin(h.fase*1.6)*.14;rh.rotation.z=Math.sin(h.fase*1.1)*.3},
    fjern(){g.parent&&g.parent.remove(g);sk.material.map.dispose();mo.dispose()}};
  return h}

/* ---------- ræven uden kostume (på med resterne af trøjen) ---------- */
function Raev(farve){const f=faelles(),fa=FARVER[farve],g=new T.Group(),k=new T.Group();g.add(k);
  const R=[[.10,-.46,.05],[.24,-.40,.24],[.48,-.22,.33],[.78,-.06,.30],[1.04,.06,.225],[1.24,.14,.20],[1.44,.20,.27],[1.62,.21,.20],[1.70,.20,.02]];
  const kr=roer(R,{n:40,m:28}),p=kr.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i),x=p.getX(i);const q=glat(.10,.26,z-.14*Math.abs(x)*3-(y<1.3?0:.16))*(y<1.52?1:0);a.set([lerp(.80,.98,q),lerp(.21,.93,q),lerp(.045,.84,q)],i*3)}kr.setAttribute('color',new T.BufferAttribute(a,3));
  const me=(q,m,o)=>{const x=new T.Mesh(q,m);x.castShadow=x.receiveShadow=true;(o||k).add(x);return x};me(kr,f.mHale);
  const s=V.Saet(),O='#d9571c',H='#fbf0e0',B='#2a1a16';{const n=new T.ConeGeometry(.155,.42,18,4);n.rotateX(PI/2);const q=n.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,q.getY(i)*.78);n.translate(0,1.40,.56);const c=n.toNonIndexed();c.computeVertexNormals();s.add('ler',n,O);const n2=new T.ConeGeometry(.145,.38,16);n2.rotateX(PI/2);n2.scale(1,.6,1);n2.translate(0,1.355,.55);s.add('ler',n2,H);s.kug('blank',0,1.415,.775,.045,'#120c0a',1.2,.9,1,12)}
  for(const q of[-1,1]){const e=new T.ConeGeometry(.13,.34,4,1);e.rotateY(PI/4);e.scale(1,1,.5);e.rotateZ(-q*.25);e.translate(q*.17,1.80,.16);s.add('ler',e,O);const i=new T.ConeGeometry(.08,.22,4,1);i.rotateY(PI/4);i.scale(1,1,.5);i.rotateZ(-q*.25);i.translate(q*.17,1.77,.20);s.add('ler',i,H);const t=new T.ConeGeometry(.062,.13,4,1);t.rotateY(PI/4);t.scale(1,1,.6);t.rotateZ(-q*.25);t.translate(q*.195,1.905,.155);s.add('ler',t,B);
    s.kug('blank',q*.125,1.505,.42,.062,'#ffd23c',.8,.9,.6,14);s.kug('blank',q*.128,1.505,.456,.034,'#120c0a',.55,1.25,.5,12);s.kug('glod',q*.112,1.525,.476,.011,'#ffffff',1,1,1,6);const br=new T.BoxGeometry(.15,.03,.05);br.rotateZ(q*.42);br.translate(q*.125,1.585,.43);s.add('ler',br,B);
    s.cyl('ler',q*.17,.02,.10,.07,.06,.62,O,12,{rz:q*.05});s.kug('ler',q*.17,.06,.16,.10,B,1,.7,1.3,12);s.kug('ler',q*.26,.16,-.12,.20,O,.8,1,1.2,14);s.kug('ler',q*.27,.05,.10,.10,B,1,.6,1.6,12)}
  const hg=new T.Group();s.til(hg,V.M);k.add(hg);
  /* trøjen er gledet ned om livet, og hønsehovedet hænger på ryggen */
  const mo=new T.CanvasTexture(strik(fa.a,fa.b,fa.c,fa.m));mo.colorSpace=T.SRGBColorSpace;mo.wrapS=T.RepeatWrapping;const tr=roer(R,{n:14,m:34,t0:.16,t1:.42,ud:.06});me(tr,mat({map:mo,normalMap:f.maske,normalScale:new T.Vector2(1.5,1.5),roughness:.96},{n:'st'}));me(roer(R,{n:5,m:30,t0:.40,t1:.46,ud:.10}),mat({color:fa.b,normalMap:f.maske2,normalScale:new T.Vector2(1.6,1.6),roughness:.96},{n:'kr'}));
  const hh=new T.Group();for(const c of f.hoved.children)hh.add(c.clone());hh.scale.setScalar(.92);hh.rotation.x=-2.0;hh.position.set(.16,1.62,.42);k.add(hh);
  const ha=me(f.rhale,f.mHale);ha.scale.setScalar(1.75);ha.position.set(0,.26,-.36);let t=Math.random()*9;
  return{g,dyr(dt){t+=dt;ha.rotation.y=Math.sin(t*2.2)*.55;ha.rotation.x=-.1+Math.sin(t*1.7)*.1;hg.rotation.z=k.rotation.z=Math.sin(t*1.3)*.02;k.position.y=Math.max(0,Math.sin(t*5))*.03},fjern(){g.parent&&g.parent.remove(g)}}}

/* ---------- uglen, som man bliver til bagefter ---------- */
function Ugle(){const f=faelles(),g=new T.Group(),k=new T.Group();g.add(k);const m=mat({color:'#a98a6c',map:f.fjM,normalMap:f.fjN,roughness:.9},{n:'fj'}),m2=mat({color:'#f0e4d0',map:f.fjM,normalMap:f.fjN,roughness:.9},{n:'fj'});
  const me=(q,mm,p)=>{const x=new T.Mesh(q,mm);x.castShadow=true;(p||k).add(x);return x};me(roer([[.0,-.30,.02],[.06,-.20,.16],[.12,.0,.25],[.26,.20,.27],[.38,.34,.24],[.46,.42,.05]],{n:26,m:22}),m);const S=V.Saet();for(const q of[-1,1]){S.kug('ler',q*.11,.36,.44,.12,'#f0e4d0',1,1,.45,16);S.kug('blank',q*.11,.37,.485,.07,'#ffb52e',1,1,.5,14);S.kug('blank',q*.11,.37,.515,.04,'#120c0a',1,1,.5,12);const e=new T.ConeGeometry(.05,.16,6);e.rotateZ(-q*.5);e.translate(q*.17,.62,.28);S.add('ler',e,'#8a6a4c')}{const n=new T.ConeGeometry(.035,.12,8);n.rotateX(PI*.8);n.translate(0,.29,.53);S.add('blank',n,'#e0a040')}const q=new T.Group();S.til(q,V.M);k.add(q);
  const w=[-1,1].map(s=>{const p=new T.Group();p.position.set(s*.2,.3,.06);const e=new T.SphereGeometry(.5,16,10);e.scale(1,.07,.42);e.translate(.46,0,0);const x=me(e,m,p);if(s<0)p.scale.x=-1;k.add(p);return p});let t=0;
  return{g,dyr(dt,v){t+=dt*(5+v*1.2);const a=Math.sin(t)*.62;w[0].rotation.z=-a;w[1].rotation.z=a;k.position.y=Math.sin(t-.6)*.08;k.rotation.x=.1+v*.03}}}

/* ---------- fjerbunken: det, der er tilbage af en plukket høne ---------- */
function Fjerbunke(farve){const f=faelles(),fa=FARVER[farve],g=new T.Group(),r=RNG(farve*77+5);const m=mat({color:FJER[farve],side:T.DoubleSide,roughness:.9}),l=[];
  for(let i=0;i<46;i++){const q=fjerGeo().clone();q.scale(.8+r()*.5,1,.8+r()*.5);q.rotateX((r()-.5)*1.3);q.rotateZ((r()-.5)*1.3);q.rotateY(r()*TAU);const a=r()*TAU,d=Math.sqrt(r())*.85;q.translate(Math.cos(a)*d,.05+(1-d)*.22*r(),Math.sin(a)*d);l.push(q)}const a=new T.Mesh(T.mergeGeometries(l),m);a.castShadow=a.receiveShadow=true;g.add(a);
  const mo=new T.CanvasTexture(strik(fa.a,fa.b,fa.c,fa.m));mo.colorSpace=T.SRGBColorSpace;mo.wrapS=T.RepeatWrapping;const s=new T.Mesh(new T.CylinderGeometry(.36,.44,.30,30,6,true),mat({map:mo,normalMap:f.maske,roughness:.96,side:T.DoubleSide},{n:'st'}));const p=s.geometry.attributes.position;for(let i=0;i<p.count;i++){const an=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i);const w=1+.10*Math.sin(an*3+y*14)+.07*Math.sin(an*5);p.setX(i,p.getX(i)*w*1.15);p.setZ(i,p.getZ(i)*w*.8)}s.geometry.computeVertexNormals();s.position.set(.05,.20,.0);s.rotation.set(.18,r()*6,.12);s.castShadow=true;g.add(s);return g}
let FG=null;function fjerGeo(){if(FG)return FG;const g=new T.PlaneGeometry(.10,.30,2,6);g.rotateX(-PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i)/.15,w=Math.sqrt(Math.max(0,1-z*z*.96))*(z<-.2?.8:1);p.setX(i,p.getX(i)*w);p.setY(i,.035*z*z-Math.abs(p.getX(i))*.35)}g.computeVertexNormals();return FG=g.toNonIndexed()}

/* flyvende fjer */
function Fjerregn(sc){const N=140,m=mat({color:'#ffffff',side:T.DoubleSide,roughness:.9}),I=new T.InstancedMesh(fjerGeo(),m,N),o=new T.Object3D(),c=new T.Color(),P=[];I.instanceMatrix.setUsage(T.DynamicDrawUsage);I.frustumCulled=false;for(let i=0;i<N;i++){P.push({l:0});o.scale.setScalar(0);o.updateMatrix();I.setMatrixAt(i,o.matrix);I.setColorAt(i,c.set('#fff'))}sc.add(I);let n=0;
  return{puf(x,y,z,farve,antal,kraft){for(let i=0;i<antal;i++){const q=P[n%N],a=Math.random()*TAU,k=(kraft||1)*(1+Math.random()*2.4);Object.assign(q,{x,y:y+Math.random()*.6,z,vx:Math.cos(a)*k,vy:1.6+Math.random()*3*(kraft||1),vz:Math.sin(a)*k,l:3.4+Math.random()*1.6,r:Math.random()*9,s:.8+Math.random()*.7});I.setColorAt(n%N,c.set(farve));n++}I.instanceColor.needsUpdate=true},
    dyr(dt){let nog=false;for(let i=0;i<N;i++){const q=P[i];if(q.l<=0)continue;nog=true;q.l-=dt;const d=Math.exp(-dt*2.6);q.vx*=d;q.vz*=d;q.vy=lerp(q.vy,-.75,1-Math.exp(-dt*2.2));q.x+=(q.vx+Math.sin(q.r+q.l*3)*.55)*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<.07){q.y=.07;q.vx=q.vz=0}o.position.set(q.x,q.y,q.z);o.rotation.set(Math.sin(q.l*3+q.r)*.8,q.r+q.l,Math.cos(q.l*2.6+q.r)*.8);o.scale.setScalar(q.l>0?q.s*Math.min(1,q.l*2):0);o.updateMatrix();I.setMatrixAt(i,o.matrix)}if(nog)I.instanceMatrix.needsUpdate=true}}}

/* spor i sneen: hønsefødder og rævepoter, der langsomt sner til */
function Spor(sc){const lavSpor=(tegn,N)=>{const c=lær(64),g=c.getContext('2d');tegn(g);const t=new T.CanvasTexture(c);const q=new T.PlaneGeometry(.34,.34);q.rotateX(-PI/2);const b=new T.InstancedBufferGeometry();b.index=q.index;b.attributes.position=q.attributes.position;b.attributes.uv=q.attributes.uv;const a=new T.InstancedBufferAttribute(new Float32Array(N*4),4),f=new T.InstancedBufferAttribute(new Float32Array(N).fill(-99),1);a.setUsage(T.DynamicDrawUsage);f.setUsage(T.DynamicDrawUsage);b.setAttribute('aP',a);b.setAttribute('aT',f);b.instanceCount=N;
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:Object.assign({uK:{value:t},uLev:{value:16},uStyrke:{value:.6}},U),vertexShader:'attribute vec4 aP;attribute float aT;varying vec2 vU;varying float vA;varying vec3 vWp;uniform float uTid,uLev;void main(){vU=uv;float c=cos(aP.z),s=sin(aP.z);vec3 p=position*aP.w;vWp=vec3(aP.x+p.x*c+p.z*s,.085,aP.y-p.x*s+p.z*c);float l=(uTid-aT)/uLev;vA=1.-smoothstep(.45,1.,l);if(l>1.)vWp.y=-9.;gl_Position=projectionMatrix*viewMatrix*vec4(vWp,1.);}',
      fragmentShader:G.GLf+'uniform sampler2D uK;uniform float uStyrke;varying vec2 vU;varying float vA;void main(){float a=texture2D(uK,vU).a*vA*uStyrke;a*=mix(1.,udsyn(vWp),uSkjul);if(a<.01)discard;gl_FragColor=vec4(.05,.07,.16,a);}'});
    const me=new T.Mesh(b,m);me.frustumCulled=false;me.renderOrder=3;sc.add(me);let n=0;const L=[];return{L,m,saet(x,z,r,s,extra){const i=n++%N;a.setXYZW(i,x,z,r,s||1);f.setX(i,U.uTid.value);a.needsUpdate=f.needsUpdate=true;L[i]=Object.assign({x,z,t:U.uTid.value},extra)}}};
  return{h:lavSpor(g=>{g.strokeStyle='#000';g.lineWidth=6;g.lineCap='round';for(const a of[-.55,0,.55]){g.beginPath();g.moveTo(32,40);g.lineTo(32+Math.sin(a)*30,40-Math.cos(a)*30);g.stroke()}g.beginPath();g.moveTo(32,40);g.lineTo(32,56);g.stroke()},420),
    r:lavSpor(g=>{g.fillStyle='#000';g.beginPath();g.ellipse(32,42,12,10,0,0,TAU);g.fill();for(const[x,y]of[[16,27],[26,17],[39,17],[49,27]]){g.beginPath();g.ellipse(x,y,5.5,8,(x-32)*.02,0,TAU);g.fill()}},160)}}
G.Hoens={FARVER,NAVNE,HATTE,FJER,Hoene,Raev,Ugle,Fjerbunke,Fjerregn,Spor,faelles,roer};
})(window);
