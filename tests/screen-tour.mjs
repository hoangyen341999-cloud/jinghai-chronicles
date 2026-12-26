import {chromium} from 'playwright'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const version=JSON.parse(readFileSync('package.json')).version
const root=process.argv[2]||pathToFileURL('dist/剑气长城-v'+version+'.html').href
const folder='tmp/screen-'+version+'/'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
async function run({touch=false,lang='zh',blocked=false}){
 const name=blocked?'fallback':touch?'phone':'desktop'
 const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1366,height:768},reducedMotion:'reduce'})
 if(blocked)await p.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}))
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const hit=s=>touch?p.tap(s):p.click(s)
 const snap=k=>p.screenshot({path:folder+name+'-'+k+'.jpg',quality:87})
 const screen=async value=>p.waitForFunction(v=>Boolean(document.fullscreenElement)===v&&document.querySelector('#screenFull').getAttribute('aria-pressed')===String(v),value)
 const clean=async value=>p.waitForFunction(v=>document.documentElement.classList.contains('clearScene')===v,value)
 try{
  await p.goto(root+'?lang='+lang,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForSelector('#screenFull',{timeout:90000})
  await snap('intro')
  await hit('#screenFull')
  if(blocked){
   await p.waitForSelector('#screenHelp[open]')
   assert.equal(await p.getAttribute('#screenFull','aria-pressed'),'false')
   await snap('notice')
   await hit('#screenHelp button');await p.waitForSelector('#screenHelp',{state:'hidden'})
   console.log('Denied fullscreen preserved normal UI');return
  }
  await screen(true)
  await hit('#screenFull')
  await screen(false)
  await hit('#yunSkip')
  assert.equal(await p.isVisible('#screenFull'),false)
  await hit('[data-yun-id="28"]');await hit('#yunNext');await hit('[data-yun-mode=peace]');await hit('#yunEnter')
  await p.waitForSelector('#pilot:not(.sweeping) #courthud:visible',{timeout:75000})
  await p.waitForTimeout(800)
  await snap('play')
  const controls=['#screenFull','#screenClear']
  for(const selector of controls){
   assert.equal(await p.locator(selector).evaluate(b=>{
    const r=b.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }),true)
  }
  await hit('#screenFull');await screen(true)
  await hit('#screenClear');await clean(true)
  await p.waitForTimeout(3150)
  assert.equal(await p.locator('#screenDock').evaluate(b=>getComputedStyle(b).opacity),'0')
  assert.equal(await p.isVisible('#courthud'),false)
  assert.equal(await p.isVisible('#mountain'),true)
  assert.equal(await p.evaluate(()=>!!document.fullscreenElement),true)
  await snap('clean')
  await hit('#screenClear');await clean(false);await screen(true)
  await hit('#screenFull');await screen(false)
  await hit('#excursions [data-a=observe]')
  await p.waitForSelector('#pilot.seaSurvey')
  await hit('#screenClear');await clean(true)
  assert.equal(await p.isVisible('.reticle'),false)
  await p.keyboard.press('h');await clean(false)
  await p.waitForSelector('#pilot.seaSurvey .reticle')
  await p.keyboard.press('z')
  await p.keyboard.press('h');await clean(true);await p.keyboard.press('Escape');await clean(false)
  assert.equal(await p.isVisible('#sheet'),false)
  if(touch){
   await p.setViewportSize({width:844,height:390});await p.waitForTimeout(400);await snap('landscape')
   await hit('#screenClear');await clean(true);await hit('#screenClear');await clean(false)
  }else{
   await p.keyboard.press('Alt+Enter');await screen(true)
   await p.evaluate(()=>document.exitFullscreen());await screen(false)
  }
  await hit('#courthud [data-a=prefs]')
  await hit('[data-screen-option=clean]');await clean(true);await hit('#screenClear');await clean(false)
  await hit('#excursions [data-a=roam]')
  await hit('[data-stop=first] [data-a=wings]')
  await hit('[data-wing-pose=reach]')
  await hit('[data-wing-save=fly]')
  await p.waitForSelector('#pilot.inAir')
  await hit('#screenClear')
  await clean(true)
  await p.keyboard.down('w')
  await p.waitForTimeout(950)
  await p.keyboard.up('w')
  assert.equal(await p.locator('#pilot.inAir').count(),1)
  await hit('#screenClear')
  await clean(false)
  assert.equal(await p.locator('#pilot.inAir').count(),1)
  console.log(name,lang,'native fullscreen, clear, restore, first-person, keyboard, settings OK')
 }catch(e){await snap('failure');console.error(await p.evaluate(()=>[document.body.innerText.slice(0,185),document.getElementById('screenDock')?.outerHTML.slice(0,200)]));throw e}
 finally{await p.close()}
}
try{
 await run({});await run({touch:true,lang:'en'});await run({touch:true,blocked:true})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
