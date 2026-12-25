// UI-only inputs after seeding one old, unregistered save. QA access observes
// game state and exports the actual 3-D blockers to the routing audit.
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {dist,lookup,school} from '../src/atlas.js'
import {fresh} from '../src/memory.js'
const apple=process.argv.includes('--webkit'),base='tmp/octave/'+(apple?'webkit':'chrome')
mkdirSync(base,{recursive:true})
const engine=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await engine.newPage({viewport:{width:1366,height:830},reducedMotion:'reduce',locale:'zh-CN',offline:true})
p.setDefaultTimeout(18000)
const tap=key=>p.locator('button[data-a="'+key+'"]:visible:not([inert] *)').first().click()
const local=k=>p.locator('[data-local="'+k+'"]').click()
const html=pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa'
const shot=async name=>{await p.waitForTimeout(430);await p.screenshot({path:base+'/'+name+'.jpg',quality:94})}
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,280))})
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
try{
 await p.goto(html)
 await p.waitForSelector('#start:enabled')
 const old=fresh()
 // This profile had already won eight distinct major chapters before the reveal update.
 old.modes.shu={curriculum:Object.fromEntries(Array.from({length:8},(_,i)=>[i+1,{stars:1,runs:1}]))}
 old.started=true;old.last={x:25,z:2,y:3.455,yaw:0,pitch:-.21,zoom:6,view:0}
 old.found['cache/maple']={title:'赤枫木',id:'world'}
 await p.evaluate(save=>localStorage.setItem('canglan-v2',JSON.stringify(save)),old)
 await p.reload()
 await p.click('#start:enabled')
 await p.waitForFunction(()=>!!lens.world)
 assert.ok(await p.evaluate(()=>lens.s.found['cache/maple']))
 assert.ok(dist(lookup.music,await p.evaluate(()=>lens.world.p))<.1)
 const mesh=JSON.stringify(await p.evaluate(()=>lens.world.block))
 writeFileSync(base+'/block.json',mesh)
 if(!apple)writeFileSync('tmp/block.json',mesh)
 console.log('旧听潮阁与已有藏品已迁移')
 await tap('chart');await shot('map');await tap('meridian')
 await p.waitForSelector('[data-a=octave]')
 await shot('plaza')
 await tap('octave');await p.waitForTimeout(750)
 const pt=await p.evaluate(()=>lens.world.projection(4.78,3.43,0))
 await p.mouse.click(pt.x,pt.y)
 await p.waitForFunction(()=>lens.world.p.target==='archery')
 await tap('stop')
 await tap('chart');await tap('pin/jie')
 await p.locator('.chartFocus [data-a="direct/jie"]').click()
 for(const steps of [7,10,5]){
  for(let i=0;i<steps;i++)await local('step')
  await local('catch')
 }
 await p.waitForFunction(()=>!!lens.s.found['garden/jie'])
 await tap('direct/he')
 await p.locator('[data-bell="0"]').click()
 await p.locator('[data-bell="2"]').click()
 await p.waitForFunction(()=>!!lens.s.found['garden/he'])
 await tap('back')
 console.log('实体卦盘点选循路，艮、兑两处小游戏通关')
 for(const a of school){
  await tap('learn')
  if(a.id==='li')await shot('learn')
  await tap('chapters/'+a.id)
  assert.equal(await p.locator('[data-lesson]').count(),10)
  await p.locator('[data-lesson="10"]').click()
  await p.waitForSelector('.cu-field')
  await p.locator('[data-cu=back]').click()
  await p.locator('[data-cu=back]').click()
  await p.waitForFunction(()=>lens.mode==='world')
  await p.waitForSelector('#wayfinding [data-a="chapters/'+a.id+'"]')
  assert.ok(dist(a,await p.evaluate(()=>lens.world.p))<.1)
 }
 console.log('六门十关总览、末关、返回世界与原地双入口通过')
 await p.setViewportSize({width:375,height:729})
 await tap('chart')
 await shot('map-narrow')
 await tap('pin/forge');await p.locator('.chartFocus [data-a="hop/forge"]').click()
 await p.keyboard.down('d')
 try {await p.waitForSelector('[data-a="unseal"]')}finally{await p.keyboard.up('d')}
 await tap('unseal')
 await p.waitForSelector('.vaultScene')
 await p.locator('[data-vault=inside]').click()
 await shot('chest')
 await tap('discover');await tap('treasury/ember')
 assert.equal(await p.locator('.vaultNotes h2').innerText(),'地心火种')
 await tap('track/ember')
 assert.equal(await p.evaluate(()=>lens.s.journal.filter(a=>a.title.includes('地心火种')).length),1)
 await tap('discover');await tap('palace')
 await p.waitForFunction(()=>lens.world.submerged)
 await tap('discover');await tap('motion/pegasus')
 await p.waitForFunction(()=>!lens.world.submerged&&lens.world.trek.mode==='pegasus')
 await tap('motion/pulse')
 await p.waitForFunction(()=>lens.world.trek.cooldown>0)
 await p.reload();await p.click('#start:enabled')
 await p.waitForFunction(()=>!!lens.world)
 for(const key of ['garden/jie','garden/he','cache/maple','cache/ember'])assert.ok(await p.evaluate(k=>lens.s.found[k],key),key)
 assert.equal(await p.evaluate(()=>lens.s.last.map),3)
 assert.deepEqual(errors,[])
 console.log('窄屏开匣、切箱内、重看不重复领奖，龙宫切天马、发动技能、刷新恢复通过')
}catch(error){
 console.log(errors)
 await shot('error')
 throw error
}finally{await engine.close()}
