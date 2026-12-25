import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const apple=process.argv.includes('--webkit'),hand=process.argv.includes('--touch')
const dir='tmp/cloud/'+(apple?'webkit':'chrome')+(hand?'-m':'-d')
fs.mkdirSync(dir,{recursive:true})
const b=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await b.newPage({viewport:hand?{width:390,height:844}:{width:1440,height:880},reducedMotion:'reduce',hasTouch:hand,offline:true,locale:'zh-CN'})
p.setDefaultTimeout(15000)
const errors=[]
p.on('pageerror',e=>{console.log(e.stack.slice(0,300));errors.push(e.message)}).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,105))})
const press=(k,attr='a')=>p.locator('[data-'+attr+'="'+k+'"]:visible:not([inert] *)').first()[hand?'tap':'click']()
const line=k=>press(k,'verse')
const shot=async key=>{await p.waitForTimeout(334);await p.screenshot({path:dir+'/'+key+'.jpg',quality:96})}
const pose=()=>p.evaluate(()=>{let w=lens.world,{x,y,z,target,on}=w.p;return [lens.modal,x,y,z,on,target,w.trek.mode,w.trek.goal]})
try{
 await p.goto(pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled');await press('trips');await shot('roam')
 await press('verse');await shot('song')
 const box=p.getByRole('searchbox')
 await box.fill('千山鸟飞绝');await line('find')
 assert.equal(await p.locator('.vPage h3').textContent(),'江雪')
 await line('beat');await shot('tang');await line('beat')
 for(const key of ['source','lineQuiz']){
  await line(key)
  const choice=p.locator('.vTrial button')
  for(let i=0;i<3&&await choice.count();i++)await choice.nth(i).click()
 }
 assert.equal(await p.evaluate(()=>lens.s.modes.verse.v3),3)
 await box.fill('但願人長久');await line('find')
 assert.equal(await p.locator('.vPage h3').textContent(),'水调歌头·明月几时有')
 await press('back');await press('roam')
 if(hand)await press('hop/cloud')
 else{
  await press('walk/cloud')
  await p.waitForFunction(()=>lens.world.trek.goal==='region')
  await p.waitForFunction(()=>!lens.world.trek.air,null,{timeout:49000})
 }
 await p.waitForSelector('[data-a="walk/observatory"]');console.log('gate',await pose())
 await shot('landing')
 await press('walk/observatory')
 await p.waitForFunction(()=>!lens.world.p.way.length,null,{timeout:17000})
 console.log('observatory',await pose());await shot('orb')
 await press('observatory');await shot('rings')
 for(const [i,n] of [[0,2],[1,-3],[2,-1]])for(let j=0;j<Math.abs(n);j++)await press(i+'/'+Math.sign(n),'rotate')
 await shot('earned')
 assert.ok(await p.evaluate(()=>!!lens.s.found['achievement/dimension']&&!lens.s.dimension))
 await press('dimension');assert.ok(await p.evaluate(()=>lens.s.dimension))
 await p.keyboard.down('w');await p.waitForTimeout(870);await p.keyboard.up('w')
 await press('roam');await press('dimension')
 assert.equal(await p.evaluate(()=>lens.s.dimension),false)
 await p.reload();await p.click('#start:enabled')
 await p.waitForFunction(()=>lens.world?.p.y>68)
 assert.ok(await p.evaluate(()=>lens.s.found['achievement/dimension']&&lens.s.modes.verse.v3===3))
 assert.deepEqual(errors,[])
 console.log(dir,'PASS')
}catch(e){
 console.log(errors,await pose());await shot('error');throw e
}finally{await b.close()}
