/* Falsk Høne – optegning: kamera, måneskin med skygger, glød og farver */
(function(G){
'use strict';
const {U,lerp,clamp,glat,TAU}=G.Tx,V=G.Verden,V3=T.Vector3;
const Gr={};
function start(cv,o){o=o||{};
  const re=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false});re.toneMapping=T.NoToneMapping;re.shadowMap.enabled=true;re.shadowMap.type=T.PCFShadowMap;re.info.autoReset=false;
  const sc=new T.Scene(),ka=new T.PerspectiveCamera(40,1,.5,320);sc.fog=new T.Fog('#16244a',38,120);
  const hemi=new T.HemisphereLight('#7f9ce0','#2a3350',1),maane=new T.DirectionalLight('#a9c2ff',1.6);maane.castShadow=true;maane.shadow.mapSize.set(o.skygge||2048,o.skygge||2048);maane.shadow.bias=-.0006;maane.shadow.normalBias=.035;const sk=maane.shadow.camera;sk.left=-22;sk.right=22;sk.top=22;sk.bottom=-22;sk.near=5;sk.far=90;sc.add(hemi,maane,maane.target);
  Object.assign(Gr,{re,sc,ka,hemi,maane,sol:0,storm:0,taa:0,kval:o.kval||1});
  /* fuldskærmspas */
  const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const fc=new T.OrthographicCamera(-1,1,1,-1,0,1),fs=new T.Scene(),fm=new T.Mesh(tri,null);fm.frustumCulled=false;fs.add(fm);
  const vs='varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',P=(f,u)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 vU;\n'+f,uniforms:u,depthTest:false,depthWrite:false});
  const lys=P('uniform sampler2D a;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i/2)*2.-1.,mod(float(i),2.)*2.-1.);vec3 q=min(texture2D(a,vU+o*px).rgb,vec3(8.));float l=max(q.r,max(q.g,q.b));c+=q*smoothstep(.75,1.7,l)/(1.+l*.25);}gl_FragColor=vec4(c*.25,1.);}',{a:{value:null},px:{value:new T.Vector2()}});
  const sl=P('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,vU).rgb*.227;c+=(texture2D(a,vU+d*1.385).rgb+texture2D(a,vU-d*1.385).rgb)*.316;c+=(texture2D(a,vU+d*3.231).rgb+texture2D(a,vU-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{a:{value:null},d:{value:new T.Vector2()}});
  const ud=P(`uniform sampler2D a,b,c;uniform float uSol,uStorm,uTid,uFare,uIris;uniform vec2 uPx;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 q=texture2D(a,vU).rgb;
 vec3 n=texture2D(a,vU+vec2(uPx.x,0.)).rgb+texture2D(a,vU-vec2(uPx.x,0.)).rgb+texture2D(a,vU+vec2(0.,uPx.y)).rgb+texture2D(a,vU-vec2(0.,uPx.y)).rgb;q=max(q+(q-n*.25)*.35,0.);
 q+=texture2D(b,vU).rgb*.55+texture2D(c,vU).rgb*.75;q*=mix(1.18,1.02,uSol);
 q=mix(q,vec3(.20,.25,.36)*(.6+.4*dot(q,vec3(.33))),uStorm*.20);
 q=aces(q);float l=dot(q,vec3(.3,.59,.11));q=mix(vec3(l),q,1.03);q=mix(q,q*q*(3.-2.*q),.12);q+=vec3(-.004,.002,.018)*(1.-l)*(1.-uSol);
 vec2 e=vU-.5;float v=1.-dot(e,e)*.85;q*=v;q=mix(q,q*vec3(.55,.8,1.25)+vec3(.04,.09,.17),uFare*smoothstep(.16,.72,length(e))*(.7+.3*sin(uTid*5.)));
 q*=smoothstep(uIris,uIris-.06,length(e*vec2(min(1.,uPx.y/uPx.x),min(1.,uPx.x/uPx.y))));
 q=mix(q*12.92,1.055*pow(max(q,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,q));q+=(h(vU*vec2(913.,517.)+uTid)-.5)*.014;gl_FragColor=vec4(q,1.);}`,{a:{value:null},b:{value:null},c:{value:null},uSol:{value:0},uStorm:{value:0},uTid:U.uTid,uFare:{value:0},uIris:{value:2},uPx:{value:new T.Vector2()}});
  Gr.ud=ud.uniforms;let A,B1,B2,C1,C2;const rt=(w,h,m,d)=>new T.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),{type:T.HalfFloatType,samples:m||0,depthBuffer:!!d,stencilBuffer:false,generateMipmaps:false});
  Gr.str=()=>{const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2)*Gr.kval;re.setPixelRatio(d);re.setSize(w,h,false);const W=w*d,H=h*d;for(const t of[A,B1,B2,C1,C2])t&&t.dispose();A=rt(W,H,o.msaa==null?4:o.msaa,1);B1=rt(W/4,H/4);B2=rt(W/4,H/4);C1=rt(W/10,H/10);C2=rt(W/10,H/10);ka.aspect=w/h;Gr.staa=h>w;ka.updateProjectionMatrix();ud.uniforms.uPx.value.set(1/W,1/H);Gr.pxs=H;Gr.wh=[w,h]};
  const pas=(m,t)=>{fm.material=m;re.setRenderTarget(t);re.render(fs,fc)};
  Gr.tegn=()=>{re.info.reset();V.sneU.uPx.value=Gr.pxs/(2*Math.tan(ka.fov*Math.PI/360));re.setRenderTarget(A);re.clear();re.render(sc,ka);
    lys.uniforms.a.value=A.texture;lys.uniforms.px.value.set(1/A.width,1/A.height);pas(lys,B1);const s=(x,y,k)=>{sl.uniforms.a.value=x.texture;sl.uniforms.d.value.set(k/x.width,0);pas(sl,y);sl.uniforms.a.value=y.texture;sl.uniforms.d.value.set(0,k/x.height);pas(sl,x)};s(B1,B2,1);s(B1,B2,1.6);
    sl.uniforms.a.value=B1.texture;sl.uniforms.d.value.set(1/B1.width,1/B1.height);pas(sl,C1);s(C1,C2,1);s(C1,C2,1.8);
    ud.uniforms.a.value=A.texture;ud.uniforms.b.value=B1.texture;ud.uniforms.c.value=C1.texture;ud.uniforms.uSol.value=Gr.sol;ud.uniforms.uStorm.value=Gr.storm;pas(ud,null)};
  Gr.str();
  /* synskort */
  const n=1024,vd=new Uint8Array(n*4),vt=new T.DataTexture(vd,n,1,T.RGBAFormat,T.UnsignedByteType);vt.wrapS=T.RepeatWrapping;vt.minFilter=vt.magFilter=T.LinearFilter;U.uVis.value=vt;
  Gr.syn=(x,z,r)=>{U.uP.value.set(x,0,z);U.uR.value=r;const s=V.straaler(x,z,17.8,n),m=U.uVR.value;for(let i=0;i<n;i++)vd[i*4]=Math.min(255,s[i]/m*255);vt.needsUpdate=true;Gr.sidst=s};
  return Gr}
/* nat → solopgang. k: 0 dyb nat, 1 solen er oppe */
const K=c=>new T.Color(c),lp=(a,b,c,k)=>k<.5?a.clone().lerp(b,k*2):b.clone().lerp(c,k*2-1);
const FA={sol:[K('#a9c2ff'),K('#c9a6e6'),K('#ffb27a')],op:[K('#6f8cd8'),K('#8f86c8'),K('#ffc7a8')],ned:[K('#1d2747'),K('#3a3158'),K('#8a6a78')],taa:[K('#121e42'),K('#40365f'),K('#e09a80')]};
Gr.tid=k=>{Gr.sol=k;const g=glat(.45,1,k);V.HIM.uSol.value=glat(.35,1,k);Gr.maane.color.copy(lp(...FA.sol,k));Gr.maane.intensity=lerp(.62,2.4,g)*(1-.5*Gr.storm);Gr.hemi.color.copy(lp(...FA.op,k));Gr.hemi.groundColor.copy(lp(...FA.ned,k));Gr.hemi.intensity=lerp(.29,1.5,g)*(1-.35*Gr.storm);Gr.sc.fog.color.copy(lp(...FA.taa,k));Gr.dir=[lerp(-.55,.62,k),lerp(1.05,.62,g),lerp(.35,-.5,k*.6)]};
Gr.skygger=(x,z)=>{const m=Gr.maane,s=44/2048;x=Math.round(x/s)*s;z=Math.round(z/s)*s;const d=Gr.dir;m.target.position.set(x,0,z);const l=40/Math.hypot(...d);m.position.set(x+d[0]*l,d[1]*l,z+d[2]*l)};
Gr.start=start;G.Grafik=Gr;
})(window);
