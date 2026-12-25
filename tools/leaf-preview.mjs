// Offline capture of gameplay. Only the video recorder advances display time
// by one fixed frame. This is not an endurance or frame-rate benchmark.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const temp='tmp/leaf/reel',dest='gallery/一叶听雪.mp4',fps=24
fs.mkdirSync(temp,{recursive:true})
function mux(){
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-start_number','0','-i',temp+'/%04d.jpg','-i','gallery/山海行游.wav','-t','24','-map','0:v','-map','1:a','-vf','fade=t=out:st=23.58:d=0.42','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-threads','3','-preset','fast','-c:a','aac','-b:a','192k','-af','atempo=0.927,apad,afade=t=out:st=22.8:d=1.2','-movflags','+faststart',dest])
}
if(process.argv.includes('--mux')){mux();process.exit()}
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
let index=0,age=0
try{
 const p=await b.newPage({viewport:{width:1440,height:810}})
 const grab=await p.context().newCDPSession(p)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message)).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
 const start=Date.now()
 await p.clock.install({time:new Date(start)})
 await p.clock.pauseAt(new Date(start+500))
 await p.goto(pathToFileURL(process.argv[2]||'dist/沧澜书院.html').href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:65})
 async function advance(n=1){
  for(let i=0;i<n;i++){
   await p.clock.fastForward(Math.round((age+1)*1000/fps)-Math.round(age*1000/fps));age++
  }
 }
 async function record(scene,n,step=async()=>{}){
  console.log(scene,index)
  for(let j=0;j<n;j++,index++){
   await step(j);await advance()
   if(process.argv.includes('--sample')&&j!==0&&j!==n-1&&j!==Math.floor(n/2)) continue
   const cap=await grab.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(temp+'/'+String(index).padStart(4,'0')+'.jpg',Buffer.from(cap.data,'base64'))
  }
 }

 // Footage is cut between selected stretches of one continuous descent.
 await p.addStyleTag({content:`#pilot,#callout{visibility:hidden!important}
  #caption{position:fixed;left:4%;bottom:6%;z-index:10;color:#fffaeb;font:600 39px "Songti SC",serif;letter-spacing:.14em;text-shadow:0px 2px 4px #031a1e,0 2px 17px #00142f}
  #caption small{display:block;letter-spacing:.2em;color:#fff3bb;font:600 18px "Songti SC",serif;padding:0 0 12px}`})
 await p.evaluate(()=>{
  const caption=document.createElement('div');caption.id='caption';document.body.append(caption)
  window.tag=name=>{caption.hidden=!name;caption.innerHTML='<small>鲸 海 纪 元　 /　一 叶 听 雪</small>'+name}
  window.tap=key=>document.querySelector('button[data-a="'+key+'"]:not([inert] *)').click()
  lens.s.muted=true;lens.s.quality='high';lens.s.started=true;lens.start()
  lens.world.go('tree',true);lens.world.p.view=2.78
  lens.open('tree','new')
  document.querySelector('.oakwrite textarea').value='风经过山岗的时候，\n会不会也想停下来，听一会儿雪？'
  tap('keep')
  tag('无言树下')
 })
 await record('一叶',48,j=>p.evaluate(j=>{lens.world.p.view=2.71+j*.003},j))
 await p.evaluate(()=>{lens.open('tree');tag('')})
 await record('拾起',48)
 await p.evaluate(()=>{tap('drift');tap('drift');tag('随风放走')})
 await record('放走',72,j=>p.evaluate(j=>{lens.world.p.pitch=-.18+Math.max(0,j-29)*.008},j))
 await p.evaluate(()=>{
  lens.open('roam');tap('course/ski');tap('race/roam');tap('race/start')
  window.key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
  key('KeyW',true)
  let last=''
  function steer(){
   const c=lens.course
   if(c?.phase!=='race')return
   const dx=(c.featureX??0)-c.x
   const button=dx<-.43?'ArrowLeft':dx>.43?'ArrowRight':''
   if(button!==last){
    if(last)key(last,false)
    if(button)key(button,true)
    last=button
   }
   requestAnimationFrame(steer)
  }
  steer()
  tag('雪照松原　·　巡山')
 })
 async function reach(d){
  const pos=()=>p.evaluate(()=>lens.course.z)
  let z=await pos(),count=0
  while(z<d){
   await p.clock.fastForward(120)
   z=await pos()
   if(count++>1250)throw Error('stopped at '+z)
  }
 }
 await reach(6)
 await record('追随',96,j=>p.evaluate(j=>{
  if(j===12)key('Space',true)
  if(j===33)key('Space',false)
 },j))
 await p.evaluate(()=>{key('KeyH',true);tag('晴岚冰峡')})
 await reach(591)
 await record('分岔',72)
 await p.evaluate(()=>{key('KeyC',true);key('KeyC',false);key('KeyC',true);key('KeyC',false);tag('夕照丹崖　·　第一人称')})
 await reach(2024)
 await record('丹崖',60)
 await p.evaluate(()=>{key('KeyC',true);key('KeyC',false);tag('月隐星谷')})
 await reach(2587)
 await record('星谷',60)
 await p.evaluate(()=>{
  lens.resume();lens.rest('portrait','whale')
  const g=lens.world.glass
  g.size({x:0,y:0,area:.81});g.select('whale');g.near()
  tag('星鲸凝眸')
 })
 await advance(9)
 await record('眼睛',48,j=>p.evaluate(j=>{const g=lens.world.glass;g.turn(.31,0);if(j===8)g.react()},j))
 await p.evaluate(()=>{
  const g=lens.world.glass;g.select('whale');g.turn(36,-24);g.zoom(-.76);tag('鲸背花屿')
 })
 await advance(5)
 await record('鲸背',72,j=>p.evaluate(j=>{lens.world.glass.turn(-.68,.18)},j))
 assert.equal(index,576);assert.deepEqual(errors,[])
 if(!process.argv.includes('--sample'))mux()
}finally{await b.close()}
