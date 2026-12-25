import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1392,height:818}})
 p.setDefaultTimeout(9000)
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))}).on('pageerror',e=>errors.push(e.message.slice(0,128)))
 await p.goto(new URL('../dist/沧澜书院.html',import.meta.url).href)
 await p.click('#start');await p.keyboard.press('m')
 await p.click('[data-a="direct/archery"]')
 const press=k=>p.click('[data-bow="'+k+'"]')
 const shot=async(label,t=790)=>{await p.waitForTimeout(t);await p.screenshot({path:'tmp/reef-'+label+'.jpg',quality:92})}
 await shot('introduction')
 for(let [w,h] of [[1392,818],[390,844],[740,360]]){
  await p.setViewportSize({width:w,height:h})
  for(let l of [0,6,12,23]){
   await press('map')
   await press('stage'+l)
   await shot(w+'-'+l)
   await p.mouse.move(w*.54,h*.48)
   await p.mouse.down();await shot(w+'-'+l+'-aim',490)
   await p.mouse.up();await p.waitForTimeout(120)
  }
  console.log(w,'4 ranges')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
