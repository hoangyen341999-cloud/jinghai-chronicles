// Offline recording and full-path browser check. Only the campaign clock jumps
// for time-lapse. Solve the conversations and play both fights with normal input.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const qa=process.argv.includes('--verify'),v=JSON.parse(fs.readFileSync('package.json')).version
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const folder='tmp/asc/film/'
fs.mkdirSync(folder,{recursive:true});fs.mkdirSync('gallery',{recursive:true})
try{
 const p=await browser.newPage({viewport:qa?{width:1200,height:720}:{width:1920,height:1080},offline:true,deviceScaleFactor:1})
 const errors=[],clock=p.clock
 p.on('pageerror',e=>{console.log(e.stack.slice(0,420));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,320));errors.push(m.text().slice(0,175))}})
 const cdp=await p.context().newCDPSession(p)
 const now=Date.now()
 await clock.install({time:new Date(now)});await clock.pauseAt(new Date(now+521))
 await p.goto(pathToFileURL('dist/剑气长城-v'+v+'.html').href+'#qa')
 const ready=()=>p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:70,timeout:20000})
 await ready()
 await p.evaluate(lite=>{Object.assign(lens.s,{quality:lite?'lite':'high',muted:true,guide:false,started:true,costume:'han'})},qa)
 await p.addStyleTag({content:'#callout{display:none!important}#voyager{animation:none!important}#title *{animation-duration:.01s!important}'})
 const wait=async(n=1,ms=80)=>{for(let i=0;i<n;i++)await clock.fastForward(ms)}
 const click=async(id,key='watch')=>p.evaluate(([k,v])=>{
  const a=[...document.querySelectorAll('[data-'+k+'="'+v+'"]')].find(b=>b.offsetWidth&&!b.disabled)
  if(!a)throw Error('missing '+k+'/'+v+' '+JSON.stringify(lens.siege))
  a.click()
 },[key,id])
 const face=v=>click(v,'mr'),rp=v=>click(v,'rp')
 const jump=x=>p.evaluate(t=>lens.s.modes.siege.elapsed=t,x)
 const status=()=>p.evaluate(()=>lens.course)
 const watch=()=>p.evaluate(()=>lens.s.modes.siege)
 const capture=async()=>Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:95,fromSurface:true,optimizeForSpeed:true})).data,'base64')
 const still=async name=>fs.writeFileSync((qa?'tmp/':'gallery/')+name+'.jpg',await capture())
 const group=async(a,b,step=()=>{},speed=1)=>{
  for(let j=a;j<b;j++){
   await step(j-a)
   await wait(1,Math.round((j%3===0?41:42)*speed))
   if(!qa)fs.writeFileSync(folder+String(j).padStart(4,'0')+'.jpg',await capture())
  }
  console.log('ok',a,b,(await watch()).elapsed.toFixed(2))
 }
 const duel=async(finish=false)=>{
  const g=await status()
  assert.equal(g.page,'play',g.page+' '+g.time+' '+g.hp+' '+g.boss)
  if(g.broken){if(finish)await p.keyboard.press('f');return true}
  if(!g.evade&&g.timing>=0&&g.timing<.17)await p.keyboard.press('Space')
  if(g.charge===100)await p.keyboard.press('q')
  return false
 }
 await wait(4)
 const cl=k=>click(k,'clay'),tr=k=>click(k,'tr'),sp=k=>click(k,'soul')
 const slide=(sel,value,finish=false)=>p.evaluate(([sel,n,finish])=>{
  const b=document.querySelector(sel)
  b.value=n;b.dispatchEvent(new Event('input',{bubbles:true}))
  if(finish)b.dispatchEvent(new Event('change',{bubbles:true}))
 },[sel,value,finish])
 const move=(b,x,y)=>p.mouse.move(b.x+b.width*x,b.y+b.height*y)
 await group(0,39)
 await click('mirror','a');await wait(10)
 await group(39,64)
 await face('clay');await wait(6);await cl('egg');await wait(3)
 const box=await p.locator('canvas.cyCanvas').boundingBox()
 await still('蛋坯')
 await group(64,173,async j=>{
  if(j===11){await move(box,.5,.46);await p.mouse.down()}
  if(j>11&&j<28)await move(box,.5,.46+.007*(j-11))
  if(j===28)await p.mouse.up()
  if(j>=32&&j<=68)await slide('[data-clay-range=base]',Math.round((j-32)/36*98),j===68)
  if(j===66)await still('雕塑')
  if(j===69)await cl('three')
  if(j===86)await cl('preview')
  if(j===105)await still('塑颜斋')
 })
 await cl('apply');await wait(2)
 assert.ok((await status()).face.clay?.d)
 await face('tress');await wait(6);await tr('style/2');await tr('angle/2');await tr('dye/6');await wait(7)
 const hair=await p.locator('.tr-sky canvas').boundingBox()
 await group(173,283,async j=>{
  if(j<=24)await slide('[data-range=length]',55+Math.round(j*1.8),j===24)
  if(j>=25&&j<=41)await slide('[data-range=density]',64+2*(j-25),j===41)
  if(j===33)await slide('[data-range=stiff]',20,true)
  if(j===43){await still('梳云阁');await tr('cut')}
  if(j===49){await move(hair,.35,.55);await p.mouse.down()}
  if(j>49&&j<=77)await move(hair,.35+(j-49)*.0106,.55+.03*Math.sin((j-49)*.117))
  if(j===78){await p.mouse.up();await still('剪发')}
  if(j===88)await tr('angle/1')
 })
 await tr('apply');await wait(3)
 assert.ok((await status()).face.tress.trim.some(n=>n!==100))
 await face('figure');await face('gender/1');await face('build/0');await wait(12)
 await group(283,358,async j=>{
  if(j===17)await face('build/1')
  if(j===30)await face('gender/0')
  if(j===34)await face('build/3')
  if(j===43)await still('体态')
  if(j===49)await face('angle/1')
 })
 await face('save');await wait(2)
 assert.equal((await watch()).elapsed,0)
 await click('start','a');await wait(3)
 await click('book');await click('talk/0');await wait(3);await click('ask')
 for(const [i,k] of [1,2,0,1].entries()){
  if(i){await click('talk/'+i);await wait();await click('more')}
  await click('reply/'+k);await wait()
 }
 assert.equal((await watch()).known,4)
 await click('battle');await wait(6)
 await group(358,391)
 await rp('start');await p.keyboard.down('j')
 const seek=async kind=>{
  for(let j=0;j<640;j++){
   const g=await status()
   if(g.hazard?.kind===kind&&!g.hazard.hit)return
   if(g.page!=='play'||g.broken)throw Error('cannot reach '+kind+': '+g.page)
   await duel();await wait(1,86)
  }
  throw Error('Missing '+kind)
 }
 await seek('thunder')
 await group(391,453,async j=>{
  await duel()
  if(j===26)await still('锁魂雷狱')
 })
 await seek('wheel');await p.keyboard.up('j')
 await group(453,498,async j=>{if(j===28)await still('轮刃围猎')})
 assert.ok((await watch()).fallen)
 await group(498,543,async j=>{if(j===22)await still('剑折')})
 assert.equal(await p.evaluate(()=>lens.idle),'')
 await group(543,613,async j=>{
  if(j===3){await p.keyboard.down('w');await p.keyboard.down('Space')}
  if(j===12)await p.keyboard.up('Space')
  if(j===17)await still('灵体巡游')
  if(j===35)await p.keyboard.up('w')
  if(j===43)await sp('sword')
 })
 await sp('wait');await sp('skip');await wait()
 await group(613,676,async j=>{
  if(j===13||j===44)await sp('wide')
  await jump(1441+j*.952)
  if(j===40)await still('浮山沉海')
 })
 await jump(1525);await wait(5)
 await group(676,720,async j=>{
  await jump(1574+15.2*j/43)
  if(j===20)await still('灵归星海')
 })
 await wait(16)
 assert.equal((await watch()).outcome,'lost')
 assert.deepEqual(errors,[])
 console.log('720 frames and endings verified')
}finally{await browser.close()}
