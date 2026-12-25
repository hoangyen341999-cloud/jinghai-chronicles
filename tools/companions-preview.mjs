// Record the same 3D scenes as the photo button. Step the simulation between
// frames so encode time does not affect motion. Audio is a saved in-game duet.
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,writeFileSync} from 'node:fs'
const width=1600,height=1000,fps=24
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
let encoder
try{
 const p=await b.newPage({viewport:{width,height}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 await p.goto(new URL('../dist/沧澜书院.html#qa',import.meta.url).href)
 await p.waitForFunction(()=>window.lens?.world&&!document.querySelector('#start').disabled)
 const t=Date.now()
 await p.clock.install({time:new Date(t)})
 await p.clock.pauseAt(new Date(t+500))
 await p.evaluate(()=>{
  lens.s.muted=true;lens.start();lens.world.stop();lens.rest('portrait')
  lens.world.glass.size({x:0,y:0,area:.805})
 })
 mkdirSync('tmp/film',{recursive:true})
 encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-i','gallery/逐浪·等你换气的海.wav','-map','0:v','-map','1:a','-c:v','libx264','-crf','16','-threads','3','-c:a','aac','-b:a','192k','-af','afade=t=out:st=15:d=0.96','-pix_fmt','yuv420p','-movflags','+faststart','gallery/鲸海同行.mp4'],{stdio:['pipe','ignore','inherit']})
 const exit=once(encoder,'close')
 for(let i=0;i<16*fps;i++){
  const uri=await p.evaluate(({i,fps})=>{
   const w=lens.world,g=w.glass
   const click=a=>document.querySelector('.mirror [data-a="'+a+'"]').click()
   function pose(a){
    g.select('hero');click(a)
    for(let f=0;f<12;f++)w.draw(1/24)
   }
   if(i===0){g.select('together');g.turn(12,0)}
   if(i<66)g.turn(-.52,0)
   if(i===66){g.select('whale');g.turn(12,0)}
   if(i>=66&&i<107)g.turn(-.75,0)
   if(i===107){g.near();for(let f=0;f<12;f++)w.draw(1/24)}
   if(i===121)g.react()
   if(i===145){g.select('cat');g.turn(-99,4)}
   if(i===158)g.react()
   if(i===173)pose('ppose/wonder')
   if(i===191)click('ppose/joy')
   if(i===213)pose('pitem/flute')
   if(i===222)click('pact/wave')
   if(i===262){pose('pcolor/0');g.zoom(-1)}
   if(i>=262&&i<301)g.turn(.93,0)
   if(i===301){g.select('together');g.turn(-27,0)}
   if(i>=301)g.turn(.56,0)
   if(i===321)g.react()
   w.draw(1/fps)
   return w.renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]
  },{i,fps})
  const chunk=Buffer.from(uri,'base64')
  if(i%16===8){console.log(i);writeFileSync('tmp/film/'+i+'.jpg',chunk)}
  if(!encoder.stdin.write(chunk))await once(encoder.stdin,'drain')
 }
 encoder.stdin.end()
 const [code]=await exit
 if(code||errors.length)throw Error('Video export '+code+' '+JSON.stringify(errors))
}finally{encoder?.stdin.end();await b.close()}
