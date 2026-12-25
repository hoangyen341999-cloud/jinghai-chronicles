// Three in-game tracking shots. Capture with an offline virtual clock.
// node tools/grove-tree.mjs [bundle.html] [--sample]
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const trial=process.argv.includes('--sample')
const file=process.argv.slice(2).find(x=>!x.startsWith('--'))||'dist/沧澜书院.html'
const dir='tmp/grove/'+(trial?'tree-ref':'tree')
const fps=24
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
 await page.addStyleTag({content:'.glade-ui,.glade-restore,#callout,#wmarks,#dialog,#sheet{display:none!important} #voyager{animation:none!important}'})
 await page.evaluate(()=>{
  Object.assign(lens.s,{night:false,started:true,muted:true,guide:false,quality:'high',lookBank:1})
  lens.s.modes.sword={qualified:true}
  lens.start();lens.rest('treeWood')
  window.cmd=k=>document.querySelector('[data-wood="'+k+'"]').click()
  // The reset assigns the mutable traveller. Retain it only in this
  // isolated QA context to position the camera between the three takes.
  const assign=Object.assign
  try{
   Object.assign=(base,...args)=>{
    if(args[0]?.z===15&&'yaw' in args[0])window.actor=base
    return assign(base,...args)
   }
   cmd('home')
  }finally{Object.assign=assign}
  if(!window.actor)throw Error('Missing traveller')
  window.frame=([shot,t])=>{
   const p=actor,a=.5-.5*Math.cos(t*Math.PI)
   if(shot===0){
    p.view=.065+.16*Math.sin(t*Math.PI)-.032*t
    p.pitch=.037-.06*Math.sin(t*Math.PI)+.18*a*a
   }
   if(shot===1){
    p.view=-.1+.16*t
    p.pitch=.11+.69*a
   }
   if(shot===2){
    p.view=-.61+.86*a
    p.pitch=-.12+.06*Math.sin(a*Math.PI)
   }
   return [p.x,p.y,p.z,p.view,p.pitch]
  }
  window.place=(shot)=>{
   const p=actor
   if(shot===1){
    cmd('sword')
    Object.assign(p,{x:-.6,y:2.4,z:-3,view:-.1,pitch:.1,air:true,yaw:-.08,vx:0,vy:0,vz:0})
   }
   if(shot===2){
    Object.assign(p,{x:.05,y:135.5,z:5.6,view:-.61,pitch:-.12,air:true,yaw:-.13,vx:0,vy:0,vz:0})
   }
   frame([shot,0])
  }
 })
 let index=0
 for(let shot=0;shot<3;shot++){
  const n=[84,72,84][shot]
  await page.evaluate(s=>window.place(s),shot)
  for(let j=0;j<10;j++)await page.clock.fastForward(66)
  for(let i=0;i<n;i++,index++){
   if(i===[0,0,27][shot])await page.keyboard.down('w')
   if(i===[31,22,49][shot])await page.keyboard.up('w')
   if(i===[-1,23,28][shot])await page.keyboard.down('Space')
   if(i===[-1,62,40][shot])await page.keyboard.up('Space')
   const info=await page.evaluate(t=>window.frame(t),[shot,i/(n-1)])
   await page.clock.fastForward(Math.round((i+1)*1000/fps)-Math.round(i*1000/fps))
   if(trial&&i%16&&i!==n-1)continue
   const photo=await capture.send('Page.captureScreenshot',{format:'jpeg',quality:97,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(dir+'/'+String(index).padStart(4,'0')+'.jpg',Buffer.from(photo.data,'base64'))
   if(i%16===0||i===n-1)console.log(index,Math.round((Date.now()-start)*.001)+'s',info.map(x=>x.toFixed(2)).join(' '))
  }
 }
 assert.equal(index,240);assert.deepEqual(errors,[])
}finally{await browser.close()}
