(()=>{'use strict';try{
const T=window.THREE,G=window.GLSL,$=s=>document.querySelector(s),OPT=window.__OPT||{};
const V3=T.Vector3,PI=Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,inv=(a,b,x)=>clamp((x-a)/(b-a)),smooth=t=>t*t*(3-2*t),smoother=t=>t*t*t*(t*(t*6-15)+10),out=(t,p=3)=>1-Math.pow(1-t,p),inout=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back=t=>{const c=1.25;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};

/* ───── 名字就是锁 ─────
   六个字母六颗弹子，弹子长短＝字母在字母表里的位置；钥匙的齿形由弹子反推。 */
const NAME='KSLKEY',IDX=[...NAME].map(c=>c.charCodeAt(0)-64),LEN=IDX.map(i=>.7+(i-5)/20*1.6);
const R=1.6,PR=.31,TIPH=.29,TIPR=.085,YB=-1.15,YT=.95,TIP=-3.62,REST=-.92,TRAVEL=7.4,WY=-R,PX=IDX.map((_,i)=>i-2.5);
const cuts=PX.map((x,i)=>({x,h:R-LEN[i]}));
function prof(x){if(x<TIP)return -9;let y=YT;for(const c of cuts)y=Math.min(y,c.h+2.05*Math.max(0,Math.abs(x-c.x)-.17));return Math.min(y,-1.0+(x-TIP)*1.5)}
const cone=u=>Math.max(0,Math.abs(u)-TIPR)*(TIPH/(PR-TIPR));
function tipAt(i,d){let y=REST;for(let u=-.3;u<=.301;u+=.05)y=Math.max(y,prof(PX[i]-d+u)-cone(u));return y}

const cv=$('#c'),ren=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false,depth:false,failIfMajorPerformanceCaveat:!OPT.soft});
ren.toneMapping=T.NoToneMapping;ren.outputColorSpace=T.LinearSRGBColorSpace;ren.autoClear=true;ren.setClearColor(0,1);
const HF=T.HalfFloatType,rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:HF,depthBuffer:false,...o});
const U={uT:{value:0},uDawn:{value:0},uSun:{value:new V3(0,.28,-1).normalize()},uNoise:{value:null},uWave:{value:null}};

/* ───── 全屏小工具 ───── */
const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const fsM=new T.Mesh(tri,null);fsM.frustumCulled=false;const fsS=new T.Scene();fsS.add(fsM);const fsC=new T.Camera();
const VS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(fs,uniforms,x={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false,...x});
const blit=(m,t)=>{fsM.material=m;ren.setRenderTarget(t);ren.render(fsS,fsC)};

/* 噪声与水纹各烤一张，之后只取样 */
const nRT=rt(512,512,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4});
const wRT=nRT.clone();
const NOISE=G.hash+`
varying vec2 vUv;
float gn(vec2 p,float per){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);vec2 o=vec2(0,1);
 #define GG(k) dot(normalize(h2(mod(i+k,per))*2.-.9999),f-k)
 return mix(mix(GG(o.xx),GG(o.yx),u.x),mix(GG(o.xy),GG(o.yy),u.x),u.y);}
float fb(vec2 p,float per){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*gn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
float wo(vec2 p,float per){vec2 i=floor(p),f=fract(p);float d=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),q=o+h2(mod(i+o,per))-f;d=min(d,dot(q,q));}return sqrt(d);}
`;
blit(pass(NOISE+`void main(){vec2 u=vUv;float r=fb(u*4.,4.)*.95+.5,b=fb(u*4.+7.,4.)*.95+.5,a=fb(u*12.,12.)*.95+.5;float w=1.-(wo(u*8.,8.)*.62+wo(u*16.,16.)*.30+wo(u*32.,32.)*.16);gl_FragColor=vec4(r,w,b,a);}`,{}),nRT);
blit(pass(NOISE+`float H(vec2 u){float a=fb(u*6.,6.),b=1.-abs(fb(u*10.+3.,10.))*2.;return a*.6+b*.16+fb(u*24.,24.)*.12;}void main(){float e=1./512.;gl_FragColor=vec4((H(vUv+vec2(e,0.))-H(vUv-vec2(e,0.)))*24.,(H(vUv+vec2(0.,e))-H(vUv-vec2(0.,e)))*24.,0.,1.);}`,{}),wRT);
U.uNoise.value=nRT.texture;U.uWave.value=wRT.texture;

/* ───── 环境光：棚里一套，天亮后一套 ───── */
const pm=new T.PMREMGenerator(ren);
function envOf(body,uniforms){const s=new T.Scene(),m=new T.Mesh(new T.SphereGeometry(10,48,32),new T.ShaderMaterial({side:T.BackSide,uniforms,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vD;'+body}));s.add(m);const t=pm.fromScene(s,0,.1,50);m.geometry.dispose();m.material.dispose();return t.texture}
const envA=envOf(G.studio+'void main(){gl_FragColor=vec4(studio(normalize(vD)),1.);}',{});
const envB=envOf(G.dawnMetal+'void main(){gl_FragColor=vec4(dawnMetal(normalize(vD)),1.);}',{});

/* ───── 场景 ───── */
const sc=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.1,900),RED=(r,g,b)=>new T.Color().setRGB(r,g,b);
const skyM=new T.Mesh(tri,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,uIP:{value:new T.Matrix4()},uCW:{value:new T.Matrix4()}},
 vertexShader:'uniform mat4 uIP,uCW;varying vec3 vD;void main(){vec4 p=uIP*vec4(position.xy,1.,1.);vD=mat3(uCW)*(p.xyz/p.w);gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:G.sky+'varying vec3 vD;void main(){gl_FragColor=vec4(sky(normalize(vD)),1.);}'}));
skyM.frustumCulled=false;skyM.renderOrder=-100;sc.add(skyM);
const patch=(m,...f)=>{m.onBeforeCompile=s=>f.forEach(g=>g(s));const k=f.map(g=>g.key).join('|');m.customProgramCacheKey=()=>k;return m};
const pf=(key,g)=>Object.assign(g,{key});
// 海上的雾
const mistP=k=>pf('mist'+k,s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;\n'+G.sky).replace('#include <opaque_fragment>',`#include <opaque_fragment>\nif(uDawn>0.)gl_FragColor.rgb=mist(gl_FragColor.rgb,vWP,${k.toFixed(2)});`)});
// 近处的灯：反射方向随位置偏一点，平的钥匙面上才会有光带扫过去
const uOff={value:new V3()},O0={value:new V3()};
const nearP=(k,off=O0)=>pf('near'+k+(off===uOff),s=>{s.uniforms.uOff=off;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvLP=(modelMatrix*q).xyz;}');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;uniform vec3 uOff;').replace('#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.split('envMapRotation * reflectVec, roughness').join(`envMapRotation * normalize( reflectVec + (vLP-uOff) * ${k.toFixed(3)} ), roughness`))});

// 弹子：车床车出来的，长短可变（翻上去之后会长成塔）
const SEG=72;
class Pin{constructor(i){this.i=i;this.L=0;this.g=new T.BufferGeometry();const S=this.rows(1,0).length-1,n=S*2*(SEG+1);this.p=new Float32Array(n*3);this.n=new Float32Array(n*3);this.a=new Float32Array(n*4);const ix=[];
  for(let s=0;s<S;s++)for(let j=0;j<SEG;j++){const a=s*2*(SEG+1)+j,b=a+SEG+1;ix.push(a,a+1,b,b,a+1,b+1)}
  this.g.setAttribute('position',new T.BufferAttribute(this.p,3));this.g.setAttribute('normal',new T.BufferAttribute(this.n,3));this.g.setAttribute('aT',new T.BufferAttribute(this.a,4));this.g.setIndex(ix);this.g.boundingSphere=new T.Sphere(new V3(0,2,0),9)}
 rows(L,g){const r=PR,c=.022,hb=lerp(L-TIPH,Math.max(.80,L*.92),g),q=smooth(clamp(g*5)),r2=lerp(r,.225,q),r3=lerp(r,.150,q),r4=lerp(r,.088,q),t2=g*L*.52,t3=g*L*.40,cn=lerp(TIPH,.34,g),nd=g*(.34+L*.22),y2=hb+t2,y3=y2+t3,y4=y3+cn;this.top=y4+nd;
  return[[0,0],[r-.03,0],[r,.03,,1],[r,hb-c-.05],[r-.02*(1-q),hb-c-.035],[r,hb-c],[r-c*q,hb],[r2,hb,hb,1],[r2,y2-c*q],[r2-c*q,y2],[r3,y2,y2,1],[r3,y3-c*q],[r3-c*q*.6,y3],[r4,y3,y3,0],[lerp(TIPR,.030,q),y4-.03],[lerp(TIPR*.62,.026,q),y4],[lerp(TIPR*.4,.014,q),y4+nd*.98],[0,y4+nd]]}
 set(L,t=0){if(Math.abs(L-this.L)<1e-4&&t===this.t)return;this.L=L;this.t=t;const P=this.rows(L,t),{p,n,a}=this;let o=0,u=0;for(let s=0;s<P.length-1;s++){const[r0,y0,bs,fc]=P[s],[r1,y1]=P[s+1];let nr=y1-y0,ny=r0-r1;const l=Math.hypot(nr,ny)||1;nr/=l;ny/=l;for(const[r,y]of[P[s],P[s+1]])for(let j=0;j<=SEG;j++){const h=j/SEG*PI*2,sx=Math.sin(h),cz=Math.cos(h);p[o]=r*sx;p[o+1]=y;p[o+2]=r*cz;n[o]=nr*sx;n[o+1]=ny;n[o+2]=nr*cz;o+=3;a[u]=this.i;a[u+1]=t;a[u+2]=bs===undefined?9:y-bs;a[u+3]=fc||0;u+=4}}
  for(const k of['position','normal','aT'])this.g.attributes[k].needsUpdate=true}}
/* ───── 字母：像雕刻机走一刀刻出来的 ───── */
const letters=(()=>{const c=document.createElement('canvas'),S=256;c.width=S*8;c.height=S;const x=c.getContext('2d');x.lineCap='round';x.lineJoin='round';x.lineWidth=21;x.strokeStyle='#fff';const D={K:'M.25,.1L.25,.9M.77,.1L.25,.58M.43,.42L.79,.9',S:'M.76,.27C.70,.03,.25,.04,.25,.30C.25,.56,.77,.43,.77,.70C.77,.97,.29,.97,.23,.72',L:'M.28,.1L.28,.9L.77,.9',E:'M.75,.1L.28,.1L.28,.9L.77,.9M.28,.5L.67,.5',Y:'M.21,.1L.5,.52L.79,.1M.5,.52L.5,.9'};
  [...NAME].forEach((ch,i)=>{x.save();x.translate(i*S,0);const p=D[ch].replace(/(\d*\.\d+)/g,m=>(m*S).toFixed(1));x.stroke(new Path2D(p));x.restore()});const t=new T.CanvasTexture(c);t.anisotropy=8;t.generateMipmaps=true;return t})();

// 立面：竖肋、楼层、一格一格的窗。名字的字母由亮着的窗拼出来
const uF={uLet:{value:letters},uLit:{value:0},uRing:{value:[0,0,0,0,0,0]},uSay:{value:[0,0,0,0,0,0]},uYaw:{value:[0,0,0,0,0,0]}};
const facadeP=pf('facade',s=>{Object.assign(s.uniforms,uF);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aT;varying vec3 vOP,vON;varying vec4 vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;vT=aT;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vOP,vON;varying vec4 vT;uniform sampler2D uLet;uniform float uLit,uRing[6],uSay[6],uYaw[6];
float hw(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
int fI=int(vT.x+.5);float fG=smoothstep(.02,.4,vT.y)*vT.w*smoothstep(.5,.1,abs(vON.y));
float fA=(atan(vOP.x,vOP.z)-uYaw[fI])*${(44/(2*PI)).toFixed(5)},fY=vOP.y/.036,fD=fract(fA)-.5,fV=fract(fY);
float fP=max(fwidth(fA),fwidth(fY)),fK=fG*(1.-smoothstep(.30,.85,fP));
float fin=smoothstep(.27,.33,abs(fD)),pane=smoothstep(.31,.24,abs(fD))*smoothstep(.10,.20,fV)*smoothstep(.90,.80,fV);
diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.62,.50,.46),vec3(.16,.13,.17),pane),fK);`)
 .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,mix(.30,.10,pane),fK);`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 tg=normalize((viewMatrix*vec4(normalize(vec3(vOP.z,0.,-vOP.x)),0.)).xyz);float e=(fD-sign(fD)*.5)/.21;normal=normalize(normal+tg*e*.95*fin*fK);}`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{vec2 fc=floor(vec2(fA,fY));float r1=hw(fc+vT.x*13.7),r2=hw(fc*1.7+vT.x*5.1);
 vec2 lc=mix(vec2(fA,fY),fc+.5,fK)*vec2(${(2*PI*PR/44).toFixed(5)},.036),lu=vec2(lc.x/.54+.5,(lc.y-.125)/.54);
 float ib=step(0.,lu.x)*step(lu.x,1.)*step(0.,lu.y)*step(lu.y,1.)*step(8.,vT.z),lm=ib*smoothstep(.28,.52,textureLod(uLet,vec2((vT.x+lu.x)/8.,lu.y),2.6).r)*uSay[fI];
 float rf=hw(vec2(fc.y*.37,vT.x*3.1)),th=mix(.58,1.02,rf*rf*.6+rf*.4),on=smoothstep(th,th+.03,r1)*(.22+.78*r2*r2)*(1.-ib*.96),sh=mix(.42,pane,fK);
 float rise=smoothstep(0.,1.,vT.y*9.-vOP.y);
 totalEmissiveRadiance+=fG*sh*(on*uLit*rise*mix(vec3(1.5,.58,.17),vec3(1.5,.84,.40),r2)+lm*vec3(3.6,2.15,1.02)*(1.+uRing[fI]*2.4));
 totalEmissiveRadiance+=fG*vec3(1.,.40,.11)*(exp(-vT.z*7.)*.95+uRing[fI]*.42)*uLit*(.35+.65*fin);}`)});
const gold=patch(new T.MeshPhysicalMaterial({color:RED(1.0,.585,.175),metalness:1,roughness:.19,envMap:envA}),nearP(.05),mistP(1),facadeP);
const pins=LEN.map((L,i)=>{const P=new Pin(i);P.set(L);const m=new T.Mesh(P.g,gold);m.frustumCulled=false;sc.add(m);return{P,m,L}});

// 上弹子（腰鼓形）与弹簧
const steelM=()=>new T.MeshPhysicalMaterial({color:RED(.72,.72,.78),metalness:1,roughness:.22,envMap:envA}),steel=patch(steelM(),nearP(.05));
const DL=1.02,drvG=new T.LatheGeometry([[0,0],[PR-.03,0],[PR,.03],[PR,.2],[PR-.1,.27],[PR-.1,.75],[PR,.82],[PR,DL-.03],[PR-.03,DL],[0,DL]].map(a=>new T.Vector2(...a)),48);
const drv=new T.InstancedMesh(drvG,steel,6);drv.frustumCulled=false;sc.add(drv);
const sprG=(()=>{const N=7,S=N*28,K=8,rc=.215,w=.036,p=[],n=[],t=[],ix=[];for(let i=0;i<=S;i++){const f=i/S,a=f*N*2*PI;for(let j=0;j<=K;j++){const b=j/K*2*PI,cx=Math.cos(b),cy=Math.sin(b);p.push(Math.sin(a)*(rc+cx*w),cy*w,Math.cos(a)*(rc+cx*w));n.push(Math.sin(a)*cx,cy,Math.cos(a)*cx);t.push(f);if(i<S&&j<K){const q=i*(K+1)+j;ix.push(q,q+K+1,q+1,q+1,q+K+1,q+K+2)}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('aT',new T.Float32BufferAttribute(t,1));g.setIndex(ix);return g})();
const sprY=new T.InstancedBufferAttribute(new Float32Array(12),2);sprG.setAttribute('iY',sprY);
const sprMat=patch(steelM(),nearP(.05),pf('spr',s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aT;attribute vec2 iY;').replace('#include <begin_vertex>','vec3 transformed=vec3(position);transformed.y+=mix(iY.x,iY.y,aT);')}));
const spr=new T.InstancedMesh(sprG,sprMat,6);spr.frustumCulled=false;sc.add(spr);const M4=new T.Matrix4();PX.forEach((x,i)=>spr.setMatrixAt(i,M4.makeTranslation(x,0,0)));

// 挤出来的曲面默认一棱一棱的：同一点上夹角小的面把法线揉匀，棱角处仍然利落
const soften=(g,deg=38)=>{const p=g.attributes.position,n=g.attributes.normal,N=p.count,c=Math.cos(deg*PI/180),m=new Map(),o=new Float32Array(N*3),k=i=>`${Math.round(p.getX(i)*2e3)},${Math.round(p.getY(i)*2e3)},${Math.round(p.getZ(i)*2e3)}`,A=new Float32Array(N);
  const a=new V3(),b=new V3(),d=new V3();for(let f=0;f<N;f+=3){a.fromBufferAttribute(p,f);b.fromBufferAttribute(p,f+1).sub(a);d.fromBufferAttribute(p,f+2).sub(a);A[f]=A[f+1]=A[f+2]=b.cross(d).length()}
  for(let i=0;i<N;i++){const h=k(i);(m.get(h)||m.set(h,[]).get(h)).push(i)}
  for(const l of m.values())for(const i of l){let x=0,y=0,z=0;const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);for(const j of l){const jx=n.getX(j),jy=n.getY(j),jz=n.getZ(j);if(nx*jx+ny*jy+nz*jz>c){x+=jx*A[j];y+=jy*A[j];z+=jz*A[j]}}const s=Math.hypot(x,y,z)||1;o[i*3]=x/s;o[i*3+1]=y/s;o[i*3+2]=z/s}
  g.setAttribute('normal',new T.BufferAttribute(o,3));return g};
// 钥匙：竖过来看，就是一个“早”字
const KY=-.1,keyG=(()=>{const s=new T.Shape(),P=[];P.push([TIP+.18,YB]);P.push([TIP,YB+.16]);let last=null;const pts=[];for(let x=TIP+.001;x<=3.6;x+=.01)pts.push([x,prof(x)]);for(let i=0;i<pts.length;i++){if(i&&i<pts.length-1){const a=last,b=pts[i],c=pts[i+1],k1=(b[1]-a[1])/(b[0]-a[0]),k2=(c[1]-b[1])/(c[0]-b[0]);if(Math.abs(k1-k2)<.02)continue}last=pts[i];P.push(last)}
  P.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));
  const r=.16,bx0=3.62,bx1=4.78,bh=3.6,nk=.78,wx0=5.72,wx1=12.3,wh=3.15,rr=.95;
  const L=(x,y)=>s.lineTo(x,KY+y),Q=(a,b,x,y)=>s.quadraticCurveTo(a,KY+b,x,KY+y);
  L(bx0,YT-KY);L(bx0,bh-r);Q(bx0,bh,bx0+r,bh);L(bx1-r,bh);Q(bx1,bh,bx1,bh-r);L(bx1,nk+.18);Q(bx1,nk,bx1+.18,nk);L(wx0-.25,nk);Q(wx0,nk,wx0,nk+.25);L(wx0,wh-rr);Q(wx0,wh,wx0+rr,wh);L(wx1-rr,wh);Q(wx1,wh,wx1,wh-rr);
  L(wx1,-wh+rr);Q(wx1,-wh,wx1-rr,-wh);L(wx0+rr,-wh);Q(wx0,-wh,wx0,-wh+rr);L(wx0,-nk-.25);Q(wx0,-nk,wx0-.25,-nk);L(bx1+.18,-nk);Q(bx1,-nk,bx1,-nk-.18);L(bx1,-bh+r);Q(bx1,-bh,bx1-r,-bh);L(bx0+r,-bh);Q(bx0,-bh,bx0,-bh+r);L(bx0,YB-KY);
  const hole=(x0,x1,h,q)=>{const p=new T.Path();p.moveTo(x0+q,KY-h);p.lineTo(x1-q,KY-h);p.quadraticCurveTo(x1,KY-h,x1,KY-h+q);p.lineTo(x1,KY+h-q);p.quadraticCurveTo(x1,KY+h,x1-q,KY+h);p.lineTo(x0+q,KY+h);p.quadraticCurveTo(x0,KY+h,x0,KY+h-q);p.lineTo(x0,KY-h+q);p.quadraticCurveTo(x0,KY-h,x0+q,KY-h);s.holes.push(p)};
  hole(6.84,8.46,2.02,.34);hole(9.56,11.18,2.02,.34);
  const g=new T.ExtrudeGeometry(s,{depth:.34,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelOffset:-.06,bevelSegments:3,curveSegments:12});g.translate(0,0,-.17);return soften(g,34)})();
// 拉丝：钥匙面上机加工的细纹
const grain=(()=>{const n=512,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),im=x.createImageData(n,n);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let y=0;y<n;y++){let v=.5;const b=.35+.3*r();for(let i=0;i<n;i++){v=v*.965+r()*.035;const k=Math.round(255*clamp(b+(v-.5)*2.4));im.data.set([k,k,k,255],(y*n+i)*4)}}x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t})();
const rr=(x,a,b,w,h,r)=>{x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
const keyH=(()=>{const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d'),k=2048/16.1,X=v=>(v+3.7)*k,Y=v=>1024-(v+4.05)*k;x.fillStyle='#808080';x.fillRect(0,0,2048,1024);
  x.strokeStyle='#4a4a4a';x.lineWidth=.20*k;x.lineCap='round';for(const y of[-.72]){x.beginPath();x.moveTo(X(-3.9),Y(y));x.lineTo(X(3.3),Y(y));x.stroke()}
  x.strokeStyle='#5c5c5c';x.lineWidth=.05*k;for(const o of[.36])for(const[a,b,h]of[[5.72,12.3,3.15]]){x.beginPath();rr(x,X(a+o),Y(KY+h-o),(b-a-2*o)*k,(2*h-2*o)*k,(.95-o*.5)*k);x.stroke()}
  x.fillStyle='#3c3c3c';x.font=`600 ${.52*k}px "Noto Sans CJK SC",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.save();x.translate(X(4.2),Y(KY));x.rotate(-PI/2);x.letterSpacing='10px';x.fillText('kslkey.win',0,0);x.restore();
  const t=new T.CanvasTexture(c);t.repeat.set(1/16.1,k/1024);t.offset.set(3.7/16.1,4.05*k/1024);t.anisotropy=8;return t})();
const keyC=(()=>{const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d'),k=2048/16.1,X=v=>(v+3.7)*k,Y=v=>1024-(v+4.05)*k;x.fillStyle='#fff';x.fillRect(0,0,2048,1024);
  x.strokeStyle='#8d8488';x.lineWidth=.17*k;x.lineCap='round';x.beginPath();x.moveTo(X(-3.9),Y(-.72));x.lineTo(X(3.3),Y(-.72));x.stroke();x.strokeStyle='#97898a';x.lineWidth=.045*k;x.beginPath();rr(x,X(5.72+.36),Y(KY+3.15-.36),(12.3-5.72-.72)*k,(6.3-.72)*k,(.95-.18)*k);x.stroke();
  x.fillStyle='#2c2024';x.font=`600 ${.52*k}px "Noto Sans CJK SC",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.translate(X(4.2),Y(KY));x.rotate(-PI/2);x.letterSpacing='10px';x.fillText('kslkey.win',0,0);
  const t=new T.CanvasTexture(c);t.repeat.copy(keyH.repeat);t.offset.copy(keyH.offset);t.anisotropy=8;return t})();
const keyMat=()=>[new T.MeshPhysicalMaterial({color:RED(.90,.885,.90),metalness:1,roughness:.36,envMap:envA,map:keyC,bumpMap:keyH,bumpScale:5,roughnessMap:(()=>{const t=grain.clone();t.repeat.set(.10,.42);return t})(),anisotropy:.35}),new T.MeshPhysicalMaterial({color:RED(.86,.83,.86),metalness:1,roughness:.13,envMap:envA})];
const kMat=keyMat().map(m=>patch(m,nearP(.075,uOff))),key=new T.Mesh(keyG,kMat);sc.add(key);
const mMat=keyMat().map((m,i)=>{m.envMap=envB;m.bumpMap=m.map=m.roughnessMap=null;m.anisotropy=0;m.color.setRGB(...(i?[1,.62,.30]:[.34,.22,.22]));m.roughness=i?.16:.34;return patch(m,mistP(.45))}),mon=new T.Mesh(keyG,mMat);sc.add(mon);

// 锁体：一整块水晶
const bodyG=(()=>{const s=new T.Shape(),r=2.6,w=1.2,y=Math.sqrt(r*r-w*w),a=Math.atan2(y,w);s.moveTo(-w,y);s.absarc(0,0,r,PI-a,a+2*PI,false);s.lineTo(w,3.75);s.absarc(0,3.75,w,0,PI,false);s.lineTo(-w,y);const h=new T.Path();h.absarc(0,0,1.68,0,2*PI,true);s.holes.push(h);
  const g=new T.ExtrudeGeometry(s,{depth:6.8,bevelEnabled:true,bevelThickness:.1,bevelSize:.1,bevelOffset:-.1,bevelSegments:4,curveSegments:40});g.translate(0,0,-3.4);g.rotateY(PI/2);return soften(g,40)})();
const glass=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.035,metalness:0,transmission:1,thickness:.55,ior:1.42,attenuationColor:RED(1,.82,.76),attenuationDistance:9,specularIntensity:1,envMap:envA,dispersion:.5,depthWrite:false});
const body=new T.Mesh(bodyG,glass);sc.add(body);
// 玻璃里的孔壁：只剩掠射的反光
const uSh={uOn:{value:1},uK:{value:1}};
const shellMat=(k,p,tint)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uOn:uSh.uOn,uQ:{value:new T.Vector2(k,p)},uC:{value:tint}},vertexShader:'varying vec3 vN,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:G.studio+'uniform float uOn;uniform vec2 uQ;uniform vec3 uC;varying vec3 vN,vP;void main(){vec3 v=normalize(vP-cameraPosition),n=normalize(vN);float f=pow(1.-abs(dot(n,v)),uQ.y);gl_FragColor=vec4((studio(reflect(v,n))+uC*.6)*f*uQ.x*uOn,1.);}'});
const sh1=shellMat(.34,2.2,RED(.5,.3,.34)),sh2=shellMat(.42,2.6,RED(.8,.42,.30)),sh3=shellMat(.80,2.6,RED(.17,.10,.13)),up=new T.Group(),plug=new T.Group();sc.add(up,plug);
sh3.side=T.FrontSide;up.add(new T.Mesh(bodyG,sh3));
PX.forEach(x=>{const a=new T.Mesh(new T.CylinderGeometry(.35,.35,2.75,40,1,true),sh1);a.position.set(x,1.6+1.375,0);up.add(a);const b=new T.Mesh(new T.CylinderGeometry(.35,.35,2.2,40,1,true),sh1);b.position.set(x,.5,0);plug.add(b)});
{const c=new T.Mesh(new T.CylinderGeometry(1.6,1.6,6.9,72,1,true),sh2);c.rotation.z=PI/2;plug.add(c);const goldR=new T.MeshPhysicalMaterial({color:RED(1,.62,.27),metalness:1,roughness:.16,envMap:envA});for(const x of[3.46,-3.46]){const r=new T.Mesh(new T.TorusGeometry(1.64,.045,14,96),goldR);r.rotation.y=PI/2;r.position.x=x;plug.add(r)}plug.userData.ring=goldR}

/* ───── 锁身上的字 ───── */
const letMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uM:{value:letters},uI:{value:0},uE:{value:0},uA:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D uM;uniform float uI,uE,uA;varying vec2 vUv;void main(){float a=texture2D(uM,vec2((uI+vUv.x)/8.,vUv.y)).r;gl_FragColor=vec4(mix(vec3(.55,.40,.42),vec3(3.4,2.0,.95),clamp(uE,0.,1.))*(1.+max(uE-1.,0.)),a*uA);}'});
const letA=PX.map((x,i)=>{const m=new T.Mesh(new T.PlaneGeometry(.78,.78),letMat());m.material.uniforms.uI.value=i;m.position.set(x,-2.1,.15);m.renderOrder=20;sc.add(m);return m});
// 分界线：六颗弹子对齐的那条线
const shear=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uA:{value:0},uX:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uA,uX;varying vec2 vUv;void main(){float y=abs(vUv.y-.5)*2.;float a=exp(-y*y*40.)*.5+exp(-y*y*900.)*2.5;float x=smoothstep(uX,uX-.12,1.-vUv.x);gl_FragColor=vec4(vec3(1.,.62,.30)*a*x*uA*smoothstep(0.,.04,vUv.x)*smoothstep(1.,.96,vUv.x),1.);}'}));shear.scale.set(6.9,.9,1);shear.position.set(0,R,.05);shear.renderOrder=22;sc.add(shear);

/* ───── 水面 ───── */
const RIP=12,rip=Array.from({length:RIP},()=>new T.Vector4(0,0,-99,0));let ripN=0;
const uW={...U,uRefl:{value:null},uTM:{value:new T.Matrix4()},uRip:{value:rip},uWY:{value:WY}};
const water=new T.Mesh(new T.PlaneGeometry(1600,1600,1,1).rotateX(-PI/2),new T.ShaderMaterial({uniforms:uW,vertexShader:'uniform mat4 uTM;varying vec3 vP;varying vec4 vR;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vR=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:G.sky+`uniform sampler2D uRefl,uWave;uniform vec4 uRip[${RIP}];varying vec3 vP;varying vec4 vR;
 void main(){vec3 V=vP-cameraPosition;float D=length(V);V/=D;vec2 p=vP.xz;
  float near=smoothstep(34.,3.,D);
  vec2 s=texture2D(uWave,p*.040+vec2(.003,.007)*uT).rg*.016+texture2D(uWave,p*vec2(.19,.23)+vec2(-.012,.021)*uT).rg*.017+texture2D(uWave,p*vec2(.52,.61)+vec2(.021,.043)*uT).rg*.017+texture2D(uWave,p*vec2(1.55,1.9)+vec2(-.05,.10)*uT).rg*.016*near;
  float calm=.40+1.0*texture2D(uNoise,p*.013+vec2(uT*.0006,0.)).r;s*=calm;
  for(int i=0;i<${RIP};i++){vec4 r=uRip[i];float t=uT-r.z;if(t>0.&&t<7.){vec2 q=p-r.xy;float d=length(q)+1e-3,ph=d-t*1.05;s+=q/d*sin(ph*11.)*exp(-ph*ph*3.2)*exp(-t*.62)*r.w/(1.+d*.35);}}
  vec3 n=normalize(vec3(-s.x,1.,-s.y));float c=max(dot(-V,n),0.);float F=.045+.955*pow(1.-c,4.2);
  vec2 uv=vR.xy/vR.w,o=vec2(s.x*.42,s.y*1.05);float sp=mix(.050,.024,near),ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 r=vec3(0.);float ws=0.;for(int i=0;i<9;i++){float t=(float(i)+ig)/9.*2.-1.,w=1.-.72*abs(t);vec3 c=min(texture2D(uRefl,clamp(uv+o+vec2(0.,t*abs(t)*sp),.002,.998),.6).rgb,vec3(14.));r+=c*w;ws+=w;}r/=ws;
  // 太阳那一路：亮的地方再亮一点，碎成闪光
  float l=dot(r,vec3(.3,.5,.2)),gl=smoothstep(.55,1.15,l)*smoothstep(.1,.9,uDawn),tw=texture2D(uWave,p*vec2(2.1,3.4)+vec2(.09,.16)*uT).g;r*=1.+gl*(.35+3.2*smoothstep(.55,1.5,tw)*near);
  vec3 deep=mix(vec3(.010,.008,.017),vec3(.020,.026,.046),smoothstep(.1,.9,uDawn));
  vec3 col=mix(deep,r,F);col+=vec3(1.,.50,.28)*max(-s.y,0.)*.10*smoothstep(.1,.9,uDawn);
  gl_FragColor=vec4(mist(col,vP,1.),1.);}`}));
water.position.y=WY;sc.add(water);
const rCam=new T.PerspectiveCamera();const refRT=new T.WebGLRenderTarget(4,4,{type:HF,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});uW.uRefl.value=refRT.texture;
function reflect(){const f=new V3(0,0,-1).applyQuaternion(cam.quaternion),u=new V3(0,1,0).applyQuaternion(cam.quaternion);rCam.position.set(cam.position.x,2*WY-cam.position.y,cam.position.z);rCam.up.set(u.x,-u.y,u.z);rCam.lookAt(rCam.position.x+f.x,rCam.position.y-f.y,rCam.position.z+f.z);rCam.far=cam.far;rCam.updateMatrixWorld();rCam.projectionMatrix.copy(cam.projectionMatrix);
  uW.uTM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(rCam.projectionMatrix).multiply(rCam.matrixWorldInverse);
  skyM.material.uniforms.uIP.value.copy(rCam.projectionMatrix).invert();skyM.material.uniforms.uCW.value.copy(rCam.matrixWorld);
  const pl=new T.Plane().setFromNormalAndCoplanarPoint(new V3(0,1,0),new V3(0,WY,0)).applyMatrix4(rCam.matrixWorldInverse),cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=rCam.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1-.003;e[14]=cp.w;rCam.projectionMatrixInverse.copy(rCam.projectionMatrix).invert();
  water.visible=false;ren.setRenderTarget(refRT);ren.render(sc,rCam);water.visible=true}

/* ───── 飞鸟、塔尖灯、浮尘 ───── */
const birds=(()=>{const g=new T.InstancedBufferGeometry(),v=[],w=[[0,0],[.42,.10],[1,-.06]];for(const s of[-1,1])for(let i=0;i<2;i++){const[a,az]=w[i],[b,bz]=w[i+1],c0=[.13,.11,.0][i],c1=[.13,.11,.0][i+1];v.push(s*a,0,az-c0,s*a,0,az+c0,s*b,0,bz-c1,s*b,0,bz-c1,s*a,0,az+c0,s*b,0,bz+c1)}v.push(-.05,0,.26,.05,0,.26,0,0,-.30);
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));const N=13,o=[];for(let i=0;i<N;i++){const r=Math.ceil(i/2),s=i%2?1:-1;o.push(s*r*1.25+Math.sin(i*7.1)*.5,Math.sin(i*3.3)*.55-r*.06,r*1.0+Math.cos(i*5.7)*.5,i*1.7)}g.setAttribute('aO',new T.InstancedBufferAttribute(new Float32Array(o),4));g.instanceCount=N;
 const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{...U,uC:{value:new V3()},uA:{value:0}},vertexShader:'attribute vec4 aO;uniform float uT;uniform vec3 uC;varying vec3 vP;void main(){float ph=uT*(5.2+.5*sin(aO.w))+aO.w,g=smoothstep(-.2,.7,sin(uT*.35+aO.w*.7)),x=position.x,a=abs(x);vec3 p=vec3(x,(sin(ph-a*1.1)*a*.62)*g+a*.16*(1.-g)-a*a*.10,position.z)*.42;p.xz=mat2(.42,-.91,.91,.42)*p.xz;vP=p+uC+vec3(aO.x*.55+aO.z*.75,aO.y+.18*sin(uT*.6+aO.w),aO.z*.35-aO.x*.35);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',fragmentShader:G.sky+'uniform float uA;varying vec3 vP;void main(){gl_FragColor=vec4(mist(vec3(.030,.014,.022),vP,.8),uA);}'}));m.frustumCulled=false;m.renderOrder=6;sc.add(m);return m})();
const dots=(n,vs,fs,un,fill)=>{const g=new T.BufferGeometry(),a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set(fill(i),i*4);g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aO',new T.BufferAttribute(a,4));const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:un,vertexShader:'attribute vec4 aO;uniform float uT,uH;varying float vA;'+vs,fragmentShader:'varying float vA;uniform float uA;'+fs}));m.frustumCulled=false;sc.add(m);return m};
const uH={value:900},rnd=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();
const lamps=dots(6,'void main(){vec4 v=viewMatrix*vec4(aO.xyz,1.);vA=.35+.65*pow(.5+.5*sin(uT*1.5+aO.w*1.9),3.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uH*.16/-v.z,3.,64.);}','void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4((vec3(1.,.20,.08)*exp(-r*r*9.)*1.5+vec3(1.,.7,.5)*exp(-r*r*90.)*4.)*vA*uA,1.);}',{uT:U.uT,uH,uA:{value:0}},i=>[0,0,0,i]);lamps.renderOrder=23;
const dust=dots(150,'void main(){vec3 p=aO.xyz;p.x+=sin(uT*.11+aO.w*40.)*.6;p.y=mod(p.y+uT*(.04+.05*fract(aO.w*7.))+7.,14.)-7.;p.z+=cos(uT*.09+aO.w*23.)*.5;vec4 v=viewMatrix*vec4(p,1.);float b=smoothstep(1.,7.,abs(p.z));vA=(.30+.70*pow(.5+.5*sin(uT*.8+aO.w*60.),4.))*mix(1.,.10,b);gl_Position=projectionMatrix*v;gl_PointSize=uH*mix(.030,.22,b)*(.5+fract(aO.w*13.))/-v.z;}','void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.62,.34)*smoothstep(1.,.55,r)*vA*uA,1.);}',{uT:U.uT,uH,uA:{value:0}},()=>[(rnd()-.5)*26,(rnd()-.5)*14,(rnd()-.5)*18-1,rnd()]);dust.renderOrder=24;

/* ───── 后期：泛光、光束、成片 ───── */
const S={k:0,to:0,q:0,t:0,px:0,py:0,sx:0,sy:0,res:1,in:1,fade:1};
let W=1,H=1,DPR=1,main=null,bl=[],ray=[];
const TX='uniform sampler2D t;varying vec2 vUv;';
const mPre=pass(TX+'uniform vec2 px;uniform float th;vec3 S(vec2 o){vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(40.));float l=max(c.r,max(c.g,c.b));float k=clamp(l-th+.5,0.,1.);k=k*k*.5;return c*max(k,l-th)/max(l,1e-4);}float L(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}void main(){vec3 a=S(vec2(-1,-1)),b=S(vec2(1,-1)),c=S(vec2(-1,1)),d=S(vec2(1,1)),e=S(vec2(0));float A=L(a),B=L(b),C=L(c),D=L(d),E=L(e)*2.;gl_FragColor=vec4((a*A+b*B+c*C+d*D+e*E)/(A+B+C+D+E),1.);}',{t:{value:null},px:{value:new T.Vector2()},th:{value:1}});
const mDn=pass(TX+'uniform vec2 px;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=texture2D(t,vUv+px*vec2(-1,-1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,1)).rgb;gl_FragColor=vec4(c/8.,1.);}',{t:{value:null},px:{value:new T.Vector2()}});
const mUp=pass(TX+'uniform vec2 px;uniform float k;void main(){vec3 c=(texture2D(t,vUv+px*vec2(-1,-1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,1)).rgb)*2.+texture2D(t,vUv+px*vec2(-2,0)).rgb+texture2D(t,vUv+px*vec2(2,0)).rgb+texture2D(t,vUv+px*vec2(0,-2)).rgb+texture2D(t,vUv+px*vec2(0,2)).rgb;gl_FragColor=vec4(c/12.*k,1.);}',{t:{value:null},px:{value:new T.Vector2()},k:{value:1}},{blending:T.AdditiveBlending,transparent:true});
const mRayIn=pass(TX+'uniform vec2 s;uniform float a;void main(){vec3 c=min(texture2D(t,vUv).rgb,vec3(18.));float l=dot(c,vec3(.3,.5,.2));vec2 q=(vUv-s)*vec2(a,1.);gl_FragColor=vec4(c*smoothstep(.62,1.25,l)*exp(-dot(q,q)*11.),1.);}',{t:{value:null},s:{value:new T.Vector2()},a:{value:1}});
const mRay=pass(TX+'uniform vec2 s;uniform float k;void main(){vec2 d=(s-vUv)*k;vec3 c=vec3(0.);float w=1.,z=0.;for(int i=0;i<8;i++){c+=texture2D(t,vUv+d*float(i)).rgb*w;z+=w;w*=.93;}gl_FragColor=vec4(c/z,1.);}',{t:{value:null},s:{value:new T.Vector2()},k:{value:.1}});
const mOut=pass(G.hash+TX+`uniform sampler2D b,g;uniform float ex,bk,gk,T0,vg,wh,bt,fd;uniform vec2 res;
 vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,c=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/c),0.,1.);}
 void main(){vec3 c=texture2D(t,vUv).rgb;c+=texture2D(b,vUv).rgb*bk;c+=texture2D(g,vUv).rgb*gk*vec3(1.,.78,.55);
  vec2 q=vUv-.5;c*=1.-vg*smoothstep(.18,.95,dot(q,q)*2.6);c=mix(c,vec3(3.2,2.3,1.5),wh);c*=1.-bt*smoothstep(.36,.02,vUv.y);c*=fd;
  c=aces(c*ex*1.65);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(h1(gl_FragCoord.xy*.7+fract(T0)*61.)-.5)*.018;gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},g:{value:null},ex:{value:1},bk:{value:.1},gk:{value:0},T0:{value:0},vg:{value:.5},wh:{value:0},bt:{value:0},fd:{value:1},res:{value:new T.Vector2()}});
function size(){W=innerWidth;H=innerHeight;const px=W*H,cap=(OPT.mp||2.1)*1e6;DPR=Math.min(devicePixelRatio||1,Math.sqrt(cap/px),3)*(S.res||1);const w=Math.max(2,Math.round(W*DPR)),h=Math.max(2,Math.round(H*DPR));ren.setPixelRatio(1);ren.setSize(w,h,false);main?.dispose();main=new T.WebGLRenderTarget(w,h,{type:HF,samples:4});bl.forEach(b=>b.dispose());bl=[];let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);bl.push(rt(a,b))}ray.forEach(b=>b.dispose());ray=[0,1].map(()=>rt(w>>2,h>>2));refRT.setSize(w>>1,h>>1);uH.value=h;cam.aspect=W/H;layout();place()}
let L={};
const elS=$('#sea'),elT=$('.say');
function layout(){const a=W/H,P=a<.95,fB=P?60:42,zB=P?6.7:8.9,hf=Math.tan(fB*PI/360),hx=hf*a,D=180/PI;
  // 镜头抬多高：让塔脚刚好落在文字上沿
  const top=elS&&elT?(elS.offsetTop+elT.offsetTop)/H:.78,foot=clamp(top-(P?.016:.035),.60,.79),pitch=clamp(Math.atan((foot-.5)*2*hf)*D-Math.atan(.62/zB)*D,2,P?11:7.8);
  L={P,a,fA:28,v0:P?Math.max(11.4,17.5*a):12.6,v1:P?Math.max(9.5,15*a):10.4,fB,zB,pitch,ax:hx*zB*(P?.755:.60),az:[0,-4.6,-10.6],ms:2.5,mz:-70}}
// 提示语放在锁和钥匙横杠之间的空处
function place(){const s=S.in,m=[S.sx,S.sy],v=new V3(),st=document.documentElement.style;S.in=1;S.sx=S.sy=0;pose(0,0,0);const px=(x,y,z)=>{v.set(x,y,z).project(cam);return[(v.x*.5+.5)*W,(.5-v.y*.5)*H]};
  if(L.P){const b=Math.max(px(3.5,4.95,0)[1],px(3.5,-2.6,0)[1],px(3.5,0,2.6)[1]);st.setProperty('--hy',Math.round(b+H*.028)+'px');st.setProperty('--ha',Math.round(clamp((H-b-H*.13-190),34,86))+'px')}
  else{const b=px(TRAVEL+3.62,-3.7,0);st.setProperty('--hr',Math.round(Math.max(W-b[0]+W*.024,W*.05))+'px')}
  S.in=s;[S.sx,S.sy]=m}
const sunS=new T.Vector2(),tmp=new V3();
function draw(){
  const seaOn=U.uDawn.value>0;water.visible=seaOn;if(seaOn)reflect();
  const su=skyM.material.uniforms;su.uIP.value.copy(cam.projectionMatrixInverse);su.uCW.value.copy(cam.matrixWorld);
  ren.setRenderTarget(main);ren.render(sc,cam);
  mPre.uniforms.t.value=main.texture;mPre.uniforms.px.value.set(1/W/DPR,1/H/DPR);blit(mPre,bl[0]);
  for(let i=1;i<bl.length;i++){mDn.uniforms.t.value=bl[i-1].texture;mDn.uniforms.px.value.set(1/bl[i-1].width,1/bl[i-1].height);blit(mDn,bl[i])}
  ren.autoClear=false;for(let i=bl.length-1;i>0;i--){mUp.uniforms.t.value=bl[i].texture;mUp.uniforms.px.value.set(.5/bl[i].width,.5/bl[i].height);mUp.uniforms.k.value=1;blit(mUp,bl[i-1])}ren.autoClear=true;
  tmp.copy(U.uSun.value).multiplyScalar(500).add(cam.position).project(cam);sunS.set(tmp.x*.5+.5,tmp.y*.5+.5);
  const gk=mOut.uniforms.gk.value;if(gk>0){mRayIn.uniforms.t.value=bl.length?main.texture:null;mRayIn.uniforms.s.value.copy(sunS);mRayIn.uniforms.a.value=W/H;blit(mRayIn,ray[0]);let a=0;for(const k of[.11,.0145,.0019]){mRay.uniforms.t.value=ray[a].texture;mRay.uniforms.s.value.copy(sunS);mRay.uniforms.k.value=k;blit(mRay,ray[1-a]);a=1-a}mOut.uniforms.g.value=ray[a].texture}
  mOut.uniforms.t.value=main.texture;mOut.uniforms.b.value=bl[0].texture;blit(mOut,null)}

/* ───── 一切画面都是 (k 推进多少, q 开门几秒, t 时间) 的函数 ───── */
const qa=new T.Quaternion(),qb=new T.Quaternion(),pa=new V3(),pb=new V3(),aim=new V3(),mm=new T.Matrix4();
function pose(k,q,t){
  U.uT.value=t;const kc=clamp(k),si=1-out(S.in,3),d=TRAVEL*(1-k),phi=inout(inv(1.05,3.35,q))*PI,off=smooth(inv(1.35,2.2,q)),dawn=inv(1.95,6.4,q),fly=smoother(inv(1.8,5.4,q)),ave=smoother(inv(2.5,5.2,q));
  U.uDawn.value=dawn;const rot=k*.55+S.sx*.16+Math.sin(t*.23)*.03-si*.95;
  // 弹子
  gold.envMap=q<2.2?envA:envB;gold.envMapIntensity=q<2.2?1.05*(1-off):1.15*smooth(inv(2.25,4.2,q));gold.envMapRotation.set(0,q<2.2?rot:0,0);
  const D=new T.Object3D(),slot=[0,1,2,2,1,0];
  pins.forEach((p,i)=>{const y=tipAt(i,d),b=y+p.L,cx=Math.cos(phi),sx=Math.sin(phi),g=out(inv(3.0+i*.17,5.0+i*.17,q),4);p.P.set(p.L,g);
    p.m.position.set(lerp(PX[i],(i<3?-1:1)*L.ax,ave),lerp(cx*b,WY,inv(3.2,3.36,q)),lerp(sx*b,L.az[slot[i]],ave));p.m.rotation.x=phi+PI;
    D.position.set(PX[i],b,0);D.scale.setScalar(1);D.updateMatrix();drv.setMatrixAt(i,D.matrix);sprY.setXY(i,b+DL+.03,4.33);
    const lit=q>0?out(inv(.06+i*.13,.30+i*.13,q)):0,A=letA[i].material.uniforms;A.uE.value=lit+Math.max(0,1-Math.abs(q-.16-i*.13)*5)*.9*(q>0?1:0);A.uA.value=(.30+.7*lit)*(1-smooth(inv(1.2,1.9,q)));letA[i].rotation.z=L.P?PI/2:0;letA[i].visible=A.uA.value>.003;
    uF.uSay.value[i]=smooth(inv(3.6+i*.17,4.5+i*.17,q));uF.uRing.value[i]=p.ring||0;uF.uYaw.value[i]=Math.atan2(-(i<3?-1:1)*L.ax,L.zB-L.az[slot[i]])*.85});
  drv.instanceMatrix.needsUpdate=true;sprY.needsUpdate=true;
  for(const m of[steel,sprMat,glass,plug.userData.ring,...kMat]){m.envMapIntensity=1-off;m.envMapRotation.set(0,rot,0)}uSh.uOn.value=1-off;
  const st=off<1;drv.visible=spr.visible=body.visible=up.visible=plug.visible=st;plug.rotation.x=phi;
  key.position.x=d;uOff.value.set(d*.72+1.2,-.4,0);key.rotation.x=phi;key.visible=st;
  shear.material.uniforms.uA.value=(q>0?1:0)*(1-smooth(inv(.95,1.35,q)));shear.material.uniforms.uX.value=1.12*out(inv(0,.55,q),2);shear.visible=q>0&&q<1.4;
  {const a=lamps.geometry.attributes.aO;pins.forEach((p,i)=>a.setXYZW(i,p.m.position.x,p.m.position.y+(p.P.top||0),p.m.position.z,i));a.needsUpdate=true;lamps.material.uniforms.uA.value=smooth(inv(4.6,6.,q))*.9;lamps.visible=q>4.6}
  dust.material.uniforms.uA.value=.55*(1-off);dust.visible=st;
  {const u=((t*.0135+.16)%1),a=smooth(inv(4.6,6.6,q));birds.visible=a>0;birds.material.uniforms.uA.value=a*smooth(inv(0,.06,u))*(1-smooth(inv(.94,1,u)));birds.material.uniforms.uC.value.set(lerp(-15,15,u)*(L.P?.62:1.25),lerp(5.4,8.6,u)+Math.sin(t*.17)*.5,-24)}
  // 早：从海里升起来，太阳正在“日”后面
  const rise=out(inv(3.1,6.6,q),2.6),ms=L.ms,by=10-34*(1-rise);mon.visible=dawn>0&&q>3;mon.scale.setScalar(ms);mon.rotation.z=PI/2;mon.position.set(-KY*-ms*-1,WY+by-3.62*ms,L.mz);
  const sunY=by+(7.6-3.62)*ms-.6,sunD=L.zB-L.mz;U.uSun.value.set(0,sunY/sunD,-1).normalize();
  // 镜头
  const vis=lerp(L.v0,L.v1,smooth(kc)),ph=Math.tan(L.fA*PI/360),dist=L.P?vis/(2*ph*L.a):vis/(2*ph),span=L.P?vis/L.a:vis*L.a,cx=L.P?-3.5-.095*span+span/2:-3.5-.15*span+span/2;
  const sq=1-smooth(inv(1.0,2.1,q)),az=(L.P?.13:.27)*sq+S.sx*.10*sq+Math.sin(t*.31)*.012*sq,el=(L.P?.20:.17)*sq-S.sy*.08*sq,ax=lerp(cx,0,smooth(inv(1.2,2.6,q))),ay=lerp(L.P?.62:.95,0,smooth(inv(1.0,2.1,q)));
  aim.set(ax,ay,0);pa.set(ax+Math.sin(az)*Math.cos(el)*dist,ay+Math.sin(el)*dist,Math.cos(az)*Math.cos(el)*dist);
  const ro=(L.P?PI/2:0)*(1-smoother(inv(1.0,2.35,q)));cam.up.set(-Math.sin(ro),Math.cos(ro),0);mm.lookAt(pa,aim,cam.up);qa.setFromRotationMatrix(mm);
  pb.set(S.sx*.42,WY+.62+S.sy*.16+Math.sin(t*.42)*.03,L.zB);qb.setFromEuler(new T.Euler(L.pitch*PI/180+S.sy*.02,-S.sx*.035,Math.sin(t*.3)*.002));
  cam.position.lerpVectors(pa,pb,fly);cam.quaternion.slerpQuaternions(qa,qb,fly);cam.fov=lerp(L.fA,L.fB,fly);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const o=mOut.uniforms;o.ex.value=1;o.bk.value=lerp(.085,.05,dawn);o.gk.value=.42*smooth(inv(3.4,6.6,q));o.bt.value=.55*smooth(inv(5.2,7.4,q));uF.uLit.value=lerp(1.05,.50,smooth(inv(4.6,8.,q)))*smooth(inv(2.9,3.6,q));o.T0.value=t;o.vg.value=lerp(.75,.32,dawn);o.wh.value=0;o.fd.value=S.fade}
size();
/* 着色器分两批编：先锁，露面以后再悄悄编海 */
const sRT=new T.WebGLRenderTarget(64,64,{type:HF,samples:4}),SEA=[water,mon,birds,lamps],LOCK=[skyM,pins[0].m,drv,spr,key,body,up,plug,letA[0],shear,dust];
const comp=l=>Promise.all(l.map(o=>ren.compileAsync(o,cam,sc)));
const taste=(k,q)=>{const f=S.fade;pose(k,q,S.t);const s=U.uDawn.value>0;water.visible=s;if(s)reflect();const u=skyM.material.uniforms;u.uIP.value.copy(cam.projectionMatrixInverse);u.uCW.value.copy(cam.matrixWorld);ren.setRenderTarget(sRT);ren.render(sc,cam);if(s){mRayIn.uniforms.t.value=sRT.texture;blit(mRayIn,ray[0]);mRay.uniforms.t.value=ray[0].texture;blit(mRay,ray[1])}ren.setRenderTarget(null)};
async function warm(direct){const one=direct?[...SEA,skyM,pins[0].m]:LOCK,two=direct?LOCK:SEA;await comp(one);taste(1,direct?9:0);
  setTimeout(async()=>{try{await comp(two);taste(1,direct?.6:4.4);if(!direct)taste(1,9)}finally{window.K.hot=true}},direct?1500:500)}
window.K={S,pose,draw,size,warm,fit(){layout();place()},hot:false,pins,cam,tipAt,WY,PR,TRAVEL,drop(x,z,a){rip[ripN=(ripN+1)%RIP].set(x,z,U.uT.value,a)},THREE:T,ren,L:()=>L,U,rip};
document.documentElement.dataset.ready=1;
}catch(e){console.warn('三维画不了，换成照片：'+(e&&e.message||e));document.documentElement.dataset.err=1}
})();
