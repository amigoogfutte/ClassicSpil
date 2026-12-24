/* Falsk Høne – gården: huse, møllen, dammen, skoven, lys, sne og himmel */
(function(G){
'use strict';
const {TEX,U,mat,glod,laps,lær,RNG,lerp,clamp,glat,PI,TAU}=G.Tx;
const V3=T.Vector3;
/* ---------- huse ---------- */
const HUSE=[
 {id:'stue',navn:'Stuehuset',hvor:'i stuehuset',x0:-9.5,x1:9.5,z0:-27,z1:-17.5,stil:'binding',tag:3,dore:{s:[[0,2.8]],e:[[-22,2.6]]},gulv:'trae',gf:[1,.8,.6]},
 {id:'lade',navn:'Laden',hvor:'i laden',x0:-33,x1:-18.5,z0:-19,z1:-6,stil:'roed',tag:4,dore:{e:[[-12,3.6]],s:[[-27,3]]},gulv:'halm',gf:[.8,.78,.75]},
 {id:'rugeri',navn:'Rugeriet',hvor:'i rugeriet',x0:18,x1:31,z0:-26,z1:-15.5,stil:'mur',tag:2.7,dore:{s:[[23.5,2.8]],w:[[-20.5,2.6]]},gulv:'halm',gf:[1,.9,.75]},
 {id:'drivhus',navn:'Drivhuset',hvor:'i drivhuset',x0:20,x1:33,z0:-7,z1:3.5,stil:'glas',tag:2.4,dore:{w:[[-1.5,2.8]],s:[[28,2.6]]},gulv:'sten',gf:[.8,.85,.8]},
 {id:'mejeri',navn:'Mejeriet',hvor:'i mejeriet',x0:17,x1:30,z0:13,z1:24,stil:'puds',tag:2.8,dore:{n:[[23,2.8]],w:[[19,2.6]]},gulv:'fliser',gf:[1,1,1]},
 {id:'vaerk',navn:'Værkstedet',hvor:'i værkstedet',x0:-32,x1:-18.5,z0:12,z1:24,stil:'mur',tag:2.8,dore:{n:[[-26,2.8]],e:[[17.5,2.8]]},gulv:'sten',gf:[.72,.68,.66]}
];
const MOLLE={id:'molle',navn:'Møllen',hvor:'i møllen',x:-2,z:19,r:4.7,n:10,dore:[7,9]}; /* sider uden mur */
const ZONER=[{navn:'Dammen',hvor:'ved dammen',x:10.5,z:8.5,r:6.6},{navn:'Grantræet',hvor:'ved det store grantræ',x:-8.5,z:-7,r:4.2},{navn:'Æbletræerne',hvor:'under æbletræerne',x:12.5,z:-12,r:5},{navn:'Skovbrynet',hvor:'i skovbrynet',x:-14,z:6.5,r:4.4},{navn:'Gårdspladsen',hvor:'på gårdspladsen',x:0,z:-1,r:8.5}];
const DAM={x:10.5,z:8.5,rx:5,rz:3.7},GRAN={x:-8.5,z:-7},KLOKKE={x:0,z:0};
const HULLER=[{x:-31.2,z:-17.2,navn:'Laden'},{x:-15.2,z:7.6,navn:'Skovbrynet'},{x:-20.2,z:22.4,navn:'Værkstedet'},{x:28.6,z:14.6,navn:'Mejeriet'},{x:14.6,z:-14.6,navn:'Æbletræerne'},{x:19.6,z:-24.4,navn:'Rugeriet'}];
/* steder med en opgave: (x,z) er hvor man står, (mx,mz) hvor mærket svæver */
const STED={
  aeg:{x:22.2,z:-23.4,mx:22.2,mz:-24.7,navn:'Sorter æg',hus:'rugeri'},
  lampe:{x:28.6,z:-20.4,mx:29.9,mz:-20.4,navn:'Hold kyllingerne varme',hus:'rugeri'},
  korn:{x:-2,z:17.6,mx:-2,mz:18.4,navn:'Mal korn',hus:'molle'},
  vand:{x:28,z:-3.2,mx:28,mz:-4.6,navn:'Vand planterne',hus:'drivhus'},
  hjul:{x:-26,z:21.6,mx:-26,mz:23,navn:'Saml tandhjulene',hus:'vaerk'},
  maelk:{x:23,z:21.5,mx:23,mz:22.9,navn:'Fyld mælkeflaskerne',hus:'mejeri'},
  ovn:{x:-6,z:-24.7,mx:-6,mz:-26,navn:'Tænd op i ovnen',hus:'stue'},
  garn:{x:5.6,z:-23.6,mx:5.6,mz:-25,navn:'Strik videre på trøjen',hus:'stue'},
  halm:{x:-24.6,z:-16.4,mx:-24.6,mz:-17.8,navn:'Stabl halmballer',hus:'lade'},
  is:{x:11.6,z:9.4,mx:10.5,mz:8.5,navn:'Hak hul i isen'},
  lygte:{x:-30.2,z:17.6,mx:-31.4,mz:17.6,navn:'Start generatoren',hus:'vaerk',alarm:1},
  varme:{x:25.4,z:-23.5,mx:25.4,mz:-24.8,navn:'Fyr op i brændeovnen',hus:'rugeri',alarm:1}
};
const KOL=[],SEG=[];/* forhindringer og det, man ikke kan se igennem */
const kas=(x0,z0,x1,z1)=>KOL.push({b:1,x0:Math.min(x0,x1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),z1:Math.max(z0,z1)}),cir=(x,z,r)=>KOL.push({x,z,r});
const seg=(ax,az,bx,bz)=>SEG.push([ax,az,bx,bz]);

/* ---------- byggesæt: alt samles pr. materiale ---------- */
function Saet(){const S={};
  const plan=(g,sk)=>{const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));if(ay>=ax&&ay>=az)u.setXY(i,p.getX(i)*sk,p.getZ(i)*sk);else if(ax>az)u.setXY(i,p.getZ(i)*sk,p.getY(i)*sk);else u.setXY(i,p.getX(i)*sk,p.getY(i)*sk)}};
  const o={add(k,g,c,uv){if(g.index)g=g.toNonIndexed();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(uv)plan(g,uv);
      if(!g.attributes.color||c){const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(c||'#ffffff');for(let i=0;i<n;i++){a[i*3]=q.r;a[i*3+1]=q.g;a[i*3+2]=q.b}g.setAttribute('color',new T.BufferAttribute(a,3))}
      for(const nm of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(nm))g.deleteAttribute(nm);(S[k]=S[k]||[]).push(g);return g},
    /* kasse med y som bund */
    kas(k,x,y,z,w,h,d,c,r,uv){const g=new T.BoxGeometry(w,h,d);const q=g.toNonIndexed();if(uv!==0)plan(q,uv||.4);q.translate(0,h/2,0);if(r){if(r.rx)q.rotateX(r.rx);if(r.rz)q.rotateZ(r.rz);if(r.ry)q.rotateY(r.ry)}q.translate(x,y,z);return o.add(k,q,c||'#ffffff')},
    cyl(k,x,y,z,r1,r2,h,c,n,r,uv){const g=new T.CylinderGeometry(r1,r2,h,n||14);g.translate(0,h/2,0);if(r){if(r.rx)g.rotateX(r.rx);if(r.rz)g.rotateZ(r.rz);if(r.ry)g.rotateY(r.ry)}g.translate(x,y,z);return o.add(k,g,c,uv)},
    kug(k,x,y,z,r,c,sx,sy,sz,n){const g=new T.SphereGeometry(r,n||16,Math.round((n||16)*.7));g.scale(sx||1,sy||1,sz||1);g.translate(x,y,z);return o.add(k,g,c)},
    tor(k,x,y,z,r,t,c,rx,ry,n){const g=new T.TorusGeometry(r,t,8,n||24);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);return o.add(k,g,c)},
    /* flad form i xy, trukket ud i z */
    ud(k,pts,d,x,y,z,c,uv,ry){const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));let g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);g=g.index?g.toNonIndexed():g;if(uv)plan(g,uv);if(ry)g.rotateY(ry);g.translate(x,y,z);return o.add(k,g,c||'#ffffff')},
    S,til(gr,M,sk){const ud=[];for(const k in S){const g=T.mergeGeometries(S[k]);const m=new T.Mesh(g,M[k]);if(!M[k])throw Error('mangler materiale '+k);m.castShadow=sk!==0&&k!=='glas'&&k!=='glod'&&k!=='rude';m.receiveShadow=k!=='glod'&&k!=='rude';if(k==='glas')m.renderOrder=5;gr.add(m);ud.push(m);S[k]=null;delete S[k]}return ud}};
  return o}

const V={HUSE,MOLLE,ZONER,DAM,GRAN,KLOKKE,HULLER,STED,KOL,SEG,Saet,lamper:[],tage:[],anim:[],roeg:[],lysK:1};
let M;
function materialer(){const vc=true,std=(t,p,o)=>mat(Object.assign({map:TEX[t].map,normalMap:TEX[t].normalMap,roughnessMap:TEX[t].roughnessMap,roughness:1,vertexColors:vc},p),Object.assign({n:t},o));
  M={trae:std('trae'),roed:std('roed'),puds:std('puds'),mur:std('mur'),tag:std('tag'),halm:std('halm'),sten:std('sten'),fliser:std('fliser'),muld:std('muld'),
    sne:std('sne',{normalScale:new T.Vector2(.8,.8)}),
    ler:mat({vertexColors:vc,roughness:.72}),blank:mat({vertexColors:vc,roughness:.22,metalness:.05}),metal:mat({vertexColors:vc,roughness:.34,metalness:.75}),
    glas:mat({color:'#9fd0d8',transparent:true,opacity:.16,roughness:.05,metalness:.1,depthWrite:false,side:T.DoubleSide}),
    glod:laps(new T.MeshBasicMaterial({vertexColors:vc,color:new T.Color(2.6,2.6,2.6)}),{n:'gl'}),
    rude:laps(new T.MeshBasicMaterial({vertexColors:vc,color:new T.Color(1.5,1.5,1.5)}),{n:'ru'})};
  V.M=M;return M}
/* hvert hus har egne udgaver af de dele, der skal kunne tones væk */
function tone(){const o={};for(const k in M){if(k==='glas'){o[k]=M[k].clone();o[k].onBeforeCompile=M[k].onBeforeCompile;o[k].customProgramCacheKey=M[k].customProgramCacheKey;continue}const m=M[k].clone();m.onBeforeCompile=M[k].onBeforeCompile;const key=M[k].customProgramCacheKey;m.customProgramCacheKey=key;o[k]=m}return o}

const lampe=(x,z,r,c,s,o)=>V.lamper.push(Object.assign({x,z,r,c,s:s||1},o));
const ROED='#c8362f';

/* ---------- et hus ---------- */
const HV=2.7;
function hus(h,ind,gr){
  const {x0,x1,z0,z1}=h,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0,t=.34,gl=h.stil==='glas';
  const vm={binding:'puds',roed:'roed',mur:'mur',puds:'puds',glas:'ler'}[h.stil],vc={binding:'#f3e2c0',roed:'#ffffff',mur:'#ffffff',puds:'#dfeaf2',glas:'#dfe9e6'}[h.stil],tim={binding:'#4a2c22',roed:'#f1ead9',mur:'#5a4030',puds:'#4b6a86',glas:'#e9f0ea'}[h.stil];
  const ov=Saet();/* det der tones væk */
  /* gulv med mørkere kant */
  {const g=new T.PlaneGeometry(w,d,24,20);g.rotateX(-PI/2);g.translate(cx,.045,cz);const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=.48+.52*glat(0,1.5,Math.min(x-x0,x1-x,z-z0,z1-z));a[i*3]=h.gf[0]*k;a[i*3+1]=h.gf[1]*k;a[i*3+2]=h.gf[2]*k;g.attributes.uv.setXY(i,x*.25,z*.25)}g.setAttribute('color',new T.BufferAttribute(a,3));ind.add(h.gulv,g)}
  ind.kas('sten',cx,-.3,cz,w+.7,.33,d+.7,'#9a948e',null,.3);
  const stk=(S,k,a,b,c,y,hh,ns,col)=>{const l=b-a;if(l<.02)return;ns?S.kas(k,(a+b)/2,y,c,l,hh,t,col,null,.3):S.kas(k,c,y,(a+b)/2,t,hh,l,col,null,.3)};
  const side=(nm,a,b,c,ns)=>{const hul=((h.dore||{})[nm]||[]).slice().sort((p,q)=>p[0]-q[0]),lav=nm==='s',st=[];let q=a;for(const[m,br]of hul){st.push([q,m-br/2]);q=m+br/2}st.push([q,b]);
    for(const[a1,b1]of st){
      ns?kas(a1,c-t/2,b1,c+t/2):kas(c-t/2,a1,c+t/2,b1);if(!gl)ns?seg(a1,c,b1,c):seg(c,a1,c,b1);
      if(gl){stk(ind,'mur',a1,b1,c,0,.55,ns,'#cfc6bc');stk(ind,'ler',a1,b1,c,.55,.07,ns,tim);const S=lav?ov:ind,hh=HV-.3;const n=Math.max(1,Math.round((b1-a1)/1.15));for(let i=0;i<=n;i++){const e=lerp(a1,b1,i/n);ns?S.kas('ler',e,.6,c,.07,hh-.6,.1,tim):S.kas('ler',c,.6,e,.1,hh-.6,.07,tim)}ns?S.kas('ler',(a1+b1)/2,hh,c,b1-a1,.09,.13,tim):S.kas('ler',c,hh,(a1+b1)/2,.13,.09,b1-a1,tim);
        const g=new T.PlaneGeometry(b1-a1,hh-.62);if(!ns)g.rotateY(PI/2);ns?g.translate((a1+b1)/2,.6+(hh-.62)/2,c):g.translate(c,.6+(hh-.62)/2,(a1+b1)/2);S.add('glas',g,'#ffffff');continue}
      stk(ind,vm,a1,b1,c,0,lav?.95:HV,ns,vc);
      if(lav){stk(ind,'trae',a1,b1,c,.95,.06,ns,'#8a6a50');stk(ov,vm,a1,b1,c,1.01,HV-1.01,ns,vc)}
      /* fodpanel, sten nederst og tømmer */
      for(const s of[-1,1]){const S=ind;ns?S.kas('sten',(a1+b1)/2,0,c+s*(t/2+.02),b1-a1,.32,.06,'#8d8680'):S.kas('sten',c+s*(t/2+.02),0,(a1+b1)/2,.06,.32,b1-a1,'#8d8680')}
      if(h.stil==='binding'||h.stil==='roed'){const n=Math.max(1,Math.round((b1-a1)/1.9));for(let i=0;i<=n;i++){const e=clamp(lerp(a1,b1,i/n),a1+.09,b1-.09);for(const s of[-1,1]){const y1=lav?.95:HV,F=(S,y,hh)=>ns?S.kas('ler',e,y,c+s*(t/2+.025),.17,hh,.07,tim):S.kas('ler',c+s*(t/2+.025),y,e,.07,hh,.17,tim);F(ind,.32,y1-.32);if(lav)F(ov,.95,HV-.95)}}
        for(const s of[-1,1]){const F=(S,y)=>ns?S.kas('ler',(a1+b1)/2,y,c+s*(t/2+.02),b1-a1,.14,.06,tim):S.kas('ler',c+s*(t/2+.02),y,(a1+b1)/2,.06,.14,b1-a1,tim);F(lav?ov:ind,1.32);F(lav?ov:ind,HV-.16)}
        if(h.stil==='binding'&&ns&&lav){for(let i=0;i<n;i+=2){const a2=lerp(a1,b1,i/n),b2=lerp(a1,b1,(i+1)/n),L=Math.hypot(b2-a2,1.0);ov.kas('ler',(a2+b2)/2,1.9,c+t/2+.02,.12,L,.05,tim,{rz:Math.atan2(b2-a2,1.0)*(i%4?1:-1)},0).translate(0,-L/2*.5+.02,0)}}}
      /* vinduer i facaden */
      if(b1-a1>2.6){const n=Math.max(1,Math.floor((b1-a1)/3)),S=lav?ov:ind;for(let i=0;i<n;i++){const e=lerp(a1,b1,(i+.5)/n),W=1.05,Hh=1.05,y=1.18,z=c+(lav?1:(nm==='n'?-1:nm==='w'?-1:1))*(t/2+.03);
          const varm=h.id==='mejeri'?'#ffe0a0':'#ffc46a';
          if(ns){S.kas('ler',e,y-.09,z,W+.22,Hh+.18,.08,h.stil==='roed'?'#f1ead9':h.stil==='mur'?'#e9e2d2':'#f6f1e6');S.kas('rude',e,y,z+(lav?.045:-.045),W,Hh,.02,varm,null,0);const zz=z+(lav?.06:-.06);S.kas('ler',e,y,zz,.06,Hh,.03,'#f6f1e6');S.kas('ler',e,y+Hh*.55,zz,W,.05,.03,'#f6f1e6');S.kas('sne',e,y-.1,z+(lav?.12:-.12),W+.3,.09,.2,'#ffffff');
            for(const s of[-1,1])S.kas('trae',e+s*(W/2+.34),y-.06,z+(lav?.04:-.04),.42,Hh+.12,.05,h.stil==='binding'?'#5f8a6a':h.stil==='puds'?'#5b86aa':'#7a3a30')}
          else{S.kas('ler',z,y-.09,e,.08,Hh+.18,W+.22,'#f1ead9');S.kas('rude',z+Math.sign(z-c)*.045,y,e,.02,Hh,W,varm,null,0)}
          if(lav)V.lamper.push({x:e,z:c+1.3,r:3.4,c:[255,176,84],s:.55,frit:1})}}
    }
    /* dørkarm og lygte ved døren */
    for(const[m,br]of hul){for(const s of[-1,1]){const p=m+s*(br/2+.02);const S=ind;ns?S.kas('trae',p,0,c,.2,lav?1.05:HV,t+.14,'#7a5136'):S.kas('trae',c,0,p,t+.14,lav?1.05:HV,.2,'#7a5136');if(lav)ov.kas('trae',p,1.05,c,.2,HV-1.05,t+.14,'#7a5136')}
      const S=lav?ov:ind;ns?S.kas('trae',m,HV-.28,c,br+.4,.28,t+.14,'#7a5136'):S.kas('trae',c,HV-.28,m,t+.14,.28,br+.4,'#7a5136');
      /* fliser og måtte foran døren */
      const ud=nm==='s'||nm==='e'?1:-1;ns?ind.kas('halm',m,.05,c+ud*.95,br*.72,.05,.8,'#b98a52'):ind.kas('halm',c+ud*.95,.05,m,.8,.05,br*.72,'#b98a52');
      const lx=ns?m+br/2+.45:c+ud*.34,lz=ns?c+ud*.34:m-br/2-.42,Z=nm==='s'?ov:ind;lygteVaeg(Z,lx,1.95,lz);lampe(ns?m+br/2+.45:c+ud*.7,ns?c+ud*.7:m-br/2-.42,6.4,[255,180,92],1)}
  };
  side('n',x0,x1,z0,true);side('s',x0,x1,z1,true);side('w',z0,z1,x0,false);side('e',z0,z1,x1,false);
  /* hjørner */
  for(const[a,b]of[[x0,z0],[x1,z0],[x0,z1],[x1,z1]]){ind.kas(gl?'ler':vm==='puds'&&h.stil!=='puds'?'ler':vm,a,0,b,t+.12,b===z1?.98:HV,t+.12,gl?tim:h.stil==='binding'?tim:h.stil==='roed'?tim:vc);if(b===z1)ov.kas(gl||h.stil==='binding'||h.stil==='roed'?'ler':vm,a,.98,b,t+.12,HV-.98,t+.12,gl||h.stil==='binding'||h.stil==='roed'?tim:vc)}
  /* taget */
  const H=h.tag,u=.75,ry=Math.atan2(H,d/2),L=Math.hypot(H,d/2)+u;
  for(const s of[-1,1]){const g=new T.PlaneGeometry(w+1.2,L,gl?1:46,gl?1:16);const p=g.attributes.position,uv=g.attributes.uv,a=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),k=(y+L/2)/L;uv.setXY(i,x*.2,y*.2);if(!gl)p.setZ(i,Math.sin((x+cx)*2.1)*.018+Math.sin(x*.7+cx)*.05*Math.sin(k*PI)-.07*Math.sin(k*PI));const q=.72+.28*k;a[i*3]=q;a[i*3+1]=q;a[i*3+2]=q}
    g.setAttribute('color',new T.BufferAttribute(a,3));g.computeVertexNormals();g.translate(0,-L/2,0);g.rotateX(-PI/2+ry);if(s<0)g.rotateY(PI);g.translate(cx,HV+H,cz);ov.add(gl?'glas':'tag',g);
    if(!gl){/* sneen ligger tykt ved tagskægget, og istapper hænger ned */
      const ez=cz+s*(d/2+u*Math.cos(ry)),ey=HV+H-L*Math.sin(ry);const e=new T.CylinderGeometry(.17,.17,w+1.2,8,24);e.rotateZ(PI/2);const ep=e.attributes.position;for(let i=0;i<ep.count;i++){const x=ep.getX(i);ep.setY(i,ep.getY(i)*(.8+.35*Math.sin(x*1.7+cx)+.2*Math.sin(x*4.1)))}e.computeVertexNormals();e.translate(cx,ey+.02,ez);ov.add('sne',e,'#ffffff',.2);
      const r=RNG(Math.round(cx*7+cz+s*3));if(s>0)for(let i=0;i<w*2.6;i++){const l=.12+r()*r()*.62;ov.cyl('blank',cx+(r()-.5)*(w+1),ey-l-.06,ez+.03,.035,.002,l,'#cfe6f6',5)}}
    else for(let i=0;i<=11;i++){const x=lerp(x0-.4,x1+.4,i/11);const q=new T.BoxGeometry(.08,L-.3,.09);q.translate(0,-L/2+.15,0);q.rotateX(-PI/2+ry);if(s<0)q.rotateY(PI);q.translate(x,HV+H-.02,cz);ov.add('ler',q,tim)}}
  ov.kas(gl?'ler':'sne',cx,HV+H-.08,cz,w+1.2,.2,.42,gl?tim:'#ffffff');
  /* gavle */
  for(const s of[-1,1]){const x=s<0?x0:x1;if(gl)ov.ud('glas',[[-d/2,0],[d/2,0],[0,H]],.04,x,HV-.05,cz,'#ffffff',0,PI/2);else{ov.ud(vm,[[-d/2,0],[d/2,0],[0,H-.08]],t,x,HV,cz,vc,.3,PI/2);for(const q of[-1,1]){const l=Math.hypot(d/2,H)+.7;const g=new T.BoxGeometry(.12,l,.26);g.translate(0,-l/2,0);g.rotateX(q*(PI/2-ry));g.translate(x+s*.52,HV+H+.03,cz);ov.add('ler',g,h.stil==='puds'?'#4b6a86':'#efe7d4')}
      if(h.stil!=='roed'){const g=new T.CircleGeometry(.42,20);g.rotateY(s*PI/2);g.translate(x+s*(t/2+.04),HV+H*.36,cz);ov.add('rude',g,'#ffc46a')}}}
  /* skorsten */
  if(h.stil!=='roed'&&!gl){const kx=cx+w*(h.id==='stue'?-.26:.24),kz=cz-1.1,y=HV+H-1.5;ov.kas('mur',kx,y,kz,.95,2.4,.85,'#ffffff',null,.4);ov.kas('sten',kx,y+2.35,kz,1.15,.18,1.05,'#8a837c');ov.kas('sne',kx,y+2.5,kz,1.05,.14,.95,'#ffffff');V.roeg.push({x:kx,y:y+2.75,z:kz,hus:h})}
  if(h.stil==='roed'){/* hvidt ladekryds og løfteluge */
    const y=HV+.2;ov.kas('roed',cx,y,cz+d/2-.2,2.4,2.1,.5,'#e6dada',null,.3);ov.kas('ler',cx,y,cz+d/2+.09,2.5,.13,.05,tim);ov.kas('ler',cx,y+1.98,cz+d/2+.09,2.6,.13,.05,tim);for(const s of[-1,1]){ov.kas('ler',cx+s*1.18,y,cz+d/2+.09,.13,2,.05,tim);ov.kas('ler',cx,y+.05,cz+d/2+.09,.12,2.95,.04,tim,{rz:s*.86},0).translate(s*1.1,0,0)}
    ov.kas('sne',cx,y+2.1,cz+d/2-.1,3,.2,1,'#ffffff');ov.kas('trae',cx,y+2.6,cz+d/2+.5,.18,.18,1.6,'#6b4a34')}
  const g=new T.Group(),mt=tone();const ms=ov.til(g,mt);gr.add(g);V.tage.push({h,g,ms,mt,a:1})
}
function lygteVaeg(S,x,y,z){S.kas('metal',x,y+.34,z,.05,.05,.26,'#2a2620');S.cyl('metal',x,y+.24,z,.05,.17,.12,'#2a2620',8);S.cyl('glod',x,y,z,.1,.12,.24,'#ffb45a',8);S.cyl('metal',x,y-.05,z,.15,.13,.06,'#2a2620',8)}

/* ---------- møllen ---------- */
function moelle(ind,gr){const {x,z,r,n}=MOLLE,ov=Saet(),pt=i=>[x+Math.cos((i+.5)/n*TAU)*r,z+Math.sin((i+.5)/n*TAU)*r];
  {const g=new T.CircleGeometry(r+.3,40);g.rotateX(-PI/2);g.translate(x,.05,z);const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=Math.hypot(p.getX(i)-x,p.getZ(i)-z)>r-.2?.5:1;a[i*3]=a[i*3+1]=a[i*3+2]=k;g.attributes.uv.setXY(i,p.getX(i)*.25,p.getZ(i)*.25)}g.setAttribute('color',new T.BufferAttribute(a,3));ind.add('trae',g);ind.cyl('sten',x,-.3,z,r+.5,r+.55,.33,'#8d8680',n*2)}
  for(let i=0;i<n;i++){const A=pt(i),B=pt((i+1)%n),mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,l=Math.hypot(B[0]-A[0],B[1]-A[1])+.12,ry=-Math.atan2(B[1]-A[1],B[0]-A[0]),dor=MOLLE.dore.includes(i),syd=mz>z+.6;
    if(!dor){seg(A[0],A[1],B[0],B[1]);for(let k=0;k<=7;k++)cir(lerp(A[0],B[0],k/7),lerp(A[1],B[1],k/7),.24)}else{for(const P of[A,B]){cir(P[0],P[1],.2);ind.kas('trae',P[0],0,P[1],.26,HV,.26,'#7a5136',{ry})}lygteVaeg(ind,A[0]+(A[0]-x)*.08,1.9,A[1]+(A[1]-z)*.08);lampe(mx+(mx-x)*.3,mz+(mz-z)*.3,6,[255,180,92],1)}
    const lo=dor?0:syd?.95:HV;if(lo){ind.kas('puds',mx,0,mz,l,lo,.34,'#efe6d6',{ry},.3);ind.kas('sten',mx,0,mz,l+.05,.34,.46,'#8d8680',{ry})}
    if(syd&&!dor)ov.kas('puds',mx,.95,mz,l,HV-.95,.34,'#efe6d6',{ry},.3);if(dor)ind.kas('trae',mx,HV-.3,mz,l,.3,.44,'#7a5136',{ry});
    /* overdelen smalner ind */
    const g=new T.BufferGeometry(),y0=HV,y1=7.6,k0=1.03,k1=.62,q=(P,k)=>[x+(P[0]-x)*k,z+(P[1]-z)*k],a=q(A,k0),b=q(B,k0),c=q(A,k1),d=q(B,k1);
    g.setAttribute('position',new T.BufferAttribute(new Float32Array([a[0],y0,a[1],c[0],y1,c[1],b[0],y0,b[1],b[0],y0,b[1],c[0],y1,c[1],d[0],y1,d[1]]),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,.12,1.3,.75,0,.75,0,.12,1.3,.63,1.3]),2));g.computeVertexNormals();ov.add('trae',g,'#8a5a44');
    if(syd&&i%2===0){const w=[x+(mx-x)*.86,z+(mz-z)*.86];ov.kas('ler',w[0],4.4,w[1],.95,1.15,.3,'#f1ead9',{ry});ov.kas('rude',w[0]+(mx-x)*.045,4.52,w[1]+(mz-z)*.045,.7,.9,.25,'#ffc46a',{ry},0)}}
  /* omgang, hat og aksel */
  ov.add('trae',(()=>{const g=new T.RingGeometry(r*1.0,r*1.32,n*2);g.rotateX(-PI/2);g.translate(x,HV+.42,z);return g})(),'#a07a5c',.3);ov.tor('sne',x,HV+.5,z,r*1.26,.1,'#ffffff',PI/2,0,40);
  for(let i=0;i<n*2;i++){const a=i/n/2*TAU;ov.kas('ler',x+Math.cos(a)*r*1.28,HV+.4,z+Math.sin(a)*r*1.28,.09,.75,.09,'#efe7d4')}ov.tor('ler',x,HV+1.14,z,r*1.28,.05,'#efe7d4',PI/2,0,40);
  {const g=new T.SphereGeometry(r*.68,20,10,0,TAU,0,PI/2);g.scale(1,.95,1);g.translate(x,7.55,z);ov.add('tag',g,'#ffffff');ov.tor('sne',x,7.6,z,r*.67,.14,'#ffffff',PI/2,0,30);ov.kug('metal',x,11,z,.2,'#c9a24a')}
  const g=new T.Group(),mt=tone(),ms=ov.til(g,mt);
  const vin=Saet();vin.cyl('trae',0,0,-1.8,.2,.24,2.2,'#6b4a34',10,{rx:PI/2});vin.kug('metal',0,0,.5,.34,'#c8362f');
  for(let k=0;k<4;k++){const a=k*PI/2;const L=(g)=>{g.rotateZ(a);return g};const add=(m,X,Y,w,h,c,d)=>{const q=new T.BoxGeometry(w,h,d||.09);q.translate(X,Y,.42);vin.add(m,L(q),c)};add('trae',0,2.9,.17,5.8,'#7a5136',.16);for(let i=0;i<9;i++)add('ler',.55,1.15+i*.56,1.15,.06,'#d9cbb0');add('ler',1.12,3.4,.06,4.7,'#d9cbb0');const s=new T.PlaneGeometry(1.0,4.4,4,10);const sp=s.attributes.position;for(let i=0;i<sp.count;i++)sp.setZ(i,Math.sin((sp.getX(i)+.5)*PI)*.12);s.computeVertexNormals();s.translate(.58,3.4,.36);vin.add('sejl',L(s),k%2?'#c8362f':'#f4ead6')}
  const vg=new T.Group();mt.sejl=M.ler.clone();mt.sejl.onBeforeCompile=M.ler.onBeforeCompile;mt.sejl.customProgramCacheKey=()=>'fhsejl';mt.sejl.side=T.DoubleSide;const vm=vin.til(vg,mt);vg.position.set(x,8.1,z+r*.68+.9);vg.rotation.x=-.1;g.add(vg);V.anim.push((t,dt)=>{vg.rotation.z-=dt*(.32+.1*Math.sin(t*.2))});
  gr.add(g);V.tage.push({h:{id:'molle',x0:x-r,x1:x+r,z0:z-r,z1:z+r,hoj:9,navn:'Møllen'},g,ms:[...ms,...vm],mt,a:1});
  /* kværnen */
  ind.cyl('sten',x,.05,z+.9,1.35,1.45,.6,'#b8b0a6',28,null,.3);ind.tor('metal',x,.6,z+.9,1.3,.05,'#4a4038',PI/2);cir(x,z+.9,1.4);
  const kv=new T.Group(),K=Saet();K.cyl('sten',0,0,0,1.12,1.12,.34,'#d8d0c4',28,null,.4);for(let i=0;i<8;i++)K.kas('ler',Math.cos(i/8*TAU)*.6,.34,Math.sin(i/8*TAU)*.6,.8,.012,.05,'#8a8278',{ry:-i/8*TAU});K.cyl('trae',0,0,0,.14,.14,3.4,'#6b4a34',10);K.til(kv,M);kv.position.set(x,.68,z+.9);gr.add(kv);V.kvaern=kv;V.anim.push((t,dt)=>{kv.rotation.y+=dt*.6});
  saek(ind,x-2.9,z+.6);saek(ind,x-2.6,z+1.7,.9);saek(ind,x-3.1,z-.5,.85);saek(ind,x+2.6,z+2.2);cir(x-2.8,z+.9,.9);cir(x+2.6,z+2.2,.6);lampe(x,z-.6,6.5,[255,186,96],1.15,{inde:1});haengeLampe(ind,x+1.6,z-1.6)
}
/* ---------- små ting ---------- */
const saek=(S,x,z,s)=>{s=s||1;const g=new T.SphereGeometry(.46*s,14,10);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.2*s){const k=1-(y-.2*s)/(.3*s)*.75;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);p.setY(i,y*1.35)}else if(y<-.25*s)p.setY(i,-.25*s)}g.computeVertexNormals();g.translate(x,.3*s,z);S.add('ler',g,'#c9ab7c');S.tor('ler',x,.62*s,z,.16*s,.045,'#8a5a34',PI/2)};
const toende=(S,x,z,c,s)=>{s=s||1;const g=new T.LatheGeometry([[0,0],[.36,0],[.44,.3],[.46,.5],[.44,.72],[.36,1],[0,1]].map(p=>new T.Vector2(p[0]*s,p[1]*s)),18);g.translate(x,.04,z);S.add('trae',g,c||'#a87850');for(const y of[.14,.5,.86])S.tor('metal',x,.04+y*s,z,(y===.5?.465:.415)*s,.022,'#4a4540',PI/2);cir(x,z,.46*s)};
const balle=(S,x,y,z,ry,s)=>{s=s||1;S.kas('halm',x,y,z,1.5*s,.68*s,.8*s,'#ffe2a0',{ry},.6);for(const q of[-.42,.42]){const g=new T.BoxGeometry(.05,.7*s,.83*s);g.translate(q*s,.34*s,0);g.rotateY(ry||0);g.translate(x,y+.0,z);S.add('ler',g,'#a63a2c')}};
const bord=(S,x,z,w,d,c,h)=>{h=h||.82;S.kas('trae',x,h,z,w,.1,d,c||'#b98a62');for(const a of[-1,1])for(const b of[-1,1])S.kas('trae',x+a*(w/2-.12),0,z+b*(d/2-.12),.12,h,.12,c||'#8a6246');kas(x-w/2,z-d/2,x+w/2,z+d/2)};
const kande=(S,x,z,s)=>{s=s||1;const g=new T.LatheGeometry([[0,0],[.27,0],[.29,.05],[.29,.55],[.17,.74],[.15,.86],[.2,.92],[.2,.96],[0,.98]].map(p=>new T.Vector2(p[0]*s,p[1]*s)),18);g.translate(x,.05,z);S.add('metal',g,'#c4ccd4');cir(x,z,.3*s)};
const haengeLampe=(S,x,z,y)=>{y=y||2.25;S.cyl('metal',x,y+.3,z,.012,.012,1.2,'#1a1612',5);S.cyl('metal',x,y+.12,z,.06,.3,.2,'#2f5d4a',14);S.kug('glod',x,y+.08,z,.12,'#ffd08a')};
const lygtepael=(S,x,z)=>{S.cyl('trae',x,0,z,.08,.11,2.5,'#6b4a34',8);S.kas('trae',x+.24,2.36,z,.62,.08,.08,'#6b4a34');S.cyl('sne',x,2.48,z,.12,.14,.08,'#ffffff',8);S.cyl('metal',x+.46,2.28,z,.02,.02,.1,'#2a2620',5);S.cyl('metal',x+.46,2.14,z,.05,.2,.14,'#2a2620',8);S.cyl('glod',x+.46,1.86,z,.12,.14,.28,'#ffae52',8);S.cyl('metal',x+.46,1.8,z,.17,.15,.06,'#2a2620',8);cir(x,z,.16);lampe(x+.46,z,7.4,[255,176,88],1.15)};
const hegn=(S,ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/1.7)),ry=-Math.atan2(bz-az,bx-ax);for(let i=0;i<=n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n);S.kas('trae',x,0,z,.16,1.05,.16,'#9a7a62',{ry});S.kug('sne',x,1.06,z,.13,'#ffffff',1,.7,1,8)}for(const y of[.38,.76]){S.kas('trae',(ax+bx)/2,y,(az+bz)/2,l,.13,.06,'#9a7a62',{ry});S.kas('sne',(ax+bx)/2,y+.12,(az+bz)/2,l,.05,.1,'#ffffff',{ry})}
  const m=Math.ceil(l/.5);for(let i=0;i<=m;i++)cir(lerp(ax,bx,i/m),lerp(az,bz,i/m),.26)};

function indbo(S,gr){
  /* STUEHUSET: ovn, bord, seng med dyne, gulvtæppe, juleneg */
  {S.kas('mur',-6,0,-26.25,2.4,1.25,1.1,'#ffffff',null,.4);S.kas('sten',-6,1.25,-26.25,2.6,.12,1.25,'#a09890');S.kas('mur',-6,1.37,-26.5,1.5,1.33,.6,'#ffffff',null,.4);S.kas('metal',-6,.3,-25.68,1.05,.62,.06,'#2a2622');S.kas('glod',-6,.38,-25.65,.8,.42,.05,'#ff7a2a',null,0);S.cyl('metal',-5.4,1.37,-26.05,.26,.22,.32,'#b8623a',16);S.cyl('metal',-6.7,1.37,-26.05,.2,.2,.24,'#4a4a52',14);kas(-7.3,-27,-4.7,-25.6);lampe(-6,-25,6,[255,132,48],1.15,{inde:1,ild:1});
   bord(S,1,-21.5,3.2,1.7,'#c79a6c');S.kas('ler',1,.92,-21.5,1.1,.02,1.72,ROED);for(const x of[.1,1.9]){S.cyl('blank',x,.93,-21.5,.24,.18,.05,'#f4ead6',18);S.kug('ler',x,.99,-21.5,.12,'#c98a48',1,.7,1,10)}S.cyl('blank',1,.93,-21.6,.09,.12,.12,'#c9a24a',10);S.cyl('ler',1,1.04,-21.6,.035,.035,.26,'#f8f2e2',8);S.kug('glod',1,1.34,-21.6,.045,'#ffc46a',1,1.8,1,8);lampe(1,-21.5,5.5,[255,184,92],1,{inde:1});haengeLampe(S,-1.6,-24.4);
   for(const[x,z,r]of[[-1.2,-21.5,PI/2],[3.2,-21.5,-PI/2]]){S.kas('trae',x,.42,z,.5,.07,.5,'#a67850');for(const a of[-1,1])for(const b of[-1,1])S.kas('trae',x+a*.2,0,z+b*.2,.06,.42,.06,'#8a6246');S.kas('trae',x-Math.sin(r)*.24,.48,z,.06,.62,.5,'#a67850')}
   {const g=new T.CircleGeometry(2.6,40);g.scale(1,.72,1);g.rotateX(-PI/2);g.translate(1,.06,-21.5);S.add('ler',g,'#7a2c2a');for(const[r,c]of[[2.35,'#f4ead6'],[1.9,'#2f5d4a'],[1.45,'#f4ead6']]){const q=new T.RingGeometry(r-.12,r,48);q.scale(1,.72,1);q.rotateX(-PI/2);q.translate(1,.066,-21.5);S.add('ler',q,c)}}
   S.kas('trae',5.6,.05,-25.9,1.7,.5,.9,'#a67850');S.kas('ler',5.6,.55,-25.9,1.6,.18,.85,'#3d6a86');for(const[x,c]of[[5.1,ROED],[5.5,'#f0b83c'],[5.95,'#2f8a6a'],[6.25,'#f4ead6']]){S.kug('ler',x,.86,-25.7,.17,c,1,1,1,12)}S.cyl('metal',5.7,1,-25.75,.015,.015,.6,'#d9dde2',5,{rz:1});kas(4.7,-26.5,6.5,-25.4);lampe(6.6,-25.2,4.6,[255,176,88],.9,{inde:1});haengeLampe(S,7.2,-25.6);
   S.kas('trae',-8.6,0,-20,1.2,2.1,2.2,'#7a5a48');S.kas('ler',-7.98,.2,-20.5,.04,1.7,.9,'#5f8a6a');S.kas('ler',-7.98,.2,-19.5,.04,1.7,.9,'#5f8a6a');kas(-9.3,-21.1,-8,-18.9);
   S.kas('trae',8.4,.1,-19.6,1.5,.4,2.6,'#8a6246');S.kas('ler',8.4,.5,-19.4,1.4,.26,2.2,'#e8dcc4');S.kas('ler',8.4,.6,-19.1,1.46,.22,1.6,'#3f5f92');S.kug('ler',8.4,.86,-20.5,.45,'#f7f2e6',1.1,.4,.6);kas(7.6,-21,9.4,-18.2);
   for(let i=0;i<5;i++)S.cyl('ler',-3.6+i*.32,1.7,-26.72,.09,.12,.22,['#f0b83c',ROED,'#2f8a6a','#3f5f92','#f4ead6'][i],10);S.kas('trae',-2.95,1.62,-26.7,1.9,.07,.35,'#8a6246')}
  /* LADEN: halmballer, loft, traktor med nisselys, spær */
  {const B=[[-30.8,-14.4,0],[-30.8,-13.5,0],[-31.9,-11,PI/2],[-31.0,-11,PI/2],[-22,-17.7,0],[-26.6,-17.9,0],[-26.6,-17,.05]];for(const[x,z,r]of B){balle(S,x,.05,z,r);}balle(S,-30.8,.73,-13.95,.08);balle(S,-26.6,.73,-17.45,.1);balle(S,-31.5,.73,-11,PI/2+.1);kas(-31.6,-14.9,-30,-13);kas(-32.7,-11.8,-30.5,-10.2);kas(-22.8,-18.2,-21.2,-17.2);kas(-27.4,-18.4,-25.8,-16.5);seg(-31.6,-14.9,-30,-14.9);seg(-30,-14.9,-30,-13);seg(-30,-13,-31.6,-13);
   traktor(S,-23.4,-9.4,.35);
   S.kas('trae',-29.5,0,-7.6,.09,2.1,.09,'#a67850',{rz:.12});S.kas('trae',-29.0,0,-7.6,.09,2.1,.09,'#a67850',{rz:.12});for(let i=0;i<6;i++)S.kas('trae',-29.3-i*.04,.3+i*.32,-7.6,.52,.05,.05,'#a67850');
   haengeLampe(S,-25.8,-12.4);lampe(-25.8,-12.4,7.4,[255,176,88],1.2,{inde:1});haengeLampe(S,-29,-16.5);lampe(-29,-16.5,4.6,[255,176,88],.75,{inde:1});toende(S,-19.6,-17.9,'#8a6246');saek(S,-20.8,-15.4);cir(-20.8,-15.4,.5)}
  /* RUGERIET: redekasser, varmelamper, kyllingegård, brændeovn */
  {for(let i=0;i<4;i++){const x=19.8+i*1.25;if(i===0)continue;S.kas('trae',x,.35,-25.35,1.15,.1,.95,'#a67850');for(const s of[-1,1])S.kas('trae',x+s*.55,.0,-25.35,.08,1.2,.95,'#8a6246');S.kas('trae',x,1.2,-25.35,1.2,.08,1,'#a67850');S.kas('halm',x,.45,-25.35,1.02,.2,.85,'#ffe6a8',null,.6);for(let k=0;k<3;k++)S.kug('blank',x-.2+k*.2,.72,-25.2-(k%2)*.16,.11,k%2?'#f2d3b0':'#fbf6ea',.85,1.15,.85,12)}kas(20.5,-26,24.2,-24.8);
   S.cyl('metal',25.4,.05,-25.2,.55,.6,1.15,'#2e2a28',16);S.kas('glod',25.4,.4,-24.64,.5,.38,.06,'#ff7a2a',null,0);S.cyl('metal',25.4,1.2,-25.2,.13,.13,1.6,'#2e2a28',10);cir(25.4,-25.2,.68);lampe(25.4,-24.2,5.4,[255,120,42],1.1,{inde:1,ild:1,varme:1});
   for(const[ax,az,bx,bz]of[[27.6,-24.6,27.6,-21.6],[27.6,-24.6,30.6,-24.6],[27.6,-21.6,30.6,-21.6]]){S.kas('trae',(ax+bx)/2,.05,(az+bz)/2,Math.abs(bx-ax)+.08,.42,Math.abs(bz-az)+.08,'#b98a62')}kas(27.5,-24.7,30.8,-21.5);const r=RNG(3);for(let i=0;i<9;i++){const x=28.1+r()*2.1,z=-24.1+r()*2;S.kug('ler',x,.2,z,.14,'#ffd84a',1,1,1.1,10);S.kug('ler',x+.03,.37,z+.09,.09,'#ffe06a',1,1,1,8);S.cyl('ler',x+.03,.35,z+.17,.001,.03,.06,'#ff8a2a',5,{rx:PI/2})}
   for(const x of[28.3,29.9]){S.cyl('metal',x,1.35,-23.1,.05,.34,.24,ROED,16);S.cyl('metal',x,1.55,-23.1,.012,.012,1.6,'#1a1612',5);S.kug('glod',x,1.36,-23.1,.15,'#ff5a30',1,.7,1);}lampe(29.1,-23,5.2,[255,74,40],1.4,{inde:1,varme:1});
   S.kas('trae',29.9,0,-20.4,.5,1.3,.9,'#8a6246');S.kas('metal',29.62,.7,-20.4,.05,.45,.6,'#c4ccd4');S.kug('glod',29.58,1.05,-20.6,.05,'#5aff8a');S.kug('glod',29.58,1.05,-20.2,.05,'#ff5a4a');kas(29.6,-20.9,31,-19.9);haengeLampe(S,21.5,-19.5);lampe(21.5,-19.5,6,[255,176,88],1,{inde:1});saek(S,19.2,-17.2);saek(S,19.3,-18.2,.85);cir(19.2,-17.6,.7)}
  /* DRIVHUSET: højbede, tomater, græskar og lilla vækstlys */
  {const r=RNG(8);for(const[x,z,w,d]of[[26.4,-5.6,9.6,1.7],[25,1.7,3.6,1.7],[31.7,-1.2,1.5,5]]){S.kas('trae',x,.05,z,w,.55,d,'#a67850');const g=new T.BoxGeometry(w-.16,.1,d-.16);g.translate(x,.6,z);S.add('muld',g,'#ffffff',.4);kas(x-w/2,z-d/2,x+w/2,z+d/2);
     const n=Math.round(w*d*1.5);for(let i=0;i<n;i++){const px=x+(r()-.5)*(w-.5),pz=z+(r()-.5)*(d-.5),t=i%3;if(t===0){const h=.8+r()*.5;S.cyl('ler',px,.6,pz,.02,.03,h,'#5a8a3a',5);for(let k=0;k<7;k++){const a=r()*TAU,y=.75+r()*h*.8;blad(S,px,y,pz,a,.28,'#4f9a3c')}for(let k=0;k<3;k++)S.kug('blank',px+(r()-.5)*.3,.8+r()*h*.7,pz+.12+(r())*.1,.075,r()<.7?'#e0392c':'#f0a03a',1,1,1,8)}else if(t===1){for(let k=0;k<9;k++)blad(S,px,.66,pz,k/9*TAU+r(),.3,k%2?'#8fd05a':'#6ab84a',.7)}else{S.kug('ler',px,.76,pz,.2,'#f08a24',1.15,.8,1.15,12);S.cyl('ler',px,.88,pz,.02,.035,.12,'#4f7a2c',5);for(let k=0;k<4;k++)blad(S,px,.7,pz,k*1.6+r(),.32,'#3f8a3c',.3)}}}
   for(const x of[23.6,28,31.4]){S.kas('metal',x,2.18,-3.9,2.2,.08,.22,'#d9dde2');S.kas('glod',x,2.14,-3.9,2,.04,.14,'#ff6ae0',null,0);S.cyl('metal',x,2.25,-3.9,.012,.012,.8,'#d9dde2',5)}lampe(24,-3.6,7,[230,80,255],.95,{inde:1,gl:1});lampe(29.6,-3.2,7,[255,86,220],.95,{inde:1,gl:1});lampe(26,1,5,[255,190,110],.7,{inde:1,gl:1});
   S.cyl('metal',21.3,.05,2.4,.32,.26,.5,'#5b86aa',16);S.cyl('metal',21.62,.3,2.4,.03,.05,.5,'#5b86aa',6,{rz:-.9});cir(21.3,2.4,.4);toende(S,22.4,2.7,'#8a6246',.9)}
  /* MEJERIET: kar, junger, oste på hylder */
  {S.cyl('metal',20,.05,15.6,1.15,1.15,1.0,'#c98a5a',28);S.cyl('blank',20,1.0,15.6,1.04,1.04,.03,'#fbf6ea',28);S.tor('metal',20,1.05,15.6,1.13,.07,'#e0a070',PI/2);cir(20,15.6,1.25);
   for(let i=0;i<5;i++)kande(S,21.3+i*.78,23.2);S.kas('trae',28.9,0,20,.12,2.2,5,'#8a6246');for(const y of[.3,.95,1.6]){S.kas('trae',29.3,y,20,.9,.08,5,'#a67850');for(let i=0;i<5;i++)S.cyl('ler',29.3,y+.08,18.1+i*.95,.34,.34,.26,i%2?'#f0c04a':ROED,20)}kas(28.8,17.4,30,22.6);
   bord(S,25.8,18.6,2.4,1.1,'#e6ddcc');S.cyl('ler',25.3,.92,18.6,.3,.3,.24,'#f0c04a',20);{const g=new T.CylinderGeometry(.34,.34,.26,20,1,false,0,5);g.translate(26.3,1.05,18.6);S.add('ler',g,'#f3cf62')}kande(S,18.4,22.6);kande(S,18.4,21.8,.85);
   for(const[x,z]of[[21,19],[26.5,21.6],[25.4,15.4]]){haengeLampe(S,x,z);lampe(x,z,6,[255,226,170],1,{inde:1})}}
  /* VÆRKSTEDET: arbejdsbænk, tavle med værktøj, generator, slæde */
  {bord(S,-26,23.1,6,1.1,'#a67850',.95);S.kas('trae',-26,1.2,23.75,5.4,1.2,.05,'#8a6246');for(let i=0;i<9;i++){const x=-28.3+i*.56,y=1.4;if(i%3===0){S.kas('trae',x,y,23.68,.05,.5,.04,'#c79a6c');S.kas('metal',x,y+.48,23.68,.26,.12,.08,'#5a6068')}else if(i%3===1){S.kas('metal',x,y,23.68,.05,.62,.03,'#9aa4ae');S.tor('metal',x,y+.68,23.68,.08,.025,'#9aa4ae')}else{S.kas('metal',x,y+.1,23.68,.16,.5,.02,'#c4ccd4');S.kas('trae',x,y-.06,23.68,.12,.18,.05,ROED)}}
   for(const[x,r,c]of[[-27.5,.3,'#c9a24a'],[-26.8,.2,'#b8623a'],[-24.6,.36,'#9aa4ae']]){tandhjul(S,x,1.05,22.9,r,c)}S.kas('metal',-23.4,1.05,23.0,.5,.3,.3,'#3d6a86');lampe(-26,22.2,6.4,[255,196,116],1.1,{inde:1});haengeLampe(S,-26,21.9);
   S.kas('metal',-31.2,.1,17.6,1,.9,1.8,'#2f5d4a');S.cyl('metal',-31.2,1,17.1,.2,.2,.4,'#c4ccd4',12);S.kas('metal',-30.68,.35,18.1,.04,.4,.5,'#c4ccd4');S.kug('glod',-30.65,.66,17.2,.06,'#5aff8a');S.tor('metal',-30.62,.55,17.55,.18,.03,'#1a1612',0,PI/2);kas(-31.8,16.6,-30.6,18.6);
   {/* slæde under bygning */const x=-22.6,z=14.6;for(const s of[-1,1]){S.kas('trae',x,.12,z+s*.42,2.2,.08,.09,ROED);S.kas('trae',x+1.15,.2,z+s*.42,.4,.08,.09,ROED,{rz:.9});for(const q of[-.7,.2,.8])S.kas('trae',x+q,.18,z+s*.42,.07,.28,.07,'#c79a6c')}for(let i=0;i<4;i++)S.kas('trae',x,.46,z-.42+i*.28,2,.06,.22,'#d9ac78');kas(x-1.1,z-.55,x+1.3,z+.55)}
   haengeLampe(S,-22.5,16);lampe(-22.5,16,5.4,[255,176,88],.9,{inde:1});for(let i=0;i<9;i++)S.cyl('trae',-31.1+(i%3)*.34+(i>5?.17:0),.08+Math.floor(i/3)*.27,13.2,.15,.15,1.2,'#b08a64',10,{rx:PI/2});kas(-31.5,12.6,-30,14.5);toende(S,-19.6,21,'#6b7a86')}
}
const blad=(S,x,y,z,a,l,c,op)=>{const g=new T.BufferGeometry(),w=l*.38,cx=Math.cos(a),cz=Math.sin(a),h=(op==null?.15:op)*l;const P=(k,s,yy)=>[x+cx*l*k-cz*w*s,y+yy,z+cz*l*k+cx*w*s];const p=[P(0,0,0),P(.5,1,h),P(.5,0,h*.75),P(0,0,0),P(.5,0,h*.75),P(.5,-1,h),P(.5,1,h),P(1,0,h*.5),P(.5,0,h*.75),P(.5,0,h*.75),P(1,0,h*.5),P(.5,-1,h)];g.setAttribute('position',new T.BufferAttribute(new Float32Array(p.flat()),3));g.computeVertexNormals();S.add('blad',g,c)};
const tandhjul=(S,x,y,z,r,c)=>{const pts=[],n=10;for(let i=0;i<n*4;i++){const a=i/n/4*TAU,q=(i%4<2)?r:r*.78;pts.push([Math.cos(a)*q,Math.sin(a)*q])}const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false});g.rotateX(-PI/2);g.translate(x,y,z);S.add('metal',g,c);S.cyl('metal',x,y+.1,z,.05,.05,.06,'#2a2620',8)};
function traktor(S,x,z,ry){const Q=Saet(),R='#a8322a';Q.kas('blank',.75,.62,0,1.7,.62,.72,R);Q.kas('blank',1.62,.68,0,.08,.5,.66,'#d9d0c0');Q.cyl('metal',.9,1.24,.2,.05,.05,.8,'#3a3632',8);Q.kas('blank',-.55,.55,0,1.1,.5,.95,R);Q.kas('ler',-.55,1.05,0,.6,.14,.6,'#4a3428');Q.kas('ler',-.85,1.05,0,.12,.55,.6,'#4a3428');Q.tor('metal',.1,1.35,0,.24,.03,'#2a2620',PI/2.6,PI/2);
  for(const s of[-1,1]){Q.tor('ler',-.6,.8,s*.78,.62,.2,'#1e1c1c');Q.cyl('blank',-.6,.8,s*.78-.1,.46,.46,.2,'#e0b43c',18,{rx:PI/2});Q.tor('ler',1.35,.42,s*.56,.28,.13,'#1e1c1c');Q.cyl('blank',1.35,.42,s*.56-.07,.2,.2,.14,'#e0b43c',14,{rx:PI/2});Q.kas('blank',-.6,1.42,s*.78,1.2,.06,.36,R)}
  for(const k in Q.S)for(const g of Q.S[k]){g.rotateY(ry);g.translate(x,.02,z);(S.S[k]=S.S[k]||[]).push(g)}for(let i=-1;i<=3;i++)cir(x+Math.cos(ry)*i*.55,z-Math.sin(ry)*i*.55,.85)}

/* ---------- udenfor ---------- */
function gran(n,h,r0,seed,M0,RK,SN){M0=M0||18;RK=RK||3;SN=SN||0;const S=Saet(),r=RNG(seed);S.cyl('trae',0,0,0,r0*.1,r0*.16,h*.22,'#5a4032',8);for(let l=0;l<n;l++){const k=l/n,y=h*(.12+k*.68),R=r0*(1-k*.8),H=h*.34*(1-k*.32),m=M0,g=new T.ConeGeometry(R,H,m,RK,true);g.translate(0,H/2,0);const p=g.attributes.position;const f=[...Array(m+1)].map((_,i)=>.78+.4*r()*(i%2?1:.5));f[m]=f[0];
    for(let i=0;i<p.count;i++){const c=i%(m+1),rw=Math.floor(i/(m+1))/RK,q=lerp(1,f[c],rw);p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q);p.setY(i,p.getY(i)-(rw*rw)*R*.22*(f[c]))}g.rotateY(l*1.1);g.translate(0,y,0);const G2=g.toNonIndexed();G2.computeVertexNormals();const q=G2.attributes.position,a=new Float32Array(q.count*3);for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),yy=q.getY(i),d=Math.hypot(x,z)/R,sn=glat(.70+SN,1.06+SN,d+(Math.sin(x*7+l)+Math.cos(z*6.3+l*2))*.17+(k>.7?.12:0));const c=[lerp(.030,.80,sn),lerp(.120+k*.05,.87,sn),lerp(.075,.96,sn)];a.set(c,i*3)}G2.setAttribute('color',new T.BufferAttribute(a,3));S.add('ler',G2)}return S}
function aebletrae(S,x,z,s,seed){const r=RNG(seed);const gren=(a,b,r1,r2)=>{const d=new V3().subVectors(b,a),l=d.length(),g=new T.CylinderGeometry(r2,r1,l,6);g.translate(0,l/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()));g.translate(a.x,a.y,a.z);S.add('trae',g,'#6b5244',.6)};
  const vaeks=(p,d,l,w,n)=>{const e=p.clone().addScaledVector(d,l);gren(p,e,w,w*.68);if(n<=1){const g=new T.SphereGeometry(w*1.5+.03,6,4);g.scale(1.6,.6,1.6);g.translate(e.x,e.y+w*.7,e.z);S.add('sne',g,'#ffffff')}if(!n)return;const m=n>2?3:2+(r()<.4?1:0);for(let i=0;i<m;i++){const q=d.clone().add(new V3((r()-.5)*1.7,.12+r()*.35,(r()-.5)*1.7)).normalize();vaeks(e,q,l*(.66+r()*.16),w*.66,n-1)}};
  vaeks(new V3(x,0,z),new V3((r()-.5)*.2,1,(r()-.5)*.2).normalize(),1.15*s,.2*s,4);cir(x,z,.34*s)}

function udenfor(S,gr){
  /* klokken på gårdspladsen */
  {const x=KLOKKE.x,z=KLOKKE.z;S.cyl('sten',x,0,z,1.5,1.7,.32,'#b0a89e',24,null,.4);for(const s of[-1,1]){S.kas('trae',x+s*.95,.3,z,.2,2.5,.2,'#7a5136');S.kas('trae',x+s*.62,2.2,z,.1,.75,.12,'#7a5136',{rz:s*.8})}S.kas('trae',x,2.72,z,2.5,.18,.28,'#7a5136');
   const O=Saet();for(const s of[-1,1]){const g=new T.BoxGeometry(2.8,.07,.95);g.translate(0,0,.42);g.rotateX(s*.62);if(s<0)g.rotateY(0);g.translate(x,3.32,z);if(s<0){g.translate(-x,-3.32,-z);g.rotateY(PI);g.translate(x,3.32,z)}O.add('tag',g,'#ffffff',.3)}O.kas('sne',x,3.27,z,2.85,.12,.24,'#ffffff');
   {const g=new T.Group(),mt=tone(),ms=O.til(g,mt);gr.add(g);V.tage.push({h:{id:'klokke',x0:x-1.5,x1:x+1.5,z0:z-1.2,z1:z+1.0,hoj:3.4},g,ms,mt,a:1})}const k=new T.Group(),K=Saet();const lg=new T.LatheGeometry([[0,0],[.09,0],[.2,-.06],[.27,-.2],[.31,-.45],[.42,-.68],[.44,-.72],[.38,-.72],[.3,-.6]].map(p=>new T.Vector2(...p)),28);K.add('messing',lg,'#e0b04a');K.kug('messing',0,-.74,0,.1,'#8a6a2a');K.cyl('messing',0,-1.35,0,.015,.015,.6,'#c8362f',5);K.til(k,Object.assign({messing:mat({vertexColors:true,metalness:.9,roughness:.25,side:T.DoubleSide})},M));k.position.set(x,2.66,z);gr.add(k);V.klokke=k;V.klokkeSving=0;V.anim.push((t,dt)=>{V.klokkeSving*=Math.exp(-dt*.9);k.rotation.z=Math.sin(t*7)*V.klokkeSving});cir(x,z,1.25);
   lampe(x,z+.2,6,[255,180,90],.7)}
  /* det store grantræ med lys og stjerne */
  {const {x,z}=GRAN,Q=gran(8,7.4,2.5,5,44,5,.09);const r=RNG(12),cs=['#ffcf6a','#ff6a4a','#ffd98a','#6ad0ff','#ffcf6a'];for(let i=0;i<120;i++){const k=i/120,y=1.0+k*5.6,a=i*.58,R=2.55*(1-k*.86)+.05;Q.kug('kaede',Math.cos(a)*R,y,Math.sin(a)*R,.062,cs[i%5],1,1,1,6)}for(let i=0;i<34;i++){const k=r(),y=1.1+k*5,a=r()*TAU,R=2.4*(1-k*.84);Q.kug('blank',Math.cos(a)*R,y-.12,Math.sin(a)*R,.15,[ROED,'#d9a83a','#f4ead6'][i%3],1,1,1,12)}
   {const s=new T.Shape();for(let i=0;i<10;i++){const a=i/10*TAU+PI/2,q=i%2?.2:.5;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q)}const g=new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false});g.translate(0,7.35,-.06);Q.add('kaede',g,'#ffd060')}
   const g=new T.Group();V.mKaede=glod('#ffffff',2.8);V.mKaede.vertexColors=true;Q.til(g,Object.assign({kaede:V.mKaede},M));g.position.set(x,0,z);gr.add(g);cir(x,z,.9);seg(x-.4,z,x+.4,z);lampe(x,z+.3,7.5,[255,172,84],1.25,{frit:1});V.tage.push({h:{id:'gran',x0:x-1.6,x1:x+1.6,z0:z-1,z1:z+.4,hoj:6.5},g,ms:[],mt:null,a:1,fast:1});
   for(const[a,b,c]of[[-1.7,1,ROED],[-1.1,1.6,'#2f5d4a'],[1.4,1.3,'#d9a83a']]){S.kas('ler',x+a,0,z+b,.6,.45,.5,c,{ry:a});S.kas('ler',x+a,0,z+b,.12,.47,.52,'#f4ead6',{ry:a})}cir(x-1.4,z+1.3,.7);cir(x+1.4,z+1.3,.4)}
  /* dam: is, siv og bænk */
  {const {x,z,rx,rz}=DAM,g=new T.CircleGeometry(1,64);g.scale(rx,rz,1);g.rotateX(-PI/2);const p=g.attributes.position;for(let i=1;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.06*Math.sin(a*3+1)+.04*Math.sin(a*5);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.translate(x,.05,z);const uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.14,p.getZ(i)*.14);const m=new T.Mesh(g,mat({map:TEX.is.map,normalMap:TEX.is.normalMap,normalScale:new T.Vector2(.5,.5),roughnessMap:TEX.is.roughnessMap,roughness:1,metalness:.15},{n:'is'}));m.receiveShadow=true;gr.add(m);
   const r=RNG(14);for(let i=0;i<46;i++){const a=r()*TAU;if(Math.abs(Math.sin(a*1.5))<.3)continue;const q=1.02+r()*.12,px=x+Math.cos(a)*rx*q,pz=z+Math.sin(a)*rz*q,h=.6+r()*.8;S.cyl('ler',px,0,pz,.014,.022,h,'#a08a5a',4,{rz:(r()-.5)*.3});if(i%2)S.cyl('ler',px,h*.82,pz,.05,.05,.24,'#6b4428',7)}
   for(let i=0;i<26;i++){const a=i/26*TAU;S.kug('sne',x+Math.cos(a)*(rx+.32),.02,z+Math.sin(a)*(rz+.32),.42+.12*Math.sin(i*2.3),'#ffffff',1.3,.42,1,10)}
   const hg=new T.CircleGeometry(.42,20);hg.rotateX(-PI/2);hg.translate(x,.062,z);S.add('blank',hg,'#0c2236');for(let i=0;i<9;i++)S.kas('blank',x+Math.cos(i*.7)*.5,.05,z+Math.sin(i*.7)*.5,.18,.12,.14,'#d4ecfa',{ry:i});cir(x,z,.5);S.cyl('trae',x-.55,.05,z-.5,.025,.025,1.1,'#a67850',6,{rz:.4});
   lampe(x,z,6.2,[120,190,255],.5,{frit:1});S.kas('trae',x+6.4,.4,z+1,.5,.08,1.8,'#9a7a62',{ry:.3});for(const s of[-.6,.6])S.kas('trae',x+6.4+s*.3,0,z+1+s,.4,.4,.1,'#8a6246',{ry:.3});cir(x+6.3,z+.5,.4);cir(x+6.5,z+1.4,.4)}
  /* lygtepæle langs stierne */
  for(const[x,z]of[[5.5,-10.5],[-5,-13.8],[-13.5,-11],[14,-1.5],[-13.5,13.8],[5.6,13.6],[13.8,18],[15,-19.5],[-7.6,4.6],[6.4,-4],[13.4,-6.8],[-15.5,1]])lygtepael(S,x,z);
  /* æbletræer, brændestabel, snehøne, bistader, vogn */
  aebletrae(S,10.6,-12.8,1.05,3);aebletrae(S,14.4,-10.4,.95,8);aebletrae(S,11.6,-9.0,.85,15);aebletrae(S,-14.6,18.4,1,22);
  {const r=RNG(6);for(let i=0;i<24;i++)S.cyl('trae',-16.4+(i%8)*.3+(Math.floor(i/8)%2)*.15,.1+Math.floor(i/8)*.26,-2.3,.14,.14,1.1,r()<.5?'#a88060':'#8a6a50',9,{rx:PI/2});S.kas('sne',-15.3,.88,-1.8,2.6,.16,1.2,'#ffffff');kas(-16.6,-2.4,-14,-1.1)}
  {/* snehønen */const x=4.4,z=4.8;S.kug('sne',x,.55,z,.75,'#ffffff',1,.9,1,20);S.kug('sne',x,1.35,z+.12,.45,'#ffffff',1,1,1,18);S.kug('sne',x,.75,z-.7,.36,'#ffffff',.7,.9,.8,12);for(const[a,b,c]of[[0,1.86,.1],[0,1.8,.28],[0,1.78,-.06]])S.kug('ler',x+a,b,z+c,.11,ROED,.7,1.2,1,8);{const g=new T.ConeGeometry(.08,.34,8);g.rotateX(PI/2);g.translate(x,1.32,z+.66);S.add('ler',g,'#f08a24')}for(const s of[-1,1])S.kug('blank',x+s*.17,1.46,z+.48,.05,'#111',1,1,1,8);S.tor('ler',x,1.04,z+.08,.36,.09,'#3f5f92',PI/2);S.kas('ler',x+.3,.55,z+.4,.16,.5,.07,'#3f5f92',{rz:-.15});for(const s of[-1,1])S.cyl('trae',x+s*.6,.8,z,.02,.03,.7,'#6b4a34',5,{rz:-s*1});cir(x,z,.75)}
  for(const[x,c]of[[-11.6,'#d9a83a'],[-10.6,'#5b86aa'],[-9.6,ROED]]){const z=11.4;S.kas('trae',x,.25,z,.7,.55,.65,c);S.kas('trae',x,.82,z,.7,.4,.65,c);S.kas('sne',x,1.24,z,.86,.16,.8,'#ffffff');for(const s of[-1,1])S.kas('trae',x+s*.26,0,z,.08,.26,.5,'#8a6246')}kas(-12,11,-9.2,11.8);
  {/* kærre med græskar */const x=12.6,z=-3.4;S.kas('trae',x,.55,z,1.9,.1,1.1,'#a67850');for(const s of[-1,1]){S.kas('trae',x,.65,z+s*.55,1.9,.35,.06,'#a67850');S.tor('trae',x-.2,.45,z+s*.68,.42,.05,'#6b4a34');for(let i=0;i<4;i++)S.kas('trae',x-.2,.45,z+s*.68,.04,.42,.04,'#6b4a34',{rz:i*PI/2},0);S.kas('trae',x+1.6,.5,z+s*.35,1.5,.07,.07,'#8a6246',{rz:-.15})}for(const[a,b,q]of[[-.5,0,.34],[.1,.15,.3],[.55,-.15,.32],[0,-.28,.26]]){S.kug('ler',x+a,.92,z+b,q,'#f08a24',1.15,.85,1.15,14);S.cyl('ler',x+a,1.12,z+b,.03,.05,.14,'#4f7a2c',5)}cir(x-.4,z,.8);cir(x+.5,z,.8);cir(x+1.6,z,.5)}
  /* hegn rundt om gården og ved marken */
  const HB=[[-35.5,-28.5,35.5,-28.5],[35.5,-28.5,35.5,27.5],[35.5,27.5,-35.5,27.5],[-35.5,27.5,-35.5,-28.5]];for(const h of HB)hegn(S,...h);hegn(S,-17.5,3.2,-22.5,3.2);hegn(S,-26,3.2,-35.5,3.2);hegn(S,-17.5,3.2,-17.5,6);hegn(S,8.6,-8.6,8.6,-13.4);
  /* rævegrave */
  V.huller=HULLER.map(h=>{const g=new T.Group(),Q=Saet();const r=RNG(Math.round(h.x*3+h.z));for(let i=0;i<13;i++){const a=i/13*TAU;Q.kug('muld',Math.cos(a)*.62,.02,Math.sin(a)*.52,.2+r()*.13,'#ffffff',1.1,.7,1,8)}const c=new T.CircleGeometry(.56,22);c.rotateX(-PI/2);c.scale(1,1,.85);c.translate(0,.085,0);Q.add('ler',c,'#0a0604');Q.til(g,M);g.position.set(h.x,.02,h.z);gr.add(g);return g});
}
function skov(gr){const typ=[gran(4,5.6,1.9,1),gran(5,7.2,2.2,2),gran(4,4.4,1.6,3)],r=RNG(99),P=[[],[],[]];
  const ok=(x,z,d)=>{for(const h of HUSE)if(x>h.x0-d&&x<h.x1+d&&z>h.z0-d&&z<h.z1+d)return 0;return 1};
  for(let i=0;i<330;i++){let x,z;const s=Math.floor(r()*4),k=r()*13+1.6;if(s===0){x=(r()-.5)*96;z=-28.5-k}else if(s===1){x=(r()-.5)*96;z=27.5+k*.9}else if(s===2){x=-35.5-k;z=(r()-.5)*70}else{x=35.5+k;z=(r()-.5)*70}if(s===1&&k<3)continue;P[i%3].push([x,z,.8+r()*.6,r()*TAU])}
  for(const[x,z,s]of[[-13.4,10,.9],[-17.2,8.6,.75],[-12.2,5.0,.7],[-29.5,6.5,.95],[-25,7.6,.75],[-21,9.2,.8],[-33,8.8,.8],[-31,-1,.85],[-26,-.6,.7],[-34,.5,.8],[8.6,18.5,.8],[9.6,22.8,.95],[-10.6,23.6,.85],[-14.5,24.8,.75],[14,-25.6,.9],[-14,-25,.95],[-16,-22.4,.7],[33.4,9.6,.9],[31,7.4,.7],[34,-11,.8],[-24.5,.7,.6]]){P[Math.floor(r()*3)].push([x,z,s,r()*TAU]);cir(x,z,.42);}
  P.forEach((l,k)=>{const Q=typ[k];for(const m in Q.S){const g=T.mergeGeometries(Q.S[m]),I=new T.InstancedMesh(g,M[m],l.length),o=new T.Object3D();l.forEach((p,i)=>{o.position.set(p[0],-.05,p[1]);o.rotation.y=p[3];o.scale.set(p[2],p[2]*(.9+((i*7)%5)*.06),p[2]);o.updateMatrix();I.setMatrixAt(i,o.matrix)});I.castShadow=I.receiveShadow=true;I.frustumCulled=false;gr.add(I)}});V.traeer=P.flat()}

/* jorden: sne med stier, optrådt gårdsplads og bløde skygger ved murene */
const STIER=[[0,-17,0,0],[0,0,-18,-12],[-18,-12,-14,-12],[0,0,14,-3.5],[14,-3.5,20,-1.5],[23.5,-15,18.5,-10.5],[18.5,-10.5,14,-3.5],[18,-20.5,10,-20],[10,-20,9.6,-22],[0,0,2.6,12],[2.6,12,1.6,15],[2.6,12,14,14.4],[14,14.4,17,19],[14,14.4,23,12],[28,4,25,9.5],[25,9.5,23,12.5],[0,0,-10,8.4],[-10,8.4,-18.5,17.5],[-26,12,-21,5.6],[-21,5.6,-10,8.4],[-27,-6,-24,1.6],[-24,1.6,-24,5],[-18.5,-12,-12.5,-15.5],[-12.5,-15.5,0,-14.5],[2.6,12,-2,13],[-2,13,-6.5,14.6],[23.5,-15,24,-12]];
function jord(gr){const n=1536,W=80,D=68,c=lær(n,Math.round(n*D/W)),g=c.getContext('2d'),sx=n/W,X=x=>(x+40)*sx,Z=z=>(z+34)*sx;g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height);const r=RNG(17);
  g.lineCap='round';g.lineJoin='round';const bl=(col,w)=>{g.strokeStyle=col;g.lineWidth=w*sx;for(const s of STIER){g.beginPath();g.moveTo(X(s[0]),Z(s[1]));const mx=(s[0]+s[2])/2+(r()-.5)*1.1,mz=(s[1]+s[3])/2+(r()-.5)*1.1;g.quadraticCurveTo(X(mx),Z(mz),X(s[2]),Z(s[3]));g.stroke()}};
  g.filter='blur(7px)';bl('rgba(176,166,158,.55)',2.9);bl('rgba(142,124,108,.6)',1.5);g.filter='none';
  for(let i=0;i<9000;i++){const s=STIER[Math.floor(r()*STIER.length)],k=r(),x=lerp(s[0],s[2],k)+(r()+r()-1)*1.5,z=lerp(s[1],s[3],k)+(r()+r()-1)*1.5;g.fillStyle=r()<.5?'rgba(96,78,64,.22)':'rgba(235,240,250,.4)';g.beginPath();g.ellipse(X(x),Z(z),1+r()*2.6,1+r()*1.8,r()*3,0,TAU);g.fill()}
  /* blød skygge ind mod mure og ting */
  g.filter='blur(9px)';g.fillStyle='rgba(58,66,98,.62)';for(const h of HUSE)g.fillRect(X(h.x0-.55),Z(h.z0-.5),(h.x1-h.x0+1.1)*sx,(h.z1-h.z0+1.1)*sx);g.beginPath();g.arc(X(MOLLE.x),Z(MOLLE.z),(MOLLE.r+.9)*sx,0,TAU);g.fill();for(const k of KOL)if(!k.b&&k.r>.3){g.beginPath();g.arc(X(k.x),Z(k.z),(k.r+.35)*sx,0,TAU);g.fill()}g.filter='none';
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;V.jordKanvas=c;
  const geo=new T.PlaneGeometry(130,110,190,160);geo.rotateX(-PI/2);const p=geo.attributes.position,uv=geo.attributes.uv,f=G.Tx.fler(8,3,3);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),ud=Math.max(0,Math.abs(x)-34,Math.abs(z)-27),k=glat(0,8,ud);let y=(f(((x+65)/130)%1,((z+65)/130)%1)-.5)*(.0+k*5)+k*1.1;const d=Math.hypot((x-DAM.x)/(DAM.rx+1),(z-DAM.z)/(DAM.rz+1));if(d<1)y-=.04;p.setY(i,y);uv.setXY(i,(x+40)/W,1-(z+34)/D)}geo.computeVertexNormals();
  const m=mat({map:t,normalMap:TEX.sne.normalMap,normalScale:new T.Vector2(1.1,1.1),roughness:.86},{n:'jord',fp:'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n',fx:`{vec2 gp=vWp.xz*26.;float h=hs(floor(gp));vec2 q=fract(gp)-.5;float tw=sin(h*90.+uTid*1.6+dot(cameraPosition.xz,vec2(1.7,2.3))*2.)*.5+.5;float sp=step(.986,h)*smoothstep(.3,.0,length(q))*tw;outgoingLight+=sp*(outgoingLight*5.+.05);}`});
  m.normalMap=TEX.sne.normalMap.clone();m.normalMap.repeat.set(20,17);m.normalMap.needsUpdate=true;
  const me=new T.Mesh(geo,m);me.receiveShadow=true;gr.add(me);V.jord=me}

/* gårdens lamper males ned i ét kort – med skygger, hvor murene står i vejen */
function lysplet(){const n=1280,H=Math.round(n*68/80),c=lær(n,H),g=c.getContext('2d'),sx=n/80,X=x=>(x+40)*sx,Z=z=>(z+34)*sx;g.fillStyle='#000';g.fillRect(0,0,n,H);
  for(const L of V.lamper){const e=lær(Math.ceil(L.r*2*sx)+2),q=e.getContext('2d'),R=L.r*sx,m=e.width/2;q.save();if(!L.frit){const P=straaler(L.x,L.z,L.r+.4,300,L.gl);q.beginPath();for(let i=0;i<300;i++){const a=(i/300-.5)*TAU,d=Math.min(L.r+.4,P[i]+.42)*sx;q.lineTo(m+Math.cos(a)*d,m+Math.sin(a)*d)}q.closePath();q.clip()}
    const G2=q.createRadialGradient(m,m,0,m,m,R),[a,b,d]=L.c,s=L.s,f=(k)=>`rgba(${a},${b},${d},${clamp(k*s,0,1)})`;G2.addColorStop(0,f(.86));G2.addColorStop(.12,f(.74));G2.addColorStop(.3,f(.48));G2.addColorStop(.55,f(.24));G2.addColorStop(.8,f(.08));G2.addColorStop(1,f(0));q.fillStyle=G2;q.fillRect(0,0,e.width,e.width);q.restore();
    g.globalCompositeOperation='lighter';g.filter='blur(2px)';g.drawImage(e,X(L.x)-m,Z(L.z)-m);g.filter='none'}
  g.globalCompositeOperation='source-over';g.strokeStyle='#000';g.lineWidth=6;g.strokeRect(0,0,n,H);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;U.uLys.value=t;V.lysKanvas=c}
/* afstand til nærmeste mur i alle retninger */
function straaler(px,pz,max,n,gl){const o=new Float32Array(n);const S=SEG;for(let i=0;i<n;i++){const a=(i/n-.5)*TAU,dx=Math.cos(a),dz=Math.sin(a);let b=max;for(let k=0;k<S.length;k++){const s=S[k],ex=s[2]-s[0],ez=s[3]-s[1],de=dx*ez-dz*ex;if(de>-1e-7&&de<1e-7)continue;const qx=s[0]-px,qz=s[1]-pz,t=(qx*ez-qz*ex)/de;if(t<=0||t>=b)continue;const u=(qx*dz-qz*dx)/de;if(u>=0&&u<=1)b=t}o[i]=b}return o}
const fri=(ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az;for(const s of SEG){const ex=s[2]-s[0],ez=s[3]-s[1],de=dx*ez-dz*ex;if(Math.abs(de)<1e-9)continue;const qx=s[0]-ax,qz=s[1]-az,t=(qx*ez-qz*ex)/de,u=(qx*dz-qz*dx)/de;if(t>0&&t<1&&u>=0&&u<=1)return false}return true};
const rumVed=(x,z)=>{for(const h of HUSE)if(x>h.x0&&x<h.x1&&z>h.z0&&z<h.z1)return h;if(Math.hypot(x-MOLLE.x,z-MOLLE.z)<MOLLE.r)return MOLLE;for(const q of ZONER)if(Math.hypot(x-q.x,z-q.z)<q.r)return q;
  let b=null,bd=1e9;for(const h of[...HUSE,{...MOLLE,x0:MOLLE.x-4,x1:MOLLE.x+4,z0:MOLLE.z-4,z1:MOLLE.z+4}]){const d=Math.hypot(Math.max(h.x0-x,0,x-h.x1),Math.max(h.z0-z,0,z-h.z1));if(d<bd){bd=d;b=h}}return b.ude||(b.ude={navn:'Uden for '+b.navn.toLowerCase(),hvor:'uden for '+b.navn.toLowerCase(),nav:b.id})};

/* ---------- himmel med nordlys, stjerner og solopgang ---------- */
const HIM={uSol:{value:0},uNat:{value:1}};
function himmel(sc){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:Object.assign({uTid:U.uTid},HIM),vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:`varying vec3 vD;uniform float uTid,uSol;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 nt=mix(vec3(.050,.085,.20),vec3(.008,.016,.055),smoothstep(0.,.6,y));
vec3 gry=mix(mix(vec3(1.5,.55,.22),vec3(.95,.42,.45),smoothstep(0.,.16,y)),vec3(.16,.24,.52),smoothstep(.1,.65,y));vec3 c=mix(nt,gry*.55,uSol);
vec2 sp=d.xz/(d.y+.35)*70.;float s=h1(floor(sp));vec2 q=fract(sp)-.5;float st=step(.984,s)*smoothstep(.26,.0,length(q))*(.5+.5*sin(uTid*2.+s*400.));c+=st*vec3(.9,.95,1.1)*(1.-uSol)*smoothstep(.02,.25,y)*1.6;
float az=atan(d.x,-d.z);float f=0.;for(int i=0;i<3;i++){float k=float(i);float w=.2+k*.13+.07*sin(az*2.2+uTid*.07+k*2.)+.05*ns(vec2(az*3.+uTid*.05,k));float b=smoothstep(w-.015,w+.02,d.y)*exp(-max(0.,d.y-w)*(9.-k*1.5));b*=.45+.55*ns(vec2(az*22.+k*9.,uTid*.35));b*=ns(vec2(az*2.4-uTid*.06,k*4.));f+=b*(1.-k*.2);c+=mix(vec3(.10,.95,.55),vec3(.5,.22,.95),smoothstep(0.,.26,d.y-w))*b*1.15*(1.-uSol);}
vec3 md=normalize(vec3(-.42,.52,-.74));float mm=dot(d,md);float mk=smoothstep(.9986,.9989,mm);vec2 mq=vec2(dot(d,normalize(cross(md,vec3(0,1,0)))),d.y-md.y)*26.;c=mix(c,vec3(2.1,2.05,1.85)*(.78+.3*ns(mq*3.)),mk*(1.-uSol));c+=vec3(.32,.38,.55)*(pow(max(mm,0.),220.)*.55+pow(max(mm,0.),30.)*.10)*(1.-uSol);
vec3 sd=normalize(vec3(.25,.05,-.95));float sm=max(dot(d,sd),0.);c+=uSol*(vec3(3.2,1.9,.9)*smoothstep(.9975,.9988,sm)+vec3(1.3,.6,.25)*pow(sm,40.)*.8+vec3(.7,.3,.15)*pow(sm,6.)*.45);
gl_FragColor=vec4(c,1.);}`});
  const b=new T.Mesh(new T.SphereGeometry(140,40,24),m);b.frustumCulled=false;b.renderOrder=-10;sc.add(b);V.himmel=b;V.HIM=HIM}

/* ---------- sne i luften, røg og glød om lamperne ---------- */
function luft(sc){
  const N=1500,g=new T.BufferGeometry(),p=new Float32Array(N*3),s=new Float32Array(N),r=RNG(1);for(let i=0;i<N;i++){p[i*3]=r();p[i*3+1]=r();p[i*3+2]=r();s[i]=r()}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aS',new T.BufferAttribute(s,1));
  const u={uTid:U.uTid,uC:{value:new V3()},uPx:{value:1},uStorm:{value:0},uSol:HIM.uSol,uHus:{value:new T.Vector4(0,0,0,0)}};
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute float aS;uniform float uTid,uPx,uStorm;uniform vec3 uC;uniform vec4 uHus;varying float vA;void main(){vec3 b=vec3(46.,17.,40.);float v=.9+aS*1.3;vec3 q=position*b;q.y-=uTid*v*(1.+uStorm*1.5);q.x+=uTid*(.5+uStorm*9.)*(.6+aS)+sin(uTid*.8+aS*40.)*.5;q.z+=uTid*uStorm*2.+cos(uTid*.6+aS*70.)*.4;vec3 o=uC-b*.5;o.y=0.;q=o+mod(q-o,b);vec4 mv=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(.055+aS*.06)/-mv.z;vA=(.5+.5*aS)*step(aS,.55+uStorm)*smoothstep(1.5,4.,-mv.z);if(q.x>uHus.x&&q.x<uHus.z&&q.z>uHus.y&&q.z<uHus.w+q.y*.55)vA=0.;}`,
    fragmentShader:'varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.86,.93,1.1),smoothstep(.5,.12,d)*vA*.8);}'});
  const q=new T.Points(g,m);q.frustumCulled=false;q.renderOrder=20;sc.add(q);V.sne=q;V.sneU=u;
  /* glød */
  const L=V.lamper,gg=new T.BufferGeometry(),gp=new Float32Array(L.length*3),gc=new Float32Array(L.length*3),gs=new Float32Array(L.length);L.forEach((l,i)=>{gp.set([l.x,l.inde?1.9:l.frit?1.2:1.95,l.z],i*3);gc.set(l.c.map(v=>v/255),i*3);gs[i]=(l.frit?0:l.inde?.55:1)*l.s*(l.gl?.5:1)});gg.setAttribute('position',new T.BufferAttribute(gp,3));gg.setAttribute('aC',new T.BufferAttribute(gc,3));gg.setAttribute('aS',new T.BufferAttribute(gs,1));
  const gm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:Object.assign({uPx:u.uPx},U),vertexShader:'attribute vec3 aC;attribute float aS;uniform float uPx,uTid;varying vec3 vC;varying float vS;varying vec3 vWp;void main(){vWp=position;vec4 mv=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*4.2*aS/-mv.z;vC=aC;vS=aS*(.93+.07*sin(uTid*7.+position.x*3.));}',
    fragmentShader:G.GLf+'varying vec3 vC;varying float vS;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.6)*.34*vS*uLysK;a*=mix(1.,.12+.88*udsyn(vWp),uSkjul);gl_FragColor=vec4(vC*a,a);}'});
  const G3=new T.Points(gg,gm);G3.frustumCulled=false;G3.renderOrder=12;sc.add(G3);V.gloed=G3;
  /* røg */
  const RN=V.roeg.length*14,rg=new T.BufferGeometry(),rp=new Float32Array(RN*3),ra=new Float32Array(RN*2);V.roeg.forEach((k,i)=>{for(let j=0;j<14;j++){const o=i*14+j;rp.set([k.x,k.y,k.z],o*3);ra[o*2]=j/14;ra[o*2+1]=r()}});rg.setAttribute('position',new T.BufferAttribute(rp,3));rg.setAttribute('aF',new T.BufferAttribute(ra,2));
  const rm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTid:U.uTid,uPx:u.uPx,uSol:HIM.uSol,uStorm:u.uStorm},vertexShader:'attribute vec2 aF;uniform float uTid,uPx,uStorm;varying float vA;void main(){float k=fract(aF.x+uTid*.07);vec3 p=position+vec3(k*k*2.8+k*uStorm*6.+sin(uTid*.5+aF.y*6.+k*4.)*.35*k,k*4.6,sin(uTid*.4+aF.y*9.)*.3*k);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(.6+k*2.6)/-mv.z;vA=smoothstep(0.,.1,k)*(1.-k)*.36;}',fragmentShader:'uniform float uSol;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.30,.35,.48),vec3(.95,.72,.66),uSol),pow(max(0.,1.-d),1.4)*vA);}'});
  const R=new T.Points(rg,rm);R.frustumCulled=false;R.renderOrder=11;sc.add(R);V.roegP=R}

/* ---------- hønsehuset til rådslagning – sit eget rum langt væk ---------- */
const HH={x:0,z:200};
function hoensehus(sc){const S=Saet(),g=new T.Group(),W=11,D=8;const fl=new T.PlaneGeometry(W+14,D+20);fl.rotateX(-PI/2);fl.translate(0,0,7);const u=fl.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*6.6,u.getY(i)*7.8);S.add('halm',fl,'#d9b478');
  S.kas('trae',0,0,-4,W+4,12,.3,'#8a6048',null,.24);for(const s of[-1,1]){S.kas('trae',s*(W/2+1.2),0,0,.3,12,D+3,'#7a5442',null,.24);for(const z of[-3.6,-1,2])S.kas('trae',s*(W/2+.95),0,z,.28,12,.28,'#5a3c2c')}for(const x of[-5.4,-2.2,2.2,5.4])S.kas('trae',x,0,-3.75,.26,12,.24,'#5a3c2c');for(const y of[4.9])S.kas('trae',0,y,-3.7,W+3,.26,.26,'#5a3c2c');
  /* rundt vindue med måne */
  S.tor('ler',0,7.75,-3.8,.86,.12,'#efe7d4',0,0,36);{const c=new T.CircleGeometry(.84,36);c.translate(0,7.75,-3.82);S.add('rude',c,'#2a4a8a');const m=new T.CircleGeometry(.24,24);m.translate(.26,7.95,-3.8);S.add('glod',m,'#dfe8ff')}S.kas('ler',0,6.95,-3.78,.07,1.6,.06,'#efe7d4');S.kas('ler',0,7.72,-3.78,1.6,.07,.06,'#efe7d4');
  /* redekasser i siderne */
  for(const s of[-1,1])for(let i=0;i<3;i++){const x=s*(W/2+.55),z=-3+i*1.3;S.kas('trae',x,1.2,z,.9,.08,1.2,'#a67850');S.kas('trae',x,2.1,z,.9,.08,1.2,'#a67850');S.kas('trae',x,1.2,z-.6,.9,.95,.07,'#a67850');S.kas('trae',x,1.2,z+.6,.9,.95,.07,'#a67850');S.kas('halm',x,1.28,z,.8,.24,1.1,'#ffe6a8',null,.6);S.kug('blank',x-s*.2,1.6,z,.14,'#fbf6ea',.85,1.15,.85,12)}
  toende(S,-4.6,2.0,'#8a6246');KOL.pop();balle(S,4.6,0,1.9,.4);balle(S,4.7,.68,1.8,.7);
  S.til(g,M);g.position.set(HH.x,0,HH.z);sc.add(g);V.hhus=g;
  /* svingende lygte */
  const L=new T.Group(),Q=Saet();Q.cyl('metal',0,-2,0,.015,.015,2,'#1a1612',5);Q.cyl('metal',0,-2.2,0,.07,.32,.22,'#c8362f',16);Q.cyl('glod',0,-2.55,0,.16,.18,.34,'#ffb45a',12);Q.cyl('metal',0,-2.64,0,.24,.2,.09,'#2a2620',12);Q.til(L,M);L.position.set(HH.x+1.9,9.3,HH.z+.6);sc.add(L);V.hhLygte=L;V.pinde=[];
  V.saetPinde=(raekker)=>{for(const p of V.pinde)sc.remove(p);V.pinde=[];const B=Saet();raekker.forEach(r=>{B.cyl('trae',HH.x-r.b/2,r.y-.09,HH.z+r.z,.085,.085,r.b,'#c79a6c',10,{rz:-PI/2});for(const s of[-1,1])B.kas('trae',HH.x+s*(r.b/2-.25),0,HH.z+r.z-.02,.14,r.y-.1,.14,'#8a6246')});const q=new T.Group();B.til(q,M);sc.add(q);V.pinde.push(q)};V.HH=HH}

function byg(sc){materialer();M.blad=mat({vertexColors:true,roughness:.7,side:T.DoubleSide});
  const gr=new T.Group();sc.add(gr);V.gruppe=gr;const S=Saet();
  for(const h of HUSE)hus(h,S,gr);moelle(S,gr);indbo(S,gr);udenfor(S,gr);skov(gr);
  S.til(gr,M);jord(gr);lysplet();himmel(sc);luft(sc);hoensehus(sc)}
Object.assign(V,{byg,straaler,fri,rumVed,HV});
G.Verden=V;
})(window);
