// Start the local launch service first. This test only uses temporary browser contexts.
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {mkdirSync} from 'node:fs'
import {caches,suggest,recipes} from '../src/relics.js'
const base=process.env.GAME_URL||'http://127.0.0.1:4265/'
const apple=process.argv.includes('--webkit')
const out=apple?'tmp/lanterns/apple/':'tmp/lanterns/';mkdirSync(out,{recursive:true})
const b=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
async function setup(name){
 const p=await b.newPage({viewport:{width:1280,height:800}})
 p.setDefaultTimeout(22000)
 p.on('pageerror',e=>{errors.push(String(e));console.log(e.stack?.slice(0,410))})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,350))}})
 await p.goto(base+'#qa')
 await p.waitForSelector('#start:enabled')
 const tap=async key=>p.locator('button[data-a="'+key+'"]:visible').first().click()
 const snap=async key=>{await p.waitForTimeout(380);await p.screenshot({path:out+key+'.jpg',quality:90})}
 const register=async name=>{await p.fill('#enrollName',name);await p.click('[data-form=sign]')}
 await p.evaluate(()=>{lens.s.muted=true;lens.s.started=true;lens.save()})
 await tap('party');await register(name)
 await p.waitForFunction(n=>lens.player.name===n,name)
 assert.equal(await p.evaluate(()=>lens.player.name),name)
 return {p,tap,snap,register}
}
try{
 const {p,tap,snap,register}=await setup('青萍')
 await snap('register');await tap('host')
 await p.waitForSelector('.roomCode')
 const code=await p.evaluate(()=>lens.party.id)
 assert.match(code,/^[A-Z2-9]{6}$/)
 console.log('创建队伍，原进度保留')
 const other=await setup('望舒')
 await other.p.fill('#joinCode',code)
 await other.p.click('[data-form=join]')
 await p.waitForSelector('.crew .shipmate')
 await other.p.waitForSelector('.crew .shipmate')
 await snap('team');await other.tap('salute')
 await p.waitForFunction(()=>lens.party.members[0]?.wave)
 await p.locator('.crew button').first().click()
 await snap('friends')
 console.log('两独立玩家入房、招手、会合')
 await tap('party');await tap('hop/forge')
 await other.tap('party');await other.tap('hop/forge')
 await Promise.all([p,other.p].map(q=>q.waitForFunction(()=>!!lens.s.found['party/forge'])))
 await tap('roam');await tap('motion/crane')
 await other.p.waitForFunction(()=>lens.party.members.some(m=>m.mode==='crane'))
 await other.p.evaluate(()=>{
  const m=lens.party.members[0]
  lens.world.visit({x:m.x+4.2,z:m.z+7,view:.54})
 })
 await other.tap('roam');await other.tap('motion/wing')
 await other.p.keyboard.down('Space')
 try{await other.p.waitForFunction(()=>lens.world.p.y>=lens.party.members[0].y-1.25)}finally{await other.p.keyboard.up('Space')}
 await other.tap('observe')
 await other.p.waitForTimeout(1200)
 await other.p.evaluate(()=>{
  const m=lens.party.members[0],p=lens.world.p
  p.pitch=Math.atan2(m.y-p.y+.2,Math.hypot(p.x-m.x,p.z-m.z));p.view=Math.atan2(p.x-m.x,p.z-m.z)
 })
 await other.snap('winged-friend')
 await other.tap('observe')
 await tap('motion/land')
 await p.waitForFunction(()=>!lens.world.trek.air)
 await other.p.waitForFunction(()=>lens.party.members.some(m=>m.mode==='walk'))
 console.log('同游看见队友骑鹤及落地')
 await other.tap('party');await other.tap('depart')
 await p.waitForFunction(()=>lens.party.members.length===0)
 await other.p.close()
 await tap('party');await tap('depart')
 await tap('back');await tap('discover');await snap('discover');await tap('track/ember')
 await snap('ember-hint')
 // Travel the final metres to the first chest with normal controls.
 await p.keyboard.down('d');await p.waitForSelector('[data-a=unseal]');await p.keyboard.up('d')
 await snap('ember');await p.keyboard.press('f')
 await p.waitForFunction(()=>!!lens.s.found['cache/ember'])
 await p.waitForSelector('.vaultScene');await snap('ember-open');await tap('back')
 await tap('forge');await snap('kiln');await tap('smelt/lamp');await snap('heat')
 await tap('strike/0');await tap('undoBlow');await tap('inspire')
 await tap('strike/0');await tap('strike/0');await tap('quench')
 await tap('back')
 console.log('双星共铸、离队、寻宝、开匣与炼器')
 for(const c of caches.filter(c=>c.id!=='ember')){
  if(c.sub){
   if(!await p.evaluate(()=>lens.world.submerged)){await tap('roam');await tap('palace');await snap('palace')}
   await p.evaluate(id=>lens.world.palace(id),c.id)
  }else await p.evaluate(c=>lens.world.visit({...c,x:c.x-.86,z:c.z+2.34,view:.13,zoom:4.36,pitch:-.34}),c)
  await p.waitForSelector('[data-a=unseal]')
  await snap('find-'+c.id)
  await tap('unseal')
  assert.equal(await p.evaluate(id=>!!lens.s.found['cache/'+id],c.id),true)
  assert.equal(await p.locator('.vaultNotes h2').textContent(),c.loot)
  await tap('back');await p.waitForFunction(()=>!lens.quest.byHand())
 }
 await tap('palace/bell');await tap('observe')
 await tap('discover');await tap('forge')
 for(const r of recipes.slice(1)){
  await tap('smelt/'+r.id)
  for(const step of suggest(r))await tap('strike/'+step)
  await tap('quench')
 }
 console.log('九个宝匣与四件灵器入档')
 await tap('back');await tap('discover');await tap('direct/show')
 const concert=()=>p.evaluate(()=>JSON.stringify(lens.s.show.score))
 const prev=await concert()
 await tap('encore');await p.waitForTimeout(1300);await snap('encore')
 await tap('encore');assert.equal(await concert(),prev)
 await tap('return');await tap('roam');await tap('stable');await tap('hop/horse');await tap('stable');await snap('stalls');await tap('steed/1');await snap('rider')
 assert.equal(await p.evaluate(()=>lens.world.trek.mode),'horse')
 await p.reload();await p.waitForSelector('#start:enabled')
 const state=()=>p.evaluate(()=>[lens.player.name,lens.s.steed||0,Object.keys(lens.s.found).filter(k=>k.startsWith('cache/')||k.startsWith('forge/')).length])
 assert.deepEqual(await state(),['青萍',1,13])
 await tap('party');await p.click('details summary');await register('风起')
 await p.waitForFunction(()=>window.lens?.player.name==='风起')
 assert.deepEqual(await state(),['风起',0,0])
 await tap('party');await tap('switch/lingxiao-v5')
 await p.waitForFunction(()=>window.lens?.player.name==='青萍')
 assert.deepEqual(await state(),['青萍',1,13])
 assert.deepEqual(errors,[])
 console.log('刷新恢复、独立玩家与切回旧档，浏览器无报错')
}finally{await b.close()}
