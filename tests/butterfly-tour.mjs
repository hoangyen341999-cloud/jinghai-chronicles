// Ground interaction, action and inspect regressions in a real WebGL scene.
// GAME_FILE may refer to a separate standalone build.
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
const apple=process.argv.includes('--webkit')
const browser=apple?await webkit.launch():await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const errors=[],at=Date.now()
 const p=await browser.newPage({viewport:{width:1366,height:790},hasTouch:true,offline:true})
 p.on('pageerror',e=>errors.push(e.message)).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
 await p.clock.install({time:new Date(at)})
 await p.clock.pauseAt(new Date(at+500))
 await p.goto(pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:80})
 await p.evaluate(()=>{
  lens.s.started=true;lens.s.muted=true;lens.start();lens.world.go('gate',true)
 })
 async function advance(n=1){
  for(let j=0;j<n;j++)await p.clock.fastForward(45)
 }
 const snapshot=()=>p.evaluate(()=>{
  const world=lens.world,{cat,swarm,pounces}=world.meadow
  return {cat,swarm,pounces,idle:lens.idle,point:world.projection(cat.x,cat.y+cat.lift+.255,cat.z),subject:world.glass.subject}
 })
 await advance(14)
 const start=await snapshot()
 assert.equal(start.swarm.length,10)
 assert.ok(start.point.visible)
 await p.touchscreen.tap(start.point.x,start.point.y)
 await advance(5)
 assert.equal((await snapshot()).subject,'cat')
 await p.keyboard.press('Escape')
 await advance(95)
 const s=await snapshot()
 assert.ok(s.pounces>=1)
 assert.ok(s.swarm.some((f,i)=>f.x!==start.swarm[i].x&&f.y!==start.swarm[i].y))
 await p.setViewportSize({width:390,height:844})
 await p.keyboard.down('w')
 await advance(31)
 await p.keyboard.up('w')
 assert.equal((await snapshot()).cat.mode,'return')
 await p.keyboard.press('z');await advance(16)
 assert.ok(await p.evaluate(()=>lens.world.first))
 await p.keyboard.press('z')
 await p.evaluate(()=>lens.world.go('tree',true))
 await advance(64)
 assert.ok((await snapshot()).pounces>s.pounces)
 await p.emulateMedia({reducedMotion:'reduce'})
 await advance(10)
 const quiet=await snapshot()
 await advance(35)
 assert.equal((await snapshot()).pounces,quiet.pounces)
 assert.deepEqual(errors,[])
 console.log('White cat, butterfly pursuit, inspection, walking, first-person, mobile viewport and reduced motion passed.')
}finally{await browser.close()}
