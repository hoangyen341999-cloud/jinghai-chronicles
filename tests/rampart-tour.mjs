// Standalone pass without the parent world or the live saves.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const output='tmp/demon/'
fs.mkdirSync(output,{recursive:true})
const code=`import {rampart} from './src/rampart.js'
window.wins=0;window.exited=0;window.fallen=[];window.start=(line='wall',clues=4,stage=0)=>{
 window.tick?.stop()
 window.apis={line,clues,stage,win:()=>wins++,fall:k=>fallen.push(k),exit:()=>exited++,sfx(){}}
 window.tick=rampart(document.querySelector('main'),{color:'#ce5143',quality:'lite'},apis)
}
window.frames=(n=1,d=.12)=>{for(let i=0;i<n;i++)tick(d);return tick.status()}
window.run=(n=10,until='')=>{
 for(let i=0;i<n;i++){
  const g=tick.status()
  if(g.page!=='play'||g.hazard?.kind===until&&g.hazard.age>.84)break
  if(g.broken)press('KeyF')
  else if(g.charge===100)press('KeyQ')
  if(!g.evade&&g.timing>=0&&g.timing<.16)press('Space')
  tick(.12)
 }
 return tick.status()
}
function press(code){
 for(const event of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(event,{code}))
}
start()
`
const css=fs.readFileSync('src/zzzzzzzzz-rampart.css','utf8')
const x=await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl','.png':'dataurl'}})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:848},offline:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message,e.stack.slice(0,180));errors.push(e.message)})
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(-690));if(m.type()==='error')errors.push(m.text())})
 await p.setContent(`<style>
 :root{--sans:"PingFang SC",sans-serif;--serif:"Songti SC",serif}*{box-sizing:border-box;margin:0}
 button{border:0;background:none}main{position:absolute;inset:0}
 #hour{position:absolute;top:5px;height:36px;left:50%;transform:translateX(-50%);padding:8px 24px;color:#ffe8be;background:#151727dd;font:16px var(--serif)}
 ${css}</style><main></main><span id="hour">亥 时　21:30</span>`)
 await p.addScriptTag({content:x.outputFiles[0].text})
 const shot=async(name)=>{await p.screenshot({path:output+'view-'+name+'.jpg',quality:94})}
 const frame=(n=1)=>p.evaluate(n=>window.frames(n),n)
 const click=(id)=>p.locator('[data-rp='+id+']').click()
 const resize=async(width,height)=>{await p.setViewportSize({width,height});await frame()}
 const key=async(code,n)=>{await p.keyboard.down(code);let a=await frame(n);await p.keyboard.up(code);return a}
 console.log('menu',(await frame()).calls)
 await shot('menu')
 await resize(390,844)
 await shot('menu-m')
 await resize(568,320)
 await shot('menu-s')
 await click('start')
 await frame(19)
 await shot('play-s')
 await resize(390,844)
 await shot('play-m')
 const stick=await p.locator('.rpStick').boundingBox()
 const attack=await p.locator('[data-rp=attack]').boundingBox()
 await p.mouse.move(stick.x+stick.width/2,stick.y+stick.height/2)
 await p.mouse.down()
 await p.mouse.move(stick.x+stick.width,stick.y+stick.height/2)
 assert.ok((await frame(17)).x>=13)
 await p.mouse.up()
 await shot('right-m')
 await p.mouse.move(attack.x+attack.width/2,attack.y+attack.height/2)
 await p.mouse.down()
 assert.ok((await frame(6)).attacks>=2)
 await p.mouse.up()
 await key('Escape',1)
 assert.equal(await p.locator('[data-rp=start]').count(),0)
 await p.evaluate(()=>window.start())
 await click('start')
 await frame(21)
 await resize(1440,848)
 await shot('play')
 assert.equal((await key('Space',1)).dash>0,true)
 await key('Escape',2)
 const held=await frame()
 assert.equal(held.page,'pause')
 assert.equal(held.time,(await frame()).time)
 await shot('pause')
 await p.evaluate(()=>{apis.stage=3;apis.line='sword'})
 let moved=await frame()
 assert.equal(moved.line,'sword')
 assert.equal(moved.hp,held.hp)
 assert.equal(moved.time,held.time)
 assert.ok((await p.locator('.rpSilk').textContent()).includes('剑阁'))
 await click('resume')
 assert.equal((await frame()).line,'sword')
 await p.evaluate(()=>{apis.stage=4;apis.line='forge'})
 moved=await frame()
 assert.equal(moved.line,'forge')
 assert.equal(moved.health,1)
 assert.equal(moved.hp,1)
 assert.ok(moved.charge>held.charge)
 await shot('switch')
 await p.evaluate(()=>{apis.stage=0;apis.line='wall'})
 await frame()
 await key('d',10)
 await key('w',2)
 await shot('right')
 await key('Escape',1)
 await click('exit')
 assert.equal(await p.evaluate(()=>window.exited),1)
 await p.evaluate(()=>window.start('forge',3,5))
 await click('watch')
 await frame(10)
 await shot('forge')
 await key('Escape',15)
 await click('help')
 await shot('help')
 await click('start')
 await frame(20)
 await shot('wind')
 const death=await frame(9)
 assert.equal(death.page,'loss')
 await frame(3)
 await shot('death')
 await key('Escape',1);await key('Enter',1);await key('Space',1)
 assert.equal(await p.locator('[data-rp]').count(),0)
 assert.deepEqual(await p.evaluate(()=>window.fallen),['star'])
 assert.equal(await p.evaluate(()=>window.exited),1)
 await shot('disperse')
 if(process.argv.includes('--quick'))process.exitCode=0
 else{
  await resize(880,540)
  await p.evaluate(()=>window.start('sword',4,5))
  await shot('sword')
  await click('start')
  await p.keyboard.down('j')
  const fight=n=>p.evaluate(n=>run(n),n)
  let g=await fight(18)
  await shot('sword-play')
  for(const spell of ['thunder','wheel']){
   g=await p.evaluate(k=>run(400,k),spell)
   assert.equal(g.hazard?.kind,spell)
   await shot(spell)
  }
  g=await fight(500)
  assert.equal(g.page,'seal')
  assert.equal(await p.evaluate(()=>window.wins),1)
  console.log('sealed',{hp:g.hp,time:g.time,parries:g.parries,triangles:g.triangles,calls:g.calls})
  await p.keyboard.up('j')
  await frame(6)
  await shot('seal')
  await frame(11)
  await shot('shatter')
  assert.equal((await frame(18)).page,'win')
  await shot('win')
  await click('exit')
  assert.equal(await p.evaluate(()=>window.exited),2)
 }
 assert.equal(await p.evaluate(()=>{tick.stop();tick.stop();tick(.13);return document.querySelectorAll('canvas').length}),0)
 assert.deepEqual(errors,[])
 console.log('passed')
}finally{await b.close()}
