// Native decode and rendering of the exact WAVs through the game's mixer.
// Test profile is offline, with no patching of mixer code or user preferences.
import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const bundle=buildSync({stdin:{resolveDir:process.cwd(),contents:`
 import {foleyClips} from './src/foley-clips.js'
 import {seaSound} from './src/muse-sea.js'
 window.sound=seaSound(foleyClips)
`},bundle:true,loader:{'.wav':'dataurl'},write:false}).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const page=await browser.newPage({offline:true}),errors=[]
 page.on('pageerror',e=>errors.push(e.message)).on('request',r=>errors.push(r.url()))
 await page.addScriptTag({content:bundle})
 const result=await page.evaluate(async()=>{
  const seconds=18,sr=32000,ac=new OfflineAudioContext(2,sr*seconds,sr)
  const decode=ac.decodeAudioData.bind(ac),waiting=[],starts=[],native=ac.createBufferSource.bind(ac)
  const ids=new Map()
  ac.decodeAudioData=bytes=>{
   const promise=decode(bytes).then(buffer=>{
    ids.set(buffer,buffer.length)
    return buffer
   })
   waiting.push(promise)
   return promise
  }
  ac.createBufferSource=()=>{
   const node=native(),start=node.start.bind(node)
   node.start=(time,...rest)=>{
    if(ids.has(node.buffer))starts.push([+time.toFixed(3),ids.get(node.buffer)])
    start(time,...rest)
   }
   return node
  }
  window.AudioContext=function(){return new Proxy(ac,{get(target,key){
   if(key==='state')return 'running'
   if(key==='close')return async()=>{}
   const v=Reflect.get(target,key,target)
   return typeof v==='function'?v.bind(target):v
  }})}
  sound.mix({music:0,effects:1,ambience:0});sound.volume(1);sound.enable()
  const decoded=await Promise.all(waiting)
  const cues=new Map([
   [3,'step'],[11,'stone'],[19,'plank'],[27,'grass'],[35,'sand'],[43,'snow'],
   [52,'impact'],[64,'impact'],[76,'impact'],[88,'impact'],
   [100,'motor'],[119,'motor'],[138,'motor'],[157,'motor'],
   [176,'clang'],[208,'whoosh'],[228,'whoosh'],[250,'motor'],[270,'clang'],[290,'impact'],
   [320,'motor'],[343,'parry']
  ])
  function tick(i){
   if(i===222)sound.mix({effects:.25})
   if(i===244)sound.mix({effects:0})
   if(i===264){sound.mix({effects:1});sound.mute(true)}
   if(i===284){sound.mute(false);sound.volume(0)}
   if(i===312)sound.volume(1)
   const name=cues.get(i)
   if(name)for(let j=0;j<4;j++)sound.sfx(name)
  }
  let next=ac.suspend(.05)
  const done=ac.startRendering()
  for(let i=1;i<seconds*20;i++){
   await next
   tick(i)
   if(i+1<seconds*20)next=ac.suspend((i+1)/20)
   await ac.resume()
  }
  const buffer=await done
  const db=x=>Math.round(10*Math.log10(Math.max(x,1e-12))*10)/10
  function rms(start,end){
   let sum=0
   for(const i of [0,1]){
    const data=buffer.getChannelData(i)
    for(let sample=Math.floor(start*sr);sample<Math.floor(end*sr);sample++)sum+=data[sample]**2
   }
   return db(sum/(2*(end-start)*sr))
  }
  const levels={steps:rms(.15,2.5),impact:rms(2.6,4.94),motor:rms(5,8.65),clang:rms(8.8,9.76),
   whoosh:rms(10.4,11.07),quarter:rms(11.4,12.07),effectsOff:rms(12.45,13.1),
   mute:rms(13.43,14.1),zero:rms(14.48,15.3),restored:rms(16,16.96),parry:rms(17.15,17.87)}
  sound.dispose()
  return {levels,decoded:decoded.length,starts}
 })
 assert.deepEqual(errors,[])
 assert.equal(result.decoded,16)
 assert.equal(new Set(result.starts.map(x=>x[1])).size,16,'all 16 decoded clips were played')
 assert.equal(result.starts.length,19,'four simultaneous callbacks must produce one source')
 for(const [name,rms] of Object.entries(result.levels)){
  if(['effectsOff','mute','zero'].includes(name))assert.ok(rms< -90,name+' '+rms)
  else assert.ok(rms> -65&&rms< -14,name+' '+rms)
 }
 const attenuation=result.levels.whoosh-result.levels.quarter
 assert.ok(attenuation>10&&attenuation<14,'quarter volume '+attenuation)
 mkdirSync('tmp/lx-range',{recursive:true})
 writeFileSync('tmp/lx-range/foley.json',JSON.stringify(result,null,2))
 console.log(result)
}finally{await browser.close()}
