// Run with node tests/riding.mjs after npm run build. --routes also plays the two
// long free routes. Pass a path for an isolated local build.
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const file=process.argv.slice(2).find(arg=>!arg.startsWith('--'))
const url=new URL('#qa',file?pathToFileURL(file):new URL('../dist/沧澜书院.html',import.meta.url)).href
const out=new URL('../tmp/',import.meta.url)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
async function session(mobile=false){
 const page=await browser.newPage({
  viewport:mobile?{width:390,height:844}:{width:1180,height:734},
  isMobile:mobile,hasTouch:mobile
 })
 page.on('pageerror',err=>errors.push(err.stack))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,450))})
 page.setDefaultTimeout(20000)
 await page.goto(url)
 const click=id=>page.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
 const shot=tag=>page.screenshot({path:fileURLToPath(new URL('riding-'+(mobile?'mobile-':'')+tag+'.jpg',out)),quality:93})
 const phase=key=>page.waitForFunction(key=>lens.course?.phase===key,key)
 const open=async kind=>{
  await click('roam')
  await click('course/'+kind)
  await phase('menu')
 }
 const exit=async()=>{
  await click('race/exit')
  await page.waitForFunction(()=>!lens.idle&&!lens.course)
  assert.equal(await page.locator('.Alpine').count(),0)
 }
 await click('start')
 await page.waitForSelector('.sweeping')
 await click('stop')
 return {page,click,shot,phase,open,exit}
}

// Read the current position and next gate on each animation frame. The only
// commands sent to the game are arrow keys and Space on the visible prompt.
function steer(){
 const down=new Set()
 const key=(code,held)=>{
  if(down.has(code)===held)return
  if(held)down.add(code)
  else down.delete(code)
  window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code,key:code==='Space'?' ':code,bubbles:true,cancelable:true}))
 }
 let fired=-1
 function frame(){
  const race=lens.course
  if(race?.phase==='race'){
   const dx=(race.free?race.featureX??0:race.next??race.x)-race.x
   key('ArrowLeft',dx<-.38)
   key('ArrowRight',dx>.38)
   const cue=document.querySelector('.slopeNext')?.textContent||''
   if(!race.free&&fired!==race.k&&/挥杖|起跳/.test(cue)){
    fired=race.k
    key('Space',true)
    key('Space',false)
   }
  }else{
   for(const code of down)key(code,false)
  }
  if(race&&race.phase!=='finish')requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}

async function desktop(){
 const {page,click,shot,phase,open,exit}=await session()
 const records={}
 for(const kind of ['horse','ski']){
  await open(kind)
  await shot(kind+'-menu')
  const before=await page.evaluate(()=>lens.s.milestones.ward?.xp||0)
  await click('race/start')
  await phase('race')
  await page.evaluate(steer)
  await page.waitForFunction(()=>lens.course.k>=1)
  if(kind==='horse')await page.keyboard.press('p')
  else await click('race/pause')
  await phase('pause')
  const frozen=await page.evaluate(()=>lens.course)
  await shot(kind+'-pause')
  await page.waitForTimeout(360)
  assert.deepEqual(await page.evaluate(()=>lens.course),frozen)
  await click('race/start')
  await phase('race')
  await page.waitForFunction(()=>lens.course.k>=2&&/挥杖|起跳/.test(document.querySelector('.slopeNext')?.textContent))
  await shot(kind+'-action')
  await page.waitForFunction(()=>lens.course.phase==='finish',null,{timeout:120000})
  const {race,record,xp,best}=await page.evaluate(kind=>{
   const {s,course}=lens
   const progress=s.milestones.ward
   return {race:course,record:s.modes.courses[kind],xp:progress?.xp,best:progress?.best['round/'+kind+'0']}
  },kind)
  await shot(kind+'-finish')
  console.log(kind,record,'御 +'+(xp-before),'stars',best?.stars)
  assert.equal(race.k,10)
  assert.equal(race.hits,race.k)
  assert.equal(race.bonus,kind==='horse'?10:2)
  assert.deepEqual(record,{score:race.points,hits:race.hits,bonus:race.bonus,level:0})
  assert.ok(xp>before)
  assert.equal(best?.stars,3)
  assert.equal(best?.score,race.points)
  assert.match(await page.locator('.slopeMenu').innerText(),/已记入六艺谱/)
  records[kind]=record
  await exit()
 }
 await page.reload()
 await page.waitForFunction(()=>!!window.lens)
 assert.deepEqual(await page.evaluate(()=>lens.s.modes.courses),records)
 assert.equal(await page.evaluate(()=>lens.s.milestones.ward.victory),2)
 await page.close()
}

async function optionalRoutes(){
 const {page,click,phase,open,shot,exit}=await session()
 for(const kind of ['horse','ski']){
  await open(kind)
  await click('race/free')
  await shot(kind+'-free-menu')
  await click('race/start')
  await phase('race')
  await page.evaluate(steer)
  await page.waitForFunction(()=>lens.course.featureD-lens.course.z<13)
  await shot(kind+'-feature-approach')
  await page.waitForFunction(kind=>kind==='ski'?lens.course.h>2:lens.course.rush>1,kind)
  await shot(kind+'-feature')
  await page.waitForFunction(()=>lens.course.phase==='finish',null,{timeout:240000})
  await shot(kind+'-free-finish')
  const {race,record,won}=await page.evaluate(kind=>({
   race:lens.course,record:lens.s.modes.courses[kind+'Free'],won:lens.s.milestones.ward?.victory||0
  }),kind)
  assert.equal(race.free,true)
  assert.equal(race.k,17)
  assert.ok(race.features>=8)
  assert.ok(race.points>=race.features*96)
  assert.equal(record.score,race.points)
  assert.equal(won,0,'Free runs must not claim a competitive victory')
  console.log(kind,'free',race.z+' m',race.features+' features',record.score+' points')
  await exit()
 }
 await page.close()
}
async function touch(){
 const {page,click,shot,phase,open,exit}=await session(true)
 for(const kind of ['horse','ski']){
  await open(kind)
  await click(kind==='horse'?'race/l1':'race/l2')
  await shot(kind+'-menu')
  await click('race/start')
  await phase('race')
  await page.waitForFunction(()=>lens.course.z>2)
  assert.equal(await page.evaluate(()=>innerWidth),390)
  for(const id of ['left','right','fire','brake','fast','pause','exit']){
   const box=await page.locator('[data-a="race/'+id+'"]').boundingBox()
   assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=844,kind+' '+id+' outside mobile screen')
  }
  // Hold and release with touch events so pointer capture and drag steering
  // are exercised on a real narrow viewport, independently of keyboard input.
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  await touch('touchStart',[{x:156,y:354}])
  await touch('touchMove',[{x:260,y:351}])
  await page.waitForFunction(()=>lens.course.turn>.38)
  await touch('touchEnd',[])
  await page.waitForFunction(()=>Math.abs(lens.course.turn)<.12)
  await cdp.detach()
  await click('race/fire')
  if(kind==='ski')await page.waitForFunction(()=>lens.course.h>.1)
  await shot(kind+'-race')
  await click('race/pause')
  await phase('pause')
  await click('race/start')
  await phase('race')
  await exit()
 }
 assert.equal(await page.evaluate(()=>lens.s.milestones.ward?.victory||0),0)
 await page.close()
}
try{
 await desktop()
 await touch()
 if(process.argv.includes('--routes'))await optionalRoutes()
 assert.deepEqual(errors,[])
 console.log('Both courses completed, paused, rewarded and saved. Mobile controls passed.')
}finally{
 if(errors.length)console.error(errors)
 await browser.close()
}
