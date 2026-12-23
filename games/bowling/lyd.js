/* Bowling – al lyd regnes ud her (kører i en worker, så spillet ikke hakker). Ingen lydfiler. */
(function(G){
'use strict';
const PI2=Math.PI*2;
function RNG(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const buf=(sr,s)=>new Float32Array(Math.max(1,Math.round(sr*s)));
function norm(a,p){let m=0;for(const c of a)for(let i=0;i<c.length;i++){const v=Math.abs(c[i]);if(v>m)m=v}const k=p/(m||1);for(const c of a)for(let i=0;i<c.length;i++)c[i]*=k;return a}
function lp(a,sr,f){const k=1-Math.exp(-PI2*f/sr);let y=0;for(let i=0;i<a.length;i++){y+=k*(a[i]-y);a[i]=y}return a}
function hp(a,sr,f){const k=1-Math.exp(-PI2*f/sr);let y=0;for(let i=0;i<a.length;i++){y+=k*(a[i]-y);a[i]-=y}return a}
/* klangstave: dæmpede svingninger – træ, plast og bræt */
function modal(sr,len,modes,r,opt){opt=opt||{};const a=buf(sr,len);
  for(const[f,g,d]of modes){const w=PI2*f*(1+(r()-.5)*(opt.sp||.08))/sr,k=Math.exp(-1/(sr*d*(.85+r()*.3))),ph=r()*.6;let e=g*(.7+r()*.6);const c2=2*Math.cos(w);let y1=Math.sin(ph-w),y2=Math.sin(ph-2*w);
    for(let i=0;i<a.length;i++){const y=c2*y1-y2;y2=y1;y1=y;a[i]+=y*e;e*=k;if(e<1e-5)break}}
  const kn=Math.round(sr*(opt.kd||.0025)),kg=opt.k==null?.5:opt.k;let l=0;for(let i=0;i<kn*5&&i<a.length;i++){const n=(r()*2-1);l+=.55*(n-l);a[i]+=l*kg*Math.exp(-i/kn)}
  const at=Math.round(sr*(opt.at||.0004));for(let i=0;i<at;i++)a[i]*=i/at;
  const fo=Math.min(a.length,Math.round(sr*.01));for(let i=0;i<fo;i++)a[a.length-1-i]*=i/fo;return a}
/* sløjfe, der går op: resonatorer på en periodisk regn af små stød */
function sloejfe(sr,len,ex,modes){const n=Math.round(sr*len),e=ex(n),o=new Float32Array(n);
  for(const[f,g,q]of modes){const w=PI2*f/sr,R=Math.exp(-Math.PI*f/q/sr),b1=2*R*Math.cos(w),b2=-R*R,g0=g*(1-R)*2;let y1=0,y2=0;const st=n-Math.min(n,Math.round(sr*.6));
    for(let i=st;i<n;i++){const y=e[i]+b1*y1+b2*y2;y2=y1;y1=y}for(let i=0;i<n;i++){const y=e[i]+b1*y1+b2*y2;y2=y1;y1=y;o[i]+=(y-0)*g0}}
  return o}
const S={};
/* kegle mod kegle: det klassiske, hule "klok" */
S.klak=(sr,r,v)=>{const b=[1,1.07,.94,1.13,.98,1.03,.9,1.1,1.16,.96][v%10];return[modal(sr,.34,[[405*b,.30,.05],[742*b,1,.052],[1118*b,.85,.040],[1690*b,.55,.028],[2440*b,.42,.018],[3520*b,.26,.011],[5100*b,.14,.007]],r,{k:.55,kd:.0016,sp:.1})]};
/* kegle mod bræt */
S.tok=(sr,r,v)=>{const b=[1,.9,1.1,.82,1.2,1.04][v%6];return[modal(sr,.4,[[128*b,.8,.07],[212*b,1,.06],[372*b,.8,.045],[590*b,.55,.034],[905*b,.4,.024],[1540*b,.2,.014],[2600*b,.09,.008]],r,{k:.3,kd:.003})]};
/* den tunge kugle rammer keglerne */
S.bold=(sr,r)=>[modal(sr,.55,[[74,.9,.1],[118,1,.085],[196,.75,.06],[402,.5,.05],[760,.75,.05],[1130,.6,.036],[1720,.4,.024],[2750,.25,.014]],r,{k:.9,kd:.004})];
/* kuglen sættes på banen */
S.drop=(sr,r)=>[modal(sr,.6,[[58,1,.11],[91,.9,.09],[143,.6,.07],[226,.35,.05],[388,.2,.035],[640,.1,.02]],r,{k:.35,kd:.005})];
S.pude=(sr,r)=>{const a=modal(sr,.9,[[46,1,.13],[72,.8,.1],[115,.4,.07],[180,.2,.05]],r,{k:.5,kd:.03});return[lp(a,sr,900)]};
S.kof=(sr,r)=>[modal(sr,.45,[[152,1,.07],[248,.8,.06],[421,.5,.045],[690,.3,.03],[1200,.12,.015]],r,{k:.3,kd:.003})];
S.rfald=(sr,r)=>{const a=modal(sr,.8,[[96,1,.1],[168,.9,.1],[287,.7,.08],[446,.5,.07],[705,.35,.05],[1180,.2,.03]],r,{k:.7,kd:.006}),b=modal(sr,.5,[[110,1,.08],[190,.8,.07],[310,.6,.06],[500,.4,.04]],r,{k:.4});const o=Math.round(sr*.13);for(let i=0;i<b.length&&i+o<a.length;i++)a[i+o]+=b[i]*.5;return[a]};
S.klonk=(sr,r)=>{const a=modal(sr,.7,[[88,1,.09],[173,.8,.08],[331,.5,.07],[712,.35,.09],[1260,.22,.08],[2210,.1,.05]],r,{k:.6,kd:.004}),o=Math.round(sr*.07);for(let i=a.length-1;i>=o;i--)a[i]+=a[i-o]*.45;return[a]};
S.klik=(sr,r)=>[modal(sr,.12,[[880,1,.02],[1500,.5,.012]],r,{k:.2,kd:.001})];
const regn=(r,sr,rate,rev,am)=>n=>{const e=new Float32Array(n),cnt=Math.round(rate*n/sr);for(let i=0;i<cnt;i++){const p=Math.floor(r()*n),u=r()*2-1;e[p]+=u*u*u*(1+am*Math.sin(PI2*rev*p/n))}return e};
/* kuglens rullen: 3 sek. = 30 omdrejninger, så farten kan styres med afspilningsfarten */
S.rul=(sr,r)=>norm([sloejfe(sr,3,regn(r,sr,5200,30,.35),[[62,1,5],[98,1.15,6],[147,1,7],[214,.8,8],[312,.55,8],[455,.34,8],[668,.2,8],[1010,.1,7],[1700,.05,5]])],.8);
S.rulslid=(sr,r)=>norm([sloejfe(sr,3,n=>{const e=regn(r,sr,900,30,.7)(n);for(let k=0;k<30;k++){const p=Math.floor((k+.13)*n/30);e[p]+=2.2;e[(p+Math.floor(sr*.004))%n]-=1.5;e[Math.floor((k+.61)*n/30)]+=.8}return e},[[118,1,9],[236,.9,12],[402,.7,14],[705,.5,14],[1240,.35,12],[2150,.2,10]])],.8);
S.rende=(sr,r)=>norm([sloejfe(sr,3,regn(r,sr,1600,30,.8),[[104,1,12],[178,1.1,16],[292,1,18],[437,.75,18],[676,.5,16],[1100,.25,12]])],.8);
/* maskineriet bag keglerne */
S.motor=(sr,r)=>{const n=Math.round(sr*2),a=new Float32Array(n);for(let h=1;h<14;h++){const g=(h%2?1:.55)/h,p=r()*PI2;for(let i=0;i<n;i++)a[i]+=g*Math.sin(PI2*50*h*i/sr+p)*(1+.25*Math.sin(PI2*(2+h%3)*i/n))}
  const b=sloejfe(sr,2,regn(r,sr,700,24,.9),[[410,1,8],[890,.8,8],[1650,.5,8]]);norm([a],.5);norm([b],.35);for(let i=0;i<n;i++)a[i]+=b[i];return norm([lp(a,sr,2200)],.7)};
S.nordlys=(sr,r)=>{const n=sr,a=new Float32Array(n);for(const[h,g]of[[1,1],[2,.35],[3,.7],[5,.45],[7,.3],[9,.2],[13,.14],[21,.08]])for(let i=0;i<n;i++)a[i]+=g*Math.sin(PI2*100*h*i/sr+h);return norm([a],.5)};
/* rum */
S.rum=(sr,r,v)=>{const L=[1.25,1.5,1.7,1.35][v]||1.5,n=Math.round(sr*L),o=[];for(let c=0;c<2;c++){const a=new Float32Array(n);let l=0;for(let i=0;i<n;i++){const t=i/sr,k=.62*Math.exp(-t*2.2)+.05;l+=k*((r()*2-1)-l);a[i]=l*Math.exp(-t*6.9/L)*(t<.012?t/.012:1)/Math.sqrt(k)}
    for(let e=0;e<9;e++){const p=Math.round(sr*(.007+e*.0085+r()*.007));a[p]+=(r()<.5?-1:1)*.9*Math.exp(-e*.25)}hp(a,sr,90);o.push(a)}return norm(o,.6)};
/* ---- stemmer ---- */
const VOK=[[730,1090,2440],[530,1840,2480],[390,1990,2550],[270,2290,3010],[570,840,2410],[440,1020,2240],[300,870,2240],[660,1720,2410],[400,1600,2300]];
function stemme(out,sr,t0,syl,f0,g,pan,r,kvinde){ // syl: [længde, vokalA, vokalB, tone0, tone1, styrke, hvislen]
  const n=out[0].length,sc=kvinde,gl=Math.cos(pan*Math.PI/2),gr=Math.sin(pan*Math.PI/2);let pos=Math.floor(t0*sr),ph=0,lpv=0;const y=[0,0,0,0,0,0];
  for(const[d,va,vb,p0,p1,st,hv]of syl){const m=Math.floor(d*sr);let c=[];const A=VOK[va],B=VOK[vb];
    for(let i=0;i<m;i++){const u=i/m;if(i%48===0){c=[];for(let q=0;q<3;q++){const f=(A[q]+(B[q]-A[q])*u)*sc,R=Math.exp(-Math.PI*(70+q*45)/sr);c.push(2*R*Math.cos(PI2*f/sr),-R*R,(1-R)*[2.2,1.4,.8][q])}}
      const f=f0*(p0+(p1-p0)*u)*(1+.012*Math.sin(i*PI2*5.3/sr));ph+=f/sr;if(ph>=1)ph-=1;
      const saw=(ph<.62?ph/.62:(1-ph)/.38)*2-1;const no=(r()*2-1)*.12;const env=Math.min(1,u*7)*Math.min(1,(1-u)*4)*st;let x=(saw-lpv);lpv=saw;x=x*7+no;let s=0;
      for(let q=0;q<3;q++){const v=x*c[q*3+2]+c[q*3]*y[q*2]+c[q*3+1]*y[q*2+1];y[q*2+1]=y[q*2];y[q*2]=v;s+=v}
      if(hv&&u<.25)s+=(r()*2-1)*.5*(1-u*4);
      const k=((pos+i)%n+n)%n,w=s*env*g;out[0][k]+=w*gl;out[1][k]+=w*gr}
    pos+=m}
  return pos/sr}
S.snak=(sr,r)=>{const L=17,o=[buf(sr,L),buf(sr,L)];for(let p=0;p<15;p++){const ty=r(),f0=ty<.5?98+r()*34:ty<.85?185+r()*45:265+r()*50,k=ty<.5?1:ty<.85?1.15:1.3,pan=r(),g=.35+r()*.65;let t=r()*4;
    while(t<L-.4){const n=3+Math.floor(r()*9),syl=[];let b=1.12+r()*.12;for(let i=0;i<n;i++){const a=Math.floor(r()*9);const e=b*(1+(r()-.5)*.16);syl.push([.09+r()*.13,a,Math.floor(r()*9),e,e*(.92+r()*.12),.5+r()*.5,r()<.35]);if(r()<.2)syl.push([.03+r()*.05,a,a,e,e,.02,0]);b-=.035}
      t=stemme(o,sr,t,syl,f0,g,pan,r,k)+.3+r()*3.2}
    if(r()<.45){const tt=r()*L,q=4+Math.floor(r()*4),sy=[];for(let i=0;i<q;i++){sy.push([.09,0,0,1.5-i*.06,1.3-i*.06,.9-.08*i,1]);sy.push([.07,0,0,1,1,.02,0])}stemme(o,sr,tt,sy,f0*1.2,g*.9,pan,r,k)}}
  return norm(o,.8)};
S.jubel=(sr,r,v)=>{const L=2.6,o=[buf(sr,L+.6),buf(sr,L+.6)];for(let p=0;p<16;p++){const h=r(),f0=(h<.45?150:h<.8?250:340)*(1+r()*.25),k=h<.45?1:h<.8?1.15:1.3,t=.04+r()*r()*.55,ju=r();
    const sy=ju<.45?[[.12,3,0,.8,1.15,.8,0],[.5+r()*.9,0,0,1.3,1.0,1,0]]:ju<.75?[[.35,6,6,1.0,1.7,.9,1],[.4+r()*.5,6,6,1.75,1.45,.9,0]]:[[.9+r()*.7,1,7,1.15,1.3,.9,0]];stemme(o,sr,t,sy,f0,.5+r()*.5,r(),r,k)}
  klap(o,sr,r,.15,L,26,.55);return norm(o,.85)};
S.aah=(sr,r)=>{const o=[buf(sr,1.9),buf(sr,1.9)];for(let p=0;p<9;p++){const h=r(),f0=(h<.5?125:h<.85?215:290)*(1+r()*.2),k=h<.5?1:h<.85?1.15:1.3;stemme(o,sr,.03+r()*.22,[[.22,5,4,1.05,1.12,.8,0],[.55+r()*.5,4,5,1.1,.74,.9,0]],f0,.5+r()*.5,r(),r,k)}return norm(o,.7)};
function klap(o,sr,r,t0,t1,folk,g){for(let p=0;p<folk;p++){const f=950+r()*1100,rate=3.6+r()*2.2,pan=r(),gg=g*(.4+r()*.6),sl=t0+(t1-t0)*(.55+r()*.45);let t=t0+r()*.4;while(t<sl){const n=Math.round(sr*.028),i0=Math.floor(t*sr),w=PI2*f*(1+(r()-.5)*.1)/sr,R=.86,b1=2*R*Math.cos(w),fd=Math.min(1,(sl-t)*2);let y1=0,y2=0;for(let i=0;i<n&&i0+i<o[0].length;i++){const x=(r()*2-1)*Math.exp(-i/(sr*.0045));const y=x+b1*y1-R*R*y2;y2=y1;y1=y;o[0][i0+i]+=y*gg*fd*.16*(1-pan);o[1][i0+i]+=y*gg*fd*.16*pan}t+=1/rate*(1+(r()-.5)*.25)}}}
S.klap=(sr,r)=>{const o=[buf(sr,2.6),buf(sr,2.6)];klap(o,sr,r,.02,2.3,18,1);return norm(o,.7)};
/* strike-klokker */
S.ding=(sr,r,v)=>{const a=buf(sr,2.2),t=v===2?[0,4,7,12,16,19,24]:v===1?[0,4,7,12]:[0,7];t.forEach((s,i)=>{const f=523.25*Math.pow(2,s/12),i0=Math.round(sr*i*.075);for(const[m,g,d]of[[1,1,.5],[2.01,.4,.3],[3.02,.22,.18],[5.4,.1,.08]]){const w=PI2*f*m/sr;for(let j=0;j+i0<a.length;j++){const e=Math.exp(-j/(sr*d));if(e<.001)break;a[j+i0]+=Math.sin(w*j)*g*e*Math.min(1,j/60)}}});return norm([a],.7)};
/* ---- musikken i højttalerne: fire egne numre ---- */
const hz=m=>440*Math.pow(2,(m-69)/12);
S.musik=(sr,r,v)=>{
  const bpm=[132,104,120,152][v],sv=[.0,.12,0,.33][v],B=60/bpm,takt=[16,16,16,12][v],L=takt*4*B,n=Math.round(sr*L),o=new Float32Array(n);
  const tid=b=>{const h=Math.floor(b),f=b-h;return(h+(sv&&f>=.45&&f<.55?.5+sv/2:f))*B};
  const put=(t,len,fn)=>{const i0=Math.round(t*sr),m=Math.round(len*sr);for(let i=0;i<m;i++)o[(i0+i)%n]+=fn(i/sr,i)};
  const bas=(b,m,d,g)=>{const f=hz(m),w=PI2*f;let y=0;const k=v===2?.16:.09;put(tid(b),d*B+.05,t=>{const e=Math.min(1,t*160)*Math.exp(-t*(v===3?3.2:2))*Math.min(1,Math.max(0,(d*B+.05-t)*30));const s=v===2?((t*f)%1)*2-1:Math.sin(w*t)+.5*Math.sin(2*w*t)+.22*Math.sin(3*w*t);y+=k*(s-y);return y*e*g*(v===2?1.1:.75)})};
  const streng=(b,m,d,g,bl)=>{const f=hz(m),N=Math.max(2,Math.round(sr/f)),q=new Float32Array(N);let l=0;for(let i=0;i<N;i++){l+=.6*((r()*2-1)-l);q[i]=l}let p=0,la=0;put(tid(b),d*B+.25,t=>{const x=q[p],nx=q[(p+1)%N];q[p]=(x*.5+nx*.5)*(bl||.996);p=(p+1)%N;return x*g*1.6*Math.min(1,Math.max(0,(d*B+.25-t)*12))})};
  const kl=(b,m,d,g)=>{const f=hz(m);put(tid(b),d*B+.4,t=>{const e=Math.exp(-t*2.6)*Math.min(1,t*300)*Math.min(1,Math.max(0,(d*B+.4-t)*8));return(Math.sin(PI2*f*t+1.1*Math.exp(-t*7)*Math.sin(PI2*f*2*t))+.25*Math.sin(PI2*f*4*t)*Math.exp(-t*16))*e*g})};
  const mar=(b,m,g)=>{const f=hz(m);put(tid(b),.5,t=>(Math.sin(PI2*f*t)*Math.exp(-t*8)+.35*Math.sin(PI2*f*3.93*t)*Math.exp(-t*26))*g*Math.min(1,t*500))};
  const org=(b,m,d,g)=>{const f=hz(m);put(tid(b),d*B,t=>{const e=Math.min(1,t*90)*Math.min(1,Math.max(0,(d*B-t)*50)),w=PI2*f*t+.05*Math.sin(PI2*6.4*t);return(Math.sin(w)+.7*Math.sin(2*w)+.4*Math.sin(3*w)+.25*Math.sin(4*w))*e*g*.45})};
  const syn=(b,m,d,g)=>{const f=hz(m);let y=0,y2=0;put(tid(b),d*B+.1,t=>{const e=Math.min(1,t*60)*Math.min(1,Math.max(0,(d*B+.1-t)*12)),s=((t*f)%1)+((t*f*1.006)%1)-1,k=.1+.25*Math.exp(-t*5);y+=k*(s-y);y2+=k*(y-y2);return y2*e*g*1.4})};
  const st=(b,g)=>put(tid(b),.22,t=>Math.sin(PI2*(46*t+9*(1-Math.exp(-t*28))))*Math.exp(-t*13)*g);
  const li=(b,g)=>{let y=0;put(tid(b),.2,t=>{const x=r()*2-1;y+=.45*(x-y);return((x-y)*.6*Math.exp(-t*22)+Math.sin(PI2*190*t)*.5*Math.exp(-t*30))*g})};
  const ha=(b,g,d)=>{let y=0;put(tid(b),.12,t=>{const x=r()*2-1;y+=.6*(x-y);return(x-y)*Math.exp(-t*(d||60))*g})};
  if(v===3){ // rock'n'roll i A, 12 takter
    const A=[45,45,45,45,50,50,45,45,52,50,45,52];
    A.forEach((c,t)=>{const b=t*4,g=[0,4,7,9,10,9,7,4];for(let i=0;i<4;i++){bas(b+i,c-12+[0,4,7,9][i]+(t===11&&i===3?-1:0),.9,.55);bas(b+i+.5,c-12+[0,4,7,9][i],.4,.3)}
      for(let i=0;i<4;i++){const s=i%2?9:7;for(const h of[0,.5]){streng(b+i+h,c+7,.3,.16,.985);streng(b+i+h,c+s+7,.3,.16,.985)}ha(b+i,.22);ha(b+i+.5,.15);if(i%2)li(b+i,.5);else st(b+i,.7)}
      org(b+.5,c+16,.3,.12);org(b+.5,c+19,.3,.12);org(b+2.5,c+16,.3,.12);org(b+2.5,c+22,.3,.12)});
    const M=[[0,69,.5],[.5,72,.5],[1,73,.5],[1.5,76,1],[3,78,.5],[3.5,76,.5],[4,73,1],[5.5,69,1.2],[8,69,.5],[8.5,72,.5],[9,73,.5],[9.5,76,.5],[10,79,1],[11.5,76,.5],[12,78,1.8],[16,74,.5],[16.5,77,.5],[17,78,.5],[17.5,81,1],[19,83,.5],[19.5,81,.5],[20,78,1],[21.5,74,1.4],[24,69,.5],[24.5,72,.5],[25,73,.5],[25.5,76,1],[27,73,.5],[27.5,69,.5],[28,64,1.8],[32,76,.5],[32.5,80,.5],[33,83,1],[34.5,80,.5],[35,76,1],[36,74,.5],[36.5,78,.5],[37,81,1],[38.5,78,.5],[39,74,1],[40,73,.5],[40.5,72,.5],[41,69,1.5],[43,69,.5],[43.5,71,.5],[44,71,.5],[45,68,.5],[46,64,1.2]];
    for(const[b,m,d]of M){streng(b,m,d,.42,.9965);streng(b,m-12,d,.12,.994)}
  }else if(v===1){ // blød lounge
    const C=[[62,65,69,72],[67,71,74,77],[60,64,67,71],[57,60,64,67]],P=[38,43,36,33];
    for(let t=0;t<16;t++){const c=C[t%4],p=P[t%4],b=t*4;bas(b,p,1.3,.7);bas(b+1.5,p+12,.4,.4);bas(b+2.5,p+7,.9,.55);bas(b+3.5,p+(t%2?2:-1)+3,.4,.35);
      for(const m of c){kl(b,m,1.4,.085);kl(b+1.5,m,.5,.06);if(t%2)kl(b+3,m,.8,.06)}
      for(let i=0;i<4;i++){ha(b+i,.1);ha(b+i+.5,.14,40);if(i%2)li(b+i,.28)}st(b,.6);st(b+2.5,.45)}
    const M=[[0,81,1],[1.5,79,.5],[2,77,1.5],[4,74,.5],[4.5,77,.5],[5.5,79,2],[8,76,1],[9.5,74,.5],[10,71,1.5],[12,72,.5],[12.5,76,.5],[13.5,79,2]];for(let k=0;k<2;k++)for(const[b,m,d]of M){kl(b+16+k*32,m,d,.17);if(k)kl(b+16+k*32+.25,m+12,d,.05)}
  }else if(v===2){ // synth
    const P=[33,33,29,31,33,33,36,31],C=[[57,60,64],[57,60,64],[57,60,65],[55,59,62],[57,60,64],[57,60,64],[55,60,64],[55,59,62]];
    for(let t=0;t<16;t++){const p=P[t%8],c=C[t%8],b=t*4;for(let i=0;i<8;i++)bas(b+i/2,p+(i%2?12:0),.42,.42);for(const m of c)syn(b,m,3.7,.07);for(let i=0;i<4;i++){st(b+i,.62);if(i%2)li(b+i,.55);ha(b+i+.5,.2,34);ha(b+i+.25,.08);ha(b+i+.75,.08)}
      for(let i=0;i<8;i++){const m=c[[0,1,2,1,0,2,1,2][i]]+12;mar(b+i/2,m,.1)}}
    const M=[[0,76,1.4],[1.5,74,.5],[2,72,1],[3,69,1],[4,72,1.4],[5.5,74,.5],[6,76,1.8],[8,77,1.4],[9.5,76,.5],[10,72,1.8],[12,74,1.4],[13.5,71,.5],[14,67,1.8]];for(let k=0;k<2;k++)for(const[b,m,d]of M)syn(b+16+k*32,m+(k&&b>=8?0:0),d,.2);
  }else{ // glad børnemelodi
    const P=[48,53,55,48,48,57,55,48],C=[[64,67,72],[65,69,72],[67,71,74],[64,67,72],[64,67,72],[64,69,72],[65,71,74],[64,67,72]];
    for(let t=0;t<16;t++){const p=P[t%8],c=C[t%8],b=t*4;bas(b,p-12,.8,.6);bas(b+2,p-5,.8,.5);for(const i of[1,3])for(const m of c)streng(b+i,m,.2,.13,.97);st(b,.45);st(b+2,.4);ha(b+1,.2,45);ha(b+3,.2,45);ha(b+2.5,.1);if(t%4===3)li(b+3,.3)}
    const M=[[0,79,.5],[.5,76,.5],[1,72,.5],[1.5,76,.5],[2,79,1],[3,84,1],[4,81,.5],[4.5,77,.5],[5,72,.5],[5.5,77,.5],[6,81,1.5],[8,79,.5],[8.5,74,.5],[9,71,.5],[9.5,74,.5],[10,79,1],[11,83,1],[12,84,.5],[12.5,79,.5],[13,76,.5],[13.5,79,.5],[14,72,1.5],[16,72,.5],[16.5,74,.5],[17,76,1],[18,79,.5],[18.5,76,.5],[19,72,1],[20,69,.5],[20.5,72,.5],[21,76,1],[22,81,1.5],[24,79,.5],[24.5,77,.5],[25,74,1],[26,71,.5],[26.5,74,.5],[27,77,1],[28,76,.5],[28.5,74,.5],[29,72,1.5]];
    for(let k=0;k<2;k++)for(const[b,m]of M)mar(b+k*32,m,k?.3:.26)}
  hp(o,sr,60);return norm([o],.8)};
const FROE={klak:11,tok:21,bold:31,drop:41,pude:51,kof:61,rfald:71,klonk:81,klik:91,rul:101,rulslid:111,rende:121,motor:131,nordlys:141,rum:151,snak:161,jubel:171,aah:181,klap:191,ding:201,musik:211};
G.Lyd={lav(navn,sr,v){v=v||0;const a=S[navn](sr,RNG(FROE[navn]*7919+v*104729),v);if(!/rul|rende|motor|nordlys|rum|snak|jubel|aah|klap|ding|musik/.test(navn))norm(a,.9);return a}};
if(typeof WorkerGlobalScope!=='undefined'&&G instanceof WorkerGlobalScope)G.onmessage=e=>{for(const[n,sr,v]of e.data){const ch=G.Lyd.lav(n,sr,v);G.postMessage({n,v:v||0,sr,ch},ch.map(c=>c.buffer))}};
})(typeof globalThis!=='undefined'?globalThis:self);
