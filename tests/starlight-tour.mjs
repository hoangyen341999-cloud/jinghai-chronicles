import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const variant=process.argv.includes('--animal')?'beast':process.argv.includes('--hair')?'tress':''
const out='tmp/starlight-tour'+(variant?'-'+variant:'')
fs.mkdirSync(out,{recursive:true})
const mobile=process.argv.includes('--mobile'),quiet=process.argv.includes('--quiet')
const css=fs.readdirSync('src').filter(x=>x.endsWith('.css')).sort().map(x=>fs.readFileSync('src/'+x,'utf8')).join('\n')
const result=await build({stdin:{contents:`
import {ashCurtain} from './src/ashes.js'
import {facePresets} from './src/visage.js'
const dark=document.querySelector('.sqNight')
const face={...facePresets[${mobile?9:3}].face,body:{gender:${mobile?0:1},height:${mobile?100:32},muscle:${mobile?90:30}}}
${variant==='beast'?'face.animal=5':variant==='tress'?'face.tress={style:3,length:100,density:100,stiff:65}':''}
window.ash=ashCurtain(document.querySelector('.sqAsh'),{color:'#b4414e',costume:'${mobile?'round':'rose'}',quality:'${mobile?'lite':'full'}',modes:{visage:{face},siege:{last:'${mobile?'forge':'sword'}',cycle:2}}})
window.begin=()=>{ash.end(dark);window.time=0}
window.advance=t=>{ash.finish(dark,t-time);window.time=t}
`,resolveDir:process.cwd()},bundle:true,minify:true,write:false,target:'es2020',loader:{'.webp':'dataurl','.png':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile,reducedMotion:quiet?'reduce':'no-preference',offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,900))})
 p.on('console',m=>{if(['warning','error'].includes(m.type())){console.log(m.text().slice(0,460));if(m.type()==='error'||m.text().includes('终幕'))errors.push(m.text().slice(0,120))}})
 await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="sqWatch"><canvas hidden class="sqAsh"></canvas><div class="sqNight"><div class="sqWhite"><button class="sqAgain" data-watch="restart">重走此日</button></div><button class="sqEcho" data-watch="echo"><i></i></button></div></div>')
 await p.addScriptTag({content:result.outputFiles[0].text})
 await p.evaluate(()=>begin())
 const again=p.locator('[data-watch=restart]')
 const times=[0,2.4,4.2,5.1,6.32,7.45,8.22,9.3,10.3,10.9,11.7,12.38,13.8,15.2,16.5]
 const areas={}
 for(const t of times){
  areas[t]=await p.evaluate(t=>{
   advance(t)
   const hero=document.querySelector('.stHero')
   if(!hero)return 0
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=192
   const c=canvas.getContext('2d')
   c.drawImage(hero,0,0,192,192)
   const pixels=c.getImageData(0,0,192,192).data
   let n=0
   for(let i=3;i<pixels.length;i+=4)n+=pixels[i]>230
   return n
  },t)
  assert.equal(await again.isEnabled(),t>=16)
  assert.equal(await again.isVisible(),t>=16)
  await p.screenshot({path:out+'/'+(mobile?'m-':'')+t+'.jpg',type:'jpeg',quality:93})
 }
 assert.ok(areas[0]>areas[5.1]&&areas[5.1]>500,JSON.stringify(areas))
 assert.ok(areas[8.22]>100&&areas[10.3]>50,JSON.stringify(areas))
 assert.ok(areas[13.8]<10,JSON.stringify(areas))
 assert.equal(await p.locator('.stHero').count(),0)
 await p.setViewportSize({width:568,height:320})
 await p.evaluate(()=>advance(17))
 await p.screenshot({path:out+'/short.jpg'})
 await p.evaluate(()=>{ash.clear();begin();advance(8.2);ash.clear()})
 assert.equal(await p.locator('[data-star-layer]').count(),0)
 assert.equal(await p.locator('[data-watch=echo]').isEnabled(),true)
 assert.deepEqual(errors,[])
 console.log('Starlight sequence, replay and cleanup passed')
}finally{await browser.close()}
