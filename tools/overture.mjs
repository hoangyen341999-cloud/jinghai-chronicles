// A forty-second arrangement of the in-game score, including the phrases
// reworked in the listening pavilion during the second playthrough.
import {buildSync} from 'esbuild'
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const bundle=buildSync({stdin:{contents:`
import {ambientPlan} from './src/muse-sea.js'
import {chain,chord} from './src/muse-sound.js'
window.overture=async song=>{
 const rate=44100,ac=new OfflineAudioContext(2,rate*40,rate)
 const room=chain(ac)
 room.master.gain.value=.864
 const motif=(scene,bars,t0,beat,volume,skip=0)=>{
  for(let j=0;j<8*bars;j++){
   for(const [v,k,g,p,d,delay,bend] of ambientPlan(scene,j+skip)){
    room.tone(v,k,t0+j*30/beat+delay,g*volume,p,d,0,'bg',bend)
   }
  }
 }
 motif('world',4,.06,96,.91,0)
 for(let i=0;i<2;i++)room.tone(5,-6+i*3,2.58+i*.61,.21,.13,2.56)
 for(let i=0;i<4;i++)room.tone(2,i*2+2,7.29+.074*i,.125+i*.017,.21,2.2)
 motif('battle',4,10,120,1)
 for(let t of [10.66,11.9,13.13,15.87]){
  room.tone(6,0,t,.28,-.21,.45)
  room.tone(4,3,t+.22,.24,.25,.28);room.tone(3,-4,t+.23,.31,.31,.55)
 }
 motif('study',2,18,80,1.25)
 const string=[0,2,3,5,6,5,4,2,3,0]
 for(let i=0;i<string.length;i++)room.tone(0,string[i],21.06+i*.3,.28,(i-4)*.08,1.51)
 motif('show',2,24,96,.8,32)
 room.tone(5,-6,24.12,.25,-.24,3.2)
 const score={...song,beat:96}
 score.notes.forEach((_,i)=>chord(room,score,i,29+i*.3125))
 for(let j=0;j<4;j++)room.tone(7,[-9,-10,-12,-9][j],29+j*2.5,.174,.18,2.12)
 for(let i=0;i<5;i++)room.tone(i<3?0:2,[0,3,4,8,10][i],35.72+i*.108,.12,.18,2.6)
 const raw=await ac.startRendering()
 const l=raw.getChannelData(0),r=raw.getChannelData(1)
 const out=new Int16Array(l.length*2)
 for(let i=0;i<l.length;i++){
  const amp=Math.min(1,i/950,(l.length-i)/65500)
  out[i*2]=amp*32766*l[i];out[i*2+1]=amp*32766*r[i]
 }
 const bytes=new Uint8Array(out.buffer)
 let bin=''
 for(let i=0;i<bytes.length;i+=24576)bin+=String.fromCharCode(...bytes.subarray(i,i+24576))
 return btoa(bin)
}`,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await b.newPage()
 await p.setContent('<main></main>');await p.addScriptTag({content:bundle})
 const song=JSON.parse(fs.readFileSync('gallery/航迹改编.json'))[0]
 const out=await p.evaluate(s=>window.overture(s),song)
 const bytes=Buffer.from(out,'base64')
 fs.mkdirSync('tmp/edit',{recursive:true})
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','s16le','-ar','44100','-ac','2','-i','pipe:0','-af','loudnorm=I=-16:TP=-2:LRA=8','-ar','44100','tmp/edit/score.wav'],{input:bytes})
 if(fs.existsSync('tmp/edit/reel.mp4'))execFileSync('ffmpeg',['-loglevel','error','-y','-i','tmp/edit/reel.mp4','-i','tmp/edit/score.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','224k','-movflags','+faststart','gallery/山海四十秒.mp4'])
}finally{await b.close()}
