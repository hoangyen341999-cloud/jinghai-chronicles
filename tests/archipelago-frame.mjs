// Unthrottled moving camera. Measurements include page work, the graphics
// driver and any other apps on this machine. No synthetic elapsed time.
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const file=process.argv[2]||'dist/沧澜书院.html'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-precise-memory-info','--enable-unsafe-swiftshader']})
const errors=[]
const ratios=process.argv.includes('--high')?['high']:process.argv.includes('--quick')?['auto']:['auto','lite','high']
const duration=process.argv.includes('--long')?9700:process.argv.includes('--quick')?2200:5100
const start=Date.now()
const dir='tmp/frame-'+start
fs.mkdirSync(dir,{recursive:true})
const say=x=>{console.log(JSON.stringify(x));fs.appendFileSync(dir+'/result.jsonl',JSON.stringify(x)+'\n')}
try{
 const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,455))}).on('pageerror',e=>errors.push(e.stack.slice(0,320)))
 await p.goto(pathToFileURL(file).href+'#qa')
 await p.click('#start')
 await p.waitForFunction(()=>window.lens?.world)
 say(await p.evaluate(()=>{
  const c=lens.world.renderer.getContext(),ext=c.getExtension('WEBGL_debug_renderer_info')
  lens.world.stop()
  return {renderer:ext?c.getParameter(ext.UNMASKED_RENDERER_WEBGL):'webgl2',agent:navigator.userAgent}
 }))
 for(const quality of ratios){
  await p.setViewportSize(quality==='lite'?{width:842,height:470}:quality==='high'?{width:1920,height:1080}:{width:1440,height:900})
  for(const area of process.argv.includes('--sea')?['sea','rain','horse']:['gate','sword','horse','ski','rain','bay','sea','night']){
   await p.evaluate(({area,quality})=>{
    const w=lens.world,s=lens.s
    s.quality=quality;w.setSize()
    s.rain=area==='rain'
    s.night=area==='night'
    w.go(area==='rain'?'plaza':area==='night'?'gate':area==='bay'||area==='sea'?'rest':area,true)
    if(area==='bay')document.querySelector('[data-a=observe]').click()
    if(area==='bay')w.observe(true,true)
    if(area==='sea')Object.assign(w.p,{x:1,z:78,y:.11,boat:true,view:0,pitch:-.11,zoom:6})
   },{area,quality})
   await p.waitForTimeout(1600)
   const result=await p.evaluate(duration=>new Promise(resolve=>{
    const w=lens.world,c=w.renderer,info=c.info,first=performance.now(),frames=[],faces=[],calls=[]
    let prev=first,phase=0
    function step(){
     const now=performance.now(),last=now-prev
     prev=now
     if(phase)frames.push(last)
     phase++
     w.orbit(.65*Math.sin((now-first)/900),0)
     faces.push(info.render.triangles);calls.push(info.render.calls)
     if(now-first<duration){requestAnimationFrame(step);return}
     frames.sort((a,b)=>a-b)
     const q=p=>+frames[Math.min(frames.length-1,Math.floor(frames.length*p))].toFixed(1)
     resolve({width:c.domElement.width,height:c.domElement.height,n:frames.length,fps:+(1000*frames.length/frames.reduce((x,y)=>x+y,0)).toFixed(1),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),hitch:frames.filter(x=>x>=80).length,calls:Math.max(...calls),faces:Math.max(...faces),mb:Math.round(performance.memory.usedJSHeapSize/1000000)})
    }
    requestAnimationFrame(step)
   }),duration)
   say({area,quality,...result})
   await p.screenshot({path:dir+'/'+area+'-'+quality+'.jpg',quality:94})
  }
 }
 say({errors,seconds:Math.round((Date.now()-start)/1000)})
 assert.deepEqual(errors,[])
}finally{await b.close()}
