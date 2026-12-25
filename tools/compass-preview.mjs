// Offline capture of gameplay. Only the video recorder advances display time
// by one fixed frame. This is not an endurance or frame-rate benchmark.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const temp='tmp/octave/reel',dest='gallery/八方归海.mp4',fps=24
fs.mkdirSync(temp,{recursive:true})
function mux(){
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-start_number','0','-i',temp+'/%04d.jpg','-i','gallery/山海行游.wav','-t','22','-map','0:v','-map','1:a','-vf','fade=t=out:st=21.58:d=0.42','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-threads','3','-preset','fast','-c:a','aac','-b:a','192k','-af','afade=t=out:st=20.8:d=1.2','-movflags','+faststart',dest])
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

 // Camera marks and costume changes for the trailer. All frames are rendered in the game.
 await p.addStyleTag({content:`#pilot,#callout,.wh-show header,.wh-show .wh-lower{display:none!important}
  body::after{content:'';position:fixed;pointer-events:none;inset:0;background:linear-gradient(0deg,#0012229c,transparent 23%)}
  #locationTag{position:fixed;left:5%;bottom:6%;z-index:10;color:#fff3d1;font:600 41px "Songti SC",serif;letter-spacing:.14em;text-shadow:0px 2px 5px #071224}
  #locationTag small{display:block;letter-spacing:.22em;color:#ffe4a1;font:600 19px "Songti SC",serif}`})
 await p.evaluate(()=>{
  const label=document.createElement('div');label.id='locationTag';document.body.append(label)
  window.tag=name=>{label.hidden=!name;label.innerHTML='<small>鲸 海 纪 元　 /　八 方 归 海</small>'+name}
  lens.s.muted=true;lens.s.quality='high';lens.s.started=true
  lens.s.cape={mark:'lotus',cut:'cloud',hem:'key',trim:'#82ecdb',thread:'#ffd686'}
  lens.s.color='#125468';lens.start()
  lens.world.overview();tag('八卦照山海')
 })
 await advance(6)
 await record('阴阳双鱼',84,async j=>{if(j===25)await p.evaluate(()=>lens.world.listenDial())})
 async function mount(id){
  await p.evaluate(id=>{
   const w=lens.world;w.go('sword',true);w.trek.action(id);w.trek.action('stop')
   window.track=(n)=>{
    Object.assign(w.p,{x:-80.5-(id==='crane'?5:2)*n,z:-34-9*n,y:39.2+1.85*n,view:.16+.46*n,
     yaw:id==='dragon'?2.91+.25*n:-1.45+.43*n,pitch:-.126+.063*n,zoom:id==='dragon'?8.86-n:7.95-n,approach:3,vx:0,vz:0,vy:0,boat:false,on:false})
   }
   track(0);tag(id==='dragon'?'青龙入云':'鹤过照雪')
  },id)
  await advance(5)
 }
 await mount('crane')
 await record('仙鹤',60,j=>p.evaluate(n=>track(n),j/60))
 await p.evaluate(()=>{tag('');lens.enter('li',true)})
 await advance(5)
 await record('乾礼十关',48)
 await p.evaluate(()=>{lens.exit();lens.quest.act('palace');lens.world.p.pitch=.055;tag('北海龙宫')})
 await advance(3)
 await record('游宫',84,j=>p.evaluate(n=>{
  const w=lens.world
  w.diveEye.set(.24*Math.sin(n*5),2.94+.25*n,-12.08-6.28*n)
  w.p.pitch=.085+.095*n
 },j/84))
 await p.evaluate(()=>{lens.world.palace('dragon');tag('深海正殿')})
 await advance(4)
 await record('龙珠匣',24)
 await p.evaluate(()=>{tag('');lens.quest.act('unseal')})
 assert.equal(await p.evaluate(()=>lens.modal),'treasury')
 await record('开匣取鳞',144)
 await p.evaluate(()=>{lens.back();lens.world.observe(false)})
 await mount('dragon')
 await record('青龙',84,j=>p.evaluate(n=>track(n),j/84))
 assert.equal(index,528);assert.deepEqual(errors,[])
 if(!process.argv.includes('--sample'))mux()
}finally{await b.close()}
