// Offline, public UI, no QA mode, save fixture or clock overrides.
// Usage: node tests/archipelago-visit.mjs [HTML] [chrome|webkit] [minutes]
import {chromium,webkit} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const [file='dist/沧澜书院.html',engine='chrome',minutes='0']=process.argv.slice(2)
const begin=Date.now(),dir='tmp/summit/visit-'+engine+'-'+begin
const url=pathToFileURL(file).href
fs.mkdirSync(dir,{recursive:true})
const b=engine==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const sizes=[[896,414],[393,852],[1100,738],[568,320],[744,1000]]
const p=await b.newPage({viewport:{width:896,height:414},locale:'zh-CN',hasTouch:true,offline:true})
p.setDefaultTimeout(32000)
let loop=0,errors=0,step='open',taps=0
function log(event,info={}){
 const row={event,loop,step,taps,t:new Date().toISOString(),sec:Math.round((Date.now()-begin)/1000),...info}
 fs.appendFileSync(dir+'/run.jsonl',JSON.stringify(row)+'\n')
 console.log(JSON.stringify(row))
}
const fail=e=>{errors++;log('fault',{message:String(e).slice(0,350)})}
p.on('pageerror',fail).on('crash',()=>fail('crashed'))
p.on('request',r=>{if(/^https?:/.test(r.url()))fail(r.url())})
p.on('console',m=>{if(m.type()==='error')fail(m.text())})
const tap=async (id,a='a')=>{
 step=id
 await p.locator('[data-'+a+'="'+id+'"]:visible:not([inert] *)').first().tap()
 taps++
}
const sw=id=>tap(id,'sw'),hold=n=>p.waitForTimeout(n)
const shot=async id=>{
 if(loop<sizes.length)await p.screenshot({path:dir+'/'+loop+'-'+id+'.jpg',quality:88})
}
const cue=pat=>p.locator('#bellCue').filter({hasText:pat}).waitFor({timeout:57000})
async function expose(id){
 await tap('recenter')
 await p.waitForSelector('.composed')
 await hold(660)
 await tap('shutter')
 const text=await p.locator('.proof p').innerText()
 assert.match(text,/收录|换片|四景集齐/)
 const alt=await p.locator('.proof img').getAttribute('alt')
 assert.notEqual(alt,'留住一刻')
 log('photo',{id,alt})
 await tap('back')
}
async function album(){
 await tap('roam')
 await tap('album')
 await p.locator('.portline').filter({hasText:'4 / 4'}).waitFor()
 await p.waitForFunction(()=>[...document.querySelectorAll('.ephemera img')].filter(i=>i.naturalWidth>0).length===4)
}
try{
 log('browser',{version:b.version()})
 await p.goto(url)
 do{
  const [width,height]=sizes[loop%sizes.length]
  await p.setViewportSize({width,height})
  await tap('trips')
  await tap('seek/bay')
  await hold(1900)
  await expose('bay')
  for(let i=0;i<3;i++){
   await cue(/循声|奏响/)
   if((await p.locator('#bellCue').innerText()).includes('循声'))await tap('chime')
   await cue(/奏响/)
   await hold(820)
   await tap('chime')
   await cue(i<2?new RegExp((i+1)+'/3'):/三音和鸣/)
  }
  await tap('chime')
  await hold(2900);await shot('sound')
  log('whale',{width,height})
  await tap('observe')
  for(let id of ['horse','sword','ski']){
   await tap('roam');await tap('album');await tap('seek/'+id)
   await hold(1800);await expose(id);await tap('observe')
  }
  await album();await shot('album');await tap('aurora')
  await hold(2300);await shot('night')
  await tap('chart');await tap('pin/sword')
  await p.locator('.chartFocus [data-a="direct/sword"]').tap();taps++
  await sw('field');await sw('coach')
  await hold(2600);await sw('pause');await sw('resume')
  await hold(680);await sw('pause');await sw('field');await sw('menu');await sw('exit')
  for(const area of ['horse','ski']){
   await tap('roam');await tap('course/'+area)
   await tap('race/free');await tap('race/start')
   await hold(6600);await shot(area)
   await tap('race/pause');await tap('race/start')
   await hold(3000);await tap('race/exit')
  }
  await tap('roam');await tap('motion/whale')
  const positions=p.locator('.deckOptions [data-poses]')
  await positions.waitFor({timeout:64000})
  await positions.tap();taps++
  await hold(550)
  assert.equal(await p.locator('.poseRack button:visible:enabled').count(),4)
  assert.equal(await p.locator('.poseRack button').evaluateAll(items=>items.every(el=>{
   const r=el.getBoundingClientRect()
   return r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
  })),true,'all four poses must be visible and reachable')
  await shot('poses')
  await tap('motion/lie');await hold(1800);await shot('whaleback')
  await tap('tideSong');await hold(2700);await tap('tideSong')
  log('aboard',{width,height})
  step='reload';await p.reload()
  await tap('start')
  await album()
  log('restored',{width,height,errors})
  assert.equal(errors,0)
  await tap('back')
  await tap('prefs')
  await tap('home')
  loop++
 }while(Date.now()-begin<Number(minutes)*60000)
 log('done',{errors})
}catch(e){
 await p.screenshot({path:dir+'/error.jpg',timeout:12000}).catch(()=>{})
 fail(e)
 process.exitCode=1
}finally{await b.close()}

