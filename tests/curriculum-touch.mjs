// Mobile integration through the regular 六艺谱. No QA state or direct entry.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
p.setDefaultTimeout(12000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const dir='tmp/lessons/'
fs.mkdirSync(dir,{recursive:true})
const capture=async name=>p.screenshot({path:dir+'touch-'+name+'.jpg',quality:93})
const el=selector=>p.locator(selector+':visible:not([inert] *)').first()
const tap=selector=>el(selector).tap()
const cmd=k=>tap('[data-cu="'+k+'"]')
const action=k=>tap('[data-a="'+k+'"]')
async function start(){
 await tap('#start')
 if(await el('[data-a=stop]').isVisible())await action('stop')
 await action('learn')
}
try{
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href)
 await start()
 await action('chapters/shu')
 await tap('[data-lesson="1"]')
 const session=await p.context().newCDPSession(p)
 const canvas=el('.cu-paper canvas')
 const bounds=await canvas.boundingBox()
 for(let i=0;i<=8;i++)await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',
  touchPoints:[{x:bounds.x+bounds.width*(.14+.089*i),y:bounds.y+bounds.height*(.52-.005*i)}]})
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await p.waitForSelector('.cu-finale')
 await cmd('collect');await p.waitForSelector('.cu-kept:not(:empty)')
 await capture('hand')
 await cmd('map');await cmd('back')
 await p.reload()
 await start()
 await action('chapters/shu')
 assert.equal(await el('[data-lesson="1"] small').innerText(),'续第二幕')
 await cmd('suggest')
 assert.ok((await el('.cu-task h2').innerText()).includes('二'))
 await cmd('back');await cmd('back')
 for(const key of ['li','music','archery','ward','math']){
  await action('learn');await action('chapters/'+key)
  await tap('[data-lesson="10"]')
  await cmd('hint')
  assert.equal(await el('.cu-tell').getAttribute('data-cue'),'help')
  await capture(key)
  await cmd('restart');await cmd('back');await cmd('back')
 }
 assert.deepEqual(errors,[])
 console.log('Six standard entry points, real touchstroke, collecting a work, checkpoint across reload, hints, restart and exit passed.')
}catch(e){console.error(errors);await capture('failure');throw e}finally{await b.close()}
