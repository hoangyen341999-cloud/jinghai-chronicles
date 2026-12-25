import {chromium} from 'playwright'
import {setTimeout as wait} from 'node:timers/promises'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(let [width,height] of [[1440,864],[390,844],[852,393]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1100})
 p.setDefaultTimeout(12000)
 let n=0
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 p.on('pageerror',e=>{n++;console.log('error',e.message.slice(0,225))})
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.waitForSelector('#start:enabled')
 await p.waitForFunction(()=>lens.world?.renderer.info.render.calls>0)
 const click=Date.now()
 await p.click('#start')
 console.log('click',width,Date.now()-click)
 for(let t of [170,1200,2360,3520,4850]){
  await wait(Math.max(1,t-(Date.now()-click)))
  await p.screenshot({path:'tmp/op'+width+'-'+t+'.jpg',quality:94})
 }
 await p.keyboard.press('m')
 await p.click('[data-a="pin/east"]')
 await p.click('[data-a="hop/east"]')
 await wait(640)
 await p.screenshot({path:'tmp/op'+width+'-east.jpg',quality:94})
 await p.reload();await p.click('#start')
 if(await p.evaluate(()=>lens.world?.sweeping))throw Error('unexpected opening')
 await p.close()
 if(n)throw Error(n+' error(s)')
}
}finally{await browser.close()}
