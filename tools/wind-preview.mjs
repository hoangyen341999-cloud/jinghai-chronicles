// A 22-second gameplay reel in a fresh browser. No save is imported. The
// duelist earns a sword by clearing the exam in the part cut for time.
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const temp='tmp/wind-reel',fps=24
fs.mkdirSync(temp,{recursive:true})
const frame=i=>temp+'/'+String(i).padStart(4,'0')+'.jpg'
function mux(){
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-start_number','0','-i',temp+'/%04d.jpg','-i','gallery/山海行游.wav','-t','22','-map','0:v','-map','1:a','-vf','fade=t=out:st=21.5:d=0.5','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-threads','3','-preset','fast','-c:a','aac','-b:a','192k','-af','afade=t=out:st=20.5:d=1.5','-movflags','+faststart','gallery/御剑听潮.mp4'])
}
if(process.argv.includes('--mux')){mux();process.exit()}
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),grab=await p.context().newCDPSession(p)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const time=Date.now()
 await p.clock.install({time:new Date(time)})
 await p.clock.pauseAt(new Date(time+500))
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:65})
 await p.evaluate(()=>{lens.s.muted=true;lens.start();lens.world.stop()})
 const tap=(q)=>p.evaluate(q=>{const el=document.querySelector(q);if(!el)throw Error(q);el.click()},q)
 const a=k=>tap('[data-a="'+k+'"]'),sw=k=>tap('[data-sw="'+k+'"]')
 const press=k=>p.keyboard.press(k),advance=n=>p.clock.fastForward(n)
 const prepare=async n=>{for(let j=0;j<n;j++)await advance(48)}
 let i=0
 async function record(name,n,step=async()=>{}){
  console.log(i,name)
  for(let j=0;j<n;j++,i++){
   await step(j)
   await advance(Math.round((i+1)*1000/fps)-Math.round(i*1000/fps))
   const cap=await grab.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(frame(i),Buffer.from(cap.data,'base64'))
  }
 }
 await p.evaluate(()=>lens.enter('music'))
 for(const [v,keys] of [[3,'asdfg'],[2,'ghd'],[4,'ajfj']]){
  await tap('[data-muse="part-'+v+'"]');await prepare(6)
  await record('music '+v,28,async j=>{if(j%6===0&&keys[j/6])await press(keys[j/6])})
 }
 await p.evaluate(()=>{lens.exit();lens.go('gate',true)})
 for(let k of ['horse','ski']){
  await press('v');await a('course/'+k);await prepare(4)
  await a('race/start')
  const dance=()=>p.evaluate(()=>{
   const r=lens.course,delta=r.next-r.x
   for(const [code,on] of [['KeyA',delta<-.41],['KeyD',delta>.41]])window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
   if(24+26*r.k-r.z<4.5&&r.z<23.9+26*r.k)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
  })
  let count=0
  while(await p.evaluate(()=>lens.course.z)<(k==='horse'?9:50)&&count++<180){await dance();await advance(50)}
  await record(k,64,dance)
  await a('race/exit')
 }
 const respond=async()=>{
  const key=await p.evaluate(()=>document.querySelector('.swActions button[aria-disabled=false]')?document.querySelector('.swPrompt strong').textContent:'')
  if(key)await press(({直刺:'j',横扫:'l',蓄势:'k',追击:'k'})[key])
 }
 await p.evaluate(()=>lens.enter('sword'));await sw('duel');await sw('foe2');await prepare(25)
 await record('duel',80,async j=>{if(j%9===7)await respond()})
 await p.evaluate(()=>{lens.exit();lens.enter('sword')})
 await sw('exam');await sw('test')
 for(let j=0;j<600;j++){
  if(await p.evaluate(()=>lens.s.modes.sword.qualified))break
  await respond();await advance(64)
 }
 await sw('fly');await prepare(5)
 await p.keyboard.down('Space')
 await record('sword',65,async j=>{
  if(j===23)await p.keyboard.down('w')
  if(j===27)await p.keyboard.up('Space')
  if(j===62)await p.keyboard.up('w')
 })
 await press('b')
 let safe=0
 while(await p.evaluate(()=>lens.world.trek.range)>27&&safe++<250)await advance(45)
 await record('landing',90)
 assert.ok(await p.evaluate(()=>lens.world.trek.aboard))
 await press('v');await a('motion/sit');await prepare(10)
 await press('h')
 await record('rest',45,async j=>{await p.evaluate(()=>lens.world.p.view+=.012)})
 await press('h');await press('v');await a('motion/side');await prepare(10);await press('h')
 await record('sleep',36,async j=>{await p.evaluate(()=>lens.world.p.view-=.007)})
 assert.equal(i,22*fps)
 assert.deepEqual(errors,[])
 console.log(i,'complete')
 if(fs.existsSync('gallery/山海行游.wav'))mux()
}finally{await b.close()}
