import { buildSync } from 'esbuild'
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { writeFileSync,mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
mkdirSync('tmp',{recursive:true})
// Render the shipping audio graph offline at three common device rates.
// This checks peak level, stereo energy, release tails and generated voices.
const bundle=buildSync({stdin:{contents:`
 import {chain,chord} from './src/muse-sound.js'
 import {seaSound} from './src/muse-sea.js'
 window.seaSound=seaSound
 window.render=async(rate,part)=>{
  const secs=8.8
  const ac=new OfflineAudioContext(2,Math.round(rate*secs),rate),room=chain(ac)
  room.master.gain.value=.85
  const start=.15
  if(part==='band'){
   const line=[0,2,3,4,6,5,4,3,2,1,0,2,4,5,3,0]
   const notes=line.map((n,j)=>(1<<n)|(j%4===0?1<<21:0)|(j%2===0?1<<(7+(n+3)%6):0)|(j%4===0?1<<(n+14):0))
   const song={beat:88,notes}
   for(let j=0;j<notes.length;j++)chord(room,song,j,start+j*30/song.beat)
  }else if(part==='voices'){
   for(let [i,k] of [0,2,3,4,5,6,4,3,2,0].entries())room.tone(0,k,start+i*.21,.62,(i-4)*.07,2.16)
   for(let [i,k] of [0,3,5].entries())room.tone(1,k,start+2.82+i*.52,.43,.19,i===2?1.36:.62)
   for(let [i,k] of [3,5,8].entries())room.tone(2,k,start+5.39+i*.38,.36,-.17,2.8)
  }
  const result=await ac.startRendering()
  const l=result.getChannelData(0),r=result.getChannelData(1)
  let peak=0,rms=0,sides=0,reverb=0,silence=0
  const samples=new Int16Array(2*l.length)
  for(let i=0;i<l.length;i++){
   const x=l[i],y=r[i]
   peak=Math.max(peak,Math.abs(x),Math.abs(y))
   rms+=x*x+y*y;sides+=(x-y)**2
   if(i>l.length-rate)reverb+=x*x+y*y
   if(i<rate*.1)silence+=x*x+y*y
   samples[2*i]=x*32767;samples[2*i+1]=y*32767
  }
  const bytes=new Uint8Array(samples.buffer)
  let bin=''
  for(let i=0;i<bytes.length;i+=24576)bin+=String.fromCharCode(...bytes.subarray(i,i+24576))
  return {pcm:btoa(bin),peak,rms:Math.sqrt(rms/(l.length*2)),sides:Math.sqrt(sides/rms),reverb:Math.sqrt(reverb/(rate*2)),silence}
 }`,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await b.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<button>sound</button>')
 await p.addScriptTag({content:bundle})
 for(let [rate,part] of [[32000,'band'],[44100,'voices'],[48000,'band']]){
  const {pcm,...checks}=await p.evaluate(([rate,part])=>window.render(rate,part),[rate,part])
  console.log(rate,part,...Object.entries(checks).map(([k,v])=>k+'='+v.toFixed(5)))
  assert.ok(checks.peak<.998&&checks.peak>.08)
  assert.ok(checks.rms>.009&&checks.rms<.27)
  assert.ok(checks.sides>.1&&checks.sides<1.3)
  assert.ok(checks.reverb<checks.rms*.8)
  assert.equal(checks.silence,0)
  if(process.env.MUSE_AUDIO){
   const samples=Buffer.from(pcm,'base64'),header=Buffer.alloc(44)
   header.write('RIFF');header.writeUInt32LE(samples.length+36,4);header.write('WAVEfmt ',8)
   header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
   header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*4,28)
   header.writeUInt16LE(4,32);header.writeUInt16LE(16,34);header.write('data',36)
   header.writeUInt32LE(samples.length,40)
   writeFileSync('tmp/muse-'+part+'.wav',Buffer.concat([header,samples]))
  }
 }
 // Also exercise the real-time context and transitions.
 await p.evaluate(()=>document.querySelector('button').onclick=()=>{
  window.s=window.seaSound()
  s.enable();s.volume(.68);s.mute(false);s.scene('world')
 })
 await p.click('button')
 for(const scene of ['title','night','study','battle','music','rest','show']){
  await p.evaluate(scene=>s.scene(scene),scene);await p.waitForTimeout(280)
 }
 assert.equal(await p.evaluate(()=>s.play({name:'明月',beat:86,notes:[2,64,0,32,0,256,0,0]})),true)
 await p.waitForTimeout(3420)
 await p.evaluate(()=>{for(const k of ['note','hit','good','tap','wind','whale','win','fail'])s.sfx(k,1);s.stop();s.mute(true);s.dispose()})
 assert.deepEqual(errors,[])
}finally{await b.close()}
