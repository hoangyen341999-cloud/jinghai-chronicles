// Self-contained side-by-side costume references and release WebGL stills.
import fs from 'node:fs'
import sharp from 'sharp'
import {castByCode} from '../src/cast.js'
import {hosts,tutors,aides} from '../src/mentors.js'
const v=JSON.parse(fs.readFileSync('package.json')).version
const order=[hosts.find(q=>q.id==='ling'),...tutors.flatMap((q,i)=>[q,aides[i]]),...hosts.filter(q=>!q.art&&q.id!=='ling')]
const b64=buf=>'data:image/webp;base64,'+buf.toString('base64')
const src='tmp/lingqi/',data=[]
for(const q of order){
 const {code,art,master}=q,n=castByCode(code)
 data.push({name:n.name,code,job:q.job,place:q.place.name,art:art||'',aide:!!master,story:q.speech,
  frames:[b64(fs.readFileSync('full/'+code+'.webp')),...['front','back'].map(s=>b64(fs.readFileSync(src+code+'-'+s+'.webp'))),
  b64(await sharp(src+code+'.jpg').resize(862,954).webp({quality:92}).toBuffer())]})
}
if(data.length!==31||new Set(data.map(q=>q.code)).size!==31)throw Error('角色缺页')
const page=`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>鲸海定妆录 · 御灵新章 v${v}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at top,#235056,#102c34 52%,#081d25);color:#fff3d9;font:16px/1.6 "Songti SC","Noto Serif CJK SC",serif}
main{max-width:1810px;margin:auto;width:96vw;height:100dvh;min-height:590px;display:grid;gap:1.8vw;grid-template-columns:clamp(240px,20vw,343px) 1fr;padding:clamp(16px,3.6vh,58px) 1.4vw}
header,nav,footer,.who,aside h1,.tabs{display:flex;align-items:center;justify-content:space-between;gap:12px}
button,select{font:inherit;color:inherit;cursor:pointer;border:1px solid #e0c3884d;background:transparent;padding:.35em 1em;border-radius:100px}
button:hover,button:focus-visible{background:#235154}button[aria-pressed=true]{color:#183337;background:#f3deae}
aside{display:grid;grid-template-rows:auto auto auto 1fr;gap:15px;min-height:0;border-right:1px solid #f6dca640;padding-right:1.5vw}
h1,h2,p,figure{margin:0}aside h1{font-size:clamp(24px,2.3vw,42px);letter-spacing:.08em;font-weight:500}
aside h1 b{font:500 16px/1.2 serif;letter-spacing:.1em;border:2px double #f6dcac;color:#fce8bc;background:#81342a;display:block;padding:3px 4px}
em,small{color:#d7c9a3;letter-spacing:.09em;font-style:normal}.tabs{gap:4px}.tabs button{flex:1;white-space:nowrap;font-size:14px;padding:.32em .3em}
nav{min-height:0;overflow:auto;display:block;padding-right:9px;scrollbar-color:#9c8f68 #203c43;scrollbar-width:thin}
nav button{width:100%;display:flex;justify-content:space-between;align-items:center;border:0;border-bottom:1px solid #c9d7c520;border-radius:0;padding:.66em .65em;text-align:left;font-size:18px}
nav button small{font-size:13px;letter-spacing:0}nav button[aria-pressed=true] small{color:#624728}
article{display:grid;min-height:0;grid-template-rows:auto 1fr auto;gap:1.7vh}h2{font-size:clamp(25px,2.4vw,44px);letter-spacing:.1em;font-weight:500}header .who em{border-left:1px solid #e9c79075;padding-left:15px}
section{display:flex;align-items:stretch;gap:1.1vw;min-height:0}figure{flex:1;border:1px solid #f4d59b66;background:#0a202acc;position:relative;display:flex;justify-content:center;min-width:0;overflow:hidden;border-radius:4px}
img{width:100%;height:100%;object-fit:contain;display:block;cursor:zoom-in}
figcaption{position:absolute;left:13px;top:14px;letter-spacing:.15em;pointer-events:none;font-size:13px;color:#ffe3a8;background:#0c2631e6;border:1px solid #c9a26866;padding:4px 11px}
footer p{color:#f8eac7;max-width:76%;line-height:1.6}footer span{color:#e2be7e;font:italic 20px Georgia;min-width:58px;text-align:center}
dialog{position:fixed;inset:0;margin:auto;padding:0;background:none;border:none;max-height:98dvh;max-width:100vw;color:white}dialog img{height:96dvh;max-width:98vw;cursor:zoom-out}dialog::backdrop{background:#021017f2}
select{display:none;background:#163e45}
@media(max-width:950px){main{display:flex;flex-direction:column;gap:14px;padding-top:14px;min-height:560px}aside{display:flex;gap:12px;border:0;align-items:center;justify-content:space-between;padding:0}aside em,aside h1 b,nav,aside .tabs{display:none}aside h1{font-size:21px}select{display:block;max-width:60%;font-size:14px}article{flex:1}header{align-items:start}header .who{align-items:start;display:block}header .who em{border:0;padding:0;font-size:13px}.tabs button{font-size:13px;padding:.34em .64em}footer{display:grid}footer .who{justify-content:center}footer p{max-width:100%;font-size:14px;min-height:3.3em}figcaption{left:4px;top:5px;font-size:11px}h2{font-size:23px}section{gap:6px}}
.detail{display:none}
@media(max-aspect-ratio:3/5) and (min-height:672px){
 section{display:grid;grid-template:minmax(0,1fr) minmax(0,72vw)/repeat(2,minmax(0,1fr))}
 .detail{display:flex;grid-area:1 / 1 / 2 / -1}
 .detail img{object-fit:cover;object-position:50% 42%}
 figure{min-height:0}
}
</style>
<main><aside><h1>鲸海定妆录<b>御灵<br>新章</b></h1><em>鲸海纪元　/　v${v}</em><div class="tabs" id="filter"><button>全部</button><button>岛主</button><button>师徒</button></div><nav></nav><select aria-label="角色"></select></aside>
<article><header><div class="who"><h2></h2><em></em></div><div class="tabs" id="angles"><button>正面</button><button>背面</button><button>近景</button></div></header>
<section><figure><img alt="全身定妆照" tabindex="0"><figcaption>定妆写真</figcaption></figure><figure><img alt="实机模型" tabindex="0"><figcaption id="shot">实机正面</figcaption></figure><figure class="detail"><img alt="实机细节" tabindex="0"><figcaption>五官与衣饰</figcaption></figure></section>
<footer><p></p><div class="who"><button id="prev" aria-label="上一位">←</button><span></span><button id="next" aria-label="下一位">→</button></div></footer></article>
</main><dialog><img alt="放大查看"></dialog>
<script>
const data=${JSON.stringify(data)},get=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
let list=data,i=0,angle=1
const press=(s,q)=>all(s+' button').forEach((el,index)=>el.setAttribute('aria-pressed',q===index))
function show(n){
 i=(n+list.length)%list.length
 const q=list[i]
 get('select').value=i;get('h2').textContent=q.name;get('header em').textContent=q.place+' · '+q.job
 get('footer p').textContent=q.story
 get('footer span').textContent=String(i+1).padStart(2,'0')+' / '+list.length
 get('#shot').textContent=['','实机正面','实机背面','实机近景'][angle]
 all('figure img').forEach((el,k)=>el.src=q.frames[k===2?3:k?angle:0])
 press('#angles',angle-1);press('nav',i)
 all('nav button')[i].scrollIntoView({block:'nearest'})
}
function filter(k){
 press('#filter',k);list=data.filter(q=>k===0||k===1&&!q.aide||k===2&&q.art)
 get('nav').innerHTML=list.map(q=>'<button>'+q.name+'<small>'+q.place+'</small></button>').join('')
 get('select').innerHTML=list.map((q,j)=>'<option value="'+j+'">'+q.name+' · '+q.place+'</option>').join('')
 all('nav button').forEach((b,j)=>b.onclick=()=>show(j))
 show(0)
}
get('select').onchange=e=>show(+e.target.value)
all('#filter button').forEach((b,j)=>b.onclick=()=>filter(j))
all('#angles button').forEach((b,j)=>b.onclick=()=>{angle=j+1;show(i)})
get('#prev').onclick=()=>show(i-1);get('#next').onclick=()=>show(i+1)
const dlg=get('dialog')
all('figure img').forEach(img=>{img.onclick=()=>{get('dialog img').src=img.src;dlg.showModal()};img.onkeydown=e=>{if(e.key==='Enter')img.click()}})
dlg.onclick=()=>dlg.close()
onkeydown=e=>{if(dlg.open||e.target.nodeName==='SELECT')return;if(e.key==='ArrowRight')show(i+1);if(e.key==='ArrowLeft')show(i-1)}
filter(0)
</script></html>`
fs.writeFileSync('gallery/定妆对照-v'+v+'.html',page)
console.log(data.length,'角色 · 写真与三组实机镜头',Buffer.byteLength(page))

