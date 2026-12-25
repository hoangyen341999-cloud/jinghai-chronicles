import {chromium} from 'playwright'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const errors=[]
const p=await browser.newPage({viewport:{width:1372,height:812}})
p.on('pageerror',e=>errors.push(e.stack.slice(0,320))).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
p.setDefaultTimeout(9000)
await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
await p.click('#start')
await p.evaluate(()=>{lens.s.constellation=0;lens.s.found['stars/0']={}})
let shoot=async (n,t=1200)=>{
 await delay(t);await p.screenshot({path:'tmp/quiet-'+n+'.jpg',quality:94})
}
await p.keyboard.press('m')
await p.click('[data-a="direct/rest"]')
await shoot('rain')
await p.click('[data-a="veil"]');await delay(1720)
assert.equal(await p.isVisible('.quietRack'),false)
await p.mouse.click(413,374)
assert.equal(await p.isVisible('.quietRack'),true)
await p.click('[data-a=breathe]')
await p.click('[data-a="weather/sea"]')
await shoot('day')
await p.click('[data-a=dusk]');await shoot('moon',2350)
for(let [w,h] of [[390,844],[740,360],[320,568],[1024,768],[1440,884]]){
 await p.setViewportSize({width:w,height:h})
 await p.click('[data-a=breathe]');await p.click('[data-a="weather/flute"]')
 await shoot(w)
 await p.click('[data-a=breathe]')
}
await p.keyboard.press('Escape')
await p.setViewportSize({width:1372,height:812})
await p.keyboard.press('m')
await p.click('[data-a="direct/tower"]')
await shoot('moonWhale')
await p.keyboard.press('Escape')
await p.evaluate(()=>lens.go('gate',true))
await shoot('lights')
await p.click('#courthud [data-a=night]')
await shoot('sun',2300)
await p.evaluate(()=>lens.go('plaza',true))
await shoot('plaza')
assert.deepEqual(errors,[])
console.log('quiet mode verified')
}finally{await browser.close()}
