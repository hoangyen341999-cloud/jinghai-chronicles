// Capture in-game cameras with a deterministic display clock, then add film
// captions and a bespoke instrumental score. This is not an FPS benchmark.
// node tools/ink-preview.mjs [bundle.html] [--sample|--mux]
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {landOf} from '../src/poem-lands.js'
import {letters,turns} from "../src/curriculum-brush.js"
import {studyPaths} from "../src/ink-studies.js"

const sample=process.argv.includes('--sample'),fps=24
const bundle=process.argv.slice(2).find(p=>!p.startsWith('--'))||'dist/沧澜书院.html'
const dir='tmp/ink/'+(sample?'take':'studio')
fs.mkdirSync(dir,{recursive:true})
function mux(){
 const inputs=['eye','studio','sword'].flatMap(n=>['-framerate','24','-start_number','0','-i','tmp/ink/'+n+'/%04d.jpg'])
 const cards=['eye','day','night'].flatMap(n=>['-i','tmp/ink/'+n+'-caption.png'])
 execFileSync(process.execPath,['tools/ink-score.mjs'])
 const filter='[0:v][3:v]overlay=enable=between(t\\,0.51\\,4.85)[a];[1:v]split[book][end];[book]trim=end_frame=312,setpts=PTS-STARTPTS[b];[end]trim=start_frame=312:end_frame=408,setpts=PTS-STARTPTS[d];[2:v][4:v]overlay=enable=lt(t\\,3.84)[s];[s][5:v]overlay=enable=gte(t\\,4.14)[c];[a][b][c][d]concat=n=4:v=1:a=0,fade=t=in:d=0.3,fade=t=out:st=29.43:d=0.57[film]'
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...inputs,...cards,'-i','tmp/ink/score.wav','-filter_complex',filter,'-map','[film]','-map','6:a','-r','24','-t','30','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-threads','4','-preset','fast','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=-3dB,afade=t=out:st=29.35:d=0.65','-movflags','+faststart','tmp/ink/finish.mp4'])
 fs.copyFileSync('tmp/ink/finish.mp4','gallery/十帖观澜.mp4')
}
if(process.argv.includes('--mux')){mux();process.exit()}

const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
let index=0,age=0
try{
 const p=await b.newPage({viewport:{width:1920,height:1080},offline:true})
 const grab=await p.context().newCDPSession(p)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)}).on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
 const start=Date.now()
 await p.clock.install({time:new Date(start)})
 await p.clock.pauseAt(new Date(start+500))
 await p.goto(pathToFileURL(bundle).href+'#qa')
 await p.waitForFunction(()=>window.lens&&!document.querySelector('#start').disabled,null,{polling:65})
 await p.addStyleTag({content:`
 #pilot>:not(#rest),#callout,.skyHud,.azPanel,.azKeys,.azHint,.wh-show header{visibility:hidden!important}
 #film{position:fixed;inset:0;z-index:3000;pointer-events:none;
  background:radial-gradient(ellipse 65% 34% at 14% 100%,#001327b5,transparent)}
 #film span{position:absolute;left:5.3%;bottom:7%;color:#fffbee;font:600 50px/1.45 "Songti SC",serif;letter-spacing:.095em;
  text-shadow:0 2px 4px #001423,0 1px 18px #011c33}
 #film small{display:flex;align-items:center;gap:16px;font:700 24px "Songti SC",serif;letter-spacing:.21em;color:#ffdf96;padding-bottom:9px}
 #film small:before{content:"";width:9px;height:9px;border:2px solid #ffda95;transform:rotate(45deg);box-shadow:inset 0 0 0 2px #232d39;background:#ffda95}
 #film.preset span{top:11%;bottom:auto;font-size:48px} #film.hero span{font-size:76px;letter-spacing:.19em}
 `})
 await p.evaluate(()=>{
  const el=document.createElement('div');el.id='film';document.body.append(el)
  window.tag=([name,line,hero])=>{
   el.hidden=!name;el.className=hero?'hero':''
   el.innerHTML='<span><small>'+name+'</small>'+line+'</span>'
  }
  window.act=(what,key)=>document.querySelector('[data-'+what+'="'+key+'"]').click()
  window.seek=v=>{
   const slider=document.querySelector('.skyTime input')
   slider.value=Math.round(v*1000);slider.dispatchEvent(new Event('input',{bubbles:true}))
  }
  lens.s.muted=true;lens.s.quality='high';lens.s.guide=false;lens.s.started=true;lens.start()
  lens.world.go('cloud',true);lens.s.night=false
 })
 const label=(...text)=>p.evaluate(args=>tag(args),text)
 const advance=async(n=1)=>{
  const prev=age;age+=n
  await p.clock.fastForward(Math.round(age*1000/fps)-Math.round(prev*1000/fps))
 }
 async function record(name,n,step){
  console.log(index,name,Math.round((Date.now()-start)/1000)+'s')
  const at=index
  for(let j=0;j<n;j++,index++){
   const pick=!sample||j===0||j===n-1||j===Math.floor(n/2)
   if(step)await step(j,j/(n-1))
   await advance()
   if(!pick)continue
   const shot=await grab.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
   fs.writeFileSync(dir+'/'+String(index).padStart(4,'0')+'.jpg',Buffer.from(shot.data,'base64'))
  }
  assert.equal(index,at+n)
 }
 // Capture caption cards against transparency. The separate flight and
 // close-up cameras come from ink-sword.mjs and ink-eye.mjs respectively.
 await p.addStyleTag({content:'body.titlecard>:not(#film){display:none!important}html:has(.titlecard),body.titlecard{background:transparent!important}'})
 await p.evaluate(()=>document.body.classList.add('titlecard'))
 for(const [id,sub,title] of [['eye','鲸海纪元　·　沧澜书院','与星鲸对望'],['day','御剑　·　流霞','乘风回转，剑光随行'],['night','御剑　·　星河','换一道流光，飞过云阙']]){
  await label(sub,title);await advance(2)
  await p.screenshot({path:'tmp/ink/'+id+'-caption.png',omitBackground:true})
 }
 await p.evaluate(()=>{document.body.classList.remove('titlecard');lens.enter('shu',true);act('lesson',5)})
 await label();await advance(15)
 for(const ch of '山川'){
  for(const line of letters[ch])for(const key of turns(line))await p.keyboard.press(key)
  await p.evaluate(()=>act('cu','next'))
 }
 await p.evaluate(()=>{act('ink','gallery');act('ink','see-bone')})
 await advance(12)
 await record('同字对照',96,async j=>{
  await p.evaluate(j=>{const q=document.querySelector('.ink-folio');q.style.transform='scale('+Math.min((1.16+.0017*j),1010/q.offsetHeight)+')'},j)
  if(j===36)await p.evaluate(()=>act('ink','see-seal'))
  if(j===65)await p.evaluate(()=>act('ink','see-yan'))
 })
 await p.evaluate(()=>act('ink','use'))
 await advance(4)
 const paper=await p.locator('.cu-paper canvas').boundingBox()
 const routes=studyPaths('yan','水',letters.水)
 const slices=[[6,33],[37,59],[63,77],[81,104]]
 await record('落纸',120,async j=>{
  if(j===105)await p.evaluate(()=>{document.querySelector('.cu-finale>div').style.transform='scale(1.17)'})
  for(const [i,[a,b]] of slices.entries()){
   if(j<a||j>b)continue
   const path=routes[i],len=[0]
   for(const [k,q] of path.slice(1).entries())len.push(len[k]+Math.hypot(q[0]-path[k][0],q[1]-path[k][1]))
   const travel=(j-a)/(b-a)*len.at(-1)
   let k=1;while(k+1<len.length&&len[k]<travel)k++
   const f=(travel-len[k-1])/(len[k]-len[k-1])
   const [x,y]=path[k].map((v,axis)=>(path[k-1][axis]*(1-f)+v*f)/100)
   await p.mouse.move(paper.x+paper.width*x,paper.y+paper.height*y)
   if(j===a)await p.mouse.down()
   if(j===b)await p.mouse.up()
  }
 })
 assert.ok(await p.locator('.ink-print').count())
 await p.evaluate(()=>{lens.exit();lens.rest('nine')});await advance(3)
 await p.evaluate(i=>{if(lens.course.phase==='up')act('nine','skip');else act('nine','atlas');act('nine','land/'+i);act('nine','play/26')},landOf(26).i)
 await label('九天诗境　·　汉乐府《江南》','江南可采莲，莲叶何田田。')
 await record('入诗',96,(_,t)=>p.evaluate(u=>seek(u),.045+.25*t))
 await p.evaluate(()=>{lens.resume();lens.enter('show');act('a','borrow');act('a','jump5');act('a','run');act('a','watch')})
 await label();await advance(7)
 await record('海上烟火',96,async j=>{if(j===15)await label('鲸海纪元　·　沧澜书院','十帖观澜',true)})
 assert.equal(index,408);assert.deepEqual(errors,[])
 if(!sample&&!process.argv.includes('--frames'))mux()
}finally{await b.close()}
