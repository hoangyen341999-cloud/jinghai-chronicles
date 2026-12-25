// Capture game frames in a clean, private browser context. Clock control is
// used for even frame spacing here only. These frames are not a timing test.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import * as W from '../src/ward-model.js'
const songs=JSON.parse(fs.readFileSync('gallery/航迹改编.json'))
const width=1600,height=900,rate=30,sketch=!!process.env.BOARD
fs.mkdirSync('tmp/edit',{recursive:true})
const client=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
let enc
try{
 const p=await client.newPage({viewport:{width,height}}),shots=await p.context().newCDPSession(p)
 p.on('pageerror',e=>console.warn('game',e.message.slice(0,120))).on('console',m=>{if(m.type()==='error')console.warn('game',m.text().slice(0,160))})
 p.setDefaultTimeout(12000)
 const click=selector=>p.evaluate(sel=>{const el=document.querySelector(sel);if(!el)throw Error(sel);el.click()},selector)
 const a=k=>click('[data-a="'+k+'"]')
 const move=async t=>p.clock.runFor(t)
 const enter=id=>p.evaluate(id=>lens.enter(id),id),exit=()=>p.evaluate(()=>lens.exit())
 const origin=Date.parse('2026-12-22T04:00:00Z')
 await p.clock.install({time:new Date(origin)})
 await p.clock.pauseAt(new Date(origin+1000))
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:75})
 await p.evaluate(()=>document.fonts.ready)
 await move(2250)
 await p.evaluate(()=>{lens.s.quality='high';lens.s.muted=true})
 if(!sketch)enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(rate),'-c:v','mjpeg','-i','-','-c:v','libx264','-threads','3','-crf','16','-preset','fast','-pix_fmt','yuv420p','tmp/edit/reel.mp4'],{stdio:['pipe','inherit','inherit']})
 let frame=0
 const clip=async(sec,key,tick=async()=>{})=>{
  console.log(new Date().toISOString(),frame,key)
  const end=Math.round(sec*rate)
  for(let j=0;j<end;j++){
   await tick(j)
   await move(Math.round((frame+1)*1000/rate)-Math.round(frame*1000/rate))
   const capture=j===Math.floor(end*.57)||j===Math.floor(end*.14)||j===end-6
   if(capture||!sketch) {
    const {data}=await shots.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
    const chunk=Buffer.from(data,'base64')
    if(capture)fs.writeFileSync('tmp/edit/'+String(frame).padStart(4,'0')+'-'+key+'.jpg',chunk)
    if(enc&&!enc.stdin.write(chunk))await once(enc.stdin,'drain')
   }
   frame++
  }
 }
 await clip(2.5,'cover')
 await p.evaluate(()=>lens.start())
 await clip(4.7,'opening')
 await p.evaluate(()=>lens.go('plaza',false))
 await clip(2.8,'bridge')
 await enter('archery');await move(580)
 await clip(4,'bow',async j=>{
  if([2,39,76].includes(j)){await p.mouse.move(width/2,height*.435);await p.mouse.down()}
  if([20,57,94].includes(j))await p.mouse.up()
 })
 await exit()
 // A running combat fixture on the live game engine.
 let s=W.start({map:2,mode:1,seed:2677})
 s.gold=1070
 for(const [i,kind] of [[2,'bow'],[6,'fire'],[4,'bow'],[7,'frost'],[1,'fire'],[5,'frost']]){
  W.build(s,i,kind);W.upgrade(s,i,kind==='fire'?0:1)
 }
 s.wave=6;W.sendWave(s)
 for(let j=0;j<195;j++){W.tick(s);s.events.length=0}
 await p.evaluate(o=>lens.s.modes.ward={game:o},W.snapshot(s))
 await enter('ward');await move(500)
 await click('[data-wd=resume]');await move(550)
 await clip(4,'duel',async j=>{
  if(j===56)await p.keyboard.press('r')
 })
 await exit();await enter('math');await move(450)
 await clip(3,'logic',async j=>{
  if(j===18)await p.keyboard.press('1')
  if(j===31)await p.keyboard.press('ArrowRight')
  if(j===42)await p.keyboard.press('2')
  if(j===46)await click('[data-d=view]')
 })
 await exit();await enter('music');await move(1100)
 await clip(3,'strings',async j=>{
  if(j%9===2)await p.keyboard.press('adfhjhgdfa'[Math.floor(j/9)])
 })
 await exit()
 await enter('tower');await a('sky');await click('[data-sky=track1]')
 const pilot=async j=>{
  const target=await p.evaluate(()=>{
   const t=document.querySelector('.skyNeedle b')
   return [(parseFloat(t.style.left)-50)/5.33,(parseFloat(t.style.top)-50)/7.41]
  })
  if(!Number.isFinite(target[0]))return
  await p.mouse.move(width*.5+target[0]*Math.min(width*.39,height*.57)/7.3,height*.52+target[1]*height*.33/5.2)
  if(!j)await p.mouse.down()
 }
 await move(200)
 for(let j=0;j<48;j++){await pilot(j);await move(33)}
 await clip(5,'flight',j=>pilot(j+1))
 await p.mouse.up();await p.evaluate(()=>lens.resume())
 await p.evaluate(saved=>{
  lens.s.modes.music.saved=saved
  lens.s.color='#ffc05d'
  lens.s.show={song:1,score:[[.26,.29,1],[.65,.26,2],[.46,.21,0],[.23,.24,3],[.83,.33,0],[.68,.16,1],[.37,.39,0],[.62,.36,0]].map(([x,y,b],j)=>({i:[0,1,3,5,6,8,10,11][j],x,y,b,c:(j+1)%5}))}
 },songs)
 await enter('show');await move(570)
 await clip(5,'lantern')
 await exit()
 await p.evaluate(()=>{lens.go('ink0',true)})
 await move(520)
 await p.evaluate(()=>lens.open('stars',0))
 await a('clue')
 const [_,dir,steps]=(await p.locator('.astralTip').innerText()).match(/往([左右])(\d+) 步/)
 await a('clue');await move(320)
 await clip(3,'puzzle',async j=>{
  if(j>=8&&j<=51&&Math.floor((j-8)*Number(steps)/44)!==Math.floor((j-7)*Number(steps)/44))await p.keyboard.press(dir==='左'?'ArrowLeft':'ArrowRight')
 })
 await a('overhead/0')
 await a('weather/sea');await move(2400)
 await clip(3,'meditation')
 if(enc){enc.stdin.end();const [code]=await once(enc,'close');if(code)throw Error('ffmpeg '+code)}
 console.log('Captured',frame)
}finally{
 if(enc&&!enc.stdin.writableEnded)enc.stdin.end()
 await client.close()
}
