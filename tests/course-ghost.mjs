// node tests/course-ghost.mjs [path-to-bundle.html]
// Every trajectory used here is earned using visible controls on a fresh save.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
const bundle=process.argv[2]?pathToFileURL(process.argv[2]):new URL('../dist/沧澜书院.html',import.meta.url)
const target=new URL('#qa',bundle)
const out=new URL('../tmp/summit/race/',import.meta.url)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
try{
 const desktop={width:1180,height:720},mobile={width:390,height:844}
 const page=await browser.newPage({viewport:desktop,hasTouch:true})
 page.on('pageerror',e=>errors.push(e.message)).on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200))})
 const shot=key=>page.screenshot({path:fileURLToPath(new URL('ghost-'+key+'.jpg',out)),quality:94})
 const item=id=>page.locator('[data-a="'+id+'"]:visible').first()
 const click=id=>item(id).click()
 const wait=fn=>page.waitForFunction(fn,null,{timeout:240000})
 const open=async kind=>{
  await click('trips')
  await page.locator('#sheet [data-a="course/'+kind+'"]').click()
  await wait(()=>lens.course?.phase==='menu')
  assert.equal(await page.evaluate(()=>lens.s.quality),'high')
  assert.equal(await item('race/ghost').count(),0,'other levels start independently')
  await click('race/free')
 }
 // Follow the outer lane using keys, including the off-centre jumps and sprints.
 function practice(){
  let left=false,right=false
  const set=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}))
  function steer(){
   const c=lens.course,dx=c?.phase==='race'?(c.featureX??0)-c.x:0
   if(left!==(dx<-.38)){left=!left;set('ArrowLeft',left)}
   if(right!==(dx>.38)){right=!right;set('ArrowRight',right)}
   if(c&&c.phase!=='finish')requestAnimationFrame(steer)
  }
  requestAnimationFrame(steer)
 }
 await page.goto(target.href)
 await click('prefs');await click('quality/high');await click('back')
 for(const kind of ['ski','horse']){
  await open(kind)
  assert.equal(await item('race/ghost').count(),0)
  await click('race/start')
  await page.evaluate(practice)
  await wait(()=>lens.course.features>0)
  await shot(kind+'-lift')
  await wait(()=>lens.course.phase==='finish')
  const saved=await page.evaluate(kind=>lens.s.modes.courseGhosts[kind+'Free'],kind)
  const result=await page.evaluate(()=>lens.course)
  assert.ok(result.features>=8,kind+' side lanes')
  assert.equal(saved.score,result.points)
  assert.ok(saved.data.length<=2000)
  console.log(kind,'score',saved.score,'features',result.features,'packed',saved.data.length)
  await shot(kind+'-finish')
  assert.equal(await item('race/ghost').getAttribute('aria-pressed'),'false')
  await click('race/ghost')
  saved.enabled=true
  await page.reload()
  await open(kind)
  assert.deepEqual(await page.evaluate(kind=>lens.s.modes.courseGhosts[kind+'Free'],kind),saved)
  assert.equal(await item('race/ghost').getAttribute('aria-pressed'),'true')
  await shot(kind+'-ready')
  await click('race/start')
  await page.keyboard.down('s')
  await wait(()=>lens.course.z>5&&lens.course.paper)
  await shot(kind+'-bird')
  await page.keyboard.up('s')
  await wait(()=>lens.course.split===1)
  assert.ok(await page.evaluate(()=>lens.course.splitSeconds>.15))
  await shot(kind+'-split')
  await page.setViewportSize(mobile)
  await wait(()=>lens.course.split>=2)
  await shot(kind+'-phone')
  await item('race/ghost').tap()
  await wait(()=>!lens.course.chase&&!lens.course.paper)
  await item('race/pause').tap()
  await wait(()=>lens.course.phase==='pause')
  assert.equal(await item('race/ghost').getAttribute('aria-pressed'),'false')
  await page.emulateMedia({reducedMotion:'reduce'})
  await item('race/ghost').tap()
  await shot(kind+'-pause')
  await item('race/start').tap()
  await wait(()=>lens.course.phase==='race'&&lens.course.chase&&!lens.course.paper)
  await shot(kind+'-reduced')
  await page.keyboard.press('g')
  await wait(()=>!lens.course.chase)
  await item('race/exit').tap()
  delete saved.enabled
  assert.deepEqual(await page.evaluate(kind=>lens.s.modes.courseGhosts[kind+'Free'],kind),saved)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.setViewportSize(desktop)
  await page.reload()
 }
 assert.deepEqual(errors,[])
 console.log('Personal best, high quality, phone, pause, reload, reduced motion and opt-out passed')
}catch(e){
 console.error(errors)
 throw e
}finally{await browser.close()}
