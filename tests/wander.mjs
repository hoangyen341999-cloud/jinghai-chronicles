// Real-time travel on a clean, local Chrome profile. No OS input and no clock mocking.
import {chromium} from 'playwright'
import {appendFileSync,writeFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {field,origin,center,dist} from '../src/atlas.js'
const label=process.argv[2]||'roam'
const count=Number(process.argv[3]||3),minutes=Number(process.argv[4]||12)
const logfile='tmp/'+label+'.jsonl'
const then=Date.now()
const note=(type,p={})=>appendFileSync(logfile,JSON.stringify({when:new Date().toISOString(),at:Math.round((Date.now()-then)/1000),type,...p})+'\n')
writeFileSync(logfile,'')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const viewport={width:Number(process.env.WIDTH)||1120,height:Number(process.env.HEIGHT)||708}
const deviceScaleFactor=Number(process.env.DPR)||1
const page=await browser.newPage({viewport,deviceScaleFactor})
page.setDefaultTimeout(17000)
page.on('console',m=>{if(m.type()==='error')note('error',{msg:m.text().slice(0,200)})}).on('pageerror',e=>note('error',{msg:e.message.slice(0,200)})).on('crash',()=>note('crash'))
const path=new URL('../dist/沧澜书院.html#qa',import.meta.url)
await page.goto(path.href)
await page.waitForSelector('#start:enabled')
await page.locator('[data-a=sound]').first().click()
let t=Date.now()
await page.click('#start')
await page.waitForFunction(()=>lens.world?.renderer.info.render.calls>0)
note('launch',{viewport,deviceScaleFactor,elapsed:Date.now()-t,gpu:await page.evaluate(()=>{
 const gl=lens.world.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
})})
await page.evaluate(()=>{
 let last=performance.now()
 window._fps=[]
 function frame(now){if(now>last)_fps.push(now-last);last=now;requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
})
const targets=[{id:'plaza',...center},...field,{...origin,id:'gate'}]
let metrics=()=>page.evaluate(()=>{
 const world=lens.world,info=world.renderer.info,frame=window._fps.splice(0)
 const ms=frame.reduce((a,b)=>a+b,0)||1
 frame.sort((a,b)=>a-b)
 return {width:world.renderer.domElement.width,height:world.renderer.domElement.height,fps:+(frame.length*1000/ms).toFixed(2),frames:frame.length,slow:frame.filter(x=>x>67).length,p90:Math.round(frame[Math.floor(frame.length*.90)]||0),max:Math.round(frame.at(-1)||0),mb:Math.round(performance.memory?.usedJSHeapSize/1e6),...info.memory,objects:info.render.calls,tri:info.render.triangles,programs:info.programs.length,rank:lens.mastery().rank,found:Object.keys(lens.s.found).length}
})
for(let k=0;k<count;k++){
 let order=(process.env.QUALITY||'auto,lite,high').split(',')
 let quality=order[k%order.length]
 let began=Date.now()
 await page.click('#courthud [data-a=prefs]')
 await page.click('[data-a="quality/'+quality+'"]')
 await page.keyboard.press('Escape')
 note('stage',{quality})
 let iter=0
 for(;Date.now()-began<minutes*60000;iter++){
  const goal=targets[(iter*7+k*3)%targets.length]
  let start=Date.now()
  if(iter%6===5)await page.click('#courthud [data-a=night]')
  if(iter%8===6)await page.mouse.wheel(0,iter%16===6?130:-130)
  if(iter%9===7){
   await page.keyboard.down('e');await delay(720);await page.keyboard.up('e')
  }
  await page.evaluate(v=>lens.go(v,false),goal.id)
  if(iter%5===2){await page.keyboard.press('Space');await delay(245);await page.keyboard.press('Space');await delay(168);await page.keyboard.press('Space')}
  if(iter%7===1)await page.click('#stepbar [data-a=boost]')
  try{
   await page.waitForFunction(()=>!lens.world.p.way.length,null,{timeout:55000,polling:580})
   await delay(430)
   let pos=await page.evaluate(()=>({x:lens.world.p.x,z:lens.world.p.z,tag:document.querySelector('#wayfinding').innerText.slice(0,20)}))
   let d=+dist(goal,pos).toFixed(2)
   note('travel',{quality,iter,goal:goal.id,d,ok:d<2,tag:pos.tag,time:Date.now()-start,...await metrics()})
  }catch(err){
   note('miss',{quality,goal:goal.id,msg:err.message.slice(0,135)})
   await page.evaluate(v=>lens.go(v,true),goal.id)
  }
  if(iter%8===3){
   await page.keyboard.press('m')
   await page.click('#sheet [data-a=learn]');await delay(600)
   await page.click('#sheet [data-a=notes]');await delay(600)
   await page.keyboard.press('Escape')
  }
  if(iter%10===2){
   await page.evaluate(()=>lens.enter('tower'));await delay(9300)
   await page.keyboard.press('Escape')
  }
  if(iter%11===9){
   await page.evaluate(()=>lens.enter('rest'));await delay(11500)
   await page.keyboard.press('Escape')
  }
  if(iter%7===4){
   let id=['li','math','shu','archery','show','music','ward'][Math.floor(iter/7)%7]
   await page.evaluate(id=>lens.enter(id),id)
   await delay(4300)
   await page.evaluate(()=>lens.exit())
   note('return',{id})
  }
  if(iter<8||iter%9===0)await page.screenshot({path:'tmp/'+label+'-'+quality+'-'+iter+'.jpg',quality:79})
  await delay(3300)
 }
 note('finishStage',{quality,iter,elapsed:Date.now()-began})
}
const snap=await page.evaluate(()=>({rank:lens.mastery().rank,found:Object.keys(lens.s.found).length,last:lens.s.last}))
await page.reload()
await page.waitForSelector('#start:enabled')
note('restore',{before:snap,after:await page.evaluate(()=>({rank:lens.mastery().rank,found:Object.keys(lens.s.found).length,last:lens.s.last}))})
}finally{note('exit');await browser.close()}
