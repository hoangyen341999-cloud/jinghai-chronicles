// Endurance companion: in a single offline tab, no reload, real wall clock.
// Unlike the multi-scene run this one targets leaks in water, the wardrobe,
// musical performances, wet materials and image export over many cycles.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const minutes=Number(process.argv[2]||6),file=process.argv[3]||'dist/沧澜书院.html'
assert.ok(minutes>0&&Number.isFinite(minutes))
const begin=Date.now(),dir='tmp/summit/'+(process.argv[4]||'stay-'+begin)
fs.mkdirSync(dir,{recursive:true})
const dest=dir+'/run.jsonl'
assert.ok(!fs.existsSync(dest))
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-precise-memory-info','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:830,height:512},hasTouch:true})
p.setDefaultTimeout(19000)
const t=()=>Math.round((Date.now()-begin)/1000)
let i=0,faults=0,pics=0
const log=(type,data={})=>fs.appendFileSync(dest,JSON.stringify({type,time:new Date().toISOString(),sec:t(),i,...data})+'\n')
const fault=msg=>{faults++;log('fault',{msg:String(msg).slice(0,420)})}
p.on('pageerror',e=>fault(e.message))
p.on('crash',()=>fault('crash'))
p.on('request',r=>{if(/^https?:/.test(r.url()))fault(r.url())})
p.on('console',m=>{if(m.type()==='error')fault(m.text())})
const press=k=>p.keyboard.press(k)
const act=id=>p.locator('[data-a="'+id+'"]:visible:not([inert] *)').first().tap()
const until=fn=>p.waitForFunction(fn,null,{timeout:44000})
const hold=async(k,ms)=>{await p.keyboard.down(k);await wait(ms);await p.keyboard.up(k)}
async function sample(label){
 const state=await p.evaluate(()=>{
  const {world:w,mode,modal,idle,s}=lens
  const r=w.renderer,info=r.info
  return {mode,modal,idle,day:!s.night,rain:!!s.rain,deep:w.submerged,first:w.first,
   heap:Math.round(performance.memory.usedJSHeapSize/1e6),canvases:document.querySelectorAll('canvas').length,
   nodes:document.querySelectorAll('*').length,geometry:info.memory.geometries,tex:info.memory.textures,programs:info.programs.length,
   lost:r.getContext().isContextLost(),frame:info.render.frame,found:Object.keys(s.found).length,
   bytes:localStorage.getItem('canglan-v2').length,views:Object.keys(s.views||{}).length}
 })
 assert.ok(!state.lost&&state.bytes<400000)
 log('sample',{label,...state})
 if(i===0||label==='star'&&i%6===0)await p.screenshot({path:dir+'/'+i+'-'+label+'.jpg',quality:85})
}
async function snap(){
 await act('recenter');await wait(880)
 await until(()=>lens.world.frameSubject()?.ready)
 await act('shutter');await until(()=>lens.modal==='proof')
 await wait(1150)
 assert.ok(await p.evaluate(()=>document.querySelector('.proof img')?.naturalWidth>250))
 pics++;await act('back');await wait(770)
}
async function loop(){
 await press('v');await act('seek/bay')
 await until(()=>lens.world.submerged&&lens.world.trail)
 await wait(6400);await sample('grotto')
 await hold('Space',1420);await hold('x',1320)
 await snap()
 if(i%3===1){await act('album');await p.getByRole('button',{name:'继续取景'}).tap()}
 for(let j=0;j<3;j++){
  if(!await p.evaluate(()=>lens.world.trail.near))await act('chime')
  await until(()=>lens.world.trail.near&&!lens.world.trail.auto)
  await wait(2130)
  const pt=await p.evaluate(()=>{const w=lens.world,{x,y,z}=w.trail.q;return w.projection(x,y,z)})
  if(pt.visible)await p.touchscreen.tap(pt.x,pt.y)
  else await act('chime')
  await p.waitForFunction(n=>lens.world.trail.done||lens.world.trail.count>n,j,{timeout:4400})
  await wait(2360)
 }
 await sample('star')
 await wait(22700);await act('chime');await wait(7000)
 await act('observe');await until(()=>!lens.world.submerged)
 await hold('q',1640);await hold('w',5760);await sample('skiff')
 await press('c');await wait(7850);await sample('silk');await press('Escape')
 await until(()=>!lens.idle);await wait(1010)
 await act('night')
 if(i%2===0){await act('prefs');await act('rain');await act('back')}
 for(let id of ['sword','horse','ski']){
  await press('v');await act('album');await act('seek/'+id)
  await wait(2350)
  await hold(i%2?'q':'e',1314);await snap()
  await wait(3300);await act('observe');await wait(2310);await sample(id)
  await hold('s',1750);await wait(1810)
 }
 await press('m');await act('direct/rest')
 await until(()=>lens.idle==='rest');await wait(20600);await sample('rain')
 await press('Escape');await wait(1320)
 await press('m');await act('direct/tower')
 await until(()=>lens.idle==='ride');await wait(23120);await sample('sky')
 await press('Escape');await wait(1910)
 await press('m');await act('hop/gate');await wait(4760);await sample('home')
 assert.ok(await p.evaluate(()=>lens.s.found['journey/bells']&&lens.s.found['album/light']))
 log('route',{pics})
}
try{
 await p.context().setOffline(true)
 // Hold frame requests briefly so this run can coexist with the other route
 // run on the same GPU. Never replace Date, performance.now or animation time.
 await p.addInitScript(()=>{
  const request=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window),jobs=new Map()
  let id=0
  window.requestAnimationFrame=fn=>{
   const n=++id
   jobs.set(n,[setTimeout(()=>{
    const h=request(t=>{jobs.delete(n);fn(t)})
    if(jobs.has(n))jobs.set(n,[null,h])
   },145),null]);return n
  }
  window.cancelAnimationFrame=n=>{const job=jobs.get(n);if(job){clearTimeout(job[0]);cancel(job[1]);jobs.delete(n)}}
 })
 log('begin',{minutes,sourceBytes:fs.statSync(file).size})
 await p.goto(pathToFileURL(file).href+'#qa')
 await p.tap('#start');await until(()=>lens.world?.sweeping);await act('stop')
 while(t()<minutes*60){await loop();i++}
 log('finish',{faults,pics})
 assert.equal(faults,0)
}catch(e){fault(e.stack);await p.screenshot({path:dir+'/problem.jpg'}).catch(()=>{});throw e}
finally{await b.close()}
