import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {readBook} from '../src/haven.js'
import {fresh} from '../src/memory.js'
const file=process.argv[2]||'dist/沧澜书院.html'
const dir=process.argv[3]||'tmp/summit/smoke-'+Date.now()
fs.mkdirSync(dir,{recursive:true})
const url=pathToFileURL(file).href+'#qa'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[],external=[],marks=[]
async function run(width,height,mobile){
 const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,acceptDownloads:true})
 p.on('pageerror',e=>{errors.push(e.stack.slice(0,470));console.error(e.stack.slice(0,470))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url().slice(0,72))})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,485));console.error(m.text().slice(0,485))}})
 p.setDefaultTimeout(9500)
 const act=a=>p.locator('[data-a="'+a+'"]:visible:not([inert] *)').first()[mobile?'tap':'click']()
 const press=k=>p.keyboard.press(k),wait=(f,d)=>p.waitForFunction(f,d)
 const shot=async(k,d=360)=>{
  await p.waitForTimeout(d)
  await p.screenshot({path:dir+'/'+width+'-'+k+'.jpg',quality:96})
  console.log(width,k,await p.evaluate(()=>[lens.world?.trail?.q?.name,lens.world?.trail?.d?.toFixed(1),lens.world?.frameSubject()?.ready,lens.world?.depth?.toFixed(2)]))
 }
 try{
  // Upgrade a pre-expansion bag containing a sword seal and an existing journal.
  await p.goto(url)
  const initial={...fresh(),started:true,modes:{sword:{qualified:true}},wish:'听潮',found:{early:{title:'初访'}}}
  await p.evaluate(state=>localStorage.setItem('canglan-v2',JSON.stringify(state)),initial)
  await p.reload();await p.click('#start')
  await wait(()=>window.lens?.world)
  await act('roam');await shot('ports')
  assert.ok(await p.isVisible('[data-a="motion/sword"]'))
  await act('seek/bay');await wait(()=>lens.world.submerged&&lens.world.trail)
  await shot('dive',1250)
  await p.waitForTimeout(1910)
  await shot('dive-clean',210)
  const same=await p.evaluate(()=>[lens.world.depth,lens.world.p.view])
  await act('album')
  await p.getByRole('button',{name:'继续取景'}).click()
  assert.deepEqual(await p.evaluate(()=>[lens.world.depth,lens.world.p.view]),same)
  if(!mobile){
   const initial=await p.evaluate(()=>lens.world.frameSubject().d)
   const rec=await p.locator('[data-a="swim"]').boundingBox()
   await p.mouse.move(rec.x+12,rec.y+13);await p.mouse.down();await p.waitForTimeout(565);await p.mouse.up()
   await wait(d=>lens.world.frameSubject().d<d-.4,initial)
   await press('r')
   await wait(()=>lens.world.trail.auto)
   await p.keyboard.down('a');await p.waitForTimeout(440);await p.keyboard.up('a')
   assert.equal(await p.evaluate(()=>lens.world.trail.auto),false)
  }
  await act('down').catch(()=>{})
  await act('recenter')
  await wait(()=>lens.world.frameSubject()?.ready)
  await act('shutter')
  const keep=async()=>{
   await p.waitForTimeout(330)
   const r=await p.locator('[data-a=keep]').boundingBox()
   assert.ok(r.y>=0&&r.y+r.height<=p.viewportSize().height,'Save original must be visible immediately')
  }
  await keep()
  if(!mobile){
   const download=p.waitForEvent('download')
   await act('keep');const d=await download
   const bytes=fs.readFileSync(await d.path())
   assert.equal(bytes.subarray(1,4).toString(),'PNG')
   assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height])
   console.log('PNG verified',bytes.length)
  }
  await act('back')
  for(let j=0;j<3;j++){
   if(!(await p.evaluate(()=>lens.world.trail.near)))await act('chime')
   await wait(()=>lens.world.trail.near&&!lens.world.trail.auto)
   await shot('bell-'+j)
   if(mobile){
    // On arrival the glowing stone is centred. A drag must not strike it.
    if(j===0){
     await p.mouse.move(width/2,height/2);await p.mouse.down()
     await p.mouse.move(width/2+18,height/2+5,{steps:4});await p.mouse.up()
     await p.waitForTimeout(220)
     assert.equal(await p.evaluate(()=>lens.world.trail.count),0)
    }
    const pos=await p.evaluate(()=>{const w=lens.world,{x,y,z}=w.trail.q;return w.projection(x,y,z)})
    assert.ok(pos.visible);await p.touchscreen.tap(pos.x,pos.y)
   }else await act('chime')
   await wait(j=>lens.world.trail.done||lens.world.trail.count>j,j)
  }
  await shot('whale',1010)
  await act('chime');await shot('star',2650)
  assert.ok(await p.evaluate(()=>lens.s.found['journey/bells']))
  await act('observe')
  await wait(()=>!lens.world.first&&lens.world.p.boat)
  await shot('skiff')
  for(let id of ['sword','horse','ski']){
   await act('roam');await act('album');await act('seek/'+id)
   await wait(()=>lens.world.frameSubject()?.name)
   await act('recenter');await wait(()=>lens.world.frameSubject()?.ready)
   await shot('view-'+id,800)
   if(!mobile)await press('p')
   else await act('shutter')
   await wait(()=>lens.modal==='proof')
   await keep()
   await act('back');await act('observe')
   await wait(id=>lens.world.near?.id===id,id)
   await shot('walk-'+id)
  }
  await act('roam');await act('album')
  await shot('album')
  await act('aurora')
  await wait(()=>lens.s.night)
  await p.waitForTimeout(2650)
  await act('observe');await p.mouse.move(width*.7,height*.51)
  await p.mouse.down();await p.mouse.move(width*.35,height*.17,{steps:11});await p.mouse.up()
  await shot('polar',1210)
  await act('observe')
  await act('prefs');await act('rain')
  for(let name of ['effects','music','ambience']){
   const slider=p.locator('[data-mix="'+name+'"]')
   await slider.focus();await press('Home');await press('ArrowRight')
  }
  await shot('sound')
  await act('back');await act('chart');await act('pin/sword');await shot('atlas')
  await act('hop/sword');await wait(()=>lens.world.near?.id==='sword')
  await shot('rain',3130)
  await p.reload();await p.click('#start');await wait(()=>lens.world)
  const book=await p.evaluate(()=>JSON.parse(localStorage.getItem('canglan-v2')))
  const saved=readBook(JSON.stringify({format:'沧澜书院 2',bag:book}))
  assert.ok(saved.found['album/light']&&saved.found.early&&saved.modes.sword.qualified&&saved.rain)
  assert.deepEqual(Object.keys(saved.views).sort(),['bay','horse','ski','sword'])
  assert.equal(saved.wish,'')
  assert.equal(book.wish,'听潮')
  assert.ok(Object.values(book.mix).every(v=>v>0&&v<1))
  assert.ok(JSON.stringify(book.views).length<230000)
  marks.push({width,found:Object.keys(book.found).length,views:JSON.stringify(book.views).length,mix:book.mix})
  await shot('restored')
 }catch(e){
  await shot('problem').catch(()=>{})
  console.error(await p.evaluate(()=>lens.world?.trail).catch(()=>{}));throw e
 }finally{await p.close()}
}
try{
 for(let [w,h] of [[1440,900],[375,812],[660,344],[320,568]])await run(w,h,w<800)
 assert.deepEqual(errors,[]);assert.deepEqual(external,[])
 console.log('PASS',JSON.stringify({marks,errors,external}))
}finally{await b.close()}
