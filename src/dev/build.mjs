// 打包：样式和脚本并进一个网页，其余文件平铺。先把仓库根目录的 three.r170.min.js 拷进 src/js/，再 node src/dev/build.mjs → src/dist/
import fs from'node:fs';import path from'node:path';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
const R=path.resolve(import.meta.dirname,'..'),D=R+'/dist',rd=f=>fs.readFileSync(R+'/'+f,'utf8');fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D);
const font=fs.readFileSync(R+'/font/kw.woff2'),fn='kw.'+createHash('sha1').update(font).digest('hex').slice(0,8)+'.woff2';fs.writeFileSync(D+'/'+fn,font);
for(const f of['tall.jpg','wide.jpg','og.jpg'])fs.copyFileSync(R+'/img/'+f,D+'/'+f);fs.copyFileSync(R+'/js/three.r170.min.js',D+'/three.r170.min.js');
// 三维库边下边数，进度就是钥匙刻到哪儿
const SIZE=fs.statSync(R+'/js/three.r170.min.js').size,LOAD=`var T3=function(){var n=${SIZE};function get(){return fetch('three.r170.min.js').then(function(r){if(!r.ok)throw 0;if(!r.body||!r.body.getReader)return r.blob();var d=r.body.getReader(),a=[],g=0;function f(){return d.read().then(function(x){if(x.done)return new Blob(a,{type:'text/javascript'});a.push(x.value);g+=x.value.length;document.documentElement.style.setProperty('--p',Math.min(1,g/n).toFixed(3));return f()})}return f()})}return get().catch(get)}()`;
let css=rd('css/page.css').replace('../font/kw.woff2',fn).replace(/\.\.\/img\//g,'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\n+/g,'\n');
let h=rd('index.html').replace('<link rel="stylesheet" href="css/page.css">',`<link rel="preload" href="${fn}" as="font" type="font/woff2" crossorigin>\n<style>${css.trim()}</style>\n<script>${LOAD}</script>`);
const boot=['glsl','app','sound','main'].map(f=>{const s=rd(`js/${f}.js`).trim();if(s.includes('</script'))throw f;return s}).join('\n');
h=h.replace(/<script src="js\/three[\s\S]*?(?=\n<\/body>)/,()=>`<script>\nfunction boot(){\n${boot}\n}\nT3.then(function(b){document.documentElement.classList.add('cut');var s=document.createElement('script');s.src=URL.createObjectURL(b);s.onload=s.onerror=boot;document.head.appendChild(s)},boot);\n</script>`);
fs.writeFileSync(D+'/index.html',h);
const key=rd('dev/key.path').trim(),svg=(s,r)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="-4.4 -.1 16.8 16.8"><rect x="-4.4" y="-.1" width="16.8" height="16.8" rx="${r}" fill="#1c0f22"/><circle cx="4" cy="4.4" r="5" fill="#ff9d3c"/><path fill="#1c0f22" d="${key}"/></svg>`;
fs.writeFileSync(D+'/i.svg',svg(180,0));execFileSync('magick',['-background','none','-density','288',D+'/i.svg','-resize','180x180',D+'/icon-180.png']);fs.writeFileSync(D+'/i.svg',svg(48,3.8));execFileSync('magick',['-background','none','-density','384',D+'/i.svg','-resize','48x48','-define','icon:auto-resize=48,32,16',D+'/favicon.ico']);fs.unlinkSync(D+'/i.svg');
fs.writeFileSync(D+'/404.html',`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>没有这一页</title>
<script>/* 之前作品页挂在这个域名下，旧链接送回原处；带上时间戳，免得浏览器按记住的跳转又绕回来 */
(function(){var p=location.pathname.split('/')[1];if(['timbre','limu-pagoda','lake-valley','periodic-table-3d','backtap-solver','fingertip-black-hole'].indexOf(p)>=0)location.replace('https://kslkey18-alt.github.io'+location.pathname+'?t='+Date.now()+location.hash)})()</script>
<style>@font-face{font-family:KW;src:url(/${fn}) format("woff2")}body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;box-sizing:border-box;padding:0 26px 34px;background:#2a1220 url(/tall.jpg) 50% 40%/cover;color:#fff2e2;font:16px/1.7 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif}@media(min-aspect-ratio:95/100){body{background-image:url(/wide.jpg);padding:0 4.4vw 5vh}}h1{margin:0 0 14px;font:400 clamp(30px,7vmin,54px)/1.3 KW,"Songti SC",serif;text-shadow:0 2px 28px rgba(20,6,14,.8)}a{background:#ffc873;color:#2a1220;font-weight:600;text-decoration:none;line-height:46px;padding:0 21px;border-radius:23px}</style></head>
<body><h1>这扇门后没有东西。</h1><a href="/">回 kslkey.win</a></body></html>
`);
for(const f of fs.readdirSync(D))console.log(String(fs.statSync(D+'/'+f).size).padStart(8),f);
