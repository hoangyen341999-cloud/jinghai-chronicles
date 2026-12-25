// End-to-end save boundary. Only observe world geometry, never set it.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const dir='tmp/mirror/'
mkdirSync(dir,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:1536,height:924},hasTouch:true,offline:true})
 p.setDefaultTimeout(26000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,185))})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const step=id=>p.locator('[data-mr="'+id+'"]:visible').click()
 const act=id=>p.locator('[data-a="'+id+'"]:visible:not([inert] *)').first().click()
 const shot=async name=>{await p.waitForTimeout(780);await p.screenshot({path:dir+'game-'+name+'.jpg',quality:95})}
 const stats=()=>p.evaluate(()=>lens.course)
 const geometry=()=>p.evaluate(()=>{
  const data=lens.world.fieldKit.hero.group.getObjectByName('妆镜 · 面骨').geometry.attributes.position
  const edges=[]
  for(let i=0;i<data.count;i+=19)edges.push(data.getX(i),data.getZ(i))
  return edges
 })
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await act('mirror');await p.waitForFunction(()=>lens.course?.portraits>=4)
 const original=await geometry()
 await shot('entry')
 await step('pack/1');await step('preset/5');await step('tab/2')
 await p.locator('[data-face="eyeWidth"]').fill('72')
 await step('pick/iris/3')
 await shot('eyes')
 await step('tab/1')
 await p.locator('[data-face="width"]').fill('34')
 await step('tab/7');await step('store/0')
 await p.locator('.mr-confirm input').fill('云鬓')
 await step('write/0')
 const face=(await stats()).face
 assert.deepEqual(await geometry(),original)
 await step('save')
 await p.waitForFunction(()=>lens.idle==='')
 const changed=await geometry()
 assert.notDeepEqual(changed,original)
 assert.deepEqual(await p.evaluate(()=>lens.s.modes.visage.face),face)
 await p.keyboard.press('c')
 await p.waitForFunction(()=>lens.idle==='portrait')
 await act('pdress/han')
 await shot('costume')
 await act('resume')
 await act('roam');await act('mirror')
 await p.waitForFunction(()=>lens.course?.kind==='mirror')
 assert.deepEqual((await stats()).face,face)
 assert.equal((await stats()).slots[0],'云鬓')
 await shot('han')
 await step('pack/1');await step('preset/3');await step('tab/5');await step('pick/mark/3')
 await step('light/2');await shot('night')
 await step('exit');await step('leave')
 assert.deepEqual(await geometry(),changed)
 await p.reload()
 await p.waitForSelector('#start:enabled')
 await p.setViewportSize({width:390,height:844})
 await act('mirror');await p.waitForFunction(()=>lens.course?.portraits>=4)
 assert.deepEqual((await stats()).face,face)
 assert.deepEqual(await geometry(),changed)
 await shot('mobile')
 await p.locator('[data-mr="tab/7"]').tap()
 await p.locator('[data-mr="load/0"]').tap()
 await p.locator('[data-mr="save"]').tap();await shot('world')
 assert.equal(await p.evaluate(()=>lens.idle),'')
 assert.deepEqual(errors,[])
 console.log('Title and roam entries, world mesh update, rollback, costume, offline reload, mobile save OK')
}finally{await b.close()}
