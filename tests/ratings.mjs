// Ephemeral fixtures only, never displayed as player feedback.
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:1240,height:917}})
 p.setDefaultTimeout(5700)
 p.on('pageerror',e=>errors.push(e.message)).on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('external request')})
 await p.goto(new URL('../review/试玩回执.html',import.meta.url).href)
 await p.locator('#roles label').nth(1).click()
 await p.selectOption('#duration',{index:3})
 await p.selectOption('#again','想')
 for(let i=0;i<9;i++)await p.locator('.trait').nth(i).locator('label').nth(i===2?9:10).click()
 await p.locator('#view').click()
 await p.check('#accepted')
 const a=p.waitForEvent('download');await p.click('#download')
 const file=await a,bytes=readFileSync(await file.path())
 const md=bytes.toString('utf8')
 await p.goto(new URL('../review/十项口碑.html',import.meta.url).href)
 await p.screenshot({path:'tmp/summit/ratings-blank.jpg'})
 const value=k=>p.locator('#'+k).textContent()
 assert.equal(await value('n'),'—')
 const data=Array.from({length:5},(_,i)=>({name:'fixture-'+i+'.md',mimeType:'text/markdown',buffer:i===0?bytes:Buffer.from(md.replace('9 分','10 分').replace('家长','熟手'))}))
 data.push({name:'bad.md',mimeType:'text/markdown',buffer:Buffer.from('<img onerror=x>')})
 await p.setInputFiles('#pick',data)
 await p.waitForFunction(()=>document.querySelector('#count').textContent==='5')
 assert.equal(await value('n'),'8 / 10')
 assert.equal(await value('again'),'5 / 5')
 assert.equal(await p.locator('.low strong').innerText(),'9.80')
 assert.equal(await p.locator('.good').count(),8)
 assert.equal(await p.locator('img').count(),0)
 await p.selectOption('#role','家长');assert.equal(await value('count'),'1')
 await p.selectOption('#time',{index:2});assert.equal(await value('count'),'0')
 await p.selectOption('#time',{index:1})
 await p.check('#sort');assert.equal(await p.locator('.name').first().innerText(),'操作手感')
 for(const width of [320,390,690,1280]){
  await p.setViewportSize({width,height:780})
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
 await p.click('#clear');assert.equal(await value('count'),'0')
 assert.deepEqual(errors,[]);console.log('PASS · offline roundtrip, missing scores, 9.80 boundary, filters, 4 viewports, reset')
}finally{await b.close()}
