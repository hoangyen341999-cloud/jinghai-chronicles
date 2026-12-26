import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const root=process.argv[2]||'http://127.0.0.1:4275'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
const issues=[]
mkdirSync('review/screens',{recursive:true})
try{
for(const [path,w,h] of [['cn',1366,810],['en',390,844]]){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w<500,hasTouch:w<500})
 p.on('pageerror',e=>{issues.push(e.message);console.error(e.message)})
 p.on('response',r=>{if(!r.ok()&&r.status()!==304)issues.push(r.status()+' '+r.url().slice(0,80))})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,140))})
 const snap=async n=>p.screenshot({path:'review/screens/'+path+'-'+n+'.jpg',quality:85})
 try{
  await p.goto(root+'/'+path+'/',{waitUntil:'domcontentloaded',timeout:90000})
  await p.waitForSelector('#yunSkip',{timeout:40000})
  console.log(path,await p.evaluate(()=>[document.documentElement.lang,document.body.innerText.slice(0,120)]))
  await p.waitForTimeout(1350);await snap('intro')
  await p.click('#yunSkip');await p.click('[data-yun-id="28"]');await p.waitForTimeout(500);await snap('face')
  for(const control of ['#yunNext','[data-yun-mode=peace]','#yunEnter'])await p.click(control)
  await p.waitForSelector('#mountain:visible')
  await p.waitForTimeout(1400);await snap('world')
  console.log(path,await p.evaluate(()=>[document.documentElement.lang,document.body.innerText.slice(0,165)]))
 }catch(e){await snap('error');console.log(issues.slice(0,5));throw e}
 await p.close()
}
assert.equal(issues.length,0,issues.join(';').slice(0,360))
}finally{await browser.close()}
