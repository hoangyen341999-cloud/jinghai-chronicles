// Exercise the offline entry, ten shortcuts, named subrooms and return to
// the world using only visible controls. e.g. node tests/lx-hub-tour.mjs
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const version=JSON.parse(readFileSync('package.json','utf8')).version
const file=process.env.LING_HTML||process.env.GAME_FILE||'dist/剑气长城-v'+version+'.html'
const dir='tmp/lx-hub'
mkdirSync(dir,{recursive:true})
const views=[['desktop',1366,768],['portrait',390,844],['landscape',844,390]]
const back='#sheet header [data-a=back]'
const deskBack=['.d-overlay [data-d=close]','.d-top [data-d=exit]']
const stops=[
 ['titan','镇岳天隙','.txBattle[data-page=menu]',['[data-titan=exit]']],
 ['mech','偃师擂台','.mcArena[data-page=menu]',['[data-mech=exit]']],
 ['wings','凌霄翼坊','.wkVista canvas',[back]],
 ['vault','空间百宝箱','.lxChest[aria-label="空间百宝箱"] #lxInventory',[back]],
 ['market','交易市场','.lxChest[aria-label="交易市场"] #lxInventory',[back]],
 ['party','好友同游','.party .ledger',[back]],
 ['verse','小学诗词','.poetry .vPage h3',[back]],
 ['direct/li','松下六弈','.d-pineHall .pine-hall',deskBack],
 ['direct/shu','识字游园','.d-literacy [data-rg]',deskBack],
 ['direct/archery','逐风台','.cy-bow .bw-shot',['[data-bow=exit]']]
]
const checks=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 for(const [label,width,height] of views){
  const touch=label!=='desktop'
  if(process.argv.includes('--mobile')&&!touch||process.argv.includes('--desktop')&&touch)continue
  const page=await browser.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch,locale:'zh-CN',reducedMotion:'reduce'})
  page.setDefaultTimeout(22000)
  const errors=[],passed=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const hit=sel=>page.locator(sel).first()[touch?'tap':'click']()
  const shot=async name=>{
   await page.waitForTimeout(360)
   await page.screenshot({path:dir+'/'+label+'-'+name+'.jpg',quality:94})
  }
  const open=async()=>{
   await hit('#excursions [data-a=roam]')
   await page.waitForSelector('#sheet .roam')
  }
  const world=async()=>{
   await page.waitForSelector('#voyager:not([hidden]):not([inert]) #excursions [data-a=roam]')
   assert.ok(await page.locator('#sheet[hidden]:empty').count(),'overlay left open')
   assert.ok(await page.locator('#play[hidden]:empty').count(),'separate game left open')
   assert.equal(await page.locator('#rest>*').count(),0,'world still paused')
   assert.ok(await page.locator('#mountain').isVisible())
   assert.equal(await page.locator('#ocean[inert]').count(),0)
  }
  async function fit(){
   const hidden=await page.locator('.roam header button,.roam [data-stop=first] button').evaluateAll(els=>els.filter(el=>{
    const box=el.getBoundingClientRect()
    return el.disabled||box.left<0||box.right>innerWidth+1||box.top<0||box.bottom>innerHeight+1||
      !el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
   }).map(el=>el.innerText))
   assert.deepEqual(hidden,[],label+' hidden shortcuts')
   assert.equal(await page.locator('[data-stop=first] button').count(),stops.length)
   assert.ok(await page.locator('.roam .sheet-scroll').evaluate(el=>el.scrollWidth-el.clientWidth<=1))
  }
  try{
   await page.goto(pathToFileURL(file).href)
   for(const q of ['#yunSkip','[data-yun-id="28"]','#yunNext','[data-yun-mode=peace]','#yunEnter'])await hit(q)
   await world()
   await page.waitForSelector('#excursions .lxTip')
   await shot('world')
   assert.equal(await page.evaluate(()=>!!window.lens),false)
   if(!touch){
    await page.keyboard.press('v');await page.waitForSelector('#sheet .roam')
    await page.keyboard.press('v');await world()
    await page.keyboard.press('v');await page.keyboard.press('Escape');await world()
   }
   await open();await shot('menu');await fit()
   assert.equal(await page.locator('.lxTip:visible').count(),0)
   for(const item of ['山海','骑乘','直达']){
    await page.locator('.roam header nav button').filter({hasText:item})[touch?'tap':'click']()
    await page.waitForFunction(item=>document.querySelector('.roam nav [aria-current]')?.textContent===item,item)
    if(item!=='直达')await shot(item==='山海'?'land':'ride')
   }
   await fit()
   await hit(back);await world()
   for(const [key,title,target,leave] of stops){
    await open()
    const selector='.roam [data-stop=first] [data-a="'+key+'"]'
    assert.ok((await page.locator(selector).innerText()).includes(title))
    await hit(selector);await page.waitForSelector(target)
    assert.equal(await page.locator('.roam').count(),0,'old hub still mounted in '+title)
    if(!leave.includes(back))assert.equal(await page.locator('#sheet[hidden]:empty').count(),1)
    if(key==='direct/li')assert.equal(await page.locator('.pine-tile').count(),6)
    await shot(key.replace('direct/',''))
    for(const route of leave)await hit(route)
    await world()
    passed.push(key);console.log(label,title,'→ 山海')
   }
   await shot('return')
   for(const [w,h] of label==='portrait'?[[320,568],[360,740],[768,1024]]:label==='landscape'?[[568,320],[667,375]]:[]){
    await page.setViewportSize({width:w,height:h});await open()
    await shot(w+'x'+h);await fit();await hit(back);await world()
   }
   assert.deepEqual(errors,[])
   checks.push({label,width,height,passed,errors})
  }catch(e){
   await shot('failed').catch(()=>{})
   console.log(label,passed,errors)
   throw e
  }finally{await page.close()}
 }
 writeFileSync(dir+'/results.json',JSON.stringify({version,checks},null,2))
}finally{await browser.close()}
