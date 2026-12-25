// Usage: node tests/beast-ui.mjs [game.html] [evidence directory]
// Chromeless contexts. The cave chest is opened via the normal UI. Only
// maple and dragon progress are seeded to keep this test independent of diving.
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {cache} from '../src/relics.js'
const file=process.argv[2]||'dist/沧澜书院.html',dir=process.argv[3]||'tmp/beast-ui'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 for(const [width,height] of [[320,568],[568,320],[1366,768]]){
  const touch=width<700,err=[]
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,locale:'zh-CN',hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(13500)
  p.on('pageerror',e=>err.push(e.stack?.slice(0,320)))
  p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,318))})
  const snap=async name=>{
   await p.waitForTimeout(120)
   await p.screenshot({path:dir+'/'+width+'-'+name+'.jpg',quality:92})
  }
  const hit=async(x,scope='#pilot')=>{
   const q=p.locator(scope+' [data-a="'+x+'"]').first()
   await (touch?q.tap():q.click())
  }
  const ride=async id=>{
   await hit('roam')
   await p.locator('.beastList').evaluate(n=>n.scrollIntoView({block:'center'}))
   if(id==='crane'||id==='dragon')await snap('menu-'+id)
   await hit('motion/'+id,'#sheet')
   await p.waitForFunction(id=>lens.world?.trek.mode===id,id)
   await p.waitForTimeout(450)
   await snap(id)
   const state=await p.evaluate(()=>{const w=lens.world;return {y:w.p.y,d:w.trek.cooldown}})
   if(touch)await hit('motion/pulse')
   else await p.keyboard.press('r')
   await p.waitForFunction(()=>lens.world.trek.cooldown>0)
   await p.waitForTimeout(410)
   await snap(id+'-pulse')
   return state
  }
  try{
   await p.goto(pathToFileURL(file).href+'#qa')
   await hit('start','#title')
   await p.waitForFunction(()=>window.lens?.world)
   const init=await ride('crane')
   assert.ok(await p.evaluate(()=>lens.world.p.y)>init.y+4)
   await hit('motion/land')
   await p.waitForFunction(()=>!lens.world.trek.air)
   await hit('roam')
   await hit('track/cave','#sheet')
   await p.waitForFunction(()=>!lens.modal)
   const cave=cache('cave')
   await p.evaluate(c=>lens.world.visit({...c,x:c.x+.83,z:c.z+1.26,view:.41}),cave)
   await hit('unseal')
   await p.waitForFunction(()=>lens.s.found['cache/cave'])
   await p.evaluate(()=>lens.back())
   await ride('qilin')
   assert.ok(await p.evaluate(()=>!!lens.world.trek.scent))
   await p.evaluate(()=>{lens.s.found['cache/maple']=true;lens.s.found['cache/dragon']=true;lens.world.go('sword',true)})
   await ride('pegasus')
   await ride('dragon')
   assert.ok(await p.evaluate(()=>!!lens.world.trek.gate))
   await p.waitForFunction(()=>lens.world.trek.cooldown===0)
   await hit('motion/pulse')
   assert.equal(await p.evaluate(()=>lens.world.trek.gate),null)
   assert.deepEqual(err,[])
   console.log(width+'x'+height,'ok')
  }catch(e){await snap('failure');console.log(width,err);throw e}
  finally{await p.close()}
 }
}finally{await b.close()}
