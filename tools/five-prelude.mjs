// 山海行游 · an eight-bar miniature for the five instruments of 听潮阁.
// Run with node tools/five-prelude.mjs. All voices, the room and the PCM
// writer are the ones shipped in the game. No sample files or network calls.
import {duration} from '../src/prelude.js'
import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const rate=44100
const bundle=buildSync({stdin:{resolveDir:process.cwd(),contents:`
 import {prelude} from './src/prelude.js'
 import {chain} from './src/muse-sound.js'
 import {wavefile} from './src/muse-audiofile.js'
 window.renderPrelude=async ({duration,rate})=>{
  const ac=new OfflineAudioContext(2,Math.round(duration*rate),rate)
  const room=chain(ac)
  for(const v of prelude())room.tone(v.id,v.k,v.time,v.g,v.pan,v.len,2,'prelude',v.bend)
  // Only damp the very last reverberation. No new attacks in the tail.
  const gain=room.master.gain
  gain.setValueAtTime(1,duration-1.85)
  gain.linearRampToValueAtTime(0,duration-.006)
  const rendered=await ac.startRendering()
  const bytes=new Uint8Array(wavefile([rendered.getChannelData(0),rendered.getChannelData(1)],rate))
  let binary=''
  for(let j=0;j<bytes.length;j+=24576)binary+=String.fromCharCode(...bytes.subarray(j,j+24576))
  return btoa(binary)
 }
`},bundle:true,write:false}).outputFiles[0].text

const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await b.newPage()
 await p.addScriptTag({content:bundle})
 const out=Buffer.from(await p.evaluate(opts=>window.renderPrelude(opts),{duration,rate}),'base64')
 assert.equal(out.toString('ascii',0,4),'RIFF')
 assert.equal(out.readUInt16LE(22),2)
 assert.equal(out.readUInt32LE(24),rate)
 assert.equal(out.length,44+Math.round(duration*rate)*4)
 assert.ok(out.subarray(44,44+rate*4).some(x=>x!==0))
 // The game normalizes its solo export to near full scale. Leave 3.7 dB
 // of extra headroom to mix the gameplay recording over this music bed.
 for(let j=44;j<out.length;j+=2)out.writeInt16LE(Math.round(out.readInt16LE(j)*.652),j)
 assert.ok(out.subarray(-rate*.004*4).every(x=>x===0))
 mkdirSync('gallery',{recursive:true})
 writeFileSync('gallery/山海行游.wav',out)
 console.log('山海行游 ·',duration,'s ·',rate,'Hz · stereo 16-bit PCM ·',out.length,'bytes')
}finally{await b.close()}
