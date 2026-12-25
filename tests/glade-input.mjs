// Test normal keyboard, pointer and camera input after entering a fresh profile.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width:936,height:580},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(18000)
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await p.evaluate(()=>{lens.s.quality='lite';lens.s.muted=true;lens.s.started=true;lens.start()})
 await p.waitForFunction(()=>lens.mode==='world')
 const click=(attr,name)=>p.locator('[data-'+attr+'="'+name+'"]:visible:not([inert] *)').first().click()
 const action=name=>click('wood',name)
 const press=name=>p.keyboard.press(name)
 const status=()=>p.evaluate(()=>lens.course)
 const held=async(key,fn,arg)=>{
  await p.keyboard.down(key)
  try{await p.waitForFunction(fn,arg)}finally{await p.keyboard.up(key)}
 }
 await click('a','roam')
 await click('a','forest/mushroom')
 await p.waitForFunction(()=>lens.course?.kind==='mushroom')
 assert.ok((await status()).night)
 await held('w',()=>lens.course.z<14)
 await held('ArrowRight',()=>Math.abs(lens.course.view)>.08)
 await held('ArrowUp',r=>Math.abs(lens.course.pitch-r)>.05,(await status()).pitch)
 await press('z');assert.ok((await status()).first)
 await press('z');await press('n');assert.equal((await status()).night,false)
 await action('home')
 await held('Space',()=>lens.course.air&&lens.course.y>4)
 await held('x',()=>!lens.course.air)
 await press('m');assert.equal((await status()).modal,'book')
 await action('lead/8')
 await p.waitForFunction(()=>lens.course.travelling)
 await press('a');assert.ok(!(await status()).travelling)
 await action('home');await p.waitForTimeout(420)
 const [download]=await Promise.all([p.waitForEvent('download'),press('p')])
 assert.match(download.suggestedFilename(),/蘑菇世界-昼景\.png/)
 const file=await download.path()
 assert.ok(fs.statSync(file).size>50000)
 const pic=await sharp(file).stats()
 assert.ok(pic.channels[0].stdev>10)
 await p.mouse.dblclick(475,251)
 await p.waitForFunction(()=>lens.course.air)
 await press('h')
 await p.waitForSelector('.glade-ui[hidden]',{state:'attached'})
 await press('Escape')
 await action('next')
 await p.waitForFunction(()=>lens.course?.kind==='tree')
 await action('next')
 await p.waitForFunction(()=>lens.course?.kind==='mushroom')
 assert.equal((await status()).night,false)
 await press('Escape')
 await p.waitForFunction(()=>lens.idle==='')
 assert.deepEqual(errors,[])
 console.log('Movement, looking, flight, guide interruption, nonblank photo, region preferences and return passed')
}finally{await browser.close()}
