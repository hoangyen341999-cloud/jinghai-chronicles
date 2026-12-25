// Isolated fitting room for every facial control. No QA URL, saved profile or
// writes to the production bundle. Run from the project root with Node.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir='tmp/visage/'
fs.mkdirSync(dir,{recursive:true})
const scene=`
import * as T from 'three'
import {createHero} from './src/traveler.js'
import {faceGroups,facePresets,cleanFace} from './src/visage.js'
import {disposeTree} from './src/craft.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,.86,.01,22)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(344,400)
document.body.append(renderer.domElement)
scene.background=new T.Color('#254650')
const key=new T.DirectionalLight(0xfff2da,1.55),fill=new T.DirectionalLight(0xb9d8ff,.65),rim=new T.DirectionalLight(0xffeed9,2.25)
key.position.set(2,3,-3);fill.position.set(-3,.5,-2);rim.position.set(-1,2,3)
scene.add(new T.HemisphereLight(0xfffaff,0xf9c7b6,1.51),key,fill,rim)
const state={costume:'han',bareCape:true},unit=createHero('#8a4b37',state)
scene.add(unit.group)
camera.position.set(0,1.57,-.69);camera.lookAt(0,1.575,0)
const gl=renderer.getContext()
const fields=faceGroups.flatMap(g=>g.fields)
const face=unit.head.getObjectByName('妆镜 · 面骨'),points=face.geometry.attributes.position
const snap=()=>{
 const data=new Uint8Array(344*400*4)
 gl.readPixels(0,0,344,400,gl.RGBA,gl.UNSIGNED_BYTE,data)
 return data
}
function paint(raw,yaw=0,pose={}){
 unit.setFace(raw)
 unit.group.rotation.y=yaw
 unit.step(0,0,0,.016,0,false,{item:'none',reduced:true,...pose})
 renderer.render(scene,camera)
}
function valid(){
 unit.group.traverse(o=>{
  if(!o.geometry)return
  for(const attribute of Object.values(o.geometry.attributes))if(!attribute.array.every(Number.isFinite))throw Error('Nonfinite '+o.name)
  const {index,attributes}=o.geometry
  if(index&&!index.array.every(j=>j<attributes.position.count))throw Error('Index outside vertex buffer '+o.name)
 })
}
window.preview=(index,yaw,expression)=>paint(facePresets[index].face,yaw,{expression})
window.verify=()=>{
 paint()
 valid()
 const base=snap(),defaultFace=cleanFace(),vertices=points.array.slice()
 const changed=[],missed=[],sculpted=[]
 for(const f of fields){
  // Compare each slider against the default, and reveal the mark before dyeing it.
  const before=['ink','markSize','mark'].includes(f.key)?{...defaultFace,mark:2}:defaultFace
  paint(before)
  const prior=snap()
  const last=f.type==='choice'?f.options.length-1:f.options?.at(-1)
  const value=f.type==='range'?100:before[f.key]!==last?last:f.type==='choice'?0:f.options[0]
  paint({...before,[f.key]:value})
  const after=snap()
  let difference=0
  for(let j=0;j<after.length;j++)difference+=Math.abs(after[j]-prior[j])
  if(difference>50)changed.push(f.key)
  else missed.push(f.key)
  if(points.array.some((v,j)=>v!==vertices[j]))sculpted.push(f.key)
 }
 for(const n of [0,100]){
  const values=Object.fromEntries(fields.filter(f=>f.type==='range').map(f=>[f.key,n]))
  paint(values,.63);valid()
 }
 const cycle=()=>{
  for(const {face} of facePresets)paint(face,.67)
  for(const animal of [5,6,17,14])paint({...defaultFace,animal},.67)
  paint(defaultFace)
 }
 cycle()
 const warm={...renderer.info.memory}
 for(let j=0;j<5;j++)cycle()
 const held={...renderer.info.memory}
 const same=snap().every((value,i)=>value===base[i])
 const sameMesh=points===face.geometry.attributes.position
 disposeTree(unit.group)
 const released={...renderer.info.memory}
 renderer.dispose()
 return {changed,missed,sculpted,warm,held,released,same,sameMesh}
}
`
const js=(await build({stdin:{contents:scene,resolveDir:process.cwd()},bundle:true,write:false,target:'es2020'})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:344,height:400}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
 await page.setContent('<body style="margin:0"></body>')
 await page.addScriptTag({content:js})
 for(const [i,yaw,expression] of [[0,0,'calm'],[1,.59,'joy'],[2,-1.53,'calm'],[3,-.31,'wonder'],[4,.36,'calm'],[5,.12,'eyes'],[6,0,'calm'],[7,.47,'calm'],[8,-1.16,'calm'],[9,.03,'calm']]){
  await page.evaluate(params=>window.preview(...params),[i,yaw,expression])
  await page.screenshot({path:dir+'fit-'+i+'.png'})
 }
 const r=await page.evaluate(()=>window.verify())
 console.log(r)
 assert.deepEqual(errors,[])
 assert.deepEqual(r.missed,[])
 assert.equal(r.changed.length,50)
 for(const key of ['bone','width','full','chin','bridge','ala','mouthWidth','upper','eyeHeight'])assert.ok(r.sculpted.includes(key),key)
 assert.deepEqual(r.warm,r.held)
 assert.equal(r.sameMesh,true)
 assert.equal(r.same,true)
 assert.equal(r.released.geometries,0)
 assert.equal(r.released.textures,0)
}finally{await browser.close()}

