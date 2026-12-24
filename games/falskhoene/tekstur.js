/* Falsk Høne – teksturer (alt males i koden) og fælles lys: gårdens lamper, hønsenes lygter og det, man kan se */
(function(G){
'use strict';
const PI=Math.PI,TAU=PI*2;
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>v<a?a:v>b?b:v,glat=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function RNG(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lær=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return c};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const bl=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];

/* støj der går op i kanterne */
function stoj(per,seed){const r=RNG(seed),g=new Float32Array(per*per);for(let i=0;i<g.length;i++)g[i]=r();
  return(x,y)=>{x*=per;y*=per;const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v),x0=((X%per)+per)%per,x1=(x0+1)%per,y0=(((Y%per)+per)%per)*per,y1=((((Y+1)%per)+per)%per)*per;
    return lerp(lerp(g[y0+x0],g[y0+x1],a),lerp(g[y1+x0],g[y1+x1],a),b)}}
function fler(per,okt,seed){const l=[];let s=0,a=1;for(let i=0;i<okt;i++){l.push([stoj(per<<i,seed+i*31),a]);s+=a;a*=.5}return(x,y)=>{let v=0;for(const[f,k]of l)v+=f(x,y)*k;return v/s}}

/* fn(u,v,x,y) → [r,g,b,højde,ruhed] */
function lav(n,styrke,fn,gentag){const c=lær(n),g=c.getContext('2d'),im=g.createImageData(n,n),d=im.data,h=new Float32Array(n*n),rc=lær(n),rg=rc.getContext('2d'),ri=rg.createImageData(n,n),rd=ri.data;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,o=fn(x/n,y/n,x,y);d[i*4]=o[0];d[i*4+1]=o[1];d[i*4+2]=o[2];d[i*4+3]=255;h[i]=o[3];const q=(o[4]==null?.9:o[4])*255;rd[i*4]=rd[i*4+1]=rd[i*4+2]=q;rd[i*4+3]=255}
  g.putImageData(im,0,0);rg.putImageData(ri,0,0);
  const nc=lær(n),ng=nc.getContext('2d'),ni=ng.createImageData(n,n),e=ni.data;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,dx=(h[y*n+(x+n-1)%n]-h[y*n+(x+1)%n])*styrke,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*-styrke,l=1/Math.hypot(dx,dy,1);e[i*4]=(dx*l*.5+.5)*255;e[i*4+1]=(-dy*l*.5+.5)*255;e[i*4+2]=(l*.5+.5)*255;e[i*4+3]=255}
  ng.putImageData(ni,0,0);
  const t=(k,s)=>{const q=new T.CanvasTexture(k);q.wrapS=q.wrapT=T.RepeatWrapping;q.anisotropy=4;if(s)q.colorSpace=T.SRGBColorSpace;return q};
  return{map:t(c,1),normalMap:t(nc),roughnessMap:t(rc),kanvas:c}}

const TEX={};
function byg(){
  const f1=fler(8,5,11),f2=fler(4,4,77),f3=fler(32,3,5),fin=fler(64,2,91),lang=(u,v,k)=>f1(u*k%1,v);
  /* brædder på højkant: 8 pr. felt */
  const br=RNG(4),brt=[...Array(8)].map(()=>[br(),br(),br()]);
  TEX.trae=lav(512,5,(u,v)=>{const k=Math.floor(u*8),b=u*8-k,o=brt[k],kant=Math.min(b,1-b),aar=Math.sin((f2((b*.22+k*.31)%1,(v*.5+o[0])%1)*9+b*2.4+o[1]*6)*TAU)*.5+.5,st=f3(u*3%1,v*.22%1);
    const l=.62+o[2]*.2+aar*.1+st*.22-glat(.06,0,kant)*.55;const sam=Math.abs(((v+o[0])%1)-.5)<.004?1:0;return[205*l,172*l,134*l,(aar*.25+st*.35)*.5+glat(0,.07,kant)*1.2-sam*.8,.78+st*.2]});
  /* gammel rød gårdmaling på brædder */
  TEX.roed=lav(512,5,(u,v)=>{const k=Math.floor(u*8),b=u*8-k,o=brt[k],kant=Math.min(b,1-b),st=f3(u*3%1,v*.22%1),sk=glat(.6,.72,f1(u,v)*.6+st*.4);const l=.74+o[2]*.16+st*.3-glat(.06,0,kant)*.6;const c=bl([158,44,36],[150,120,96],sk*.7);
    return[c[0]*l,c[1]*l,c[2]*l,st*.35+glat(0,.07,kant)*1.2-sk*.15,.72+st*.25]});
  /* kalket mur */
  TEX.puds=lav(512,3.4,(u,v)=>{const a=f1(u,v),b=f3(u,v),r=glat(.62,.75,f2(u,v));const l=.84+a*.16+b*.06;return[238*l,230*l-r*6,212*l-r*14,a*.9+b*.5+(b>.72?.25:0),.95]});
  /* mursten */
  const mr=RNG(9),mrt=[...Array(16*16)].map(()=>mr());
  TEX.mur=lav(512,5,(u,v)=>{const R=Math.floor(v*16),X=u*8+(R%2)*.5,k=((Math.floor(X)%8)+8)%8,bx=X-Math.floor(X),by=v*16-R,fx=Math.min(bx,1-bx)*2,fy=Math.min(by,1-by),fu=glat(.03,.1,Math.min(fx*1.05,fy)),t=mrt[R*16+k],n=f3(u,v),s=f1(u,v);
    const c=bl([176,164,148],bl([150,62,42],[196,104,66],t),fu),l=.78+n*.3+s*.12;return[c[0]*l,c[1]*l,c[2]*l,fu*1.1+n*.3,.9]});
  /* bondehusets tag: røde tegl, set gennem et lag sne */
  TEX.tag=lav(512,6,(u,v)=>{const R=Math.floor(v*8),X=u*8,k=Math.floor(X),bx=X-k,by=v*8-R,t=mrt[R*16+k+40],buk=Math.sin(bx*PI),n=f3(u,v),sk=glat(.0,.16,by);const sne=glat(.33,.45,f1(u,v)*.55+f2(u,v)*.45+(by-.5)*.10+(buk-.6)*-.05);
    const c=bl(bl([120,42,30],[170,72,46],t),[226,236,250],sne),l=lerp((.45+buk*.5)*(.55+sk*.45)+n*.15,.92+n*.1,sne);return[c[0]*l,c[1]*l,c[2]*l,lerp(buk*.9+by*.8,1.7+n*.25,sne),lerp(.7,.9,sne)]});
  /* sne */
  TEX.sne=lav(512,2.2,(u,v)=>{const a=f1(u,v),b=f3(u,v),c=fin(u,v),l=.92+a*.06+b*.04;return[236*l,243*l,254*l,a*1.4+b*.7+c*.35,.82+c*.18]});
  /* halm */
  {const n=512,c=lær(n),g=c.getContext('2d'),r=RNG(21);g.fillStyle='#8a6628';g.fillRect(0,0,n,n);for(let i=0;i<5200;i++){const x=r()*n,y=r()*n,a=r()*TAU,l=14+r()*34,L=42+r()*30;g.strokeStyle=`hsl(${38+r()*10},${52+r()*18}%,${L*(.5+i/5200*.55)}%)`;g.lineWidth=1.2+r()*1.8;for(const ox of[-n,0,n])for(const oy of[-n,0,n]){if(x+ox<-50||x+ox>n+50||y+oy<-50||y+oy>n+50)continue;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}
    const p=g.getImageData(0,0,n,n).data;TEX.halm=lav(n,3,(u,v,x,y)=>{const i=(y*n+x)*4;return[p[i],p[i+1],p[i+2],(p[i]+p[i+1])/300,.95]})}
  /* toppede sten på gårdspladsen */
  const st=[];{const r=RNG(33);for(let y=0;y<10;y++)for(let x=0;x<10;x++)st.push([(x+.5+(r()-.5)*.55)/10,(y+.5+(r()-.5)*.55)/10,r()])}
  TEX.sten=lav(512,5,(u,v)=>{let a=9,b=9,t=0;const gx=Math.floor(u*10),gy=Math.floor(v*10);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=st[((gy+j+10)%10)*10+(gx+i+10)%10];let dx=Math.abs(q[0]-u),dy=Math.abs(q[1]-v);dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);const d=dx*dx+dy*dy;if(d<a){b=a;a=d;t=q[2]}else if(d<b)b=d}
    const k=(Math.sqrt(b)-Math.sqrt(a))*10,fu=glat(.05,.3,k),n=f3(u,v),sn=glat(.5,.62,f1(u,v)*.7+(1-fu)*.32);const c=bl(bl([70,68,72],[120+t*36,114+t*30,110+t*24],fu),[224,234,248],sn),l=.75+n*.35;return[c[0]*l,c[1]*l,c[2]*l,lerp(fu*1.4+n*.3,1.3+n*.2,sn),lerp(.6,.92,sn)]});
  /* klinker i mejeriet */
  TEX.fliser=lav(512,4,(u,v)=>{const X=u*8,Y=v*8,k=Math.floor(X)+Math.floor(Y),bx=X%1,by=Y%1,m=Math.min(bx,1-bx,by,1-by),fu=glat(.02,.06,m),n=f1(u,v),c=bl([90,86,80],k%2?[220,214,200]:[66,96,112],fu),l=.82+n*.28;return[c[0]*l,c[1]*l,c[2]*l,fu,.35+n*.35]});
  /* muld */
  TEX.muld=lav(512,5,(u,v)=>{const a=f1(u,v),b=f3(u,v),c=fin(u,v),l=.5+a*.5+b*.25;return[96*l,66*l,44*l,a+b*.9+c*.5,1]});
  /* is */
  TEX.is=lav(512,2.4,(u,v)=>{const a=f2(u,v),b=f1(u,v),r=1-glat(0,.02,Math.abs(b-.5)),r2=1-glat(0,.012,Math.abs(f1((u+.37)%1,(v+.61)%1)-.47)),k=Math.max(r,r2*.7),sn=glat(.6,.8,a);const c=bl(bl([38,62,78],[86,116,134],a),[214,228,238],Math.max(k*.55,sn*.8));return[c[0],c[1],c[2],k*.7+sn*.8,lerp(.12,.8,Math.max(sn,k*.6))]});
  /* fjer */
  TEX.fjer=lav(256,5,(u,v)=>{const R=Math.floor(v*8),X=u*8+(R%2)*.5,bx=X-Math.floor(X)-.5,by=v*8-R,d=Math.hypot(bx*1.15,by*.95),k=glat(.62,.5,d),rib=Math.sin(bx*40+by*6)*.5+.5,l=.86+by*.14-glat(.42,.6,d)*.2+rib*.03;return[255*l,255*l,255*l,k*(1-by*.5)+rib*.08,.85]});
  /* strikmasker – kun buler, mønstret males for sig */
  TEX.maske=lav(128,4,(u,v)=>{const X=(u*4)%1,Y=(v*4)%1,s=Math.abs(X-.5)*2,y=(Y+s*.55)%1,h=Math.sin(y*PI)*Math.sin(Math.min(1,s*1.15+.06)*PI*.98);return[255,255,255,Math.max(0,h)*1.5+f3(u,v)*.25,1]});
}

/* sweater-mønster: hver celle er en maske, som males som et V */
const MOT={
  stjerne:['....#....','.#..#..#.','..#.#.#..','...###...','#########','...###...','..#.#.#..','.#..#..#.','....#....'],
  hjerte:['.........','..##.##..','.#######.','.#######.','..#####..','...###...','....#....','.........'],
  ae:['....#....','...###...','..#####..','.#######.','.#######.','.#######.','..#####..','...###...'],
  gran:['....#....','...###...','..#####..','...###...','..#####..','.#######.','....#....','....#....'],
  rude:['....#....','...#.#...','..#...#..','.#..#..#.','#..###..#','.#..#..#.','..#...#..','...#.#...','....#....'],
  zig:['#....#...','.#..#.#..','..##...##','.........','#....#...','.#..#.#..','..##...##'],
  prik:['.........','..#...#..','.........','....#...#','.........','..#...#..','.........'],
  korn:['..#...#..','.###.###.','..#...#..','.###.###.','..#...#..','.###.###.','..#...#..'],
  tern:['##..##..#','##..##..#','..##..##.','..##..##.','##..##..#','##..##..#'],
  maane:['...###...','..##.....','.##......','.##......','.##...#..','..##.##..','...###...']};
function strik(a,b,c,mot){const W=54,H=26,s=12,k=lær(W*s,H*s),g=k.getContext('2d'),m=MOT[mot]||MOT.rude,mh=m.length,top=Math.round((H-mh)/2)+3;
  const F=(x,y)=>{if(y<2||y>H-3)return y%2?c:b;if(y===3||y===H-4)return(x%2)?b:a;if(y===5||y===H-6)return x%4===0?c:a;const r=y-top;if(r>=0&&r<mh&&m[r][x%9]==='#')return(r===mh>>1)?c:b;return a};
  const r=RNG(5);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const f=hex(F(x,y)),X=x*s,Y=y*s,q=.9+r()*.16;g.fillStyle=`rgb(${f.map(v=>v*.52|0)})`;g.fillRect(X,Y,s,s);
    for(const z of[0,1]){g.fillStyle=`rgb(${f.map(v=>Math.min(255,v*q*(z?1:.92))|0)})`;g.beginPath();if(!z){g.moveTo(X+.3,Y-2);g.quadraticCurveTo(X+5,Y+1,X+5.8,Y+9);g.quadraticCurveTo(X+3,Y+9,X+.3,Y+5)}else{g.moveTo(X+s-.3,Y-2);g.quadraticCurveTo(X+7,Y+1,X+6.2,Y+9);g.quadraticCurveTo(X+9,Y+9,X+s-.3,Y+5)}g.fill()}}
  return k}

/* ---------- fælles tal til alle materialer ---------- */
const NL=14;
const U={uLys:{value:null},uLo:{value:new T.Vector2(-40,-34)},uLs:{value:new T.Vector2(80,68)},uLysK:{value:1},
  uL:{value:[...Array(NL)].map(()=>new T.Vector4(0,0,1,0))},uLf:{value:[...Array(NL)].map(()=>new T.Vector3(1,.62,.28))},
  uVis:{value:null},uP:{value:new T.Vector3()},uR:{value:12},uVR:{value:18},uSkjul:{value:0},uMoerk:{value:.3},uTid:{value:0},uSne:{value:new T.Vector3(.5,.66,1)}};
const GL=`uniform sampler2D uLys;uniform sampler2D uVis;uniform vec2 uLo,uLs;uniform float uLysK,uR,uVR,uSkjul,uMoerk,uTid;uniform vec4 uL[${NL}];uniform vec3 uLf[${NL}];uniform vec3 uP;varying vec3 vWp;
float udsyn(vec3 w){vec2 d=w.xz-uP.xz;float r=length(d);float a=atan(d.y,d.x)*.15915494+.5;float s=0.;for(int i=-2;i<=2;i++){float h=texture2D(uVis,vec2(a+float(i)*.0016,.5)).r*uVR;s+=smoothstep(-.15,.4,h+.5-r);}s*=.2;return s*(1.-smoothstep(uR*.72,uR,r));}
vec3 lamper(vec3 w,vec3 n){vec2 q=(w.xz-uLo)/uLs;vec2 o=n.xz*.85/uLs;vec3 l=texture2D(uLys,q+o).rgb*.75+texture2D(uLys,q).rgb*.25;l*=(.35+l*.9)*2.1*uLysK*exp(-max(0.,w.y-2.4)*.55)*(.62+.38*n.y);
 for(int i=0;i<${NL};i++){vec4 L=uL[i];if(L.w<.004)continue;vec3 d=vec3(L.x,1.05,L.y)-w;float k=dot(d,d);float f=L.w/(1.+k*L.z);f*=.35+.65*max(0.,dot(n,d)/sqrt(k+.05));l+=uLf[i]*f;}return l;}
`;
function laps(m,o){o=o||{};m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(o.uni)Object.assign(s.uniforms,o.uni);
    s.vertexShader='varying vec3 vWp;\n'+(o.vp||'')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.vx||'')).replace('#include <project_vertex>',`#include <project_vertex>
vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWp=(modelMatrix*wq).xyz;`);
    s.fragmentShader=GL+(o.fp||'')+s.fragmentShader.replace('#include <opaque_fragment>',`
#ifdef STANDARD
vec3 Nw=inverseTransformDirection(normal,viewMatrix);
outgoingLight+=diffuseColor.rgb*lamper(vWp,Nw);
#endif
${o.fx||''}
if(uSkjul>.001){float vs=udsyn(vWp);float gr=dot(outgoingLight,vec3(.3,.55,.15));outgoingLight=mix(outgoingLight,mix(vec3(gr)*vec3(.62,.78,1.15),outgoingLight,.25)*uMoerk,(1.-vs)*uSkjul);}
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'fh'+(o.n||'')+m.type;return m}
const mat=(p,o)=>laps(new T.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},p)),o);
const glod=(c,k)=>{const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k||1)});return laps(m,{n:'g'})};
G.GLf=GL.replace('varying vec3 vWp;','varying vec3 vWp;\n');G.Tx={TEX,byg,strik,U,NL,mat,glod,laps,lav,lær,RNG,lerp,clamp,glat,hex,fler,MOT,PI,TAU};
})(window);
