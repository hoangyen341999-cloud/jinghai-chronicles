// Build an offline A/B viewer using only browser captures from afterlight-tour.
import {existsSync,readFileSync,copyFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const output='review/afterlight/'
mkdirSync(output,{recursive:true})
const read=tag=>JSON.parse(readFileSync('tmp/afterlight/'+tag+'/results.json','utf8'))
const archive=existsSync(output+'results.json')?JSON.parse(readFileSync(output+'results.json','utf8')):{}
const before=existsSync('tmp/afterlight/before/results.json')?read('before'):archive.before,after=read('final')
assert.deepEqual(before.errors,[]);assert.deepEqual(after.errors,[])
const names={sky:'云上望宫阙',rain:'夜雨青石',gate:'书院初见',bridge:'朱桥晴昼',landing:'展翼起飞',arch:'穿越门楼',coast:'桥下望岸',bay:'日间行舟',baynight:'雨夜行舟',court:'云上宫阙',sun:'向阳飞行',spire:'俯看海岛',dusk:'雨夜朱桥',moon:'月下飞行',light:'轻盈模式',drizzle:'日雨青石',mobile:'手机初见',flight:'手机展翼',cloud:'手机云海',wet:'手机夜雨'}
const slides=[]
for(const [id,name] of Object.entries(names)){
 const a=before.results.find(x=>x.id===id),b=after.results.find(x=>x.id===id)
 assert.ok(a&&b,id+' missing')
 for(const key of ['frame','size','eye','mode'])assert.deepEqual(a[key],b[key],id+' mismatched '+key)
 const src=id==='rain'||id==='sky'?'jpg':'webp'
 for(const [from,to] of [['before','before'],['final','after']]){
  const input='tmp/afterlight/'+from+'/'+id+'.jpg',path=output+id+'-'+to+'.'+src
  if(from==='before'&&!existsSync(input)&&existsSync(path))continue
  if(src==='jpg')copyFileSync(input,path)
  else await sharp(input).webp({quality:87}).toFile(path)
 }
 const q={high:'高清',auto:'均衡',lite:'轻盈'}[b.frame.quality||'high']
 slides.push({id,name,src,detail:(b.frame.mobile?'手机视口':'桌面')+'　'+q+'　'+b.size.join(' × ')+'　主画面绘制调用 '+a.draws+' → '+b.draws})
}
assert.equal(slides.length,20)
for(const name of ['desktop-entry','desktop-flight','desktop-rain','touch-entry','touch-flight','touch-landscape','touch-rain']){
 if(!existsSync('tmp/afterlight/final/'+name+'.jpg'))continue
 await sharp('tmp/afterlight/final/'+name+'.jpg').webp({quality:87}).toFile(output+name+'.webp')
}
const order=['before-a','after-a','after-b','before-b']
const timings=order.every(t=>existsSync('tmp/afterlight/bench-'+t+'/results.json'))?
 Object.fromEntries(order.map(t=>[t,read('bench-'+t)])):archive.timings
writeFileSync(output+'results.json',JSON.stringify({before,after,timings},null,2))
writeFileSync(output+'index.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>鲸海纪元 · 剑气长城 ｜ 晴昼与雨夜</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#07191f;color:#f6e8cb;font:15px system-ui}
main{width:min(1180px,96vw);margin:2vh auto}header,nav,aside{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
h1{font:normal 26px "Songti SC",serif;letter-spacing:.12em;margin:8px 0}
button,select{font:inherit;background:#143339;color:#f8e5b8;border:1px solid #b79760;border-radius:7px;padding:9px;cursor:pointer}
section{margin:12px auto;position:relative;width:fit-content;max-width:100%;overflow:hidden;background:#0a262e}
img{display:block;max-width:100%;max-height:71vh}#top{position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 0 0 var(--p,50%))}
section:after{content:"";position:absolute;top:0;bottom:0;width:1px;background:#ffe9b2;left:var(--p,50%);pointer-events:none}
input{accent-color:#ebb762;flex:1;cursor:ew-resize;height:25px;min-width:0}aside,p{color:#aec7c5;font-size:14px}
a{color:#f1ce92}a:focus,button:focus,select:focus,input:focus{outline:2px solid white}
@media(max-width:550px){h1{font-size:20px}nav{gap:5px}select{max-width:48vw}img{max-height:64vh}}
</style><main>
<header><h1>剑气长城 · 晴昼与雨夜</h1><nav><button id="prev">上一景</button><select aria-label="选择机位"></select><button id="next">下一景</button></nav></header>
<section><img id="base" alt="调整前"><img id="top" alt="调整后"></section>
<aside><a id="original" target="_blank">调整前 ↗</a><input aria-label="移动前后对比分界线" type="range" min="0" max="100" value="50"><a id="new" target="_blank">调整后 ↗</a></aside>
<aside><p id="detail"></p><p>移动滑块对照同一机位，点两端的文字可看原图。</p></aside>
</main>
<script>
const slides=${JSON.stringify(slides)},q=s=>document.querySelector(s),menu=q('select'),slider=q('input')
for(const [i,s] of slides.entries())menu.add(new Option(String(i+1).padStart(2,'0')+'　'+s.name,s.id))
function show(i){
 i=(i+slides.length)%slides.length
 const s=slides[i];menu.selectedIndex=i
 q('#base').src=q('#original').href=s.id+'-before.'+s.src
 q('#top').src=q('#new').href=s.id+'-after.'+s.src
 q('#detail').textContent=s.detail
}
slider.oninput=()=>q('section').style.setProperty('--p',slider.value+'%')
menu.onchange=()=>show(menu.selectedIndex)
q('#prev').onclick=()=>show(menu.selectedIndex-1)
q('#next').onclick=()=>show(menu.selectedIndex+1)
show(Math.max(0,slides.findIndex(s=>s.id===location.hash.slice(1))))
</script></html>`)
console.log('Validated',slides.length,'matched views.')
