import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out='tmp/soundcheck/'
fs.mkdirSync(out,{recursive:true})
const v=JSON.parse(fs.readFileSync('package.json')).version
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
try{
 for(const phone of [false,true]){
  const page=await browser.newPage({offline:true,isMobile:phone,hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1440,height:880}})
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,350))})
  page.on('request',request=>{if(/^https?:/.test(request.url()))errors.push(request.url())})
  await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
   window.probes=[]
   AudioNode.prototype.connect=function(dest,...args){
    if(dest===this.context.destination&&this instanceof DynamicsCompressorNode&&!window.recorder){
     const stream=this.context.createMediaStreamDestination()
     connect.call(this,stream)
     const recorder=window.recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000})
     window.blocks=[]
     recorder.ondataavailable=e=>blocks.push(e.data)
    }
    return connect.call(this,dest,...args)
   }
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.duration>40&&this.loop){
     const b=this.buffer,rate=b.sampleRate,n=Math.round(this.loopStart*rate),k=Math.round(this.loopEnd*rate)
     let samples=0,rms=0,peak=0
     for(let i=0;i<b.numberOfChannels;i++){
      const a=b.getChannelData(i)
      if(a[n-1]!==a[k-1])throw Error('loop endpoints differ')
      for(let j=k-Math.floor(rate*.35);j<k;j++){
       samples++;rms+=a[j]**2;peak=Math.max(peak,Math.abs(a[j]))
      }
     }
     window.probes.push({duration:b.duration,channels:b.numberOfChannels,period:(k-n)/rate,offset:args[1],rms:Math.sqrt(rms/samples),peak})
    }
    return start.apply(this,args)
   }
  })
  const shot=name=>page.screenshot({path:out+name+(phone?'-phone':'')+'.jpg',quality:90})
  const press=sel=>phone?page.tap(sel):page.click(sel)
  const wait=key=>page.waitForFunction(k=>lens.score.key===k&&lens.score.next===k,key)
  await page.goto(pathToFileURL('dist/剑气长城-v'+v+'.html').href+'#qa')
  await page.waitForSelector('#start:enabled')
  await shot('title')
  await press('#salon-open')
  const started=await page.evaluate(()=>lens.s.modes.siege.elapsed)
  assert.equal(await page.locator('[data-track]').count(),7)
  for(const id of [0,7,9,8]){
   await press('[data-portrait="'+id+'"]')
   await page.locator('.sl-view img').evaluate(el=>el.decode())
   assert.ok(await page.locator('.sl-view img').evaluate(el=>el.naturalWidth>=600))
  }
  await press('.sl-expand')
  await page.keyboard.press('Escape')
  await press('[data-track="tide"]')
  await wait('tide')
  await page.waitForTimeout(550)
  await shot('salon')
  if(!phone){
   await page.evaluate(()=>window.recorder.start(200))
   for(const key of ['tide','sky','depth','moon','rush','army','doom','tide']){
    if(key!=='tide'||await page.evaluate(()=>lens.score.key!=='tide'))await press('[data-track="'+key+'"]')
    await wait(key)
    await page.waitForTimeout(2620)
   }
   const data=await page.evaluate(()=>new Promise(resolve=>{
    recorder.onstop=async()=>{
     const reader=new FileReader()
     reader.onload=()=>resolve(reader.result.split(',')[1])
     reader.readAsDataURL(new Blob(blocks))
    }
    recorder.stop()
   }))
   fs.writeFileSync(out+'audition.webm',Buffer.from(data,'base64'))
   const probes=await page.evaluate(()=>window.probes)
   console.log('Decoded in Chrome',probes.map(b=>[b.period,b.rms.toFixed(3),b.peak.toFixed(3),b.offset]))
   assert.equal(new Set(probes.map(b=>b.period)).size,7)
   assert.ok(probes.every(b=>b.channels===2&&b.rms>.012&&b.peak<1))
   assert.ok(probes.at(-1).offset>2)
  }
  await press('.sl-toggle');await wait('')
  await press('.sl-toggle');await wait('tide')
  for(const k of ['sky','rush','moon','army','depth'])await press('[data-track="'+k+'"]')
  await wait('depth')
  assert.equal(await page.evaluate(()=>lens.s.modes.siege.elapsed),started)
  assert.equal(await page.evaluate(()=>lens.s.started),false)
  if(phone){
   await press('[data-try]')
   await page.waitForSelector('[data-mr="region/8"][aria-pressed=true]')
   assert.equal(await page.evaluate(()=>lens.mode),'studio')
   await page.waitForTimeout(450)
   await shot('preview')
  }else{
   await press('[data-salon-close]')
   await wait('tide')
   await press('#start')
   await page.waitForFunction(()=>lens.mode==='world'&&!!lens.world)
   await page.click('#courthud [data-a="night"]');await wait('moon')
   await page.evaluate(()=>lens.enter('music'));await wait('')
   await page.evaluate(()=>lens.exit());await wait('moon')
   await page.evaluate(()=>lens.enter('sword'));await wait('army')
   await page.evaluate(()=>lens.exit());await wait('moon')
   await page.evaluate(()=>lens.rest('abyss'));await wait('doom')
   await page.evaluate(()=>lens.resume());await wait('moon')
   await page.evaluate(()=>lens.enter('show'));await wait('rush')
   await page.evaluate(()=>lens.exit());await wait('moon')
   await page.click('#courthud [data-a="sound"]')
   assert.equal(await page.evaluate(()=>lens.score.muted),true)
  }
  console.log(phone?'Touch':'Mouse','gallery, timing, player, scene and input passed')
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
