import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:800},hasTouch:true,offline:true})
 p.setDefaultTimeout(11000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const sel=a=>p.locator('[data-a="'+a+'"]:visible:not([inert] *)').first()
 const tap=a=>sel(a).tap()
 const data=()=>p.evaluate(()=>lens.s.modes.sword?.silk)
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await p.evaluate(()=>{lens.s.started=true;lens.s.muted=true;lens.start()})
 await tap('roam');await tap('silk')
 await p.locator('[data-weave="4"]').tap()
 assert.equal(await p.locator('[data-a="motion/sword"]').count(),0)
 assert.equal(await data(),undefined)
 await tap('back')
 // Simulate a previously awarded seal. tests/journeys.mjs covers the actual exam.
 await p.evaluate(()=>{lens.s.modes.sword={qualified:true}})
 await tap('roam');await tap('silk')
 await p.locator('[data-weave="2"]').tap()
 await p.locator('[data-ink="#bb88ff"]').tap()
 await p.locator('[data-silk=length]').fill('13.5')
 await p.locator('[data-silk=opacity]').fill('63')
 assert.deepEqual(await data(),{style:2,length:13.5,opacity:63,color:'#bb88ff',enabled:true})
 await tap('motion/sword')
 await p.waitForFunction(()=>lens.world.trek.mode==='sword')
 for(const [width,height] of [[390,844],[320,568],[568,320],[1366,768]]){
  await p.setViewportSize({width,height})
  await tap('silk')
  assert.equal(await p.locator('[data-weave="2"]').getAttribute('aria-pressed'),'true')
  const overflow=await p.locator('.silk .sheet-scroll').evaluate(el=>el.scrollWidth-el.clientWidth)
  assert(overflow<=1)
  await p.locator('.silkFooter [data-a=back]').tap()
  assert.equal(await p.evaluate(()=>lens.world.trek.mode),'sword')
 }
 await tap('silk')
 await p.locator('[data-switch]').tap()
 await tap('back')
 assert.equal((await data()).enabled,false)
 await p.reload();await p.waitForSelector('#start:enabled')
 assert.deepEqual(await data(),{style:2,length:13.5,opacity:63,color:'#bb88ff',enabled:false})
 assert.deepEqual(errors,[])
 console.log('御剑尾迹 · 剑印门槛、试色、四种尺寸、空中调节、关闭与刷新恢复通过')
}finally{await b.close()}
