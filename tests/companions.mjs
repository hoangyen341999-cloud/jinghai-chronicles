// Run after npm run build. Only --album publishes screenshots to gallery/.
import {chromium} from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {readBook} from '../src/haven.js'
const out='tmp/companions/'
fs.mkdirSync(out,{recursive:true})
const album=process.argv.includes('--album'),http=process.argv.includes('--local')
const address=http?'http://127.0.0.1:4175/#qa':new URL('../dist/沧澜书院.html#qa',import.meta.url).href
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
try{
 for(const touch of [false,true]){
  const p=await b.newPage({viewport:touch?{width:375,height:667}:{width:1536,height:960},isMobile:touch,hasTouch:touch,acceptDownloads:true})
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>errors.push(e.stack.slice(0,300))).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4175/'))errors.push(r.url())})
  const el=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const click=a=>touch?el(a).tap():el(a).click(),key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t)
  const state=fn=>p.evaluate(fn)
  const photo=async(name,n=840)=>{
   await wait(n)
   const event=p.waitForEvent('download')
   await click('psnap')
   const d=await event,path=out+name+'.png'
   await d.saveAs(path)
   const im=sharp(path),m=await im.metadata()
   assert.ok(m.width>900&&m.height>900)
   assert.ok((await im.stats()).channels[0].stdev>20)
   if(album&&!touch)await im.jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile('gallery/'+name+'.jpg')
   console.log(name,m.width,m.height)
  }
  async function shot(name,delay=430){
   await wait(delay)
   const path=out+name+'.jpg'
   await p.screenshot({path,quality:95})
   const bad=await state(()=>[...document.querySelectorAll('.mirror button')].filter(q=>{
    const b=q.getBoundingClientRect()
    return b.left<-.5||b.top<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||!q.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))
   }).map(q=>q.dataset.a))
   assert.deepEqual(bad,[],name)
   if(album&&['旅人行装','鲸纹与白猫','随身竹笛','手心留影'].includes(name))fs.copyFileSync(path,'gallery/'+name+'.jpg')
  }
  await p.goto(address)
  await p.waitForSelector('#start:enabled')
  await p.waitForFunction(()=>!!window.lens?.world)
  await click('start')
  await p.waitForSelector('#pilot.sweeping')
  await click('stop')
  await p.waitForSelector('.crossGate')
  if(touch){
   await click('walk/plaza');await p.waitForSelector('#waitDist');await click('stop')
   assert.equal(await state(()=>lens.world.p.way.length),0)
   await click('boost');await p.waitForFunction(()=>lens.world.p.way.length>0)
   await click('stop')
   const cdp=await p.context().newCDPSession(p),pad=await el('fly').boundingBox()
   const contact={x:pad.x+pad.width*.5,y:pad.y+pad.height*.5,id:7}
   const pointer=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
   await pointer('touchStart',[contact])
   await p.waitForFunction(()=>lens.world.p.leap===1)
   // Simulate an action bar rebuild during a held leap, as happens after a pickup.
   await p.evaluate(()=>document.querySelector('#courthud [data-a=night]').click())
   await p.waitForFunction(()=>lens.world.p.fly>.13)
   await pointer('touchEnd',[])
   await p.waitForFunction(()=>lens.world.p.on)
   await click('fly')
   await p.waitForFunction(()=>lens.world.p.leap===1)
   await p.waitForFunction(()=>lens.world.p.on)
   assert.equal(await p.locator('#stepbar .lifting').count(),0)
   await click('night');await click('portrait')
   for(const [width,height] of [[375,667],[320,568],[568,320],[844,390],[390,844]]){
    await p.setViewportSize({width,height})
    if(!await state(()=>lens.s.attire.hat))await click('phat')
    await shot('hat'+width,770)
    await click('ppose/wonder')
    await shot('face'+width,650)
    await click('pmodel/whale');await shot('island'+width)
    await click('pmodel/hero')
   }
   await click('phat');await shot('手心留影',760)
   await click('pmodel/together')
   await photo('掌中海')
   await click('resume')
   console.log('Touch, glide after HUD redraw, stopping and screen rotation passed')
  }else{
   await shot('鲸纹与白猫')
   // Picking the model directly opens the same panel as the HUD.
   const at=await state(()=>{const {p,projection}=lens.world;return projection(p.x,p.y+1.14,p.z)})
   await p.mouse.click(at.x,at.y)
   await p.waitForSelector('.mirror')
   assert.equal(await state(()=>lens.world.glass.subject),'hero')
   await shot('旅人行装')
   await click('pmodel/together');await photo('鲸海同行')
   await click('pmodel/whale');await photo('负岛星鲸')
   await click('pisle');await photo('鲸背花屿')
   await click('pnear');await photo('星鲸凝眸')
   await click('pact/wave');await shot('greeting')
   await click('pmodel/cat');await photo('海上白猫')
   await click('pmodel/hero');await click('ppose/wonder');await photo('旅人惊喜')
   await click('ppose/joy');await photo('旅人笑颜')
   await click('ppose/calm');await click('pitem/flute');await shot('随身竹笛',760)
   await click('pact/bow');await shot('bow',580)
   await click('pcolor/1');await wait(1700)
   await click('ppose/eyes');await click('phat');await click('pitem/letter')
   await click('puse')
   assert.equal(await state(()=>lens.modal),'notes')
   await key('Escape');await key('c');await key('c')
   assert.equal(await state(()=>lens.idle),'')
   const expected={hat:true,item:'letter',expression:'eyes'}
   const bag=await state(()=>localStorage.getItem('canglan-v2'))
   assert.deepEqual(readBook(JSON.stringify({format:'沧澜书院 2',bag:JSON.parse(bag)})).attire,expected)
   await p.reload();await click('start')
   await p.waitForSelector('[data-a=portrait]')
   assert.deepEqual(await state(()=>lens.s.attire),expected)
   assert.equal(await state(()=>lens.s.color),'#36747a')
   await key('c');await click('pitem/flute');await click('puse')
   await p.waitForSelector('.mu-space')
   await state(()=>{lens.exit();lens.enter('dye')})
   await p.locator('#proportion').press('ArrowRight')
   await shot('dye')
   await click('apply')
   const custom=await state(()=>lens.s.color)
   await key('c');await click('pcolor/0');await click('resume');await key('c')
   assert.equal(await state(()=>lens.s.dyes.includes(lens.s.color)),false)
   const saved=await p.locator('.colorRack button').last().getAttribute('style')
   assert.ok(saved.includes(custom))
   await click('pitem/compass');await click('resume');await key('g')
   assert.equal(await state(()=>lens.modal),'chart')
   await key('Escape')
   for(const mode of ['ride','rest','choir']){
    await p.evaluate(k=>lens.rest(k),mode);await shot(mode)
    await state(()=>lens.resume())
   }
   await state(()=>lens.rest('sky'))
   await p.waitForSelector('.skySheet')
   await state(()=>lens.resume())
   console.log('Character picking, props, recoloring, save/reload and scene transitions passed')
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('All companion checks passed')
}finally{if(errors.length)console.log(errors);await b.close()}
