// Use a private build of the current sources. Freeze only the outer game loop
// and let the real world renderer place, animate and shade each fixed view.
import assert from 'node:assert/strict'
import {cpSync,writeFileSync,mkdirSync,symlinkSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const tag=process.argv[2]||'final'
assert.match(tag,/^[a-z0-9-]+$/)
const out=resolve('tmp/afterlight',tag)
mkdirSync(out,{recursive:true})
const external=process.env.LIGHT_HTML
const job=external?null:mkdtempSync(resolve('tmp/afterlight/build-'))
const input=external||join(job,'dist/沧澜书院.html')
function prepare(){
 if(!job)return
 for (const name of readdirSync('.')){
  if(!['tools','src','dist','tmp','review','tests','gallery'].includes(name))symlinkSync(resolve(name),join(job,name))
 }
 cpSync('tools/build.mjs',join(job,'tools/build.mjs'))
 cpSync('src',join(job,'src'),{recursive:true})
 if(process.env.LIGHT_BASE)cpSync(process.env.LIGHT_BASE,join(job,'src'),{recursive:true})
 execFileSync(process.execPath,['tools/build.mjs'],{cwd:job,stdio:'inherit'})
}
const shots=[
 ['gate',{x:0,z:31.8,view:0,pitch:-.216,zoom:5.48}],
 ['bridge',{x:.6,z:18.9,view:.085,pitch:-.185,zoom:4.6}],
 ['landing',{x:0,z:30,view:.12,pitch:-.26,zoom:6.65,y:11}],
 ['sky',{x:3,z:31,view:-.48,pitch:.13,zoom:6.65,y:67}],
 ['coast',{x:6.8,z:16.4,view:1.19,pitch:-.151,zoom:4.5,first:true}],
 ['bay',{x:-2,z:76,view:.048,pitch:-.249,zoom:5.17}],
 ['baynight',{x:-2,z:76,view:.048,pitch:-.249,zoom:5.17,night:true,rain:true}],
 ['court',{x:88,z:-95,view:0,pitch:-.21,zoom:6.65,y:72}],
 ['sun',{x:3,z:31,view:-.828,pitch:.38,zoom:6.65,y:46}],
 ['arch',{x:0,z:24,view:0,pitch:-.26,zoom:6.65,y:9.2}],
 ['spire',{x:3,z:31,view:-.48,pitch:-.56,zoom:6.65,y:99}],
 ['rain',{x:.43,z:31,view:-.034,pitch:-.235,zoom:5.1,night:true,rain:true}],
 ['dusk',{x:.6,z:18.9,view:.085,pitch:-.185,zoom:4.6,night:true,rain:true}],
 ['moon',{x:3,z:31,view:-.19,pitch:.193,zoom:6.65,y:66,night:true}],
 ['light',{x:0,z:31.8,view:0,pitch:-.216,zoom:5.48,quality:'lite'}],
 ['drizzle',{x:.43,z:31,view:-.034,pitch:-.235,zoom:5.1,rain:true,quality:'auto'}],
 ['mobile',{x:0,z:31.8,view:0,pitch:-.216,zoom:5.48,mobile:true,quality:'lite'}],
 ['flight',{x:0,z:30,view:0,pitch:-.26,zoom:6.65,y:13,mobile:true}],
 ['cloud',{x:3,z:31,view:-.48,pitch:.13,zoom:6.65,y:67,mobile:true,quality:'lite'}],
 ['wet',{x:.43,z:31,view:-.034,pitch:-.235,zoom:5.1,night:true,rain:true,mobile:true,quality:'lite'}]
]
const wanted=process.env.LIGHT_SHOTS?.split(',')
let browser
const results=[],errors=[]
try{
 prepare()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 for(const mobile of [false,true]){
  if(process.env.LIGHT_PLAY){
   const tag=mobile?'touch':'desktop'
   const live=await browser.newPage({offline:true,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,
    viewport:mobile?{width:390,height:844}:{width:1440,height:864}})
   live.setDefaultTimeout(24000)
   live.on('pageerror',e=>errors.push(e.message.slice(0,400)))
   live.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GLSL|GL ERROR|WebGL:/.test(m.text()))errors.push(m.text().slice(0,1200))})
   live.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const hit=q=>mobile?live.locator(q).first().tap():live.locator(q).first().click()
   const shot=async name=>live.screenshot({path:join(out,tag+'-'+name+'.jpg'),quality:94})
   const act=k=>hit('[data-a="'+k+'"]:visible')
   const preferences=async (quality,rain=false)=>{
    await hit('#courthud [data-a=prefs]')
    await act('quality/'+quality)
    if(rain)await act('rain')
    await hit('#sheet header [data-a=back]')
    await live.waitForTimeout(600)
   }
   try{
    await live.goto(pathToFileURL(input).href)
    await hit('#yunSkip');await hit('[data-yun-id="28"]');await hit('#yunNext');await hit('[data-yun-mode=peace]');await hit('#yunEnter')
    await live.waitForSelector('#pilot:not([hidden]):not(.sweeping)')
    assert.equal(await live.evaluate(()=>!!window.lens),false)
    await live.waitForTimeout(1100)
    await shot('entry')
    await preferences('lite');await shot('lite')
    await preferences('high',true);await hit('#courthud [data-a=night]')
    await live.waitForTimeout(2250);await shot('rain')
    await hit('#courthud [data-a=night]');await preferences(mobile?'auto':'high',true)
    if(mobile){
     const box=await live.locator('#stepbar [data-a=fly]').boundingBox()
     for(let i=0;i<2;i++)await live.touchscreen.tap(box.x+box.width*.5,box.y+box.height*.5)
    }else {await live.keyboard.press('Space');await live.keyboard.press('Space')}
    await live.waitForSelector('#flightHeight')
    await live.waitForTimeout(1200);await shot('flight')
    if(mobile){await live.setViewportSize({width:844,height:390});await live.waitForTimeout(700);await shot('landscape')}
    assert.equal(await live.evaluate(()=>document.querySelector('#mountain').getContext('webgl2').isContextLost()),false)
    console.log(tag,'entry, quality swap, rain/night, double jump OK')
   }catch(e){await shot('failed').catch(()=>{});throw e}
   finally{await live.close()}
  }
  const queue=shots.filter(([id,s])=>!!s.mobile===mobile&&(!wanted||wanted.includes(id)))
  if(!queue.length)continue
  const p=await browser.newPage({offline:true,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,
    viewport:mobile?{width:390,height:844}:{width:1440,height:864}})
  p.on('pageerror',e=>{console.error(e.message.slice(0,400));errors.push(e.message.slice(0,400))})
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GLSL|GL ERROR|WebGL:/.test(m.text())){console.error(m.text().slice(0,1200));errors.push(m.text().slice(0,1200))}})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(50000)
  await p.addInitScript(()=>{
   let i=63
   Math.random=()=>(i=Math.imul(1664525,i)+1013904223>>>0)/4294967296
   const raf=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=f=>raf(t=>{if(!window.holdWorld)f(t)})
  })
  await p.goto(pathToFileURL(input).href+'#qa')
  await p.waitForSelector('#start:enabled')
  const meta=await p.evaluate(mobile=>{
   window.holdWorld=true
   Object.assign(lens.s,{muted:true,started:true,quality:mobile?'lite':'high'})
   lens.start();lens.open('prefs')
   const {renderer}=lens.world
   const gl=renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info')
   return {gpu:d&&gl.getParameter(d.UNMASKED_RENDERER_WEBGL),mobile}
  },mobile)
  console.log(meta)
  for (const [id,frame] of queue){
   const {jpg,...info}=await p.evaluate(({frame,bench})=>{
    const {world:w,s}=lens
    const {renderer:r,p,trek}=w
    Object.assign(s,{quality:frame.quality||'high',night:!!frame.night,rain:!!frame.rain})
    w.setSize()
    w.visit({x:frame.x,z:frame.z,view:frame.view,zoom:frame.zoom,pitch:frame.pitch})
    if(frame.first)w.observe(true)
    if(frame.y){trek.action('wing');Object.assign(p,{y:frame.y,fly:1,vy:0})}
    Object.assign(p,{view:frame.view,yaw:frame.view,zoom:frame.zoom,pitch:frame.pitch})
    const scene=w.fieldKit.home,water=scene.children.find(x=>x.material?.uniforms?.shore)
    const gl=r.getContext(),pixel=new Uint8Array(4)
    w.draw(0)
    // A real mirror refresh after the shadow update, then settle camera and materials.
    for(let i=0;i<7;i++)w.draw(.109)
    w.draw(0)
    const jpg=r.domElement.toDataURL('image/jpeg',.961).split(',')[1]
    const stats={mode:trek.mode,eye:[p.x,p.y,p.z],size:[r.domElement.width,r.domElement.height],fog:scene.fog.density,
     reflections:water.material.uniforms.mirrorStrength.value,shadows:r.shadowMap.enabled,
     draws:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures}
    if(bench){
     const times=[]
     for(let i=0;i<32;i++){
      const t=performance.now()
      w.draw(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      if(i>3)times.push(performance.now()-t)
     }
     times.sort((a,b)=>a-b)
     stats.medianMs=times[14];stats.p90Ms=times[25]
    }
    return {jpg,...stats}
   },{frame,bench:!!process.env.LIGHT_BENCH})
   assert.equal(info.shadows,frame.quality!=='lite')
   if(frame.quality==='lite')assert.equal(info.reflections,0)
   if(frame.y)assert.equal(info.mode,'wing')
   const bytes=Buffer.from(jpg,'base64')
   writeFileSync(join(out,id+'.jpg'),bytes)
   const mean=(await sharp(bytes).stats()).channels.map(c=>Math.round(c.mean))
   assert.ok(mean.some(v=>v>20&&v<244),id+' invalid render')
   results.push({id,frame,mean,meta,...info})
   console.log(id,mean,info.draws,info.triangles,info.size,info.medianMs?.toFixed(1),info.p90Ms?.toFixed(1))
  }
  await p.close()
 }
 writeFileSync(join(out,'results.json'),JSON.stringify({results,errors},null,2))
 assert.deepEqual(errors,[])
 assert.ok(results.length)
}finally{
 await browser?.close()
 if(job)rmSync(job,{recursive:true,force:true})
}
