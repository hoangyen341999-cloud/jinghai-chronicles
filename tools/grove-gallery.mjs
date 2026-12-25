// Capture both area cards with the actual offline in-game cameras.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const dir='tmp/grove/'
mkdirSync(dir+'bloom',{recursive:true});mkdirSync('gallery',{recursive:true})
try{
 const p=await b.newPage({viewport:{width:1920,height:1080},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const clock=Date.now()
 await p.clock.install({time:new Date(clock)})
 await p.clock.pauseAt(new Date(clock+400))
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:80})
 await p.addStyleTag({content:'#pilot,#callout,#wmarks,.glade-restore{visibility:hidden!important} #voyager{animation:none!important}'})
 await p.evaluate(()=>{
  Object.assign(lens.s,{night:false,muted:true,started:true,quality:'high',guide:false})
  lens.start()
 })
 const capture=await p.context().newCDPSession(p)
 const advance=async n=>{for(let i=0;i<n;i++)await p.clock.fastForward(65)}
 const frame=async()=>Buffer.from((await capture.send('Page.captureScreenshot',{format:'jpeg',quality:97,fromSurface:true,optimizeForSpeed:true})).data,'base64')
 for(const [id,title,alt] of [['treeWood','巨木之森','萤火古林'],['mushroom','蘑菇世界','菌林天光']]){
  await p.evaluate(k=>lens.rest(k),id);await advance(23)
  const shot=await frame()
  writeFileSync('gallery/'+title+'.jpg',shot)
  await sharp(shot).resize(500,180).webp({quality:86}).toFile(dir+id+'.webp')
  await p.evaluate(()=>document.querySelector('[data-wood="night"]').click())
  await advance(42)
  writeFileSync('gallery/'+alt+'.jpg',await frame())
  await p.evaluate(()=>lens.resume())
 }
 await p.evaluate(()=>{
  lens.s.modes.li={curriculum:Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,{stars:1}]))}
  lens.world.go('plaza',true);lens.world.refreshDial()
 })
 await advance(7)
 await p.evaluate(()=>lens.world.overview())
 await advance(4)
 for(let i=0;i<48;i++){
  await p.clock.fastForward(Math.round((i+1)*1000/24)-Math.round(i*1000/24))
  writeFileSync(dir+'bloom/'+String(i).padStart(4,'0')+'.jpg',await frame())
 }
 assert.deepEqual(errors,[])
 console.log('Captured four in-game landscapes, 48 closing frames and two map thumbnails')
}finally{await b.close()}
