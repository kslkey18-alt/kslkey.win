// 全部现场合成，没有音频文件。塔越高，音越低：Y 宫、S 商、L 角、K 徵、E 羽
window.SOUND=ctx=>{'use strict';
const AC=ctx,R=AC.sampleRate,now=()=>AC.currentTime,G=(v=1,to)=>{const g=AC.createGain();g.gain.value=v;to&&g.connect(to);return g},F=(type,f,q=.7,to)=>{const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;to&&b.connect(to);return b};
const master=G(.9),lim=AC.createDynamicsCompressor();lim.threshold.value=-12;lim.ratio.value=4;lim.attack.value=.004;lim.release.value=.22;master.connect(lim).connect(AC.destination);
// 噪声与混响
const nb=AC.createBuffer(1,R*4,R),nd=nb.getChannelData(0);{let a=0,b=0,c=0;for(let i=0;i<nd.length;i++){const w=Math.random()*2-1;a=.997*a+w*.030;b=.96*b+w*.09;c=.6*c+w*.2;nd[i]=(a+b+c+w*.05)*.9}const m=R*.05|0;for(let i=0;i<m;i++){const k=i/m;nd[i]=nd[i]*k+nd[nd.length-m+i]*(1-k)}}
const wb=AC.createBuffer(1,R,R),wd=wb.getChannelData(0);for(let i=0;i<R;i++)wd[i]=Math.random()*2-1;
const src=(buf,loop,off=0)=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=!!loop;s.start(now(),off);return s};
const conv=AC.createConvolver();{const n=R*3.4|0,b=AC.createBuffer(2,n,R);for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0,pre=R*.014|0;for(let i=pre;i<n;i++){const t=(i-pre)/R,k=.62*Math.exp(-t*1.1)+.05;lp+=((Math.random()*2-1)-lp)*k;d[i]=lp*Math.exp(-t*1.75)*(t<.012?t/.012:1)}}conv.buffer=b}
const wet=G(.55);conv.connect(wet).connect(master);const rev=G(1,conv);
const pan=(x,to)=>{if(!AC.createStereoPanner)return to;const p=AC.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,x));p.connect(to);return p};
const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(p*.0008+1e-6,t+a+d)};
const osc=(type,f,t,d,to,det=0)=>{const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=det;o.connect(to);o.start(t);o.stop(t+d);return o};
const burst=(t,d,p,type,f,q,to,buf=wb)=>{const s=AC.createBufferSource();s.buffer=buf;const g=G(0),b=F(type,f,q,g);s.connect(b);g.connect(to);env(g,t,.0015,p,d);s.start(t,Math.random()*.6,d+.05);return b};
const hz=m=>440*2**((m-69)/12),NOTE=[67,62,64,67,69,60];
// 弹子弹回来：一声很小的金属“嗒”
function click(i,v){const t=now(),o=G(.95+.85*v,master),s=G(.12,rev);o.connect(s);const f=2350+i*230+Math.random()*120;burst(t,.012,.20*v+.04,'highpass',3600,.6,o);for(const[r,p,d]of[[1,.085,.05],[1.83,.05,.032],[2.71,.03,.02]]){const g=G(0,o);env(g,t,.0008,p*(.4+.6*v),d);osc('sine',f*r,t,d+.05,g)}const l=G(0,o);env(l,t,.001,.09*v,.04);osc('sine',210,t,.08,l)}
// 钥匙在锁芯里擦过去
let sl=null;function slide(v){if(!sl){const g=G(0,master),a=F('bandpass',2600,1.1,g),b=F('bandpass',900,.8,G(.6,g));const s=src(wb,true);s.connect(a);s.connect(b);sl={g,a}}const k=Math.min(1,v);sl.g.gain.setTargetAtTime(k*.030,now(),.03);sl.a.frequency.setTargetAtTime(1700+2200*k,now(),.05)}
// 到底：咔哒一声，锁芯松开
function clunk(){const t=now(),o=G(.8,master),s=G(.35,rev);o.connect(s);const l=G(0,o),q=osc('sine',150,t,.4,l);q.frequency.exponentialRampToValueAtTime(58,t+.16);env(l,t,.002,.55,.24);burst(t,.05,.30,'lowpass',1300,.7,o);burst(t+.028,.02,.16,'highpass',2800,.7,o);for(const[f,p,d]of[[742,.09,.22],[1187,.07,.17],[1903,.045,.12],[3120,.02,.08]]){const g=G(0,o);env(g,t+.004,.001,p,d);osc('sine',f,t,d+.1,g)}}
// 转动：几下齿轮，然后锁舌弹开
function turn(){const t=now(),o=G(.72,master),s=G(.5,rev);o.connect(s);for(let i=0;i<7;i++){const a=t+.06+.62*(1-Math.pow(1-i/6,1.5)),v=.35+.3*Math.sin(i/6*3.14);burst(a,.014,.13*v,'bandpass',2100+i*90,2,o);const g=G(0,o);env(g,a,.001,.06*v,.06);osc('sine',480+i*22,a,.12,g)}
 const b=t+.92,l=G(0,o),q=osc('sine',110,b,1.2,l);q.frequency.exponentialRampToValueAtTime(41,b+.3);env(l,b,.003,.72,.7);burst(b,.07,.40,'lowpass',950,.8,o);for(const[f,p,d]of[[396,.10,.5],[631,.07,.4],[1012,.05,.3],[1630,.03,.2]]){const g=G(0,o);env(g,b,.001,p,d);osc('sine',f,b,d+.1,g)}
 const w=G(0),wf=burst(b,2.6,.0001,'lowpass',300,.5,w,nb);w.connect(rev);w.connect(G(.5,master));w.gain.setValueAtTime(0,b);w.gain.linearRampToValueAtTime(.9,b+.5);w.gain.linearRampToValueAtTime(0,b+2.6);wf.frequency.setValueAtTime(200,b);wf.frequency.linearRampToValueAtTime(900,b+1.2)}
// 塔：像敲一只厚玻璃杯
function bell(i,v=1,oct=0,at=0){const t=now()+at,f=hz(NOTE[i]+oct*12),o=pan([-.55,-.35,-.18,.18,.35,.55][i],master),s=pan([-.4,-.25,-.1,.1,.25,.4][i],rev),d=G(.60*v),w=G(.55*v);d.connect(o);w.connect(s);for(const[r,p,a,len,ty]of[[1,.30,.006,2.7,'sine'],[2.001,.10,.004,1.5,'sine'],[2.99,.045,.003,.7,'sine'],[5.41,.022,.002,.22,'sine'],[.5,.09,.012,2.2,'triangle']]){const g=G(0);g.connect(d);g.connect(w);env(g,t,a,p,len);osc(ty,f*r,t,len+.2,g)}}
function drop(x=0){const t=now(),g=G(0),o=pan(x*.6,rev);g.connect(G(.5,o));g.connect(G(.10,master));const f=620+Math.random()*420,q=osc('sine',f*.62,t,.22,g);q.frequency.exponentialRampToValueAtTime(f*1.5,t+.07);env(g,t,.004,.16,.13)}
// 天亮以后：铺底和弦与海浪
let bed=null;const CH=[[48,55,62,64,71],[45,55,60,64,71],[41,53,57,64,67],[43,55,60,62,69]];
function chord(n,t,peak,a,hold,rel){const lp=F('lowpass',420,.4,G(1,bed.g));lp.frequency.setValueAtTime(380,t);lp.frequency.linearRampToValueAtTime(1250,t+a+hold*.4);lp.frequency.linearRampToValueAtTime(500,t+a+hold+rel);CH[n].forEach((m,j)=>{const g=G(0,lp);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak*(j?1:1.35)*(j>3?.6:1),t+a+j*.35);g.gain.setValueAtTime(peak*(j?1:1.35)*(j>3?.6:1),t+a+hold);g.gain.linearRampToValueAtTime(0,t+a+hold+rel);const L=a+hold+rel+.1;osc('sawtooth',hz(m),t,L,g,-7);osc('triangle',hz(m),t,L,g,5);osc('sawtooth',hz(m),t,L,g,8)})}
function dawn(){if(bed)return;const t=now();bed={g:G(1),n:0,next:t};bed.g.connect(G(.55,master));bed.g.connect(G(.75,rev));
 const sea=G(0,master);sea.gain.linearRampToValueAtTime(.30,t+6);const hp=F('highpass',130,.5),s=src(nb,true);s.connect(hp);for(const[ty,f,q,v,l]of[['lowpass',420,.4,.55,.071],['bandpass',1500,.5,.10,.113],['highpass',4200,.4,.035,.089]]){const g=G(v*.6),b=F(ty,f,q,g);hp.connect(b);g.connect(sea);g.connect(G(.25,rev));const o=AC.createOscillator(),d=G(v*.4,g.gain);o.frequency.value=l;o.connect(d);o.start(t)}bed.sea=sea;bed.src=s}
// 每帧叫一次：快到点了就排下一个和弦，偶尔自己响一下
function tick(){if(!bed)return;const t=now();if(t>bed.next-.3){const first=bed.n===0;chord(bed.n%4,Math.max(t,bed.next),first?.030:.020,first?3.4:5,7,6);bed.n++;bed.next=Math.max(t,bed.next)+(first?10.4:12)}}
function quiet(){if(!bed)return;const b=bed,t=now();bed=null;b.g.gain.setTargetAtTime(0,t,.35);b.sea.gain.cancelScheduledValues(t);b.sea.gain.setTargetAtTime(0,t,.35);setTimeout(()=>{try{b.src.stop()}catch{}b.g.disconnect();b.sea.disconnect()},2500)}
let muted=false;return{ctx:AC,click,slide,clunk,turn,bell,drop,dawn,tick,quiet,get muted(){return muted},mute(m){muted=m;master.gain.setTargetAtTime(m?0:.9,now(),.05)}}};
