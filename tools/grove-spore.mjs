// A ten-second camera run in the actual fungal cavern. Motion is driven by
// the ordinary walk, jump, rise, day/night, drag and zoom controls.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const trial=process.argv.includes('--sample')
const file=process.argv.slice(2).find(x=>!x.startsWith('--'))||'dist/沧澜书院.html'
const dir='tmp/grove/'+(trial?'spore-ref':'spore')
const fps=24,count=240
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:trial?{width:896,height:504}:{width:1920,height:1080},offline:true})
 const capture=await page.context().newCDPSession(page)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,182))})
 const start=Date.now()
 await page.clock.install({time:new Date(start)})
 await page.clock.pauseAt(new Date(start+500))
 await page.goto(pathToFileURL(file).href+'#qa')
 await page.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:60})
 await page.addStyleTag({content:`.glade-ui,.glade-restore,#pilot>:not(#rest),#callout,#wmarks,#dialog,#sheet{visibility:hidden!important}#voyager{animation:none!important}`})
 await page.evaluate(()=>{
  const {s}=lens
  Object.assign(s,{night:false,started:true,muted:true,guide:false,quality:'high',lookBank:1})
  s.modes.groves={mushroomNight:false,sword:true}
  s.modes.sword={qualified:true,silk:{style:1,color:'#a4f1ff',length:5.5,opacity:75}}
  lens.start();lens.rest('mushroom')
  window.act=k=>document.querySelector('[data-wood="'+k+'"]').click()
  const look=lens.world.fieldKit.turning
  let prevZoom=6.22
  window.track=([view,pitch,zoom])=>{
   const p=lens.course
   look.drag((p.view-view)*130,(p.pitch-pitch)*165)
   if(zoom!==prevZoom){
    document.querySelector('.glade-look').dispatchEvent(new WheelEvent('wheel',{deltaY:(zoom-prevZoom)/.007,cancelable:true}))
    prevZoom=zoom
   }
   return [p.x,p.z,p.y,p.view,p.pitch]
  }
 })
 async function act(k){await page.evaluate(k=>window.act(k),k)}
 const step=(t)=>page.clock.fastForward(Math.round((t+1)*1000/fps)-Math.round(t*1000/fps))
 for(let j=0;j<12;j++)await step(j)
 const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
 const ease=(t,a,b)=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(t-a)/(b-a))))
 async function shot(f,pose){
  const info=await page.evaluate(p=>window.track(p),pose)
  await step(f)
  if(f!==-1&&(!trial||f%12===0||[95,167,239].includes(f))){
   const shot=await capture.send('Page.captureScreenshot',{format:'jpeg',quality:97,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(dir+'/'+String(f).padStart(4,'0')+'.jpg',Buffer.from(shot.data,'base64'))
   if(f%12===0||f===count-1)console.log(f,Math.round((Date.now()-start)*.001)+'s',info.map(x=>x.toFixed(2)).join(' '))
  }
 }
 await down('w')
 for(let f=0;f<96;f++){
  if(f===38)await act('night')
  if(f===61)await up('w')
  const v=ease(f,2,93)
  await shot(f,[.055*Math.sin(2*Math.PI*v)-.042*v,.11+.041*v,6.22-.74*v])
 }
 await act('fly')
 await down('w')
 await down('Space')
 for(let j=0;j<6;j++)await shot(-1,[-.4,.1,5.48])
 for(let f=96;f<168;f++){
  if(f===97)await up('w')
  if(f===142)await up('Space')
  const a=ease(f,95,167)
  await shot(f,[-.4+1.05*a,.1-.68*a,5.48+2*a])
 }
 await down('s')
 for(let i=0;i<21;i++)await shot(-1,[1.25,-.74,8])
 await up('s');await down('a')
 for(let f=168;f<240;f++){
  const a=ease(f,166,241)
  await shot(f,[1.25-1.94*a,-.74+.23*a,8-1.75*a])
 }
 await up('a')
 assert.equal(await page.evaluate(()=>lens.course.kind),'mushroom')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
