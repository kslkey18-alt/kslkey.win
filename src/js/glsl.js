// 着色器公用片段：摄影棚灯光、清晨的天、雾
window.GLSL={
hash:`
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
`,
// 摄影棚：几块柔光箱。金属和玻璃都靠反射它们来成形
studio:`
float sbox(vec3 d,vec3 n,vec3 u,vec2 hs,float s){float c=dot(d,n);if(c<.02)return 0.;vec3 p=d/c,r=normalize(cross(u,n)),v=cross(n,r);vec2 q=abs(vec2(dot(p,r),dot(p,v)))-hs;return smoothstep(s,-s*.4,q.x)*smoothstep(s,-s*.4,q.y);}
vec3 studio(vec3 d){
  vec3 c=mix(vec3(.012,.007,.014),vec3(.050,.030,.048),smoothstep(-.6,.9,d.y));
  // 主灯：左上前方的大柔光箱，中间亮、四边收
  vec3 n1=normalize(vec3(-.74,.46,.50));float b1=sbox(d,n1,vec3(0,1,0),vec2(.24,.62),.16);c+=vec3(6.4,4.9,3.5)*b1*mix(.35,1.,smoothstep(.72,1.,dot(d,n1)));
  // 右后琥珀色轮廓光、左后冷色轮廓光
  c+=vec3(7.0,3.3,1.35)*sbox(d,normalize(vec3(.90,.02,-.42)),vec3(0,1,0),vec2(.11,1.5),.12);
  c+=vec3(1.35,1.55,3.6)*sbox(d,normalize(vec3(-.90,-.02,-.45)),vec3(0,1,0),vec2(.13,1.5),.14);
  // 顶上长条灯：勾上沿
  c+=vec3(5.4,4.0,3.0)*sbox(d,normalize(vec3(0.,1.,.06)),vec3(0,0,1),vec2(1.7,.15),.12);
  // 正面几道斜光：钥匙是平的，全靠它们在面上扫过去
  c+=vec3(1.75,1.45,1.40)*sbox(d,normalize(vec3(-.10,-.20,1.)),normalize(vec3(.42,1.,0.)),vec2(.030,1.2),.075);
  c+=vec3(.62,.46,.50)*sbox(d,normalize(vec3(.17,-.16,1.)),normalize(vec3(.42,1.,0.)),vec2(.050,1.2),.11);
  c+=vec3(.34,.24,.28)*sbox(d,normalize(vec3(-.40,-.12,1.)),normalize(vec3(.42,1.,0.)),vec2(.09,1.2),.16);
  // 地面返上来的一点暖
  c+=vec3(.9,.46,.26)*sbox(d,normalize(vec3(0.,-1.,.30)),vec3(0,0,1),vec2(1.6,.22),.35);
  return c;}
`,
// 清晨的天。uDawn：0 黑着 → .2 天边一线 → 1 天亮
sky:`
uniform float uT,uDawn;uniform vec3 uSun;uniform sampler2D uNoise;
#define SR .150
vec3 dawnBase(vec3 d){
  float h=max(d.y,0.),th=acos(clamp(dot(d,uSun),-1.,1.));vec2 a=normalize(d.xz+vec2(1e-5)),s=normalize(uSun.xz);float az=dot(a,s)*.5+.5;az*=az;
  // 天刚要亮：天边一线炭红
  vec3 pre=vec3(.90,.185,.055)*exp(-h*30.)+vec3(.20,.045,.070)*exp(-h*7.)+vec3(.012,.008,.028)+vec3(.05,.014,.04)*exp(-h*2.);
  // 天亮
  vec3 c=mix(vec3(.80,.275,.105),vec3(.58,.180,.140),smoothstep(.01,.17,h));
  c=mix(c,vec3(.245,.104,.165),smoothstep(.09,.27,h));c=mix(c,vec3(.060,.074,.185),smoothstep(.17,.43,h));c=mix(c,vec3(.016,.036,.102),smoothstep(.36,.74,h));
  vec3 back=mix(vec3(.30,.20,.29),vec3(.17,.145,.27),smoothstep(.0,.22,h));back=mix(back,vec3(.045,.065,.15),smoothstep(.2,.9,h));
  c=mix(back,c,smoothstep(.10,.86,az))*mix(.50,1.06,exp(-max(th-.12,0.)*1.75));
  c+=vec3(1.,.34,.10)*.52*exp(-max(th-SR,0.)*9.)+vec3(.55,.17,.07)*.42*exp(-th*2.6);
  return mix(pre*mix(.35,1.,az),c,smoothstep(.16,.92,uDawn));}
vec3 night(vec3 d){float r=dot(d.xy,d.xy);return mix(vec3(.0050,.0032,.0092),vec3(.074,.030,.052),exp(-r*17.))+vec3(.010,.012,.030)*exp(-dot(d.xy-vec2(.30,.22),d.xy-vec2(.30,.22))*9.);}
vec3 clouds(vec3 d,vec3 c){
  if(d.y<.004)return c;float th=acos(clamp(dot(d,uSun),-1.,1.)),near=exp(-th*2.2),day=smoothstep(.25,.95,uDawn);
  // 高处一片鱼鳞云，朝太阳那面被照亮
  vec2 p=d.xz/(d.y+.10);p+=vec2(uT*.0035,uT*.001);vec2 L=normalize(uSun.xz);
  vec2 w=(texture2D(uNoise,p*.030).rb-.5);vec2 q=p+w*2.2;
  float big=texture2D(uNoise,p*vec2(.021,.030)+.13).r,m=smoothstep(.44,.66,big);
  #define CELL(u) (texture2D(uNoise,(u)*vec2(.105,.150)).g*.62+texture2D(uNoise,(u)*vec2(.27,.36)+.4).g*.30+texture2D(uNoise,(u)*.62).a*.16)
  float n0=CELL(q),n1=CELL(q+L*.42);float den=smoothstep(.50,.80,n0+(big-.5)*.55)*m;float lit=clamp(.38+(n0-n1)*4.6,0.,1.);
  vec3 hi=mix(vec3(.66,.27,.31),vec3(2.1,.92,.40),near),lo=mix(vec3(.105,.075,.165),vec3(.42,.150,.160),near);
  vec3 cc=mix(lo,hi,lit*lit*(3.-2.*lit));c=mix(c,cc,den*.86*smoothstep(.10,.30,d.y)*day);
  // 天边几道长云
  float az=atan(d.x,-d.z);vec2 u=vec2(az*.62+uT*.0010,d.y*5.2);float sw=texture2D(uNoise,u*vec2(.5,.6)+.27).b-.5;
  float s0=texture2D(uNoise,u+vec2(0.,sw*.35)).r,s1=texture2D(uNoise,u+vec2(0.,sw*.35-.035)).r;
  float st=smoothstep(.52,.70,s0+.10*texture2D(uNoise,u*vec2(5.,3.)).a-.05)*smoothstep(.012,.05,d.y)*smoothstep(.36,.12,d.y);
  float e=clamp(.35+(s0-s1)*7.,0.,1.);vec3 sc=mix(mix(vec3(.30,.14,.20),vec3(.62,.20,.15),near),mix(vec3(.80,.34,.28),vec3(2.0,.95,.42),near),e);
  return mix(c,sc,st*.72*day);}
vec3 sunDisc(vec3 d,vec3 c){
  float th=acos(clamp(dot(d,uSun),-1.,1.)),e=smoothstep(SR+.0016,SR-.0016,th);if(e<=0.)return c;
  float y=(d.y-uSun.y)/SR*.5+.5;vec3 s=mix(vec3(1.10,.135,.028),vec3(1.42,.37,.070),smoothstep(-.02,.46,y));s=mix(s,vec3(1.95,.90,.27),smoothstep(.34,1.02,y));
  s*=mix(.80,1.,smoothstep(1.,.80,th/SR));return mix(c,s,e*mix(1.,.55,smoothstep(.10,.0,d.y)));}
vec3 ridge(vec3 q,vec3 c){
  float az=atan(q.x,-q.z),day=smoothstep(.12,.7,uDawn),e=.0011;
  float a=texture2D(uNoise,vec2(az*.42+.31,.17)).r,a2=texture2D(uNoise,vec2(az*1.7+.11,.63)).b,b=texture2D(uNoise,vec2(az*.60+.77,.41)).r,b2=texture2D(uNoise,vec2(az*2.9+.5,.23)).b;
  float gap=smoothstep(.05,.34,abs(az)),h1=(.010+.105*max(a-.40,0.)+.018*(a2-.5))*mix(.45,1.,gap),h2=(.004+.070*max(b-.44,0.)+.012*(b2-.5))*mix(.25,1.,gap);
  vec3 f=dawnBase(normalize(vec3(q.x,.018,q.z)));
  c=mix(c,mix(f,vec3(.20,.085,.120),.42*day),smoothstep(h1+e,h1-e,q.y)*.85*day);
  c=mix(c,mix(f,vec3(.105,.045,.085),.62*day),smoothstep(h2+e,h2-e,q.y)*.92*day);return c;}
vec3 sky(vec3 d){
  vec3 q=vec3(d.x,abs(d.y),d.z);vec3 n=night(d);if(uDawn<=0.)return n;
  vec3 c=dawnBase(q);c=sunDisc(q,c);c=clouds(q,c);c=ridge(q,c);c*=mix(1.,.5,smoothstep(0.,-.10,d.y));
  float w=mix(120.,2.,smoothstep(0.,.22,uDawn)),k=max(exp(-abs(d.y)*w),smoothstep(.10,.30,uDawn))*smoothstep(0.,.07,uDawn);
  return mix(n*(1.-smoothstep(.05,.3,uDawn)),c,k);}
vec3 mist(vec3 col,vec3 wp,float k){
  vec3 v=wp-cameraPosition;float D=length(v);vec3 d=v/D;vec3 f=dawnBase(normalize(vec3(d.x,.020,d.z)))*smoothstep(0.,.12,uDawn);
  float y=max(wp.y+1.6,0.),n=texture2D(uNoise,wp.xz*vec2(.010,.022)+uT*vec2(.0022,.0006)).r;
  float a=1.-exp(-pow(D/190.,1.5)*k);a=1.-(1.-a)*(1.-exp(-y*.95)*(1.-exp(-max(D-7.,0.)*.030))*mix(.10,1.05,smoothstep(.3,.75,n)));
  return mix(col,f,clamp(a,0.,1.));}
`,
dawnMetal:`
vec3 dawnMetal(vec3 d){
  float az=atan(d.x,d.z),y=d.y,a=abs(az)/3.14159265;
  vec3 c=mix(vec3(.014,.008,.018),vec3(.060,.026,.036),exp(-y*y*10.));c=mix(c,vec3(.020,.020,.050),smoothstep(.12,.9,y));c=mix(c,vec3(.012,.006,.012),smoothstep(0.,-.4,y));
  float v=smoothstep(1.,.25,abs(y));
  c+=vec3(1.9,.86,.36)*smoothstep(.030,.0,abs(a-.440))*v*step(0.,az)+vec3(.62,.34,.44)*smoothstep(.036,.0,abs(a-.47))*v*step(az,0.);
  c+=vec3(6.4,2.5,.80)*smoothstep(.70,.96,a)*smoothstep(-.7,.1,y)*smoothstep(1.,.15,y);
  c+=vec3(.42,.17,.11)*smoothstep(.52,.80,a)*smoothstep(-.7,0.,y);
  return c;}
`};
