import {chromium} from 'playwright'
import fs from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
const tag=process.argv[2]||'soar',minutes=Number(process.argv[3]||.4)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const file='tmp/'+tag+'.jsonl',start=Date.now()
const log=(kind,obj={})=>fs.appendFileSync(file,JSON.stringify({t:new Date().toISOString(),elapsed:Math.round((Date.now()-start)*.001),kind,...obj})+'\n')
fs.writeFileSync(file,'')
try{
 const p=await browser.newPage({viewport:{width:1260,height:756}})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>log('exception',{text:e.stack?.slice(0,270)}))
 p.on('console',m=>{if(m.type()==='error')log('error',{text:m.text().slice(0,160)})})
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.click('#start')
 const click=k=>p.click('[data-sky="'+k+'"]')
 const shot=n=>p.screenshot({path:'tmp/'+tag+'-'+n+'.jpg',quality:89})
 let round=0
 while(Date.now()-start<minutes*60000||round===0){
  const [width,height]=[[1260,756],[390,844],[852,393],[960,720]][round%4]
  await p.setViewportSize({width,height})
  await p.keyboard.press('m')
  await p.click('[data-a="direct/tower"]')
  await p.click('[data-a=sky]')
  await wait(380)
  if(round<4)await shot('menu'+round)
  let id=(round+Math.floor(round/4))%4
  await click('track'+id)
  const skill=process.env.PILOT!==undefined?+process.env.PILOT:Math.floor(round/4)%4
  let held='',last=0,down=false,began=Date.now(),gap=0,n=0
  while(true){
   const r=await p.evaluate(()=>{
    const g=lens.world.sky.g,t=document.querySelector('.skyNeedle b'),i=document.querySelector('.skyNeedle i')
    if(g.done)return {finished:true,hits:g.hits,chain:g.best,len:g.len,points:g.points,perfect:g.perfect}
    const x=(parseFloat(t.style.left)-50)/5.33,y=(parseFloat(t.style.top)-50)/7.41
    return {n:g.passed,x,y,dx:parseFloat(t.style.left)-parseFloat(i.style.left),dy:parseFloat(t.style.top)-parseFloat(i.style.top),time:g.time}
   })
   if(!r.finished&&!Number.isFinite(r.x)){await wait(50);if(Date.now()-began>102000)throw Error('no indicator');continue}
   if(r.finished){log('result',{round,id,width,skill,...r});break}
   if(Date.now()-began>102000)throw Error('too slow '+JSON.stringify(r))
   const player=skill===0||skill===1?'mouse':skill===2?'keyboard':'passive'
   if(player==='mouse'){
    const x=width*.5+(r.x+(skill?Math.sin(r.time*.42)*2.6:0))*Math.min(width*.39,height*.57)/7.3,y=height*.52+(r.y+(skill?Math.cos(r.time*.76)*1.9:0))*height*.33/5.2
    await p.mouse.move(x,y)
    if(!down){await p.mouse.down();down=true}
   }
   if(player==='keyboard'){
    let keys=(r.dx<-4?'a':r.dx>4?'d':'')+(r.dy<-5?'w':r.dy>5?'s':'')
    for(let k of held)if(!keys.includes(k))await p.keyboard.up(k)
    for(let k of keys)if(!held.includes(k))await p.keyboard.down(k)
    held=keys
   }
   if(r.n!==last){
    log('gate',{round,id,width,...r});last=r.n
    if(round<4&&[1,3,9].includes(last))await shot('r'+round+'door'+r.n)
    if(last===5&&round%2===0){
     await p.mouse.up();down=false;for(let k of held)await p.keyboard.up(k);held=''
     await p.keyboard.press('Escape');await wait(510)
     await click('fly')
    }
   }
   await wait(skill===1?371:skill===3?720:150)
  }
  await p.mouse.up()
  for(let k of held)await p.keyboard.up(k)
  if(round<4)await shot('end'+round)
  if(await p.locator('[data-sky=save]').count()&&round<7){
   await click('song');await wait(2300)
   await click('save')
  }
  await click('back')
  await p.click('[data-a=resume]')
  await p.keyboard.press('m')
  if(round%2===0){
   await p.click('[data-a="direct/show"]');await wait(1700)
   log('festival',{song:await p.locator('.wh-choose').innerText()})
   await p.keyboard.press('Escape')
  }else{
   await p.click('[data-a="direct/music"]');await wait(1600)
   await p.evaluate(()=>lens.exit())
  }
  await wait(330)
  if(round%3===1)await p.click('#courthud [data-a=night]')
  log('stats',{round,...await p.evaluate(()=>({heap:Math.round(performance.memory?.usedJSHeapSize/1e6),...lens.world.renderer.info.memory,rank:lens.mastery().rank,songs:lens.s.modes.music?.saved?.length}))})
  round++
 }
 await p.reload()
 log('restored',await p.evaluate(()=>({count:lens.s.air?.count,bests:lens.s.air?.bests,songs:lens.s.modes.music?.saved?.map(a=>a.name)})))
}finally{log('ended');await browser.close()}
