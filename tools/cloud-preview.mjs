// Offline capture of gameplay. Only the video recorder advances display time
// by one fixed frame. This is not an endurance or frame-rate benchmark.
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const temp='tmp/butter/cloud-film',dest='gallery/云阙听诗.mp4',fps=24
fs.mkdirSync(temp,{recursive:true})
function mux(){
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-start_number','0','-i',temp+'/%04d.jpg','-t','24','-map','0:v','-vf','fade=t=out:st=23.58:d=0.42','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-threads','3','-preset','fast','-an','-movflags','+faststart',dest])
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
   await step(j)
   if(index<96){
    await p.clock.fastForward(17)
    await p.evaluate(()=>{
     const w=lens.world,p=w.p,c=w.meadow.cat,prev=p.view
     const x=c.x-p.x,z=c.z-p.z
     p.view=Math.atan2(-x+.275,-z)
     p.pitch=Math.atan2(-.98,Math.hypot(x,z))
     w.draw(0);p.view=prev
    })
   }else await advance()
   if(process.argv.includes('--sample')&&j!==0&&j!==n-1&&j%12!==0) continue
   const cap=await grab.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(temp+'/'+String(index).padStart(4,'0')+'.jpg',Buffer.from(cap.data,'base64'))
  }
 }

 // Film with the game's own cameras and portrait controls. The pounce is
 // replayed in slow motion so the two wings and both paws remain readable.
 await p.addStyleTag({content:`#pilot,#callout{visibility:hidden!important}
 #caption{position:fixed;left:4.5%;bottom:7%;z-index:10;color:#fffaeb;font:600 38px "Songti SC",serif;letter-spacing:.14em;text-shadow:0 2px 4px #031a1e,0 2px 16px #00142f}
 #caption small{display:block;letter-spacing:.2em;color:#fff3bb;font:600 17px "Songti SC",serif;padding:0 0 10px}`})
 await p.evaluate(()=>{
  const caption=document.createElement('div');caption.id='caption';document.body.append(caption)
  window.tag=name=>{caption.hidden=!name;caption.innerHTML='<small>鲸 海 纪 元　 /　云 阙 听 诗</small>'+name}
  window.tap=key=>document.querySelector('button[data-a="'+key+'"]:not([inert] *)').click()
  window.poem=key=>document.querySelector('[data-verse="'+key+'"]').click()
  lens.s.muted=true;lens.s.quality='high';lens.s.started=true;lens.start()
  lens.world.go('gate',true);tap('observe')
  for(let i=0;i<2;i++)document.querySelector('#mountain').dispatchEvent(new WheelEvent('wheel',{deltaY:-500}))
  tag('白猫扑蝶')
 })
 for(let i=0;i<154;i++)await p.clock.fastForward(Math.round((i+1)*1000/30)-Math.round(i*1000/30))
 await record('白猫扑蝶',96)
 await p.evaluate(()=>{document.querySelector('#sight [data-a=observe]').click();lens.rest('portrait','hero')})
 for(const [name,suit,sign] of [['汉服','han',1],['唐袍','tang',-1],['襦裙','rose',1]]){
  await p.evaluate(([name,suit,sign])=>{
   tap('pdress/'+suit)
   const g=lens.world.glass
   g.size({x:0,y:0,area:.81});g.turn(44*sign,0);g.zoom(-.64);tag('衣冠　·　'+name)
  },[name,suit,sign])
  await advance(10)
  await record(suit,36,j=>p.evaluate(k=>lens.world.glass.turn(k,0),-1.68*sign))
 }
 await p.evaluate(()=>{const g=lens.world.glass;g.select('whale');g.turn(36,-18);tag('鲸语')})
 await advance(9)
 await record('全鲸',36,j=>p.evaluate(()=>lens.world.glass.turn(-.76,0)))
 await p.evaluate(()=>{lens.world.glass.near();tag('轻唤星鲸')})
 await advance(10)
 await record('鲸眼',60,j=>p.evaluate(j=>{
  const g=lens.world.glass;g.follow(720+540*Math.sin(j*.094),390+284*Math.cos(j*.135));if(j===20)g.react()
 },j))
 await p.evaluate(()=>{lens.resume();lens.open('verse','0');tag('');poem('beat')})
 await record('唐诗跟吟',54)
 await p.evaluate(()=>{document.querySelector('.poetry input').value='天上宫阙';poem('find');poem('beat')})
 await record('宋词跟吟',66)
 await p.evaluate(()=>{
  lens.back();const w=lens.world;w.go('cloud',true);w.trek.action('wing')
  tag('飞向云上宫阙')
 })
 const fly=(u)=>p.evaluate(u=>{
  const w=lens.world,p=w.p
  p.x=71+17*u;p.y=79-9*u;p.z=-52-42*u
  p.view=p.yaw=-.28*(1-u);p.pitch=-.178+.232*u;p.zoom=6.3
 },u)
 await fly(0);await advance(12)
 await record('云上',120,n=>fly(n/120))
 await p.evaluate(()=>{
  const w=lens.world;w.go('cloud',true);tag('云阙听诗')
  Object.assign(w.p,{view:0,pitch:.075,zoom:5.4})
 })
 await record('云阙听诗',36,j=>p.evaluate(j=>{lens.world.p.zoom=5.4-j*.047},j))
 assert.equal(index,576);assert.deepEqual(errors,[])
 if(!process.argv.includes('--sample'))mux()
}finally{await b.close()}
