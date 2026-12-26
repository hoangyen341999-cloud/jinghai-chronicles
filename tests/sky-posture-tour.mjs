// Fixed world views use the QA camera, never replace the sky or the avatar.
// Optional HTML path, output directory and comma-separated frame names.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {castById} from '../src/cast.js'

const [file='dist/沧澜书院.html',out='tmp/sky-posture',only]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const views={
 close:{view:1.21,pitch:.43},
 sunset:{view:-1.21,pitch:.33},
 gate:{x:0,z:31.8,y:0,view:0,pitch:-.216,zoom:5.48},
 high:{x:3,z:31,view:-.48,pitch:.13,zoom:6.65,y:67},
 west:{x:-77,z:-95,view:1.22,pitch:.25,y:56},
 cliff:{x:-124,z:-87,view:1.29,pitch:.16,y:44},
 pass:{x:-119,z:-107,view:.68,pitch:.15,y:38},
 behind:{x:-124,z:-87,view:-1.85,pitch:.08,y:44},
 night:{x:-77,z:-95,view:1.22,pitch:.21,y:51,night:true},
 rain:{x:-77,z:-95,view:1.22,pitch:.21,y:51,rain:true},
 spread:{x:74,z:11,y:48,view:-1.08,pitch:.07,pose:'spread',yaw:-2.46},
 reach:{x:74,z:11,y:48,view:-1.08,pitch:.07,pose:'reach',yaw:-2.46},
 dive:{x:74,z:11,y:48,view:-1.08,pitch:.07,pose:'dive',yaw:-2.46},
 hover:{x:74,z:11,y:48,view:-1.08,pitch:.07,pose:'hover',yaw:-2.46},
 bank:{x:74,z:11,y:48,view:-1.08,pitch:-.28,pose:'dive',bank:36,lean:74},
 front:{x:74,z:11,y:48,view:-1.08,pitch:.07,pose:'reach',bank:-24,yaw:1.47},
 bamboo:{x:-77,z:-95,view:1.22,pitch:.25,y:56,pose:'dive',wing:'bamboo',yaw:-.22},
 rocket:{x:-77,z:-95,view:1.22,pitch:.25,y:56,pose:'dive',wing:'rocket',yaw:-.22},
}
for(const wing of ['angel','elf','dragonfly','demon','bamboo','rocket']){
 views['wide-'+wing]={x:-67,z:-89,y:61,view:1.41,pitch:-.08,pose:'reach',wing,bank:36,lean:56,span:120,sweep:30,wide:true}
}
const errors=[],results={}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1362,height:1138}})
 page.setDefaultTimeout(50000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GLSL|GL ERROR|WebGL:/.test(m.text()))errors.push(m.text().slice(0,1000))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.addInitScript(()=>{
  let i=63
  Math.random=()=>(i=Math.imul(1664525,i)+1013904223>>>0)/4294967296
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>raf(t=>{if(!window.holdWorld)f(t)})
 })
 await page.goto(pathToFileURL(file).href+'#qa')
 await page.waitForSelector('#start:enabled')
 await page.evaluate(face=>{
  window.holdWorld=true
  Object.assign(lens.s,{muted:true,started:true,quality:'high',bareCape:true,costume:'sail'})
  lens.s.modes.visage={face}
  lens.start();lens.open('prefs')
 },castById(16).face)
 await page.waitForTimeout(520)
 for(const [key,frame] of Object.entries(views)){
  if(only&&!only.split(',').includes(key))continue
  if(frame.wide)await page.setViewportSize({width:1440,height:810})
  const {jpg,...info}=await page.evaluate(f=>{
   const {world:w,s}=lens,{renderer:r,p,trek}=w
   Object.assign(s,{night:!!f.night,rain:!!f.rain,wings:{id:f.wing||'angel',trim:'#d05238',pose:f.pose,lean:f.lean,bank:f.bank,span:f.span,sweep:f.sweep}})
   w.equipWings()
   const {view,yaw=view,zoom=3.25,pitch,x=0,z=24,y=54}=f
   w.visit({x,z,view,zoom,pitch})
   if(y){trek.action('wing');Object.assign(p,{y,fly:1,vy:0,run:.63,on:false})}
   Object.assign(p,{view,yaw,zoom,pitch})
   w.draw(0)
   for(let i=0;i<8;i++)w.draw(.107)
   w.draw(0)
   const h=w.fieldKit.hero
   const point=o=>o.getWorldPosition(o.position.clone()).toArray()
   const shell=h.wingMount.children.at(-1)
   let margin=1
   if(f.wide)for(let k=0;k<9;k++){
    if(k)w.draw(.085)
    const v=h.group.position.clone()
    shell.traverse(o=>{
     if(!o.isMesh||!o.visible||o.material.transparent&&!o.isSkinnedMesh)return
     const count=o.geometry.attributes.position.count
     for(let i=0;i<count;i+=3){
      o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld)
      const {x,y}=w.projection(v.x,v.y,v.z),u=x/innerWidth,t=y/innerHeight
      margin=Math.min(margin,u,1-u,t,1-t)
     }
    })
   }
   const local=o=>h.group.worldToLocal(o.getWorldPosition(o.position.clone()))
   const v=local(h.head).sub(local(h.hip))
   const lean=Math.atan2(-v.z,Math.hypot(v.x,v.y))*180/Math.PI
   const bank=Math.atan2(v.x,v.y)*180/Math.PI
   return {mode:trek.mode,draws:r.info.render.calls,triangles:r.info.render.triangles,
    wing:shell.userData.design,head:point(h.head),hip:point(h.hip),hands:h.limbs.map(l=>point(l.wrist)),lean,bank,margin,
    jpg:r.domElement.toDataURL('image/jpeg',.972).split(',')[1]}
  },frame)
  if(frame.y!==0)assert.equal(info.mode,'wing')
  writeFileSync(join(out,key+'.jpg'),Buffer.from(jpg,'base64'))
  console.log(key,info.draws,info.triangles,info.lean.toFixed(1),info.bank.toFixed(1),info.margin.toFixed(3))
  results[key]=info
 }
 assert.ok(Object.keys(results).length)
 writeFileSync(join(out,'frames.json'),JSON.stringify(results,null,2))
 for(const [key,info] of Object.entries(results)){
  if(views[key].pose){
   assert.ok(Math.abs(info.lean-info.wing.lean)<6,key+' lean')
   assert.ok(Math.abs(info.bank-info.wing.bank)<3,key+' bank')
  }
  if(views[key].wide)assert.ok(info.margin>=0,key+' clipped by '+info.margin)
 }
 assert.deepEqual(errors,[])
} finally{await browser.close()}
