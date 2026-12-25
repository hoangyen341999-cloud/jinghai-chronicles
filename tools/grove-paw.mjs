// Two in-game takes. The portrait lens and the journal's own animation are
// driven at 24Hz. The film matte only hides UI and opens the pane to 16:9.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const sample=process.argv.includes('--sample')
const file=process.argv.slice(2).find(x=>!x.startsWith('--'))||'dist/沧澜书院.html'
const dir='tmp/grove/'+(sample?'paw-ref':'paw')
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:1920,height:1080},offline:true,deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const now=Date.now(),grab=await p.context().newCDPSession(p)
 await p.clock.install({time:new Date(now)});await p.clock.pauseAt(new Date(now+520))
 await p.goto(pathToFileURL(file).href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:60})
 await p.addStyleTag({content:`
 #pilot>:not(#rest),.mirror,#callout,#wmarks,#dialog,#sheet,.glade-ui,.vaultTools,.vaultScene>header,.vaultNotes,.glade-restore,.vaultScene:before{visibility:hidden!important}
 .glade-screen{display:grid!important;padding:0!important;backdrop-filter:none!important;background:#041727!important;inset:0!important}
 .glade-screen .vaultScene {display:block!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-height:none!important;max-width:none!important;border-radius:0!important;box-shadow:none!important;background:radial-gradient(ellipse at 57% 43%,#142d46,#091d34 47%,#041228)}
 .glade-screen .vaultStage{display:block!important;position:absolute;right:0;top:0;width:91.5vw;height:93vh;top:3.5vh}
 .glade-screen .vaultPane{width:100%;height:100%;background:radial-gradient(ellipse closest-side,rgba(89,175,219,.17),transparent 100%)}
 `})
 await p.evaluate(()=>{
  Object.assign(lens.s,{quality:'high',muted:true,night:false,started:true,guide:false})
  lens.start();lens.rest('portrait','cat')
  const glass=lens.world.glass
  glass.size({x:-164,y:0,area:1})
  glass.turn(56,12);glass.zoom(-.55)
 })
 for(let j=0;j<15;j++)await p.clock.fastForward(88)
 const tick=k=>p.clock.fastForward(Math.round((k+1)*1000/24)-Math.round(k*1000/24))
 for(let i=0;i<192;i++){
  if(i===72){
   await p.evaluate(()=>{
    lens.resume()
    lens.s.found['woods/mushroom/b0']={id:'world',title:'月伞灯'}
    lens.rest('mushroom')
    document.querySelector('[data-wood=book]').click()
    document.querySelector('[data-wood="show/6"]').click()
   })
   await tick(i)
   assert.equal(await p.locator('.vaultPane canvas').count(),1)
  }
  if(i<72)await p.evaluate(i=>{
   lens.world.glass.turn(-.97*Math.sin(i*Math.PI/71),-.18)
   if(i===18)document.querySelector('[data-a="pact/wave"]').click()
  },i)
  if(i===175){await p.mouse.move(1054,572);await p.mouse.down()}
  if(i>=175)await p.mouse.move(1054+37*Math.sin((i-175)*Math.PI/32),572+5*Math.sin((i-175)*Math.PI/32))
  await tick(i)
  if(sample&&i%12!==0&&i!==71&&i!==191)continue
  const shot=await grab.send('Page.captureScreenshot',{format:'jpeg',quality:98,fromSurface:true,optimizeForSpeed:true})
  fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(shot.data,'base64'))
  if(i%24===0)console.log(i,(Date.now()-now)/1000)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
