import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {scans} from '../src/cast-map.js'
const version=JSON.parse(fs.readFileSync('package.json')).version
const output='tmp/proof/'
fs.mkdirSync(output,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 for(const phone of [false,true]){
  const p=await b.newPage({offline:true,isMobile:phone,hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1416,height:856}})
  const errors=[]
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,310))})
  const shot=k=>p.screenshot({path:output+(phone?'phone-':'')+k+'.jpg',quality:95})
  const press=(k,t='own')=>p.click('[data-'+t+'="'+k+'"]')
  const upload=async(path,list)=>{
   await p.locator('.ownStudio [type=file]').setInputFiles(path)
   const field=p.locator('.ownStudio canvas')
   await field.waitFor({state:'visible'})
   const {width,height}=await field.boundingBox()
   for(const [x,y] of list)await field.click({position:{x:x*width/1024,y:y*height/1536}})
   assert.match(await p.locator('.ownTip').textContent(),/标记完成/)
  }
  await p.goto(pathToFileURL('dist/剑气长城-v'+version+'.html').href+'#qa')
  await p.click('#codex-open');await p.waitForSelector('[data-ready=N04]')
  await press('try','qy')
  await p.waitForFunction(()=>lens.course?.pack===9)
  await press('own','mr')
  await shot('entry')
  await upload('cast/F04.webp',[468,473,4,13,152].map(i=>scans[29][i]))
  await shot('align')
  await press('body')
  await upload('full/F04.webp',[[524,88],[413,341],[629,339],[520,850],[525,1440]])
  await p.fill('.ownStudio [type=number]','168')
  await shot('measure')
  await press('done')
  await p.waitForFunction(()=>lens.course?.face?.personal?.length>1000)
  await p.waitForTimeout(1200);await shot('preview')
  const size=await p.evaluate(()=>lens.course.face.personal.length)
  assert.equal(await p.evaluate(()=>lens.course.face.body.height),36)
  await press('lens/2','mr');await p.waitForTimeout(850);await shot('figure')
  await press('save','mr');await p.waitForFunction(()=>lens.mode==='title')
  await p.reload();await p.waitForSelector('#start:enabled')
  assert.equal(await p.evaluate(()=>lens.s.modes.visage.face.personal.length),size)
  await p.click('#start');await p.waitForFunction(()=>!!lens.world)
  await p.waitForTimeout(900)
  await shot('entered')
  await p.close();assert.deepEqual(errors,[])
  console.log('PASS local registration, save, reload, world',phone?'phone':'desktop',size)
 }
}finally{await b.close()}

