import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {castList,castByCode} from '../src/cast.js'
import {hasPlate} from '../src/full-plates.js'
import {tutors,aides} from '../src/mentors.js'
const version=JSON.parse(fs.readFileSync('package.json')).version
const out='tmp/lingqi/'
fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const phone=process.argv.includes('--mobile')
 const p=await b.newPage({offline:true,viewport:phone?{width:390,height:844}:{width:1440,height:880},hasTouch:phone,isMobile:phone})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,700))})
 p.on('console',m=>{if(m.type()==='error')console.log('console:',m.text().slice(0,200))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(24000)
 const shot=k=>p.screenshot({path:out+(phone?'phone-':'')+k+'.jpg',quality:94})
 const act=k=>p.locator('[data-qy="'+k+'"]').click()
 const ready=k=>p.waitForFunction(k=>document.querySelector('#qyTheatre')?.dataset.ready===k,k)
 await p.goto(pathToFileURL('dist/剑气长城-v'+version+'.html').href+'#qa')
 await p.waitForSelector('#start:enabled')
 await p.waitForTimeout(900)
 await shot('title')
 await p.click('#codex-open')
 await ready('N04')
 await p.waitForTimeout(700)
 await shot('codex')
 assert.equal(await p.locator('[data-qy^="view/"]').count(),25)
 await act('tab/1')
 await ready(tutors[0].code)
 assert.equal(await p.locator('[data-qy^="view/"]').count(),12)
 await act('view/N02')
 await ready('N02')
 await act('orbit')
 await p.waitForTimeout(730)
 await act('orbit')
 await shot('teachers')
 await act('source')
 assert.ok(await p.locator('.qyReference').isVisible())
 await p.waitForFunction(()=>document.querySelector('.qyReference').naturalHeight===1536)
 await act('near')
 await p.waitForFunction(()=>document.querySelector('.qyReference').alt.includes('面容近照'))
 await act('source')
 const thumbs=new Map()
 if(!phone&&!process.argv.includes('--quick')){
  for(const [i,k] of ['N','M','F','B'].entries()){
   await act('tab/'+(2+i))
   const list=castList.filter(c=>c.code[0]===k)
   await ready(list[0].code)
   for(const v of list){
    if(v!==list[0])await p.evaluate(c=>document.querySelector('[data-qy="view/'+c+'"]').click(),v.code)
    await ready(v.code)
    const pic=await p.evaluate(i=>{
     atelierShot({yaw:i%2===0?.165:-.185,zoom:1.187,y:1.51,pose:'calm',t:.81})
     return document.querySelector('#qyTheatre canvas').toDataURL('image/jpeg',.95).split(',')[1]
    },v.id)
    if(hasPlate(v.id))for(const [label,yaw] of [['front',.059],['back',Math.PI+.11]]){
     const data=await p.evaluate(yaw=>{
      atelierShot({yaw,zoom:3.94,y:.866,pitch:.016,pose:'calm',t:1.14})
      return document.querySelector('#qyTheatre canvas').toDataURL('image/jpeg',.97).split(',')[1]
     },yaw)
     await sharp(Buffer.from(data,'base64')).resize(768,1152).webp({quality:89}).toFile(out+v.code+'-'+label+'.webp')
    }
    const jpg=Buffer.from(pic,'base64')
    fs.writeFileSync(out+v.code+'.jpg',jpg)
    const f=await sharp(jpg).resize(350,422).jpeg({quality:94}).toBuffer()
    thumbs.set(v.code,f)
    console.log(v.code,v.name,jpg.length)
   }
  }
  async function board(codes,name,cols){
   const list=codes.map((k,i)=>({input:thumbs.get(k),left:i%cols*354,top:Math.floor(i/cols)*426}))
   await sharp({create:{width:cols*354-4,height:Math.ceil(codes.length/cols)*426-4,channels:3,background:'#102f32'}}).composite(list).jpeg({quality:93}).toFile(out+name+'.jpg')
  }
  await board([...thumbs.keys()].filter(n=>'MF'.includes(n[0])),'twenty',5)
  await board([...thumbs.keys()].filter(n=>'N'.includes(n[0])),'locals',5)
  await board([...thumbs.keys()].filter(n=>'B'.includes(n[0])),'guests',4)
  await board([...tutors,...aides].map(x=>x.code),'tutors',6)
 }
 for(const [i,code] of [[3,'M03'],[4,'F04']]){
  await act('tab/'+i)
  await act('view/'+code)
  await ready(code)
  await shot(code+'-try')
 }
 await act('try')
 await p.waitForFunction(()=>!!window.atelierShot&&window.lens?.course?.pack===8)
 await p.waitForTimeout(620)
 await shot('mirror')
 assert.equal(await p.evaluate(()=>lens.course.face.likeness),castByCode('F04').id)
 assert.equal(await p.locator('.mr-grid .mr-thumb').count(),10)
 const click=k=>p.click('[data-mr="'+k+'"]')
 await click('pack/7')
 await click('region/20')
 assert.equal(await p.evaluate(()=>lens.course.face.likeness),20)
 await click('tab/2')
 await p.locator('[data-face="eyeWidth"]').evaluate(el=>{
  el.value=71
  for(const name of ['input','change'])el.dispatchEvent(new Event(name,{bubbles:true}))
 })
 await click('save')
 await p.waitForFunction(()=>lens.mode==='title')
 await p.reload()
 await p.waitForSelector('#start:enabled')
 const face=await p.evaluate(()=>lens.s.modes.visage.face)
 assert.equal(face.eyeWidth,71)
 assert.equal(face.likeness,20)
 await p.click('#start')
 await p.waitForFunction(()=>lens.world?.fieldKit?.hero)
 await p.waitForTimeout(1250)
 await shot('world')
 assert.deepEqual(errors,[])
 console.log('Saved, reloaded, entered game',face.likeness,face.eyeWidth)
}finally{await b.close()}
