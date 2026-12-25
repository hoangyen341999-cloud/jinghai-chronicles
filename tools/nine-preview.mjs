// Capture in-game cameras with a deterministic display clock, then add film
// captions and a bespoke instrumental score. This is not an FPS benchmark.
// node tools/nine-preview.mjs [bundle.html] [--sample|--mux]
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {landOf} from '../src/poem-lands.js'
import {verses} from '../src/verse-book.js'

const sample=process.argv.includes('--sample'),fps=24
const bundle=process.argv.slice(2).find(p=>!p.startsWith('--'))||'dist/沧澜书院.html'
const dir='tmp/nine/footage-'+(sample?'sample':'film'),dest='gallery/九天诗境.mp4'
const shots=[
 [26,.035,.243,'江南可采莲，莲叶何田田。'],
 [24,.047,.173,'孤帆远影碧空尽，唯见长江天际流。'],
 [3,.195,.36,'孤舟蓑笠翁，独钓寒江雪。'],
 [28,.086,.315,'大漠孤烟直，长河落日圆。'],
 [29,.46,.628,'星汉灿烂，若出其里。'],
 [17,.192,.417,'东风夜放花千树，更吹落，星如雨。'],
 [12,.36,.624,'不知天上宫阙，今夕是何年。']
]
fs.mkdirSync(dir,{recursive:true})
const count=48+72+shots.length*48+24+108+48+84
assert.equal(count,720)
const duration=count/fps
function mux(){
 const file=dir+'/preview.mp4'
 execFileSync(process.execPath,['tools/nine-score.mjs'])
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate',String(fps),'-start_number','0','-i',dir+'/%04d.jpg','-i','tmp/nine/soundtrack.wav','-t',String(duration),'-vf','fade=t=out:st='+(duration-.57)+':d=0.57','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-threads','3','-preset','fast','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=-4dB,afade=t=out:st=29.35:d=0.65','-movflags','+faststart',file])
 fs.copyFileSync(file,dest)
}
if(process.argv.includes('--mux')){mux();process.exit()}

const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
let index=0,age=0
try{
 const p=await b.newPage({viewport:{width:1920,height:1080},offline:true})
 const grab=await p.context().newCDPSession(p)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)}).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
 const start=Date.now()
 await p.clock.install({time:new Date(start)})
 await p.clock.pauseAt(new Date(start+500))
 await p.goto(pathToFileURL(bundle).href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:65})
 await p.addStyleTag({content:`
 #pilot>:not(#rest),#callout,.skyHud,.azPanel,.azKeys,.azHint,.wh-show header{visibility:hidden!important}
 #film{position:fixed;inset:0;z-index:3000;pointer-events:none;
  background:radial-gradient(ellipse 65% 34% at 14% 100%,#001327b5,transparent)}
 #film span{position:absolute;left:5.3%;bottom:7%;color:#fffbee;font:600 50px/1.45 "Songti SC",serif;letter-spacing:.095em;
  text-shadow:0 2px 4px #001423,0 1px 18px #011c33}
 #film small{display:flex;align-items:center;gap:16px;font:700 24px "Songti SC",serif;letter-spacing:.21em;color:#ffdf96;padding-bottom:9px}
 #film small:before{content:"";width:9px;height:9px;border:2px solid #ffda95;transform:rotate(45deg);box-shadow:inset 0 0 0 2px #232d39;background:#ffda95}
 #film.preset span{top:11%;bottom:auto;font-size:48px} #film.hero span{font-size:76px;letter-spacing:.19em}
 `})
 await p.evaluate(()=>{
  const el=document.createElement('div');el.id='film';document.body.append(el)
  window.tag=([name,line,hero])=>{
   el.hidden=!name;el.className=hero?'hero':''
   el.innerHTML='<span><small>'+name+'</small>'+line+'</span>'
  }
  window.act=(what,key)=>document.querySelector('[data-'+what+'="'+key+'"]').click()
  window.seek=v=>{
   const slider=document.querySelector('.skyTime input')
   slider.value=Math.round(v*1000);slider.dispatchEvent(new Event('input',{bubbles:true}))
  }
  lens.s.muted=true;lens.s.quality='high';lens.s.guide=false;lens.s.started=true;lens.start()
  lens.world.go('cloud',true);lens.s.night=false
 })
 const label=(...text)=>p.evaluate(args=>tag(args),text)
 const advance=async(n=1)=>{
  const prev=age;age+=n
  await p.clock.fastForward(Math.round(age*1000/fps)-Math.round(prev*1000/fps))
 }
 async function record(name,n,step){
  console.log(index,name,Math.round((Date.now()-start)/1000)+'s')
  const at=index
  for(let j=0;j<n;j++,index++){
   const pick=!sample||j===0||j===n-1||j===Math.floor(n/2)
   if(step)await step(j,j/(n-1))
   await advance()
   if(!pick)continue
   const shot=await grab.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(dir+'/'+String(index).padStart(4,'0')+'.jpg',Buffer.from(shot.data,'base64'))
  }
  assert.equal(index,at+n)
 }
 const cloud=t=>p.evaluate(t=>{
  Object.assign(lens.world.p,{x:89.5-.45*t,z:-110-1.66*t,view:-.066,pitch:.129+.036*t,zoom:6.24-1.43*t})
 },t)
 await cloud(0);await advance(2)
 await label('鲸海纪元　·　沧澜书院','时空之门',true)
 await record('时空之门',48,(_,t)=>cloud(t))
 await p.evaluate(()=>lens.rest('nine'))
 await label('四十二篇诗文　·　九重山海','直上九天',true)
 await record('飞升',72)
 for(const [id,a,z,verse] of shots){
  const land=landOf(id),v=verses[id]
  await p.evaluate(id=>{if(lens.course.phase==='up')act('nine','skip');else act('nine','atlas');act('nine','land/'+id[0]);act('nine','play/'+id[1])},[land.i,id])
  await label(land.name+'　·　'+v.author+'《'+v.title.split('·')[0]+'》',verse)
  await record(v.title,48,(_,t)=>p.evaluate(u=>seek(u),a+(z-a)*t))
 }
 await p.evaluate(()=>{lens.resume();lens.s.night=true;lens.world.go('forge',true)})
 await label('赤霄火山','镇妖窟')
 await record('火山封印',24,(_,t)=>p.evaluate(t=>{
  Object.assign(lens.world.p,{x:31.65,z:84.62-.42*t,view:.28+.096*t,pitch:.16-.04*t,zoom:6.4-1.26*t})
 },t))
 await p.evaluate(()=>lens.rest('abyss'))
 await label('镇妖窟　·　问剑','破阵战烬麟')
 await record('烬麟',108,async j=>{
  if(j===19){
   await label()
   await p.evaluate(()=>act('abyss','start'))
   await p.keyboard.down('j');await p.keyboard.down('w')
  }
  if(j===36){await p.keyboard.up('w');await p.keyboard.down('d')}
  if(j===49)await p.keyboard.press('k')
  if(j===57){await p.keyboard.up('d');await p.keyboard.down('a')}
  if(j===100){await p.keyboard.up('a');await p.keyboard.up('j')}
 })
 await p.evaluate(()=>{lens.resume();lens.enter('show');act('a','borrow')})
 await label('鲸海灯会　·　十六种花式','十二拍，排一场烟火')
 await p.evaluate(()=>document.querySelector('#film').className='preset')
 await record('花火预排',48,async j=>{
  if(j===13)await p.evaluate(()=>act('a','jump3'))
  if(j===29)await p.evaluate(()=>act('a','jump5'))
  if(j===43)await p.evaluate(()=>act('a','run'))
 })
 await p.evaluate(()=>act('a','watch'))
 await record('鲸海灯会',84,async j=>{
  if(j===0)await label()
  if(j===24)await label('鲸 海 纪 元　·　沧 澜 书 院','九天诗境',true)
 })
 assert.equal(index,count)
 assert.deepEqual(errors,[])
 if(!sample&&!process.argv.includes('--frames'))mux()
}finally{await b.close()}
