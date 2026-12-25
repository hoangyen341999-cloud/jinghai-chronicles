// Continuous, opt-in desktop endurance run. Browser time is real. Limit the
// drawing rate at the host boundary to spare the GPU on overnight runs.
// Supply minutes and a file (named candidate builds may be replaced atomically).
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const minutes=+(process.argv[2]||10),source=resolve(process.argv[3]||'dist/沧澜书院.html')
const tag=process.argv[4]||'archipelago-'+Date.now(),dest='tmp/'+tag
if(!Number.isFinite(minutes)||minutes<=0)throw Error('positive minutes required')
fs.mkdirSync(dest,{recursive:true})
const logFile=dest+'/run.jsonl'
if(fs.existsSync(logFile))throw Error('choose a new name for the log')
const started=Date.now(),duration=minutes*60000
const elapsed=()=>Date.now()-started,over=()=>elapsed()>=duration
const log=(kind,data={})=>fs.appendFileSync(logFile,JSON.stringify({time:new Date().toISOString(),seconds:Math.round(elapsed()/1000),kind,...data})+'\n')
const route=['ski','horse','sword','gate','show','east','west','tower','dye','star','rest','south','music','archery','north']
const sizes=[[988,596],[390,844],[1280,720],[568,320],[820,1030],[960,600],[360,728],[1140,745]]
let loop=0,failures=0,build=0,report=0,actions=0,originalDay
log('start',{minutes,source:source.split('/').at(-1),cap:'8 fps'})
let b,p
async function open(){
 if(!b?.isConnected())b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info','--mute-audio']})
 if(!p||p.isClosed()){
  p=await b.newPage({viewport:{width:988,height:596},hasTouch:true})
  p.setDefaultTimeout(17000)
  p.on('crash',()=>log('crash'))
  p.on('pageerror',e=>log('exception',{message:e.message.slice(0,200)}))
  p.on('request',r=>{if(/^https?:/.test(r.url()))log('external',{url:r.url().slice(0,120)})})
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('Too many active WebGL'))log('console',{text:m.text().slice(0,245)})})
  await p.addInitScript(()=>{
   const native=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window)
   const jobs=new Map();let n=0
   window.requestAnimationFrame=fn=>{
    const id=++n
    jobs.set(id,[setTimeout(()=>{
     const key=native(t=>{jobs.delete(id);fn(t)})
     if(jobs.has(id))jobs.set(id,[null,key])
    },111),null])
    return id
   }
   window.cancelAnimationFrame=id=>{const pair=jobs.get(id);if(!pair)return;clearTimeout(pair[0]);cancel(pair[1]);jobs.delete(id)}
  })
 }
 const stat=fs.statSync(source)
 build=stat.mtimeMs
 if(p.url().startsWith('file:'))await p.reload({waitUntil:'domcontentloaded',timeout:55000})
 else await p.goto(pathToFileURL(source).href+'#qa',{waitUntil:'domcontentloaded',timeout:55000})
 await p.waitForSelector('#start:enabled')
 await p.locator('#start').click()
 await p.waitForFunction(()=>window.lens?.world)
 await p.evaluate(()=>lens.world.stop())
 log('loaded',{build,bytes:stat.size,rank:await p.evaluate(()=>lens.mastery().rank)})
}
const click=a=>p.locator('[data-a="'+a+'"]:visible:not([inert] *)').first().click()
const press=key=>p.keyboard.press(key)
const until=(fn,timeout=60000)=>p.waitForFunction(fn,null,{timeout})
async function sample(stage){
 const data=await p.evaluate(()=>{
  const {world:w,mode,modal,idle,course,s}=lens,info=w.renderer.info,o=w.p
  const visible=[...document.querySelectorAll('#pilot button,#sheet button,#play button')].filter(v=>v.offsetWidth&&!v.closest('[inert]'))
  return {mode,modal,idle,course:course?.phase,night:s.night,t:Math.round(s.time),nodes:document.querySelectorAll('*').length,
    active:visible.length,heap:Math.round(performance.memory.usedJSHeapSize/1e6),calls:info.render.calls,faces:info.render.triangles,geos:info.memory.geometries,maps:info.memory.textures,
    mode3:w.trek.mode,pose:w.trek.pose,zone:w.near?.id,x:+o.x.toFixed(1),y:+o.y.toFixed(1),z:+o.z.toFixed(1),
    views:document.querySelectorAll('canvas').length,frame:info.render.frame,width:innerWidth,height:innerHeight,variant:typeof w.observe==='function'?'lens':'base',
    count:Object.keys(s.found).length,save:localStorage.getItem('canglan-v2')?.length}
 })
 assert.ok(Number.isFinite(data.x+data.y+data.z))
 log('sample',{stage,loop,build,...data});actions++
 if(elapsed()-report>=300000||loop===0){
  report=elapsed()
  const path=dest+'/view-'+String(Math.round(report/1000)).padStart(5,'0')+'.jpg'
  await p.screenshot({path,type:'jpeg',quality:78})
  log('view',{stage,path:path.split('/').at(-1)})
 }
}
async function play(){
 const size=sizes[loop%sizes.length]
 await p.setViewportSize({width:size[0],height:size[1]})
 if(loop%2===1)await click('night')
 const to=route[loop%route.length]
 const target=['sword','ski','horse'][loop%3]
 await p.evaluate(id=>lens.go(id,true),to)
 await wait(1440);await sample('shore-'+to)
 for(const key of ['q','w','d']){
  await p.keyboard.down(key);await wait(1240+loop%7*164);await p.keyboard.up(key)
 }
 await press('v');await wait(700);await sample('wayfinder');await press('Escape')
 if(await p.evaluate(()=>typeof lens.world.observe==='function')&&loop%3===0){
  await press('z');await wait(3000);await sample('eye')
  await p.keyboard.down('e');await wait(1630);await p.keyboard.up('e');await press('z')
 }
 await p.evaluate(id=>lens.go(id,false),target)
 await wait(1980);await sample('fly-'+target)
 await until(()=>!lens.world.trek.air,72000)
 const arrived=await p.evaluate(()=>lens.world.near?.id)
 assert.equal(arrived,target)
 await sample('arrival-'+target)
 await press('f')
 await wait(2850)
 if(target==='sword'){
  await until(()=>lens.mode==='sword')
  await sample('duel')
  const field=p.locator('[data-sw=field]:visible')
  if(await field.count())await field.first().click()
  else await p.locator('[data-sw=lesson]:visible').first().click()
  await wait(2650)
  for(const key of ['w','a','j','k','l','Space']){await press(key);await wait(1080)}
  await sample('swordmove')
  await p.evaluate(()=>lens.exit())
 }else{
  await click('race/start');await wait(2730)
  for(let i=0;i<5;i++){
   const key=i%2?'ArrowLeft':'ArrowRight'
   await p.keyboard.down(key);await wait(680);await p.keyboard.up(key)
   await press('Space');await wait(1680)
  }
  await sample('race-'+target)
  if(await p.evaluate(()=>lens.course?.phase==='race')){
   await click('race/pause');await wait(1425);await sample('pause')
   await click('race/start')
  }
  await until(()=>lens.course?.phase==='finish',97000)
  await sample('finish-'+target);await click('race/exit')
 }
 await wait(980)
 await press('b');await wait(3700);await sample('following')
 await until(()=>lens.world.trek.aboard,78000)
 await press('v');await click('motion/'+['sit','lie','side'][loop%3])
 await wait(3300);await sample('rest')
 if(loop%4===0){await click('tideSong');await wait(22900);await sample('listened')}
 await click('motion/wing');await wait(2400);await click('motion/land')
 await until(()=>!lens.world.trek.air);await wait(1200);await sample('landed')
 await press('m');await wait(1100);await sample('atlas');await press('Escape')
 const age=await p.evaluate(()=>({time:lens.s.time,rank:lens.mastery().rank,found:Object.keys(lens.s.found).length}))
 if(loop%3===0||fs.statSync(source).mtimeMs!==build){
  await open()
  const now=await p.evaluate(()=>({time:lens.s.time,rank:lens.mastery().rank,found:Object.keys(lens.s.found).length}))
  assert.ok(now.time>=age.time-5&&now.rank>=age.rank&&now.found>=age.found)
  log('restored',{loop,age,now})
 }
}
try{
 let consecutive=0
 while(!over()){
  try{
   if(!p||p.isClosed())await open()
   await play()
   log('route',{loop});consecutive=0;loop++
  }catch(e){
   failures++;consecutive++
   log('issue',{loop,message:e.message.slice(0,460),where:e.stack?.split('\n').find(l=>l.includes('archipelago-watch'))})
   await p?.screenshot({path:dest+'/issue-'+(failures%10)+'.jpg',timeout:4000}).catch(()=>{})
   await p?.close().catch(()=>{});p=null;loop++
   if(consecutive>=4){log('halt',{consecutive});break}
  }
 }
}finally{
 await b?.close().catch(()=>{})
 log('finish',{loop,failures,actions,minutes:elapsed()/60000})
 console.log({loop,failures,actions,minutes:elapsed()/60000})
}

