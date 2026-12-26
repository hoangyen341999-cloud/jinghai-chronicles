// node tools/yunqi-compare.mjs — package the two captured builds, without re-encoding.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const views = {half:'半身', front:'全身', angle:'斜侧', side:'正侧', back:'背面', eyes:'面部'}
const people = [
  {
    code:'M04', name:'祁逐浪', role:'御灵岛主',
    notes:{
      half:'右手从身侧抬起，掌心托着明珠。肩甲收窄，胸前的鳞片排得更密。',
      front:'看珠光下方垂落的薄纱，再对照腰封两侧的衣摆和靴面。',
      angle:'侧过身，能看清掌心的明珠、肩甲下沿和向后扬起的发束。',
      side:'看抬臂时肩甲怎样贴住上臂，以及肘下透出背景的薄纱。',
      back:'长发偏向一肩，露出另一侧的肩甲。两边衣袖外多了一层薄纱。',
      eyes:'对照眉弓、鼻翼和下颌。两版五官相近，变化更明显的是领口与鬓发。'
    }
  },
  {
    code:'N04', name:'陆照霜', role:'执剑人',
    notes:{
      half:'交领位置降低，露出颈侧。左手移到身前，袖后多了一层淡紫薄纱。',
      front:'左右两片袖纱垂过膝头。看浅色内襟怎样从腰封下延伸到裙摆。',
      angle:'抬起的左手露出袖口，近侧的薄纱从肩后向外展开。',
      side:'顺着肩线看向肘部，比较抬手前后的手腕位置与袖口轮廓。',
      back:'剑仍然斜背在身后。留意两侧新增的薄纱和收紧的后腰。',
      eyes:'对照发际线、眉眼和唇形。两版面容相近，颈侧露出的面积有变化。'
    }
  },
  {
    code:'N15', name:'松亭先生', role:'礼学博士',
    notes:{
      half:'右手从腰侧移到下颌，翻起的宽袖露出金边。腰间的小棋盘仍在。',
      front:'看抬手沉思时展开的右袖，再对照腰带位置和袍摆的宽度。',
      angle:'从斜侧能看清指尖与胡须的距离，以及宽袖从肘下垂落的角度。',
      side:'看屈肘后手指与下颌之间的空隙，宽袖内侧也随之露出。',
      back:'抬臂的一侧露出宽袖，腰封下的长袍从背后看更修长。',
      eyes:'看眼角、鬓发与短须。两版面容相近，抬起的指尖进入了画面下沿。'
    }
  }
]

function image(file, mime) {
  return 'data:image/'+mime+';base64,'+readFileSync(new URL(file, root)).toString('base64')
}
for (const person of people) {
  person.reference = image('full/'+person.code+'.webp','webp')
  for (const stage of ['base','final']) {
    person[stage] = Object.fromEntries(Object.keys(views).map(view => [
      view, image('review/model/'+stage+'/'+person.code+'-'+view+'.jpg','jpeg')
    ]))
  }
}

const page = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>人物改造实录 · 剑气长城 v5.5.0</title>
<style>
*{box-sizing:border-box}
:root{
 --serif:"Songti SC","STSong","Noto Serif CJK SC",SimSun,serif;
 --brush:"Kaiti SC",KaiTi,STKaiti,var(--serif);
 --ink:#0a2126;--silk:#1c464a;--mist:#bfd5d1;--paper:#fff6dc;--gold:#f1cf91;
 --line:color-mix(in srgb,var(--gold),transparent 70%);
 --height:clamp(450px,min(100dvh - 248px,(100vw - 354px)*.61538),1024px);
}
:root[data-person=N04]{--ink:#191d32;--silk:#3c4363;--mist:#d0d4e7}
:root[data-person=N15]{--ink:#1e211e;--silk:#474332;--mist:#d7d4bd}
body{margin:0;color:var(--paper);background:radial-gradient(ellipse at 72% 10%,var(--silk),var(--ink) 75%) fixed;font:15px/1.7 "PingFang SC","Microsoft YaHei",sans-serif}
button{background:none;border:0;color:inherit;font:inherit;padding:0;cursor:pointer}
button:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
button:hover{color:var(--gold)}
button[aria-pressed=true]{color:var(--gold)}
h1,h2,p,figure{margin:0}
img{display:block}
main{width:min(95vw,calc(var(--height)*1.625 + 306px));margin:auto;min-height:100dvh;display:flex;flex-direction:column;justify-content:center;padding:16px 0}
header,nav,.switches,.person,header>div,figcaption,.controls,.caption,.foot{display:flex;align-items:center}
header,.foot,figcaption,.controls{justify-content:space-between}
header{padding-bottom:14px;border-bottom:1px solid var(--line);gap:10px}
header>div{gap:15px}
h1{font:500 clamp(26px,2.9vw,41px)/1.3 var(--brush);letter-spacing:.09em}
.seal{font:600 17px/1.05 var(--brush);text-align:center;border:3px double;color:var(--gold);border-radius:4px;padding:3px;transform:rotate(-3deg)}
nav{gap:clamp(14px,2.6vw,44px)}
.person{gap:10px;position:relative;font:600 19px var(--serif);min-height:46px}
.person img{width:42px;height:42px;object-fit:cover;border-radius:50%;outline:1px solid var(--line);outline-offset:2px}
.person[aria-pressed=true] img{outline-color:var(--gold)}
.person[aria-pressed=true]:after{content:"";position:absolute;bottom:-15px;left:0;right:0;height:2px;background:var(--gold)}
article{display:grid;grid-template-columns:minmax(0,1fr) 258px;gap:clamp(20px,3vw,40px);margin:14px 0}
.pair{display:flex;justify-content:center;gap:10px}
figure{min-width:0;max-width:calc(50% - 5px)}
figcaption{justify-content:center;gap:clamp(7px,1.5vw,22px);font:600 18px/1.5 var(--serif);padding-bottom:8px;letter-spacing:.06em}
figcaption small{font:16px Georgia,serif;letter-spacing:.04em}
figure+figure figcaption{color:var(--gold)}
.plate{display:block;cursor:zoom-in;position:relative}
.plate:after{content:"";position:absolute;inset:0;border:1px solid var(--line)}
.plate img{width:auto;height:var(--height);max-width:100%;object-fit:contain}
aside{display:flex;flex-direction:column;gap:12px;min-width:0;padding-top:29px}
.caption{gap:14px}
h2{font:500 clamp(30px,2.5vw,40px)/1.4 var(--brush);letter-spacing:.08em}
#role{color:var(--gold);font:16px var(--serif);white-space:nowrap}
#note{font-size:16px;line-height:1.8;min-height:5.4em;color:var(--mist)}
#ref{margin:auto auto 0;display:flex;flex-direction:column;align-items:center;gap:8px;font:16px var(--serif);color:var(--gold);cursor:zoom-in}
#ref img{height:clamp(200px,calc(var(--height) - 214px),376px);outline:1px solid var(--line);outline-offset:3px}
#ref small{font-size:13px;color:var(--mist)}
.controls{border-top:1px solid var(--line);padding-top:10px}
.switches{gap:6px}
.switches button,.exit{min-height:42px;padding:4px 20px;font:600 17px var(--serif);letter-spacing:.08em}
.switches button[aria-pressed=true]{color:var(--ink);background:var(--gold);clip-path:polygon(7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px),0 7px)}
.switches button:focus-visible{box-shadow:inset 0 0 0 3px var(--paper)}
.tip,.foot{color:var(--mist);font-size:13px}
.foot{margin-top:8px;gap:14px}
.foot span{white-space:nowrap;color:var(--gold);letter-spacing:.12em;font-family:var(--serif)}
dialog{margin:0;border:0;padding:0;width:100vw;max-width:none;height:100dvh;max-height:none;background:var(--ink);color:inherit}
dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
body:has(dialog[open]){overflow:hidden}
dialog header{padding:6px 3vw}
#title{font:19px var(--serif)}
#large{width:100%;height:100%;object-fit:contain}
#versions{justify-content:center;padding:10px 0 max(10px,env(safe-area-inset-bottom))}
@media(max-width:980px){
 main{width:min(95vw,830px);padding:12px 0}
 article{display:contents}
 .pair{margin:13px 0;gap:6px}
 .plate img{height:auto;max-height:70dvh}
 figure{max-width:calc(50% - 3px)}
 aside{order:2;display:grid;grid-template-columns:1fr auto;gap:6px 22px;padding:18px 0;border-bottom:1px solid var(--line);align-items:center}
 #ref{grid-area:1 / 2 / 3 / 3;font-size:14px}
 #ref img{height:138px}
 #ref small{display:block}
 #note{min-height:0;align-self:start}
 .caption{align-self:end}
 .foot{order:3}
 .controls{justify-content:center;flex-wrap:wrap;gap:8px}
 .person{font-size:17px}
 .tip{text-align:center}
 .seal{font-size:14px}
 nav{gap:14px}
 .person img{width:34px;height:34px}
}
@media(max-width:730px){
 header:not(dialog header){display:grid;justify-content:stretch;gap:10px;padding-bottom:9px}
 header>div,nav{justify-content:center}
 nav{justify-content:space-around;gap:4px}
 .person{font-size:16px;gap:7px;min-height:40px}
 .person[aria-pressed=true]:after{bottom:-10px}
 .person img{width:29px;height:29px}
 main{justify-content:flex-start}
 figcaption{font-size:14px;letter-spacing:0;padding-bottom:4px}
 figcaption small{font-size:13px}
 .pair{margin:9px 0}
 .switches{justify-content:space-between;gap:0;width:100%}
 .switches button{font-size:15px;letter-spacing:0;padding:0 10px}
 #views button{flex:1;padding:0}
 #versions button{padding:0 8px;font-size:14px}
 aside{padding:11px 5px;gap:8px 14px}
 #note{font-size:14px}
 #ref img{height:108px}
 .caption{gap:6px}
 h2{font-size:24px}
 #role{font-size:13px}
 .foot span,.keys{display:none}
 .tip,.foot{font-size:12px}
 #title{font-size:16px}
 .exit{font-size:15px;padding:0 5px}
}
@media(max-width:360px){.person{font-size:15px} .person img{width:23px;height:23px} h2{font-size:21px} #role{display:none}}
</style>
</head>
<body>
<main>
<header>
 <div><span class="seal">鲸海<br>纪元</span><h1>人物改造实录</h1></div>
 <nav aria-label="选择角色"></nav>
</header>
<article>
 <section class="pair" aria-label="实机截图对照">
  <figure><figcaption>改造前实机<small>v5.4.0</small></figcaption><button class="plate" data-stage="base"><img alt=""></button></figure>
  <figure><figcaption>改造后实机<small>v5.5.0</small></figcaption><button class="plate" data-stage="final"><img alt=""></button></figure>
 </section>
 <aside>
  <div class="caption"><h2></h2><span id="role"></span></div>
  <p id="note" aria-live="polite"></p>
  <button id="ref" data-stage="reference"><img alt=""><span>定妆参考 <small>非实机</small></span></button>
 </aside>
</article>
<div class="controls">
 <div id="views" class="switches" role="group" aria-label="选择视角"></div>
 <p class="tip"><span class="keys">← → 切换视角　</span>点图放大，可在同一位置切换版本</p>
</div>
<div class="foot"><p>两版均为实机原图。服饰按定妆照近似还原，视角、光照与姿态差异会影响轮廓和色泽。</p><span>剑气长城</span></div>
</main>
<dialog aria-labelledby="title">
 <header><p id="title"></p><button class="exit">关闭 ×</button></header>
 <img id="large" alt="">
 <div id="versions" class="switches" role="group" aria-label="查看版本"></div>
</dialog>
<script>
const people = ${JSON.stringify(people)}
const views = ${JSON.stringify(views)}
const stages = {base:'实机 v5.4.0', final:'实机 v5.5.0', reference:'定妆参考'}
const get = selector => document.querySelector(selector)
const dialog = get('dialog')
let person = people[0], view = 'half', stage = 'final'

function choices(selector, items, select) {
  const row = get(selector)
  for (const [key, label] of Object.entries(items)) {
    const button = document.createElement('button')
    button.textContent = label
    button.value = key
    button.onclick = () => select(key)
    row.append(button)
  }
  return key => {
    for (const button of row.children) button.setAttribute('aria-pressed', button.value === key)
  }
}

const pickPerson = choices('nav',Object.fromEntries(people.map(p => [p.code,p.name])), code => {
  person = people.find(p => p.code === code)
  render()
})
people.forEach((p,i) => {
  const icon = new Image()
  icon.alt = ''
  icon.src = p.final.eyes
  get('nav').children[i].className = 'person'
  get('nav').children[i].prepend(icon)
})
const pickView = choices('#views',views, key => { view = key; render() })
const pickStage = choices('#versions',stages, show)

function setImage(img, key) {
  const ref = key === 'reference'
  img.alt = person.name + ' · ' + (ref ? '定妆参考（非实机）' : views[view] + ' · ' + stages[key])
  img.src = ref ? person.reference : person[key][view]
}
function render() {
  document.documentElement.dataset.person = person.code
  pickPerson(person.code)
  pickView(view)
  get('h2').textContent = person.name
  get('#role').textContent = person.role
  get('#note').textContent = person.notes[view]
  for (const button of document.querySelectorAll('[data-stage]')) {
    setImage(button.firstElementChild,button.dataset.stage)
  }
}
function show(key) {
  stage = key
  const large = get('#large')
  setImage(large,key)
  get('#title').textContent = large.alt
  pickStage(key)
  if (!dialog.open) dialog.showModal()
}
for (const button of document.querySelectorAll('[data-stage]')) {
  button.onclick = () => show(button.dataset.stage)
}
get('.exit').onclick = () => dialog.close()
document.addEventListener('keydown',event => {
  if (event.altKey || event.metaKey || event.ctrlKey || !['ArrowLeft','ArrowRight'].includes(event.key)) return
  event.preventDefault()
  const keys = Object.keys(dialog.open ? stages : views)
  const index = keys.indexOf(dialog.open ? stage : view)
  const next = keys[(index + (event.key === 'ArrowLeft' ? -1 : 1) + keys.length) % keys.length]
  if (dialog.open) show(next)
  else { view = next; render() }
})
render()
</script>
</body>
</html>`

mkdirSync(new URL('gallery/', root), {recursive:true})
const output = new URL('gallery/人物改造实录-v5.5.0.html', root)
writeFileSync(output, page)
console.log(decodeURIComponent(output.pathname))
