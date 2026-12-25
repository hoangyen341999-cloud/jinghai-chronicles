// Play through both new courses using the visible UI. Run against any bundle:
// node tests/snow-mountain.mjs [path/to/game.html]
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
const file=process.argv[2]?pathToFileURL(process.argv[2]):new URL('../dist/沧澜书院.html',import.meta.url)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1192,height:712},hasTouch:true})
 page.on('pageerror',e=>errors.push(e.message)).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 const tap=id=>page.locator('[data-a="'+id+'"]:visible').first().tap()
 const state=()=>page.evaluate(()=>lens.course)
 const wait=(fn,timeout=15000)=>page.waitForFunction(fn,null,{timeout})
 const panel=async()=>{
  await tap('trips');await tap('course/ski')
  await wait(()=>lens.course?.phase==='menu')
 }
 await page.goto(new URL('#qa',file).href)
 await page.waitForSelector('#start:enabled')
 await panel()
 await tap('race/distance');await tap('race/start')
 await page.evaluate(()=>{
  const input=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
  let last=''
  function follow(){
   const c=lens.course
   const delta=(c.next??c.x)-c.x
   const key=delta<-.38?'ArrowLeft':delta>.38?'ArrowRight':''
   if(key!==last){
    if(last)input(last,false)
    if(key)input(key,true)
    last=key
   }
   if(document.querySelector('.slopeNext.signal')){input('Space',true);input('Space',false)}
   if(c.phase==='race')requestAnimationFrame(follow)
  }
  requestAnimationFrame(follow)
 })
 await wait(()=>lens.course.phase==='finish',480000)
 const race=await state()
 console.log('Distance',race.z,race.elapsed,race.hits,race.points)
 assert.equal(race.z,1800);assert.ok(race.hits>=30)
 assert.equal(await page.evaluate(()=>lens.s.modes.courseGhosts.skiDistance?.score),race.points)
 await page.setViewportSize({width:390,height:844})
 await tap('race/roam');await tap('race/start')
 await tap('race/fire');await wait(()=>lens.course.h>.35)
 await tap('race/camera');assert.equal((await state()).cam,1)
 await tap('race/camera');assert.equal((await state()).cam,2)
 await tap('race/pause');const frozen=await state()
 await tap('race/look');await tap('race/near')
 await page.mouse.move(58,342);await page.mouse.down()
 await page.mouse.move(262,514,{steps:6});await page.mouse.up()
 await tap('race/far')
 assert.ok((await state()).panorama)
 assert.equal((await state()).z,frozen.z)
 await tap('race/back');await tap('race/start')
 await page.keyboard.press('c');assert.equal((await state()).cam,0)
 await wait(()=>lens.course.h===0)
 await page.keyboard.down('w')
 await page.keyboard.down('Space');await wait(()=>lens.course.charge===1)
 await page.keyboard.down('a');await page.keyboard.up('Space')
 await wait(()=>lens.course.h>3)
 await page.keyboard.up('a')
 await wait(()=>lens.course.tricks>0)
 await wait(()=>lens.course.phase==='finish',480000)
 await page.keyboard.up('w')
 const roam=await state()
 console.log('Traverse',roam.z,roam.elapsed,roam.hits,roam.points,roam.zone)
 assert.equal(roam.z,3200);assert.equal(roam.zone,'万灯归港')
 assert.equal(await page.evaluate(()=>lens.s.modes.courseGhosts.skiRoam?.score),roam.points)
 await tap('race/ghost');await tap('race/start')
 await wait(()=>lens.course.z>5&&lens.course.chase)
 assert.equal((await state()).lap,2)
 await tap('race/exit')
 assert.deepEqual(errors,[])
 console.log('Competition, touch controls, scenic pause, full long run and second-lap pursuit passed.')
}finally{await browser.close()}
