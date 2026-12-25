// Uses the production audio graph in a detached page. Native suspend/resume
// moves a listener through the offline render in small real audio blocks.
import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const bundle=buildSync({stdin:{resolveDir:process.cwd(),contents:`
 import {createSoundscape} from './src/soundscape.js'
 import {wavefile} from './src/muse-audiofile.js'
 import {seaSound} from './src/muse-sea.js'
 window.audio={createSoundscape,wavefile,seaSound}
`},bundle:true,write:false}).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await browser.newPage(),errors=[],traffic=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('request',req=>traffic.push(req.url()))
 await p.setContent('<button>Start</button>')
 await p.addScriptTag({content:bundle})
 const result=await p.evaluate(async preview=>{
  const sr=44100,seconds=33,ac=new OfflineAudioContext(2,sr*seconds,sr)
  const ambient=ac.createGain(),fx=ac.createGain()
  ambient.connect(ac.destination);fx.connect(ac.destination)
  const out=audio.createSoundscape(ac,ambient,fx)
  let cost=0,frames=0,beat=-1,started=0
  const profile=t=>{
   const q=t%3,i=Math.floor(t/3)
   const defaults={mode:'walk',zone:'campus',on:true,first:true,view:0,ground:6,x:0,y:6,z:22,speed:5}
   if(i===10)return null
   const pass=[
    {z:22-q*5},
    {x:q*4,z:4.8,view:q*1.2,inside:Math.min(q,1),night:1},
    {zone:'sea',mode:'boat',ground:0,y:0,x:q*10,z:68,speed:10},
    {zone:'sea',mode:'boat',ground:0,x:31+q*4,y:-1.4,z:68,submerged:true},
    {zone:'sea',mode:'wing',x:43+q*11,z:68-q*15,ground:0,y:q*18,speed:23,on:false},
    {zone:'sea',mode:'aboard',x:83,y:29,z:18,speed:0},
    {zone:'ski',mode:'ski',ground:39-q*3,x:q*3,y:39-q*3,z:-133+q*17,speed:18},
    {zone:'horse',mode:'horse',ground:5,x:-89+q*14,y:5,z:63,speed:14},
    {zone:'sword',ground:13,x:97,z:-54,y:13,speed:0},
    {ground:8,x:-80,z:-7,y:8,speed:0,night:1,view:q*Math.PI}
   ]
   return {...defaults,...pass[i]}
  }
  const cues=['draw','slash','parry','dodge','clash','sheath','bell']
  const tick=()=>{
   const t=ac.currentTime,p=profile(t)
   const before=performance.now()
   out.step(.04,p)
   if(t>=24&&t<27.5){
    const n=Math.floor((t-24)*2)
    if(n!==beat){out.sfx(cues[n],.88);beat=n}
   }
   if(t>=18.8&&t<19.6&&started===0){out.sfx('ski',.64);started++}
   cost+=performance.now()-before;frames++
  }
  tick()
  let next=ac.suspend(.04)
  const done=ac.startRendering()
  for(let i=1;i<seconds*25;i++){
   await next
   tick()
   if(i+1<seconds*25)next=ac.suspend((i+1)*.04)
   await ac.resume()
  }
  const raw=await done
  out.dispose()
  const channels=[0,1].map(k=>raw.getChannelData(k))
  const db=x=>Math.round(10*Math.log10(Math.max(1e-12,x))*10)/10
  const measure=(start,end)=>{
   const lo=Math.floor(start*sr),hi=Math.floor(end*sr)
   let ms=0,treble=0,diff=0,peak=0
   for(let i=lo;i<hi;i++){
    const l=channels[0][i],r=channels[1][i]
    ms+=.5*(l*l+r*r)
    treble+=(l-(channels[0][i-1]||0))**2
    diff+=(l-r)**2
    peak=Math.max(peak,Math.abs(l),Math.abs(r))
   }
   return {rms:db(ms/(hi-lo)),peak:db(peak*peak),edge:db(treble/(hi-lo)),width:db(diff/(hi-lo))}
  }
  const values=Object.fromEntries(['bridge','inside','boat','dive','flight','whale','ski','horse','sword','tower','pause'].map((key,i)=>[key,measure(i*3+.61,(i+1)*3-.045)]))
  let wav=''
  if(preview){
   const bytes=new Uint8Array(audio.wavefile(channels,sr))
   let binary=''
   for(let j=0;j<bytes.length;j+=24576)binary+=String.fromCharCode(...bytes.subarray(j,j+24576))
   wav=btoa(binary)
  }
  return {values,wav,ms:Math.round(cost*1000/frames)/1000}
 },!!process.env.SOUNDSCAPE_PREVIEW)
 if(result.wav)process.stdout.write(Buffer.from(result.wav,'base64'))
 else console.log(result.values,'mean control time',result.ms,'ms')
 const {pause,dive,boat,sword}=result.values
 assert.ok(pause.rms<-78,'world stayed audible after spatial(0,null)')
 assert.ok(dive.edge<boat.edge-8,'water does not attenuate high frequencies')
 assert.ok(sword.peak>-26&&sword.peak<-4,'sword impact outside target headroom')
 for(const [k,v] of Object.entries(result.values)){
  if(k!=='pause')assert.ok(v.rms>-62&&v.rms<-21&&v.peak<-4&&v.width>-82,k+' levels '+JSON.stringify(v))
 }
 // Render the public mixer as well. Drive the existing sequencer callback
 // at the audio block boundaries so its look-ahead does not use wall time.
 const buses=await p.evaluate(async()=>{
  const Real=window.AudioContext,interval=window.setInterval,cancel=window.clearInterval
  const seconds=12,sr=24000
  const ac=new OfflineAudioContext(2,sr*seconds,sr)
  let advance
  // suspend() is our block fence. Present the sequencer as running while
  // it schedules the next real block, just as a wall-clock tick would.
  window.AudioContext=function(){return new Proxy(ac,{get(target,key){
   if(key==='state')return 'running'
   const v=Reflect.get(target,key,target)
   return typeof v==='function'?v.bind(target):v
  }})}
  window.setInterval=fn=>{advance=fn;return 91}
  window.clearInterval=n=>n===91?undefined:cancel(n)
  ac.close=async()=>{}
  const sound=audio.seaSound()
  try{
   sound.mix({music:0,effects:0,ambience:0});sound.volume(1)
   sound.scene('world');sound.enable()
   function drive(i){
    const t=i/20
    if(i===2)sound.sfx('parry')
    if(i===16)sound.mix({ambience:1})
    if(i===42)sound.mix({ambience:0,effects:1})
    if(i===52)sound.sfx('slash')
    if(i===63)sound.sfx('hit')
    if(i===76){sound.mix({music:1,effects:0});sound.tideSong()}
    if(i===111)sound.mute(true)
    if(i===127){sound.mix({music:0,ambience:1});sound.mute(false);sound.scene('rest')}
    if(i===161)sound.quiet('sea')
    if(i===188)sound.mix({ambience:0})
    if(i===202){sound.scene('battle');sound.spatial(0,null);sound.mix({effects:1})}
    if(i===211)sound.sfx('clash')
    if(i===224){sound.mix({effects:0});sound.sfx('draw')}
    if(t<10)sound.spatial(.05,{zone:'campus',x:5,y:5,z:19,ground:5,rain:true})
    advance()
   }
   drive(0)
   let next=ac.suspend(.05)
   const finished=ac.startRendering()
   for(let i=1;i<seconds*20;i++){
    await next
    drive(i)
    if(i+1<seconds*20)next=ac.suspend((i+1)/20)
    await ac.resume()
   }
   const rendered=await finished
   function rms(from,to){
    const a=rendered.getChannelData(0)
    let e=0
    for(let i=Math.floor(from*sr);i<Math.floor(to*sr);i++)e+=a[i]*a[i]
    return Math.round(10*Math.log10(Math.max(1e-12,e/((to-from)*sr)))*10)/10
   }
   return {silence:rms(.09,.68),drizzle:rms(1.1,2),slash:rms(2.59,3.1),hit:rms(3.14,3.61),
    tune:rms(4.27,5.45),mute:rms(6,6.31),rain:rms(7.15,7.95),shore:rms(8.68,9.34),
    zero:rms(9.92,10.08),clash:rms(10.54,10.94),end:rms(11.67,11.91)}
  }finally{
   sound.dispose();window.AudioContext=Real;window.setInterval=interval;window.clearInterval=cancel
  }
 })
 if(!result.wav)console.log('public mixer RMS',buses)
 for(const [key,rms] of Object.entries(buses)){
  if(['silence','mute','zero','end'].includes(key))assert.ok(rms<-86,key+' leaked '+rms)
  else assert.ok(rms>-65&&rms<-11,key+' level '+rms)
 }
 // Exercise the original public API and the new mixer together on a running
 // user-activated context, including moving between unrelated activities.
 await p.evaluate(()=>document.querySelector('button').onclick=()=>{
  const a=window.demo=audio.seaSound()
  a.mix({music:.65,effects:.82,ambience:1});a.volume(.86);a.enable()
  a.scene('world');a.spatial(.016,{zone:'campus',mode:'walk',x:0,y:6,z:25,on:true})
 })
 await p.click('button')
 await p.waitForTimeout(350)
 const levels=await p.evaluate(()=>{
  demo.sfx('plank');demo.sfx('bell');demo.sfx('slash',.38)
  for(let i=0;i<4;i++){
   demo.spatial(0,null);demo.scene('study');demo.scene('world')
   demo.spatial(.02,{zone:'horse',mode:'horse',x:i,y:5,z:0,on:true})
  }
  demo.spatial(0,null);demo.scene('rest');demo.quiet('sea')
  return demo.mix({ambience:.44})
 })
 assert.deepEqual(levels,{music:.65,effects:.82,ambience:.44})
 await p.waitForTimeout(240)
 await p.evaluate(()=>{
  demo.scene('battle');demo.sfx('draw')
  demo.mix({music:0});demo.mute(true);demo.mute(false)
  demo.scene('music');demo.spatial(0,null)
  demo.dispose();demo.dispose();demo.spatial(0,null)
 })
 assert.deepEqual(errors,[])
 assert.deepEqual(traffic,[])
}finally{await browser.close()}
