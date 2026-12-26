import {newFace} from '../src/cast.js'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const qa=process.argv.includes('--verify')
const v=JSON.parse(fs.readFileSync('package.json')).version
const file=process.env.MENTOR_HTML||'dist/剑气长城-v'+v+'.html'
const dir=process.env.MENTOR_HTML?'tmp/mentor-film/':'tmp/asc/'
const hash=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex')
const game=hash(file)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const fps=24,frames=30*fps
fs.mkdirSync(dir,{recursive:true})
if(!qa)fs.rmSync(dir+'capture.json',{force:true})
const title='鲸海纪元 · 剑气长城 · 凌霄篇 v'+v
const out=dir+'xinghuo.mp4'

// Absolute frames, half-open ranges. The camera, animation, collision,
// equipment and damage all come from the offline game. One fresh save
// carries the same character from 听潮阁 to the top of 镇岳天隙.
const shots=[
 {at:0,id:'prologue',ms:3280,samples:[0,12,29,53]},
 {at:54,id:'whale',mix:8,ms:4710,samples:[0,9,18,32,46,58,64]},
 {at:119,id:'music',mix:9,samples:[0,10,26,40,65]},
 {at:185,id:'roam',mix:6,samples:[0,7,23,35]},
 {at:221,id:'studio',mix:4,samples:[0,8,15,22,29,39,50,62,70]},
 {at:292,id:'flight',mix:7,caption:'凌霄翼坊',line:'花信　·　引路飞姿',samples:[0,8,13,19,29,38,47,60,73,89,102,107]},
 {at:400,id:'arena',mix:6,caption:'偃师擂台',line:'照雪剑屿　·　近身切磋',samples:[0,8,26,34,38,40,44,47,49,53,58,65,69,71,72,78,88]},
 {at:489,id:'ascent',mix:7,ms:4224,caption:'镇岳天隙',line:'负岳魔君',samples:[0,8,12,20,27,34,40,45,52,58,65]},
 {at:555,id:'duel',mix:5,ms:3792,samples:[0,7,18,29,43,57,66,73,78]},
 {at:634,id:'nine',ms:792,samples:[0,3,6,9,12,15,18,21,24,27,30,33,35]},
 {at:670,id:'dawn',ms:1710,samples:[0,9,18,30,42,49]}
]

// Keep the original stereo score intact. The Foley cues are local game
// samples, with short transients centred on the contact frames.
const cues=[
 [119,'chime0',-6],[221,'chime1',-4],[292,'chime1',-3],
 [427,'motor0',-2],[438,'chime0',-2],[447,'blow2',0],
 [458,'blow1',0],[471,'blow3',0],[501,'chime1',-3],[543,'blow0',-4],
 [634,'chime1',-1],[661,'blow3',-1],[669,'chime0',-3]
]
const levels=['[1:a]aresample=48000,atrim=start=0:duration=30,asetpts=PTS-STARTPTS,volume=-1.6dB[score]',
 ...cues.map(([n,file,dB],i)=>{
  const lead=file==='motor0'?.105:file==='chime1'?.092:.044
  return '['+(i+2)+':a]aresample=48000,aformat=channel_layouts=stereo,volume='+dB+'dB,adelay='+Math.round((n/fps-lead)*48000)+'S:all=1[fx'+i+']'
 }),
 '[score]'+cues.map((_,i)=>'[fx'+i+']').join('')+'amix=inputs='+(1+cues.length)+':normalize=0:duration=first,afade=t=in:d=0.085,afade=t=out:st=29.1:d=0.9[reel]']
const encode=[
 '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0',
 '-i','score/sky.mp3',...cues.flatMap(([,file])=>['-i','foley/'+file+'.wav']),
 '-filter_complex',levels.join(';'),'-map','0:v','-map','[reel]','-t','30','-r','24',
 '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=out:st=29.63:d=0.37',
 '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',
 '-c:v','libx264','-crf','16','-preset','fast','-threads','5',
 '-c:a','aac','-b:a','192k','-metadata','title='+title,'-metadata','comment='+game,
 '-movflags','+faststart',out
]
const movie=qa?null:spawn('ffmpeg',encode,{stdio:['pipe','ignore','inherit']})
const closed=movie&&once(movie,'close')
let writeError
movie?.stdin.on('error',e=>{writeError=e})

const errors=[]
const ease=t=>(1-Math.cos(Math.PI*Math.min(1,Math.max(0,t))))/2
const key=n=>String(n).padStart(4,'0')
let p,cdp,last
const hit=selector=>p.evaluate(sel=>{
 const b=document.querySelector(sel)
 if(!b||b.disabled)throw Error('Missing control '+sel)
 b.click()
},selector)
const a=value=>hit('[data-a="'+value+'"]')
const shortcut=value=>hit('[data-stop=first] [data-a="'+value+'"]')
const press=key=>p.keyboard.press(key)
const down=key=>p.keyboard.down(key)
const up=key=>p.keyboard.up(key)
const step=ms=>p.clock.fastForward(ms)
const check=fn=>p.waitForFunction(fn,null,{polling:65,timeout:30000})
// A 1440 CSS pixel layout keeps menu lettering readable. CDP receives the
// same physical scale as the WebGL backing store, including fractional DPR.
const stage={width:1440,height:810},scale=4/3
const capture=async()=>Buffer.from((await cdp.send('Page.captureScreenshot',{
 format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true,
 clip:{x:0,y:0,...stage,scale}
})).data,'base64')

const css=`
 #screenDock,#screenHint,#yunIntro .yunVersion,#yunIntro .yunLeft,#yunIntro .yunRight,.yunTime,#callout,.wrSkip,
 .mcArena .mcTop,.mcArena .mcPad,.mcArena .mcHands,.mcArena .mcTip,.mcArena .mcLinks,
 .txTools,.txMove,.txAscent,.txBlows,.txPick,.txSkip,.txReveal,.txNotice,.txLock,.txNumbers,.txWarn,.txPlayer{display:none!important}
 #pilot>:not(#rest),#wmarks,#progress,#sqWatch{visibility:hidden!important}
 #sheet,#sheet>*,#voyager,.mcArena *,.txBattle *{transition:none!important;animation:none!important}
 .mcArena .mcVitals{width:59%!important}
 .mcArena .mcImpact{bottom:7%!important}
 .txBattle .txEnemy{top:4.2vh!important}
 #reel{position:fixed;inset:0;z-index:30000;pointer-events:none;color:#fff6dc;
   font:500 18px/1.4 var(--serif);text-shadow:0 2px 7px #021726,0 0 14px #041729bb;
   background:radial-gradient(ellipse 326px 114px at 98px 32px,#0013259c,transparent)}
 #reel header{position:absolute;top:24px;left:33px;display:grid;grid-template-columns:auto auto;align-items:center;gap:3px 10px;letter-spacing:3px;white-space:nowrap}
 #reel header svg{grid-column:1/3;justify-self:center;color:#ffda92;width:78px!important;height:auto!important}
 #reel header small{font:500 21px/1.1 Georgia;letter-spacing:1px;color:#ffe2a5}
 #reel aside{position:absolute;left:5%;bottom:9%}
 #reel aside b{font:400 57px/1.2 var(--brush);letter-spacing:5px}
 #reel aside span{display:flex;align-items:center;gap:13px;letter-spacing:4px;font-size:17px;color:#ffe2aa;margin:6px 0 0 4px}
 #reel aside span:before{content:"";display:block;width:40px;height:1px;background:#ffdb88}
 #reel aside[hidden],#reel footer[hidden]{display:none}
 #reel.flight,#reel.ascent,#reel.arena{background:linear-gradient(0deg,#0217299e,transparent 24%,transparent 87%,#0217296a),radial-gradient(ellipse 440px 177px at 126px 91%,#05142b6b,transparent)}
 #reel footer{position:absolute;left:0;width:100%;bottom:8%;font-size:27px;text-align:center;color:#ffe6aa;letter-spacing:7px}
 #reel footer:before,#reel footer:after{content:"";display:inline-block;width:92px;height:1px;background:linear-gradient(90deg,transparent,#ffdc8e);margin:0 21px 9px}
 #reel footer:after{transform:scaleX(-1)}
 #reel img{position:absolute;inset:0;width:100%;height:100%;max-width:none}
`
async function open(qaEntry){
 if(p)await p.close()
 p=await browser.newPage({viewport:stage,offline:true,deviceScaleFactor:scale,reducedMotion:'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected remote request')})
 cdp=await p.context().newCDPSession(p)
 const now=Date.now()
 await p.clock.install({time:new Date(now)})
 await p.clock.pauseAt(new Date(now+500))
 await p.goto(pathToFileURL(file).href+(qaEntry?'#qa':''))
 await check(()=>!document.querySelector('#start').disabled)
 assert.equal(await p.title(),title)
 assert.equal(await p.evaluate(()=>!!window.lens),qaEntry)
 await p.addStyleTag({content:css})
 await p.evaluate(async ({v,face})=>{
  if(face){
   Object.assign(lens.s,{quality:'high',muted:true,guide:false,started:true,costume:'sail',bareCape:true})
   lens.s.modes.visage.face=face
  }else if(document.querySelector('#yunIntro')?.dataset.step!=='intro')throw Error('Missing prologue')
  const r=window.reel=document.createElement('div')
  r.id='reel'
  r.innerHTML='<header>'+document.querySelector('.crest svg').outerHTML+'凌霄篇 <small>v'+v+'</small></header>'+
   '<aside hidden><b></b><span></span></aside><footer hidden>鲸海纪元　·　剑气长城</footer><img hidden>'
  document.body.append(r)
  await document.fonts.ready
 },{v,face:qaEntry?newFace(28):null})
}

const read=()=>p.evaluate(()=>lens.course)
async function evade(s){
 assert.equal(s.page,'play')
 if(s.hazard&&!s.hazard.resolved&&s.until<.18&&!s.cooldown)await press('k')
}
let striking=false
async function prepare(shot){
 const {id,mix,caption,line}=shot
 if(id==='prologue')await open(false)
 if(id==='whale'){
  await open(true);await hit('#start');await step(52)
  await p.evaluate(()=>{if(!lens.world)throw Error('No 3D world');lens.world.opening()})
 }
 if(id==='music'){
  await a('mentors');await a('audience/music')
  await step(58)
  await check(()=>document.querySelector('.talkPhoto img')?.naturalWidth>=1000)
  assert.equal(await p.locator('.talkScene h2').textContent(),'阿弦')
 }
 if(id==='roam'){
  await hit('.talkScene header [data-a=back]')
  await p.evaluate(()=>lens.world.go('gate',true))
  await step(42);await hit('#excursions [data-a=roam]')
  assert.equal(await p.locator('[data-stop=first] button').count(),10)
 }
 if(id==='studio'){
  await shortcut('wings');await step(62)
  assert.equal(await p.locator('[data-wing-type]').count(),6)
 }
 if(id==='flight'){
  await hit('[data-wing-save=fly]')
  assert.deepEqual(await p.evaluate(()=>[lens.s.wings.id,lens.s.wings.pattern,lens.world.trek.mode]),['elf',4,'wing'])
  await p.evaluate(()=>{lens.world.p.zoom=7.5})
  await down('Space')
 }
 if(id==='arena'){
  await up('w');await up('Shift');await up('d')
  await hit('#excursions [data-a=roam]');await shortcut('mech')
  await check(()=>document.querySelector('.mcArena')?.dataset.page==='menu')
  await step(61);await hit('[data-mech=start3]')
 }
 if(id==='ascent'){
  assert.equal(await p.locator('.mcVitals>div:last-child small').textContent(),'121')
  await hit('[data-mech=pause]');await hit('[data-mech=exit]');await step(61)
  await hit('#excursions [data-a=roam]');await shortcut('titan');await step(61)
  await hit('[data-titan="rank/0"]');await hit('[data-titan=ground]')
  assert.equal((await read()).craft,'sword')
  await p.mouse.move(730,380)
  await p.evaluate(()=>document.querySelector('.txBattle').dispatchEvent(new WheelEvent('wheel',{deltaY:570})))
  assert.ok((await read()).zoom>8)
 }
 if(id==='duel'){
  // Play the middle of this same fight off camera, without setting stats
  // or teleporting. Save the full charge for the last nine swords.
  let s=await read()
  assert.ok(s.maxHeight>70)
  for(let i=0;s.enemy>590&&i<145;i++){
   await evade(s);await step(108);s=await read()
  }
  assert.equal(s.chi,100);assert.equal(s.armour[3],0);assert.ok(s.perfect>=1)
  striking=true
 }
 if(id==='nine'){
  const s=await read()
  console.log('Last charge',s.enemy,'hp,',s.perfect,'parries,',Math.round(s.y),'above ground')
  assert.ok(s.enemy>0&&s.enemy<=288&&s.chi===100)
  await press('q')
 }
 if(id==='dawn'){
  const s=await read()
  assert.equal(s.page,'drop');assert.equal(s.enemy,0);assert.ok(s.loot?.gifts.length)
  await up('d')
 }
 await p.evaluate(async ({id,caption,line,previous})=>{
  const r=window.reel
  r.className=id
  r.querySelector('aside').hidden=!caption
  r.querySelector('aside b').textContent=caption||''
  r.querySelector('aside span').textContent=line||''
  r.querySelector('footer').hidden=id!=='dawn'
  const still=r.querySelector('img')
  still.hidden=!previous
  if(previous){still.src='data:image/jpeg;base64,'+previous;await still.decode()}
  await Promise.all([...document.querySelectorAll('#yunIntro img,#sheet img')].filter(im=>im.src&&im.offsetWidth).map(im=>im.decode()))
  await document.fonts.ready
 },{id,caption,line,previous:mix&&last.toString('base64')})
}
async function control(id,j,t){
 if(id==='music'&&j===37)await hit('[data-m-note="0"]')
 if(id==='roam'&&j===16){
  const b=await p.locator('.lxPoster[data-a=wings]').boundingBox()
  await p.mouse.move(b.x+b.width*.5,b.y+b.height*.6)
 }
 if(id==='studio'){
  if(j===15)await hit('[data-wing-type=dragonfly]')
  if(j===29)await hit('[data-wing-type=elf]')
  if(j===39)await hit('[data-wing-pattern="4"]')
  if(j===48)await hit('[data-wing-tone="4"]')
  if(j===52)await hit('[data-wing-pose=reach]')
  if(j>=49&&j<=65)await p.evaluate(span=>{
   const input=document.querySelector('[data-wing-value=span]')
   input.value=span;input.dispatchEvent(new Event('input',{bubbles:true}))
  },100+Math.round(15*ease((j-49)/16)))
 }
 if(id==='flight'){
  if(j===15)await down('w')
  if(j===32)await down('Shift')
  if(j===55)await up('Space')
  if(j===78)await down('d')
  await p.evaluate(q=>{Object.assign(lens.world.p,q)},
   {zoom:6.8+1.9*ease(t),pitch:-.085-.205*ease(t),view:-.61*ease((t-.23)/.77)})
 }
 if(id==='arena'){
  if(j===19)await down('l')
  if(j===41)await up('l')
  if(j===42||j===65)await press('k')
  if(j===55)await press('j')
 }
 if(id==='ascent'){
  if(j===12)await down('Space')
  if(j===24)await down('w')
  if(j===31)await down('j')
  if(j===48)await up('w')
  if(j===51)await down('d')
  if(j===62)await up('Space')
  await evade(await read())
 }
 if(id==='duel'){
  // Drag the in-game orbit camera so the glow clears the hero's silhouette.
  if(!j){await p.mouse.move(750,382);await p.mouse.down({button:'right'})}
  await p.mouse.move(750-181*ease(t),382-39*ease(t))
  if(t===1)await p.mouse.up({button:'right'})
  const s=await read()
  if(striking&&s.enemy<=285){await up('j');striking=false}
  await evade(s)
 }
}
try{
 for(const [i,shot] of shots.entries()){
  const {at,id,mix=0,samples}=shot
  const count=(shots[i+1]?.at??frames)-at
  assert.ok(samples.includes(count-1))
  const duration=shot.ms??Math.round(count*1000/fps)
  const start=performance.now()
  await prepare(shot)
  let elapsed=0
  for(let j=0;j<count;j++){
   const n=at+j,t=j/(count-1)
   await control(id,j,t)
   const ms=Math.round(duration*(j+1)/count)
   await step(ms-elapsed)
   elapsed=ms
   await p.evaluate(({id,alpha,rise})=>{
    const r=window.reel
    const still=r.querySelector('img')
    still.hidden=!alpha;still.style.opacity=alpha
    const label=r.querySelector(id==='dawn'?'footer':'aside')
    label.style.opacity=rise;label.style.transform='translateY('+(12*(1-rise))+'px)'
    if(id==='prologue'&&document.querySelector('#yunIntro').dataset.shot!=='0')throw Error('Unexpected prologue')
    if(id==='flight'&&lens.world.trek.mode!=='wing')throw Error('Wing lost')
    if(id==='dawn'&&lens.course.page!=='drop')throw Error('End title expired')
   },{id,alpha:j<mix?1-ease((j+1)/mix):0,rise:ease((j-mix)/12)})
   if(errors.length)throw Error(errors[0])
   if(qa&&!samples.includes(j))continue
   const image=await capture()
   assert.ok(image.length>5800)
   if(j===0){
    const {width,height}=await sharp(image).metadata()
    assert.deepEqual([width,height],[1920,1080],'Physical frame size changed in '+id)
   }
   if(movie){
    if(writeError)throw writeError
    if(!movie.stdin.write(image))await once(movie.stdin,'drain')
   }
   if(samples.includes(j))fs.writeFileSync(dir+'check-'+key(n)+'.jpg',image)
   if(j===count-1)last=image
  }
  console.log(id,at,at+count-1,((performance.now()-start)/1000).toFixed(1)+'s')
 }
 assert.deepEqual(errors,[])
 if(movie){
  movie.stdin.end()
  assert.equal((await closed)[0],0)
  assert.equal(hash(file),game,'HTML changed while recording')
  fs.writeFileSync(dir+'capture.json',JSON.stringify({game,v,fps,frames}))
 }
 console.log(qa?'Lingxiao film preflight passed':'Recorded '+frames+' gameplay frames')
}finally{movie?.stdin.end();await browser.close()}
