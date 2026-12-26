// Run from the project root with Chrome and ffmpeg on the PATH.
// node tests/portrait-motion-review.mjs review all M04,F03,N04
// node tests/portrait-motion-review.mjs motion film F03
// node tests/portrait-motion-review.mjs turn orbit M04,F03,N04
// The neutral studio imports the live hero. It does not change game cameras.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
const [out='wip',mode='poses',list='M04,F03,N04,N15',ptr='new']=process.argv.slice(2)
if(!/^[a-z0-9_-]+$/i.test(out)||!/^([BNMF][0-9]{2})(,[BNMF][0-9]{2})*$/.test(list))throw Error('请提供输出目录名与逗号分隔的人像代码')
const base=ptr==='old'?'../yunqi':'.',dir='tmp/human/'+out
fs.mkdirSync(dir,{recursive:true})
const entry=`
import {createHero} from './src/traveler.js'
import {castByCode} from './src/cast.js'
import {portraitImage} from './src/portrait-atlas.js'
${ptr==='old'?'const waveImage=()=>null':"import {waveImage} from './src/portrait-couture.js'"}
import {fullBodyImage} from './src/full-plates.js'
import {disposeTree} from './src/craft.js'
import * as T from 'three'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setClearColor(0x536777)
document.body.append(renderer.domElement)
let hero,settings,actor,time=0
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.035,15)
const key=new T.DirectionalLight(0xfff1df,2.34),fill=new T.DirectionalLight(0xe8d8e2,.55),rim=new T.DirectionalLight(0xffcf84,4.25)
key.position.set(-4.6,3.36,-4.6);fill.position.set(1.65,-.26,-3);rim.position.set(3.6,1.9,3.28)
scene.add(new T.HemisphereLight(0xfff1df,0xe8d8e2,1.1),key,fill,rim)
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshBasicMaterial({color:0x51616a}))
floor.rotation.x=-Math.PI*.5
scene.add(floor)
const grid=new T.GridHelper(10,100,0x758385,0x5c6a74)
scene.add(grid)
window.init=async (code,options={})=>{
 actor=castByCode(code)
 const f={...actor.face,...options};f.body={...actor.face.body,...options.body}
 await Promise.all([portraitImage(actor.id).decode(),waveImage()?.decode(),fullBodyImage(actor.id)?.decode()])
 if(hero){scene.remove(hero.group);disposeTree(hero.group)}
 settings={bareCape:true,costume:'sail',quality:'high',modes:{visage:{face:f}}}
 hero=createHero('#244b53',settings)
 scene.add(hero.group)
 time=0
 return hero.proportions
}
const v=new T.Vector3()
window.draw=({w=560,h=840,yaw=0,pitch=0,zoom=3.79,y=.889,x=0,z=0,face=false,t=.6,dt=1/60,flight=0,motion,s=0,expr='calm',step=1,pose={},grey=false,plain=false,info=false,render=true,hand=0})=>{
 if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h)
 cam.aspect=w/h;cam.updateProjectionMatrix()
 hero.group.rotation.y=yaw
 for(let i=0;i<step;i++)hero.step(t-dt*(step-1-i),s,flight,dt,0,false,{expression:expr,item:'none',motion,speed:s,...pose})
 if(face){
  hero.head.rotation.y*=.23;hero.head.rotation.x*=.45;hero.head.rotation.z*=.52
  y=hero.proportions.headY
 }
 if(hand){
  hero.limbs[hand>0?1:0].wrist.localToWorld(v.set(0,-.055,0))
  x=v.x;y=v.y;z=v.z
 }
 cam.position.set(x,y+Math.sin(pitch)*zoom,z-Math.cos(pitch)*zoom)
 cam.lookAt(x,y,z)
 if(grey||plain)hero.group.traverse(o=>{if(o.material){
  if(!o.material.userData.mono)o.material.userData.mono=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:plain,specular:0x18191a,color:plain?0xf6f5ec:0xa2a9ae})
  o.old=o.material;o.material=o.material.userData.mono
 }})
 if(render)renderer.render(scene,cam)
 if(grey||plain)hero.group.traverse(o=>{if(o.old){o.material=o.old;delete o.old}})
 let metrics=null
 if(info){
  const objects={}
  let triangles=0,vertices=0
  hero.group.traverseVisible(o=>{if(o.isMesh){
   const geo=o.geometry,q=o.name||'body'
   objects[q]=(objects[q]||0)+(geo.index?.count||geo.attributes.position.count)/3
   triangles+=(geo.index?.count||geo.attributes.position.count)/3;vertices+=geo.attributes.position.count
  }})
  const positions=hero.limbs.map(l=>Object.fromEntries(['arm','elbow','wrist','thigh','knee','shoe'].map(k=>[k,l[k].getWorldPosition(v).toArray()])))
  metrics={triangles,vertices,objects,calls:renderer.info.render.calls,positions}
 }
 return {metrics,jpg:render?renderer.domElement.toDataURL('image/jpeg',.963).split(',')[1]:null}
}
`
const result=await build({stdin:{contents:entry,resolveDir:fs.realpathSync(base)},bundle:true,write:false,target:'es2020',minify:true,loader:{'.webp':'dataurl','.png':'dataurl'}})
fs.writeFileSync(dir+'/stage.html','<!doctype html><style>*{margin:0}</style><script defer src="stage.js"></script>')
fs.writeFileSync(dir+'/stage.js',result.outputFiles[0].text)
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({offline:true,viewport:{width:1024,height:1100}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,2500))})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,2600));errors.push(m.text().slice(0,700))}})
await p.goto(pathToFileURL(dir+'/stage.html').href)
const poses={front:{info:true},quarter:{yaw:.78},profile:{yaw:Math.PI/2},back:{yaw:Math.PI},chest:{zoom:1.69,y:1.293},head:{face:true,zoom:.733,w:740,h:840},side:{face:true,zoom:.733,yaw:1.47,w:740,h:840},grey:{grey:true},plain:{plain:true},palm:{hand:1,zoom:.545,pitch:.32,yaw:-.34},eye:{face:true,zoom:.273,w:920,h:520},shut:{face:true,expr:'eyes',zoom:.46,w:760,h:630}}
const actions={air:{t:1.25,flight:1,s:.87,step:28,yaw:.48},run:{s:.8,yaw:1.31,step:13},bow:{yaw:.53,pose:{gesture:'bow'}},sit:{yaw:.32,pose:{activity:'sit'}},sword:{s:.71,yaw:.81,pose:{activity:'sword'}},wave:{pose:{gesture:'wave'}},horse:{yaw:.91,pose:{activity:'horse'},y:1.49}}
for(const action of ['slash','thrust','punch','kick','guard','land','dodge'])actions[action]={motion:{action,phase:.52,weight:1,side:1},yaw:.7}
const sets={poses,kicks:{...Object.fromEntries([.13,.22,.36,.45,.53,.61,.71,.84,.97].map((phase,k)=>['kick'+k,{motion:{action:'kick',phase},yaw:.67}]))},actions,test:{front:poses.front,chest:poses.chest,head:poses.head,side:poses.side},hands:{palm:poses.palm,clenched:{...poses.palm,motion:{action:'punch',phase:.48}},sign:{...poses.palm,motion:{action:'thrust',phase:.48,side:-1}}},eyes:{head:poses.head,eye:poses.eye,shut:poses.shut,quarter:{...poses.head,yaw:.71},joy:{...poses.head,expr:'joy'},wonder:{...poses.head,expr:'wonder'},gaze:{...poses.eye,motion:{gazeX:.88,gazeY:-.65}}},single:{chest:poses.chest},shape:{front:{...poses.front},back:{...poses.back},profile:{...poses.profile},bow:actions.bow},all:{...poses,...actions}}
for(const code of list.split(',')){
 const options=mode==='shape'?{body:{gender:1,height:5,shoulder:97,muscle:95,girth:95,leg:0},width:88,length:5,jaw:90,eyeWidth:82,eyeHeight:68,tilt:81,socket:80}:undefined
 const proportions=await p.evaluate(([k,v])=>init(k,v),[code,options])
 if(mode==='film'||mode==='orbit'||mode==='stride'){
  const fps=30,frames=mode==='film'?432:mode==='orbit'?240:150
  const frameDir=dir+'/'+code+'-frames'
  fs.mkdirSync(frameDir,{recursive:true})
  for(let i=0;i<frames;i++){
   const t=i/fps,dt=1/fps,stage=mode==='orbit'?{yaw:2*Math.PI*i/frames,zoom:2.36,y:1.191}:mode==='stride'?{s:.94,yaw:1.34}:await poseAt(t)
   const {jpg}=await p.evaluate(q=>draw(q),{w:864,h:1080,t,dt,...stage})
   fs.writeFileSync(frameDir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(jpg,'base64'))
  }
  await new Promise((yes,no)=>{let proc=spawn('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',frameDir+'/%04d.jpg','-frames:v',String(frames),'-pix_fmt','yuv420p','-crf','17','-c:v','libx264','-movflags','+faststart',dir+'/'+code+'.mp4']);proc.on('error',no);proc.on('close',r=>r?no(Error('encode '+r)):yes())})
  if(!process.argv.includes('--keep-frames')){
   for(let i=0;i<frames;i++)fs.rmSync(frameDir+'/'+String(i).padStart(4,'0')+'.jpg',{force:true})
   if(!fs.readdirSync(frameDir).length)fs.rmdirSync(frameDir)
  }
  console.log(dir+'/'+code+'.mp4')
  continue
 }
 for(const [k,opt] of Object.entries(sets[mode]||poses)){
  const {jpg,metrics}=await p.evaluate(q=>draw(q),opt)
  fs.writeFileSync(dir+'/'+code+'-'+k+'.jpg',Buffer.from(jpg,'base64'))
  if(metrics)fs.writeFileSync(dir+'/'+code+'.json',JSON.stringify({proportions,...metrics},null,2))
 }
 console.log(code)
}
if(errors.length)throw Error(errors.join('\n'))
}finally{
 await b.close()
 for(const k of ['stage.js','stage.html'])fs.rmSync(dir+'/'+k,{force:true})
}
async function poseAt(t){
 const S=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
 const section=(a,b,d)=>S((t-a)/d)*(1-S((t-b+d)/d))
 const motion={gazeX:.35*Math.sin(2*t),gazeY:.19*Math.cos(2*t)}
 const run=section(1.28,4,.64)
 const flight=section(9.65,13.03,.73)
 const bank=.716*Math.cos(3.1*t)*flight
 for(const [start,stop,action,side=1] of [[3.96,4.89,'guard'],[4.86,5.79,'punch'],[5.78,6.89,'kick'],[6.9,7.78,'dodge',-1],[7.79,8.8,'thrust'],[8.81,9.44,'slash'],[9.46,10.4,'takeoff'],[10.72,11.7,'slash',-1],[11.73,12.58,'thrust'],[12.92,13.76,'land']]){
  if(t>start&&t<=stop)Object.assign(motion,{action,side,phase:(t-start)/(stop-start),weight:action==='guard'?section(start,stop,.234):1})
 }
 const yaw=.272+.722*S((t-.77)/1.53)+.249*Math.sin(t*1.917)-.49*S((t-3.46)/1)+.336*S((t-4.84)/1.4)+.639*S((t-6.08)/2.3)-1.762*S((t-8.01)/2.62)+4.32*S((t-10.66)/2.82)+1.356*S((t-13.19)/1.21)
 Object.assign(motion,{bank,pitch:.27*flight,verticalSpeed:-6.5*flight})
 return {yaw,zoom:3.96+.28*run+.257*section(3.54,9.5,.55)+2.4*flight,s:run*.83+flight*.68,y:.896,flight,motion}
}
