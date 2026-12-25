// Reproducible offline captures. Control time and the normal input events only.
// Pass --portraits or --combat for partial retakes. No save or enemy health edits.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const file=process.argv.slice(2).find(x=>!x.startsWith('--'))||'dist/沧澜书院.html'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const base='tmp/asc/film/'
fs.mkdirSync(base,{recursive:true});fs.mkdirSync('gallery',{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true,deviceScaleFactor:1})
 const errors=[],clock=p.clock
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,175))})
 const cdp=await p.context().newCDPSession(p)
 const now=Date.now()
 await clock.install({time:new Date(now)});await clock.pauseAt(new Date(now+521))
 await p.goto(pathToFileURL(file).href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:70})
 await p.evaluate(()=>{Object.assign(lens.s,{quality:'high',muted:true,guide:false,started:true,costume:'han',bareCape:true})})
 await p.addStyleTag({content:`#callout{display:none!important}#voyager{animation:none!important}.azCave.movie .azPanel{visibility:hidden}.azCave.movie:before{background:linear-gradient(0deg,#100d1a55,transparent 20%)}
 #title *{animation-duration:.01s!important}`})
 const status=()=>p.evaluate(()=>lens.course)
 const press=(x,k='abyss')=>p.evaluate(([x,k])=>{
  const a=document.querySelector('[data-'+k+'="'+x+'"]')
  if(!a||a.disabled)throw Error('Missing '+x)
  a.click()
 },[x,k])
 const face=x=>press(x,'mr')
 const advance=ms=>clock.fastForward(ms)
 const img=async()=>Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})).data,'base64')
 const store=(frame,data)=>fs.writeFileSync(base+String(frame).padStart(4,'0')+'.jpg',data)
 const wait=async(n)=>{for(let j=0;j<n;j++)await advance(80)}
 const movie=v=>p.evaluate(v=>document.querySelector('.azCave').classList.toggle('movie',v),v)
 const snap=async(name)=>fs.writeFileSync('gallery/'+name+'.jpg',await img())
 const group=async(start,end,step=()=>{})=>{
  for(let j=start;j<end;j++){
   await step(j-start)
   await advance(j%3===0?41:42)
   store(j,await img())
  }
  console.log('Saved',start,end)
 }
 if(!process.argv.includes('--combat')){
  await wait(3)
  await group(0,48)
  await press('mirror','a');await wait(12)
  assert.equal((await status()).portraits,6)
  await snap('照影台')
  await group(48,120,async j=>{
   if(j===17)await face('preset/2')
   if(j===38)await face('preset/3')
   if(j===55)await face('preset/5')
  })
  await face('tab/2')
  await group(120,186,async j=>{
   if(j===0)await face('lens/0')
   if(j===20)await face('pick/iris/3')
   if(j>19&&j<52)await p.evaluate(j=>{
    const f=document.querySelector('input[type=range][data-face=eyeHeight]')
    f.value=29+(1-Math.cos(Math.PI*(j-20)/31))*20
    f.dispatchEvent(new Event(j===51?'change':'input',{bubbles:true}))
   },j)
   if(j===53)await snap('眉眼微调')
  })
  await face('tab/0');await face('preset/1');await face('tab/5')
  await group(186,264,async j=>{
   if(j===4)await face('pick/mark/3')
   if(j===18)await face('pick/ink/2')
   if(j===28)await face('angle/1')
   if(j===45){await face('light/1');await face('pose')}
   if(j===56)await face('angle/0')
   if(j===75)await snap('妆容照影')
  })
  await face('save')
  await wait(2)
  assert.equal(await p.evaluate(()=>lens.idle),'')
 }
 if(!process.argv.includes('--portraits')){
  if(await p.evaluate(()=>lens.mode==='title'))await press('abyss','a')
  else await p.evaluate(()=>{lens.open('roam');document.querySelector('#sheet [data-a=abyss]').click()})
  await wait(4)
  await snap('镇妖试炼')
  await group(264,312,async j=>{
   if(j===16)await press('master')
   if(j===31)await press('sky')
  })
  await movie(true)
  for(const i of [0,1,2,3]){
   await press('pick/'+i);await wait(3)
   await snap(['烬麟','玄霜螭','雷翎鸾','蚀月魇'][i])
   await group(312+i*30,342+i*30)
  }
  await movie(false)
  for(const [j,i] of [[0,3],[1,2]]){
   await press('pick/'+i);await press('hard');await press('start')
   await p.keyboard.down('j');await wait(12)
   await group(432+60*j,492+60*j,async k=>{
    if(!k){await p.keyboard.down('w');await p.keyboard.down('d')}
    if(k===9)await p.keyboard.up('w')
    if(k===14){await p.keyboard.up('d');await p.keyboard.down('a')}
    if(k===32){await p.keyboard.up('a');await p.keyboard.down('d')}
    if(k===40)await p.keyboard.press('Space')
    if(k===47)await p.keyboard.up('d')
   })
   await p.keyboard.up('j');await press('pause');await press('menu')
  }
  await press('pick/1');await press('normal');await press('start')
  await p.keyboard.down('j')
  const tail=[]
  let g=await status()
  for(let i=0;g.page==='play'&&i<800;i++){
   if(g.chi===100)await p.keyboard.press('q')
   const h=g.hazard
   if(h&&!h.resolved){
    const fire=h.kind==='ice'?h.wind+(7.7-Math.hypot(g.x,g.z)-.44)/6.05:h.wind
    if(h.age>fire-.14&&!g.reload)await p.keyboard.press('Space')
   }
   const near=g.enemy<276
   await advance(near?(i%3?42:41):116)
   g=await status()
   if(near&&g.page==='play'){tail.push(await img());if(tail.length>72)tail.shift()}
  }
  await p.keyboard.up('j')
  console.log('Final strike',g.page,g.elapsed,g.parries,g.loot)
  assert.equal(g.page,'drop');assert.equal(tail.length,72)
  tail.forEach((data,i)=>store(552+i,data))
  await group(624,688,async j=>{if(j===28)await snap('破阵掉落')})
  assert.equal((await status()).page,'win')
  await snap('解印奖励')
  await group(688,720)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
