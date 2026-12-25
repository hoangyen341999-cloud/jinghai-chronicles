// UI and model checks for the persistent costume worn in portrait, travel
// and snow scenes. Optional GAME_FILE selects a standalone preview bundle.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const file=pathToFileURL(process.env.GAME_FILE||'dist/沧澜书院.html').href+'#qa'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const dir='tmp/wardrobe'
mkdirSync(dir,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1536,height:940},locale:'zh-CN',hasTouch:true,offline:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,128))})
 page.setDefaultTimeout(14000)
 const action=a=>page.locator('[data-a="'+a+'"]:visible:not([inert] *)').first().tap()
 const screen=async id=>{await page.waitForTimeout(540);await page.screenshot({path:dir+'/'+id+'.jpg',quality:94})}
 const get=()=>page.evaluate(()=>[lens.s.costume,lens.s.bareCape])
 await page.goto(file);await page.waitForSelector('#start:enabled')
 await page.evaluate(()=>{lens.s.started=lens.s.muted=true;lens.start()})
 await action('portrait')
 for(const id of ['han','tang','rose','sail']){
  await action('pdress/'+id);assert.deepEqual(await get(),[id,id!=='sail'])
  await screen(id)
 }
 await action('pdress/han')
 await action('pmantle');assert.deepEqual(await get(),['han',false])
 await action('ppose/joy');await action('pcolor/1')
 assert.deepEqual(await get(),['han',false])
 await action('pmantle')
 await screen('bare')
 await action('ppose/calm');await screen('face')
 await page.reload();await page.tap('#start:enabled')
 await page.waitForFunction(()=>lens.world)
 assert.deepEqual(await get(),['han',true])
 await page.evaluate(()=>lens.world.go('tree',true))
 for(const act of ['stand','sit','lie','side','horse','wing']){
  await page.evaluate(k=>{const trek=lens.world.trek;trek.reset();trek.action(k)},act)
  await screen(act)
 }
 await page.evaluate(()=>lens.world.trek.reset())
 await action('roam');await action('course/ski');await screen('ski')
 await action('race/exit');await action('portrait')
 for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
  await page.setViewportSize({width,height})
  await action('pdress/rose');await action('phat')
  await screen('mobile'+width)
  const hidden=await page.evaluate(()=>[...document.querySelectorAll('.mirror button')].filter(q=>{
   const r=q.getBoundingClientRect()
   return r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!q.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
  }).map(q=>q.dataset.a))
  assert.deepEqual(hidden,[])
 }
 assert.deepEqual(errors,[])
 console.log('Four silhouettes, cape visibility, motion scenes, reload and portrait controls passed')
}finally{await browser.close()}
