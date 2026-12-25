// Offline capture of gameplay. Only the video recorder advances display time
// by one fixed frame. This is not an endurance or frame-rate benchmark.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const temp='tmp/lanterns/reel',dest='gallery/浮山龙阙.mp4',fps=24
fs.mkdirSync(temp,{recursive:true})
function mux(){
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-start_number','0','-i',temp+'/%04d.jpg','-i','gallery/山海行游.wav','-t','22','-map','0:v','-map','1:a','-vf','fade=t=out:st=21.58:d=0.42','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-threads','3','-preset','fast','-c:a','aac','-b:a','192k','-af','afade=t=out:st=20.8:d=1.2','-movflags','+faststart',dest])
}
if(process.argv.includes('--mux')){mux();process.exit()}
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
let index=0,age=0
try{
 const p=await b.newPage({viewport:{width:1600,height:900}})
 const grab=await p.context().newCDPSession(p)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message)).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
 const start=Date.now()
 await p.clock.install({time:new Date(start)})
 await p.clock.pauseAt(new Date(start+500))
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:65})
 const click=(attr,k)=>p.evaluate(([attr,k])=>{
  const el=document.querySelector('['+attr+'="'+k+'"]')
  if(!el)throw new Error(k+' not found')
  el.click()
 },[attr,k])
 const act=n=>click('data-a',n),sw=n=>click('data-sw',n)
 const key=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
 async function advance(n=1){
  for(let i=0;i<n;i++){
   await p.clock.fastForward(Math.round((age+1)*1000/fps)-Math.round(age*1000/fps));age++
  }
 }
 async function until(fn,n=450,step=async()=>{}){
  for(let i=0;i<n;i++){
   if(await p.evaluate(fn))return
   await step(i);await advance()
  }
  throw Error('timeout '+fn)
 }
 async function record(scene,n,step=async()=>{}){
  console.log(scene,index)
  for(let j=0;j<n;j++,index++){
   await step(j);await advance()
   const cap=await grab.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(temp+'/'+String(index).padStart(4,'0')+'.jpg',Buffer.from(cap.data,'base64'))
  }
 }

 // Camera marks and costume changes for the trailer. All frames are rendered in the game.
 await p.addStyleTag({content:`#pilot,#callout,.wh-show header,.wh-show .wh-lower{display:none!important}
  body::after{content:'';position:fixed;pointer-events:none;inset:0;background:linear-gradient(0deg,#0012229c,transparent 23%)}
  #locationTag{position:fixed;left:5%;bottom:6%;z-index:10;color:#fff3d1;font:600 41px "Songti SC",serif;letter-spacing:.14em;text-shadow:0px 2px 5px #071224}
  #locationTag small{display:block;letter-spacing:.22em;color:#ffe4a1;font:600 19px "Songti SC",serif}`})
 await p.evaluate(()=>{
  const label=document.createElement('div');label.id='locationTag';document.body.append(label)
  window.tag=name=>{label.innerHTML='<small>鲸 海 纪 元　 /　浮 山 龙 阙</small>'+name}
  lens.s.muted=true;lens.s.quality='high';lens.s.started=true
  lens.s.cape={mark:'lotus',cut:'cloud',hem:'key',trim:'#82ecdb',thread:'#ffd686'}
  lens.s.color='#125468';lens.start()
  const w=lens.world
  window.hill=w.go('sword',true);w.trek.action('wing')
  Object.assign(w.p,{x:hill.x-14.58,z:hill.z+34.2,y:39.15,view:-.4,yaw:-.4,pitch:-.08,zoom:14.85,vy:0,boat:false})
  w.trek.action('stop');tag('照雪剑屿')
 })
 await advance(8)
 await record('飞入浮山',118,j=>p.evaluate(j=>{
  const n=j/118
  Object.assign(lens.world.p,{x:hill.x-14.58+6*n,z:hill.z+34.2-15*n,y:39.15+1.86*n,view:-.4-.069*n,pitch:-.08-.057*n,run:.68})
 },j))
 await p.evaluate(()=>{lens.world.go('sword',true);Object.assign(lens.world.p,{x:hill.x+1.79,z:hill.z-1.4,view:.071,pitch:-.127,zoom:4.06})})
 await advance(4)
 await record('麒麟',48,()=>p.evaluate(()=>lens.world.orbit(1.25,-.16)))
 await p.evaluate(()=>{
  tag('东洞寻珍')
  lens.world.visit({x:hill.x+15.22,z:hill.z-1.8,y:33.1,view:.126,zoom:4.42,pitch:-.28})
 })
 await advance(4)
 await record('开匣',56,async j=>{
  if(j===21)await act('unseal')
  await p.evaluate(()=>lens.world.orbit(-1.88,-.21))
 })
 await p.evaluate(()=>{lens.back();tag('丹枫马岛');lens.world.go('horse',true);lens.s.steed=1;lens.world.trek.action('horse')
  Object.assign(lens.world.p,{view:-.57,pitch:-.16,yaw:-1.81,zoom:6.14})
 })
 await advance(6)
 await record('照夜白',66,()=>p.evaluate(()=>lens.world.orbit(-3.2,.13)))
 await p.evaluate(()=>{tag('北海龙宫');lens.quest.act('palace');lens.world.p.pitch=.055})
 await advance(3)
 await record('水晶宫',94,j=>p.evaluate(j=>{
  const w=lens.world,n=j/94
  w.diveEye.set(.24*Math.sin(n*5),2.94+.25*n,-12.08-6.28*n)
  w.p.pitch=.085+.095*n
 },j))
 await p.evaluate(()=>{tag('赤霄地火');lens.s.night=true;lens.world.go('forge',true)
  Object.assign(lens.world.p,{view:-.455,zoom:9.4,pitch:-.24})})
 await advance(8)
 await record('炼器',72,()=>p.evaluate(()=>lens.world.orbit(-2.47,-.48)))
 await p.evaluate(()=>{tag('鲸海灯会');lens.s.found['cache/dragon']={title:'真龙鳞'};lens.enter('show')})
 await act('run');await act('jump3')
 await advance(57)
 await record('星鲸',74,async j=>{
  const motif={0:[5,383,347],11:[4,262,227],19:[8,812,245],26:[7,1327,224],32:[9,1087,465]}[j]
  if(!motif)return
  await act('brush'+motif[0]);await p.mouse.click(motif[1],motif[2])
 })
 assert.equal(index,528);assert.deepEqual(errors,[])
 mux()
}finally{await b.close()}
