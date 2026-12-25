// Exercise the bundled HTML offline, including persistence outside the editor.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const version=JSON.parse(fs.readFileSync('package.json')).version
const out='tmp/portraits/'
fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try {
 const p=await b.newPage({viewport:{width:1560,height:976},offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(22000)
 const click=k=>p.click('[data-mr="'+k+'"]')
 const shot=name=>p.screenshot({path:out+name+'.jpg',quality:94})
 await p.goto(pathToFileURL('dist/剑气长城-v'+version+'.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await p.click('#salon-open')
 await p.click('[data-portrait="9"]')
 await p.click('[data-try]')
 await p.waitForFunction(()=>!!window.atelierShot)
 assert.deepEqual(await p.evaluate(()=>[lens.course.face.likeness,lens.course.pack]),[9,6])
 await click('orbit')
 await p.waitForFunction(()=>lens.course.rotation>.42)
 await click('orbit')
 assert.equal(await p.locator('[data-mr="orbit"]').getAttribute('aria-pressed'),'false')
 await click('angle/0')
 await p.waitForFunction(()=>Math.abs(lens.course.rotation)<.01)
 for(const [k,id] of [0,8,7,9].entries()){
  await click('region/'+id)
  await click('light/'+[0,2,1,0][k])
  await p.waitForTimeout(790)
  assert.equal(await p.evaluate(()=>lens.course.face.likeness),id)
  await shot('editor-'+id)
  const img=await p.evaluate(()=>{
   atelierShot({yaw:0,pitch:0,zoom:1.063,y:1.528,pose:'calm',t:.7})
   return document.querySelector('.mr-stage canvas').toDataURL('image/png').split(',')[1]
  })
  fs.writeFileSync(out+id+'.png',Buffer.from(img,'base64'))
 }
 await click('tab/2')
 await p.locator('[data-face="eyeWidth"]').evaluate(el=>{
  el.value=71
  for(const name of ['input','change'])el.dispatchEvent(new Event(name,{bubbles:true}))
 })
 assert.equal(await p.evaluate(()=>lens.course.face.eyeWidth),71)
 await click('save')
 await p.waitForFunction(()=>lens.mode==='title')
 await p.reload()
 await p.waitForSelector('#start:enabled')
 const face=await p.evaluate(()=>lens.s.modes.visage.face)
 assert.equal(face.eyeWidth,71)
 assert.equal(face.likeness,9)
 console.log('Saved and reloaded Wanhe', face.likeness,face.eyeWidth)
 await p.click('#start')
 await p.waitForFunction(()=>lens.world?.fieldKit?.hero)
 await p.waitForTimeout(1200)
 const meshes=await p.evaluate(()=>{
  const names=new Set()
  lens.world.fieldKit.hero.group.traverseVisible(x=>{if(x.isMesh&&x.name)names.add(x.name)})
  return [...names]
 })
 console.log('World',meshes)
 for(const part of ['妆镜 · 面骨','耳廓 · 耳轮与耳甲腔','发丝与鬓角','锦衣 · 织物'])assert.ok(meshes.includes(part),part)
 await p.evaluate(()=>lens.rest('portrait'))
 await p.click('[data-a="ppose/calm"]')
 await p.waitForTimeout(1600)
 await shot('world')
 assert.deepEqual(errors,[])
 console.log('Four portraits, orbit, slider, save, reload and world OK')
}finally{await b.close()}
