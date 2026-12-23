/* Bowling – egen keglefysik. Mål i meter, kilo og sekunder. Banen løber mod -z, foullinjen er z=0. */
(function(G){
'use strict';
const T=.0254, R=.1085, HZ=480, DT=1/HZ, GR=9.81;
const HOVED=-18.288, BB=.527, REND=.235, DAEK=-19.16, PUDE=-20.05;
/* keglens profil: [højde, radius] i tommer (den officielle form) */
const PROFIL=[[0,.9],[.06,1.0],[.16,1.06],[.75,1.414],[2.25,1.953],[3.375,2.255],[4.5,2.383],[5.875,2.281],[7.25,1.852],[8.625,1.236],[9.375,.983],[10,.898],[10.875,.935],[11.75,1.047],[12.625,1.203],[13.5,1.273],[14.1,1.18],[14.55,.98],[14.85,.62],[15,.0]];
const TP=5.8*T;                                   // tyngdepunkt
const KS=[[1.42,1.33],[2.5,1.96],[4.5,2.383],[5.8,2.27],[7.2,1.84],[8.6,1.23],[10,.898],[11.3,.985],[12.5,1.18],[13.6,1.273]].map(a=>[a[0]*T-TP,a[1]*T]);
const NS=KS.length, NR=10, RR=.156*T, RY=RR-TP, RC=.87*T;
const RIM=[];for(let i=0;i<NR;i++)RIM.push([Math.cos(i/NR*2*Math.PI)*RC,Math.sin(i/NR*2*Math.PI)*RC]);
const PLADS=[];for(let r=0;r<4;r++)for(let k=0;k<=r;k++)PLADS.push([(k-r/2)*.3048,HOVED-r*.26396]);

function krop(m,it,ia){return{x:0,y:0,z:0,qx:0,qy:0,qz:0,qw:1,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,im:1/m,m,a:1/it,b:1/ia,nx:0,ny:1,nz:0,sov:true,ude:false,id:0}}
function akse(b){const{qx,qy,qz,qw}=b;b.nx=2*(qx*qy-qw*qz);b.ny=1-2*(qx*qx+qz*qz);b.nz=2*(qy*qz+qw*qx)}

function Verden(o){
  o=Object.assign({kegleM:1.55,kugleM:6.4,my:null,kofanger:false,skub:null,ePP:.68,eBP:.68},o);
  const W={o,t:0,n:0,haendelser:[],kugle:null,kegler:[],kasser:[],rive:null};
  const p=W.kegler;
  for(let i=0;i<10;i++){const m=o.kegleM;const b=krop(m,m*.0084,m*.00122);b.id=i;b.nr=i+1;p.push(b)}
  const kb=krop(o.kugleM,.4*o.kugleM*R*R,.4*o.kugleM*R*R);kb.id=10;kb.er=1;kb.ude=true;W.kugle=kb;
  // faste kasser: x0,x1,y0,y1,z0,z1, stof (0 dæk, 1 rende, 2 sidevæg, 3 grav, 4 pude, 5 kofanger, 6 rive)
  const K=W.kasser,ks=(x0,x1,y0,y1,z0,z1,s)=>{const k={x0,x1,y0,y1,z0,z1,s,vx:0,vy:0,vz:0};K.push(k);return k};
  ks(-BB,BB,-.6,0,DAEK,6,0);
  ks(-BB-REND-.05,-BB,-.6,-.094,DAEK,6,1);ks(BB,BB+REND+.05,-.6,-.094,DAEK,6,1);
  ks(-1.3,-BB-REND,-.6,.02,-17.7,6,2);ks(BB+REND,1.3,-.6,.02,-17.7,6,2);
  ks(-1.3,-BB-REND-.015,-.6,.75,-20.6,-17.7,2);ks(BB+REND+.015,1.3,-.6,.75,-20.6,-17.7,2);
  ks(-1.3,1.3,-.7,-.24,-20.6,DAEK,3);
  ks(-1.3,1.3,-.7,1.2,-20.6,PUDE,4);
  if(o.kofanger){ks(-BB-REND,-BB+.004,-.3,.13,-17.95,.0,5);ks(BB-.004,BB+REND,-.3,.13,-17.95,.0,5)}
  const E=[.28,.1,.5,.1,.04,.72,.05], F=[.28,.14,.25,.5,.6,.05,.3];
  const EB=[.22,.12,.2,.05,.03,.72,.05], FB=[0,.1,.15,.5,.5,.03,.3];
  const C=[];let nc=0;for(let i=0;i<160;i++)C.push({});
  const set=new Map();
  function kontakt(A,B,k,px,py,pz,nx,ny,nz,dyb,e,f,key,art){
    if(nc>=C.length)return;const c=C[nc++];
    c.A=A;c.B=B;c.k=k;c.nx=nx;c.ny=ny;c.nz=nz;c.d=dyb;c.f=f;c.key=key;c.art=art;c.px=px;c.py=py;c.pz=pz;
    c.ax=px-A.x;c.ay=py-A.y;c.az=pz-A.z;if(B){c.bx=px-B.x;c.by=py-B.y;c.bz=pz-B.z}
    // tangenter
    let tx,ty,tz;if(Math.abs(ny)>.7){tx=0;ty=nz;tz=-ny}else{tx=nz;ty=0;tz=-nx}
    let l=1/Math.hypot(tx,ty,tz);c.tx=tx*=l;c.ty=ty*=l;c.tz=tz*=l;
    c.ux=ny*tz-nz*ty;c.uy=nz*tx-nx*tz;c.uz=nx*ty-ny*tx;
    c.mn=masse(c,nx,ny,nz);c.mt=masse(c,tx,ty,tz);c.mu=masse(c,c.ux,c.uy,c.uz);
    const vn=rel(c,nx,ny,nz);c.vn0=vn;c.maal=vn<-.25?-e*vn:0;c.jn=0;c.jt=0;c.ju=0;
  }
  function im1(b,rx,ry,rz,nx,ny,nz){const cx=ry*nz-rz*ny,cy=rz*nx-rx*nz,cz=rx*ny-ry*nx,d=cx*b.nx+cy*b.ny+cz*b.nz;return b.im+b.a*(cx*cx+cy*cy+cz*cz)+(b.b-b.a)*d*d}
  function masse(c,nx,ny,nz){let s=im1(c.A,c.ax,c.ay,c.az,nx,ny,nz);if(c.B)s+=im1(c.B,c.bx,c.by,c.bz,nx,ny,nz);return 1/s}
  // hastighed af A i forhold til B langs n (n peger fra B mod A)
  function rel(c,nx,ny,nz){const A=c.A;let x=A.vx+A.wy*c.az-A.wz*c.ay,y=A.vy+A.wz*c.ax-A.wx*c.az,z=A.vz+A.wx*c.ay-A.wy*c.ax;const B=c.B;
    if(B){x-=B.vx+B.wy*c.bz-B.wz*c.by;y-=B.vy+B.wz*c.bx-B.wx*c.bz;z-=B.vz+B.wx*c.by-B.wy*c.bx}else if(c.k){x-=c.k.vx;y-=c.k.vy;z-=c.k.vz}
    return x*nx+y*ny+z*nz}
  function stoed(b,rx,ry,rz,jx,jy,jz){b.vx+=jx*b.im;b.vy+=jy*b.im;b.vz+=jz*b.im;const cx=ry*jz-rz*jy,cy=rz*jx-rx*jz,cz=rx*jy-ry*jx,d=(b.b-b.a)*(cx*b.nx+cy*b.ny+cz*b.nz);b.wx+=b.a*cx+d*b.nx;b.wy+=b.a*cy+d*b.ny;b.wz+=b.a*cz+d*b.nz}
  function brug(c,j,nx,ny,nz){stoed(c.A,c.ax,c.ay,c.az,j*nx,j*ny,j*nz);if(c.B)stoed(c.B,c.bx,c.by,c.bz,-j*nx,-j*ny,-j*nz)}
  const ud=[0,0,0,0];
  function modKasse(k,x,y,z,r){ // -> dybde eller -1, normal i ud
    if(x+r<k.x0||x-r>k.x1||y+r<k.y0||y-r>k.y1||z+r<k.z0||z-r>k.z1)return -1;
    const cx=x<k.x0?k.x0:x>k.x1?k.x1:x,cy=y<k.y0?k.y0:y>k.y1?k.y1:y,cz=z<k.z0?k.z0:z>k.z1?k.z1:z;
    let dx=x-cx,dy=y-cy,dz=z-cz,d2=dx*dx+dy*dy+dz*dz;
    if(d2>r*r)return -1;
    if(d2>1e-12){const d=Math.sqrt(d2);ud[0]=dx/d;ud[1]=dy/d;ud[2]=dz/d;return r-d}
    // centrum inde i kassen: korteste vej ud
    const a=[x-k.x0,k.x1-x,k.y1-y,z-k.z0,k.z1-z];let m=2;
    if(k.s===2||k.s===5||k.s===6||k.s===4){m=0;for(let i=1;i<5;i++)if(a[i]<a[m])m=i}
    ud[0]=m===0?-1:m===1?1:0;ud[1]=m===2?1:0;ud[2]=m===3?-1:m===4?1:0;return a[m]+r}
  W.my=function(x,z){return o.my?o.my(x,z):(z>-11.5?.045:.2)};
  function find(){
    nc=0;const b=W.kugle;
    if(!b.ude){
      for(let i=0;i<K.length;i++){const k=K[i],d=modKasse(k,b.x,b.y,b.z,R);if(d<0)continue;const nx=ud[0],ny=ud[1],nz=ud[2];
        kontakt(b,null,k,b.x-nx*R,b.y-ny*R,b.z-nz*R,nx,ny,nz,d,EB[k.s],k.s===0?W.my(b.x,b.z):FB[k.s],1000+i,'k'+k.s)}
    }
    for(let i=0;i<10;i++){const a=p[i];if(a.ude)continue;
      // kugle mod kegle
      if(!b.ude&&Math.abs(a.x-b.x)<.4&&Math.abs(a.z-b.z)<.4&&Math.abs(a.y-b.y)<.45){let bd=0,bs=-1;
        for(let s=0;s<NS;s++){const h=KS[s][0],rr=KS[s][1]+R,dx=a.x+a.nx*h-b.x,dy=a.y+a.ny*h-b.y,dz=a.z+a.nz*h-b.z,d2=dx*dx+dy*dy+dz*dz;if(d2<rr*rr){const d=rr-Math.sqrt(d2);if(d>bd){bd=d;bs=s}}}
        if(bs>=0){const h=KS[bs][0],r=KS[bs][1];let dx=a.x+a.nx*h-b.x,dy=a.y+a.ny*h-b.y,dz=a.z+a.nz*h-b.z;const l=1/Math.hypot(dx,dy,dz);dx*=l;dy*=l;dz*=l;a.sov=false;
          kontakt(a,b,null,b.x+dx*(R-bd/2),b.y+dy*(R-bd/2),b.z+dz*(R-bd/2),dx,dy,dz,bd,o.eBP,.12,2000+i,'bp')}
      }
      for(let j=i+1;j<10;j++){const c=p[j];if(c.ude||(a.sov&&c.sov))continue;
        const X=a.x-c.x,Y=a.y-c.y,Z=a.z-c.z;if(X*X+Y*Y+Z*Z>.185)continue;
        let d1=0,s1=-1,t1=0,d2=0,s2=-1,t2=0;
        for(let s=0;s<NS;s++){const h=KS[s][0],r=KS[s][1],ax=X+a.nx*h,ay=Y+a.ny*h,az=Z+a.nz*h;
          // nærmeste kugle på c: projicér først
          const pr=ax*c.nx+ay*c.ny+az*c.nz;if(pr<-.17||pr>.26)continue;
          const af=ax*ax+ay*ay+az*az-pr*pr;if(af>(r+.0606)*(r+.0606))continue;
          for(let u=0;u<NS;u++){const g=KS[u][0],q=r+KS[u][1],dh=pr-g,dd=af+dh*dh;if(dd<q*q){const d=q-Math.sqrt(dd);if(d>d1){if(s1>=0&&Math.abs(s1-s)>1){d2=d1;s2=s1;t2=t1}d1=d;s1=s;t1=u}else if(d>d2&&Math.abs(s1-s)>1){d2=d;s2=s;t2=u}}}}
        for(let n=0;n<2;n++){const s=n?s2:s1,u=n?t2:t1,d=n?d2:d1;if(s<0)continue;
          const h=KS[s][0],g=KS[u][0],r=KS[s][1];let dx=X+a.nx*h-c.nx*g,dy=Y+a.ny*h-c.ny*g,dz=Z+a.nz*h-c.nz*g;const l=1/(Math.hypot(dx,dy,dz)||1);dx*=l;dy*=l;dz*=l;
          a.sov=c.sov=false;
          kontakt(a,c,null,a.x+a.nx*h-dx*(r-d/2),a.y+a.ny*h-dy*(r-d/2),a.z+a.nz*h-dz*(r-d/2),dx,dy,dz,d,o.ePP,.16,3000+i*10+j,'pp')}
      }
      if(a.sov)continue;
      for(let q=0;q<K.length;q++){const k=K[q];if(k.s===5)continue;
        if(a.x+.25<k.x0||a.x-.25>k.x1||a.y+.25<k.y0||a.y-.25>k.y1||a.z+.25<k.z0||a.z-.25>k.z1)continue;
        for(let s=0;s<NS;s++){const h=KS[s][0],r=KS[s][1],x=a.x+a.nx*h,y=a.y+a.ny*h,z=a.z+a.nz*h,d=modKasse(k,x,y,z,r);if(d<=0)continue;
          kontakt(a,null,k,x-ud[0]*r,y-ud[1]*r,z-ud[2]*r,ud[0],ud[1],ud[2],d,E[k.s],F[k.s],4000+i*20+q,'p'+k.s)}
        const{qx,qy,qz,qw}=a;
        for(let s=0;s<NR;s++){const lx=RIM[s][0],lz=RIM[s][1];
          const ax=2*(qy*lz-qz*RY),ay=2*(qz*lx-qx*lz),az=2*(qx*RY-qy*lx);
          const x=a.x+lx+qw*ax+qy*az-qz*ay,y=a.y+RY+qw*ay+qz*ax-qx*az,z=a.z+lz+qw*az+qx*ay-qy*ax,d=modKasse(k,x,y,z,RR);if(d<=0)continue;
          kontakt(a,null,k,x-ud[0]*RR,y-ud[1]*RR,z-ud[2]*RR,ud[0],ud[1],ud[2],d,E[k.s]*.7,F[k.s],4000+i*20+q,'p'+k.s)}
      }
    }
  }
  function loes(){
    for(let it=0;it<8;it++)for(let i=0;i<nc;i++){const c=C[i];
      let dj=c.mn*(c.maal-rel(c,c.nx,c.ny,c.nz)),j=c.jn+dj;if(j<0)j=0;dj=j-c.jn;c.jn=j;if(dj)brug(c,dj,c.nx,c.ny,c.nz);
      const mx=c.f*c.jn;if(mx<=0&&!c.jt&&!c.ju)continue;
      let a=c.jt-c.mt*rel(c,c.tx,c.ty,c.tz),b=c.ju-c.mu*rel(c,c.ux,c.uy,c.uz);const l=Math.hypot(a,b);if(l>mx){const s=mx/l;a*=s;b*=s}
      const da=a-c.jt,db=b-c.ju;c.jt=a;c.ju=b;if(da)brug(c,da,c.tx,c.ty,c.tz);if(db)brug(c,db,c.ux,c.uy,c.uz)}
  }
  function flyt(b){
    b.x+=b.vx*DT;b.y+=b.vy*DT;b.z+=b.vz*DT;
    const h=DT/2,{qx,qy,qz,qw,wx,wy,wz}=b;let x=qx+h*(wx*qw+wy*qz-wz*qy),y=qy+h*(wy*qw+wz*qx-wx*qz),z=qz+h*(wz*qw+wx*qy-wy*qx),w=qw-h*(wx*qx+wy*qy+wz*qz);
    const l=1/Math.hypot(x,y,z,w);b.qx=x*l;b.qy=y*l;b.qz=z*l;b.qw=w*l;if(!b.er)akse(b)}
  W.trin=function(){
    const b=W.kugle;W.t+=DT;W.n++;
    if(W.rive)W.rive(W);
    if(!b.ude){b.vy-=GR*DT;if(o.skub)o.skub(W,b,DT)}
    for(let i=0;i<10;i++){const a=p[i];if(a.ude||a.sov)continue;a.vy-=GR*DT;const f=1-.25*DT;a.wx*=f;a.wy*=f;a.wz*=f}
    find();loes();
    for(let i=0;i<nc;i++){const c=C[i];
      // lyd-hændelser: kun nye møder
      if(c.jn>.02){const s=set.get(c.key);if((s===undefined||W.n-s>10)&&c.vn0<-.12)W.haendelser.push({t:W.t,art:c.art,j:c.jn,v:-c.vn0,x:c.px,y:c.py,z:c.pz});set.set(c.key,W.n)}
      // skub fra hinanden
      const d=(c.d-.0006)*(c.B?.3:.35);if(d>0){const A=c.A,B=c.B,s=B?A.im/(A.im+B.im):1;A.x+=c.nx*d*s;A.y+=c.ny*d*s;A.z+=c.nz*d*s;if(B){const u=1-s;B.x-=c.nx*d*u;B.y-=c.ny*d*u;B.z-=c.nz*d*u}}}
    if(!b.ude){flyt(b);if(b.z<-19.7&&b.y<.05&&!b.iGrav){b.iGrav=W.t}}
    for(let i=0;i<10;i++){const a=p[i];if(a.ude||a.sov)continue;flyt(a);
      const s=a.vx*a.vx+a.vy*a.vy+a.vz*a.vz+.02*(a.wx*a.wx+a.wy*a.wy+a.wz*a.wz);
      if(s<.0009&&a.y>-.2){a.ro=(a.ro||0)+1;if(a.ro>60&&!W.rive){a.sov=true;a.vx=a.vy=a.vz=a.wx=a.wy=a.wz=0;if(a.ny>.9995){a.y=TP}}}else a.ro=0;
      if(a.y<-3||a.z<-24)a.ude=true}
  };
  W.staar=a=>!a.ude&&a.ny>.93&&a.y>TP-.03&&a.y<TP+.05&&Math.abs(a.x)<BB+.02&&a.z>DAEK-.02;
  W.stil=function(maske,rod,uro){for(let i=0;i<10;i++){const a=p[i],on=maske?maske[i]:true;a.ude=!on;a.sov=true;a.x=PLADS[i][0]+(uro?(rod()-.5)*uro:0);a.z=PLADS[i][1]+(uro?(rod()-.5)*uro:0);a.y=TP;const v=rod?rod()*Math.PI:0;a.qx=a.qz=0;a.qy=Math.sin(v);a.qw=Math.cos(v);a.vx=a.vy=a.vz=a.wx=a.wy=a.wz=0;akse(a)}};
  W.ro=()=>p.every(a=>a.ude||a.sov||a.y<-.12||a.z<DAEK-.05);
  /* kast: x (m), vinkel (rad, + = højre), fart (m/s), skru (-1..1, + = kurver mod venstre) */
  W.kast=function(k){const b=W.kugle;b.im=1/(k.m||o.kugleM);b.m=1/b.im;b.a=b.b=b.im/(.4*R*R);b.ude=false;b.iGrav=0;b.x=k.x;b.y=R+(k.h==null?.035:k.h);b.z=k.z||0;b.vx=Math.sin(k.vinkel)*k.fart;b.vz=-Math.cos(k.vinkel)*k.fart;b.vy=0;
    b.wx=-k.fart/R*.45;b.wy=0;b.wz=k.skru*SKRU;W.t=0;W.n=0;W.haendelser.length=0;set.clear()};
  return W;
}
const SKRU=32;
/* beregner kuglens vej alene (til sigtelinje og computerspiller) */
function vej(k,my,ax,slut){let x=k.x,z=k.z||0,vx=Math.sin(k.vinkel)*k.fart,vz=-Math.cos(k.vinkel)*k.fart,wx=-k.fart/R*.45,wz=k.skru*SKRU;const dt=1/120,ud=[[x,z]];let t=0;
  while(z>(slut||HOVED)&&t<8){const sx=vx+R*wz,sz=vz-R*wx,s=Math.hypot(sx,sz),m=my(x,z)*GR;
    if(s>1e-4){const f=Math.min(m*dt,s/3.5),fx=-f*sx/s,fz=-f*sz/s;vx+=fx;vz+=fz;wz+=2.5/R*fx;wx-=2.5/R*fz}
    if(ax)vx+=ax(x,z)*dt;x+=vx*dt;z+=vz*dt;t+=dt;ud.push([x,z]);if(Math.abs(x)>BB)break}
  ud.vx=vx;ud.vz=vz;ud.t=t;return ud}
G.Fysik={Verden,vej,R,T,TP,PROFIL,PLADS,HOVED,BB,REND,DAEK,PUDE,DT,HZ,SKRU,akse};
})(typeof globalThis!=='undefined'?globalThis:window);
