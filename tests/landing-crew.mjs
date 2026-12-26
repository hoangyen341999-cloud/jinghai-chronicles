import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {token} from '../tools/sea-ledger.mjs'
const origin=process.argv[2]||'http://127.0.0.1:4277'
const second=process.argv[3]||origin
const folder=origin.includes('127.0.0.1')?'review/landing':'review/deployed'
mkdirSync(folder,{recursive:true})
const clients=[],errors=[]
const waitOpts={timeout:140000}
const suffix=token(2)
async function client(url,name,touch){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:800},hasTouch:touch,isMobile:touch})
 clients.push({browser,p})
 p.setDefaultTimeout(60000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
 await p.goto(url,{...waitOpts,waitUntil:'domcontentloaded'})
 if(!touch)await p.click('#yunCrew',waitOpts)
 await p.waitForSelector('#enrollName',waitOpts)
 await p.fill('#enrollName',name+suffix);await p.click('[data-form=sign]')
 await p.waitForSelector('#joinCode')
 console.log(await p.evaluate(()=>[document.documentElement.lang,document.title,document.querySelector('.ledgerName strong')?.textContent]))
 return p
}
const capture=(p,name)=>p.screenshot({path:folder+'/'+name+'.jpg',quality:88})
try{
 const a=await client(origin+'/cn/','星舟',false)
 await a.click('[data-a=host]');await a.waitForSelector('.roomCode')
 const invite=new URL(await a.inputValue('#crewShare')),code=await a.innerText('.roomCode strong')
 assert.equal(invite.hash,'#crew='+code)
 assert.equal(invite.origin,new URL(origin).origin)
 console.log('Invitation verified',invite.origin,invite.pathname)
 const b=await client(second+'/en/?lang=en'+invite.hash,'Wren',true)
 assert.equal(await b.inputValue('#joinCode'),code)
 await b.click('[data-form=join]');await b.waitForSelector('.roomCode')
 await a.waitForSelector('.onlineCrew .shipmate')
 await capture(b,'friends')
 // Clean mode should not report an idle character to other team members.
 await a.click('#sheet [data-a=back]')
 const peers=[]
 a.on('request',r=>{
  if(new URL(r.url()).pathname==='/room'&&r.method()==='POST'){
   const data=r.postDataJSON()
   if(data.op==='pulse')peers.push(data.mode)
  }
 })
 await a.click('#screenClear');await a.waitForSelector('html.clearScene')
 await a.waitForTimeout(2900)
 await a.click('#screenClear')
 assert.ok(peers.length&&peers.every(v=>v!=='away'),'party presence during clean screen')
 await a.click('#excursions [data-a=party]')
 await a.waitForSelector('.onlineCrew .shipmate')
 console.log('Clean screen retained active membership')

 await a.click('[data-a="party-arena/raid"]')
 await b.click('[data-a="party-arena/join"]')
 await a.click('[data-arena=start]')
 await b.waitForSelector('[data-arena=attack]:visible')
 await a.waitForTimeout(4750)
 await a.keyboard.down('j')
 await b.tap('[data-arena=attack]')
 await a.waitForTimeout(1300)
 await capture(a,'raid');await capture(b,'mobile')
 await a.keyboard.up('j')
 console.log('Browser raid started',errors.slice(0,6))
 assert.equal(errors.length,0,errors.slice(0,5).join(','))
} catch(e){console.log('issues',errors.slice(0,10));for(const [i,{p}] of clients.entries())await capture(p,'failure'+i).catch(()=>{});throw e}
finally{for(const c of clients)await c.browser.close()}
