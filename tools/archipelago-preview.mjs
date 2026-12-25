// Offline capture of gameplay. Only the video recorder advances display time
// by one fixed frame. This is not an endurance or frame-rate benchmark.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const temp='tmp/summit/reel',dest='gallery/山海拾影.mp4',fps=24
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
 await p.evaluate(()=>{lens.s.muted=true;lens.s.quality='high';lens.start();lens.world.setSize()})
 await advance(6)
 await record('first crossing',54)
 await p.evaluate(()=>lens.enter('sword'));await advance(4)
 await sw('field');await sw('live0');await advance(8)
 let previous=''
 const fight=async j=>{
  const state=await p.evaluate(()=>document.querySelector('.swCoach b')?.textContent)
  const code=state==='穿云'||state==='拂柳'?'j':state==='涌潮'||state==='飞霜'?'l':'k'
  if(previous&&previous!==code)await up(previous)
  if(code!==previous)await down(code)
  previous=code
 }
 await down('d');await down('w');await advance(23);await up('w');await up('d')
 await record('sword',104,fight)
 if(previous)await up(previous)
 await p.evaluate(()=>lens.exit());await advance(4)
 for(const k of ['horse','ski']){
  await key('v');await act('course/'+k);await advance(3)
  if(k==='ski')await act('race/free')
  await act('race/start')
  await advance(4)
  const steer=()=>p.evaluate(()=>{
   const r=lens.course
   if(!r)throw Error('no course')
   const dx=(r.free?r.featureX??0:r.next??r.x)-r.x
   for(const [code,x] of [['ArrowLeft',dx<-.38],['ArrowRight',dx>.38]])window.dispatchEvent(new KeyboardEvent(x?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
   if(!r.free&&window.lastHit!==r.k&&/挥杖|起跳/.test(document.querySelector('.slopeNext')?.textContent)){
    window.lastHit=r.k
    for(let type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code:'Space',bubbles:true,cancelable:true}))
   }
  })
  if(k==='ski')await until(()=>lens.course.phase==='race'&&lens.course.featureD-lens.course.z<19,550,steer)
  else await until(()=>lens.course.phase==='race'&&lens.course.z>7,200,steer)
  await record(k,k==='horse'?78:92,steer)
  await act('race/exit');await advance(2)
 }
 await key('v');await act('seek/bay');await advance(80)
 await down('w');await record('sunken bell',39);await up('w')
 await advance(16)
 for(let j=0;j<3;j++){
  if(!await p.evaluate(()=>lens.world.trail.near))await act('chime')
  await until(()=>lens.world.trail.near&&!lens.world.trail.auto,230)
  await advance(6);await act('chime')
 }
 await advance(61)
 await record('whale',72)
 await act('observe');await advance(6)
 await key('v');await act('album')
 for(let k of ['sword','ski','horse','bay']){
  await act('seek/'+k);await advance(6)
  await act('recenter');await advance(4);await act('shutter');await act('album')
 }
 await act('aurora');await advance(85)
 await key('h');await advance(26)
 await record('aurora',89,async()=>p.evaluate(()=>lens.world.orbit(-2.55,-.1)))
 assert.equal(index,22*fps);assert.deepEqual(errors,[])
 console.log(index,'complete')
 mux()
}finally{await b.close()}
