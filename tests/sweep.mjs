import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(let W of process.argv.slice(2).map(Number).length?process.argv.slice(2).map(Number):[1512,390,740]){
 const p=await browser.newPage({viewport:{width:W,height:W===390?844:W===740?360:906},hasTouch:W<1000})
 const fail=[]
 p.setDefaultTimeout(6000)
 p.on('pageerror',err=>{console.log(err.stack?.slice(0,450));fail.push(err.message)})
 .on('console',m=>{if(m.type()==='error'){console.log('error',m.text().slice(0,220));fail.push(m.text().slice(0,160))}})
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.waitForSelector('#start:enabled')
 async function snap(id,delay=470){
  await p.waitForTimeout(delay)
  await p.screenshot({path:'tmp/q'+W+'-'+id+'.jpg',quality:92})
  const o=await p.evaluate(()=>{
   let tags=[...document.querySelectorAll('button')].filter(b=>{let r=b.getBoundingClientRect();return r.width>0&&(r.x< -1||r.right>innerWidth+1)})
   return {where:lens.mode+' '+lens.modal+' '+lens.idle,overflow:tags.map(b=>b.textContent.slice(0,11)).slice(0,5),draws:lens.world?.renderer.info.render.calls}
  })
  console.log(id,JSON.stringify(o))
 }
 await snap('title')
 await p.click('#start')
 await snap('start',850)
 if(W>1000)writeFileSync('tmp/block.json',JSON.stringify(await p.evaluate(()=>lens.world.block)))
 await p.click('#stepbar .mapBtn')
 await snap('chart')
 await p.click('.islePin[title="听潮阁"]')
 await snap('pin')
 await p.click('#sheet [data-a=learn]')
 await snap('learn')
 await p.click('#sheet [data-a=notes]')
 await snap('notes')
 await p.click('#sheet [data-a=prefs]')
 await snap('prefs')
 await p.keyboard.press('Escape')
 for(let id of ['archery','li','shu','math','music','ward','show','tree','dye','rest','tower']){
  await p.evaluate(id=>lens.enter(id),id)
  await snap(id,680)
  if(id==='archery')console.log(await p.locator('#play').innerText())
  await p.evaluate(()=>lens.idle?lens.resume():lens.modal?lens.back():lens.exit())
 }
 await p.evaluate(()=>lens.go('plaza',true))
 await snap('plaza')
 await p.click('#courthud [data-a=night]')
 await snap('evening',1400)
 console.log('Total errors',fail)
 await p.close()
}
}finally{await browser.close()}
