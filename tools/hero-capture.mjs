// Run in lingxiao with node tools/hero-capture.mjs F03. Files in tmp/hero-F03
// are intermediates only. The .blend packs all required textures and curves.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))

const code=process.argv[2]||'F03'
if(!['F03','N04','M04'].includes(code))throw Error('指定 F03、M04 或 N04')
const folder=path.resolve('tmp/hero-'+code)
fs.mkdirSync(folder,{recursive:true})
const store=(name,data)=>fs.writeFileSync(path.join(folder,name),data)
// Use precisely the film's pose sampler. Fail loudly if the test changes.
const stage=fs.readFileSync('tests/portrait-motion-review.mjs','utf8')
const at=stage.indexOf('async function poseAt(t)')
if(at<0)throw Error('找不到动作取样函数')
const poseAt=(await import('data:text/javascript,'+encodeURIComponent('export '+stage.slice(at)))).poseAt
const poses=await Promise.all(Array.from({length:432},(_,i)=>poseAt(i/30)))

function capture(T,createHero,castByCode,portraitImage,fullBodyImage,waveImage){
 let hero,actor,bones,list,maps,eyeFx,hairFx,hair,feedback,idx=0
 const vec=f=>f?.toArray?f.toArray():f
 function fx(mesh){
  const s={uniforms:{},vertexShader:'void main(){\n#include <begin_vertex>\n}',fragmentShader:''}
  mesh.material.onBeforeCompile(s)
  return s
 }
 function binary(array){
  const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
  let s=''
  for(let i=0;i<bytes.length;i+=0x6000)s+=String.fromCharCode(...bytes.subarray(i,i+0x6000))
  return btoa(s)
 }
 function attributes(g){
  const out={}
  for(const [key,a] of Object.entries(g.attributes)){
   if(a.isInterleavedBufferAttribute)throw Error('需要先拆分交错缓冲')
   out[key]={size:a.itemSize,data:binary(new Float32Array(a.array))}
  }
  return out
 }
 // Evaluate the *same* hair vertex program with transform feedback. This records
 // the CPU inertia guides + GPU shoulder collision in hair-local coordinates.
 function hairSampler(mesh,shader){
  const gl=document.createElement('canvas').getContext('webgl2')
  if(!gl)throw Error('需要 WebGL 2')
  const program=gl.createProgram()
  const src=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;')
    .replaceAll('varying ','out ').replaceAll('attribute ','in ').replace(/}\s*$/,'captured=transformed; gl_Position=vec4(0.);}')
  const prefix=['#version 300 es','precision highp float;',...Object.keys(mesh.material.defines||{}).map(d=>'#define '+d+' 1'),
   'in vec3 position; in vec2 uv; out vec3 captured; const mat4 modelViewMatrix=mat4(1.);'].join('\n')
  for(const [type,code] of [[gl.VERTEX_SHADER,prefix+'\n'+src],
   [gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 c; void main(){c=vec4(1.);}']]){
   const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)+'\n'+code)
   gl.attachShader(program,s)
  }
  gl.transformFeedbackVaryings(program,['captured'],gl.SEPARATE_ATTRIBS)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  for(const [k,a] of Object.entries(mesh.geometry.attributes)){
   const loc=gl.getAttribLocation(program,k)
   if(loc<0)continue
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,a.array,gl.STATIC_DRAW)
   gl.enableVertexAttribArray(loc)
   gl.vertexAttribPointer(loc,a.itemSize,gl.FLOAT,false,0,0)
  }
  const buf=gl.createBuffer(),result=new Float32Array(mesh.geometry.attributes.position.array.length)
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,result.byteLength,gl.DYNAMIC_READ)
  gl.bindBuffer(gl.ARRAY_BUFFER,null)
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf)
  gl.enable(gl.RASTERIZER_DISCARD)
  const u=shader.uniforms,loc=n=>gl.getUniformLocation(program,n)
  return ()=>{
   mesh.onBeforeRender()
   gl.uniform4fv(loc('hairWind'),vec(u.hairWind.value))
   gl.uniform3fv(loc('hairGuide[0]'),u.hairGuide.value.flatMap(v=>vec(v)))
   for(const n of ['hairToBody','bodyToHair'])gl.uniformMatrix4fv(loc(n),false,vec(u[n].value))
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf)
   gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,result.length/3);gl.endTransformFeedback()
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null)
   gl.bindBuffer(gl.COPY_READ_BUFFER,buf)
   gl.getBufferSubData(gl.COPY_READ_BUFFER,0,result)
   gl.bindBuffer(gl.COPY_READ_BUFFER,null)
   if(gl.getError()!==gl.NO_ERROR||!result.some(v=>v!==0))throw Error('发丝取样失败')
   return result
  }
 }
 const ancestor=(o,fn)=>{for(let a=o;a;a=a.parent)if(fn(a))return a;return null}
 const visible=o=>!ancestor(o,a=>!a.visible)
 const local=(o,p)=>{
  const m=new T.Matrix4()
  for(let a=o;a&&a!==p;a=a.parent)m.premultiply(a.matrix)
  return m
 }
 const parentBone=o=>ancestor(o,a=>bones.has(a))
 const dynNames=new Set(['锦衣 · 披帛','锦衣 · 重裳','发丝与鬓角'])
 function prepare(){
  bones=new Map();list=[];maps=new Map()
  hero.group.traverseVisible(o=>{
   if(o.isBone)bones.set(o,o.name)
   if(o.name==='锦衣 · 肩披')bones.set(o,ancestor(o,a=>a.isBone).name[0]+'肩披')
   if(o.name==='耳坠')bones.set(o,'耳坠摆动')
   if(o.name==='照霜 · 佩剑')bones.set(o,'左手佩剑')
   if(o.userData.ornament)bones.set(o,'右手明珠')
  })
  bones.set(hero.wings,'翼帆开合')
  const add=o=>{
   if(!o.isMesh||o.material.isShaderMaterial||list.includes(o))return
   list.push(o)
   const map=o.material.map
   if(map&&!maps.has(map))maps.set(map,'map-'+maps.size+'.png')
   if(o.name.startsWith('眼神'))eyeFx=fx(o).uniforms
   if(o.name==='发丝与鬓角'){hair=o;hairFx=fx(o);feedback=hairSampler(o,hairFx)}
  }
  hero.group.traverseVisible(add)
  hero.wings.traverse(add)
  if(new Set(bones.values()).size!==bones.size)throw Error('骨骼重名')
 }
 function getMesh(o,id){
  const b=parentBone(o),g=o.geometry,m=o.material
  const start=g.drawRange.start,n=g.index?.count||g.attributes.position.count
  const end=Math.min(start+g.drawRange.count,n)
  const faces=g.index?g.index.array.slice(start,end):Array.from({length:end-start},(_,k)=>k+start)
  if(!b||faces.length%3)throw Error('无效网格 '+o.name)
  const name=o.name||(b===hero.wings?(m.map?'星图翼帆':'金翼骨架'):'掌中明珠')
  const p=local(o,b),mat={color:vec(m.color),vertexColors:m.vertexColors,map:maps.get(m.map),
   side:m.side,opacity:m.opacity,specular:vec(m.specular),shine:m.shininess,emissive:vec(m.emissive),type:m.type}
  const result={id,name,bone:bones.get(b),local:p.toArray(),material:mat,attributes:attributes(g),
   index:binary(new Uint32Array(faces)),moving:dynNames.has(name),visible:visible(o)}
  if(o.isSkinnedMesh)result.skin={names:o.skeleton.bones.map(b=>bones.get(b)),inverse:o.skeleton.boneInverses.map(vec),bind:vec(o.bindMatrix)}
  return result
 }
 window.begin=async code=>{
  actor=castByCode(code)
  await Promise.all([portraitImage(actor.id).decode(),waveImage().decode(),fullBodyImage(actor.id)?.decode()])
  hero=createHero('#244b53',{bareCape:true,costume:'sail',quality:'high',modes:{visage:{face:actor.face}}})
  // Resolve image-dependent meshes before taking the reference.
  for(let i=0;i<2;i++)hero.step(0,0,0,1/60,0,false,{item:'none',expression:'calm',speed:0})
  hero.group.updateMatrixWorld(true)
  prepare()
  const objects=list.map(getMesh)
  const textures=[...maps].map(([map,file])=>{
   const c=map.image
   if(!c.toDataURL||!map.flipY)throw Error('需要转换非标准贴图 '+file)
   return {file,w:c.width,h:c.height,data:c.toDataURL('image/png').split(',')[1]}
  })
  const joints=[...bones].map(([b,name])=>{
   const p=parentBone(b.parent)
   return {name,parent:bones.get(p)||null,local:vec(local(b,p)),source:!!b.isBone}
  })
  const eyes=Object.fromEntries(Object.entries(eyeFx).map(([k,u])=>[k,vec(u.value)]))
  return {code,name:actor.name,role:actor.job,body:hero.proportions,eyes,joints,objects,textures}
 }
 window.frames=poses=>{
  const data=[],parts=[]
  for(const {s,flight,motion} of poses){
   hero.step(idx/30,s,flight,1/30,0,false,{item:'none',expression:'calm',speed:s,motion})
   idx++
   hero.group.updateMatrixWorld(true)
   const frame={
    bones:[...bones].map(([b])=>vec(local(b,parentBone(b.parent)))),
    visible:list.map(visible),blink:eyeFx.lidClosure.value,look:vec(eyeFx.glance.value),
    motion:motion.action||'',flight
   }
   for(const o of list){
    if(dynNames.has(o.name))parts.push(o===hair?feedback().slice():o.geometry.attributes.position.array.slice())
   }
   // Independent probes from the source scene, including a skinned fingertip.
   if([1,69,82,133,160,191,203,251,307,337,370,407,432].includes(idx)){
    frame.probes={}
    list.forEach((o,id)=>{
     if(!visible(o)||dynNames.has(o.name))return
     const v=new T.Vector3(),n=o.geometry.attributes.position.count
     const samples=[0,Math.floor(n*.43),n-1]
     if(o.isSkinnedMesh)samples.push(486,628,697,1300,2080)
     frame.probes[id]=samples.map(k=>{
      o.getVertexPosition(k,v)
      if(o.geometry.attributes.closure)v.lerp(new T.Vector3().fromBufferAttribute(o.geometry.attributes.closure,k),frame.blink)
      return [k,...v.applyMatrix4(o.matrixWorld).toArray()]
     })
    })
   }
   data.push(frame)
  }
  const all=new Float32Array(parts.reduce((n,p)=>n+p.length,0))
  let offset=0
  for(const part of parts){all.set(part,offset);offset+=part.length}
  return {data,blob:binary(all)}
 }
 window.expressions=()=>{
  const out={}
  for(const expr of ['joy','wonder']){
   hero.step(0,0,0,1/60,0,false,{item:'none',expression:expr,speed:0})
   out[expr]={}
   list.forEach((o,i)=>{
    if(o.name.includes('面骨')||o.name.startsWith('眼神'))out[expr][i]=binary(o.geometry.attributes.position.array)
   })
  }
  return out
 }
}

const entry=`
import * as T from 'three'
import {createHero} from './src/traveler.js'
import {castByCode} from './src/cast.js'
import {portraitImage} from './src/portrait-atlas.js'
import {fullBodyImage} from './src/full-plates.js'
import {waveImage} from './src/portrait-couture.js'
;(${capture.toString()})(T,createHero,castByCode,portraitImage,fullBodyImage,waveImage)
`
const source=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl','.png':'dataurl'},target:'es2022'})
store('stage.html','<!doctype html><script defer src="stage.js"></script>')
store('stage.js',source.outputFiles[0].contents)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true})
 p.on('console',msg=>{if(msg.type()==='warning')console.warn(msg.text())})
 p.on('pageerror',e=>console.error(e))
 await p.goto(pathToFileURL(path.join(folder,'stage.html')).href)
 const meta=await p.evaluate(c=>window.begin(c),code)
 for(const t of meta.textures){store(t.file,Buffer.from(t.data,'base64'));delete t.data}
 console.log(meta.name,meta.objects.length+' meshes',meta.joints.length+' bones',meta.textures)
 for(const o of meta.objects){
  const file=o.id+'.bin',parts=[]
  let offset=0
  const convert=b64=>{const a=Buffer.from(b64,'base64');parts.push(a);const info=[offset,a.length/4];offset+=a.length;return info}
  o.index=convert(o.index)
  for(const a of Object.values(o.attributes))a.data=convert(a.data)
  store(file,Buffer.concat(parts))
  console.log(o.id,o.name,o.bone,o.index[1]/3,o.material.map||'-')
 }
 store('meta.json',JSON.stringify(meta))
 const frames=[]
 store('motion.bin',Buffer.alloc(0))
 for(let i=0;i<poses.length;i+=12){
  const {data,blob}=await p.evaluate(v=>window.frames(v),poses.slice(i,i+12))
  fs.appendFileSync(path.join(folder,'motion.bin'),Buffer.from(blob,'base64'))
  frames.push(...data)
  if(i%72===0)console.log('捕获至',frames.length)
 }
 store('frames.json',JSON.stringify(frames))
 const expressions=await p.evaluate(()=>window.expressions())
 for(const [expr,objects] of Object.entries(expressions))for(const [k,b64] of Object.entries(objects))store(expr+'-'+k+'.bin',Buffer.from(b64,'base64'))
 console.log(code,'完成',frames.length,'帧')
}finally{
 await browser.close()
 for(const f of ['stage.html','stage.js'])fs.rmSync(path.join(folder,f),{force:true})
}
