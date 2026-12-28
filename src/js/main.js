(()=>{'use strict';
const root=document.documentElement,$=s=>document.querySelector(s),K=window.K,OPT=window.__OPT||{},clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const store=(a,k,v)=>{try{return v===undefined?a.getItem(k):a.setItem(k,v)}catch{return null}};
let state='',sound=null,muted=store(localStorage,'kw-mute')==='1';
const go=s=>{state=s;root.dataset.at=s;$('#lock').inert=s!=='lock';$('#sea').inert=s!=='sea'};

/* ───── 你那边几点 ───── */
const D='零一二三四五六七八九十',num=n=>n<=10?D[n]:n<20?'十'+(n%10?D[n%10]:''):D[n/10|0]+'十'+(n%10?D[n%10]:'');
function when(d){const h=d.getHours(),m=d.getMinutes(),p=h<5?'凌晨':h<8?'早上':h<12?'上午':h<13?'中午':h<18?'下午':'晚上',q=h%12||(h?12:12),H=q===2?'两':num(q);return[h,`${p}${H}点${m===0?'整':m===30?'半':m<10?'零'+num(m)+'分':num(m)+'分'}`]}
const tell=()=>{const[h,s]=when(new Date);$('#when').textContent=`你那边${s}，门后${h>=5&&h<8?'也':''}刚天亮。`};
tell();setInterval(tell,5e3);window.__when=when;

/* ───── 画不了三维的机器：直接看一张照片 ───── */
if(!K){root.classList.add('still','on');go('sea');return}
const S=K.S;K.fit();document.fonts?.ready.then(()=>K.fit());

/* ───── 声音：碰过屏幕才会响 ───── */
const btn=$('#mute'),lab=()=>{btn.setAttribute('aria-pressed',String(!muted));btn.setAttribute('aria-label',muted?'打开声音':'关掉声音');btn.title=muted?'打开声音':'关掉声音'};lab();
function wake(){if(OPT.nosound)return;if(!sound){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{sound=window.SOUND(new C({latencyHint:'interactive'}));sound.mute(muted)}catch{return}}if(sound.ctx.state!=='running')sound.ctx.resume?.().then(()=>{if(state==='sea'||S.q>2.2)sound.dawn()},()=>{});}
for(const e of['pointerdown','pointerup','touchend','keydown','click'])addEventListener(e,()=>{if(!muted)wake()},{passive:true});
btn.onclick=()=>{muted=!muted;store(localStorage,'kw-mute',muted?'1':'0');lab();wake();sound?.mute(muted)};
const snd=(f,...a)=>{if(sound&&sound.ctx.state==='running'&&!muted)sound[f](...a)},buzz=p=>{if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;try{navigator.vibrate?.(p)}catch{}};
document.addEventListener('visibilitychange',()=>{if(!sound)return;document.hidden?sound.ctx.suspend():sound.ctx.resume()});

/* ───── 推钥匙 ───── */
let drag=null,held=0,idle=0,touched=false,pk=0,auto=0;const last=Array(6).fill(null);
const perPx=()=>{const L=K.L(),v=L.v0+(L.v1-L.v0)*clamp(S.k);return v/(L.P?innerWidth:innerHeight)/K.TRAVEL};
const cv=$('#c');
cv.addEventListener('pointerdown',e=>{if(e.button)return;if(state==='lock'){drag={x:e.clientX,y:e.clientY,k:S.to,id:e.pointerId,v:0,t:performance.now()};auto=0;touched=true;root.classList.add('drag');try{cv.setPointerCapture(e.pointerId)}catch{}}else if(state==='sea'){drag={id:e.pointerId,x:e.clientX,y:e.clientY,w:touch(e.clientX,e.clientY)==='water'};try{cv.setPointerCapture(e.pointerId)}catch{}}});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){S.px=(e.clientX/innerWidth-.5)*2;S.py=(e.clientY/innerHeight-.5)*2}if(!drag||drag.id!==e.pointerId)return;
 if(state==='lock'){const d=(K.L().P?drag.y-e.clientY:drag.x-e.clientX)*perPx(),n=clamp(drag.k+d),t=performance.now();drag.v=drag.v*.7+(n-S.to)/Math.max(8,t-drag.t)*1e3*.3;drag.t=t;S.to=n}
 else if(state==='sea'&&drag.w&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>26){drag.x=e.clientX;drag.y=e.clientY;ripple(e.clientX,e.clientY,.10)}});
const lift=e=>{if(!drag||drag.id!==e.pointerId)return;if(state==='lock'){const v=performance.now()-drag.t<90?drag.v:0;S.to=clamp(S.to+clamp(v*.16,-.22,.30));if(S.to>.88)S.to=1}drag=null;root.classList.remove('drag')};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);
addEventListener('wheel',e=>{if(state!=='lock')return;touched=true;S.to=clamp(S.to+(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode?.02:.00075));if(S.to>.95)S.to=1},{passive:true});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(state==='lock'){if(['ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(e.key)){touched=true;S.to=clamp(S.to+(e.key==='ArrowDown'||e.key==='ArrowRight'?-.09:.09));if(S.to>.95)S.to=1;e.preventDefault()}else if(e.key==='Escape')enter()}
 else if(state==='sea'&&!e.repeat){const i={k:0,s:1,l:2,e:4,y:5}[e.key.toLowerCase()];if(i!==undefined)ring(e.key.toLowerCase()==='k'&&(ring.k=!ring.k)===false?3:i)}});
$('#push').onclick=()=>{touched=true;auto=1};
$('#skip').onclick=()=>enter();
$('#again').onclick=()=>{store(sessionStorage,'kw-in','');shut()};

/* ───── 门后：敲塔，点水 ───── */
const V=new K.THREE.Vector3(),scr=(x,y,z)=>{V.set(x,y,z).project(K.cam);return[(V.x*.5+.5)*innerWidth,(.5-V.y*.5)*innerHeight]};
function ring(i,v=1){const p=K.pins[i];p.ring=1;const q=p.m.position;K.drop(q.x,q.z,.17);snd('bell',i,v);buzz(8)}
function ripple(x,y,a=.2){V.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(K.cam).sub(K.cam.position).normalize();if(V.y>-.012)return false;const t=(K.WY-K.cam.position.y)/V.y;if(t>70)return false;K.drop(K.cam.position.x+V.x*t,K.cam.position.z+V.z*t,a*Math.min(1.6,.75+t*.05));return true}
function touch(x,y){let hit=-1,best=1e9;K.pins.forEach((p,i)=>{const q=p.m.position,[bx,by]=scr(q.x,q.y,q.z),[,ty]=scr(q.x,q.y+p.P.top,q.z),[ex]=scr(q.x+K.PR,q.y,q.z),w=Math.max(ex-bx,14)+6;if(Math.abs(x-bx)<w&&y<by+10&&y>ty-12&&-q.z<best){best=-q.z;hit=i}});if(hit>=0){ring(hit);return'tower'}if(ripple(x,y)){snd('drop',(x/innerWidth-.5)*2);return'water'}return''}

/* ───── 顺序 ───── */
let cue=[],ci=0;
const cues=()=>[[0,()=>{snd('clunk');buzz([14,50,22])}],...[0,1,2,3,4,5].map(i=>[.06+i*.13,()=>snd('bell',i,.26,1)]),[1.02,()=>{snd('turn')}],[1.95,()=>buzz([30])],[2.15,()=>snd('dawn')],...[0,1,2,3,4,5].map(i=>[3.75+i*.27,()=>{K.pins[i].ring=.8;snd('bell',i,.62)}]),[6.3,()=>{go('sea');store(sessionStorage,'kw-in','1')}]];
function open(){go('turn');S.q=.0001;cue=cues();ci=0;drag=null;root.classList.remove('drag')}
function enter(){if(state==='sea')return;fade(()=>{S.k=S.to=1;S.q=7.5;go('sea');store(sessionStorage,'kw-in','1');snd('dawn')})}
function shut(){sound?.quiet();fade(()=>{S.k=-.5;S.to=0;S.q=0;S.in=0;idle=0;touched=false;auto=0;K.pins.forEach(p=>p.ring=0);go('lock')})}
let fd=0,fdTo=1,after=null;function fade(f){fdTo=0;after=f}

/* ───── 陀螺仪：手一歪，画面跟着偏一点 ───── */
let g0=null;if(!(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission))addEventListener('deviceorientation',e=>{if(e.gamma===null||e.beta===null)return;const P=innerHeight>innerWidth,a=P?e.gamma:e.beta,b=P?e.beta:-e.gamma;if(!g0)g0=[a,b];g0[0]+=(a-g0[0])*.004;g0[1]+=(b-g0[1])*.004;S.px=clamp((a-g0[0])/22,-1,1);S.py=clamp((b-g0[1])/22,-1,1)});

/* ───── 每一帧 ───── */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let vs=0,wait=0;
function step(dt){
 S.t+=dt;S.sx+=(S.px-S.sx)*(1-Math.exp(-dt*3.2));S.sy+=(S.py-S.sy)*(1-Math.exp(-dt*3.2));
 fd+=(fdTo?1:-1)*dt/(fdTo?1.15:.45);fd=clamp(fd);if(!fdTo&&fd<=0){fdTo=1;const f=after;after=null;f?.()}S.fade=fd*fd*(3-2*fd);S.in=Math.min(1,(S.in||0)+dt/1.9);
 K.pins.forEach(p=>{p.ring=(p.ring||0)*Math.exp(-dt*1.9);if(p.ring<.002)p.ring=0});
 if(state==='lock'){
  if(auto){S.to=Math.min(1,S.to+dt*(.34+.5*Math.sin(Math.min(1,S.to+.06)*3.1)))}
  // 没人动它的时候，自己往里探一探
  let nud=0;if(!touched&&S.in>=1){idle+=dt;const c=idle%3.4;if(c<1.1)nud=.055*Math.pow(Math.sin(c/1.1*Math.PI),2)}
  S.k+=(S.to+nud-S.k)*(1-Math.exp(-dt*(drag?30:S.in<1?3.4:9)));const v=(S.k-pk)/Math.max(dt,1e-3);pk=S.k;vs+=(Math.abs(v)-vs)*.4;snd('slide',S.k>.02&&S.k<.995?vs*.9:0);
  // 弹子越过一个齿尖，弹回来一下
  for(let i=0;i<6;i++){const y=K.tipAt(i,K.TRAVEL*(1-S.k)),l=last[i];if(l){const up=y-l.y;if(l.up>1e-4&&up<-1e-4){const a=clamp(Math.abs(v)*.9+.12);snd('click',i,a);if(drag||auto)buzz(5)}if(Math.abs(up)>1e-5)l.up=up;l.y=y}else last[i]={y,up:0}}
  if(S.k>.992&&S.to>=1){held+=dt;if(!drag||held>.45){S.k=1;open()}}else held=0}
 else{snd('slide',0);if(state==='turn'&&!K.hot&&S.q>.86&&(wait+=dt)<6)return;S.q+=dt;S.k=1;while(ci<cue.length&&S.q>=cue[ci][0])cue[ci++][1]()}
 if(sound&&sound.ctx.state==='running')sound.tick()}
/* 画不动就降分辨率。要是比一开始没快多少，说明慢的不是像素（比如省电模式锁了 30 帧），那就恢复清晰；降到底还是动不了，换成照片 */
let slow=0,n=0,acc=0,skip=6,prev=0,base=0,fixed=false;addEventListener('visibilitychange',()=>{skip=4});
const setRes=r=>{S.res=r;K.size();skip=6};
function watch(ms){if(document.hidden)return;if(skip>0){skip--;return}acc+=Math.min(ms,1500);if(++n<24&&(acc<1200||n<4))return;const a=acc/n;n=acc=0;if(state==='turn'&&S.q<6)return;
 if(a<=26){prev=0;return}
 if(prev&&a>prev*.9&&a<130){prev=0;fixed=true;if(a>base*.85)setRes(1);return}
 if(S.res>.42&&!fixed){if(S.res===1)base=a;prev=a;setRes(Math.max(.42,S.res*.7));return}
 if(a>130&&++slow>2){cancelAnimationFrame(raf);root.classList.add('still');go('sea')}}
// 到了海边就锁在 60 帧，省电
let raf=0,pt=0;function frame(t){raf=requestAnimationFrame(frame);const ms=pt?t-pt:16;if(state==='sea'&&ms<12.5)return;pt=t;watch(ms);step(Math.min(.07,ms/1e3));K.pose(S.k,S.q,S.t);K.draw()}
addEventListener('resize',()=>K.size());window.__M={step,go,open,enter,ring,touch,when,get state(){return state},get sound(){return sound}};

/* ───── 开始 ───── */
S.in=OPT.still?1:0;S.k=-.5;S.to=0;S.res=1;
const direct=store(sessionStorage,'kw-in')==='1'||location.hash==='#in'||calm;
if(direct){S.k=S.to=1;S.q=9;S.in=1;go('sea')}else go('lock');
K.warm(direct).then(()=>{root.classList.add('on');if(OPT.still)return;raf=requestAnimationFrame(frame)});
})();
