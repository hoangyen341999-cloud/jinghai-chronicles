// Five seconds of the in-game portrait camera. Export its own colour buffer
// at film cadence, before the interface and titles are composited on top.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const bundle=process.argv[2]||'dist/沧澜书院.html'
const width=1920,height=1080,fps=24,frames=fps*5
const dir='tmp/ink/eye'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width,height},offline:true,reducedMotion:'no-preference'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,380))})
 const start=Date.now()
 await p.clock.install({time:new Date(start)})
 await p.clock.pauseAt(new Date(start+500))
 await p.goto(pathToFileURL(bundle).href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:65})
 await p.evaluate(({width,height,fps,frames})=>{
  const {s}=lens
  s.muted=true;s.started=true;s.guide=false;s.quality='high';s.night=false
  lens.start()
  const {world}=lens
  world.stop()
  lens.rest('portrait')
  const {glass,renderer}=world
  renderer.setDrawingBufferSize(width,height,1)
  glass.select('whale');glass.near()
  const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)))
  // The natural blink peaks at 3.61 on the whale's own idle animation.
  // The pupil finds the viewer just before that blink and lingers after.
  const blink=66,epoch=3.61-blink/fps
  let yaw=0,tilt=0,zoom=0
  window.filmFrame=i=>{
   const t=i/fps,u=i/(frames-1),push=ease(u),meet=ease((t-.32)/1.96)
   const x=34-55*ease(u*1.04)+2.38*Math.sin(t*1.17)
   const y=4.6-19.5*push+2.32*Math.sin(t*1.45+.46)
   const z=-.34-2.08*push
   glass.turn(x-yaw,y-tilt);glass.zoom(z-zoom)
   yaw=x;tilt=y;zoom=z
   glass.size({x:width*(-.028*(1-push)+.003*Math.sin(t*.95)),
               y:height*(-.009+.007*Math.sin(t*1.36)),area:1})
   glass.follow(width*(.101+.412*meet+.016*Math.sin(t*1.54)),
                height*(.648-.172*meet+.021*Math.sin(t*1.71)))
   glass.draw(epoch+t,i===0?1:1/fps,.052+.023*Math.cos(t*1.07))
   return renderer.domElement.toDataURL('image/jpeg',.982).split(',')[1]
  }
 },{width,height,fps,frames})
 for(let i=0;i<frames;i++){
  const data=Buffer.from(await p.evaluate(i=>filmFrame(i),i),'base64')
  assert.deepEqual(errors,[])
  if(i%24===0||i===frames-1){
   const info=await sharp(data).metadata()
   assert.equal(info.width,width);assert.equal(info.height,height)
   console.log(i,info.width+'x'+info.height,Math.round((Date.now()-start)/1000)+'s')
  }
  writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',data)
 }
}finally{await browser.close()}
