import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await b.newPage({offline:true,locale:'zh-CN',reducedMotion:'reduce'})
const errors=[]
p.setDefaultTimeout(17000)
p.on('pageerror',e=>errors.push(e.message))
try{
 await p.goto(pathToFileURL('dist/沧澜书院.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 const press=k=>p.locator('[data-verse="'+k+'"]').click()
 await p.click('#start:enabled')
 await p.waitForFunction(()=>lens.world!=null)
 await p.keyboard.press('i')
 await p.waitForSelector('.vPage')
 await p.waitForTimeout(510)
 console.log('Voice list',await p.evaluate(()=>speechSynthesis.getVoices().filter(v=>v.localService&&/^zh/i.test(v.lang)).length))
 await press('read')
 if(await p.locator('[data-verse=unmute]').isVisible())await press('unmute')
 await p.waitForTimeout(390)
 console.log(await p.evaluate(()=>[speechSynthesis.speaking,document.querySelector('.vMessage').textContent]))
 await press('read')
 await p.waitForTimeout(305)
 assert.equal(await p.evaluate(()=>speechSynthesis.speaking),false)
 assert.equal(await p.locator('.vOn .pulse').count(),0)
 await press('beat');await press('line/2')
 assert.equal(await p.locator('.vOn').getAttribute('data-line'),'2')
 assert.match(await p.locator('[data-verse=beat]').textContent(),/停下/)
 await press('beat')
 if(await p.locator('[data-verse=mic]').count()){
  await press('mic')
  assert.match(await p.locator('.vConsent').textContent(),/识别服务/)
  await press('cancel')
  console.log('No real microphone used. Testing mock alternatives.')
  await p.evaluate(()=>{window.SpeechRecognition=class {
   start(){setTimeout(()=>{this.onresult?.({results:[[{transcript:'千山鸟飞绝'}]]});this.onend?.()},10)}
   abort(){}
  }})
  assert.ok(await p.evaluate(()=>window.SpeechRecognition!==window.webkitSpeechRecognition&&String(window.SpeechRecognition).includes('千山鸟飞绝')))
  await press('mic');await press('listen')
  await p.waitForSelector('.vPage h3:text("江雪")')
  await press('echo');await press('listen')
  await p.waitForSelector('.vOn[data-line="1"]')
  assert.match(await p.locator('.vMessage').textContent(),/相合/)
 }
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await b.close()}
