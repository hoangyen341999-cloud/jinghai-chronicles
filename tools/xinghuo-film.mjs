import {spawn} from 'node:child_process'
import {once} from 'node:events'
// Real frames of the release HTML. Use the existing #qa atelier camera
// and live interactions from entering the island to mounting the hatchling.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const qa=process.argv.includes('--verify')
const v=JSON.parse(fs.readFileSync('package.json')).version
const file=process.env.MENTOR_HTML||'dist/剑气长城-v'+v+'.html'
const dir=process.env.MENTOR_HTML?'tmp/mentor-film/':'tmp/asc/'
const game=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const fps=24,frames=30*fps
fs.mkdirSync(dir,{recursive:true})
if(!qa)fs.rmSync(dir+'capture.json',{force:true})

const title='鲸海纪元 · 剑气长城 · 御灵新章 v'+v
const out=dir+'xinghuo.mp4'
const encode=[
 '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0',
 '-i','score/sky.mp3','-map','0:v','-map','1:a','-t','30','-r','24',
 '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=out:st=29.63:d=0.37',
 '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',
 '-c:v','libx264','-crf','16','-preset','fast','-threads','5',
 '-af','aresample=48000,atrim=start=0:duration=30,asetpts=PTS-STARTPTS,volume=-1.6dB,afade=t=in:d=0.085,afade=t=out:st=29.1:d=0.9',
 '-c:a','aac','-b:a','192k','-metadata','title='+title,'-metadata','comment='+game,
 '-movflags','+faststart',out
]

const movie=qa?null:spawn('ffmpeg',encode,{stdio:['pipe','ignore','inherit']})
const closed=movie&&once(movie,'close')
let writeError
movie?.stdin.on('error',e=>{writeError=e})
const shots=[
 {start:0,id:'keeper',code:'M04',role:'御灵岛主',name:'祁逐浪',tag:'御灵新章　·　守门人',light:0,
   from:[-.57,.065,1.25,1.50],to:[.08,.012,3.86,.855]},
 {start:82,id:'teacher',code:'N02',name:'阿弦',role:'听潮阁主',tag:'六艺师徒　·　衣冠入画',light:1,
   from:[-.55,.04,3.88,.835],to:[.28,.02,1.18,1.514]},
 {start:154,id:'sword',code:'N04',name:'陆照霜',role:'照雪岛主',tag:'山海群英录　·　环看衣饰',light:0,
   from:[-2.9,.023,2.45,1.225],to:[-.068,.015,1.02,1.543]},
 {start:245,id:'island',tag:'御灵岛　·　穿过石林，寻见菱晶'},
 {start:312,id:'gate',tag:'御兽之门　·　领取召唤晶石'},
 {start:366,id:'fox',tag:'桃花坳　·　遇见丹霞灵狐'},
 {start:429,id:'nest',tag:'草丛里的微光　·　拾起一枚未知灵兽蛋'},
 {start:498,id:'altar',tag:'回到法阵　·　唤醒小小的心跳'},
 {start:550,id:'birth',tag:'破壳　·　与灵兽缔结契约'},
 {start:636,id:'ride',tag:'鲸海纪元　·　从此一同远行'}
]
function take(shot,t){
 const k=(1-Math.cos(Math.PI*t))/2
 const [yaw,pitch,zoom,y]=shot.from.map((v,i)=>v+(shot.to[i]-v)*k)
 return {yaw,pitch,zoom,y,t:.86+t*2.25,pose:shot.pose||'calm'}
}

try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true,deviceScaleFactor:1})
 const errors=[],clock=p.clock
 p.on('pageerror',e=>{if(!errors.length)console.error(e.stack?.slice(0,300));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,175))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected remote request')})
 const cdp=await p.context().newCDPSession(p)
 const now=Date.now()
 await clock.install({time:new Date(now)});await clock.pauseAt(new Date(now+321))
 await p.goto(pathToFileURL(file).href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:70,timeout:30000})
 await p.evaluate(()=>Object.assign(lens.s,{quality:'high',muted:true,guide:true,started:true}))
 const brush=fs.readFileSync('node_modules/@fontsource/ma-shan-zheng/files/ma-shan-zheng-chinese-simplified-400-normal.woff2').toString('base64')
 await p.addStyleTag({content:`
 @font-face{font-family:filmbrush;src:url(data:font/woff2;base64,${brush})}
 body *{transition:none!important;animation:none!important}
 #callout,.mr-stage>:not(canvas),.mr-stage:after,#qyTheatre .qyBay>:not(canvas),#qyTheatre .qyBay:after,#qyTheatre .qyBay:before{display:none!important}
 #qyTheatre[open],.mr-work.finish54{grid-template-columns:100vw!important}
 #qyTheatre .qyShelf,.mr-work.finish54>.mr-paper{display:none!important}
 .mr-paper [data-face=eyeWidth],.mr-paper [data-face=tilt]{outline:2px solid #a14e2b;outline-offset:4px;border-radius:5px}
 .mr-range:has([data-face=eyeWidth]),.mr-range:has([data-face=tilt]){color:#9c3a26}
 .film54{position:fixed;inset:0;z-index:999;pointer-events:none;color:#fff5dc;
  background:linear-gradient(90deg,#081726ab,#08172622 17%,transparent 33%),linear-gradient(0deg,#06162674,transparent 19%,transparent 87%,#06162640);
  text-shadow:0 3px 9px #071c2ebd,0 0 26px #071c2e52;font:500 26px var(--serif)}
 .film54.world{background:linear-gradient(0deg,#06142192,transparent 18%,transparent 85%,#0816255e)}
 .film54>header{position:absolute;left:76px;top:58px;display:flex;align-items:center;gap:22px;letter-spacing:5px;font-size:32px}
 body .film54>header svg{color:#f8d7a6;width:84px!important;height:auto!important}
 .film54>header small{font:400 29px Georgia;letter-spacing:1px;color:#ffe6b0}
 .film54>aside{position:absolute;left:122px;top:28%;display:flex;align-items:flex-start;gap:22px}
 .film54>aside b{writing-mode:vertical-rl;font:400 114px/1 filmbrush;letter-spacing:12px;color:#fff8e6}
 .film54>aside span{writing-mode:vertical-rl;margin-top:17px;letter-spacing:5px;color:#ffeaca;background:#9d3828d9;outline:1px solid #f5d497;
  box-shadow:0 0 0 5px #a43b2cec,0 4px 12px #0914204d;font:600 27px/1 var(--serif);padding:10px 6px 6px;border-radius:2px;text-shadow:none}
 .film54>footer{position:absolute;bottom:63px;left:84px;font:500 25px var(--sans);letter-spacing:3px;display:grid;grid-template-columns:42px auto;align-items:center;gap:11px 15px;text-shadow:0 2px 6px #041420,0 0 22px #041420}
 .film54>footer span{grid-column:1/-1}
 .film54>footer i{display:block;width:42px;height:2px;background:#e9bf77}
 .film54>footer strong{font:600 32px var(--serif);letter-spacing:3px;color:#ffdd9b}
 #pilot,#wmarks,#progress,#callout,#sqWatch{visibility:hidden!important}
 #sheet .lgPanel{transform:scale(1.22);transform-origin:right center}
 .film54.world>footer{bottom:55px}
 `})
 await p.evaluate(async version=>{
  const element=document.createElement('div')
  element.className='film54'
  element.innerHTML='<header>'+document.querySelector('.crest svg').outerHTML+'鲸海纪元 <small>v'+version+'</small></header>'+
   '<aside><b></b><span></span></aside><footer><span>剑气长城　/　3D 实机</span><i></i><strong></strong></footer>'
  window.caption54=element
  await document.fonts.load('114px filmbrush','祁逐浪阿弦陆照霜')
  await document.fonts.ready
 },v)
 const capture=async()=>Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})).data,'base64')
 async function prepare(shot){
  await p.evaluate(({id,code,light})=>{
   const hit=selector=>{
    const button=document.querySelector(selector)
    if(!button||button.disabled)throw Error('missing '+selector)
    button.click()
   }
   const gallery=k=>hit('[data-qy="'+k+'"]')
   const action=k=>hit('[data-a="'+k+'"]')
   const island=k=>hit('#sheet [data-a="'+k+'"]')
   switch(id){
    case 'keeper':hit('#codex-open');gallery('view/'+code);break
    case 'teacher':case 'sword':gallery('view/'+code);break
    case 'island':gallery('back');hit('#ling-start');break
    case 'gate':hit('.lgStrip [data-a="ling-gate"]');break
    case 'fox':island('ling-book');island('ling-wild/fox');break
    case 'nest':island('ling-book');island('ling-pick');break
    case 'altar':island('ling-altar');break
    case 'birth':island('ling-hatch');break
    case 'ride':island('ling-ride/'+lens.s.modes.ling.following);break
   }
   if(code)gallery('light/'+light)
  },shot)
  if(shot.code)await p.waitForFunction(k=>document.querySelector('#qyTheatre')?.dataset.ready===k,shot.code,{polling:60,timeout:20000})
  await clock.fastForward(66)
  if(!shot.from){
   const count=shot.id==='island'?6:shot.id==='birth'?0:2
   for(let n=0;n<count;n++)await clock.fastForward(44)
  }
  await p.evaluate(async ({id,tag,name,role,from})=>{
   const el=window.caption54
   const theatre=document.querySelector('#qyTheatre')
   ;(theatre||document.body).append(el)
   el.classList.toggle('world',!from)
   el.querySelector('aside').hidden=!name
   el.querySelector('aside b').textContent=name||''
   el.querySelector('aside span').textContent=role||''
   el.querySelector('footer strong').textContent=tag
   if(from&&typeof window.atelierShot!=='function')throw Error('missing atelier camera')
   if(!from){
    if(!lens.world||(!['island','ride'].includes(id)&&lens.modal!=='ling'))throw Error('missing island view '+id+' / '+lens.modal)
    if(id==='ride'&&!lens.world.trek.beast)throw Error('ride failed')
    await Promise.all([...document.querySelectorAll('#sheet img')].map(img=>img.decode()))
   }
   await document.fonts.ready
  },shot)
  await p.waitForTimeout(225)

 }
 for(const [i,shot] of shots.entries()){
  const end=shots[i+1]?.start??frames
  const stills=[shot.start,Math.floor((shot.start+end)/2),end-1]
  await prepare(shot)
  let previous=shot.start
  for(const n of qa?stills:Array.from({length:end-shot.start},(_,k)=>k+shot.start)){
   const t=(n-shot.start)/(end-shot.start-1)
   if(shot.from){
    const frame=take(shot,t)
    await p.evaluate(frame=>window.atelierShot(frame),frame)
   }else{
    const next=Math.round(1000*n/fps)-Math.round(1000*previous/fps)
    const steps=qa?Math.max(1,n-previous):1
    if(shot.id==='gate'&&previous<338&&n>=338)await p.evaluate(()=>document.querySelector('#sheet [data-a="ling-take"]').click())
    if(shot.id==='nest'&&previous<461&&n>=461)await p.evaluate(()=>document.querySelector('#sheet [data-a^="ling-lift/"]').click())
    if(shot.id==='island'||shot.id==='ride'){
     await p.evaluate(({id,t})=>{
      const w=lens.world,p=w.p
      if(id==='island'){p.view=-.21+.32*t;p.pitch=-.23+.295*t;p.zoom=9.1-2.6*t}
      if(id==='ride'){p.view=-.14-1.12*t;p.pitch=-.19-.06*t;p.zoom=7.29+.83*t;w.glide(t<.57);w.joy(t<.45?0:.53,t<.32?0:.63)}
     },{id:shot.id,t})
    }
    for(let i=0;i<steps;i++)await clock.fastForward(Math.max(1,Math.round(next/steps)))
    previous=n
   }
   if(errors.length)throw Error(errors[0])
   const image=await capture(),key=String(n).padStart(4,'0')
   if(movie){
    assert.ok(image.length>5800)
    if(writeError)throw writeError
    if(!movie.stdin.write(image))await once(movie.stdin,'drain')
   }
   if(stills.includes(n))fs.writeFileSync(dir+'check-'+key+'.jpg',image)
  }
  console.log(shot.id,shot.start,end-1)
 }
 assert.deepEqual(errors,[])
 if(movie){
  movie.stdin.end()
  assert.equal((await closed)[0],0)
  fs.writeFileSync(dir+'capture.json',JSON.stringify({game,v,fps,frames}))
 }
 console.log(qa?'Island film preflight passed':'Recorded '+frames+' gameplay frames')
}finally{movie?.stdin.end();await browser.close()}
