// 早字钥匙的轮廓 → SVG 路径（图标、加载时的剪影用）
const NAME='KSLKEY',IDX=[...NAME].map(c=>c.charCodeAt(0)-64),LEN=IDX.map(i=>.7+(i-5)/20*1.6),R=1.6,TIP=-3.62,YT=.95,YB=-1.15,KY=-.1;
const prof=x=>{let y=YT;IDX.forEach((_,i)=>{y=Math.min(y,R-LEN[i]+2.05*Math.max(0,Math.abs(x-(i-2.5))-.17))});return Math.min(y,-1+(x-TIP)*1.5)};
const f=n=>+n.toFixed(2),X=y=>f(-(y-KY)+4),Y=x=>f(12.3-x+.3);let pts=[],last;for(let x=3.62;x>=TIP;x-=.01)pts.push([x,prof(x)]);
const P=[];pts.forEach((b,i)=>{if(i&&i<pts.length-1){const a=last,c=pts[i+1],k1=(b[1]-a[1])/(b[0]-a[0]),k2=(c[1]-b[1])/(c[0]-b[0]);if(Math.abs(k1-k2)<.03)return}last=b;P.push(b)});
const blade=P.map(p=>`L${X(p[1])} ${Y(p[0])}`).join('');
const d=`M1.8.3h4.4a.95.95 0 0 1 .95.95v4.68a.95.95 0 0 1-.95.95H4.78v.94h2.66a.16.16 0 0 1 .16.16v.84a.16.16 0 0 1-.16.16H${X(YB)}V${Y(TIP+.16)}L${f(X(YB)-.18)} ${Y(TIP)}`+P.slice().reverse().map(p=>`L${X(p[1])} ${Y(p[0])}`).join('')+`V${Y(3.62)}H.56a.16.16 0 0 1-.16-.16V7.98a.16.16 0 0 1 .16-.16h2.66v-.94H1.8a.95.95 0 0 1-.95-.95V1.25A.95.95 0 0 1 1.8.3zM2.32 1.42a.34.34 0 0 0-.34.34v.94a.34.34 0 0 0 .34.34h3.36a.34.34 0 0 0 .34-.34v-.94a.34.34 0 0 0-.34-.34zM2.32 4.14a.34.34 0 0 0-.34.34v.94a.34.34 0 0 0 .34.34h3.36a.34.34 0 0 0 .34-.34v-.94a.34.34 0 0 0-.34-.34z`;
console.log(d);
