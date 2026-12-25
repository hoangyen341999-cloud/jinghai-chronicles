import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
const dir='tmp/zodiac/',app=`
import * as T from 'three'
import {createAnimal,animalHeads} from './src/zodiac.js'
import {disposeTree} from './src/craft.js'
import {createHero} from './src/traveler.js'
if(animalHeads.length!==17)throw Error('应有 17 种灵相')
const scene=new T.Scene()
const actor=${process.env.BODY?'true':'false'}?createHero('#2f5963',{costume:'han',bareCape:true}):null
if(actor)scene.add(actor.group)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(446,490)
document.body.append(renderer.domElement)
const key=new T.DirectionalLight(0xfff9ee,1.65),fill=new T.DirectionalLight(0x9acfd7,.48),edge=new T.DirectionalLight(0xffe9b0,2)
key.position.set(-2,3,-4);fill.position.set(3,.4,-2);edge.position.set(1.5,1.2,2)
scene.add(key,fill,edge,new T.HemisphereLight(0xfff9ee,0x9acfd7,1.8))
scene.background=new T.Color(0x215462)
let obj,last=-1
function shot(i,yaw,shut=false){
 const cam=new T.PerspectiveCamera(32,446/490,.035,10)
 if(actor){
  actor.setFace({animal:i+1})
  actor.step(0,0,0,.016,0,false,{item:'none',reduced:true,expression:shut?'eyes':'calm'})
  obj=actor.group
 }else{
  if(i!==last){
   if(obj){scene.remove(obj);disposeTree(obj)}
   obj=createAnimal(i)
   scene.add(obj)
  }
  obj.userData.step(.4,{shut})
 }
 last=i
 obj.rotation.y=yaw
 const y=actor?1.571:.069
 cam.position.set(0,y,actor?-.91:-1.09)
 cam.lookAt(0,y,0)
 renderer.render(scene,cam)
 return renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
}
window.shot=shot
window.cleanup=()=>{
 disposeTree(scene)
 const info={...renderer.info.memory}
 renderer.dispose()
 return info
}
`
fs.mkdirSync(dir,{recursive:true})
const js=await build({stdin:{contents:app,resolveDir:process.cwd()},bundle:true,write:false})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await b.newPage({offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,500)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,550))})
 await p.addScriptTag({content:js.outputFiles[0].text})
 const prefix=process.env.BODY?'actor':'head'
 for(const yaw of (process.env.YAW||'0,0.8').split(',').map(Number)){
  let stack=[]
  for(let i=0;i<18;i++){
   const who=i===17?4:i
   const bytes=Buffer.from(await p.evaluate(([who,yaw,i])=>shot(who,yaw,i===17),[who,yaw,i]),'base64')
   fs.writeFileSync(dir+prefix+yaw+'-'+i+'.jpg',bytes)
   stack.push({input:bytes,left:i%6*446,top:Math.floor(i/6)*490})
  }
  if(new Set(stack.slice(0,17).map(item=>item.input.toString('base64'))).size!==17)throw Error('兽首有重复')
  if(Math.cos(yaw)>.5&&stack[4].input.equals(stack[17].input))throw Error('闭眼未生效')
  await sharp({create:{width:446*6,height:490*3,channels:3,background:'#215462'}}).composite(stack).jpeg({quality:97}).toFile(dir+prefix+yaw+'.jpg')
 }
 const info=await p.evaluate(()=>window.cleanup())
 if(info.geometries)errors.push('几何体未释放 '+info.geometries)
 if(errors.length)throw Error(errors.join('\n'))
 console.log('离线渲染完成',prefix,info)
}finally{await b.close()}
