import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright'
fs.mkdirSync('tmp',{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 const loc=k=>p.locator('[data-a="'+k+'"]:visible').first(),click=k=>loc(k).click()
 const letter=k=>p.locator('[data-letter="'+k+'"]')
 const shot=k=>p.screenshot({animations:'disabled',path:'tmp/seminar-'+k+'.jpg',quality:94})
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await click('start');await p.waitForSelector('.sweeping');await click('stop')
 await p.keyboard.press('j');await click('academy');await shot('hub')
 const answers=[[0,1,2,3],[0,1,2,3,4],[0,0,1,1,0,2,1,0],[0,2,1,4,3],null,null,[-1,1,1,-1,0,-1],['C','D','F'],null,Array(8).fill('practice'),[4,14],[3,6,10]]
 for(let n=0;n<12;n++){
  await click('academy/'+n);await shot(n)
  if(n===0)await letter(2).click()
  if(n===3){await letter('demo').click();await p.waitForTimeout(2700)}
  if(n===7)for(const key of ['B','D','F'])await letter(key).click()
  if(n===8){
   const r=await p.locator('.imitate').boundingBox()
   for(const path of [[[100,26],[100,154]],[[40,72],[40,158],[162,152]],[[162,67],[162,165]]]){
    for(const [i,[x,y]] of path.entries()){
     await p.mouse.move(r.x+x*r.width/200,r.y+y*r.height/200,{steps:i?10:1})
     if(!i)await p.mouse.down()
    }
    await p.mouse.up()
   }
  }else if(n===4||n===5){
   await letter('shot').hover()
   for(let i=0;i<3;i++){
    if(n===4)await p.mouse.down()
    await p.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('.aimbar u').style.left)-parseFloat(document.querySelector('.aimbar i').style.left))<3)
    if(n===4)await p.mouse.up()
    else await p.evaluate(()=>document.querySelector('[data-letter=shot]').click())
   }
  }else for(const key of answers[n])await letter(key).click()
  const result=await p.locator('.lessonAnswer').innerText()
  console.log(n,result.slice(0,19))
  assert.ok(result.includes('阅历'),result)
  if(n===8||n===11)await shot(n+'-win')
  await click('academy')
 }
 await shot('complete')
 const download=p.waitForEvent('download')
 await p.locator('.saveLeaf').click()
 await (await download).saveAs('tmp/seminar-card.png')
 assert.ok(fs.statSync('tmp/seminar-card.png').size>200000)
 assert.equal(await p.evaluate(()=>lens.s.modes.scriptSeals[8].length),3)
 assert.equal(await p.evaluate(()=>lens.s.modes.scriptSeals[9]),undefined)
 await p.reload();await click('start');await p.waitForFunction(()=>lens.mode==='world'&&lens.world)
 await p.evaluate(()=>lens.open('academy'))
 assert.equal(await p.locator('.seminarLine i').count(),12)
 assert.equal(await p.evaluate(()=>lens.mastery().touched),6)
 for(const [width,height] of [[390,844],[320,568],[820,410]]){
  await p.setViewportSize({width,height})
  for(let n=-1;n<12;n++){
   await p.evaluate(n=>lens.open('academy',n<0?undefined:String(n)),n)
   const diff=await p.locator('.sheet-scroll').evaluate(el=>el.scrollWidth-el.clientWidth)
   if(diff>1)errors.push({width,n,diff})
   if([-1,3,8,10].includes(n))await shot(width+'-'+n)
  }
 }
 assert.deepEqual(errors,[])
 console.log('唐宋游学 · 十二课、阅历、存档、三种横竖屏核验通过')
}finally{await b.close()}
