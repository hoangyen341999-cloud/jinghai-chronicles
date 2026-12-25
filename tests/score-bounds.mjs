import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true})
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.click('#start')
 await p.keyboard.press('m')
 await p.click('[data-a="direct/music"]')
 await p.locator('[data-muse="edit"]').tap()
 let failed=[]
 for(let [w,h] of [[568,320],[667,375],[512,324],[480,320],[441,320],[390,844],[320,570],[390,440],[720,440],[740,478],[844,390],[920,540],[1024,600],[1280,720]]){
  await p.setViewportSize({width:w,height:h})
  await p.waitForTimeout(380)
  const report=await p.evaluate(()=>{
   const buttons=Array.from(document.querySelectorAll('.mu-header button,.mu-label button,.mu-footer button')).filter(a=>a.offsetWidth&&!a.disabled)
   return buttons.map(a=>{
    const {x,y,width,height}=a.getBoundingClientRect()
    const bad=[.16,.5,.84].some(k=>!a.contains(document.elementFromPoint(x+width*k,y+height*.5)))
    return [a.dataset.muse,bad,Math.round(x),Math.round(width)]
   }).filter(a=>a[1])
  })
  await p.screenshot({path:'tmp/shelf-'+w+'.jpg',quality:85})
  if(report.length)failed.push({w,h,report})
 }
 console.log(failed.length,JSON.stringify(failed))
 assert.deepEqual(failed,[])
}finally{await browser.close()}
