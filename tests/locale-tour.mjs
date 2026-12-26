// Run after the single-file build with node tests/locale-tour.mjs.
// Both profiles and the in-memory market are discarded when the test ends.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {chromium} from 'playwright'
import {market} from '../tools/market.mjs'
import {rooms} from '../tools/rooms.mjs'

const version=JSON.parse(readFileSync('package.json','utf8')).version
const file=process.env.GAME_FILE||'dist/剑气长城-v'+version+'.html'
const game=readFileSync(file),shop=market(':memory:'),hub=rooms(Date.now,shop,'')
const dir='tmp/locale-tour'
mkdirSync(dir,{recursive:true})
const server=createServer((req,res)=>{
 if(req.url==='/room')return hub.handle(req,res)
 if(!/^\/jinghai-chronicles\/(en|cn)\/(?:\?.*)?$/.test(req.url)){
  res.writeHead(404);res.end();return
 }
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':game.length})
 res.end(game)
})
const errors=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+'/jinghai-chronicles/'
async function player(width,height){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<800,hasTouch:width<800,reducedMotion:'reduce'})
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>errors.push(e.message))
 const hit=sel=>p.locator(sel).first().click()
 const shot=async name=>{
  await p.waitForTimeout(220)
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:85})
 }
 const locale=async code=>{
  await hit('.localeSwitch:visible')
  await hit('#localeDialog [data-lang='+code+']')
 }
 const verify=async (lang,selector='#yunCrew')=>{
  await p.locator(selector).waitFor()
  assert.equal(await p.locator('html').getAttribute('data-locale'),lang)
 }
 return {p,hit,shot,locale,verify}
}
async function fit(p,width,height){
 await p.setViewportSize({width,height})
 for(const step of ['intro','cast','mode']){
  const issues=await p.evaluate(step=>{
   const click=s=>document.querySelector(s).click()
   click(({intro:'#yunReplay',cast:'#yunSkip',mode:'#yunNext'})[step])
   const failures=[]
   const choices=[...document.querySelectorAll('#localeDialog [data-lang]')]
   if(choices.length!==15)failures.push('language count')
   for(const choice of choices){
    click('#yunIntro .localeSwitch')
    choice.click()
    const visible=[...document.querySelectorAll('#yunIntro .yunLeft button,#yunIntro .yunRight button,#yunIntro .yunGo,#yunIntro .yunHeading,#yunIntro .yunBio,#yunIntro .yunRoad')].filter(e=>e.getClientRects().length)
    visible.forEach((elem,i)=>{
     const rect=elem.getBoundingClientRect()
     const key=[choice.dataset.lang,elem.id||elem.className]
     if(rect.left< -1||rect.right>innerWidth+1||rect.top<0||rect.bottom>innerHeight+1||elem.scrollWidth>elem.clientWidth+3)failures.push([...key,'overflow'])
     for(const other of visible.slice(i+1)){
      const b=other.getBoundingClientRect()
      if(rect.left<b.right-1&&rect.right>b.left+1&&rect.top<b.bottom-1&&rect.bottom>b.top+1)failures.push([...key,other.id||other.className])
     }
    })
   }
   return failures
  },step)
  assert.deepEqual(issues,[],width+'×'+height+' '+step)
 }
}
try{
 const a=await player(390,844)
 await a.p.goto(url+'en/')
 await a.verify('en')
 await a.shot('intro')
 for(const [w,h] of [[390,844],[320,568],[360,740],[844,390],[1366,768]])await fit(a.p,w,h)
 await a.hit('#yunBack')
 await a.hit('[data-yun-id="32"]')
 await a.locale('ja')
 await a.verify('ja','#yunNext')
 assert.equal(await a.p.locator('[data-yun-id="32"]').getAttribute('aria-pressed'),'true')
 await a.locale('zh')
 assert.equal(await a.p.locator('#yunNext').innerText(),'选择模式')
 await a.locale('de')
 await a.p.reload()
 await a.verify('de')
 await a.p.goto(url+'cn/')
 await a.verify('zh')
 await a.p.goto(url+'en/?lang=en')
 await a.verify('en')
 await a.hit('#yunCrew')
 await a.p.locator('#enrollName').fill('取消')
 await a.hit('[data-form=sign]')
 await a.hit('[data-a=host]')
 await a.p.waitForSelector('.roomCode strong')
 const code=await a.p.locator('.roomCode strong').textContent()
 const b=await player(390,844)
 await b.p.goto(url+'en/?lang=ar#crew='+code)
 await b.verify('ar','#enrollName')
 assert.ok((await b.p.locator('#sheet').innerText()).includes(code))
 await b.p.locator('#enrollName').fill('行游')
 await b.hit('[data-form=sign]')
 assert.equal(await b.p.locator('#joinCode').inputValue(),code)
 assert.equal(await b.p.locator('.ledgerName strong').innerText(),'行游')
 await b.hit('[data-form=join]')
 await b.p.waitForSelector('.arPanel')
 await b.shot('room-ar')
 assert.equal(await b.p.locator('.crewMember .shipmate b').first().textContent(),'取消')
 await a.hit('[data-a="party-arena/raid"]')
 await b.hit('[data-a="party-arena/join"]')
 await a.hit('.arWait .arPrimary')
 await b.p.waitForSelector('.arKey')
 await b.shot('battle-ar')
 await a.shot('battle-en')
 assert.equal(await a.p.locator('.ar-attack b').innerText(),'Strike')
 assert.equal(await b.p.locator('.ar-attack b').innerText(),'اضرب')
 assert.deepEqual(errors,[])
 console.log('Verified 225 layouts, locale persistence and a bilingual party battle.')
}finally{
 await browser.close()
 server.close()
 shop.close()
}
