// Two four-second, in-game tracking shots. Capture with an offline virtual clock.
// node tools/ink-sword.mjs [bundle.html] [--sample]
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const trial=process.argv.includes('--sample')
const file=process.argv.slice(2).find(x=>!x.startsWith('--'))||'dist/沧澜书院.html'
const dir='tmp/ink/'+(trial?'sword-ref':'sword')
const fps=24,frames=4*fps
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:trial?{width:960,height:540}:{width:1920,height:1080},offline:true})
 const capture=await page.context().newCDPSession(page)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const start=Date.now()
 await page.clock.install({time:new Date(start)})
 await page.clock.pauseAt(new Date(start+500))
 await page.goto(pathToFileURL(file).href+'#qa')
 await page.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:60})
 await page.addStyleTag({content:'#pilot,#callout,#wmarks,#dialog,#sheet{display:none!important} #voyager{animation:none!important}'})
 await page.evaluate(()=>{
  const {s}=lens
  Object.assign(s,{night:false,started:true,muted:true,guide:false,quality:'high',lookBank:2})
  s.modes.sword={qualified:true}
  lens.start()
  const w=lens.world
  w.stop()
  // Only the setup chooses the starting pose. The ordinary joystick, camera
  // orbit and sword flight physics drive the entire recorded flight.
  window.place=night=>{
   s.night=night
   w.go(night?'cloud':'gate',true)
   s.modes.sword.silk=night?{style:1,color:'#e69aff',opacity:100,length:5.5}:{style:2,color:'#ff6e45',opacity:99,length:6}
   w.trek.action('sword')
   const view=night?-1.02:-.52
   Object.assign(w.p,{x:night?42:-47,y:night?73:20,z:night?-105:76,view,yaw:view-1.24,pitch:night?-.105:-.081,zoom:8.4})
   w.joy(night?.7:.52,night?.35:.65)
  }
  window.track=({night,t})=>{
   const a=.5-.5*Math.cos(t*Math.PI)
   const view=night?-1.02+1.42*a:-.52+1.02*a
   const pitch=night?-.098-.072*Math.sin(Math.PI*t)+.2*a*a:-.045-.06*Math.sin(Math.PI*t)
   w.p.zoom=night?8.85-2.36*a:6.3+2.46*a
   w.orbit((w.p.view-view)/.005,(w.p.pitch-pitch)/.004)
   const turn=night?.45-.98*a:.91-.93*a
   w.joy(.866*Math.cos(turn),.866*Math.sin(turn))
   w.glide(!night&&t>.51&&t<.665)
   return [w.p.x,w.p.y,w.p.z,w.p.view,w.look.roll]
  }
 })
 for(const night of [false,true]){
  await page.evaluate(n=>window.place(n),night)
  for(let k=0;k<10;k++)await page.clock.fastForward(100)
  let prev=-1
  for(let i=0;i<frames;i++){
   if(trial&&i%2&&i!==frames-1)continue
   const frame=i+(night?frames:0)
   const info=await page.evaluate(a=>window.track(a),{night,t:i/(frames-1)})
   await page.clock.fastForward(Math.round((i+1)*1000/fps)-Math.round((prev+1)*1000/fps))
   prev=i
   if(trial&&i%16&&i!==frames-1)continue
   const shot=await capture.send('Page.captureScreenshot',{format:'jpeg',quality:97,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(dir+'/'+String(frame).padStart(4,'0')+'.jpg',Buffer.from(shot.data,'base64'))
   if(i%16===0||i===frames-1)console.log(frame,Math.round((Date.now()-start)*.001)+'s',info.map(x=>x.toFixed(2)).join(' '))
  }
  assert.equal(await page.evaluate(()=>lens.world.trek.mode),'sword')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
