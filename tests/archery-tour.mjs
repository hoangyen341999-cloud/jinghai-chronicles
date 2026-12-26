// Production file, isolated profile, offline browser, no injected game state.
// #qa provides the existing door to each scene. Aim, draw, release, cancellation,
// pause, mute, and the lesson all go through ordinary user input.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readdirSync,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {volleys,aimPoint} from '../src/curriculum-rules.js'
const file=process.env.LING_HTML||'dist/沧澜书院.html'
const out='tmp/lx-range/'
const names=Object.fromEntries(readdirSync('foley').filter(k=>k.endsWith('.wav')).map(k=>[statSync('foley/'+k).size,k]))
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 for(const touch of [false,true]){
  const label=touch?'touch':'desktop'
  const viewport=touch?{width:390,height:844}:{width:1366,height:768}
  const page=await browser.newPage({offline:true,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1,viewport})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message)).on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340))})
  page.setDefaultTimeout(15000)
  // Record the real decoded buffer identities at source.start(). Do not
  // substitute generated samples or change the output or scheduling.
  await page.addInitScript(names=>{
   const buffers=new Map(),decode=BaseAudioContext.prototype.decodeAudioData,start=AudioBufferSourceNode.prototype.start
   window.audioLog={decoded:[],played:[]}
   BaseAudioContext.prototype.decodeAudioData=function(bytes,...args){
    const name=names[bytes.byteLength]
    const result=decode.call(this,bytes,...args)
    if(name)result.then(buffer=>{buffers.set(buffer,name);audioLog.decoded.push(name)})
    return result
   }
   AudioBufferSourceNode.prototype.start=function(...args){
    if(buffers.has(this.buffer))audioLog.played.push(buffers.get(this.buffer))
    return start.apply(this,args)
   }
  },names)
  const cd=await page.context().newCDPSession(page)
  const press=selector=>page.locator(selector+':visible:not([inert] *)').first()[touch?'tap':'click']()
  const bow=name=>press('[data-bow="'+name+'"]')
  const wait=ms=>page.waitForTimeout(ms)
  const shot=async name=>page.screenshot({path:out+label+'-'+name+'.jpg',quality:94,scale:'css'})
  const finger=(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{id:2,x,y}]})
  const down=async (x,y)=>{
   if(touch){await finger('Start',x+17,y+12);await finger('Move',x,y)}
   else{await page.mouse.move(x+17,y+12);await page.mouse.down();await page.mouse.move(x,y)}
  }
  const up=()=>touch?finger('End'):page.mouse.up()
  const played=()=>page.evaluate(()=>audioLog.played)
  const enter=(id,advanced=false)=>page.evaluate(([id,advanced])=>lens.enter(id,advanced),[id,advanced])
  try{
   await page.goto(pathToFileURL(file).href+'#qa')
   await press('#start')
   if(await page.locator('[data-a=stop]').isVisible())await press('[data-a=stop]')
   await page.waitForFunction(()=>audioLog.decoded.length>=16)
   assert.equal(await page.evaluate(()=>new Set(audioLog.decoded).size),16)
   if(!touch){
    await page.keyboard.down('w')
    await page.waitForFunction(()=>audioLog.played.some(k=>k.startsWith('steps')))
    await page.keyboard.up('w')
   }
   await enter('archery')
   await page.waitForSelector('.bw-shot')
   assert.ok(await page.locator('.bw-scene').isVisible())
   const x=viewport.width/2,y=viewport.height*.435
   if(touch){
    await down(x,y);await finger('Cancel');await wait(380)
    assert.match(await page.locator('.bw-score').textContent(),/余箭 9/)
   }
   await down(x,y);await wait(575);await shot('draw')
   const score=await page.evaluate(()=>lens.score)
   await up()
   await page.waitForFunction(()=>document.querySelector('.bw-score b').innerText.startsWith('1 /'))
   await shot('hit')
   const sounds=await played()
   assert.ok(sounds.includes('chime1.wav'))
   assert.ok(sounds.some(k=>k.startsWith('blow')))
   const after=await page.evaluate(()=>lens.score)
   assert.ok(!after.error&&after.key===score.key&&after.position>=score.position)
   await wait(530);await bow('pause');await bow('sound')
   assert.equal(await page.evaluate(()=>lens.s.muted),true)
   const muted=(await played()).length
   await bow('close')
   if(touch)await page.touchscreen.tap(x,y)
   else await page.keyboard.press('Space')
   await page.waitForFunction(()=>document.querySelector('.bw-score b').innerText.startsWith('2 /'))
   assert.equal((await played()).length,muted)
   await wait(420);await bow('pause');await bow('sound');await bow('close')
   await down(x,y);await wait(370);await up()
   await page.waitForSelector('.bw-over:not([hidden])')
   assert.match(await page.locator('.bw-paper').textContent(),/三箭都落在靶心/)
   await shot('win')
   await bow('map');await bow('stage25');await wait(450)
   await down(x,viewport.height*.33);await wait(290);await shot('free');await up()
   await bow('map');await bow('stage23');await wait(380)
   await shot('guard')
   if(touch){
    await page.setViewportSize({width:740,height:360});await wait(220)
    await shot('landscape')
    await page.setViewportSize(viewport)
   }
   await bow('exit')
   await enter('archery',true)
   await press('[data-lesson="1"]')
   const c=page.locator('.cu-shoot canvas')
   for(const [i,q] of volleys(1,0).entries()){
    const box=await c.boundingBox(),pos=aimPoint(q,0)
    await down(box.x+box.width*pos.x/720,box.y+box.height*pos.y/440)
    await wait(180);if(!i)await shot('lesson')
    await up()
    if(!i){
     await wait(155);await shot('flight')
     await page.waitForFunction(()=>document.querySelector('.cu-readout b').textContent.startsWith('命中 1 /'))
    }else await page.waitForSelector('.cu-finale')
   }
   const lesson=await page.locator('.cu-finale').innerText()
   assert.match(lesson,/2 箭正中靶心/)
   await press('[data-cu=map]');await press('[data-cu=back]')
   await enter('mech')
   await press('[data-mech=start0]')
   await page.waitForFunction(()=>audioLog.played.some(k=>k.startsWith('motor')))
   await press('[data-mech=punch]');await wait(550)
   assert.deepEqual(errors,[])
   const result={label,viewport,archery:await page.evaluate(()=>lens.s.modes.archery),lesson,score,after,errors,...await page.evaluate(()=>audioLog)}
   writeFileSync(out+label+'.json',JSON.stringify(result,null,2))
   console.log(label,result.archery.bests[0],result.decoded.length,result.played)
  }catch(e){await shot('error');console.log(label,errors,await played());throw e}
  finally{await page.close()}
 }
}finally{await browser.close()}
