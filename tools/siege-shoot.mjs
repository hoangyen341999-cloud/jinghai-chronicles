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
 if(!qa)await group(0,48)
 await click('mirror','a');await wait(10)
 await still('侠客')
 if(!qa)await group(48,126,async j=>{
  if(j===14)await face('lens/0')
  if(j===21)await face('preset/7')
  if(j===39)await face('preset/8')
  if(j===58)await face('preset/9')
 })
 await face('pack/2');await face('animal/5');await wait(6)
 await still('青龙')
 if(!qa)await group(126,178,async j=>{
  if(j===8)await face('angle/1')
  if(j===26){await face('pack/3');await face('animal/14');await face('angle/0')}
 })
 await face('pack/0');await face('preset/6');await face('save')
 await wait(3)
 assert.equal(await p.evaluate(()=>lens.idle),'')
 await click('start','a');await wait(3)
 await click('book');await click('talk/0');await wait(3)
 await still('守桥人')
 if(!qa)await group(178,232,async j=>{if(j===26)await click('ask')})
 else await click('ask')
 for(const [i,k] of [1,2,0,1].entries()){
  if(i){await click('talk/'+i);await wait();await click('more')}
  await click('reply/'+k);await wait(2)
 }
 assert.equal((await watch()).known,4)
 await click('book');await wait(3);await still('守城手记')
 if(!qa)await group(232,276)
 await click('battle');await wait(5);await still('剑气长城')
 await rp('watch');await wait(5)
 if(!qa)await group(276,322,async j=>{if(j===4)await p.keyboard.down('d');if(j===23)await p.keyboard.up('d')})
 await rp('start');await p.keyboard.down('j')
 if(!qa)await group(322,427,async()=>{await duel()},2.6)
 else{
  for(let i=0;i<40;i++){await duel();await wait(1,100)}
 }
 await p.keyboard.up('j')
 await still('天魔')
 if(qa){
  const prior=await status()
  await jump(1504.2);await wait(1)
  const shifted=await status()
  assert.equal(shifted.line,'sword')
  assert.equal(prior.boss,shifted.boss)
  assert.ok(shifted.time>prior.time)
  await rp('pause');await rp('exit');await wait(2)
 }else{
  await rp('pause');await rp('exit');await wait()
  await jump(1440.2);await wait()
  await group(427,525,async j=>{
   await jump(1440+1+j*.626)
   if(j===9||j===57)await click('sky')
   if(j===65)await still('天倾')
  })
  await jump(1504.1);await wait()
  await group(525,563,async j=>{
   if(j===16)await click('sky')
   await jump(1504.4+j*.48)
  })
  await jump(1524.1);await wait(3)
  await group(563,605,async j=>{await jump(1573+j*.32);if(j===22)await still('化尘')})
  // A separate take from the beginning of the final stand.
  await jump(1524.5);await wait(3)
 }
 await click('battle');await wait(2)
 assert.equal((await status()).line,'sword')
 await rp('start');await p.keyboard.down('j')
 let broken=false
 for(let t=0;t<550&&!broken;t++){
  const g=await status()
  if(!qa&&g.boss<255)break
  broken=await duel();await wait(1,100)
 }
 if(!qa)await group(605,656,async()=>{if(!broken)broken=await duel()},2.65)
 for(let t=0;t<120&&!broken;t++){broken=await duel();await wait(1,90)}
 assert.equal(broken,true)
 await p.keyboard.up('j')
 await p.keyboard.press('f');await wait(1,42)
 assert.equal((await watch()).outcome,'won')
 const end=await watch()
 if(!qa)await group(656,720,async j=>{if(j===29)await still('归一')},1.31)
 await wait(42,100)
 assert.equal((await status()).page,'win')
 assert.equal(end.elapsed,(await watch()).elapsed)
 await rp('exit');await wait(2)
 assert.equal(await p.evaluate(()=>lens.siege.panel),'won')
 await still('天青')
 await click('back');await wait(3)
 await click('book');await click('talk/0');await wait(2);await click('back')
 assert.equal((await watch()).outcome,'won')
 if(qa){
  await p.reload();await ready();await click('start','a');await wait(4)
  assert.equal((await watch()).outcome,'won')
  await click('book');await click('again');await click('restart');await wait(2)
  assert.equal((await watch()).known,0);assert.equal((await watch()).cycle,2)
 }
 assert.deepEqual(errors,[])
 console.log('Victory, free play and storage verified.')
}finally{await browser.close()}
